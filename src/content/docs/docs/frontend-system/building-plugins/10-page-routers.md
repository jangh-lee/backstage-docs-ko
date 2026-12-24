---
title: 페이지에 라우터 선택하기
slug: docs/frontend-system/building-plugins/page-routers
description: React Router v6, React Router v7, TanStack Router로 페이지를 렌더링한다
sidebar:
  label: 페이지 라우터
---

대부분의 페이지에는 라우터가 필요 없다. `@backstage/frontend-plugin-api`의 `useRouteRef`, `useRouteRefParams`, `useAppHref`는 프레임워크 자체의 라우팅으로 동작한다. 페이지가 어떤 라이브러리를 쓰든, 라이브러리를 전혀 쓰지 않든 모든 페이지에서 작동한다. 이 페이지의 다른 방법을 찾기 전에 먼저 이 훅을 써 본다.

프레임워크 경로 대상은 배포 베이스 이름(basename)을 제외하고 `/`로 시작해야 한다. 플러그인이 마운트된 위치를 하드코딩하지 않으려면 라우트 참조로 경로를 만든다. 빈 대상, 쿼리만 있는 대상, 해시만 있는 대상은 현재 경로(pathname)를 유지하고, 외부 URL도 계속 지원한다. `details`, `.`, `../edit` 같은 상대 경로에는 페이지 라우터가 필요하다. 페이지 라우터 안의 BUI 컨트롤은 해당 컨트롤의 라우트 범위에서 그 라이브러리의 상대 경로 규칙을 따른다. 앱 절대 경로와 라우트 참조 대상은 BUI와 라이브러리 자체 내비게이션 API 모두에서 플러그인 사이에도 동작한다.

기존 새 프론트엔드 시스템 페이지는 암묵적인 React Router v6 라우팅을 유지한다. 각 컨트롤의 라우트 범위에서 해석되는 상대 BUI 링크도 포함된다. 명시적인 페이지 라우터는 이 호환용 내비게이션 컨텍스트를 덮어쓴다. `useAppHref`, `useAppNavigate` 같은 프레임워크 훅은 여전히 앱 절대 경로를 요구한다.
라우트 파라미터, 상대 링크, 중첩 라우트는 바로 마이그레이션하지 않아도 계속 동작한다. 개발 중에는 이 폴백을 쓰는 네이티브 React Router API와 경로 상대 BUI 링크가 익스텐션별, 앱 인스턴스별로 경고를 한 번 기록한다. 앱 절대 경로, 외부 URL, 빈 대상·쿼리·해시 대상을 쓰는 BUI 링크는 호환 경고 없이 프레임워크 내비게이션을 쓴다. 해당 콘텐츠를 마이그레이션하려면 명시적인 페이지 라우터를 렌더링한다. 프레임워크 라우팅만 쓰는 페이지에는 필요 없다.

페이지에서 라이브러리 자체 API를 쓰려면 <em>페이지 라우터</em>를 추가한다. 페이지 라우터는 해당 페이지의 경로로 범위가 정해진 라우팅 컨텍스트를 제공하는 컴포넌트다. 페이지 범위 라우팅을 택한 이유는 [앱 히스토리와 프레임워크 라우팅](../architecture/37-app-history.md)을 참고한다.

:::note
페이지 라우터는 해당 페이지의 콘텐츠를 렌더링하는 라이브러리만 바꾼다. 브라우저 히스토리는 여전히 앱이 소유하며, 플러그인 사이의 내비게이션도 계속 `AppHistoryApi`를 거친다.
:::

라우팅 어댑터는 `@backstage/frontend-adapter-react-router-v6`, `@backstage/frontend-adapter-react-router-v7`, `@backstage/frontend-adapter-tanstack-router`로 게시되는 독립 프론트엔드 프레임워크 라이브러리다. 페이지를 소유한 패키지에 라우팅 피어 의존성과 함께 설치한다.

## 지연 로딩 페이지 컴포넌트에서 라우터 선언하기

