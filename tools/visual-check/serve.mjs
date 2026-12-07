// build/client 정적 제공 + 모든 경로 index.html (SPA). /api는 Playwright가 가로채므로 여기서는 404
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'
const root = process.argv[2]; const port = Number(process.argv[3] ?? 4173)
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  let f = path.join(root, p)
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(root, 'index.html')
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] ?? 'application/octet-stream' })
  fs.createReadStream(f).pipe(res)
}).listen(port)
