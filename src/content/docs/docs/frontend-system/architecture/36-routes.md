---
title: 프론트엔드 라우트
slug: docs/frontend-system/architecture/routes
description: 프론트엔드 라우트
sidebar:
  label: 라우트
---

## 소개

Backstage 플러그인은 각각 독립된 기능 단위이며, 보통 다른 플러그인과 직접 통신하지 않는다. 이를 위해 프론트엔드 시스템의 여러 부분이 플러그인 간 통신에 간접 계층을 제공하는데, 라우팅 시스템도 그중 하나다.

Backstage 라우팅 시스템을 쓰면 플러그인 경계를 넘나드는 내비게이션을 구현할 수 있다. 이때 각 플러그인은 라우팅 계층 구조에서 다른 플러그인의 구체적인 경로나 위치를 알 필요가 없고, 자기 자신의 위치조차 몰라도 된다. 이는 라우트 참조라는 개념으로 이루어진다. 라우트 참조는 불투명한(opaque) 참조 값으로, 공유해서 앱의 여러 부분으로 가는 구체적인 링크를 만드는 데 쓸 수 있다. 라우트 참조의 경로는 플러그인 수준(플러그인 개발자)과 앱 수준(통합 담당자) 모두에서 설정할 수 있다. 플러그인 안에서 다른 곳으로 링크하거나 다른 곳에서 링크해 들어올 수 있게 하려는 페이지 콘텐츠가 있다면, 그에 대한 라우트 참조를 만드는 것은 플러그인 개발자의 몫이다.

라우트 참조가 구체적인 URL이 되는 과정은 다음과 같다.

```mermaid
flowchart LR
  A["Plugin page"] -->|"useRouteRef"| B["ExternalRouteRef"]
  B -->|"bound at app startup"| C["Target RouteRef"]
  C -->|"mount path resolved at runtime"| D["Concrete URL"]
  D --> A
```

## 라우트 참조

플러그인 개발자는 Backstage 라우팅 시스템에 경로를 노출하려고 `RouteRef`를 만든다. 라우트를 코드로 정의하는 방법은 아래에서 살펴보고, 코드로 들어가기 전에 앱 수준에서 라우트를 설정하는 방법부터 설명한다. 플러그인 개발자가 플러그인이 제공하는 라우트의 기본 경로를 정하지만, 경로는 설정할 수 있으므로 앱 통합 담당자가 언제든 라우트에 사용자 정의 경로를 지정할 수 있다.

라우트 참조에는 일반 라우트, 하위 라우트, 외부 라우트의 세 가지 유형이 있다. 이어지는 절에서 각각의 개념과 코드 정의를 다룬다.

<a id="creating-a-route-reference"></a>

### 라우트 참조 만들기

_절대_ 라우트 또는 _일반_ 라우트라고도 하는 라우트 참조는 다음과 같이 만든다.

```tsx title="plugins/catalog/src/routes.ts"
import { createRouteRef } from '@backstage/frontend-plugin-api';

// 라우트 참조를 만든다. 아직 어떤 플러그인 페이지와도 연결되지 않았다
export const indexRouteRef = createRouteRef();
```

라우트 참조 자체는 플러그인 인스턴스를 만드는 파일과 다른 파일, 예를 들어 최상위 `routes.ts`에서 만드는 경우가 많다는 점에 유의한다. 같은 플러그인의 다른 부분에서 라우트 참조를 쓸 때 순환 import가 생기지 않게 하기 위해서다.

라우트 참조 자체에는 아무 동작도 없다. 라우트 참조는 앱 안의 라우트 대상을 나타내는 불투명한 값이며, 런타임에 특정 경로에 바인딩된다. 라우트 참조의 역할은 간접 계층을 제공해, 원래는 서로에게 라우팅하는 방법을 모르는 여러 페이지를 연결하는 것이다.

### 플러그인에 라우트 참조 제공하기

