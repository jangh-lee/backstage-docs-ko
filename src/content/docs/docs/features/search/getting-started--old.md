---
title: 검색 시작하기(기존 프론트엔드 시스템)
slug: docs/features/search/search-getting-started--old
description: Backstage 검색을 설정하고 설치하는 방법
---

::::note
이 문서는 아직 기존 프론트엔드 시스템을 쓰는 Backstage 앱을 위한 것이다.
앱이 새 프론트엔드 시스템을 쓴다면 [현재 가이드](./getting-started.md)를
읽는다.
::::

검색은 Backstage의 플러그인으로 동작하므로 검색을 쓰려면 Backstage를 써야
한다.

아직 Backstage를 설정하지 않았다면 [여기](../../getting-started/index.md)에서
시작한다.

> `npx @backstage/create-app`을 사용했고 `packages/app/src/components/search`에
> 검색 페이지가 정의되어 있다면 아래의
> [`검색 사용자 정의`](#customizing-search)로 건너뛴다.

## 프론트엔드에 검색 추가하기

```bash title="From your Backstage root directory"
yarn --cwd packages/app add @backstage/plugin-search @backstage/plugin-search-react
```

Backstage 앱에 새 `packages/app/src/components/search/SearchPage.tsx` 파일을
만들고 다음 내용을 넣는다.

```tsx
import { Content, Header, Page } from '@backstage/core-components';
import { Grid, List, Card, CardContent } from '@material-ui/core';
import {
  SearchBar,
  SearchResult,
  DefaultResultListItem,
  SearchFilter,
} from '@backstage/plugin-search-react';
import { CatalogSearchResultListItem } from '@backstage/plugin-catalog';

export const searchPage = (
  <Page themeId="home">
    <Header title="Search" />
    <Content>
      <Grid container direction="row">
        <Grid item xs={12}>
          <SearchBar />
        </Grid>
        <Grid item xs={3}>
          <Card>
            <CardContent>
              <SearchFilter.Select
                name="kind"
                values={['Component', 'Template']}
              />
            </CardContent>
            <CardContent>
              <SearchFilter.Checkbox
                name="lifecycle"
                values={['experimental', 'production']}
              />
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={9}>
          <SearchResult>
            {({ results }) => (
              <List>
                {results.map(result => {
                  switch (result.type) {
                    case 'software-catalog':
                      return (
                        <CatalogSearchResultListItem
                          key={result.document.location}
                          result={result.document}
                          highlight={result.highlight}
                        />
                      );
                    default:
                      return (
                        <DefaultResultListItem
                          key={result.document.location}
                          result={result.document}
                          highlight={result.highlight}
                        />
                      );
                  }
                })}
              </List>
            )}
          </SearchResult>
        </Grid>
      </Grid>
    </Content>
  </Page>
);
```

위의 검색 페이지를 `packages/app/src/App.tsx` 파일에서 다음과 같이 `/search`
라우트에 연결한다.

```tsx
import { SearchPage } from '@backstage/plugin-search';
import { searchPage } from './components/search/SearchPage';

const routes = (
  <FlatRoutes>
    <Route path="/search" element={<SearchPage />}>
      {searchPage}
    </Route>
  </FlatRoutes>
);
```

### 검색 모달 사용하기

`Root.tsx`에 `SidebarSearchModal` 컴포넌트를 추가한다.

```bash
import { SidebarSearchModal } from '@backstage/plugin-search';

export const Root = ({ children }: PropsWithChildren<{}>) => (
  <SidebarPage>
    <Sidebar>
      <SidebarLogo />
      <SidebarSearchModal />
      <SidebarDivider />
...
```

`Root.tsx` 사용법은
[변경 이력](https://github.com/backstage/backstage/blob/master/packages/create-app/CHANGELOG.md#0315)을
참고한다.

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

<a id="customizing-search"></a>

## 검색 사용자 정의

### 프론트엔드

검색 플러그인 웹 라이브러리(`@backstage/plugin-search-react`)는 `<SearchFilter.Select />`, `<SearchFilter.Checkbox />`를 비롯한
여러 기본 필터 유형을 정적 속성으로 노출한다. 이 필터로 Backstage 인스턴스에
맞는 값을 제공할 수 있으며, 값을 선택하면 백엔드로 전달된다.

```tsx {2-5,8-11}
<CardContent>
  <SearchFilter.Select
    name="kind"
    values={['Component', 'Template']}
  />
</CardContent>
<CardContent>
  <SearchFilter.Checkbox
    name="lifecycle"
    values={['production', 'experimental']}
  />
</CardContent>
```

고급 필터가 필요하다면 다음과 같이 직접 만든 필터 컴포넌트를 지정할 수 있다
(새 코어 필터 기여도 환영한다).

```tsx
import { useSearch, SearchFilter } from '@backstage/plugin-search-react';

const MyCustomFilter = () => {
  // 참고: filters에는 다른 필터 컴포넌트의 필터 데이터가 들어 있다.
  // 다른 필터의 데이터를 덮어쓰지 않도록 주의한다!
  const { filters, setFilters } = useSearch();

  return (/* ... */);
};

// 다음과 같이 렌더링할 수 있다.
<SearchFilter component={MyCustomFilter} />
```

검색 결과는 애초에 그 결과가 반환된 근거가 된 정보를 강조해서 보여 주는 것이
좋다! 아래 코드는 `<CatalogSearchResultListItem />` 컴포넌트를 예로 들어
사용자 정의 결과 항목 컴포넌트를 지정하는 방법을 보여 준다.

```tsx {7-13}
<SearchResult>
  {({ results }) => (
    <List>
      {results.map(result => {
        // result.type은 콜레이터가 정의한 인덱스 유형이다.
        switch (result.type) {
          case 'software-catalog':
            return (
              <CatalogSearchResultListItem
                key={result.document.location}
                result={result.document}
                highlight={result.highlight}
              />
            );
          // ...
        }
      })}
    </List>
  )}
</SearchResult>
```

> 검색 프론트엔드를 더 깊이 사용자 정의하려면 [검색 API를 직접 구현하는 방법](./how-to-guides--old.md#how-to-implement-your-own-search-api), [검색 결과 강조 스타일을 사용자 정의하는 방법](./how-to-guides--old.md#how-to-customize-search-results-highlighting-styling) 같은 how-to 가이드도 참고한다.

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

> 검색 백엔드를 더 깊이 사용자 정의하려면 [소프트웨어 카탈로그나 TechDocs 인덱스의 필드를 사용자 정의하는 방법](./how-to-guides--old.md#how-to-customize-fields-in-the-software-catalog-or-techdocs-index) 같은 how-to 가이드도 참고한다.
