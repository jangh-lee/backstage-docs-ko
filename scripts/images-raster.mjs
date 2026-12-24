// PNG·JPEG 도식의 글자 자리를 배경색으로 덮고 한글을 쓴다. 원본이 필요하다.
// 사용법: PLAYWRIGHT_FROM=<playwright가 있는 package.json> node images-raster.mjs <좌표 JSON> <원본 폴더> <결과 폴더>
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)('playwright')
const [spec, src, out] = process.argv.slice(2)
const b = await chromium.launch()
await Promise.all(Object.entries(JSON.parse(fs.readFileSync(spec))).map(async ([f, cfg]) => {
  const p = await b.newPage(), type = /jpe?g$/.test(f) ? 'image/jpeg' : 'image/png'
  const url = await p.evaluate(async ({ data, cfg, type }) => {
    const im = new Image(); im.src = data; await im.decode()
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height
    const x = c.getContext('2d', { willReadFrequently: true }), k = cfg.scale ?? 1; x.drawImage(im, 0, 0)
    // [x, y, 너비, 높이, 글('|'로 줄 구분), 크기, 정렬(m·s·e), 굵기, 색]
    for (const [bx, by, bw, bh, s, size, al = 'm', wt = 400, ink] of cfg.items) {
      const [X, Y, W, H, S] = [bx, by, bw, bh, size].map(v => Math.round(v * k))
      const d = x.getImageData(X, Y, W, H).data, q = [...d.slice(0, 4)]; let far = -1, col
      for (let i = 0; i < d.length; i += 4) { const e = Math.abs(d[i] - q[0]) + Math.abs(d[i + 1] - q[1]) + Math.abs(d[i + 2] - q[2]) + Math.abs(d[i + 3] - q[3]); if (e > far) { far = e; col = [...d.slice(i, i + 4)] } }
      x.clearRect(X, Y, W, H); x.fillStyle = `rgba(${q[0]},${q[1]},${q[2]},${q[3] / 255})`; x.fillRect(X, Y, W, H)
      x.fillStyle = ink ?? `rgb(${col.slice(0, 3)})`; x.font = `${wt} ${S}px "Apple SD Gothic Neo"`; x.textBaseline = 'middle'; x.textAlign = { m: 'center', s: 'left', e: 'right' }[al]
      const L = s.split('|'); L.forEach((t, i) => x.fillText(t, al === 'm' ? X + W / 2 : al === 's' ? X + 2 : X + W - 2, Y + H / 2 + (i - (L.length - 1) / 2) * S * 1.25 + S * 0.04))
    }
    for (const [a, e, x2, y2, w, col] of cfg.lines ?? []) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(a, e); x.lineTo(x2, y2); x.stroke() }
    return c.toDataURL(type, 0.92)
  }, { data: `data:${type};base64,` + fs.readFileSync(path.join(src, f)).toString('base64'), cfg, type })
  fs.writeFileSync(path.join(out, f), Buffer.from(url.split(',')[1], 'base64'))
})); await b.close()
