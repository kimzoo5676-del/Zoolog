// 리팩토링 전후 화면 비교: 가짜 API로 주요 화면을 캡처하고 흐름(저장·스크랩·로그아웃·Card 전환)을 점검
// 사용: node check.mjs <출력 폴더>
import { chromium } from 'playwright'
import fs from 'node:fs'

const out = process.argv[2]
fs.mkdirSync(out, { recursive: true })
const BASE = process.env.BASE ?? 'http://localhost:4173'
const NOW = new Date('2026-12-07T03:00:00Z')

const categories = [
  { id: 1, name: 'Cloud Engineer', slug: 'cloud-engineer', parentId: null },
  { id: 2, name: 'AWS-SAA', slug: 'aws-saa', parentId: 1 },
  { id: 3, name: '컴퓨팅', slug: '컴퓨팅', parentId: 2 },
  { id: 4, name: '스토리지', slug: '스토리지', parentId: 2 },
  { id: 5, name: 'BASIC', slug: 'basic', parentId: 1 },
  { id: 6, name: 'SW Engineer', slug: 'sw-engineer', parentId: null },
  { id: 7, name: 'Java', slug: 'java', parentId: 6 },
  { id: 8, name: 'OPIc', slug: 'opic', parentId: null },
  { id: 9, name: 'Tech Clipping', slug: 'tech-clipping', parentId: null },
  { id: 10, name: '2026.12', slug: '2026-12', parentId: 9 },
  { id: 11, name: '2026.12 Week 1', slug: '2026-12-week-1', parentId: 10 },
]
const catById = Object.fromEntries(categories.map((c) => [c.id, c]))
const titles = ['EC2 인스턴스 유형', 'Auto Scaling 정리', 'S3 스토리지 클래스', 'EBS와 EFS 차이', '네트워크 기초',
  'Java 스트림', '자기소개 답변', '12.1 클라우드 기사', 'Lambda 콜드 스타트', 'IAM 정책 평가 순서']
const postCats = [3, 3, 4, 4, 5, 7, 8, 11, 3, 3]
const posts = titles.map((title, i) => {
  const c = catById[postCats[i]]
  const day = String(1 + ((i * 3) % 7)).padStart(2, '0')
  return {
    id: i + 1, title, categoryName: c.name, categorySlug: c.slug,
    createdAt: `2026-12-${day}T01:00:00Z`, publishedAt: i === 9 ? null : `2026-12-${day}T01:00:00Z`,
    categoryId: c.id,
  }
})
const content = `## 소제목\n\n본문 **굵게** *기울임* \`코드\`\n\n- 목록 하나\n  - 안쪽\n- [x] 체크\n\n> 인용\n\n\`\`\`java\nclass A { int x = 1; }\n\`\`\`\n\n| 가 | 나 |\n|---|---|\n| 1 | 2 |\n`
function descendants(slug) {
  const root = categories.find((c) => c.slug === slug)
  if (!root) return []
  const ids = new Set([root.id])
  let grew = true
  while (grew) { grew = false; for (const c of categories) if (c.parentId && ids.has(c.parentId) && !ids.has(c.id)) { ids.add(c.id); grew = true } }
  return [...ids]
}

async function mockApi(page, { owner, log }) {
  await page.route('**/api/**', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const p = url.pathname
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
    log?.push(`${req.method()} ${p}${url.search} xsrf=${req.headers()['x-xsrf-token'] ?? '-'}`)
    if (p === '/api/categories') return json(categories)
    if (p === '/api/auth/me') return owner.value ? json({ email: 'owner@example.com' }) : route.fulfill({ status: 204 })
    if (p === '/api/auth/logout') { owner.value = false; return route.fulfill({ status: 204 }) }
    if (p === '/api/posts' && req.method() === 'GET') {
      const slug = url.searchParams.get('category')
      const ids = slug ? descendants(slug) : null
      return json(posts.filter((x) => !ids || ids.includes(x.categoryId)).map(({ categoryId, ...s }) => s))
    }
    if (p === '/api/posts' && req.method() === 'POST') return json({ ...posts[0], id: 1, content }, 201)
    if (p === '/api/clips' && req.method() === 'GET') return url.searchParams.get('url')?.includes('done') ? json({ postId: 8 }) : route.fulfill({ status: 204 })
    if (p === '/api/clips' && req.method() === 'POST') return json({ ...posts[7], content }, 201)
    const m = p.match(/^\/api\/posts\/(\d+)$/)
    if (m) {
      const post = posts.find((x) => x.id === Number(m[1]))
      if (!post) return json({ status: 404, detail: '없음' }, 404)
      if (req.method() === 'PUT') return json({ ...post, content })
      return json({ ...post, content, updatedAt: post.createdAt })
    }
    return json({ detail: 'unmocked' }, 500)
  })
}

