---
title: 검색 how-to 가이드(기존 프론트엔드 시스템)
slug: docs/features/search/search-how-to-guides--old
description: 검색 how-to 가이드
sidebar:
  label: how-to 가이드
---

::::note
이 문서는 아직 기존 프론트엔드 시스템을 쓰는 Backstage 앱을 위한 것이다.
앱이 새 프론트엔드 시스템을 쓴다면 [현재 가이드](./how-to-guides.md)를
읽는다.
::::

<a id="how-to-implement-your-own-search-api"></a>

## 검색 API를 직접 구현하는 방법

검색 플러그인은 기본으로 주요 API 하나의 구현을 제공한다. 바로
[SearchApi](https://github.com/backstage/backstage/blob/db2666b980853c281b8fe77905d7639c5d255f13/plugins/search/src/apis.ts#L35)로,
search-backend와 통신해 검색 결과를 조회하는 역할을 한다.

필요에 맞게 이 API를 직접 구현해야 할 때도 있다. 예를 들어 통신하고 싶은 자체
검색 백엔드가 있는 경우다. 이 가이드는 두 단계로 그 방법을 안내한다.

1. 필요에 맞게 `SearchApi`
   [인터페이스](https://github.com/backstage/backstage/blob/db2666b980853c281b8fe77905d7639c5d255f13/plugins/search/src/apis.ts#L31)를
   구현한다.

   ```typescript
   export class SearchClient implements SearchApi {
     // 구현 내용
   }
   ```

2. `App.tsx`에서 `ApiFactories`를 사용해 API 참조 `searchApiRef`를 새로 구현한
   API로 오버라이드한다.
   [앱 API 자세히 알아보기](https://backstage.io/docs/api/utility-apis#app-apis).

   ```typescript
   const app = createApp({
     apis: [
       // SearchApi
       createApiFactory({
         api: searchApiRef,
         deps: { discovery: discoveryApiRef },
         factory({ discovery }) {
           return new SearchClient({ discoveryApi: discovery });
         },
       }),
     ],
   });
   ```

<a id="how-to-customize-fields-in-the-software-catalog-or-techdocs-index"></a>

## 소프트웨어 카탈로그나 TechDocs 인덱스의 필드를 사용자 정의하는 방법

카탈로그 콜레이터에서 어떤 데이터를 검색 인덱스에 넣을지 제어하거나 특정
`kind`의 데이터를 사용자 정의하고 싶을 때가 있다. `DefaultCatalogCollatorFactory`에
`entityTransformer` 콜백을 넘기면 쉽게 할 수 있다. `DefaultTechDocsCollatorFactory`에서도
같은 방식을 쓸 수 있다. 기본 동작을 조금 고칠 수도 있고, 아예 새 문서를 작성할 수도
있다(이 경우에도 필수 기본 구조는 따라야 한다).

> `authorization`과 `location`은 `entityTransformer`로 수정할 수 없다. `location`은 `locationTemplate`으로만 수정할 수 있다.

```ts title="packages/backend/src/plugins/search.ts"
const catalogEntityTransformer: CatalogCollatorEntityTransformer = (
  entity: Entity,
) => {
  if (entity.kind === 'SomeKind') {
    return {
      // 여기서 'SomeKind' kind의 출력을 사용자 정의한다
    };
  }

  return {
    // 기본 출력을 사용자 정의한다
    ...defaultCatalogCollatorEntityTransformer(entity),
    text: 'my super cool text',
  };
};

indexBuilder.addCollator({
  collator: DefaultCatalogCollatorFactory.fromConfig(env.config, {
    discovery: env.discovery,
    tokenManager: env.tokenManager,
    /* highlight-add-next-line */
    entityTransformer: catalogEntityTransformer,
  }),
});

const techDocsEntityTransformer: TechDocsCollatorEntityTransformer = (
  entity: Entity,
) => {
  return {
    // 인덱스에 필드를 더 추가한다
    tags: entity.metadata.tags,
  };
};

const techDocsDocumentTransformer: TechDocsCollatorDocumentTransformer = (
  doc: MkSearchIndexDoc,
) => {
  return {
    // 인덱스에 필드를 더 추가한다
    bost: doc.boost,
  };
};

indexBuilder.addCollator({
  collator: DefaultTechDocsCollatorFactory.fromConfig(env.config, {
    discovery: env.discovery,
    tokenManager: env.tokenManager,
    /* highlight-add-next-line */
    entityTransformer: techDocsEntityTransformer,
    /* highlight-add-next-line */
    documentTransformer: techDocsDocumentTransformer,
  }),
});
```

<a id="how-to-customize-search-results-highlighting-styling"></a>

## 검색 결과 강조 스타일을 사용자 정의하는 방법

검색 결과에서 일치한 단어의 기본 강조 스타일은 브라우저가 `<mark>` HTML 태그에
적용하는 기본 스타일이다. 강조된 단어의 모양을 바꾸고 싶다면 Backstage의
[앱 UI 사용자 정의](https://backstage.io/docs/conf/user-interface) 가이드를
따라 원하는 스타일로 오버라이드를 만들면 된다.

예를 들어 통합 테마 방식을 쓰면 다음 코드는 강조된 단어를 굵게, 밑줄을 그어
표시한다.

```typescript jsx title=packages/app/src/theme/theme.ts
import {
  createBaseThemeOptions,
  createUnifiedTheme,
  palettes,
  UnifiedTheme,
} from '@backstage/theme';

export const myLightTheme: UnifiedTheme = createUnifiedTheme({
  ...createBaseThemeOptions({
    palette: palettes.light,
  }),
  defaultPageTheme: 'home',
  components: {
    /** @ts-ignore 레거시 검색 컴포넌트 오버라이드는 테마 타입에 포함되어 있지 않다. */
    BackstageHighlightedSearchResultText: {
      styleOverrides: {
        highlight: {
          color: 'inherit',
          backgroundColor: 'inherit',
          fontWeight: 'bold',
          textDecoration: 'underline',
        },
      },
    },
  },
});
```

```typescript jsx title= packages/app/src/App.tsx

const app : BackstageApp = createApp({
  ...
  themes: [{
    id: 'my-light-theme',
    title: 'Light Theme',
    variant: 'light',
    icon: <LightIcon />,
    Provider: ({ children }) => (<UnifiedThemeProvider theme={myLightTheme} children={children } />)
  }]
});
```

다크 테마가 필요하다면 당연히 그것도 따로 제공해야 한다.

<a id="how-to-render-search-results-using-extensions"></a>

## 익스텐션으로 검색 결과를 렌더링하는 방법

검색 결과용 익스텐션을 쓰면 검색 결과 항목을 렌더링하는 컴포넌트를 사용자 정의할 수 있다. 검색 결과 항목 익스텐션을 직접 제공할 수도 있고 플러그인 패키지가 제공하는 것을 쓸 수도 있다.

### 1. 플러그인 패키지에서 익스텐션 제공하기

> 참고: 검색 항목 렌더러를 쓸 수 있게 하려면 반드시 `plugin.provide()` 함수를 사용해야 한다. 표준 MUI Table 같은 곳에 목록을 렌더링할 때와 달리, `<SearchResult />` 컴포넌트에
> 렌더링 함수만 넘겨서는 안 된다.

아래 예시처럼 검색 결과 항목으로 쓸 익스텐션을 제공할 수 있다.

```tsx title="plugins/your-plugin/src/plugin.ts"
import { createPlugin } from '@backstage/core-plugin-api';
import { createSearchResultListItemExtension } from '@backstage/plugin-search-react';

const plugin = createPlugin({ id: 'YOUR_PLUGIN_ID' });

export const YourSearchResultListItemExtension = plugin.provide(
  createSearchResultListItemExtension({
    name: 'YourSearchResultListItem',
    component: () =>
      import('./components').then(m => m.YourSearchResultListItem),
  }),
);
```

목록 항목이 props를 받는다면 `SearchResultListItemExtensionProps`를 컴포넌트 전용 props로 확장할 수 있다.

```tsx
export const YourSearchResultListItemExtension: (
  props: SearchResultListItemExtensionProps<YourSearchResultListItemProps>,
) => JSX.Element | null = plugin.provide(
  createSearchResultListItemExtension({
    name: 'YourSearchResultListItem',
    component: () =>
      import('./components').then(m => m.YourSearchResultListItem),
  }),
);
```

또한 결과를 받아 그 결과를 이 익스텐션으로 렌더링할지 여부를 반환하는 조건 함수(predicate)를 정의할 수 있다.

```tsx title="plugins/your-plugin/src/plugin.ts"
import { createPlugin } from '@backstage/core-plugin-api';
import { createSearchResultListItemExtension } from '@backstage/plugin-search-react';

const plugin = createPlugin({ id: 'YOUR_PLUGIN_ID' });

export const YourSearchResultListItemExtension = plugin.provide(
  createSearchResultListItemExtension({
    name: 'YourSearchResultListItem',
    component: () =>
      import('./components').then(m => m.YourSearchResultListItem),
    // 지정한 유형과 일치하는 결과만 이 익스텐션으로 렌더링한다
    predicate: result => result.type === 'YOUR_RESULT_TYPE',
  }),
);
```

앱에서 쓸 수 있도록 새 익스텐션을 플러그인의 `index.ts`에서 내보내는 것을 잊지 않는다.

```tsx title="plugins/your-plugin/src/index.ts"
export { YourSearchResultListItem } from './plugin.ts';
```

자세한 내용은 [createSearchResultListItemExtension](https://backstage.io/api/stable/functions/_backstage_plugin-search-react.index.createSearchResultListItemExtension.html) API 참조를 확인한다.

### 2. SearchPage의 사용자 정의 검색 결과 익스텐션

`plugin.provide()` 함수로 항목 렌더러를 노출했다면 이제 기본 검색 항목 렌더러를 오버라이드하고 `<SearchResult>` 컴포넌트에
어떤 렌더러를 쓸지 알려 줄 수 있다. 렌더러의 순서가 중요하다는 점에 주의한다! 조건 함수로 처음 일치하는 렌더러가 사용된다.

다음은 `SearchPage`를 사용자 정의하는 예시다.

```tsx title="packages/app/src/components/searchPage.tsx"
import { Grid, Paper } from '@material-ui/core';
import BuildIcon from '@material-ui/icons/Build';

import {
  Page,
  Header,
  Content,
  DocsIcon,
  CatalogIcon,
} from '@backstage/core-components';
import { SearchBar, SearchResult } from '@backstage/plugin-search-react';

// 직접 만든 검색 결과 항목 익스텐션
import { YourSearchResultListItem } from '@backstage/your-plugin';

// 다른 플러그인 개발자가 제공하는 익스텐션
import { ToolSearchResultListItem } from '@backstage/plugin-explore';
import { TechDocsSearchResultListItem } from '@backstage/plugin-techdocs';
import { CatalogSearchResultListItem } from '@internal/plugin-catalog-customized';

// 이 예시에서는 필터, 페이지네이션 같은 다른 컴포넌트를 생략했다
const SearchPage = () => (
  <Page themeId="home">
    <Header title="Search" />
    <Content>
      <Grid container direction="row">
        <Grid item xs={12}>
          <Paper>
            <SearchBar />
          </Paper>
        </Grid>
        <Grid item xs={12}>
          <SearchResult>
            <YourSearchResultListItem />
            <CatalogSearchResultListItem icon={<CatalogIcon />} />
            <TechDocsSearchResultListItem icon={<DocsIcon />} />
            <ToolSearchResultListItem icon={<BuildIcon />} />
          </SearchResult>
        </Grid>
      </Grid>
    </Content>
  </Page>
);

export const searchPage = <SearchPage />;
```

> **중요**: 기본 결과 항목 익스텐션(조건 함수가 없는 것)은 마지막 자식으로 두어야 한다. 그래야 렌더링할 결과와 일치하는 다른 익스텐션이 없을 때만 쓰인다.
> 기본이 아닌 익스텐션만 지정하면 `DefaultResultListItem` 컴포넌트가 사용된다.

### 2. SidebarSearchModal의 사용자 정의 검색 결과 익스텐션

SidebarSearchModal 컴포넌트를 쓰고 있을 수도 있다. 이 경우 다음과 같이 이 컴포넌트의 검색 항목을 사용자 정의할 수 있다.

```tsx title="packages/app/src/components/Root/Root.tsx"
import { SidebarSearchModal } from '@backstage/plugin-search';
...
export const Root = ({ children }: PropsWithChildren<{}>) => {
  const styles = useStyles();

  return <SidebarPage>
    <Sidebar>
      ...
      <SidebarSearchModal resultItemComponents={[
        /* 사용자 정의 익스텐션 검색 항목 렌더러를 제공한다 */
        <CustomSearchResultListItem icon={<CatalogIcon />} />,
        /* 기존 검색 항목 렌더러를 제공한다 */
        <TechDocsSearchResultListItem icon={<DocsIcon />} />
      ]} />
      ...
    </Sidebar>
    {children}
  </SidebarPage>;
};
```

### 3. 사용자 정의 SearchModal의 사용자 정의 검색 결과 익스텐션

SearchModal을 완전히 사용자 정의했다고 가정하면, 다음은 익스텐션으로 결과를 렌더링하는 예시다.

```tsx title="packages/app/src/components/searchModal.tsx"
import { DialogContent, DialogTitle, Paper } from '@material-ui/core';
import BuildIcon from '@material-ui/icons/Build';

import { DocsIcon, CatalogIcon } from '@backstage/core-components';
import { SearchBar, SearchResult } from '@backstage/plugin-search-react';

// 직접 만든 검색 결과 항목 익스텐션
import { YourSearchResultListItem } from '@backstage/your-plugin';

// 다른 플러그인 개발자가 제공하는 익스텐션
import { ToolSearchResultListItem } from '@backstage/plugin-explore';
import { TechDocsSearchResultListItem } from '@backstage/plugin-techdocs';
import { CatalogSearchResultListItem } from '@internal/plugin-catalog-customized';

export const SearchModal = ({ toggleModal }: { toggleModal: () => void }) => (
  <>
    <DialogTitle>
      <Paper>
        <SearchBar />
      </Paper>
    </DialogTitle>
    <DialogContent>
      <SearchResult onClick={toggleModal}>
        <CatalogSearchResultListItem icon={<CatalogIcon />} />
        <TechDocsSearchResultListItem icon={<DocsIcon />} />
        <ToolSearchResultListItem icon={<BuildIcon />} />
        {/* "기본" 익스텐션이라 조건 함수를 정의하지 않으므로,
        위 익스텐션과 일치하지 않는 결과를 렌더링하려면 마지막 자식이어야 한다 */}
        <YourSearchResultListItem />
      </SearchResult>
    </DialogContent>
  </>
);
```

결과 항목 익스텐션을 받는 더 구체적인 검색 결과 레이아웃 컴포넌트도 있다. 해당 문서를 확인한다: [SearchResultList](https://backstage.io/storybook/?path=/story/plugins-search-searchresultlist--with-result-item-extensions), [SearchResultGroup](https://backstage.io/storybook/?path=/story/plugins-search-searchresultgroup--with-result-item-extensions).
