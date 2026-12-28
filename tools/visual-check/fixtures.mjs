// look.mjs용 가짜 데이터: 운영과 같은 모양(주제 33개, 글 약 100편, 긴 제목, 긴 글)으로 화면이 붐빌 때를 확인
const tree = [
  ['Cloud Engineer', [
    ['AWS-SAA', [['컴퓨팅', 5], ['DB · DNS', 2], ['스토리지 · 글로벌', 5], ['통합 · 서버리스', 4], ['데이터 · ML', 3], ['운영 · 보안', 3], ['네트워크 · DR · 기타', 3], ['실전', 2]]],
    ['BASIC', 0],
  ]],
  ['SW Engineer', [['Spring Boot & JPA', [['Part 1', 3]]]]],
  ['OPIc', [['답변 구조', 6], ['설문 주제', 10], ['돌발 주제', 15], ['롤플레이', 5], ['고난이도', 5]]],
  ['Tech Clipping', [
    ['2026.10', [['2026.10 Week 3', 2], ['2026.10 Week 4', 5], ['2026.10 Week 5', 5]]],
    ['2026.11', [['2026.11 Week 2', 5], ['2026.11 Week 3', 4], ['2026.11 Week 5', 2], ['2026.11 Week 6', 1]]],
    ['2026.12', [['2026.12 Week 2', 1], ['2026.12 Week 5', 1]]],
  ]],
]
const shortTitles = ['EC2 심화', 'RDS · Aurora · ElastiCache', '서버리스 아키텍처', 'UNIT 10. 해외 여행', '목록 페이지를 만들려면 + DB가 뭐임?']
const longTitles = [
  '10.29 AI Builds One-Click Browser and 0-Click Linux Exploit Chains, Bypasses Lock Screen',
  "10.28 '모두의 AI 시대' 왔나…개인정보 유출 사고에 업계 긴장",
  '11.10 로그 수집기가 왜 자꾸 OOM으로 죽었나 - 누적 드롭 8.9억 건을 기록한 로그 파이프라인을 고친 이야기',
  '12.7 랜섬웨어 공격 받은 글로벌 공장, 복구 시간 싸움…하루 손실 눈덩이',
]

export const categories = []
export const posts = []
let categoryId = 78
let postId = 300
function add(name, children, parentId) {
  const id = categoryId++
  const slug = name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')
  categories.push({ id, name, slug, parentId })
  if (Array.isArray(children)) return children.forEach(([n, c]) => add(n, c, id))
  for (let i = 0; i < children; i++) {
    const titles = name.includes('Week') ? longTitles : shortTitles
    const n = posts.length
    const day = String(1 + ((n * 7) % 27)).padStart(2, '0')
    // 돌발 주제·실전은 아직 쓰지 않은 '작성 예정' 글
    const planned = name === '돌발 주제' || name === '실전'
    posts.push({
      id: postId++, title: titles[n % titles.length], categoryId: id, categoryName: name, categorySlug: slug,
      createdAt: `2026-12-${day}T20:00:00Z`, publishedAt: planned ? null : `2026-12-${day}T20:00:00Z`,
    })
  }
}
for (const [name, children] of tree) add(name, children, null)

const svg = (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#f4f1ea"/><path d="M0 60H${w}M0 120H${w}M0 180H${w}" stroke="#c9c4b8"/><text x="40" y="110" font-size="28" fill="#333">손글씨 정리</text></svg>`
export const image = svg(1000, 1200)

const para = '내년에도 투자 열풍이 이어질지를 두고 계산이 크게 갈렸다. 자본지출 전망은 **가장 낮은 곳과 가장 높은 곳 사이에서 크게 벌어졌다.** 낙관론은 수요가 지금의 인프라로는 감당이 안 된다는 점을, 신중론은 [투자금을 언제까지 빌려 올 수 있느냐](https://zoolog.site/posts/242)를 근거로 든다. '
const items = ['컨테이너를 돌리되 서버·인스턴스는 관리하고 싶지 않다 (least operational overhead)', '이미 온프렘에서 Kubernetes 를 쓴다, 매니페스트·Helm 차트를 그대로 옮기고 싶다', '여러 AZ 의 컨테이너가 같은 파일을 공유하고, 태스크가 바뀌어도 남아야 한다']
const table = '| 약어 | 원래 이름 | 뜻 |\n| --- | --- | --- |\n| ECS | Elastic Container Service | AWS 방식으로 컨테이너를 배치 · 재시작 · 확장해 주는 서비스 |\n| ALB · NLB | Application · Network Load Balancer | L7(경로 · 호스트) · L4(TCP · UDP, 고정 IP) 로드 밸런서 |\n| IOPS | Input/Output Operations Per Second | 1초에 처리하는 읽기 · 쓰기 횟수 |\n'
const java = '```java\n@Entity\npublic class Item {\n  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)\n  public Integer id; // 1씩 증가하는 정수\n  @Column(length = 200) public String title;\n}\n```\n'

// 글 상세 네 종류: 긴 글(목차·표·목록), 코드가 있는 글, 사진만 있는 글, 작성 예정
export const contents = {
  long: `[기사 제목](https://example.com/a) · 예시일보\n\n![정리_01](/api/images/a.png)\n![정리_02](/api/images/b.png)\n\n# 요약\n${para}${para}\n\n## 기관마다 다른 내년 전망\n${items.map((t) => `- **${t}**\n  - **AWS Fargate (ECS 또는 EKS)**\n  - 프로비저닝·패치·용량 계획이 아예 없다`).join('\n')}\n\n# 내 생각 정리\n${para}${para}${para}\n\n${para}${para}\n\n> ${para}\n\n## 약어 풀이\n\n${table}\n### 큰 그림: 어디까지 맡기나\n\n${table}\n# 용어 정리\n**[1] 자본지출 (CapEx):** ${para}\n\n긴 주소 https://docs.example.com/whitepapers/latest/aws-overview/six-advantages-of-cloud-computing/very/long/path.html\n`,
  code: `## 테이블을 만들어보자\n- **Item.java** 파일 만들기\n${java.split('\n').map((l) => (l ? `  ${l}` : l)).join('\n')}\n  - \`@Entity\`라는 애너테이션을 하나 넣으면 됨\n\n### id는 유니크 해야 하는 거 아님?\n${java}\n### 제약 조건은 어떻게 줌?\n${para}\n\n\`\`\`properties\nspring.datasource.url=jdbc:mysql://very-long-endpoint-address.example.com:3306/database_name?useSSL=true\n\`\`\`\n`,
  photo: '![](/api/images/a.png)\n![](/api/images/b.png)\n',
  planned: '작성 예정',
}
posts[0] = { ...posts[0], id: 1, title: 'ECS · EKS · Fargate' }
posts[1] = { ...posts[1], id: 2, title: '목록 페이지를 만들려면 + DB가 뭐임?' }
posts[2] = { ...posts[2], id: 3, title: 'UNIT 9. 국내 여행' }
posts[3] = { ...posts[3], id: 4, title: 'VPC', publishedAt: null }
export const contentOf = (id) => [, contents.long, contents.code, contents.photo, contents.planned][id] ?? contents.long
