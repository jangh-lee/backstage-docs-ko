#!/usr/bin/env node
// Docusaurus(backstage/backstage docs) → Astro Starlight 변환 스크립트.
//
// 사용법
//   node scripts/convert.mjs --upstream <backstage 체크아웃>   원문 동기화 후 새 문서만 변환
//   node scripts/convert.mjs                                  upstream/docs 기준으로 새 문서만 변환
//   node scripts/convert.mjs --force [docs/경로.md ...]        이미 있는 문서도 다시 변환(번역 덮어씀)
//
// 항상 다시 만드는 파일: src/doc-map.json, src/sidebar.json, scripts/files.json
// 번역된 문서는 --force 없이는 건드리지 않는다.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { KO_LABELS } from './sidebar-labels.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const UP_DOCS = path.join(ROOT, 'upstream/docs')
const UP_MICROSITE = path.join(ROOT, 'upstream/microsite')
const OUT_DOCS = path.join(ROOT, 'src/content/docs/docs')
const EXCLUDE_DIRS = new Set(['releases'])

const args = process.argv.slice(2)
const opt = { force: false, upstream: null, only: [] }
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--force') opt.force = true
  else if (args[i] === '--upstream') opt.upstream = path.resolve(args[++i])
  else opt.only.push(args[i].replace(/^(src\/content\/docs\/)?docs\//, ''))
}

function walk(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, e.name)
    const rel = path.relative(base, abs).split(path.sep).join('/')
    if (e.isDirectory()) {
      if (dir === base && EXCLUDE_DIRS.has(e.name)) continue
      walk(abs, base, out)
    } else out.push(rel)
  }
  return out
}

// 1. 원문 동기화 ---------------------------------------------------------------
if (opt.upstream) {
  const src = path.join(opt.upstream, 'docs')
  if (!fs.existsSync(src)) throw new Error(`docs 폴더가 없다: ${src}`)
  fs.rmSync(path.join(ROOT, 'upstream', 'docs'), { recursive: true, force: true })
  let md = 0
  let assets = 0
  let svgFixed = 0
  for (const rel of walk(src)) {
    const from = path.join(src, rel)
    if (/\.mdx?$/.test(rel)) {
      const to = path.join(UP_DOCS, rel)
      fs.mkdirSync(path.dirname(to), { recursive: true })
      fs.copyFileSync(from, to)
      md++
    } else {
      const to = path.join(OUT_DOCS, rel)
      fs.mkdirSync(path.dirname(to), { recursive: true })
      if (rel.endsWith('.svg')) {
        // draw.io가 루트 <svg>에 넣는 편집용 content 속성이 길면 Astro가 이미지 크기를 읽지 못한다.
        const svg = fs.readFileSync(from, 'utf8')
        const fixed = svg.replace(/(<svg\b[^>]*?)\s+content="[^"]*"/, '$1')
        fs.writeFileSync(to, fixed)
        if (fixed !== svg) svgFixed++
      } else fs.copyFileSync(from, to)
      assets++
    }
  }
  fs.mkdirSync(UP_MICROSITE, { recursive: true })
  for (const f of ['sidebars.ts', 'docusaurus.config.ts']) {
    fs.copyFileSync(path.join(opt.upstream, 'microsite', f), path.join(UP_MICROSITE, f))
  }
  const commit = execFileSync('git', ['-C', opt.upstream, 'rev-parse', 'HEAD']).toString().trim()
  fs.writeFileSync(path.join(ROOT, 'upstream/COMMIT'), commit + '\n')
  console.log(`동기화: md ${md}개, 자산 ${assets}개(draw.io SVG content 속성 제거 ${svgFixed}개), 커밋 ${commit}`)
}

// 2. 문서 메타데이터 ------------------------------------------------------------
const NUMBER_PREFIX = /^(?:\d+[\s.\-_]*)+?[\s.\-_]+(?=[^\s.\-_])/

function splitFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!m) return { fm: null, body: text }
  return { fm: m[1].split(/\r?\n/), body: text.slice(m[0].length) }
}

function fmGet(lines, key) {
  if (!lines) return undefined
  const line = lines.find((l) => l.startsWith(key + ':'))
  if (!line) return undefined
  let v = line.slice(key.length + 1).trim()
  if ((v.startsWith("'") && v.endsWith("'")) || (v.startsWith('"') && v.endsWith('"'))) {
    v = v.startsWith("'") ? v.slice(1, -1).replace(/''/g, "'") : JSON.parse(v)
  }
  return v
}

// Astro glob 로더의 기본 id(github-slugger로 경로 조각마다 slug 처리)
function astroSlug(seg) {
  return seg.toLowerCase().trim().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '').replace(/ /g, '-')
}

