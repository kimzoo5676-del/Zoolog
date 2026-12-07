import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router'
import type { PreviewTip } from '../hooks/usePreviewTip'
import { handleEditorKeyDown } from '../utils/markdownTools'
import { MarkdownContent } from './MarkdownContent'

// 글 편집기(PostEditor)와 뉴스 스크랩 화면(clip-new)이 함께 쓰는 편집기 조각
// 두 화면은 머리 칸·하단 바 구성이 조금씩 달라 큰 틀 대신 조각으로 나눔 (class 이름·DOM 순서는 그대로)

// 본문 칸: 마크다운 원문 textarea + 목록 이어 쓰기·들여쓰기 키 (나머지 속성은 화면마다 넘김)
export function MarkdownTextarea(props: ComponentProps<'textarea'>) {
  return (
    <textarea
      className="editor-content"
      aria-label="본문 (마크다운)"
      placeholder="마크다운으로 작성"
      required
      onKeyDown={handleEditorKeyDown}
      {...props}
    />
  )
}

// 미리보기 칸: 좁은 화면에서는 팁으로 (항상 그려 두고 data-open만 바꿔 열림·닫힘 모두 서서히, 누르면 닫고 본문 칸으로)
export function EditorPreview({ tip, markdown }: { tip: PreviewTip; markdown: string }) {
  return (
    <section className="editor-preview" aria-label="미리보기" {...tip.previewProps}>
      <MarkdownContent>{markdown}</MarkdownContent>
    </section>
  )
}

// 좁은 화면 전용 미리보기 버튼: 마우스가 없는 기기(휴대폰)·키보드로 미리보기 열고 닫기
export function PreviewToggle({ tip }: { tip: PreviewTip }) {
  return (
    <button type="button" className="button-link editor-preview-toggle" {...tip.toggleProps}>
      미리보기
    </button>
  )
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <p className="form-error" role="alert">
      {message}
    </p>
  )
}

// 하단 고정 바: 맨 앞은 항상 나가기, 나머지(미리보기·자동 저장·오류·게시)는 화면마다
export function EditorFooter({ exitTo, children }: { exitTo: string; children: ReactNode }) {
  return (
    <div className="editor-footer">
      <Link to={exitTo} viewTransition className="button-link">
        나가기
      </Link>
      {children}
    </div>
  )
}
