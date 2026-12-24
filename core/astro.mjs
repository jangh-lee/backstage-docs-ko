import starlight from '@astrojs/starlight'
import { defineConfig } from 'astro/config'
import mermaid from 'astro-mermaid'
import { rewriteLinks } from './links.mjs'

/** site.config.mjs 값으로 Astro 설정을 만든다. SITE_URL, BASE_PATH는 배포 워크플로가 넣는다. */
export function defineDocsSite(config) {
  const base = (process.env.BASE_PATH || '/').replace(/\/$/, '')
  const { upstream } = config
  return defineConfig({
    site: process.env.SITE_URL || 'http://localhost:4321',
    base: base || '/',
    markdown: { remarkRehype: { footnoteLabel: '각주' }, rehypePlugins: [rewriteLinks({ origin: upstream.origin, base, docMap: config.docMap })] },
    integrations: [
      mermaid(),
      starlight({
        title: config.title,
        description: config.description,
        defaultLocale: 'root',
        locales: { root: { label: '한국어', lang: 'ko' } },
        favicon: '/favicon.svg',
        customCss: ['./core/custom.css', ...(config.customCss ?? [])],
        components: { PageTitle: './core/PageTitle.astro' },
        routeMiddleware: './core/routeData.ts',
        head: [
          { tag: 'script', attrs: { src: `${base}/sidebar-toggle.js` } },
          { tag: 'script', attrs: { src: `${base}/code-highlight.js`, defer: true } },
        ],
        editLink: { baseUrl: `${upstream.repo}/edit/${upstream.branch}/` },
        social: [{ icon: 'github', label: 'GitHub', href: config.github ?? upstream.repo }],
        sidebar: config.sidebar,
      }),
    ],
  })
}
