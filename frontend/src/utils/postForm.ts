import { href, redirect } from 'react-router'
import type { PostInput } from '../api/post'
import { clearDraft } from '../hooks/useDraftAutosave'

// PostEditor 폼 값 → API 요청 본문. 주제는 CategoryPicker의 숨은 categoryId 입력 칸
export function readPostInput(formData: FormData): PostInput {
  return {
    categoryId: Number(formData.get('categoryId')),
    title: String(formData.get('title') ?? ''),
    content: String(formData.get('content') ?? ''),
  }
}

export function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

// 글 저장 clientAction 공통 (새 글·글 수정·뉴스 스크랩): 성공하면 임시 저장본을 지우고 그 글 화면으로,
// 실패하면 오류 문구를 돌려줌 (화면은 그대로라 입력한 내용이 남음)
export async function saveAndOpenPost(save: () => Promise<{ id: number }>, draftKey: string, fallback: string) {
  try {
    const post = await save()
    clearDraft(draftKey)
    return redirect(href('/posts/:postId', { postId: String(post.id) }))
  } catch (error) {
    return { error: errorMessage(error, fallback) }
  }
}
