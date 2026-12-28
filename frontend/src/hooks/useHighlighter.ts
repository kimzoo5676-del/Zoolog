import { useEffect, useState } from 'react'

type Highlighter = typeof import('../utils/highlightCode').rehypeHighlightCode

// 언어를 적은 코드 블록(```java)이 있는지. 목록 안에 들여 쓴 블록도 포함
const CODE_BLOCK = /^[ \t]*(?:[-*+] |\d+\. )?(?:`{3,}|~{3,})[ \t]*\w/m

let loaded: Highlighter | null = null

// 코드 강조 엔진(highlight.js 문법 15개)은 코드가 있는 글에서만 내려받음 (2026-12-29)
// 글 대부분(AWS 정리·OPIc·기사 스크랩)은 코드가 없어 쓰지 않는 파일까지 받고 있었음
// 받는 동안에는 색 없이 먼저 보여 주고 도착하면 색만 입힘(글자 폭이 같아 줄이 밀리지 않음). 한 번 받으면 다음 글부터 바로 씀
export function useHighlighter(markdown: string): Highlighter | null {
  const [highlighter, setHighlighter] = useState<Highlighter | null>(() => loaded)
  const needed = highlighter === null && CODE_BLOCK.test(markdown)

  useEffect(() => {
    if (!needed) return
    let ignore = false
    import('../utils/highlightCode').then(
      (module) => {
        loaded = module.rehypeHighlightCode
        if (!ignore) setHighlighter(() => module.rehypeHighlightCode)
      },
      // 색만 빠지고 글은 그대로 읽히므로 오류 화면을 띄우지 않음
      () => {},
    )
    return () => {
      ignore = true
    }
  }, [needed])

  return highlighter
}
