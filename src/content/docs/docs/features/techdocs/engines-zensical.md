---
title: Zensical 엔진
description: techdocs-backend-module-zensical 모듈로 Zensical을 사용해 TechDocs 사이트 빌드하기
---

:::note[실험적 기능]

Zensical 엔진은 새로 나온 기능이라 마이너 릴리스에서 바뀔 수 있다. 기본 엔진은
여전히 MkDocs다.

:::

[Zensical](https://zensical.org)은 Material for MkDocs를 만든 팀이 개발한 문서
엔진이다. MkDocs와 같은 `mkdocs.yml`과 `docs/` 폴더를 읽으므로, 기존 TechDocs
프로젝트는 구조를 바꾸지 않고 엔진을 바꿀 수 있다. TechDocs가 엔진을 고르는
방식은 [문서 엔진](./engines.md)을 참고한다.

## 모듈 설치

백엔드에 모듈을 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-techdocs-backend-module-zensical
```

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-techdocs-backend'));
/* highlight-add-next-line */
backend.add(import('@backstage/plugin-techdocs-backend-module-zensical'));
```

## 엔티티에 Zensical 사용하기

엔티티에 어노테이션을 단다.

```yaml title="catalog-info.yaml"
metadata:
  annotations:
    backstage.io/techdocs-ref: dir:.
    # highlight-add-next-line
    backstage.io/techdocs-engine: zensical
```

또는 어노테이션이 없는 모든 엔티티의 기본 엔진을 Zensical로 정한다.

```yaml title="app-config.yaml"
techdocs:
  generator:
    defaultEngine: zensical
```

`backstage.io/techdocs-engine: mkdocs` 어노테이션이 달린 엔티티는 어느 경우든
계속 MkDocs를 쓴다.

## 설정

```yaml title="app-config.yaml"
techdocs:
  generator:
    runIn: docker # 또는 'local'
    zensical:
      dockerImage: ghcr.io/backstage/techdocs-zensical:<tag>
```

<a id="docker-image"></a>

### Docker 이미지

`techdocs.generator.zensical.dockerImage`

(선택) `runIn`이 `docker`일 때 쓰는 이미지다. 기본값은 고정된 릴리스의
`ghcr.io/backstage/techdocs-zensical`이다. 직접 설정한다면 새 이미지가 게시될 때
빌드가 바뀌지 않도록 `latest` 대신 릴리스 태그를 고정한다. TechDocs는 이미지의
진입점과 상관없이 컨테이너에서 항상 `zensical` 명령을 실행한다.

`techdocs.generator.dockerImage`는 MkDocs 이미지용 설정이므로 Zensical 빌드는
이를 무시한다. 사용자 정의 MkDocs 이미지를 쓴다면 `zensical.dockerImage`를 따로
설정한다.

<a id="running-locally"></a>

### 로컬에서 실행하기

`runIn: local`이면 TechDocs는 백엔드의 `PATH`에서 `zensical`을 실행한다.
Zensical과 TechDocs가 켜는 마크다운 확장을 설치한다.

```bash
pip install zensical plantuml-markdown markdown-graphviz-inline mdx_truly_sane_lists
```

<a id="other-settings"></a>

### 기타 설정

다음 제너레이터 설정은 Zensical 빌드에도 적용된다.

- `techdocs.generator.pullImage`와 `pullOptions`
- `techdocs.generator.mkdocs.legacyCopyReadmeMdToIndexMd`
- `techdocs.generator.mkdocs.dangerouslyAllowAdditionalKeys`,
  `dangerouslyAllowAdditionalPlugins`,
  `dangerouslyAllowAdditionalExtensions`

다음 설정은 MkDocs에만 영향을 주며 Zensical 빌드는 이를 무시한다.
`omitTechdocsCorePlugin`, `defaultPlugins`, `disableExternalFonts`.

:::caution[공유 허용 목록]

Zensical 빌드는 MkDocs와 같은 허용 목록으로 `mkdocs.yml`을 정제한다.
`dangerouslyAllowAdditionalKeys`,
`dangerouslyAllowAdditionalPlugins`,
`dangerouslyAllowAdditionalExtensions` 설정은
`techdocs.generator.mkdocs` 아래에 있지만 두 엔진 모두에 적용된다. 그래서 한쪽의
허용 목록을 완화하면 다른 쪽도 완화된다.

:::

## MkDocs 빌드와 다른 점

MkDocs 빌드는 `techdocs-core` 플러그인에 의존하는데, Zensical은 이 플러그인을
불러올 수 없다. 대신 TechDocs는 빌드마다 `mkdocs.yml`의 임시 사본에 아래의
Zensical 전용 변경 사항을 쓰고, 빌드가 끝나면 이를 지운다.

- TechDocs는 admonition, 탭, snippets, PlantUML처럼 `techdocs-core`가 켰을
  마크다운 확장을 추가한다. 이 중 하나를 직접 설정하면 그 옵션이 우선한다. 단
  `pymdownx.snippets`는 예외다. TechDocs는 snippets 옵션을 무시하고 항상
  `restrict_base_path: true`를 설정하므로, snippets는 프로젝트 밖의 파일을 포함할
  수 없다.
- TechDocs는 테마를 Material로 설정하고 나머지 `theme` 설정은 유지한다. 단
  `palette`와 `custom_dir`은 TechDocs 프론트엔드가 라이트 모드와 다크 모드를
  제어할 수 있도록 제거한다. `theme.features`는 유지하고 `navigation.footer`를
  추가한다.
- TechDocs는 `plugins`에서 `techdocs-core`를 제거하고 나머지는 유지한다.
- TechDocs는 Zensical의 검색 출력을 TechDocs 검색 콜레이터가 읽는 형식으로
  변환하므로, 검색은 별도 변경 없이 동작한다.
- TechDocs가 Zensical 빌드에 `repo_url`이나 `edit_uri`를 설정하지 않으므로
  "Edit this page" 버튼은 아직 동작하지 않는다.

## CLI로 로컬에서 미리 보기

[TechDocs CLI](./cli.md)도 같은 어노테이션을 읽는다. 또는 `--engine`을 넘길 수
있다.

```bash
techdocs-cli serve --engine zensical
techdocs-cli generate --engine zensical
```

Docker 없이 쓰려면 [로컬에서 실행하기](#running-locally)에서 설명한 대로
Zensical을 설치해야 한다.
