// 움직임 줄이기 설정: 켜져 있으면 화면 전환·확대 같은 움직임 없이 바로 이동
export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
