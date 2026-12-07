import type { StarNode } from '../../utils/constellation'

// 별자리 지도의 별 모양·크기 (화면 px). React 없이 계산만 하는 값이라 이름표 배치(labels.ts)도 함께 씀

// 단계마다 다른 별 모양 (성도에서 등급마다 기호를 달리하는 방식)
// 큰 주제 ✦ 4갈래 별 / 하위 주제 ◎ 고리 두른 별 / 세부 주제 ◆ 마름모 / 글 • 점
export function sparkle(size: number) {
  return `M0 ${-size} Q0 0 ${size} 0 Q0 0 0 ${size} Q0 0 ${-size} 0 Q0 0 0 ${-size} Z`
}

export function diamond(size: number) {
  return `M0 ${-size} L${size} 0 L0 ${size} L${-size} 0 Z`
}

// 단계별 별 크기·이름표 크기 (화면 px)
export const STAR = {
  1: { core: 14, hit: 24, label: 17, labelY: 36 },
  2: { core: 4.6, hit: 17, label: 14, labelY: 27 },
  3: { core: 6, hit: 14, label: 13, labelY: 22 },
} as const
export const POST_CORE = 3.6 // 글 별 반지름

// 주제 단계별 별 크기 (4단계 이상이 생겨도 세부 주제 모양)
export function starSize(depth: number) {
  return STAR[Math.min(3, Math.max(1, depth)) as 1 | 2 | 3]
}

// 주제 별 id("cat-80") → 주제 id
export function categoryIdOf(node: StarNode) {
  return Number(node.id.slice(4))
}

// 주제 이름을 별 위에 놓을 때의 글자 기준선 (아래 자리와 별을 사이에 두고 대칭)
export function labelAboveY(depth: number) {
  const size = starSize(depth)
  return -(size.labelY - size.label) - 2
}

// 주제 별 큰 이름의 세로 위치 보정(화면 px): 작은 이름 글자의 윗변 높이에서 시작하도록
// (.hover-title.is-below가 0.75rem 아래로 내리므로 그만큼 뺌)
export function topicTitleOffset(depth: number) {
  const size = starSize(depth)
  return size.labelY - size.label - 12
}
