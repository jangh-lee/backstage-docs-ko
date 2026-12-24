#!/usr/bin/env node
// 빌드 산출물(dist)의 내부 링크·앵커 검사.
//
// 사용법: npm run build && node core/check-links.mjs [--base /저장소이름] [--list] [--strict]
//   --base  BASE_PATH 를 넣고 빌드했을 때 같은 값을 준다.
//   --list  깨진 링크를 모두 출력한다(기본은 앞 20개).
//   --strict  깨진 링크가 있으면 종료코드 1.
// 결과: 깨진 내부 링크 수, 원문 사이트로 보낸 docs 링크 수. 목록은 scripts/broken-links.txt 에 쓴다.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import config from '../site.config.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const args = process.argv.slice(2)
const base = (args.includes('--base') ? args[args.indexOf('--base') + 1] : '').replace(/\/$/, '')
const listAll = args.includes('--list')
const originDocs = config.upstream.origin + '/docs/'
const untranslated = (config.untranslated ?? []).map((p) => config.upstream.origin + p)

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, e.name)
    if (e.isDirectory()) {
      if (!['_astro', 'pagefind'].includes(e.name)) walk(abs, out)
    } else if (e.name.endsWith('.html')) out.push(abs)
  }
  return out
}

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')

const pages = new Map()
for (const file of walk(DIST)) {
  const html = fs.readFileSync(file, 'utf8')
  // 본문만 검사한다(사이드바·헤더 링크는 Starlight가 만든다).
  const main = (html.match(/<main[\s\S]*<\/main>/)?.[0] ?? '').replace(/<aside class="tr-notice[\s\S]*?<\/aside>/g, '')
  const ids = new Set([...html.matchAll(/\sid=(["'])(.*?)\1/g)].map((m) => decode(m[2])))
  const hrefs = [...main.matchAll(/<a\s[^>]*?href=(["'])(.*?)\1/g)].map((m) => decode(m[2]))
  const url = '/' + path.relative(DIST, file).split(path.sep).join('/').replace(/(^|\/)index\.html$/, '$1')
  pages.set(url, { file, ids, hrefs })
}

function targetPage(p) {
  let u = p
  if (base) {
    if (!u.startsWith(base + '/') && u !== base) return { outside: true }
    u = u.slice(base.length) || '/'
  }
  u = decodeURIComponent(u)
  if (!u.endsWith('/') && !/\.[a-z0-9]+$/i.test(u)) u += '/'
  if (pages.has(u)) return { page: pages.get(u) }
  if (fs.existsSync(path.join(DIST, u))) return { asset: true }
  return {}
}

const broken = []
const toOrigin = []
let checked = 0
for (const [url, { hrefs, ids }] of pages) {
  if (!url.startsWith('/docs/')) continue
  for (const href of hrefs) {
    if (href.startsWith(originDocs) && !untranslated.some((p) => href.startsWith(p))) toOrigin.push(`${url}\t${href}`)
    if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//')) continue
    const [p, hash = ''] = href.split('#')
    checked++
    if (p === '') {
      if (hash && !ids.has(decodeURIComponent(hash))) broken.push(`${url}\t${href}\t앵커 없음`)
      continue
    }
    if (!p.startsWith('/')) {
      broken.push(`${url}\t${href}\t상대 경로(변환 안 됨)`)
      continue
    }
    const t = targetPage(p.split('?')[0])
    if (t.outside || t.asset) continue
    if (!t.page) broken.push(`${url}\t${href}\t페이지 없음`)
    else if (hash && !t.page.ids.has(decodeURIComponent(hash))) broken.push(`${url}\t${href}\t앵커 없음`)
  }
}

const byKind = broken.reduce((a, l) => ((a[l.split('\t')[2]] = (a[l.split('\t')[2]] || 0) + 1), a), {})
const report = [
  `# 깨진 내부 링크 ${broken.length}개 (페이지\t링크\t종류)`,
  ...broken,
  '',
  `# 원문 사이트로 보낸 docs 링크 ${toOrigin.length}개(번역 범위에 대상 문서가 없음)`,
  ...toOrigin,
  '',
].join('\n')
fs.mkdirSync(path.join(ROOT, 'scripts'), { recursive: true })
fs.writeFileSync(path.join(ROOT, 'scripts/broken-links.txt'), report)

console.log(`페이지 ${pages.size}개, 내부 링크 ${checked}개 검사`)
console.log(`깨진 내부 링크: ${broken.length}개`, byKind)
console.log(`원문 사이트로 보낸 docs 링크: ${toOrigin.length}개`)
for (const l of listAll ? broken : broken.slice(0, 20)) console.log('  ' + l)
console.log('목록: scripts/broken-links.txt')
process.exitCode = args.includes('--strict') && broken.length ? 1 : 0
