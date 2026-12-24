import { defineRouteMiddleware } from '@astrojs/starlight/route-data'
import config from '../site.config.mjs'

const PREFIX = 'src/content/docs/docs/'
const { repo, branch, docsPath } = config.upstream

// 편집 링크를 원문 저장소의 문서 경로로 바꾼다.
export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute
  const filePath = route.entry.filePath
  if (route.editUrl && filePath?.startsWith(PREFIX)) {
    route.editUrl = new URL(`${repo}/edit/${branch}/${docsPath}/${filePath.slice(PREFIX.length)}`)
  }
})