const results = []
const browser = await chromium.launch()

async function newPage(viewport, { owner = false, reducedMotion = 'reduce' } = {}) {
  const ctx = await browser.newContext({ viewport, reducedMotion })
  await ctx.addCookies([{ name: 'XSRF-TOKEN', value: 'tok', url: BASE }])
  const page = await ctx.newPage()
  await page.clock.setFixedTime(NOW)
  const errors = []
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push(String(e)))
  const state = { value: owner }
  const log = []
  await mockApi(page, { owner: state, log })
  return { ctx, page, errors, log, state }
}

const scenes = [
  ['home', '/'], ['focus', '/?focus=aws-saa'], ['posts', '/posts'], ['cat-top', '/categories/cloud-engineer'],
  ['cat-sub', '/categories/aws-saa'], ['cat-leaf', '/categories/컴퓨팅'], ['detail', '/posts/1'], ['streak', '/streak'],
  ['notfound', '/nope'], ['login', '/login'],
  ['new', '/posts/new', true], ['edit', '/posts/1/edit', true],
  ['clip', '/clips/new?title=' + encodeURIComponent('클라우드 기사') + '&url=' + encodeURIComponent('https://example.com/a') + '&source=' + encodeURIComponent('예시일보'), true],
  ['clip-done', '/clips/new?title=x&url=' + encodeURIComponent('https://example.com/done'), true],
  ['clip-bad', '/clips/new?title=x&url=ftp://x', true],
]
const viewports = { d: { width: 1280, height: 800 }, n: { width: 820, height: 900 }, m: { width: 390, height: 844 } }

// FLOWS_ONLY=1: 화면 캡처 45장은 건너뛰고 동작 흐름만 (CI)
for (const [vk, vp] of process.env.FLOWS_ONLY ? [] : Object.entries(viewports)) {
  for (const [name, path, owner] of scenes) {
    const { ctx, page, errors } = await newPage(vp, { owner: !!owner })
    await page.goto(BASE + path, { waitUntil: 'networkidle' })
    await page.waitForTimeout(1500)
    await page.screenshot({ path: `${out}/${vk}-${name}.png`, fullPage: true })
    if (errors.length) results.push(`${vk}-${name} console: ${errors.slice(0, 3).join(' | ')}`)
    await ctx.close()
  }
}

