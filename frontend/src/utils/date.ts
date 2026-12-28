// 글 날짜는 블로그 기준인 한국 시간으로 (Streak·스크랩 제목과 같은 기준): 방문자 시간대로 바꾸면 제목 "12.29"와 날짜가 하루 어긋남
const dateFormatter = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeZone: 'Asia/Seoul' })

// ISO-8601 UTC 문자열을 한국 날짜로 표시 (예: 2026년 10월 12일)
export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso))
}
