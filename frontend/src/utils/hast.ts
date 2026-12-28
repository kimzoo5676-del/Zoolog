import type { Element, ElementContent } from 'hast'

// 마크다운을 바꾼 HTML 트리(hast)를 다루는 rehype 플러그인들의 공용 조각

export function textOf(nodes: ElementContent[]): string {
  return nodes.map((n) => (n.type === 'text' ? n.value : n.type === 'element' ? textOf(n.children) : '')).join('')
}

export function isElement(node: { type: string } | null | undefined): node is Element {
  return node?.type === 'element'
}
