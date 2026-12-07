import { getJson, getJsonOrNull, send, sendJson } from './http'

export type PostSummary = {
  id: number
  title: string
  categoryName: string
  categorySlug: string
  createdAt: string
  // 실제로 쓴 시각. 목차용으로 미리 만든 '작성 예정' 글은 null (Streak에 찍히지 않음)
  publishedAt: string | null
}

export type PostDetail = {
  id: number
  title: string
  content: string
  categoryId: number
  categoryName: string
  categorySlug: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
}

type FetchPostsOptions = {
  category?: string
  signal?: AbortSignal
}

export function fetchPosts({ category, signal }: FetchPostsOptions = {}): Promise<PostSummary[]> {
  const query = category ? `?${new URLSearchParams({ category })}` : ''
  return getJson(`/api/posts${query}`, '글 목록을 불러오지 못했어요', signal)
}

// 없는 글(404)은 오류가 아닌 null로 반환, 404 화면 처리는 라우트에서 담당
export function fetchPost(id: number, signal?: AbortSignal): Promise<PostDetail | null> {
  return getJsonOrNull(`/api/posts/${id}`, '글을 불러오지 못했어요', 404, signal)
}

export type PostInput = {
  categoryId: number
  title: string
  content: string
}

export function createPost(input: PostInput): Promise<PostDetail> {
  return sendJson('POST', '/api/posts', input, '글을 저장하지 못했어요')
}

export function updatePost(id: number, input: PostInput): Promise<PostDetail> {
  return sendJson('PUT', `/api/posts/${id}`, input, '글을 수정하지 못했어요')
}

export async function deletePost(id: number): Promise<void> {
  await send('DELETE', `/api/posts/${id}`, '글을 삭제하지 못했어요')
}
