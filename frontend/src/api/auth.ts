import { getJsonOrNull, send } from './http'

type Me = {
  email: string
}

// 비로그인은 204, 로그인 상태면 200 + 내 정보
export function fetchMe(signal?: AbortSignal): Promise<Me | null> {
  return getJsonOrNull('/api/auth/me', '로그인 상태를 확인하지 못했어요', 204, signal)
}

// 로그아웃은 ProblemDetail 본문이 없어 "문구 (HTTP 상태)"로 표시됨 (toApiError 기본 문구)
export async function logout(): Promise<void> {
  await send('POST', '/api/auth/logout', '로그아웃하지 못했어요')
}
