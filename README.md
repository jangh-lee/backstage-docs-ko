# Backstage 한국어 문서

> **[번역 규칙과 용어집](번역규칙.md)**을 번역 전에 먼저 확인하세요.

[Backstage 공식 문서](https://backstage.io/docs/)를 한국어로 옮기는 문서 사이트입니다. Astro Starlight로 만들고 GitHub Pages로 배포합니다.

## 번역 범위

| 항목 | 내용 |
| --- | --- |
| 원문 | [backstage/backstage](https://github.com/backstage/backstage) `docs/` |
| 기준 커밋 | `76bdc5271abb684a869baf9a56d58af210b007b9` (2026-12-18, v1.58.0) |
| 대상 | `docs/releases/`(릴리스 노트 310개)를 뺀 md 469개와 이미지 |
| 번역문 | `src/content/docs/docs/` (원문과 같은 상대 경로) |
| 원문 대조본 | `upstream/docs/` (md만, 빌드 대상 아님) |
| 배치 목록 | `scripts/files.json` (경로·바이트 469개, 3,672,126 bytes) |
| 상태 | 469개 모두 번역 완료(번역기준일 2026-12-20) |
| 검사 | `check-translation.py` 469개 통과, 빌드 465페이지, 깨진 내부 링크·앵커 0개 |

- 사이트에 나오지 않는 파일: `__meta__.md` 6개(밑줄로 시작), `.release-notes-template.md`(`draft: true`). 나머지 462개가 페이지가 됩니다.
- 번역 대상: 본문, 제목, frontmatter `title`·`description`·`sidebar.label`, 표, 이미지 대체 텍스트, 코드 블록 안 설명 주석. 코드, 설정 키, 링크 대상, 오류 메시지 원문은 그대로 둡니다.
- 번역한 제목 때문에 사라진 영어 앵커 중 다른 문서가 쓰는 것은 `<a id="영어-앵커"></a>`로 보존합니다.
- 원문 주소를 그대로 씁니다. 예: `/docs/features/software-catalog/`, `/docs/backend-system/architecture/`(원문 `/docs/backend-system/architecture/index`).

## 구조

| 경로 | 내용 |
| --- | --- |
| `astro.config.mjs` | 사이트 설정, 링크 재작성(`rewriteInternalLinks`) |
| `src/content/docs/docs/` | 문서와 이미지 |
| `src/sidebar.json` | 사이드바(`microsite/sidebars.ts`에서 생성) |
| `src/doc-map.json` | 원문 파일·문서 id·원문 주소·사이트 주소 대응표(생성) |
| `src/components/PageTitle.astro` | 번역 안내·원문 링크 |
| `src/routeData.ts` | 편집 링크를 원문 저장소 `docs/` 경로로 연결 |
| `src/pages/` | `/`, `/docs/`를 랜딩 문서(`docs/landing-page/doc-landing-page`)로 이동 |
| `scripts/convert.mjs` | Docusaurus → Starlight 변환 |
| `scripts/sidebar-labels.mjs` | 사이드바 카테고리 한국어 라벨 |
| `scripts/check-links.mjs` | 빌드 결과 내부 링크·앵커 검사 |
| `scripts/check-translation.py` | 원문 대비 번역 구조 검사(코드·링크·aside·제목 수, 영어 잔존) |
| `scripts/check-translation-ignore.txt` | 검사에서 뺄 의도된 영어 줄(고유명사 제목, 오류 메시지 원문) |
| `upstream/` | 원문 md, `microsite/sidebars.ts`, `microsite/docusaurus.config.ts`, `COMMIT` |

## Docusaurus → Starlight 변환

`node scripts/convert.mjs`가 처리합니다. 이미 있는 문서는 건너뛰고 `--force`를 주면 덮어씁니다.

| 종류 | 처리 | 개수 |
| --- | --- | --- |
| frontmatter `id` | 원문 주소가 Astro 기본 주소와 다르면 `slug` 지정, `id` 삭제 | slug 132 |
| frontmatter `sidebar_label` | `sidebar.label` | |
| 본문 첫 줄 `# 제목` | `title`로 옮기고 본문에서 삭제. 원래 `title`은 `sidebar.label`로 | 14 |
| frontmatter 없음, 제목 없음 | 파일 이름(id)을 `title`로 | 9 |
| `:::info` / `:::warning` | `:::note` / `:::caution` | 44 / 22 |
| `:::note 제목` | `:::note[제목]` | 3 |
| `## 제목 {#id}` | `<a id="id"></a>` + `## 제목` | 3 |
| 점으로 시작하는 파일 | `draft: true` | 1 |
| draw.io SVG | 루트 `<svg>`의 편집용 `content` 속성 삭제(Astro가 크기를 못 읽어 빌드 실패) | 20 |

- 코드 블록 안은 바꾸지 않습니다.
- `.md`는 Docusaurus 설정(`format: 'detect'`)과 같이 CommonMark로 처리되므로 `{/* */}`, `import`, `<details>`, HTML 표는 고칠 필요가 없었습니다.
- 링크는 원문 파일을 고치지 않고 빌드할 때 바꿉니다(`astro.config.mjs`).
  - 상대 경로 `.md` 링크 → 이 사이트 주소(base 포함)
  - `/docs/...`, `https://backstage.io/docs/...` → 번역 범위 안이면 이 사이트, 밖이면 backstage.io
  - 그 밖의 `/...` → backstage.io
  - 마크다운 안 HTML의 `<a href>`도 같은 규칙
  - 원문 리다이렉트(`docusaurus.config.ts`의 `/docs/...` 항목)도 반영

## 원문 갱신

```bash
git -C <backstage 체크아웃> pull
node scripts/convert.mjs --upstream <backstage 체크아웃>
```

`upstream/docs`, 이미지, `src/doc-map.json`, `src/sidebar.json`, `scripts/files.json`을 다시 만들고 새 문서만 변환합니다. 바뀐 원문은 `git diff upstream/docs`로 보고 번역문에 반영합니다. 링크 재작성 규칙을 바꾼 뒤에는 `node_modules/.astro`를 지우고 빌드합니다(콘텐츠 캐시).

## 로컬에서 실행

```bash
npm install
npm run dev
```

빌드와 검사:

```bash
npm run build
node scripts/check-links.mjs
python3 -I scripts/check-translation.py $(node -e "console.log(require('./scripts/files.json').map(f=>'src/content/docs/'+f.path).join(' '))")
```

## 배포

`main` 브랜치에 푸시하면 [GitHub Actions](.github/workflows/deploy.yml)가 빌드해서 GitHub Pages에 올립니다. 저장소 **Settings → Pages → Source**를 **GitHub Actions**로 설정해야 합니다.

## 라이선스

원문은 [backstage/backstage](https://github.com/backstage/backstage)이며 Apache License 2.0으로 배포됩니다([LICENSE](LICENSE)). 이 저장소의 번역문도 같은 라이선스를 따릅니다.