function docMeta(rel, text) {
  const { fm } = splitFrontmatter(text)
  const dir = path.posix.dirname(rel) === '.' ? '' : path.posix.dirname(rel)
  const fileName = path.posix.basename(rel).replace(/\.mdx?$/, '')
  const unprefixed = fileName.replace(NUMBER_PREFIX, '')
  const fmId = fmGet(fm, 'id')
  const baseID = fmId ?? unprefixed
  const id = dir ? `${dir}/${baseID}` : baseID
  const lastDir = dir.split('/').pop() || ''
  const isCategoryIndex = ['index', 'readme', lastDir.toLowerCase()].includes(fileName.toLowerCase())
  const origin = '/docs/' + (isCategoryIndex ? dir : id).replace(/\/$/, '')
  const slug = origin.replace(/^\//, '').replace(/\/$/, '').replace(/\/index$/, '')
  const astroDefault = ('docs/' + rel.replace(/\.mdx?$/, '').split('/').map(astroSlug).join('/')).replace(/\/index$/, '')
  return {
    file: rel,
    id,
    origin: origin === '/docs/' ? '/docs' : origin,
    site: '/' + slug + '/',
    slug,
    needsSlug: slug !== astroDefault,
    hidden: /^[_.]/.test(path.posix.basename(rel)),
  }
}

// 3. 변환 ----------------------------------------------------------------------
const ADMONITION = { info: 'note', warning: 'caution', note: 'note', tip: 'tip', caution: 'caution', danger: 'danger' }

function yamlStr(s) {
  return /^[\w가-힣][^:#'"{}\[\],&*!|>%@`]*$/.test(s) && !/\s$/.test(s) ? s : JSON.stringify(s)
}

function convertBody(body, stats) {
  const lines = body.split('\n')
  const out = []
  let fence = null
  for (const line of lines) {
    const f = line.match(/^(\s*)(`{3,}|~{3,})/)
    if (fence) {
      if (f && f[2][0] === fence[0] && f[2].length >= fence.length && line.trim() === f[2]) fence = null
      out.push(line)
      continue
    }
    if (f) {
      fence = f[2]
      out.push(line)
      continue
    }
    const a = line.match(/^(\s*(?:>\s*)*)(:{3,})([a-z]+)(.*)$/)
    if (a && ADMONITION[a[3]]) {
      let [, indent, colons, type, rest] = a
      const mapped = ADMONITION[type]
      if (mapped !== type) stats[`admonition:${type}→${mapped}`] = (stats[`admonition:${type}→${mapped}`] || 0) + 1
      const t = rest.trim()
      if (t && !t.startsWith('[') && !t.startsWith('{')) {
        rest = `[${t}]`
        stats['admonition:제목→[제목]'] = (stats['admonition:제목→[제목]'] || 0) + 1
      }
      out.push(`${indent}${colons}${mapped}${rest}`)
      continue
    }
    const h = line.match(/^(#{1,6}) (.*?)\s*\{#([^}\s]+)\}\s*$/)
    if (h) {
      out.push(`<a id="${h[3]}"></a>`, '', `${h[1]} ${h[2]}`)
      stats['heading:{#id}→<a id>'] = (stats['heading:{#id}→<a id>'] || 0) + 1
      continue
    }
    out.push(line)
  }
  return out.join('\n')
}

function convertDoc(text, meta, stats) {
  let { fm, body } = splitFrontmatter(text)
  const fmLines = []
  let title = fmGet(fm, 'title')
  let sidebarLabel = fmGet(fm, 'sidebar_label')

  // 본문 첫 줄이 # 제목이면 Docusaurus는 그것을 페이지 제목으로 쓴다.
  const h1 = body.match(/^\s*# (.+?)\s*#*\s*\n/)
  if (h1) {
    if (title && !sidebarLabel && title !== h1[1]) sidebarLabel = title
    title = h1[1]
    body = body.slice(h1[0].length).replace(/^\s*\n/, '')
    stats['h1→title'] = (stats['h1→title'] || 0) + 1
  }
  if (!title) {
    title = meta.id.split('/').pop()
    stats['title 없음→id'] = (stats['title 없음→id'] || 0) + 1
  }

  fmLines.push(`title: ${yamlStr(title)}`)
  if (meta.needsSlug) {
    fmLines.push(`slug: ${meta.slug}`)
    stats['slug 지정'] = (stats['slug 지정'] || 0) + 1
  }
  for (const line of fm || []) {
    const key = line.match(/^([a-zA-Z_]+):/)?.[1]
    if (['id', 'title', 'sidebar_label', 'slug'].includes(key)) continue
    fmLines.push(line)
  }
  if (path.posix.basename(meta.file).startsWith('.')) {
    // 점으로 시작하는 파일(.release-notes-template.md)은 원문 사이트에 나오지 않는다.
    fmLines.push('draft: true')
    stats['draft(점 파일)'] = (stats['draft(점 파일)'] || 0) + 1
  }
  if (sidebarLabel && sidebarLabel !== title) {
    fmLines.push('sidebar:', `  label: ${yamlStr(sidebarLabel)}`)
  }
  return `---\n${fmLines.join('\n')}\n---\n\n${convertBody(body.replace(/^(?:[ \t]*\r?\n)+/, ''), stats)}`
}

const files = walk(UP_DOCS).filter((f) => /\.mdx?$/.test(f)).sort()
const metas = files.map((rel) => docMeta(rel, fs.readFileSync(path.join(UP_DOCS, rel), 'utf8')))

const bySlug = new Map()
for (const m of metas) {
  if (m.hidden) continue
  if (bySlug.has(m.slug)) throw new Error(`slug 충돌: ${m.slug} (${bySlug.get(m.slug).file}, ${m.file})`)
  bySlug.set(m.slug, m)
}

const stats = {}
let written = 0
let skipped = 0
for (const m of metas) {
  if (opt.only.length && !opt.only.includes(m.file)) continue
  const out = path.join(OUT_DOCS, m.file)
  if (fs.existsSync(out) && !opt.force) {
    skipped++
    continue
  }
  const text = fs.readFileSync(path.join(UP_DOCS, m.file), 'utf8')
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, convertDoc(text, m, stats))
  written++
}
console.log(`변환: ${written}개 작성, ${skipped}개 건너뜀(이미 있음)`)
if (Object.keys(stats).length) console.log('변환 종류:', stats)

// 4. 문서 지도(링크 재작성·원문 링크용) -------------------------------------------
const redirects = {}
const confPath = path.join(UP_MICROSITE, 'docusaurus.config.ts')
if (fs.existsSync(confPath)) {
  const conf = fs.readFileSync(confPath, 'utf8')
  for (const r of conf.matchAll(/from:\s*'([^']+)',\s*to:\s*'([^']+)'/g)) {
    if (r[1].startsWith('/docs/') && !r[1].startsWith('/docs/next/')) redirects[r[1].replace(/\/$/, '')] = r[2]
  }
}
const docMap = {
  upstreamCommit: fs.existsSync(path.join(ROOT, 'upstream/COMMIT'))
    ? fs.readFileSync(path.join(ROOT, 'upstream/COMMIT'), 'utf8').trim()
    : null,
  docs: metas.filter((m) => !m.hidden).map(({ file, id, origin, site }) => ({ file, id, origin, site })),
  redirects,
}
fs.writeFileSync(path.join(ROOT, 'src/doc-map.json'), JSON.stringify(docMap, null, 1) + '\n')

// 5. 사이드바 -------------------------------------------------------------------
async function loadSidebars() {
  const srcTs = fs.readFileSync(path.join(UP_MICROSITE, 'sidebars.ts'), 'utf8')
    .replace(/^import \{ releases \} from '\.\/releases';?$/m, 'const releases: string[] = [];')
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-sidebar-'))
  const file = path.join(tmp, 'sidebars.mts')
  fs.writeFileSync(file, srcTs)
  try {
    return (await import(pathToFileURL(file).href)).default
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

const byId = new Map(metas.map((m) => [m.id, m]))
const missingLabels = new Set()
const missingDocs = []
function ko(label) {
  if (label in KO_LABELS) return KO_LABELS[label]
  missingLabels.add(label)
  return label
}
function docItem(id, label) {
  const m = byId.get(id)
  if (!m) {
    missingDocs.push(id)
    return null
  }
  return label ? { label, slug: m.slug } : { slug: m.slug }
}
function toStarlight(item) {
  if (typeof item === 'string') return docItem(item)
  if (item.type === 'doc') return docItem(item.id, item.label && ko(item.label))
  if (item.type === 'category') {
    const items = []
    if (item.link?.type === 'doc') {
      const d = docItem(item.link.id, item.items.length === 0 ? ko(item.label) : undefined)
      if (d) items.push(d)
      if (item.items.length === 0) return d
    }
    items.push(...item.items.map(toStarlight).filter(Boolean))
    return { label: ko(item.label), collapsed: true, items }
  }
  throw new Error('알 수 없는 사이드바 항목: ' + JSON.stringify(item))
}
const sidebars = await loadSidebars()
const sidebar = sidebars.docs.map(toStarlight).filter(Boolean)
fs.writeFileSync(path.join(ROOT, 'src/sidebar.json'), JSON.stringify(sidebar, null, 1) + '\n')
if (missingLabels.size) console.log('한국어 라벨 없음(영어 유지):', [...missingLabels].join(', '))
if (missingDocs.length) console.log('사이드바에 있으나 문서 없음:', missingDocs.join(', '))

const inSidebar = new Set()
JSON.stringify(sidebar, (k, v) => (k === 'slug' && inSidebar.add(v), v))
const notInSidebar = metas.filter((m) => !m.hidden && !inSidebar.has(m.slug)).map((m) => m.file)
console.log(`사이드바 밖 문서 ${notInSidebar.length}개(빌드·접근은 됨)`)

// 6. 번역 배치용 목록 -------------------------------------------------------------
const list = files.map((rel) => ({ path: `docs/${rel}`, bytes: fs.statSync(path.join(UP_DOCS, rel)).size }))
fs.writeFileSync(path.join(ROOT, 'scripts/files.json'), JSON.stringify(list, null, 1) + '\n')
console.log(`files.json: ${list.length}개, ${list.reduce((a, b) => a + b.bytes, 0)} bytes`)