// 좁은 화면 편집기 미리보기 팁
{
  const { ctx, page } = await newPage(viewports.n, { owner: true })
  await page.goto(BASE + '/posts/1/edit', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: '미리보기' }).click()
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${out}/n-edit-tip.png` })
  await ctx.close()
}

// 흐름: 새 글 저장 → 글 화면
{
  const { ctx, page, log } = await newPage(viewports.d, { owner: true })
  await page.goto(BASE + '/posts/new', { waitUntil: 'networkidle' })
  await page.getByLabel('제목', { exact: true }).fill('새 글')
  await page.locator('.category-picker label', { hasText: 'Cloud Engineer' }).click()
  await page.locator('.category-picker label', { hasText: 'AWS-SAA' }).click()
  await page.locator('textarea.editor-content').fill('본문')
  await page.getByRole('button', { name: '게시' }).click()
  await page.waitForURL(/\/posts\/1$/, { timeout: 5000 }).catch(() => {})
  results.push(`flow new-post → ${new URL(page.url()).pathname} | ${log.filter((l) => l.startsWith('POST')).join(', ')}`)
  await ctx.close()
}
// 흐름: 스크랩 게시
{
  const { ctx, page, log } = await newPage(viewports.d, { owner: true })
  await page.goto(BASE + scenes[12][1], { waitUntil: 'networkidle' })
  await page.locator('textarea.editor-content').fill('코멘트')
  await page.getByRole('button', { name: '게시' }).click()
  await page.waitForURL(/\/posts\/8$/, { timeout: 5000 }).catch(() => {})
  results.push(`flow clip → ${new URL(page.url()).pathname} | ${log.filter((l) => l.startsWith('POST')).join(', ')}`)
  await ctx.close()
}
// 흐름: 저장 실패 시 오류 문구
{
  const { ctx, page } = await newPage(viewports.d, { owner: true })
  await page.route('**/api/posts/1', (r) => r.request().method() === 'PUT'
    ? r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ detail: '입력값을 확인해 주세요' }) })
    : r.fallback())
  await page.goto(BASE + '/posts/1/edit', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: '저장' }).click()
  await page.waitForTimeout(800)
  results.push(`flow edit-fail error="${await page.locator('.form-error').first().textContent().catch(() => 'none')}" url=${new URL(page.url()).pathname}`)
  await ctx.close()
}
// 흐름: logout 단축키
{
  const { ctx, page, log } = await newPage(viewports.d, { owner: true })
  await page.goto(BASE + '/streak', { waitUntil: 'networkidle' })
  await page.locator('body').click({ position: { x: 5, y: 700 } })
  await page.keyboard.type('logout')
  await page.waitForTimeout(1000)
  results.push(`flow logout ${log.filter((l) => l.includes('logout')).join(', ')} | 글쓰기 visible=${await page.getByText('글쓰기').isVisible()}`)
  await ctx.close()
}
// 흐름: 움직임 켠 상태로 홈 → Card(모여드는 전환) / 메뉴 주제 클릭
for (const [label, act, expect] of [
  ['card', (p) => p.getByRole('link', { name: 'Card' }).first().click(), /\/posts$/],
  ['menu', (p) => p.locator('.category-nav a').first().click(), /\/categories\//],
]) {
  const { ctx, page, errors } = await newPage(viewports.d, { reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    window.__vt = 0
    const orig = document.startViewTransition?.bind(document)
    if (orig) document.startViewTransition = (...a) => { window.__vt++; return orig(...a) }
  })
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(5000)
  await act(page)
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${out}/motion-${label}-mid.png` })
  await page.waitForURL(expect, { timeout: 5000 }).catch(() => {})
  await page.mouse.move(5, 790)
  await page.waitForTimeout(1500)
  results.push(`flow motion-${label} → ${decodeURIComponent(new URL(page.url()).pathname)} vt=${await page.evaluate(() => window.__vt)} warn=${errors.length}`)
  await page.screenshot({ path: `${out}/motion-${label}-end.png` })
  await ctx.close()
}
// 그래프 안 확대(주제 별 클릭) → 경로 막대
{
  const { ctx, page } = await newPage(viewports.d, { reducedMotion: 'no-preference' })
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(5000)
  await page.locator('[class*="star"]').filter({ hasText: 'AWS-SAA' }).first().click().catch(async () => {
    await page.getByText('AWS-SAA').first().click()
  })
  await page.waitForTimeout(2000)
  results.push(`flow zoom → ${decodeURIComponent(new URL(page.url()).search)}`)
  await page.screenshot({ path: `${out}/motion-zoom-end.png` })
  await page.keyboard.press('Escape')
  await page.waitForTimeout(2000)
  results.push(`flow zoom-esc → ${decodeURIComponent(new URL(page.url()).search) || '(none)'}`)
  await ctx.close()
}

await browser.close()
fs.writeFileSync(`${out}/results.txt`, results.join('\n') + '\n')
console.log(results.join('\n'))
