---
title: 플러그인 개발
description: 플러그인 개발 문서
---

:::caution[레거시 문서]

이 페이지는 `@backstage/core-plugin-api`의 `createPlugin`, `createRoutableExtension`, `RouteRef` 등 **기존 프론트엔드 시스템**의 플러그인 개발 패턴을 다룬다. 새 프론트엔드 시스템의 대응 문서는 [프론트엔드 플러그인 만들기](../frontend-system/building-plugins/01-index.md)와 [라우트](../frontend-system/architecture/36-routes.md)를 참고한다.

:::

Backstage 플러그인은 Backstage 앱에 기능을 제공한다.

각 플러그인은 독립된 웹 앱으로 취급되며, 거의 모든 종류의 콘텐츠를 담을 수 있다. 플러그인은 모두 공통 플랫폼 API와 재사용 가능한 UI 컴포넌트를 사용한다. 플러그인은 일반 브라우저 API로 외부 소스에서 데이터를 가져오거나, 외부 모듈에 그 작업을 맡길 수 있다.

## 개발 지침

- 플러그인은 `TypeScript`로 작성하는 것을 고려한다.
- 관리하기 쉽도록 플러그인의 디렉터리 구조를 미리 계획한다.
- [Backstage 컴포넌트](https://backstage.io/storybook)를 우선 사용하고, 없으면 [Material UI](https://material-ui.com/)를 쓴다.
- 새 API를 만들기 전에 공유 Backstage API를 먼저 확인한다.

## 플러그인 개념과 API

### 라우팅

각 플러그인은 라우터블 익스텐션(routable extension)을 내보낼 수 있다. 앱은 이 익스텐션을 가져와 특정 경로에 마운트한다.

먼저 익스텐션의 마운트 지점 역할을 할 `RouteRef` 인스턴스가 필요하다. 플러그인 안에서는 `useRouteRef`로 익스텐션 페이지로 가는 링크를 만들 때 쓰고, 다른 플러그인은 이것으로 이 익스텐션에 링크할 수 있다.

임포트 순환을 피하려면 이를 최상위의 별도 `src/routes.ts` 파일에 두는 것이 좋다. 예를 들면 다음과 같다.

```tsx
/* src/routes.ts */
import { createRouteRef } from '@backstage/core-plugin-api';

// 참고: 이 라우트 참조는 내부용이므로 플러그인에서 내보내지 않는다
export const rootRouteRef = createRouteRef({
  id: 'Example Page',
});
```

`RouteRef`를 만들었으면 `src/plugin.ts`로 가져온다. `createPlugin`으로 플러그인 인스턴스를 만들고, `@backstage/core-plugin-api`의 `createRoutableExtension`으로 라우터블 익스텐션을 만들어 감싼다.

```tsx
/* src/plugin.ts */
import { createPlugin, createRouteRef } from '@backstage/core-plugin-api';
import ExampleComponent from './components/ExampleComponent';

// 플러그인 인스턴스를 만들고 플러그인 패키지에서 내보낸다
export const examplePlugin = createPlugin({
  id: 'example',
  routes: {
    root: rootRouteRef, // 앱에서 쓸 수 있도록 라우트 참조를 내보내는 곳이다
  },
});

// 라우터블 익스텐션을 만든다. 보통 콘텐츠 전체를 채우는 페이지다.
// 각 익스텐션도 플러그인 패키지에서 내보내야 한다.
export const ExamplePage = examplePlugin.provide(
  createRoutableExtension({
    name: 'ExamplePage',
    // 컴포넌트는 지연 로딩해야 한다. 최종적으로 실제 렌더링되는 것이 이 컴포넌트다.
    component: () =>
      import('./components/ExampleComponent').then(m => m.ExampleComponent),
    // 익스텐션을 이 라우트 참조에 바인딩해 플러그인 익스텐션 안팎의 라우팅을 가능하게 한다
    mountPoint: rootRouteRef,
  }),
);
```

이 익스텐션은 다음과 같이 앱에서 가져와 사용한다. 보통 최상위 `<FlatRoutes>` 안에 둔다.

```tsx
<Route path="/any-path" element={<ExamplePage />} />
```
