import type { StarlightUserConfig } from '@astrojs/starlight/types'

/** source: 원문 파일 경로가 file과 다를 때 docsPath 기준 경로 */
export interface DocMap {
  docs: { file: string; id: string; origin: string; site: string; source?: string }[]
  redirects?: Record<string, string>
}

export interface SiteConfig {
  /** 원문 제품 이름 */
  name: string
  title: string
  description: string
  /** 번역기준일(YYYY-MM-DD) */
  translatedAt: string
  upstream: {
    /** 원문 사이트 주소. 끝에 /를 붙이지 않는다. */
    origin: string
    /** 원문 저장소 주소 */
    repo: string
    branch: string
    /** 원문 저장소의 문서 폴더. 끝에 /를 붙이지 않는다. */
    docsPath: string
    commit: string
    version: string
  }
  sidebar: StarlightUserConfig['sidebar']
  /** 머리글 GitHub 링크. 기본값은 upstream.repo */
  github?: string
  /** 원문 주소와 사이트 주소가 다를 때 쓰는 대응표(src/doc-map.json) */
  docMap?: DocMap
  /** 번역하지 않는 원문 경로. 링크 검사 집계에서 뺀다. 예: '/docs/releases/' */
  untranslated?: string[]
  /** 원문이 쓰는 추가 frontmatter 필드 */
  extraFrontmatter?: string[]
  /** 페이지 안내에 표시할 원문 라이선스 */
  license?: { name: string; url: string }
  customCss?: string[]
}
