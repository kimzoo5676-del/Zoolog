import type { Element, ElementContent, Root } from 'hast'
import { isElement, textOf } from './hast'
import { IMAGE_ALT_PLACEHOLDER } from './imageAlt'

// 긴 글을 오가며 읽기 위한 rehype 플러그인 (2026-12-29)
// - 제목(h1~h3)에 id: 목차(PostToc)와 주소 끝 #제목으로 바로 이동
// - 사진을 원본 링크로 감쌈: 손글씨 사진은 본문 폭(특히 휴대폰)에서 글자가 작아 새 탭에서 크게 봄
// - 글 맨 위 사진은 먼저 불러옴(eager): 첫 화면에 보이는 사진까지 lazy면 늦게 뜸

const HEADINGS = ['h1', 'h2', 'h3']

// "ECS 권한 · 설정" → "ecs-권한-설정" (주제 slug와 같은 규칙). 같은 제목이 또 나오면 -2, -3
function headingId(text: string, used: Map<string, number>) {
  const base = text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'section'
  const count = (used.get(base) ?? 0) + 1
  used.set(base, count)
  return count === 1 ? base : `${base}-${count}`
}

function linkToOriginal(image: Element): Element {
  // 주소 끝 #left·#center·#right는 정렬 표시라 원본 주소에서는 뺌 (utils/markdownEdit readImageAlign)
  const src = String(image.properties.src).replace(/#(left|center|right)$/, '')
  const alt = image.properties.alt
  const name = alt && alt !== IMAGE_ALT_PLACEHOLDER ? `${alt} 크게 보기` : '사진 크게 보기'
  return {
    type: 'element',
    tagName: 'a',
    properties: { href: src, target: '_blank', rel: ['noopener'], className: ['image-link'], ariaLabel: name },
    children: [image],
  }
}

export function rehypePostStructure() {
  return (tree: Root) => {
    const used = new Map<string, number>()

    const visit = (parent: Root | Element, inLink: boolean, atTop: boolean) => {
      parent.children = parent.children.map((node, i) => {
        if (!isElement(node)) return node
        if (HEADINGS.includes(node.tagName)) node.properties.id = headingId(textOf(node.children), used)
        if (node.tagName === 'img' && node.properties.src) {
          if (atTop && i === 0) node.properties.loading = 'eager'
          return inLink ? node : linkToOriginal(node)
        }
        visit(node, inLink || node.tagName === 'a', atTop && i === 0)
        return node
      }) as ElementContent[]
    }

    visit(tree, false, true)
  }
}
