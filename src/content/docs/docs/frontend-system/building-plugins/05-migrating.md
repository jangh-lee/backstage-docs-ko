---
title: 플러그인 마이그레이션
slug: docs/frontend-system/building-plugins/migrating
description: 기존 프론트엔드 플러그인을 새 프론트엔드 시스템으로 마이그레이션하는 방법
sidebar:
  label: 마이그레이션 가이드
---

이 가이드는 프론트엔드 플러그인과 그 플러그인의 컴포넌트, 라우트, API를 새 프론트엔드 시스템으로 마이그레이션하는 방법을 설명한다.

핵심 개념은 라우트, 컴포넌트, API가 이제 익스텐션이라는 것이다. 알맞은 [익스텐션 블루프린트](../architecture/23-extension-blueprints.md)를 사용해 이들을 모두 익스텐션으로 마이그레이션할 수 있다.

:::tip

AI 코딩 어시스턴트에게 이 마이그레이션을 맡기려면 `new-frontend-system-migration` 스킬을 설치한다. [공개된 스킬](../../ai/skills.md)을 참고한다.

:::

## 플러그인 마이그레이션

:::note

자신의 프로젝트 안에서만 쓰는 플러그인을 마이그레이션하는 경우가 아니라면, 모든 플러그인이 기존 시스템 지원을 그대로 유지할 것을 권장한다. 아래 예시는 새 플러그인을 새 `src/alpha.tsx` 진입점에 추가한다. 대신 기존 시스템용 익스포트 옆, 메인 진입점에 추가해도 된다.

:::

기존(레거시) 프론트엔드 시스템에서는 플러그인을 자체 `plugin.ts` 파일에 다음과 같이 정의했다.

```ts title="my-plugin/src/plugin.ts"
  import { createPlugin } from '@backstage/core-plugin-api';

  export const myPlugin = createPlugin({
    id: 'my-plugin',
    apis: [ ... ],
    routes: {
      ...
    },
    externalRoutes: {
      ...
    },
  });
```

플러그인 정의 자체를 마이그레이션하려면 `@backstage/frontend-plugin-api`가 익스포트하는 새 `createFrontendPlugin` 유틸리티로 플러그인을 다시 만들어야 한다. API가 이제 익스텐션이므로 새 `createFrontendPlugin` 함수는 더 이상 API를 받지 않는다.

```ts title="my-plugin/src/alpha.tsx"
  import { createFrontendPlugin } from '@backstage/frontend-plugin-api';

  export default createFrontendPlugin({
    // 이제 플러그인 ID는 `id` 대신 `pluginId`로 제공한다
    /* highlight-next-line */
    pluginId: 'my-plugin',
    // 모든 익스텐션을 플러그인에 바인딩한다
    /* highlight-next-line */
    extensions: [/* API는 여기에 들어가지만 아직은 신경 쓰지 않아도 된다 */],
    routes: {
      ...
    },
    externalRoutes: {
      ...
    },
  });
```

위 코드는 모든 익스텐션을 플러그인에 바인딩한다. _중요_: 위 코드 조각처럼 플러그인을 패키지 진입점의 기본 익스포트로 내보내야 한다. 진입점은 메인 진입점이어도 되고 `/alpha` 같은 별도 진입점이어도 된다. `/alpha`를 쓴다면 `package.json`에서 `src/alpha.tsx`를 익스포트하는지 확인한다.

```ts title="my-plugin/package.json"
  "exports": {
    ".": "./src/index.ts",
    /* highlight-add-next-line */
    "./alpha": "./src/alpha.tsx",
    "./package.json": "./package.json"
  },
  "typesVersions": {
    "*": {
      /* highlight-add-start */
      "alpha": [
        "src/alpha.tsx"
      ],
      /* highlight-add-end */
      "package.json": [
        "package.json"
      ]
    }
  },
```

## 페이지 마이그레이션

예전에 `createRoutableExtension` 익스텐션 함수로 만든 페이지는 `@backstage/frontend-plugin-api`가 익스포트하는 `PageBlueprint` [익스텐션 블루프린트](../architecture/23-extension-blueprints.md)로 새 프론트엔드 시스템에 마이그레이션할 수 있다.

