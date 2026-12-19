// @ts-check
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'astro/config'
import mermaid from 'astro-mermaid'
import starlight from '@astrojs/starlight'
import docMap from './src/doc-map.json' with { type: 'json' }
import sidebar from './src/sidebar.json' with { type: 'json' }

// GitHub Pages 배포 주소. 워크플로가 SITE_URL / BASE_PATH 를 넣어 줍니다.
const site = process.env.SITE_URL || 'http://localhost:4321'
const base = (process.env.BASE_PATH || '/').replace(/\/$/, '')

const ORIGIN = 'https://backstage.io'
const DOCS_DIR = fileURLToPath(new URL('./src/content/docs/docs/', import.meta.url))
const byFile = new Map(docMap.docs.map((d) => [d.file, d.site]))
const byPath = new Map()
for (const d of docMap.docs) {
  byPath.set(d.origin, d.site)
  byPath.set('/docs/' + d.id, d.site)
}

/** 원문 사이트 경로(/docs/...)를 이 사이트 경로로 바꾼다. 없으면 undefined. */
function resolveDocsPath(p, depth = 0) {
  const key = decodeURIComponent(p).replace(/\/$/, '') || '/'
  if (byPath.has(key)) return { site: byPath.get(key), hash: '' }
  const to = docMap.redirects[key]
  if (to && depth < 3) {
    const [toPath, toHash] = to.split('#')
    const r = resolveDocsPath(toPath, depth + 1)
    if (r) return { site: r.site, hash: toHash ? '#' + toHash : r.hash }
  }
  return undefined
}

function splitHref(href) {
  const i = href.search(/[?#]/)
  return i < 0 ? [href, ''] : [href.slice(0, i), href.slice(i)]
}

/** 링크 하나를 이 사이트 기준으로 바꾼다. 바꿀 필요가 없으면 undefined. rel은 docs/ 기준 원문 파일 경로. */
function rewriteHref(href, rel) {
  const [p, rest] = splitHref(href)
  const hash = rest.includes('#') ? rest.slice(rest.indexOf('#')) : ''
  if (/^https?:\/\/backstage\.io\/docs(\/|$)/.test(p)) {
    const r = resolveDocsPath(p.replace(/^https?:\/\/backstage\.io/, ''))
    return r ? base + r.site + (hash || r.hash) : undefined
  }
  if (p.startsWith('/') && !p.startsWith('//')) {
    const r = p === '/docs' || p.startsWith('/docs/') ? resolveDocsPath(p) : undefined
    return r ? base + r.site + (hash || r.hash) : ORIGIN + href
  }
  if (rel !== null && /\.mdx?$/.test(p) && !/^[a-z][a-z0-9+.-]*:/i.test(p)) {
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(rel), decodeURIComponent(p)))
    const site = byFile.get(target)
    return site
      ? base + site + hash
      : ORIGIN + '/docs/' + target.replace(/\.mdx?$/, '').replace(/(^|\/)(index|README)$/i, '') + hash
  }
  return undefined
}

/**
 * 문서 안의 링크를 이 사이트에서 동작하게 바꾸는 rehype 플러그인입니다.
 * - 상대 경로 .md 링크: 원문 파일 위치를 기준으로 해석해 번역 문서 주소로 바꿉니다.
 * - /docs/... 와 https://backstage.io/docs/... 링크: 번역 범위 안이면 이 사이트(base 포함)로 연결합니다.
 * - 번역 범위 밖(releases 등)이나 docs 밖 경로는 원문(backstage.io)으로 연결합니다.
 * - 마크다운 안의 HTML(<a href="...">)도 같은 규칙으로 바꿉니다.
 */
function rewriteInternalLinks() {
  return (tree, file) => {
    const filePath = file?.path || file?.history?.[0] || ''
    const rel = filePath.startsWith(DOCS_DIR) ? path.relative(DOCS_DIR, filePath).split(path.sep).join('/') : null
    const visit = (node) => {
      if (node.type === 'element' && node.tagName === 'a' && typeof node.properties?.href === 'string') {
        const out = rewriteHref(node.properties.href, rel)
        if (out) node.properties.href = out
      } else if (node.type === 'raw' && typeof node.value === 'string' && node.value.includes('href=')) {
        node.value = node.value.replace(/(<a\s[^>]*?href=)(["'])(.*?)\2/g, (m, pre, q, href) => {
          const out = rewriteHref(href, rel)
          return out ? `${pre}${q}${out}${q}` : m
        })
      }
      node.children?.forEach(visit)
    }
    visit(tree)
  }
}

export default defineConfig({
  site,
  base: base || '/',
  markdown: { rehypePlugins: [rewriteInternalLinks] },
  integrations: [
    mermaid(),
    starlight({
      title: 'Backstage 한국어 문서',
      description: 'Backstage 공식 문서(docs)의 한국어 번역입니다.',
      defaultLocale: 'root',
      locales: { root: { label: '한국어', lang: 'ko' } },
      favicon: '/favicon.svg',
      customCss: ['./src/styles/custom.css'],
      components: { PageTitle: './src/components/PageTitle.astro' },
      routeMiddleware: './src/routeData.ts',
      head: [
        { tag: 'script', attrs: { src: `${base}/sidebar-toggle.js` } },
        { tag: 'script', attrs: { src: `${base}/code-highlight.js`, defer: true } },
      ],
      // 실제 편집 주소는 src/routeData.ts 가 원문 경로(docs/...)로 다시 계산합니다.
      editLink: { baseUrl: 'https://github.com/backstage/backstage/edit/master/' },
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/backstage/backstage' },
      ],
      // scripts/convert.mjs 가 microsite/sidebars.ts 에서 만든다.
      sidebar,
    }),
  ],
})
