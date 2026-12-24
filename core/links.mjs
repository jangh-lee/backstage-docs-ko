import path from 'node:path'

const DOCS_DIR = path.resolve('src/content/docs/docs')

function splitHref(href) {
  const i = href.search(/[?#]/)
  return i < 0 ? [href, ''] : [href.slice(0, i), href.slice(i)]
}

/** 원문 주소와 이 사이트 주소의 경로가 같은 경우 */
function pathRewriter({ origin, base }) {
  return (href) => {
    if (!href.startsWith('/') || href.startsWith('//')) return undefined
    const isDocs = splitHref(href)[0] === '/docs' || href.startsWith('/docs/')
    return (isDocs ? base : origin) + href
  }
}

/** 원문 파일·주소 대응표(doc-map.json)로 바꾸는 경우 */
function docMapRewriter({ origin, base, docMap }) {
  const byFile = new Map(docMap.docs.map((d) => [d.file, d.site]))
  const byPath = new Map()
  for (const d of docMap.docs) {
    byPath.set(d.origin, d.site)
    byPath.set('/docs/' + d.id, d.site)
  }

  function resolve(p, depth = 0) {
    const key = decodeURIComponent(p).replace(/\/$/, '') || '/'
    if (byPath.has(key)) return { site: byPath.get(key), hash: '' }
    const to = docMap.redirects?.[key]
    if (to && depth < 3) {
      const [toPath, toHash] = to.split('#')
      const r = resolve(toPath, depth + 1)
      if (r) return { site: r.site, hash: toHash ? '#' + toHash : r.hash }
    }
    return undefined
  }

  const host = new URL(origin).host
  return (href, rel) => {
    const [p, rest] = splitHref(href)
    const hash = rest.includes('#') ? rest.slice(rest.indexOf('#')) : ''
    const absolute = p.match(/^https?:\/\/([^/]+)(\/docs(?:\/.*)?)$/)
    if (absolute && absolute[1] === host) {
      const r = resolve(absolute[2])
      return r ? base + r.site + (hash || r.hash) : undefined
    }
    if (p.startsWith('/') && !p.startsWith('//')) {
      const r = p === '/docs' || p.startsWith('/docs/') ? resolve(p) : undefined
      return r ? base + r.site + (hash || r.hash) : origin + href
    }
    if (rel !== null && /\.mdx?$/.test(p) && !/^[a-z][a-z0-9+.-]*:/i.test(p)) {
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(rel), decodeURIComponent(p)))
      const site = byFile.get(target)
      return site
        ? base + site + hash
        : origin + '/docs/' + target.replace(/\.mdx?$/, '').replace(/(^|\/)(index|README)$/i, '') + hash
    }
    return undefined
  }
}

/** 본문 링크를 이 사이트 주소나 원문 사이트 주소로 바꾸는 rehype 플러그인 */
export function rewriteLinks({ origin, base, docMap }) {
  const rewrite = docMap ? docMapRewriter({ origin, base, docMap }) : pathRewriter({ origin, base })
  return () => (tree, file) => {
    const filePath = file?.path || file?.history?.[0] || ''
    const rel = filePath.startsWith(DOCS_DIR + path.sep)
      ? path.relative(DOCS_DIR, filePath).split(path.sep).join('/')
      : null
    const visit = (node) => {
      if (node.type === 'element' && node.tagName === 'a' && typeof node.properties?.href === 'string') {
        node.properties.href = rewrite(node.properties.href, rel) ?? node.properties.href
      } else if (node.type === 'raw' && typeof node.value === 'string' && node.value.includes('href=')) {
        node.value = node.value.replace(/(<a\s[^>]*?href=)(["'])(.*?)\2/g, (m, pre, q, href) => {
          const out = rewrite(href, rel)
          return out ? `${pre}${q}${out}${q}` : m
        })
      }
      node.children?.forEach(visit)
    }
    visit(tree)
  }
}
