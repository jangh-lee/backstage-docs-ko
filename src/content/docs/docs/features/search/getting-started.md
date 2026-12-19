---
title: 검색 시작하기
description: Backstage 검색을 설정하고 설치하는 방법
---

::::note
이 문서는 새 Backstage 앱의 기본값인 새 프론트엔드 시스템을 기준으로 쓰였다.
Backstage 앱이 아직 기존 프론트엔드 시스템을 쓴다면
[이 가이드의 기존 프론트엔드 시스템 버전](./getting-started--old.md)을 읽는다.
::::

검색은 Backstage의 플러그인으로 동작하므로 검색을 쓰려면 Backstage를 써야
한다.

아직 Backstage를 설정하지 않았다면 [여기](../../getting-started/index.md)에서
시작한다.

<a id="adding-search-to-the-frontend"></a>

## 프론트엔드에 검색 추가하기

```bash title="From your Backstage root directory"
yarn --cwd packages/app add @backstage/plugin-search @backstage/plugin-search-react
```

설치하면 기본 기능 디스커버리(discovery)를 통해 앱에서 검색 플러그인을 바로 쓸 수
있다. 이 플러그인은 `/search`의 검색 페이지, 사이드바의 검색 내비게이션 항목,
사이드바에서 여는 검색 모달을 제공한다. 자세한 내용과 다른 설치 방법은
[플러그인 설치하기](../../frontend-system/building-apps/05-installing-plugins.md)를
참고한다.

### 검색 페이지 설정하기

검색 페이지는 `app-config.yaml`로 설정할 수 있다. 예를 들어 검색 결과 추적을
끄려면 다음과 같이 한다.

```yaml title="app-config.yaml"
app:
  extensions:
    - page:search:
        config:
          noTrack: true
```

### 검색 결과 목록 항목

검색 페이지는 설치된 플러그인이 제공하는 검색 결과 목록 항목 익스텐션을 자동으로
찾아 사용한다. 예를 들어 카탈로그 플러그인은 `CatalogSearchResultListItem`을,
TechDocs 플러그인은 `TechDocsSearchResultListItem`을 제공한다. 이 익스텐션은
해당 플러그인을 설치하면 자동으로 등록된다.

`@backstage/plugin-search-react/alpha`의 `SearchResultListItemBlueprint`로
검색 결과 목록 항목 익스텐션을 추가로 설치할 수도 있다.

### 검색 필터

검색 페이지 선택기에 결과 유형을 등록하려면 `@backstage/plugin-search-react`의
`SearchFilterResultTypeBlueprint`를 사용한다. 사용자 정의 필터 컨트롤을 추가하려면
`@backstage/plugin-search-react/alpha`의 `SearchFilterBlueprint`를 사용한다.

## 백엔드에 검색 추가하기

백엔드 앱에 다음 플러그인을 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-search-backend @backstage/plugin-search-backend-module-pg @backstage/plugin-search-backend-module-catalog @backstage/plugin-search-backend-module-techdocs
```

그런 다음 아래 줄을 추가한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

/* highlight-add-start */
// 검색 플러그인
backend.add(import('@backstage/plugin-search-backend'));

// 검색 엔진
backend.add(import('@backstage/plugin-search-backend-module-pg'));

// 검색 콜레이터
backend.add(import('@backstage/plugin-search-backend-module-catalog'));
backend.add(import('@backstage/plugin-search-backend-module-techdocs'));
/* highlight-add-end */

backend.start();
```

