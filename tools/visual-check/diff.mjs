// 두 캡처 폴더 비교: 다른 픽셀 수 (motion-*-mid는 타이밍 차이가 있어 참고용)
import fs from 'node:fs'; import { PNG } from 'pngjs'; import pixelmatch from 'pixelmatch'
const [a, b] = process.argv.slice(2); let bad = 0
for (const f of fs.readdirSync(a).filter((f) => f.endsWith('.png')).sort()) {
  if (!fs.existsSync(`${b}/${f}`)) { console.log('missing', f); bad++; continue }
  const x = PNG.sync.read(fs.readFileSync(`${a}/${f}`)), y = PNG.sync.read(fs.readFileSync(`${b}/${f}`))
  if (x.width !== y.width || x.height !== y.height) { console.log('SIZE', f, `${x.width}x${x.height}`, `${y.width}x${y.height}`); bad++; continue }
  const d = new PNG({ width: x.width, height: x.height })
  const n = pixelmatch(x.data, y.data, d.data, x.width, x.height, { threshold: 0.1 })
  if (n) { fs.mkdirSync(`${b}/_diff`, { recursive: true }); fs.writeFileSync(`${b}/_diff/${f}`, PNG.sync.write(d)); console.log('DIFF', f, n); if (!f.includes('-mid')) bad++ }
}
const ra = fs.readFileSync(`${a}/results.txt`, 'utf8'), rb = fs.readFileSync(`${b}/results.txt`, 'utf8')
if (ra !== rb) { console.log('RESULTS differ:\n--- base\n' + ra + '--- new\n' + rb); bad++ }
console.log(bad ? `${bad} problem(s)` : 'IDENTICAL')
