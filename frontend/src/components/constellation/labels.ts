import type { StarNode } from '../../utils/constellation'
import {
  centeredLabelRect,
  fitText,
  overlaps,
  placeLabels,
  type LabelPlacement,
  type Rect,
} from '../../utils/labelPlacement'
import { labelAboveY, starSize } from './geometry'

// 별자리 지도 이름표 자리 계산 (React 없이 계산만, ConstellationMap이 useMemo로 감쌈)
// 모두 확대가 끝난 배율(targetScale) 기준: 확대 중에 이름이 깜빡이거나 자리가 바뀌며 흔들리지 않도록

const TOPIC_GAP = 8 // 나란한 주제 이름 사이 최소 간격 (화면 px)

function widen(rect: Rect): Rect {
  return { ...rect, left: rect.left - TOPIC_GAP, right: rect.right + TOPIC_GAP }
}

// 주제 이름표 정리: 큰 주제부터 차례로 놓고, 이미 놓인 이름이나 다른 주제 별(✦ ◎)과 겹치는 작은 주제 이름은 숨김(가리키면 보임)
// 배율로 한꺼번에 숨기지 않고 겹치는 이름만 숨겨, 좁은 화면에서도 자리가 있는 이름은 보임 (2026-12-29)
// 큰 주제 이름은 항상 보임
export function layoutTopicLabels(nodes: StarNode[], focusGroup: Set<string> | null, targetScale: number) {
  const hidden = new Set<string>()
  // 아래 자리가 이미 놓인 이름과 겹치면 별 위쪽에 놓아 봄 (2026-10-16: 휴대폰에서 큰 주제 이름끼리 겹침)
  const above = new Set<string>()
  const placed: Rect[] = []
  const categoriesInView = nodes
    .filter((n) => n.kind !== 'post' && (!focusGroup || focusGroup.has(n.id)))
    .sort((a, b) => a.depth - b.depth)
  const starRects = categoriesInView
    .filter((n) => n.depth <= 2)
    .map((n) => {
      const [x, y, r] = [n.x * targetScale, n.y * targetScale, 9]
      return { id: n.id, left: x - r, right: x + r, top: y - r, bottom: y + r }
    })
  for (const n of categoriesInView) {
    const size = starSize(n.depth)
    const x = n.x * targetScale
    const y = n.y * targetScale
    const below = centeredLabelRect(x, y, n.label, size.label, size.labelY)
    const top = centeredLabelRect(x, y, n.label, size.label, labelAboveY(n.depth))
    // 이름 사이를 TOPIC_GAP만큼 띄움: 나란한 두 이름이 한 이름처럼 붙어 읽히지 않도록
    const free = (rect: Rect) =>
      !placed.some((other) => overlaps(widen(rect), other)) && !starRects.some((s) => s.id !== n.id && overlaps(rect, s))
    if (free(below)) {
      placed.push(below)
    } else if (free(top)) {
      above.add(n.id)
      placed.push(top)
    } else if (n.depth > 1) {
      hidden.add(n.id)
    } else {
      // 큰 주제 이름은 자리가 없어도 보임
      placed.push(below)
    }
  }
  return { crowdedLabels: hidden, aboveLabels: above }
}

// 글 제목이 놓일 자리와 실제로 보일 글자
export type PostLabel = LabelPlacement & { text: string }

// 글 제목 자리: 확대한 묶음 안 글 별마다 이웃 제목·별·주제 이름표와 겹치지 않는 자리 (utils/labelPlacement.ts)
export function layoutPostLabels(
  nodes: StarNode[],
  focusGroup: Set<string>,
  targetScale: number,
  byId: Map<string, StarNode>,
  aboveLabels: Set<string>,
  view: { left: number; right: number },
): Map<string, PostLabel> {
  // 화면 폭의 절반까지만: 휴대폰에서 긴 기사 제목이 화면 밖으로 나가 잘리던 문제 (전체 제목은 가리키거나 눌러서)
  const maxWidth = (view.right - view.left) / 2
  const group = nodes.filter((n) => focusGroup.has(n.id))
  const toScreen = (n: StarNode) => ({ x: n.x * targetScale, y: n.y * targetScale })
  const labels = group
    .filter((n) => n.kind === 'post')
    .map((n) => ({
      id: n.id,
      ...toScreen(n),
      text: fitText(n.label, maxWidth),
      preferLeft: n.parentId ? n.x < (byId.get(n.parentId)?.x ?? n.x) : false,
    }))
  const placements = placeLabels(
    labels,
    group.map(toScreen),
    // 주제 이름표(별 아래 가운데) 자리도 피함
    group
      .filter((n) => n.kind !== 'post')
      .map((n) => {
        const size = starSize(n.depth)
        const p = toScreen(n)
        return centeredLabelRect(p.x, p.y, n.label, size.label, aboveLabels.has(n.id) ? labelAboveY(n.depth) : size.labelY)
      }),
    view,
  )
  return new Map(
    labels.flatMap(({ id, text }) => {
      const placement = placements.get(id)
      return placement ? [[id, { ...placement, text }] as const] : []
    }),
  )
}
