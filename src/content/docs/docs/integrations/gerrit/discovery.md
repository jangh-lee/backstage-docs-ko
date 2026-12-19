---
title: Gerrit 디스커버리
description: Gerrit 리포지터리에서 카탈로그 엔티티를 자동으로 찾기
sidebar:
  label: 디스커버리
---

Gerrit 통합에는 Gerrit 리포지터리에서 카탈로그 엔티티를 찾는 전용 엔티티 프로바이더가 있다.
이 프로바이더는 Gerrit의 "List Projects" API로 리포지터리 목록을 가져오고,
조건에 맞는 프로젝트의 루트에 있는 `catalog-info.yaml` 파일을 모두 자동으로 수집한다.

## 설치

이 프로바이더는 기본 프로바이더가 아니므로 먼저 Gerrit 프로바이더 플러그인을
설치해야 한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-gerrit
```

그다음 백엔드에 다음 줄을 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend-module-gerrit'));
/* highlight-add-end */
```

## 설정

디스커버리 프로세서를 사용하려면 Gerrit 통합을
[설정](locations.md)해야 한다. 그다음 프로바이더를 원하는 만큼 추가할 수 있다.

```yaml
# app-config.yaml
catalog:
  providers:
    gerrit:
      yourProviderId: # 설정이 바뀌어도 데이터셋·프로바이더를 식별한다
        host: gerrit-your-company.com
        branch: master # 선택. 기본값은 리포지터리의 기본 브랜치
        query: 'state=ACTIVE&prefix=webapps'
        catalogPath: 'catalog-info.yaml' # 선택. 기본값은 catalog-info.yaml
        schedule:
          # cron, ISO duration, 코드에서 쓰는 "human duration" 형식을 지원한다
          frequency: { minutes: 30 }
          # ISO duration, 코드에서 쓰는 "human duration" 형식을 지원한다
          timeout: { minutes: 3 }
      backend:
        host: gerrit-your-company.com
        branch: master # Optional
        query: 'state=ACTIVE&prefix=backend'
        # catalogPath는 minimatch 라이브러리가 지원하는 글롭 패턴이 될 수 있다
        catalogPath: '{**/catalog-info.{yml,yaml},**/.catalog-info/*.{yml,yaml}}'
```

프로바이더 설정은 다음 항목으로 구성된다.

- **`host`**: 사용할 Gerrit 통합의 호스트.
- **`branch`** _(선택)_: 카탈로그 엔티티를 찾을 브랜치(기본값은 리포지터리의 기본 브랜치).
- **`query`**: 이 문자열은 "List Project" API의 인자로 그대로 쓰인다.
  카탈로그 파일이 없는 프로젝트를 제외하도록 여기에 필터를 두는 것이 일반적이다.
- **`catalogPath`**: Backstage 매니페스트가 있는 위치로, 리포지터리 루트 기준 상대 경로. 여러 파일을 불러오도록 [`minimatch`](https://github.com/isaacs/minimatch)가 지원하는 글롭 패턴도 쓸 수 있다.
