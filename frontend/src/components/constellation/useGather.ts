import { useEffect, useMemo, useRef, useState } from 'react'
import { href, useNavigate } from 'react-router'
import type { StarNode } from '../../utils/constellation'
import { prefersReducedMotion } from '../../utils/motion'
import { registerHomeCategoryHandler } from '../../utils/viewTransition'
import { categoryIdOf } from './geometry'

const GATHER_MS = 800 // styles/base.css --dur-travel과 같게 유지 (별이 큰 주제 별로 모여드는 시간)

// all: Card(큰 주제 바둑판)로 갈 때 모든 별이 각자의 큰 주제 별(✦)로
// category: 머리글 주제 메뉴를 누를 때 그 주제의 글·세부 주제 별이 각자의 하위 주제 별(◎)로, 다른 별은 흐려짐
export type Gathering = { mode: 'all' } | { mode: 'category'; topId: string }

// 화면을 떠나기 전 별이 모여드는 연출 (2026-10-13 소유자 결정, ConstellationMap에서 분리)
// onStart: 모이기 시작할 때 (가리키던 별의 큰 제목을 지우는 용도)
export function useGather(
  nodes: StarNode[],
  byId: Map<string, StarNode>,
  topNodes: StarNode[],
  onStart: () => void,
) {
  const [gathering, setGathering] = useState<Gathering | null>(null)
  const navigate = useNavigate()

  // 모여들 자리까지의 거리 (지도 단위): all은 큰 주제 별, category는 그 주제 안에서 하위 주제 별(2단계)
  const gatherOffset = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>()
    if (!gathering) return map
    for (const node of nodes) {
      let target = node
      if (gathering.mode === 'all') {
        while (target.parentId && byId.get(target.parentId)) target = byId.get(target.parentId)!
      } else if (node.clusterId === byId.get(gathering.topId)?.clusterId) {
        while (target.depth > 2 && target.parentId && byId.get(target.parentId)) target = byId.get(target.parentId)!
      }
      map.set(node.id, { x: target.x - node.x, y: target.y - node.y })
    }
    return map
  }, [nodes, byId, gathering])
  // 모인 별 표지: all은 큰 주제 별(✦), category는 그 주제의 하위 주제 별(◎). 주제 id 순 = 다음 화면 칸 순서
  const gatherTargets = useMemo(() => {
    if (!gathering) return []
    if (gathering.mode === 'all') return topNodes
    return nodes
      .filter((n) => n.kind === 'sub' && n.parentId === gathering.topId)
      .sort((a, b) => categoryIdOf(a) - categoryIdOf(b))
  }, [gathering, nodes, topNodes])

  // 별이 모인 뒤 화면 전환하는 예약: 그사이 다른 곳으로 이동하면(뒤로 가기 등) 지도가 사라지며 취소
  const gatherTimerRef = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(gatherTimerRef.current), [])
  function startGather(next: Gathering, to: string) {
    onStart()
    setGathering(next)
    window.clearTimeout(gatherTimerRef.current)
    // 별이 거의 다 모였을 때 화면 전환을 시작해 모인 별이 곧바로 칸으로 이어지도록
    gatherTimerRef.current = window.setTimeout(() => navigate(to, { viewTransition: true }), GATHER_MS * 0.8)
  }

  // 머리글 주제 메뉴를 누르면 이 지도가 받아 별을 모은 뒤 이동 (blog-layout → utils/viewTransition 등록)
  useEffect(() => {
    if (prefersReducedMotion()) return
    return registerHomeCategoryHandler((categoryId) => {
      const top = byId.get(`cat-${categoryId}`)
      if (!top?.slug) return false
      startGather({ mode: 'category', topId: top.id }, href('/categories/:slug', { slug: top.slug }))
      return true
    })
    // startGather는 ref·navigate·setState와 onStart(가리킨 별 지우기)만 쓰므로 의존성에서 제외
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byId, navigate])

  return { gathering, gatherOffset, gatherTargets, startGather }
}
