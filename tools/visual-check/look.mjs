// 붐비는 데이터로 실제 모습(움직임 켠 상태)을 찍고 속도를 잼: check.mjs는 "그대로인지", 이 파일은 "읽기 편한지"를 봄
// 사용: BASE=http://localhost:4173 node look.mjs <출력 폴더> [shots|perf]   (생략하면 둘 다. 속도는 다른 작업과 동시에 재지 않음)
import { chromium } from 'playwright'
import fs from 'node:fs'
import { categories, contentOf, image, posts } from './fixtures.mjs'

const out = process.argv[2]
const only = process.argv[3]
fs.mkdirSync(out, { recursive: true })
const BASE = process.env.BASE ?? 'http://localhost:4173'
const browser = await chromium.launch()

function descendants(slug) {
  const ids = new Set(categories.filter((c) => c.slug === slug).map((c) => c.id))
  for (const c of categories) if (ids.has(c.parentId)) ids.add(c.id) // 부모가 항상 먼저 만들어짐
  return ids
}

async function mockApi(page, owner) {
  await page.route('**/api/**', (route) => {
    const url = new URL(route.request().url())
    const json = (body) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) })
    if (url.pathname === '/api/categories') return json(categories)
    if (url.pathname === '/api/auth/me') return owner ? json({ email: 'owner@example.com' }) : route.fulfill({ status: 204 })
    if (url.pathname.startsWith('/api/images/')) return route.fulfill({ contentType: 'image/svg+xml', body: image })
    if (url.pathname === '/api/clips') return route.fulfill({ status: 204 })
    if (url.pathname === '/api/posts') {
      const slug = url.searchParams.get('category')
      const ids = slug && descendants(slug)
      return json(ids ? posts.filter((p) => ids.has(p.categoryId)) : posts)
    }
    const id = Number(url.pathname.split('/').pop())
    const post = posts.find((p) => p.id === id)
    return post ? json({ ...post, content: contentOf(id), updatedAt: post.createdAt }) : route.fulfill({ status: 404 })
  })
}

const scenes = [
  ['home', '/'], ['focus-section', '/?focus=2026-10-week-5'], ['focus-sub', '/?focus=aws-saa'],
  ['posts', '/posts'], ['cat-sub', '/categories/aws-saa'], ['cards', '/categories/2026-10-week-5'], ['cards-planned', '/categories/돌발-주제'],
  ['post-long', '/posts/1'], ['post-code', '/posts/2'], ['post-photo', '/posts/3'], ['post-planned', '/posts/4'],
  ['streak', '/streak'], ['notfound', '/nope'], ['edit', '/posts/1/edit', true],
]
const viewports = { desktop: [1440, 900], tablet: [820, 1100], phone: [390, 844] }
const notes = []

// 가로로 넘치는 화면이 있는지, 대비가 낮은 글자가 있는지도 함께 확인
async function shoot(device, [name, path, owner]) {
  const [width, height] = viewports[device]
  const context = await browser.newContext({ viewport: { width, height }, isMobile: device === 'phone', hasTouch: device === 'phone' })
  const page = await context.newPage()
  page.on('pageerror', (e) => notes.push(`${device}-${name} ERROR ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error') notes.push(`${device}-${name} console ${m.text()}`) })
  await mockApi(page, owner)
  await page.goto(BASE + path, { waitUntil: 'networkidle' })
  // 프리로더(약 2.8초)와 그래프 등장이 끝난 뒤
  await page.waitForTimeout(path.startsWith('/?') || path === '/' ? 6500 : path === '/posts' ? 4500 : 1200)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  if (overflow > 0) notes.push(`${device}-${name} 가로 넘침 ${overflow}px`)
  if (name === 'home') notes.push(`${device}-home 겹친 이름 ${await page.evaluate(countOverlaps)}쌍`)
  await page.screenshot({ path: `${out}/${device}-${name}.png` })
  if (name.startsWith('post-') || name.startsWith('cards')) await page.screenshot({ path: `${out}/${device}-${name}-full.png`, fullPage: true })
  await context.close()
}

// 그래프에서 실제로 보이는 주제 이름끼리 겹치는 쌍의 수
function countOverlaps() {
  const boxes = [...document.querySelectorAll('.star-label')].filter((e) => Number(getComputedStyle(e).opacity) > 0.1).map((e) => e.getBoundingClientRect())
  let n = 0
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const [a, b] = [boxes[i], boxes[j]]
    // 글자 상자는 위아래 여백이 넉넉해 3px까지는 겹친 것으로 보지 않음
    if (a.left + 3 < b.right && b.left + 3 < a.right && a.top + 3 < b.bottom && b.top + 3 < a.bottom) n++
  }
  return n
}

// 느린 휴대폰 흉내(CPU 4배 느리게, 1.6Mbps·지연 150ms)로 세 번씩 재서 가운데 값
async function measure(name, path, ready) {
  const runs = []
  for (let i = 0; i < 3; i++) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true })
    const page = await context.newPage()
    await mockApi(page, false)
    const cdp = await context.newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 90_000 })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    const types = new Map()
    const bytes = { Script: 0, all: 0 }
    cdp.on('Network.responseReceived', (e) => types.set(e.requestId, e.type))
    cdp.on('Network.loadingFinished', (e) => {
      bytes.all += e.encodedDataLength
      if (types.get(e.requestId) === 'Script') bytes.Script += e.encodedDataLength
    })
    await page.addInitScript(() => {
      window.__m = { lcp: 0, cls: 0, tbt: 0 }
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__m.lcp = e.startTime))).observe({ type: 'largest-contentful-paint', buffered: true })
      new PerformanceObserver((l) => l.getEntries().forEach((e) => e.hadRecentInput || (window.__m.cls += e.value))).observe({ type: 'layout-shift', buffered: true })
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__m.tbt += Math.max(0, e.duration - 50)))).observe({ type: 'longtask', buffered: true })
    })
    await page.goto(BASE + path)
    await page.waitForSelector(ready)
    const shown = await page.evaluate(() => performance.now())
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(500)
    runs.push({ shown, ...(await page.evaluate(() => window.__m)), js: bytes.Script / 1024, all: bytes.all / 1024 })
    await context.close()
  }
  const mid = (key) => runs.map((r) => r[key]).sort((a, b) => a - b)[1]
  return `${name.padEnd(10)} 본문 표시 ${mid('shown').toFixed(0)}ms | LCP ${mid('lcp').toFixed(0)}ms | TBT ${mid('tbt').toFixed(0)}ms | CLS ${mid('cls').toFixed(3)} | JS ${mid('js').toFixed(1)}KB | 전체 ${mid('all').toFixed(1)}KB`
}

const report = []
if (only !== 'shots') {
  report.push('# 속도 (390px, CPU 4배 느리게, 1.6Mbps, API는 가짜 응답, 3번 중 가운데 값)')
  report.push(await measure('글(긴 글)', '/posts/1', '.markdown'))
  report.push(await measure('글(코드)', '/posts/2', '.markdown'))
  report.push(await measure('글 카드', '/categories/2026-10-week-5', '.post-cards'))
}
if (only !== 'perf') {
  const jobs = Object.keys(viewports).flatMap((device) => scenes.map((scene) => () => shoot(device, scene)))
  await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length) await jobs.shift()() }))
  report.push('# 화면 점검', ...notes.sort())
}
await browser.close()
fs.writeFileSync(`${out}/report${only ? `-${only}` : ''}.txt`, report.join('\n') + '\n')
console.log(report.join('\n'))
