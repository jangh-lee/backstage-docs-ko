---
title: 문서 엔진
description: TechDocs가 각 사이트를 빌드할 문서 엔진을 고르는 방식과 사용할 수 있는 엔진
---

TechDocs는 <em>문서 엔진</em>으로 마크다운을 문서 사이트로 바꾼다. 모든 엔진이 같은
`mkdocs.yml`과 `docs/` 폴더를 읽으므로, 엔진을 바꿔도 문서 구조를 바꿀 필요가
없다.

## 사용할 수 있는 엔진

| 엔진       | 패키지                                               | 상태        |
| ---------- | ---------------------------------------------------- | ----------- |
| `mkdocs`   | `@backstage/plugin-techdocs-backend`에 내장          | 기본값      |
| `zensical` | `@backstage/plugin-techdocs-backend-module-zensical` | 실험적 기능 |

`mkdocs` 엔진은
[`mkdocs-techdocs-core`](https://github.com/backstage/mkdocs-techdocs-core)
플러그인과 함께 [MkDocs](https://www.mkdocs.org/)를 실행한다. TechDocs가 처음부터
써 온 엔진이며 계속 기본값으로 남는다.

`zensical` 엔진은 Material for MkDocs의 후속인 [Zensical](https://zensical.org)을
실행한다. 설정 방법은 [Zensical 엔진](./engines-zensical.md)을 참고한다.

## 엔진을 고르는 방식

### TechDocs 백엔드

백엔드는 엔티티마다 다음 순서로 엔진을 고른다.

1. 엔티티에 `backstage.io/techdocs-engine` 어노테이션이 있으면 그 값.
2. 없으면 `app-config.yaml`의 `techdocs.generator.defaultEngine`.
3. 그것도 없으면 `mkdocs`.

```yaml title="catalog-info.yaml"
metadata:
  annotations:
    backstage.io/techdocs-ref: dir:.
    backstage.io/techdocs-engine: zensical
```

```yaml title="app-config.yaml"
techdocs:
  generator:
    defaultEngine: zensical
```

엔진은 설치되어 있어야 한다. 엔티티나 `defaultEngine`이 제너레이터가 등록되지 않은
엔진을 지정하면 빌드가 실패하고, 오류에 등록된 엔진 목록이 나온다. 또한
`defaultEngine`이 등록되지 않았으면 백엔드가 시작할 때 경고를 기록한다.
`techdocs`를 `mkdocs`의 별칭으로 쓸 수 있다.

### TechDocs CLI

`techdocs-cli generate`, `serve`, `serve:raw`는 다음 순서로 엔진을 고른다.

1. `--engine` 플래그를 넘겼으면 그 값.
2. 없으면 문서 옆에 있는 `catalog-info.yaml`의 `backstage.io/techdocs-engine`
   어노테이션.
3. 그것도 없으면 `mkdocs`.

자세한 내용은 [TechDocs CLI](./cli.md)를 참고한다.

## 사이트를 빌드한 엔진 확인하기

생성된 사이트는 `techdocs_metadata.json`에 엔진을 기록한다.

```json
{ "site_name": "My docs", "engine": "zensical", "...": "..." }
```

엔진 개념이 도입되기 전에 게시된 사이트에는 `engine` 필드가 없으며 MkDocs로
빌드된 것이다.

## 공통 동작

MkDocs와 Zensical은 같은 TechDocs 파이프라인을 거치므로 다음은 두 엔진에서 똑같이
동작한다.

- 소스는 `backstage.io/techdocs-ref` 어노테이션을 바탕으로 준비한다.
- `mkdocs.yml`은 같은 허용 목록으로 정제한다.
  `techdocs.generator.mkdocs.dangerouslyAllow*` 옵션은 두 엔진 모두에 적용되므로
  한쪽의 허용 목록을 완화하면 다른 쪽도 완화된다.
- 사이트는 설정된 스토리지에 게시되며, TechDocs 검색 콜레이터가 읽는 형식의 검색
  인덱스가 함께 게시된다.
- `techdocs.generator.runIn`, `pullImage`, `pullOptions` 설정은 두 엔진 모두에
  적용된다. Docker 이미지 설정은 엔진마다 따로 있다.
