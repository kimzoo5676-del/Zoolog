import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../utils/motion'

export type Box = { x: number; y: number; w: number; h: number }

// 확대·축소 시간: 첫 진입 프리로더(Z 채움 1.3초, 로고 이동 0.8초)와 비슷한 속도감
const ZOOM_MS = 1000 // styles/base.css --dur-move와 같게 유지 (크기·위치가 크게 바뀌는 움직임)

// 천천히 출발해 가속한 뒤 부드럽게 멈추는 곡선 (ease-in-out cubic, CSS --ease-in-out-soft와 비슷한 느낌)
// 처음부터 빠르게 튀어나가는 ease-out은 "뚝딱" 느낌이라 프리로더와 같은 계열로 통일
function easeInOut(t: number) {
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
}

// 보이는 범위(viewBox)를 목표로 부드럽게 옮김: 화면을 키우는 대신 범위를 좁히므로 별·글자는 같은 크기로 유지
// initial: 처음 그릴 때의 범위 (다른 화면에서 ?focus=로 들어오면 전체 지도에서 시작해 확대되며 들어옴)
export function useAnimatedBox(target: Box, initial: Box): Box {
  const [box, setBox] = useState(initial)
  const current = useRef(initial)

  useEffect(() => {
    const from = current.current
    if (prefersReducedMotion()) {
      current.current = target
      setBox(target)
      return
    }
    const start = performance.now()
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - start) / ZOOM_MS)
      const e = easeInOut(t)
      const next = {
        x: from.x + (target.x - from.x) * e,
        y: from.y + (target.y - from.y) * e,
        w: from.w + (target.w - from.w) * e,
        h: from.h + (target.h - from.h) * e,
      }
      current.current = next
      setBox(next)
      if (t < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [target])

  return box
}
