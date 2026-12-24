import docMap from './src/doc-map.json' with { type: 'json' }
import sidebar from './src/sidebar.json' with { type: 'json' }

/** @type {import('./core/types').SiteConfig} */
export default {
  name: 'Backstage',
  title: 'Backstage 한국어 문서',
  description: 'Backstage 공식 문서(docs)의 한국어 번역입니다.',
  translatedAt: '2026-12-20',
  upstream: {
    origin: 'https://backstage.io',
    repo: 'https://github.com/backstage/backstage',
    branch: 'master',
    docsPath: 'docs',
    commit: '76bdc5271abb684a869baf9a56d58af210b007b9',
    version: 'v1.58.0',
  },
  docMap,
  untranslated: ['/docs/releases/'],
  // scripts/convert.mjs가 microsite/sidebars.ts에서 만든다.
  sidebar,
}