새 시스템에서는 플러그인이 예전보다 더 많은 정보를 제공한다. 예를 들어 페이지 경로는 이제 앱 코드가 아니라 플러그인이 제공한다.

예를 들어 다음과 같은 페이지가 있고,

```ts
export const FooPage = fooPlugin.provide(
  createRoutableExtension({
    name: 'FooPage',
    component: () => import('./components').then(m => m.FooPage),
    mountPoint: rootRouteRef,
  }),
);
```

플러그인 README에 다음과 같은 안내가 있다고 하자.

```tsx
<Route path="/foo" element={<FooPage />} />
```

이 페이지는 다음과 같이 마이그레이션할 수 있다. `.ts`에서 `.tsx`로 바꿔야 할 수도 있다는 점에 유의한다.

```tsx
import { PageBlueprint } from '@backstage/frontend-plugin-api';

const fooPage = PageBlueprint.make({
  params: {
    // 예전에 앱 코드에서 정의하던 경로다.
    // 설정으로 바꿀 수 있으므로 기본 경로라고 부른다.
    path: '/foo',
    // 기존 routeRef를 재사용할 수 있다.
    routeRef: rootRouteRef,
    // 이 입력은 보통 컴포넌트에 필요한 props와 일치한다.
    loader: () => import('./components/').then(m => <m.FooPage />),
  },
});
```

그런 다음 `fooPage` 익스텐션을 플러그인에 추가한다.

```ts title="my-plugin/src/alpha.tsx"
  import { createFrontendPlugin } from '@backstage/frontend-plugin-api';

  export default createFrontendPlugin({
    pluginId: 'my-plugin',
    // 모든 익스텐션을 플러그인에 바인딩한다
    /* highlight-remove-next-line */
    extensions: [],
    /* highlight-add-next-line */
    extensions: [fooPage],
    ...
  });
```

### React Router로 라우팅하는 페이지

기존 새 프론트엔드 시스템 페이지는 암묵적인 React Router v6 라우팅을 유지한다.
라우트 파라미터, 상대 링크, 중첩 라우트는 당장 마이그레이션하지 않아도 계속
동작한다. 개발 환경에서는 이 폴백을 사용하면 앱 인스턴스별로 익스텐션마다 한 번
경고를 로그로 남긴다. 해당 콘텐츠를 마이그레이션하려면 명시적 페이지 라우터를
렌더링한다. 프레임워크 라우팅만 쓰는 페이지에는 페이지 라우터가 필요 없다.

페이지에 라우트 파라미터와 링크만 필요하다면 `@backstage/frontend-plugin-api`의 `useRouteRef`, `useRouteRefParams`, `useAppHref`로 바꾼다. 이들은 프레임워크에서 값을 얻으므로 어떤 페이지에서도 라우터가 필요 없다. 페이지가 실제로 자체 라우트 트리를 구동한다면, 지연 로드 컴포넌트 안에서 해당 페이지 라우터를 렌더링한다.

```tsx
const fooPage = PageBlueprint.make({
  params: {
    path: '/foo',
    routeRef: rootRouteRef,
    loader: () => import('./components/').then(m => <m.FooPage />),
  },
});
```

페이지 라우터는 지연 로드되는 컴포넌트 모듈에 둔다. 페이지의 기존 JSX를 바로 감싸면 된다. 이 라우터를 사용하는 훅만 그 아래 자식 컴포넌트에 있으면 된다.

```tsx title="./components/FooPage"
import { ReactRouterV6PageRouter } from '@backstage/frontend-adapter-react-router-v6';

export function FooPage() {
  return (
    <ReactRouterV6PageRouter>
      {/* 기존 페이지 JSX와 로컬 라우트가 여기에 들어간다. */}
    </ReactRouterV6PageRouter>
  );
}
```

페이지 라우터는 페이지나 하위 페이지 라우트 마운트를 소유하는 컴포넌트에서 선언한다. `EntityContentBlueprint` 탭은 이미 해당 페이지가 선언한 페이지 라우터 안에서 렌더링되므로, 거기에 라우터를 하나 더 두면 탭의 라우트 매치가 사라진다. 다른 라이브러리와 전체 규칙은 [페이지 라우터 선택](./10-page-routers.md)을 참고한다.

