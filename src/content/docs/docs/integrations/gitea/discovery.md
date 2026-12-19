---
title: Gitea 디스커버리
description: Gitea 리포지터리에서 카탈로그 엔티티를 자동으로 찾기
sidebar:
  label: 디스커버리
---

Gitea 통합에는 Gitea 리포지터리에서 카탈로그 엔티티를 찾는 전용 엔티티 프로바이더가 있다.
이 프로바이더는 Gitea의 "List Projects" API로 리포지터리 목록을 가져오고,
조건에 맞는 프로젝트의 루트에 있는 `catalog-info.yaml` 파일을 모두 자동으로 수집한다.

## 설치

이 프로바이더는 기본 프로바이더가 아니므로 먼저 Gitea 프로바이더 플러그인을
설치해야 한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-gitea
```

그다음 백엔드에 다음 줄을 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend-module-gitea'));
/* highlight-add-end */
```

## 설정

디스커버리 프로바이더를 사용하려면 Gitea 통합을
[설정](locations.md)해야 한다. 그다음 프로바이더를 원하는 만큼 추가할 수 있다.

```yaml
# app-config.yaml
catalog:
  providers:
    gitea:
      yourProviderId: # 설정이 바뀌어도 데이터셋·프로바이더를 식별한다
        organization: 'your-company' # string
        host: gitea-your-company.com
        branch: 'main' # 선택. 생략하면 리포지터리마다 자기 기본 브랜치를 쓴다
        catalogPath: 'catalog-info.yaml' # 선택. 기본값은 catalog-info.yaml
        schedule:
          # cron, ISO duration, 코드에서 쓰는 "human duration" 형식을 지원한다
          frequency: { minutes: 30 }
          # ISO duration, 코드에서 쓰는 "human duration" 형식을 지원한다
          timeout: { minutes: 3 }
```

프로바이더 설정은 다음 항목으로 구성된다.

- **`organization`**: 조직 계정/워크스페이스 이름. 조직을 여러 개 추가하려면 조직마다 프로바이더 설정을 하나씩 추가해야 한다.
- **`host`**: 사용할 Gitea 통합의 호스트.
- **`branch`** _(선택)_: 카탈로그 엔티티를 찾을 브랜치. 생략하면 'main'으로 가정하지 않고 각 리포지터리의 기본 브랜치를 사용한다.
- **`catalogPath`**: Backstage 매니페스트가 있는 위치로, 리포지터리 루트 기준 상대 경로.
