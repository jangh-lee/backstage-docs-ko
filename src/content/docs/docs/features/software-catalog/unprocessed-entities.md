---
title: 처리되지 않은 엔티티
description: 소프트웨어 카탈로그에서 처리되지 않은 엔티티를 보고 진단한다
---

Unprocessed Entities 플러그인은 카탈로그 수집(ingestion) 중에 처리에 실패했거나 대기 상태로 남아 있는 엔티티를 보고 살펴보는 인터페이스를 제공한다.

처리되지 않은 엔티티는 카탈로그에 나타나지 않는 엔티티다. 플러그인은 엔티티 상태를 두 가지로 구분한다.

- **Failed**: 검증 오류나 파싱 오류 때문에 처리할 수 없는 엔티티다.
- **Pending**: 대기열에 들어갔거나 발견되었지만 아직 처리가 끝나지 않은 엔티티다.

<a id="features"></a>

## 기능

<a id="failed-entities"></a>

### 실패한 엔티티

처리에 실패한 엔티티를 오류 메시지, 오류 세부 정보와 함께 볼 수 있다.

![실패한 엔티티 탭](../../assets/software-catalog/catalog-unprocessed-entities-failed.png)

<a id="pending-entities"></a>

### 대기 중인 엔티티

현재 대기 중인 엔티티를 볼 수 있다.

![대기 중인 엔티티 탭](../../assets/software-catalog/catalog-unprocessed-entities-pending.png)

<a id="raw-view"></a>

### 원시 보기

실패 탭과 대기 탭 어디에서든 원시 엔티티 정의를 JSON으로 살펴볼 수 있다.

![원시 엔티티 살펴보기](../../assets/software-catalog/catalog-unprocessed-entities-raw.png)

<a id="requirements"></a>

## 요구 사항

프론트엔드 플러그인을 쓰려면 백엔드에 `@backstage/plugin-catalog-backend-module-unprocessed` 모듈이 설치되어 있어야 한다.

<a id="installation"></a>

## 설치

<a id="1-install-backend-module"></a>

### 1. 백엔드 모듈 설치

백엔드 모듈을 설치한다.

```shell
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-unprocessed
```

`packages/backend/src/index.ts`에서 백엔드에 모듈을 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend-module-unprocessed'));
```

<a id="2-install-frontend-plugin"></a>

### 2. 프론트엔드 플러그인 설치

프론트엔드 플러그인을 설치한다.

```shell
yarn --cwd packages/app add @backstage/plugin-catalog-unprocessed-entities
```

기능 디스커버리(feature discovery)가 플러그인을 자동으로 설치한다. 기능을 직접
등록한다면 `@backstage/plugin-catalog-unprocessed-entities`에서 기본 플러그인을
가져와 앱의 `features`에 추가한다.

```tsx
import { createApp } from '@backstage/frontend-defaults';
import catalogUnprocessedEntities from '@backstage/plugin-catalog-unprocessed-entities';

const app = createApp({
  features: [catalogUnprocessedEntities],
});
```

독립 페이지는 기본적으로 비활성화되어 있다. 라우트를 활성화하려면 `app-config.yaml`에 익스텐션을 추가한다.

```yaml
app:
  extensions:
    - page:catalog-unprocessed-entities
```

:::note
[DevTools](https://github.com/backstage/backstage/tree/master/plugins/devtools) 플러그인이 설치되어 있으면 별도 설정 없이 DevTools의 탭에서도 처리되지 않은 엔티티를 볼 수 있다.
:::

<a id="legacy-frontend-system"></a>

## 레거시 프론트엔드 시스템

앱이 레거시 프론트엔드 시스템을 쓴다면 `packages/app/src/App.tsx`에서 라우트를 직접 등록한다.

```tsx title="packages/app/src/App.tsx"
import { CatalogUnprocessedEntitiesPage } from '@backstage/plugin-catalog-unprocessed-entities';

// AppRoutes 또는 FlatRoutes 안에서:
<Route
  path="/catalog-unprocessed-entities"
  element={<CatalogUnprocessedEntitiesPage />}
/>;
```

<a id="customization"></a>

## 사용자 정의

제공된 페이지 밖에서 처리되지 않은 엔티티를 조회해야 한다면 `catalogUnprocessedEntitiesApiRef`를 쓴다.

```ts
import { catalogUnprocessedEntitiesApiRef } from '@backstage/plugin-catalog-unprocessed-entities';
import { useApi } from '@backstage/core-plugin-api';

const catalogUnprocessedEntitiesApi = useApi(catalogUnprocessedEntitiesApiRef);
```

React 트리에서 `CatalogUnprocessedEntitiesPage`를 렌더링하지 않고 API를 쓴다면, API 팩토리가 등록되도록 `packages/app/src/plugins.ts`에서 플러그인을 내보낸다.

```ts title="packages/app/src/plugins.ts"
export { catalogUnprocessedEntitiesPlugin } from '@backstage/plugin-catalog-unprocessed-entities';
```
