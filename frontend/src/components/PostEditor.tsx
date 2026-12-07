import { useLayoutEffect, useRef, useState, type ClipboardEvent, type DragEvent } from 'react'
import { Form, useNavigation, useRevalidator } from 'react-router'
import type { Category } from '../api/category'
import { uploadImage } from '../api/image'
import type { PostInput } from '../api/post'
import { useDraftAutosave } from '../hooks/useDraftAutosave'
import { usePreviewTip } from '../hooks/usePreviewTip'
import { AutosaveStatus, DraftNotice } from './DraftNotice'
import { CategoryPicker } from './CategoryPicker'
import { EditorFooter, EditorPreview, FormError, MarkdownTextarea, PreviewToggle } from './EditorParts'
import { MarkdownToolbar } from './MarkdownToolbar'
import { IMAGE_ALT_PLACEHOLDER } from '../utils/imageAlt'
import { errorMessage } from '../utils/postForm'

type PostEditorProps = {
  categories: Category[]
  initial?: PostInput
  error?: string
  submitLabel: string
  // 나가기 버튼이 돌아갈 주소
  exitTo: string
  // 임시 저장 자리 (hooks/useDraftAutosave의 draftKey): 새 글·글마다 따로
  draftKey: string
}

// 글 작성·수정 공용 편집기 (velog 구성 참고)
// 큰 제목 입력 → 주제 칩 → 원문 | 미리보기 → 하단 고정 바(나가기, 게시)
export function PostEditor({ categories, initial, error, submitLabel, exitTo, draftKey }: PostEditorProps) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [categoryId, setCategoryId] = useState(initial ? String(initial.categoryId) : '')
  const [content, setContent] = useState(initial?.content ?? '')
  const navigation = useNavigation()
  const submitting = navigation.state === 'submitting'
  const { revalidate } = useRevalidator()
  const contentRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(0)
  const [uploadError, setUploadError] = useState<string | null>(null)
  // 본문을 직접 고친 횟수: 올리는 동안 다른 곳을 쓰고 있으면 선택을 옮기지 않기 위해 비교
  const editCountRef = useRef(0)
  // 올라간 이미지의 대체 텍스트 자리 표시를 선택할 대상 (이미지 주소)
  const selectAltRef = useRef<string | null>(null)

  // 좁은 화면의 미리보기 팁 (hooks/usePreviewTip, 뉴스 스크랩 화면과 공용)
  const tip = usePreviewTip(contentRef)

  // 1분마다 브라우저에 임시 저장 (로그인이 풀려도 다시 로그인한 뒤 불러올 수 있게)
  const draft = useDraftAutosave(
    draftKey,
    { title, categoryId, content },
    {
      title: initial?.title ?? '',
      categoryId: initial ? String(initial.categoryId) : '',
      content: initial?.content ?? '',
    },
  )

  function restoreDraft() {
    if (!draft.pending) return
    setTitle(draft.pending.values.title)
    setCategoryId(draft.pending.values.categoryId)
    setContent(draft.pending.values.content)
    draft.acceptPending()
  }

  // 이미지 한 장이 올라가면 "이미지 설명"을 선택해 바로 타이핑으로 바꿀 수 있게 함
  useLayoutEffect(() => {
    const url = selectAltRef.current
    const textarea = contentRef.current
    if (!url || !textarea) return
    selectAltRef.current = null
    const start = content.indexOf(`![${IMAGE_ALT_PLACEHOLDER}](${url})`)
    // 제목 칸 등 다른 입력 칸에서 쓰는 중이면 포커스를 빼앗지 않음 (이미지 버튼으로 올린 경우는 본문으로 옮김)
    const active = document.activeElement
    const typingElsewhere = active !== textarea && active instanceof HTMLElement && active.matches('input, textarea, [contenteditable]')
    if (start < 0 || typingElsewhere) return
    textarea.focus()
    textarea.setSelectionRange(start + 2, start + 2 + IMAGE_ALT_PLACEHOLDER.length)
  }, [content])

  // 이미지 넣기: 커서 자리에 "업로드 중" 표시를 먼저 넣고, 올라가면 실제 주소로 바꿈 (여러 장은 동시에)
  // 실패하면 표시를 지우고 하단 바에 이유 표시
  async function insertImages(files: File[]) {
    const images = files.filter((file) => file.type.startsWith('image/'))
    if (images.length === 0) return
    setUploadError(null)
    const textarea = contentRef.current
    let at = textarea ? textarea.selectionStart : content.length
    let prefix = ''
    // 커서가 줄 중간(예: 방금 쓴 이미지 설명 안)이면 그 줄 다음에 넣음: 마크다운 이미지 문법 안에 끼어들지 않도록
    if (at > 0 && content[at - 1] !== '\n') {
      const lineEnd = content.indexOf('\n', at)
      if (lineEnd < 0) {
        at = content.length
        prefix = '\n'
      } else {
        at = lineEnd + 1
      }
    }
    const placeholders = images.map((file, i) => `![업로드 중: ${file.name} ${Date.now()}-${i}]()`)
    const block = prefix + placeholders.map((p) => `${p}\n`).join('')
    const editCount = editCountRef.current
    setContent((current) => current.slice(0, at) + block + current.slice(at))
    setUploading((n) => n + images.length)
    await Promise.all(
      images.map(async (file, i) => {
        try {
          const url = await uploadImage(file)
          // 한 장일 때만, 그동안 본문을 고치지 않았으면 대체 텍스트 자리 표시를 선택
          if (images.length === 1 && editCountRef.current === editCount) selectAltRef.current = url
          setContent((current) => current.replace(placeholders[i], `![${IMAGE_ALT_PLACEHOLDER}](${url})`))
        } catch (e) {
          setContent((current) => current.replace(`${placeholders[i]}\n`, ''))
          setUploadError(errorMessage(e, '이미지를 올리지 못했어요'))
        } finally {
          setUploading((n) => n - 1)
        }
      }),
    )
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const files = [...event.clipboardData.files]
    if (files.some((file) => file.type.startsWith('image/'))) {
      event.preventDefault()
      void insertImages(files)
    }
  }

  function handleDrop(event: DragEvent<HTMLTextAreaElement>) {
    setDragging(false)
    const files = [...event.dataTransfer.files]
    if (files.length > 0) {
      event.preventDefault()
      // 놓은 위치에 커서를 두고 넣기는 브라우저마다 달라 현재 커서 자리에 넣음
      void insertImages(files)
    }
  }

  // 새 주제를 추가하면 레이아웃의 주제 목록(메뉴, 칩)을 다시 불러온 뒤 선택
  async function handleCategoryCreated(category: Category) {
    await revalidate()
    setCategoryId(String(category.id))
  }

  return (
    // 저장 후 글 화면으로 갈 때도 화면 전환 (편집기 제목 칸 → 글 화면 제목)
    <Form method="post" viewTransition className="editor" onSubmit={draft.saveNow}>
      {draft.pending && (
        <DraftNotice savedAt={draft.pending.savedAt} onRestore={restoreDraft} onDiscard={draft.discardPending} />
      )}
      <div className="editor-head">
        {/* 제목은 한 줄 값: Enter는 줄바꿈 대신 본문으로 이동 */}
        <textarea
          name="title"
          className="editor-title"
          // 글 화면 제목(h1)과 같은 전환 이름: 수정 들어올 때·나갈 때·저장할 때 제목이 이어서 이동
          style={{ viewTransitionName: 'post-title' }}
          aria-label="제목"
          placeholder="제목"
          required
          maxLength={200}
          rows={1}
          value={title}
          onChange={(event) => setTitle(event.target.value.replace(/\n/g, ' '))}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              contentRef.current?.focus()
            }
          }}
        />
        <CategoryPicker
          categories={categories}
          value={categoryId}
          onChange={setCategoryId}
          onCreated={handleCategoryCreated}
        />
      </div>
      {/* 서식 도구: 사진 넣기도 여기서 (하단 바의 이미지 버튼을 옮김, 끌어놓기·붙여넣기도 그대로) */}
      <MarkdownToolbar textareaRef={contentRef} onPickImage={() => fileRef.current?.click()} />
      <div className="editor-panes">
        <MarkdownTextarea
          id="editor-content"
          name="content"
          value={content}
          onChange={(event) => {
            editCountRef.current += 1
            setContent(event.target.value)
          }}
          ref={contentRef}
          onPaste={handlePaste}
          onDragOver={(event) => {
            if ([...event.dataTransfer.types].includes('Files')) {
              event.preventDefault()
              setDragging(true)
            }
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          data-dragging={dragging || undefined}
        />
        <EditorPreview tip={tip} markdown={content} />
      </div>
      <EditorFooter exitTo={exitTo}>
        {/* 올리는 중 표시 (사진은 도구 막대의 사진 버튼·끌어놓기·붙여넣기로 넣음) */}
        {uploading > 0 && <span className="autosave-status">사진 올리는 중 {uploading}</span>}
        <PreviewToggle tip={tip} />
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          multiple
          hidden
          onChange={(event) => {
            void insertImages([...(event.target.files ?? [])])
            event.target.value = ''
          }}
        />
        <AutosaveStatus savedAt={draft.savedAt} />
        <FormError message={uploadError} />
        <FormError message={error} />
        {/* 이미지가 올라가는 중에는 게시를 막음 (본문에 "업로드 중" 표시가 남지 않도록) */}
        <button type="submit" className="button-solid" disabled={submitting || uploading > 0}>
          {submitLabel}
        </button>
      </EditorFooter>
    </Form>
  )
}
