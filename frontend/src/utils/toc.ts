export type TocHeading = { id: string; text: string; level: number }

const MIN_HEADINGS = 3 // 이보다 적으면 목차가 본문보다 눈에 띄기만 함

// 그려진 본문에서 제목(h1~h3)을 읽음: 마크다운을 한 번 더 해석하지 않고, 화면에 보이는 제목과 항상 같음
export function readHeadings(content: HTMLElement): TocHeading[] {
  const headings = [...content.querySelectorAll<HTMLElement>('.markdown > :is(h1, h2, h3)[id]')]
  if (headings.length < MIN_HEADINGS) return []
  const top = Math.min(...headings.map((h) => Number(h.tagName[1])))
  return headings.map((h) => ({ id: h.id, text: h.textContent ?? '', level: Number(h.tagName[1]) - top }))
}
