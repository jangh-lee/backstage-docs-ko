#!/usr/bin/env node
// 템플릿의 공통 파일을 이 저장소에 맞춘다.
//
// 사용법: npm run sync-core -- [--from <템플릿 경로 또는 git URL>] [--ref <브랜치·태그>] [--check]
//   --check  파일을 바꾸지 않고, 차이가 있으면 종료코드 1.
// 템플릿은 커밋된 내용만 가져온다.

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SHARED_FILES = ['.github/workflows/deploy.yml', 'public/code-highlight.js', 'public/sidebar-toggle.js']
const VERSION = 'core/VERSION'

const { values } = parseArgs({
  options: {
    from: { type: 'string', default: 'https://github.com/jangh-lee/docs-ko-template.git' },
    ref: { type: 'string', default: 'main' },
    check: { type: 'boolean', default: false },
  },
})

function sharedFiles(root) {
  const core = fs
    .readdirSync(path.join(root, 'core'), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => path.relative(root, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
  return [...core, ...SHARED_FILES].filter((f) => f !== VERSION && fs.existsSync(path.join(root, f)))
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-ko-core-'))
try {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
  git('clone', '--quiet', '--depth', '1', `--branch=${values.ref}`, '--', values.from, tmp)
  const commit = git('-C', tmp, 'rev-parse', 'HEAD')

  const wanted = sharedFiles(tmp)
  if (!wanted.includes('core/sync.mjs')) throw new Error(`템플릿 저장소가 아님: ${values.from}`)
  const changed = wanted.filter((f) => {
    const dest = path.join(ROOT, f)
    return !fs.existsSync(dest) || !fs.readFileSync(dest).equals(fs.readFileSync(path.join(tmp, f)))
  })
  const removed = sharedFiles(ROOT).filter((f) => f.startsWith('core/') && !wanted.includes(f))

  for (const f of changed) console.log(`변경 ${f}`)
  for (const f of removed) console.log(`삭제 ${f}`)
  if (values.check) {
    process.exitCode = changed.length + removed.length ? 1 : 0
  } else {
    for (const f of changed) {
      fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true })
      fs.copyFileSync(path.join(tmp, f), path.join(ROOT, f))
    }
    for (const f of removed) fs.rmSync(path.join(ROOT, f))
    fs.writeFileSync(path.join(ROOT, VERSION), commit + '\n')
  }
  console.log(`${changed.length + removed.length}개 차이, 템플릿 ${commit.slice(0, 7)}`)
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}