앞 절의 코드 조각만으로는 라우트가 어느 플러그인에 속하는지 알 수 없다. 이를 지정하려면 페이지 익스텐션 같은 라우터블 익스텐션(routable extension)을 만들 때 라우트 참조를 사용해야 한다.

```tsx title="plugins/catalog/src/plugin.tsx"
import {
  createFrontendPlugin,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import { indexRouteRef } from './routes';

const catalogIndexPage = PageBlueprint.make({
  // 인덱스 페이지이므로 `name` 옵션은 생략한다
  params: {
    path: '/entities',
    // highlight-next-line
    routeRef: indexRouteRef,
    loader: () => import('./components').then(m => <m.IndexPage />),
  },
});

export default createFrontendPlugin({
  pluginId: 'catalog',
  // highlight-start
  routes: {
    index: indexRouteRef,
  },
  // highlight-end
  extensions: [catalogIndexPage],
});
```

위 예제에서는 `indexRouteRef`를 `catalogIndexPage` 익스텐션과 연결하고, 라우트 참조와 페이지를 모두 Catalog 플러그인으로 제공했다. 따라서 이 플러그인을 앱에 설치하면 인덱스 페이지가 새로 만든 `RouteRef`와 연결되고, 이 라우트 참조로 페이지 익스텐션으로 이동할 수 있다.