위와 같이 설정하면 검색은 [Lunr](https://github.com/olivernn/lunr.js) 인메모리 검색 엔진을 사용한다. 다만 데이터베이스로 Postgres를 설정했다면 Postgres를 검색 엔진으로 사용한다. 자세한 내용은 [검색 엔진](./search-engines.md) 문서를 참고한다.

위 설정은 카탈로그와 TechDocs라는 두 콜레이터(collator)도 함께 설정한다. 이 콜레이터는 두 곳의 콘텐츠를 인덱싱해서 쉽게 검색할 수 있게 한다. 자세한 내용은 [콜레이터 문서](./collators.md)를 참고한다.

## 검색 사용자 정의

### 프론트엔드

검색 플러그인은 블루프린트로 검색 경험을 사용자 정의할 수 있는 익스텐션 포인트를
제공한다. 사용자 정의 검색 결과 목록 항목, 필터, 결과 유형 필터를 추가할 수 있다.

예를 들어 사용자 정의 검색 결과 목록 항목을 만들려면
`@backstage/plugin-search-react/alpha`의 `SearchResultListItemBlueprint`를
사용한다.

```tsx
import { SearchResultListItemBlueprint } from '@backstage/plugin-search-react/alpha';

export const MySearchResultListItem = SearchResultListItemBlueprint.make({
  name: 'my-result-item',
  params: {
    predicate: result => result.type === 'my-custom-type',
    component: async () => {
      const { MyResultItem } = await import('./components/MyResultItem');
      return MyResultItem;
    },
  },
});
```

이 익스텐션을 프론트엔드 모듈로 감싸 `createApp`에 넘기면 앱에 설치된다.

```tsx title="packages/app/src/search/searchModule.ts"
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { MySearchResultListItem } from './MySearchResultListItem';

export const searchCustomizations = createFrontendModule({
  pluginId: 'search',
  extensions: [MySearchResultListItem],
});
```

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import { searchCustomizations } from './search/searchModule';

const app = createApp({
  features: [searchCustomizations],
});

export default app.createRoot();
```

> 검색 프론트엔드를 더 깊이 사용자 정의하려면 [검색 API를 직접 구현하는 방법](./how-to-guides.md#how-to-implement-your-own-search-api), [검색 결과 강조 스타일을 사용자 정의하는 방법](./how-to-guides.md#how-to-customize-search-results-highlighting-styling) 같은 how-to 가이드도 참고한다.

### 백엔드

Backstage 검색은 그 자체로 검색 엔진이 아니다. Backstage 인스턴스와 원하는
[검색 엔진](./concepts.md#search-engines) 사이의 인터페이스를 제공한다. 현재는
Lunr라는 인메모리 검색 엔진과 Elasticsearch, 두 엔진만 지원한다. Backstage
인스턴스에서 이 엔진을 설정하는 방법은 [검색 엔진](./search-engines.md) 문서를
참고한다.

Backstage 검색으로 무엇이든 검색할 수 있다! 카탈로그 같은 플러그인은
[인덱싱될](./concepts.md#documents-and-indices) 문서를 제공하는 기본
[콜레이터](./concepts.md#collators)(예:
[DefaultCatalogCollator](https://github.com/backstage/backstage/blob/df12cc25aa4934a98bc42ed03c07f64a1a0a9d72/plugins/catalog-backend/src/search/DefaultCatalogCollator.ts))를
제공한다. 다음과 같이 `IndexBuilder`에 콜레이터를 원하는 만큼 등록할 수 있다.

```typescript
const indexBuilder = new IndexBuilder({ logger: env.logger, searchEngine });

const every10MinutesSchedule = env.scheduler.createScheduledTaskRunner({
  frequency: { minutes: 10 },
  timeout: { minutes: 15 },
  initialDelay: { seconds: 3 },
});

const everyHourSchedule = env.scheduler.createScheduledTaskRunner({
  frequency: { hours: 1 },
  timeout: { minutes: 90 },
  initialDelay: { seconds: 3 },
});

indexBuilder.addCollator({
  schedule: every10MinutesSchedule,
  factory: DefaultCatalogCollatorFactory.fromConfig(env.config, {
    discovery: env.discovery,
    tokenManager: env.tokenManager,
  }),
});

indexBuilder.addCollator({
  schedule: everyHourSchedule,
  factory: new MyCustomCollatorFactory(),
});
```

Backstage 검색은 [일정에 따라](./concepts.md#the-scheduler) 인덱스를 만들고
유지한다. 문서 유형별로 인덱스를 다시 만드는 주기를 바꿀 수 있다. 문서가 더
자주 또는 덜 자주 갱신된다면 주기를 바꾸는 것이 좋다. 다음과 같이 예약된
`SchedulerServiceTaskRunner`를 설정해 `schedule` 값으로 넘기면 된다.

```typescript {3}
const every10MinutesSchedule = env.scheduler.createScheduledTaskRunner({
  frequency: { minutes: 10 },
  timeout: { minutes: 15 },
  initialDelay: { seconds: 3 },
});

indexBuilder.addCollator({
  schedule: every10MinutesSchedule,
  factory: DefaultCatalogCollatorFactory.fromConfig(env.config, {
    discovery: env.discovery,
    tokenManager: env.tokenManager,
  }),
});
```

:::note

인메모리 Lunr 검색 엔진을 쓰면서 검색 백엔드 노드를 여러 개 실행한다면, 일관성을
보장하기 위해 다음과 같이 분산되지 않는 `SchedulerServiceTaskRunner`를 구현하는
편이 좋다(또는
[SQLite](../../tutorials/configuring-plugin-databases.md#postgresql-and-sqlite-3)
같은 분산되지 않는 데이터베이스를 쓰도록 검색 플러그인을 설정할 수도 있다).

:::

```typescript
import {
  SchedulerServiceTaskRunner,
  SchedulerServiceTaskInvocationDefinition,
} from '@backstage/backend-plugin-api';

const schedule: SchedulerServiceTaskRunner = {
  run: async (task: SchedulerServiceTaskInvocationDefinition) => {
    const startRefresh = async () => {
      while (!task.signal?.aborted) {
        try {
          await task.fn(task.signal);
        } catch {
          // 의도적으로 무시한다
        }

        await new Promise(resolve => setTimeout(resolve, 600 * 1000));
      }
    };
    startRefresh();
  },
};

indexBuilder.addCollator({
  schedule,
  factory: DefaultCatalogCollatorFactory.fromConfig(env.config, {
    discovery: env.discovery,
    tokenManager: env.tokenManager,
  }),
});
```

> 검색 백엔드를 더 깊이 사용자 정의하려면 [소프트웨어 카탈로그나 TechDocs 인덱스의 필드를 사용자 정의하는 방법](./how-to-guides.md#how-to-customize-fields-in-the-software-catalog-or-techdocs-index) 같은 how-to 가이드도 참고한다.
