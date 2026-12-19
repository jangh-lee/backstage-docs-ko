---
title: 검색 how-to 가이드
description: 검색 how-to 가이드
sidebar:
  label: how-to 가이드
---

::::note
이 문서는 새 Backstage 앱의 기본값인 새 프론트엔드 시스템을 기준으로 쓰였다.
Backstage 앱이 아직 기존 프론트엔드 시스템을 쓴다면
[이 가이드의 기존 프론트엔드 시스템 버전](./how-to-guides--old.md)을 읽는다.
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

2. `@backstage/frontend-plugin-api`의 `createApiExtension`으로 사용자 정의 API
   익스텐션을 만들어 기본 API 익스텐션을 오버라이드하고, 이를 앱에 설치한다.
   사용자 정의 API 익스텐션을 만들고 설치하는 자세한 방법은 [유틸리티 API](../../frontend-system/utility-apis/01-index.md) 문서를 참고한다.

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

새 프론트엔드 시스템에서 사용자 정의 테마는 익스텐션으로 설치한다. 사용자 정의
테마를 설치하는 자세한 방법은
[테마 문서](../../frontend-system/building-apps/02-configuring-extensions.md)를
참고한다.

<a id="how-to-render-search-results-using-extensions"></a>

## 익스텐션으로 검색 결과를 렌더링하는 방법

검색 결과용 익스텐션을 쓰면 검색 결과 항목을 렌더링하는 컴포넌트를 사용자 정의할
수 있다. 검색 결과 항목 익스텐션을 직접 제공할 수도 있고 플러그인 패키지가
제공하는 것을 쓸 수도 있다.

### 검색 결과 목록 항목 익스텐션 제공하기

새 프론트엔드 시스템에서는 `@backstage/plugin-search-react/alpha`의
`SearchResultListItemBlueprint`로 검색 결과 목록 항목 익스텐션을 만든다.

```tsx title="plugins/your-plugin/src/extensions.ts"
import { SearchResultListItemBlueprint } from '@backstage/plugin-search-react/alpha';

export const YourSearchResultListItem = SearchResultListItemBlueprint.make({
  name: 'your-result-item',
  params: {
    predicate: result => result.type === 'YOUR_RESULT_TYPE',
    component: async () => {
      const { YourSearchResultListItem } = await import('./components');
      return YourSearchResultListItem;
    },
  },
});
```

그런 다음 이 익스텐션을 플러그인의 alpha 진입점에서 내보내면, 플러그인을
설치할 때 자동으로 발견된다.

플러그인이 아니라 앱에서 검색 결과 목록 항목 익스텐션을 제공해야 한다면,
프론트엔드 모듈로 감싸 `createApp`에 넘긴다.

```tsx title="packages/app/src/search/searchModule.ts"
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { YourSearchResultListItem } from './YourSearchResultListItem';

export const searchCustomizations = createFrontendModule({
  pluginId: 'search',
  extensions: [YourSearchResultListItem],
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

### 검색 결과 항목 순서

검색 결과 목록 항목 익스텐션이 여러 개 설치되어 있으면, 검색 페이지는 각
익스텐션의 조건 함수(predicate)를 기준으로 결과를 렌더링한다. 어떤 결과와 조건
함수가 처음 일치하는 익스텐션이 그 결과를 렌더링한다. 조건 함수가 없는 익스텐션은
대체(fallback) 렌더러 역할을 하므로 마지막에 두어야 한다.

결과 항목 익스텐션을 받는 더 구체적인 검색 결과 레이아웃 컴포넌트도 있다. 해당 문서를 확인한다: [SearchResultList](https://backstage.io/storybook/?path=/story/plugins-search-searchresultlist--with-result-item-extensions), [SearchResultGroup](https://backstage.io/storybook/?path=/story/plugins-search-searchresultgroup--with-result-item-extensions).