## 컴포넌트 마이그레이션

`createComponentExtension`으로 만든 컴포넌트를 대체할 유틸리티는 컴포넌트가 사용되는 맥락에 따라 다르며, 이 맥락은 보통 익스포트 이름 패턴으로 드러난다. 대부분은 [기존 블루프린트](03-common-extension-blueprints.md) 중 하나로 마이그레이션할 수 있지만, 드물게 [`createExtension`](../architecture/20-extensions.md#creating-an-extension)을 직접 사용해야 할 수도 있다.

<a id="migrating-apis"></a>

## API 마이그레이션

유틸리티 API와 관련해 염두에 둘 사항이 몇 가지 있다.

### React 패키지 인터페이스와 참조 변경

먼저 [`-react` 패키지](../../architecture-decisions/adr011-plugin-package-structure.md)부터 살펴보자. TypeScript 인터페이스와 API 참조를 익스포트하는 방식은 기존 시스템과 달라지지 않았다. 보통 그대로 두면 된다. 다음은 설명을 위한 인터페이스와 API 참조의 예다.

```tsx title="in @internal/plugin-example-react"
import { createApiRef } from '@backstage/frontend-plugin-api';

/**
 * Performs some work.
 * @public
 */
export interface WorkApi {
  doWork(): Promise<void>;
}

/**
 * The work interface for the Example plugin.
 * @public
 */
export const workApiRef = createApiRef<WorkApi>({
  id: 'plugin.example.work',
});
```

파일 맨 위를 보면 기존 `@backstage/core-plugin-api` 대신, 앞 절에서 마이그레이션한 `@backstage/frontend-plugin-api` 임포트를 사용한다.

이제 API 구현을 마이그레이션해 보자. `core-plugin-api` 임포트를 바꾸기 전에는 API가 대략 다음과 같았을 것이다.

```tsx title="in @internal/plugin-example, NOTE THIS IS LEGACY CODE"
import { storageApiRef, createApiFactory } from '@backstage/core-plugin-api';
import { workApiRef } from '@internal/plugin-example-react';
import { WorkImpl } from './WorkImpl';

const exampleWorkApi = createApiFactory({
  api: workApiRef,
  deps: { storageApi: storageApiRef },
  factory: ({ storageApi }) => new WorkImpl({ storageApi }),
});
```

주요 변경 사항은 다음과 같다.

- 이 가이드 첫 절에서 설명한 대로 기존 `@backstage/core-plugin-api` 임포트를 새 `@backstage/frontend-plugin-api` 패키지로 바꾼다
- 기존 API 팩토리를 `ApiBlueprint`로 감싼다

임포트를 단순하게 정리하고 조금 손보면 최종 결과는 다음과 같다.

```tsx title="in @internal/plugin-example"
import { storageApiRef, ApiBlueprint } from '@backstage/frontend-plugin-api';
import { workApiRef } from '@internal/plugin-example-react';
import { WorkImpl } from './WorkImpl';

const exampleWorkApi = ApiBlueprint.make({
  params: defineParams =>
    defineParams({
      api: workApiRef,
      deps: { storageApi: storageApiRef },
      factory: ({ storageApi }) => new WorkImpl({ storageApi }),
    }),
});
```

마지막으로 `exampleWorkApi` 익스텐션을 플러그인에 추가한다.

```ts title="my-plugin/src/alpha.tsx"
  import { createFrontendPlugin } from '@backstage/frontend-plugin-api';

  export default createFrontendPlugin({
    pluginId: 'my-plugin',
    // 모든 익스텐션을 플러그인에 바인딩한다
    /* highlight-remove-next-line */
    extensions: [fooPage],
    /* highlight-add-next-line */
    extensions: [exampleWorkApi, fooPage],
    ...
  });
```

### 추가 작업

이제 유틸리티 API는 완전한 익스텐션이므로, 예전에 어떻게 쓰였는지와 새 프론트엔드 시스템이 무엇을 제공하는지 더 넓게 살펴보는 것도 좋다. 예를 들어 현재 애플리케이션에 맞다면 API에 [설정 가능성이나 입력을 추가](../utility-apis/02-creating.md)하는 것을 고려할 수 있다.