페이지 라우터는 지연 로딩되는 페이지 컴포넌트 안에서 렌더링하는 방식으로 선언한다. 이렇게 하면 어댑터 import와 라우팅 라이브러리가 블루프린트 모듈에 들어가지 않는다. 붙일 익스텐션도, 채울 입력도 없다. 평범한 React이며, 페이지 라우터는 자신이 렌더링되는 앱 노드에서 라우팅 범위를 정한다.

```tsx title="plugins/tools/src/alpha.tsx"
import { PageBlueprint } from '@backstage/frontend-plugin-api';

const toolsPage = PageBlueprint.make({
  params: {
    path: '/tools',
    loader: () => import('./components/ToolsPage').then(m => <m.ToolsPage />),
  },
});
```

React Router에서는 페이지의 JSX를 페이지 라우터로 감싼다. TanStack Router에서는 [라우트 트리에 페이지 콘텐츠를 정의한다](#tanstack-router-사용).

```tsx title="./components/ToolsPage.tsx"
import { ReactRouterV6PageRouter } from '@backstage/frontend-adapter-react-router-v6';

export function ToolsPage() {
  return (
    <ReactRouterV6PageRouter>
      {/* Existing page JSX and local routes go here. */}
    </ReactRouterV6PageRouter>
  );
}
```

결과 구조는 다음과 같다.

```text
PageBlueprint (path: /tools)          app-owned mount, matched by the framework
└── ToolsPage                         lazily loaded component
    └── ReactRouterV6PageRouter       page router — routing scoped to /tools
        └── <Routes>/<Route>          relative paths resolve from /tools
            └── page content          inherits the page's routing scope
```

라우터는 프레임워크가 고르는 것이 아니라 콘텐츠가 추가하는 것이므로 라우터는 **중첩**된다. 두 라이브러리는 서로 다른 React 컨텍스트 객체를 게시한다. 그래서 다른 페이지 라우터의 콘텐츠 안에 있는 페이지 라우터는 첫 번째 컨텍스트를 대체하지 않고 두 번째 컨텍스트를 추가한다. 따라서 한 라이브러리로 작성한 페이지가 다른 라이브러리로 작성한 컴포넌트나 하위 페이지 전체를 품을 수 있고, 서로 상대를 알 필요가 없다.

### 라우트 마운트에서 페이지 라우터 선언하기

`PageBlueprint`와 `SubPageBlueprint`로 로드한 컴포넌트는 페이지 라우터를 선언할 수 있다. 라우트를 가진 일반 익스텐션도 `coreExtensionData.routePath`를 게시하면 같은 일을 할 수 있다. 앱은 `ExtensionBoundary` 바깥의 콘텐츠를 포함해 `coreExtensionData.reactElement` 출력 전체를 감싸는 형태로 익스텐션의 매칭된 범위를 만든다. 이는 이전 블루프린트에도 암묵적 호환성을 제공한다. 빈 라우트 경로도 범위를 만든다. 라우트 경로를 출력하지 않는 익스텐션은 주변 라우팅 범위를 상속한다. 익스텐션 컨텍스트, 로딩, 오류, 분석에는 `ExtensionBoundary`를 쓴다. 자식을 구성하고 렌더링하는 책임은 부모 익스텐션에 남는다.

라우트 마운트를 새로 도입하지 않는 콘텐츠는 보통 위쪽의 페이지 라우터를 쓴다. 라우팅 라이브러리의 중첩 라우트 안에서 이미 렌더링되는 엔티티 탭이나 카드는 그 페이지를 둘러싼 페이지 라우터를 추가하면 안 된다. 추가하면 라이브러리의 중첩 매치가 사라지고, 상대 링크가 탭이 아닌 페이지를 기준으로 해석될 수 있다.

### 범위를 정할 대상이 없는 페이지 라우터는 동작하지 않는다

페이지 라우터에는 페이지 마운트와 등록된 `AppHistoryApi`가 필요하다. 둘 중 하나라도 없으면 React Router 페이지 라우터는 자식을 그대로 렌더링한다. 덕분에 공유 컴포넌트를 기존 프론트엔드 시스템이나 독립 단위 테스트에서도 렌더링할 수 있다. TanStack 페이지 라우터는 콘텐츠가 라우트 트리에 속하는데 마운트와 히스토리 없이는 그 트리를 만들 수 없으므로 아무것도 렌더링하지 않는다.

## React Router v6 사용

`react-router-dom` v6를 쓰는 기존 플러그인은 상대 링크, 중첩 `<Routes>`, `useParams`에 대한 암묵적 호환성을 유지한다. 이 폴백에서 벗어나 마이그레이션하려면 명시적인 페이지 라우터를 추가한다.

```shell
yarn --cwd plugins/<plugin-name> add @backstage/frontend-adapter-react-router-v6
```

이 패키지는 `react-router-dom` 버전 6을 피어 의존성으로 요구하며, 해당 API를 쓰는 플러그인에는 이미 있다. 위에서 본 것처럼 지연 로딩 페이지 컴포넌트에서 `ReactRouterV6PageRouter`를 렌더링한다.

## React Router v7 사용

```shell
yarn --cwd plugins/<plugin-name> add @backstage/frontend-adapter-react-router-v7
```

이 패키지는 `react-router`와 `react-router-dom` 버전 7을 피어 의존성으로 요구한다. 플러그인에 아직 없다면 함께 설치한다.

```tsx title="./components/ToolsPage.tsx"
import { ReactRouterV7PageRouter } from '@backstage/frontend-adapter-react-router-v7';

export function ToolsPage() {
  return (
    <ReactRouterV7PageRouter>
      {/* Existing page JSX and local routes go here. */}
    </ReactRouterV7PageRouter>
  );
}
```

페이지 콘텐츠는 페이지 자체의 마운트 경로에 묶인 v7 컨텍스트 안에서 렌더링된다. 따라서 상대 `Link` 대상, 중첩 `<Routes>`, `useParams`는 모두 앱 루트가 아닌 페이지를 기준으로 해석된다.

## TanStack Router 사용

```shell
yarn --cwd plugins/<plugin-name> add @backstage/frontend-adapter-tanstack-router
```

어댑터와 함께 `@tanstack/react-router@1.131.2`와 `@tanstack/history@^1.131.2`를 설치한다. 라우터 피어 의존성은 패키지 패치 없이 React 18 타입 검사를 지원하는 릴리스로 고정되어 있다.

TanStack Router를 통합하는 방법은 플러그인 자체의 라우트 트리와 `createTanStackPageRouter`를 쓰는 것뿐이다. 페이지 라우터는 상대 경로와 절대 경로를 안정적으로 해석하려면 그 트리가 필요하다.

페이지가 처리하는 경로마다 라우트를 선언한다. 매칭되지 않는 경로에는 TanStack Router가 not-found 화면을 보여준다. 같은 페이지 콘텐츠가 더 깊은 모든 경로에도 나타나야 한다면 페이지 라우트 아래에 `$` 자식 라우트를 추가한다.

지연 로딩 페이지 컴포넌트 모듈의 모듈 범위에서 라우터를 한 번만 만든다. 페이지 레이아웃은 라우트 컴포넌트에 정의하고, 매칭된 자식 라우트는 `Outlet`으로 렌더링한다. 익스텐션 입력을 라우트 컴포넌트와 공유하려면 라우터를 자체 React 컨텍스트 프로바이더로 감싼다.

```tsx title="plugins/tools/src/components/ToolsPage.tsx"
import { createTanStackPageRouter } from '@backstage/frontend-adapter-tanstack-router';
import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import { ToolDetails } from './ToolDetails';

const ToolsPageRouter = createTanStackPageRouter({
  createRouter: ({ history, routePaths }) => {
    const rootRoute = createRootRoute({ component: Outlet });
    const routeTree = rootRoute.addChildren(
      routePaths.map(routePath => {
        const pageRoute = createRoute({
          getParentRoute: () => rootRoute,
          path: routePath,
          component: () => (
            <>
              <h1>Tools</h1>
              <Outlet />
            </>
          ),
        });
        const detailsRoute = createRoute({
          getParentRoute: () => pageRoute,
          path: 'details',
          component: ToolDetails,
        });
        return pageRoute.addChildren([detailsRoute]);
      }),
    );
    return createRouter({ routeTree, history });
  },
});

export function ToolsPage() {
  return <ToolsPageRouter />;
}
```

`history`는 앱 절대 경로를 쓰고 앱의 브라우저 타임라인을 공유한다. 전달되는 `routePaths`에는 페이지의 마운트 패턴이 파라미터를 포함해 TanStack 문법으로 들어 있다. 선택적 정적 세그먼트는 `/foo?/foo?`처럼 반복되는 세그먼트를 포함해 서로 다른 여러 패턴을 만든다. 플러그인의 라우트를 각 패턴에 마운트한다. `/`에 마운트하는 경우에는 플러그인의 라우트를 루트 라우트에 직접 붙인다. TanStack의 `basepath`는 `/`로 유지한다. 브라우저 href를 만들 때 페이지 라우터가 배포 베이스 이름을 적용한다. 그러면 `/catalog` 같은 대상은 라우트 참조로 만든 경우를 포함해 TanStack 자체의 `Link`나 `navigate`로 플러그인을 벗어날 수 있다. TanStack 타입은 어댑터 패키지와 플러그인 안에만 머물므로 프레임워크의 공개 계약으로 새어 나가지 않는다.

페이지 라우터는 구독, push·replace 블로커, 내비게이션 상태에 TanStack의 네이티브 히스토리 구현을 쓴다. 공유 브라우저 타임라인은 Backstage의 앱 히스토리가 소유한다. 앱에서 사용자 정의 `AppHistoryApi`를 제공한다면 push나 replace가 성공했을 때 반환하기 전에 `getSnapshot()`을 동기적으로 갱신하고 구독자에게 알려야 한다.
숫자로 지정하는 히스토리 이동은 비동기로 끝나며 `subscribe`로 알릴 수 있다. 내장 앱 히스토리는 두 요구 사항을 모두 지원한다.

사용자 정의 히스토리는 보고할 수 없는 스냅샷 메타데이터를 생략할 수 있다. 엔트리 인덱스와 키가 없으면 뒤로 가기 가능 여부와 엔트리 기반 복원이 제한된다. 페이지 라우터가 방문한 URL만으로는 브라우저 스택을 추론할 수 없기 때문이다.

TanStack의 push·replace 블로커는 해당 페이지 라우터를 거치는 내비게이션에만 적용된다. 다른 페이지 라우터가 시작한 내비게이션, 브라우저 이동, 페이지 언로드는 막지 않는다.

## 하위 페이지에 라우터 선택하기

하위 페이지는 페이지보다 한 단계 아래에 있는 평범한 라우트이며, 페이지보다 특별하지 않다. 자신의 지연 로딩 컴포넌트에서 라우터를 렌더링하는 방식으로 라우터를 선언한다. 프레임워크는 같은 라우트 트리로 하위 페이지를 매칭하고, 어떤 자식을 렌더링할지는 부모 페이지가 고른다. 페이지 라우터는 하위 페이지가 있다는 사실을 알 필요가 없다.

```tsx
const overviewSubPage = SubPageBlueprint.make({
  name: 'overview',
  params: {
    path: 'overview',
    title: 'Overview',
    loader: () => import('./components/Overview').then(m => <m.Overview />),
  },
});
```

하위 페이지도 같은 방식으로 자신의 JSX를 감싼다.

```tsx title="./components/Overview.tsx"
import { ReactRouterV7PageRouter } from '@backstage/frontend-adapter-react-router-v7';

export function Overview() {
  return (
    <ReactRouterV7PageRouter>
      {/* Existing page JSX and local routes go here. */}
    </ReactRouterV7PageRouter>
  );
}
```

여기서 선언한 페이지 라우터는 **하위 페이지**로 범위가 정해진다. 콘텐츠를 렌더링할 때 하위 페이지의 앱 노드가 컨텍스트에 있기 때문이다. 따라서 그 콘텐츠 안의 React Router `<Routes>` 트리는 페이지가 아니라 하위 페이지를 기준으로 작성하며, 상대 `Link`도 하위 페이지에서부터 해석된다.

하위 페이지가 있는 페이지는 자체 콘텐츠 영역이 없다. 그래서 하위 페이지 위에는 페이지 수준 라우터가 감쌀 대상이 없다. 각 하위 페이지가 자신의 라이브러리를 고르며, 형제 탭끼리 서로 다른 라이브러리를 써도 된다. React Router v6 탭 옆에 TanStack 탭을 두는 조합은 어느 방향이든 지원한다. 페이지 라우터를 선언하지 않은 탭에서도 프레임워크 링크는 동작한다.

라우터가 소유한 상태는 라우터를 선언한 하위 페이지에 속하므로 활성 탭이 바뀌면 다시 만들어진다. 헤더, 탭, 브레드크럼 같은 주변 페이지 셸은 계속 마운트된 채로 유지되며 프레임워크가 소유하므로 라우팅 라이브러리가 전혀 필요 없다.

```text
PageBlueprint (path: /tools)            page with sub-pages — no content of its own
├── SubPageBlueprint (path: overview)   sub-page — own app node and routing scope
│   └── Overview
│       └── ReactRouterV7PageRouter     scoped to /tools/overview
│           └── <Routes>/<Route>        relative paths resolve from /tools/overview
└── SubPageBlueprint (path: settings)   sibling tab — may use another library, or none
```

<a id="use-react-aria-components-directly"></a>

## React Aria 컴포넌트 직접 사용

컴포넌트의 라우트 범위에서 React Aria를 공개 내비게이션 계약에 연결한다. 이렇게 하면 사용자 정의 클릭 핸들러 없이 앵커와 컬렉션을 지원한다.

```tsx
import { useRoutingIntegration } from '@backstage/frontend-plugin-api/routing';
import {
  RouterProvider,
  Link,
  GridList,
  GridListItem,
} from 'react-aria-components';

export function ToolNavigation() {
  const navigation = useRoutingIntegration();
  return (
    <RouterProvider
      useHref={navigation.createHref}
      navigate={navigation.navigate}
    >
      <Link href="/tools">Tools</Link>
      <GridList aria-label="Tool pages">
        <GridListItem id="details" textValue="Details" href="/tools/details">
          Details
        </GridListItem>
      </GridList>
    </RouterProvider>
  );
}
```

페이지 라우터 안에서는 이 컨트롤이 상대 대상도 쓸 수 있다. React Aria는 브라우저에는 생성된 href를 쓰고, `navigate`에는 원래 대상을 전달한다. 키보드 상호작용, 수정 키를 누른 클릭, 네이티브 외부 내비게이션도 처리한다. 로컬 프로바이더는 상속된 레거시 통합도 덮어쓴다.

이 컴포넌트는 해당 라이브러리 라우트 안에 둔다. 하위 요소가 새 라우트 범위를 만든다면 그 범위에서 자체 통합이 필요하다. 이 프로바이더를 앱 루트로 옮기면 루트의 내비게이션 콜백이 캡처되어 하위 요소의 동작을 잃는다.

`RouterLink`는 앵커 렌더링과 내비게이션을 사용자 정의 링크에 위임하는 컴포넌트 라이브러리를 위한 대안이다. props와 ref를 전달하고 원래 작성한 대상을 넘긴다. 이미 href를 해석했거나 내비게이션을 먼저 가로채는 라이브러리 통합과는 함께 쓰지 않는다. 대신 위처럼 그 라이브러리의 라우팅 콜백을 쓴다.

## 컴포넌트 라이브러리 통합하기

`@backstage/frontend-plugin-api/routing`의 `useRoutingIntegration`은 호출한 컴포넌트의 라우트 범위에서 내비게이션을 제공한다. 페이지 라우터 밖에서는 앱 절대 경로, 외부 URL, 빈 대상·쿼리·해시 대상에 프레임워크 내비게이션을 쓴다. 페이지 라우터 안에서는 그 라이브러리의 상대 대상도 지원한다. 명시적 프레임워크 훅인 `useAppHref`와 `useAppNavigate`는 페이지 라우터 안에서도 엄격하게 유지된다.

- `createHref(target)`은 배포 베이스 이름을 포함한, 브라우저에서 바로 쓸 수 있는 href를 반환한다.
- `navigate(target, options)`는 생성된 href가 아니라 원래 작성한 대상을 받는다.
- `pathname`은 배포 베이스 이름을 포함한 현재 브라우저 경로다.

사용자 정의 앵커에는 기본 스타일이 없는 `RouterLink` 프리미티브를 쓴다. 이 컨텍스트 계약을 사용하며 ref, 이벤트, 수정 키 클릭, 다운로드, 네이티브 외부 내비게이션을 유지한다. UI에는 그 주위를 감싸는 스타일이 적용된 라이브러리 컴포넌트를 쓴다.

사용자 정의 앵커를 렌더링할 수 없는 컬렉션에서는 컬렉션이 렌더링되는 곳에서 훅을 사용한다. 예를 들어 브라우저 href와 활성화 콜백을 받는 라이브러리 통합은 다음처럼 쓸 수 있다.

```tsx
import { useRoutingIntegration } from '@backstage/frontend-plugin-api/routing';

function NavigationRows({ items }) {
  const navigation = useRoutingIntegration();
  return (
    <CustomGrid
      items={items}
      getHref={item => navigation.createHref(item.target)}
      onNavigate={item => navigation.navigate(item.target)}
    />
  );
}
```

`CustomGrid`는 여러분의 컴포넌트 라이브러리에서 통합이 일어나는 지점을 나타낸다. 키보드 상호작용, 수정 키 활성화, 다운로드, 네이티브 외부 링크는 계속 이 컴포넌트의 책임이다. `navigate`는 그 라이브러리가 클라이언트 측 내비게이션을 위임할 때만 호출한다. 생성된 href를 `navigate`에 다시 넘기지 말고 원래 작성한 대상을 따로 보관한다. 다시 넘기면 두 번 해석되거나 베이스 이름이 반복된다.

훅은 해당하는 라우트 범위에서 실행해야 한다. 개별 항목에 더 깊은 라우터 컨텍스트가 있다면 그 항목에서 훅을 사용한다. 앱 루트에서 캡처한 콜백을 가진 루트 프로바이더는 더 깊은 컨텍스트를 자동으로 알 수 없다. React Aria의 `RouterProvider`도 마찬가지다. `useHref`는 훅일 수 있지만 `navigate` 콜백은 프로바이더가 렌더링되는 위치에서 캡처된다. 이 통합을 적절한 범위에 두거나, 개별 앵커에는 `RouterLink`를 쓴다.

페이지 라우터는 안정적인 `useRoutingIntegration` 훅을 담은 `RoutingProvider`를 제공한다. 소비하는 쪽이 자신의 위치에서 이 훅을 호출하므로 중첩된 라우팅 컨텍스트를 읽을 수 있다. BUI 앱 통합도 같은 공개 계약을 쓰며, 어댑터는 BUI에 의존하지 않는다. 이 컨텍스트는 동결된 레거시 BUI 라우팅 컨텍스트와 독립적이다. 프로바이더는 앱 히스토리나 라우트 매칭을 대체하지 않으며, 이 둘은 계속 앱 API가 소유한다.

<a id="migrate-backstage-ui-routing"></a>

## Backstage UI 라우팅 마이그레이션

Backstage 앱은 Backstage UI(BUI) 내비게이션을 자동으로 설정한다. 주변 React Router에 의존하던 독립 앱은 `BUIProvider`에 `useNavigation` prop을 제공해야 한다. React Router는 더 이상 BUI의 피어 의존성이 아니다. 사이드바를 포함한 레거시 core-components는 계속 React Router를 쓰며, 앱이 제공하는 암묵적 React Router 호환성이 필요하다.

헤더 탭은 대소문자를 구분하지 않고 가장 구체적으로 일치하는 경로를 선택한다. 탭의 링크 URL은 내비게이션 훅이 제공한 대소문자를 그대로 유지한다.

훅은 세 멤버를 가진 `BUINavigation`을 반환한다.

- `createHref`는 대상을 브라우저 href로 해석한다.
- `navigate`는 그 대상으로 이동하며 `replace`와 `state` 옵션을 받는다.
- `pathname`은 현재 브라우저 경로를 담는다.

훅은 이를 사용하는 각 컨트롤에서 실행된다. 두 콜백 모두 상대 대상을 해당 컨트롤의 라우트 범위에서 해석해야 한다. 해석된 href와 `pathname`에는 배포 베이스 이름이 포함되어야 한다. 중첩된 BUI 프로바이더는 바깥쪽 훅을 상속한다. 훅이 없으면 컨트롤은 같은 설치본에서 명시적으로 제공된 React Aria `RouterProvider`나 네이티브 브라우저 내비게이션을 쓴다.

기존 통합을 업그레이드할 때는 다음 순서를 따른다.

1. 따로 번들된 BUI 컴포넌트를 업그레이드하기 전에 앱의 BUI 프로바이더를 먼저 업그레이드한다.
   Backstage 앱은 이전 컴포넌트를 위해 V2 React Router 통합을 유지한다.
   새 프로바이더는 새 라우팅 훅과 상관없이 중첩해도 V2를 보존한다.
1. 라우터별 `routerOptions`를 지원되는 `replace`와 `state` 옵션으로 바꾼다.
1. 페이지 라우터 밖에서는 앱 절대 경로나 라우트 참조 대상을 쓴다.
   페이지 라우터 안에서는 BUI 컨트롤이 라이브러리 상대 경로도 받는다.
   빈 대상은 쿼리와 해시를 지운 현재 경로로 해석된다.
1. 직접 쓰는 React Aria 컴포넌트는 [React Aria 통합](#use-react-aria-components-directly)에 설명한 대로 `useRoutingIntegration`에 연결한다.

BUI 링크는 사용자 정의 스킴과 대소문자가 섞인 스킴을 포함해 URL 스킴을 외부 대상으로 취급한다. 쿼리 문자열이나 프래그먼트에만 스킴이 나타나는 경우에는 외부 링크로 보지 않는다. `javascript:`, `data:`, `vbscript:`를 쓰는 대상은 대신 동작하지 않는 `about:blank` 링크가 되고 콘솔 경고를 남긴다. 카탈로그 어노테이션이나 다른 데이터에서 읽은 링크를 포함해, href를 받는 모든 BUI 컴포넌트에 적용된다.

`javascript:` 링크는 `onClick` 핸들러로 바꾼다. `data:` 링크는 콘텐츠를 직접 표시하거나 다운로드용 blob URL을 만든다. 그 밖의 스킴은 네이티브 브라우저 내비게이션을 쓴다.

## 동작 확인

테스트 앱에서 페이지를 렌더링하고 `apis.get(coreApis.appHistory)`로 이동한다.

```tsx title="plugins/tools/src/alpha.test.tsx"
import { coreApis } from '@backstage/frontend-plugin-api';
import { renderTestApp } from '@backstage/frontend-test-utils';
import { screen } from '@testing-library/react';

it('renders the tools page under a TanStack router', async () => {
  const { apis } = renderTestApp({
    extensions: [toolsPage],
    initialRouteEntries: ['/tools'],
  });
  const appHistory = apis.get(coreApis.appHistory)!;

  expect(await screen.findByText('Tools')).toBeInTheDocument();

  appHistory.navigate('/tools/details');

  expect(await screen.findByText('Tool details')).toBeInTheDocument();
});
```

페이지는 렌더링되지만 내비게이션으로 이동하지 않는다면, 콘텐츠가 `window.history`에 직접 쓰지 않고 페이지 라우터 자체의 API나 `@backstage/frontend-plugin-api`의 `useAppNavigate`로 이동하는지 확인한다.

## 다른 라이브러리 지원

위의 세 어댑터가 지원되는 어댑터이며 Backstage 리포지터리에서 관리한다. 다른 라우팅 라이브러리 지원을 추가하는 것은 플러그인 쪽 익스텐션 포인트가 아니라 Backstage에 기여하는 일이다.

플러그인에 여기서 다루지 않는 라이브러리가 필요하면 이슈를 연다. 기존 어댑터는 작으며, `packages/frontend-adapter-react-router-v6`, `packages/frontend-adapter-react-router-v7`, `packages/frontend-adapter-tanstack-router`의 소스가 새 어댑터가 해야 할 일의 기준이다.

- 앱의 히스토리와 페이지의 마운트를 라이브러리 자체 히스토리 인터페이스에 투영하며, `window.history.pushState`나 `replaceState`를 호출하지 않는다.
- 하위 페이지를 위한 라우트를 직접 만들지 않는다. 페이지보다 한 단계 위에 있는 프레임워크의 라우트 매칭이 이미 어느 하위 페이지를 보여줄지 정했으므로 어댑터가 받는 콘텐츠는 불투명하다.
- 마운트나 히스토리가 없으면 라우터 생성을 건너뛴다. `children`을 받는 어댑터는 이 경우 자식을 그대로 렌더링해야 한다.

활성 페이지나 하위 페이지가 만드는 것은 주변의 모든 페이지 라우터에 불투명하며, 페이지 라우터 컴포넌트는 `children`만 받는다. 퍼스트파티 어댑터는 현재 앱 노드와 앱 상대 경로(pathname)를 사용해 `RouteResolutionApi.resolvePath`로 라우팅 범위를 읽는다. 앱은 라우팅 트리를 컴파일하고 노드 계보를 한 번 인덱싱한 뒤 매칭 결과를 소비자끼리 공유한다.

`resolvePath({ pathname })`을 호출하면 가장 바깥쪽부터 가장 안쪽 순서로 정렬된 `{ matches }`를 반환한다. `node`를 지정하면 결과가 그 노드와 앱 트리 조상으로 제한되며, 경로가 없는 익스텐션이 상속한 라우팅 범위도 포함된다. 각 매치에는 노드, 구체적인 기본 경로, 누적된 라우트 패턴, 디코딩된 파라미터, 해당 라우트가 경로를 제공하는지 여부가 들어 있다.
pathname에는 배포 베이스 이름이 포함되지 않으며 현재 위치와 다를 수 있다. 덕분에 어댑터는 React가 렌더링하기 전에 내비게이션을 해석할 수 있다.
구체적인 마운트 경로와 라우트 패턴에는 별도의 React 컨텍스트나 어댑터 props가 필요 없다.

## 공유 컴포넌트에는 프레임워크 라우팅 선호

콘텐츠를 렌더링하거나 링크를 따라가거나 쿼리 파라미터를 읽기만 하는 페이지에는 페이지 라우터가 필요 없다. 앱 절대 위치에는 `useAppLocation`을, 쿼리 상태에는 `useAppSearchParams`를 쓴다. 이 훅은 공유 앱 히스토리를 구독하며, 기존 프론트엔드 시스템에서는 React Router로 폴백한다.

프레임워크 라우트 파라미터에는 라우트 참조와 함께 `useRouteRefParams`를, 라우트 참조에서 가져온 대상을 포함한 앱 절대 경로 내비게이션에는 `useAppNavigate`를 쓴다. 상대 경로는 페이지 라우터의 몫이다. 콘텐츠가 그 라이브러리의 중첩 라우트, 아웃렛, 그 밖의 라이브러리 고유 기능을 렌더링한다면 페이지 라우터를 유지한다. 공유 링크나 쿼리 훅만을 위해 페이지 라우터를 선언할 필요는 없다.
