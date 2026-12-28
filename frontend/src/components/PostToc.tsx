import { Link } from 'react-router'
import type { TocHeading } from '../utils/toc'

// 글 목차 (2026-12-29): 넓은 화면은 본문 오른쪽에 따라다니고, 좁은 화면은 본문 위에 접어 둠
// 본문 한 줄이 너무 길어 읽기 어려웠지만 폭만 줄이면 오른쪽이 비어(2026-10-16 소유자 지적) 그 자리에 목차를 둠
export function PostToc({ headings }: { headings: TocHeading[] }) {
  const list = (
    <ol className="toc-list">
      {headings.map((heading) => (
        <li key={heading.id} data-level={heading.level}>
          <Link to={{ hash: heading.id }}>{heading.text}</Link>
        </li>
      ))}
    </ol>
  )
  return (
    <>
      <nav className="toc toc-side" aria-label="목차">
        <p className="eyebrow">목차</p>
        {list}
      </nav>
      <details className="toc toc-fold">
        <summary>목차</summary>
        <nav aria-label="목차">{list}</nav>
      </details>
    </>
  )
}
