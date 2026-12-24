import { docsLoader } from '@astrojs/starlight/loaders'
import { docsSchema } from '@astrojs/starlight/schema'
import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'
import config from '../site.config.mjs'

// 원문이 쓰는 추가 frontmatter 필드를 선택 문자열로 허용한다.
const fields: string[] = config.extraFrontmatter ?? []
const extra = z.object(Object.fromEntries(fields.map((name) => [name, z.string().optional()])))

export const docs = defineCollection({ loader: docsLoader(), schema: docsSchema({ extend: extra }) })
