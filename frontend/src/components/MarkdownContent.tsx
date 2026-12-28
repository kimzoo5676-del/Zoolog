import Markdown, { type Components } from 'react-markdown'
import { Link } from 'react-router'
import remarkGfm from 'remark-gfm'
import { useHighlighter } from '../hooks/useHighlighter'
import { IMAGE_ALT_PLACEHOLDER } from '../utils/imageAlt'
import { readImageAlign } from '../utils/markdownEdit'
import { rehypePostStructure } from '../utils/postStructure'

// 렌더링마다 새 객체를 만들지 않도록 모듈 범위에 고정
const remarkPlugins = [remarkGfm]

// 제목 id·사진 링크 (utils/postStructure). 코드 블록 문법 강조(utils/highlightCode)는 코드가 있는 글에서만 더함
const basePlugins = [rehypePostStructure]

// 이 블로그 안의 주소(https://zoolog.site/posts/242)면 "/posts/242", 다른 사이트·API(사진 원본)면 null
function internalPath(address: string | undefined): string | null {
  if (!address || !URL.canParse(address, window.location.href)) return null
  const url = new URL(address, window.location.href)
  if (url.origin !== window.location.origin || url.pathname.startsWith('/api/')) return null
  return url.pathname + url.search + url.hash
}

const components: Components = {
  // 글끼리 이어진 링크는 화면 전체를 다시 불러오지 않고 이동
  a(props) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { node, href, ...rest } = props
    const path = internalPath(href)
    return path ? <Link {...rest} to={path} viewTransition /> : <a {...rest} href={href} />
  },
  // 넓은 표는 감싼 요소에서 가로 스크롤 (table 자체를 display: block으로 바꾸면 일부 스크린 리더에서 표 의미가 사라짐)
  table(props) {
    // node: react-markdown이 넘기는 구문 트리 노드, DOM 속성으로 전달되지 않도록 제외
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { node, ...rest } = props
    return (
      <div className="table-scroll">
        <table {...rest} />
      </div>
    )
  },
  // 이미지: 화면에 가까워질 때 불러오기(lazy), 글 맨 위 사진만 바로(eager, utils/postStructure), 디코딩은 화면 그리기와 따로(async)
  // 편집기의 대체 텍스트 자리 표시를 그대로 두면 빈 alt: 스크린 리더가 "이미지 설명"을 읽지 않도록
  img(props) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { node, alt, ...rest } = props
    // 주소 없는 이미지(편집기의 업로드 중 표시)는 그리지 않음: 빈 src는 현재 페이지를 다시 요청함
    if (!rest.src || typeof rest.src !== 'string') return null
    // 주소 끝 #left·#center·#right는 정렬 표시 (편집기 도구 막대, utils/markdownEdit)
    const { src, align } = readImageAlign(rest.src)
    return (
      <img
        {...rest}
        src={src}
        className={align ? `img-align-${align}` : undefined}
        alt={alt === IMAGE_ALT_PLACEHOLDER ? '' : alt}
        loading={rest.loading ?? 'lazy'}
        decoding="async"
      />
    )
  },
}

type MarkdownContentProps = {
  children: string
}

// 원문 HTML은 렌더링하지 않고 글자로 이스케이프 (react-markdown 보안 기본값)
export function MarkdownContent({ children }: MarkdownContentProps) {
  const highlighter = useHighlighter(children)
  const rehypePlugins = highlighter ? [...basePlugins, highlighter] : basePlugins
  return (
    <div className="markdown">
      <Markdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} components={components}>
        {children}
      </Markdown>
    </div>
  )
}
