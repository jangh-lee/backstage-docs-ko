import { defineRouteMiddleware } from '@astrojs/starlight/route-data'

// 편집 링크를 원문 저장소의 docs/ 경로(backstage/backstage master)로 바꾼다.
const PREFIX = 'src/content/docs/'
export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute
  const filePath = route.entry.filePath
  if (route.editUrl && filePath?.startsWith(PREFIX + 'docs/')) {
    route.editUrl = new URL(`https://github.com/backstage/backstage/edit/master/${filePath.slice(PREFIX.length)}`)
  }
})