라우트를 이미 익스텐션에 전달했는데 왜 `routes` 옵션이 필요한지 의아할 수 있다. 이 옵션이 있어야 다른 플러그인이 이 페이지로 라우팅할 수 있으며, 자세한 내용은 [라우트 바인딩](#binding-external-route-references) 절에서 설명한다.

### 경로 파라미터가 있는 참조 정의하기

라우트 참조는 선택적으로 `params` 옵션을 받는다. 이 옵션에 나열한 파라미터 이름은 라우트 경로에 반드시 있어야 한다. 다음은 `/entities/:kind/:namespace/:name` 경로처럼 `kind`, `namespace`, `name` 파라미터가 필요한 라우트의 참조를 만드는 방법이다.

```tsx title="plugins/catalog/src/routes.ts"
import { createRouteRef } from '@backstage/frontend-plugin-api';

export const detailsRouteRef = createRouteRef({
  // 이 라우트 참조의 경로에 반드시 포함해야 하는 파라미터
  // highlight-next-line
  params: ['kind', 'namespace', 'name'],
});
```

### 라우트 참조 사용하기

라우트 참조로 같은 플러그인의 페이지나 다른 플러그인의 페이지에 링크할 수 있다. 이 절에서는 첫 번째 경우를 다룬다. 다른 플러그인의 페이지에 링크하는 방법은 아래 [외부 라우트](#external-route-references) 절을 참고한다.

"Foo" 컴포넌트 상세 페이지로 가는 링크가 있는 Catalog 인덱스 페이지를 렌더링하는 플러그인을 만든다고 하자. 인덱스 페이지 코드는 다음과 같다.

```tsx title="plugins/catalog/src/components/IndexPage.tsx"
import { useRouteRef } from '@backstage/frontend-plugin-api';
import { detailsRouteRef } from '../routes';

export const IndexPage = () => {
  // highlight-next-line
  const getDetailsPath = useRouteRef(detailsRouteRef);
  return (
    <div>
      <h1>Index Page</h1>
      {/* highlight-next-line */}
      {getDetailsPath && (
        <a
          {/* highlight-start */}
          href={getDetailsPath({
            kind: 'component',
            namespace: 'default',
            name: 'foo',
          })}
          {/* highlight-end */}
        >
          See "Foo" details
        </a>
      )}
    </div>
  );
};
```

`useRouteRef` 훅으로 상세 페이지 경로를 반환하는 링크 생성 함수를 만든다. 먼저 라우트를 사용할 수 있는지 확인해야 한다. 사용할 수 없으면 링크 생성 함수는 `undefined`다. 그다음 kind, namespace, name이 담긴 객체를 넘겨 링크 생성 함수를 호출한다. 이 파라미터로 "Foo" 상세 페이지의 구체적인 경로를 만든다.

상세 페이지는 다음과 같이 URL에서 파라미터를 가져올 수 있다.

```tsx title="plugins/catalog/src/components/DetailsPage.tsx"
import { useRouteRefParams } from '@backstage/frontend-plugin-api';
import { detailsRouteRef } from '../routes';

export const DetailsPage = () => {
  // highlight-next-line
  const params = useRouteRefParams(detailsRouteRef);
  return (
    <div>
      <h1>Details Page</h1>
      <ul>
        {/* highlight-start */}
        <li>Kind: {params.kind}</li>
        <li>Namespace: {params.namespace}</li>
        <li>Name: {params.name}</li>
        {/* highlight-end */}
      </ul>
    </div>
  );
};
```

위 코드에서는 `useRouteRefParams` 훅으로 URL에서 엔티티를 구성하는 ID를 가져온다. 파라미터 객체에는 kind, namespace, name 세 값이 들어 있다. 이 값을 화면에 표시하거나 이 값으로 API를 호출할 수 있다.

같은 패키지의 페이지에 링크하므로 라우트 참조를 직접 사용했다. 다른 플러그인의 페이지에 링크하는 방법은 다음 절에서 살펴본다.

<a id="external-route-references"></a>

## 외부 라우트 참조

외부 라우트는 외부 플러그인의 페이지에 링크하기 위한 것이다.
이 절의 예제에서는 Catalog 엔티티 목록 페이지에서 Scaffolder의 컴포넌트 생성 페이지로 링크한다고 가정한다.

Scaffolder 플러그인을 직접 참조하면 불필요한 의존성이 생기므로 그렇게 하지 않는다. 직접 참조하면 링크를 플러그인 스스로 정하게 되어, 앱이 플러그인을 서로 연결하는 유연성도 떨어진다. 이 문제를 풀기 위해 `ExternalRouteRef`를 사용한다. 외부 라우트 참조도 일반 라우트 참조처럼 `useRouteRef`에 넘겨 구체적인 URL을 만들 수 있다. 다만 페이지 익스텐션에서는 쓸 수 없고, 대신 앱에서 라우트 바인딩으로 대상 라우트와 연결해야 한다.

Scaffolder 플러그인 안에 새 `RouteRef`를 만든다. 이름은 링크할 수 있는 특정 플러그인 페이지가 아니라 플러그인 안에서의 역할을 설명하는 중립적인 이름으로 지어, 최종 대상은 앱이 정하게 한다. 예를 들어 Catalog 엔티티 목록 페이지가 헤더에서 Scaffolder의 컴포넌트 생성 페이지로 링크하려면 다음과 같은 `ExternalRouteRef`를 선언할 수 있다.

```tsx title="plugins/catalog/src/routes.ts"
import { createExternalRouteRef } from '@backstage/frontend-plugin-api';

export const createComponentExternalRouteRef = createExternalRouteRef();
```

외부 라우트도 일반 라우트와 비슷한 방식으로 사용한다.

```tsx title="plugins/catalog/src/components/IndexPage.tsx"
import { useRouteRef } from '@backstage/frontend-plugin-api';
import { createComponentExternalRouteRef } from '../routes';

export const IndexPage = () => {
  // highlight-next-line
  const getCreateComponentPath = useRouteRef(createComponentExternalRouteRef);
  return (
    <div>
      <h1>Index Page</h1>
      {/* highlight-start */}
      {getCreateComponentPath && (
        <a href={getCreateComponentPath()}>Create Component</a>
      )}
      {/* highlight-end */}
    </div>
  );
};
```

이 바인딩이 있으면 Catalog 플러그인 안의 `useRouteRef(createComponentExternalRouteRef)`는 Scaffolder의 컴포넌트 생성 페이지가 마운트된 경로가 어디든 그곳으로 가는 링크를 만든다. Catalog 플러그인과 Scaffolder 사이에 직접적인 의존성이 없다는 점, 즉 Scaffolder 패키지에서 `createComponentExternalRouteRef`를 import하지 않는다는 점에 주목하자.

마지막으로 플러그인으로 페이지와 외부 라우트를 제공한다.

```tsx title="plugins/catalog/src/plugin.tsx"
import {
  createFrontendPlugin,
  PageBlueprint,
  useRouteRef,
} from '@backstage/frontend-plugin-api';
import { indexRouteRef, createComponentExternalRouteRef } from './routes';

const catalogIndexPage = PageBlueprint.make({
  params: {
    path: '/entities',
    routeRef: indexRouteRef,
    loader: () => import('./components').then(m => <m.IndexPage />),
  },
});

export default createFrontendPlugin({
  pluginId: 'catalog',
  routes: {
    index: indexRouteRef,
  },
  // highlight-start
  externalRoutes: {
    createComponent: createComponentExternalRouteRef,
  },
  extensions: [catalogIndexPage],
  // highlight-end
});
```

외부 라우트에도 파라미터를 둘 수 있다. 예를 들어 Scaffolder에서 엔티티 상세 페이지로 링크하려면, Catalog 상세 페이지가 기대하는 파라미터와 같은 파라미터를 받는 외부 라우트를 만들어야 한다.

```tsx title="plugins/scaffolder/src/routes.ts"
import { createExternalRouteRef } from '@backstage/frontend-plugin-api';

export const entityDetailsExternalRouteRef = createExternalRouteRef({
  // highlight-next-line
  params: ['kind', 'namespace', 'name'],
});
```

이제 이 외부 라우트를 해석하도록 앱을 설정해, Scaffolder는 Catalog 엔티티 페이지로, Catalog는 Scaffolder 페이지로 링크하게 하자.

<a id="binding-external-route-references"></a>

### 외부 라우트 참조 바인딩하기

외부 라우트의 연결은 앱이 제어한다. 플러그인의 각 `ExternalRouteRef`는 실제 `RouteRef`에 바인딩해야 하며, 이 `RouteRef`는 보통 다른 플러그인의 것이다. 바인딩은 앱 시작 시 한 번 이루어지고, 이후 앱이 실행되는 동안 구체적인 라우트 경로를 해석하는 데 쓰인다.

앞의 Catalog 엔티티 목록 페이지에서 Scaffolder 컴포넌트 생성 페이지로 가는 예제라면, 앱 설정 파일에 다음과 같이 쓸 수 있다.

```yaml title="app-config.yaml"
app:
  routes:
    bindings:
      # Catalog의 컴포넌트 생성 참조를 쓰면 Scaffolder의 컴포넌트 생성 페이지를 가리킨다
      # highlight-next-line
      catalog.createComponent: scaffolder.index
      # Scaffolder의 컴포넌트 상세 참조를 쓰면 Catalog 상세 페이지를 가리킨다
      # highlight-next-line
      scaffolder.componentDetails: catalog.details
      # scaffolder에서 catalog import 페이지로 가는 기본 라우트 바인딩을 명시적으로 끈다
      scaffolder.registerComponent: false
```

바인딩을 `false`로 설정하면 기본 대상을 포함해 외부 라우트가 비활성화된다. 그 라우트를 쓰는 링크는 사용할 수 없게 된다.

`createApp`의 옵션으로 코드에서 같은 내용을 표현할 수도 있다. 물론 두 방법 중 하나만 쓰면 된다.

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import catalog from '@backstage/plugin-catalog';
import scaffolder from '@backstage/plugin-scaffolder';

const app = createApp({
  // highlight-start
  bindRoutes({ bind }) {
    bind(catalog.externalRoutes, {
      createComponent: scaffolder.routes.createComponent,
    });
    bind(scaffolder.externalRoutes, {
      componentDetails: catalog.routes.details,
      registerComponent: false,
    });
  },
  // highlight-end
});

export default app.createRoot();
```

앱에서 `RouteRef`를 직접 import해 쓰지 않고, 플러그인 인스턴스로 플러그인의 라우트에 접근한다는 점에 주목하자. 이렇게 하면 라우트의 네임스페이스가 더 잘 나뉘고 라우트를 찾기도 쉬워지며, 플러그인 패키지마다 따로 export하는 항목 수도 줄어든다.

이 간접 계층은 통합 방식에 유연성을 제공해야 하는 오픈 소스 플러그인에 특히 유용하다. 자체 Backstage 애플리케이션용으로 내부에서 만드는 플러그인이라면 직접 import를 쓰거나 구체적인 라우트 경로 문자열을 바로 써도 된다. 다만 내부 플러그인에서도 전체 라우팅 시스템을 쓰면 이점이 있다. 라우트를 구조화하는 데 도움이 되고, 아래에서 보듯 라우트 파라미터 관리에도 도움이 된다.

<a id="default-targets-for-external-route-references"></a>

### 외부 라우트 참조의 기본 대상

외부 라우트 참조에 기본 대상을 정의할 수 있으며, 그러면 앱에서 라우트를 바인딩하지 않아도 될 수 있다. 합리적인 기본값을 제공하므로 새 플러그인을 설치할 때 필요한 설정이 줄어든다. 물론 외부 라우트 참조를 플러그인 인스턴스의 `externalRoutes` 속성으로 export하기만 하면, 앱에서 라우트 바인딩을 여전히 오버라이드할 수 있다.

기본 대상은 라우트 바인딩 설정과 같은 문법을 쓰며, 대상 플러그인과 라우트가 존재할 때만 사용된다. 예를 들어 catalog는 컴포넌트 생성 외부 라우트의 기본 대상을 다음과 같이 정의할 수 있으며, 그러면 앞 예제의 바인딩이 필요 없어진다.

```tsx title="plugins/catalog/src/routes.ts"
import { createExternalRouteRef } from '@backstage/frontend-plugin-api';

export const createComponentExternalRouteRef = createExternalRouteRef({
  // highlight-next-line
  defaultTarget: 'scaffolder.createComponent',
});
```

## 하위 라우트 참조

마지막으로 만들 수 있는 라우트 참조 종류는 `SubRouteRef`다. 절대 `RouteRef`나 다른 `SubRouteRef`를 기준으로 고정된 상대 경로를 갖는 라우트 참조를 만들 때 쓴다. 페이지 익스텐션 컴포넌트의 하위 라우트에 내부적으로 마운트되는 페이지가 있고, 다른 플러그인이 그 페이지로 라우팅할 수 있게 하려는 경우에 유용하다. 플러그인 자체의 내부 라우팅을 처리하는 유틸리티로도 쓸 만하다.

예를 들면 다음과 같다.

```tsx title ="plugins/catalog/src/routes.ts"
import {
  createRouteRef,
  createSubRouteRef,
} from '@backstage/frontend-plugin-api';

export const indexRouteRef = createRouteRef();
// highlight-start
export const detailsSubRouteRef = createSubRouteRef({
  parent: indexRouteRef,
  path: '/details',
});
// highlight-end
```

하위 라우트는 일반 라우트에 연결되고 하위 라우트 경로를 반드시 지정해야 하므로, 하위 라우트를 만드는 방법은 일반 라우트나 외부 라우트와 크게 다르다. 하위 라우트에 파라미터가 있으면 경로 문자열에 파라미터를 포함해야 한다.

```tsx title ="plugins/catalog/src/routes.ts"
// 앞 예제 파일의 나머지 부분은 생략한다
export const detailsSubRouteRef = createSubRouteRef({
  parent: indexRouteRef,
  // highlight-next-line
  path: '/:name/:namespace/:kind',
});
```

`SubRouteRef`는 다른 `SubRouteRef`의 부모가 될 수도 있다. 이렇게 하면 라우트 참조가
중첩된 애플리케이션 라우트와 같은 계층 구조를 따를 수 있다.

```tsx title="plugins/catalog/src/routes.ts"
export const revisionSubRouteRef = createSubRouteRef({
  parent: indexRouteRef,
  path: '/:name/:revision',
});

export const revisionAttachmentsSubRouteRef = createSubRouteRef({
  parent: revisionSubRouteRef,
  path: '/attachments',
});
```

`createSubRouteRef`에 넘기는 각 `path`는 바로 위 부모를 기준으로 한 상대 경로다.
중첩된 라우트는 조상의 파라미터를 모두 물려받으므로
`useRouteRef(revisionAttachmentsSubRouteRef)`에는 `name`과
`revision`이 모두 필요하다. 파라미터 이름은 부모 체인 전체에서 고유해야 한다.

하위 라우트 참조는 프레임워크 라우팅이므로 `useRouteRef`와 `useRouteRefParams`는
어느 페이지에서든 하위 라우트 참조를 해석한다. 아래 예제처럼 하위 라우트를 실제 React Router
`<Route>`로 등록하는 것은 별개의 결정이다. 여기에는 React Router 컨텍스트가 필요하며,
이 컨텍스트는 [페이지 라우터](../building-plugins/10-page-routers.md)가 제공한다.
기존 v6 페이지는 암묵적인 호환성을 유지한다. 지연 로드되는 페이지 컴포넌트에 페이지 라우터를
명시적으로 두면 이 폴백에서 벗어나게 된다.

```tsx title="plugins/catalog/src/components/IndexPage.tsx"
import { ReactRouterV6PageRouter } from '@backstage/frontend-adapter-react-router-v6';
import { Routes, Route, useLocation } from 'react-router-dom';
import { useRouteRef } from '@backstage/frontend-plugin-api';
import { indexRouteRef, detailsSubRouteRef } from '../routes';
import { DetailsPage } from './DetailsPage';

export const IndexPage = () => (
  <ReactRouterV6PageRouter>
    <IndexPageContent />
  </ReactRouterV6PageRouter>
);

const IndexPageContent = () => {
  const { pathname } = useLocation();

  // highlight-start
  const getIndexPath = useRouteRef(indexRouteRef);
  const getDetailsPath = useRouteRef(detailsSubRouteRef);
  // highlight-end

  return (
    <div>
      <h1>Index Page</h1>
      {/* 상세 하위 라우트로 링크한다 */}
      {/* highlight-start */}
      {pathname === getIndexPath?.() ? (
        <a
          {/* 상세 하위 라우트의 파라미터를 설정한다 */}
          href={getDetailsPath?.({
            kind: 'component',
            namespace: 'default',
            name: 'foo',
          })}
        >
          Show details
        </a>
        {/* highlight-end */}
      ) : (
        {/* highlight-next-line */}
        <a href={getIndexPath?.()}>Hide details</a>
      )}
      {/* 상세 하위 라우트를 등록한다 */}
      <Routes>
        {/* highlight-next-line */}
        <Route path={detailsSubRouteRef.path} element={<DetailsPage />} />
      </Routes>
    </div>
  );
};
```

하위 라우트 URL의 파라미터는 다음과 같이 가져온다. 파라미터는 React Router가 아니라
라우트 참조에서 읽는다. `useRouteRefParams`는 프레임워크에서 값을 가져오므로
페이지가 페이지 라우터를 선언했는지와 관계없이 동작하고, 하위 라우트 자체의 경로로
타입이 정해진다.

```tsx title="plugins/catalog/src/components/DetailsPage.tsx"
import { useRouteRefParams } from '@backstage/frontend-plugin-api';
import { detailsSubRouteRef } from '../routes';

export const DetailsPage = () => {
  // highlight-next-line
  const params = useRouteRefParams(detailsSubRouteRef);
  return (
    <div>
      <h1>Details Sub Page</h1>
      <ul>
        {/* highlight-start */}
        <li>Kind: {params.kind}</li>
        <li>Namespace: {params.namespace}</li>
        <li>Name: {params.name}</li>
        {/* highlight-end */}
      </ul>
    </div>
  );
};
```

마지막으로 플러그인이 하위 라우트를 제공하는 방법을 보자. `IndexPage`는
React Router `<Routes>` 트리를 만들기 때문에, 지연 로드되는 컴포넌트 안에서
React Router 페이지 라우터를 렌더링해 페이지 라우터를 선언한다.

```tsx title="plugins/catalog/src/plugin.tsx"
import {
  createFrontendPlugin,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import { indexRouteRef, detailsSubRouteRef } from './routes';

const catalogIndexPage = PageBlueprint.make({
  params: {
    path: '/entities',
    routeRef: indexRouteRef,
    // highlight-start
    loader: () => import('./components').then(m => <m.IndexPage />),
    // highlight-end
  },
});

export default createFrontendPlugin({
  pluginId: 'catalog',
  routes: {
    index: indexRouteRef,
    // highlight-next-line
    details: detailsSubRouteRef,
  },
  extensions: [catalogIndexPage],
});
```

페이지 라우터는 `IndexPage`가 import하므로 페이지 컴포넌트와 함께 로드된다. 블루프린트는 그 컴포넌트를 로드하기만 한다.

## 라우트 별칭: 모듈에서 라우팅되는 익스텐션 오버라이드하기

[모듈로 플러그인의 익스텐션을 오버라이드](./25-extension-overrides.md#creating-a-frontend-module)할 수 있다. 오버라이드하는 익스텐션에 라우트 참조가 필요한 경우도 있다. 플러그인 인스턴스를 import해 `routes` 속성으로 접근할 수도 있지만, 그러면 플러그인에 직접 의존하게 되고 패키지 중복 문제가 생겨 라우트 참조까지 깨질 위험이 있다.

라우트 참조에 직접 접근하는 대신, 플러그인의 원래 라우트 참조에 대한 별칭 역할을 하는 새 라우트 참조를 만들 수 있다. 예를 들어 다음과 같이 catalog 인덱스 페이지를 사용자 정의 페이지로 오버라이드할 수 있다.

```tsx
const indexRouteRef = createRouteRef({ aliasFor: 'catalog.catalogIndex' });

export default createFrontendModule({
  pluginId: 'catalog',
  extensions: [
    PageBlueprint.make({
      params: {
        path: '/catalog',
        routeRef: indexRouteRef,
        loader: () =>
          import('./CustomCatalogIndexPage').then(m => (
            <m.CustomCatalogIndexPage />
          )),
      },
    }),
  ],
});
```

별칭은 그 별칭을 정의한 플러그인 안으로 한정된다. 별칭도 import해서 `useRouteRef` 등으로 평소처럼 쓸 수 있지만, 그렇게 하려면 반드시 익스텐션으로 앱에 등록되어 있어야 한다. 예를 들어 다음 코드는 동작하지 않는다.

```tsx
function MyInvalidComponent() {
  // 이 코드는 유효하지 않다
  const link = useRouteRef(
    createRouteRef({ aliasFor: 'catalog.catalogIndex' }),
  );

  // ...
}
```

## 프레임워크 라우팅

라우트 참조는 프레임워크 자체 라우팅이 해석한다. 프레임워크 라우팅은 라우팅 라이브러리가
있든 없든 모든 페이지에서 동작한다. 대부분의 페이지에는 라우팅 라이브러리가
전혀 필요 없다.

라우팅 라이브러리 자체의 API를 쓰려는 페이지는 자신의 콘텐츠 안에서 페이지 라우터를
렌더링한다.

앱 히스토리와 스냅샷, 프레임워크 내비게이션 훅, 페이지 마운트와 오류, 리디렉션 규칙 같은
프레임워크 라우팅의 동작 방식은
[앱 히스토리와 프레임워크 라우팅](./37-app-history.md)을 참고한다. 페이지 라우터를 고르고
선언하는 방법은
[페이지에 맞는 라우터 고르기](../building-plugins/10-page-routers.md)를 참고한다.
플러그인에서 내비게이션을 테스트하는 방법은
[테스트](../building-plugins/02-testing.md#navigation-and-app-history)를 참고한다.
