---
title: 프론트엔드 시스템 변경 이력
slug: docs/frontend-system/architecture/migrations
description: 프론트엔드 시스템 코어 API 버전별 변경 이력 문서.
sidebar:
  label: 변경 이력
---

## 소개

이 절에서는 프론트엔드 시스템 코어 API의 버전별 마이그레이션 가이드를 제공한다. 각 가이드는 특정 Backstage 릴리스에서 바뀐 내용을 요약하고, 코어 API 사용 코드를 어떻게 갱신하는지 설명한다.

이 가이드는 이미 코드를 새 프론트엔드 시스템으로 마이그레이션했고 최신 변경 사항을 계속 따라가려는 앱 작성자와 플러그인 작성자를 위한 것이다. export 이름 변경처럼 사용 중단(deprecated) 메시지로 설명할 수 있는 사소한 마이그레이션은 다루지 않는다.

## 1.57

이번 릴리스에서는 프론트엔드 시스템이 라우팅을 처리하는 방식이 바뀌고, 대부분의 프론트엔드 패키지에 React 18이 필요해졌다. 이제 앱이 브라우저 히스토리를 소유하고 이를 `AppHistoryApi`로 노출하며, 각 페이지는 앱 전체가 공유하는 단일 React Router 대신 자신의 라우팅 라이브러리를 고른다. 플러그인은 모든 페이지에서 똑같이 동작하는 프레임워크 API로 내비게이션하고, 라우팅 라이브러리 자체의 API가 필요한 페이지는 페이지 라우터를 렌더링한다. 설계 배경은 [RFC #33603](https://github.com/backstage/backstage/issues/33603)을 참고한다.

앱이 기본 라우팅 설정을 쓴다면, 라우팅과 관련해 꼭 해야 할 일은 아래에서 설명하는 라우터 오버라이드 제거뿐이다. 나머지 라우팅 변경은 내비게이션을 사용자 정의한 앱, Backstage 앱 밖에서 Backstage UI를 쓰는 앱, 라우터 전용 API를 쓰는 플러그인 작성자에게 영향을 준다.

### `RouterBlueprint`와 `app/root` 라우터 입력 제거

`@backstage/plugin-app-react`의 `RouterBlueprint`와 `app/root` 익스텐션의 `router` 입력이 제거되었다. `@backstage/core-compat-api`의 `convertLegacyAppOptions`도 `components.Router` 옵션을 넘기면 예외를 던진다. 앱이 브라우저 히스토리를 직접 만들고 소유하므로, 자체 라우터를 설치하는 루트 컴포넌트가 있으면 앱이 관찰할 수 없는 두 번째 히스토리가 생기기 때문이다.

기존 라우터 오버라이드를 어떻게 처리할지는 그 오버라이드가 하던 일에 따라 다르다.

- `BrowserRouter`만 렌더링했다면 삭제한다. 이제 앱이 히스토리를 제공한다.
- 라우터를 전역 프로바이더로 감쌌다면, 그 프로바이더를 `@backstage/plugin-app-react`의 `AppRootWrapperBlueprint`로 옮긴다.
- 다른 라우터 라이브러리를 설치했다면, 그 라이브러리가 필요한 각 페이지의 지연 로드 컴포넌트 안에서 해당 라이브러리의 페이지 라우터를 렌더링한다. [페이지 라우터](../building-plugins/10-page-routers.md)를 참고한다.

예를 들어 이전에는 쿼리 클라이언트를 추가하려고 라우터를 오버라이드하던 앱이

```tsx
import { BrowserRouter } from 'react-router-dom';
import { RouterBlueprint } from '@backstage/plugin-app-react';

export default RouterBlueprint.make({
  params: {
    component: ({ children }) => (
      <BrowserRouter>
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      </BrowserRouter>
    ),
  },
});
```

이제는 프로바이더를 앱 루트 래퍼로 옮기고, 다른 익스텐션처럼 설치한다.

```tsx
import { AppRootWrapperBlueprint } from '@backstage/plugin-app-react';

export const queryClientWrapper = AppRootWrapperBlueprint.make({
  name: 'query-client',
  params: {
    component: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  },
});
```

기존 프론트엔드 시스템에 남아 있는 앱은 영향을 받지 않는다.

### 앱이 브라우저 히스토리를 소유한다

앱은 브라우저 히스토리를 만들고 `AppHistoryApi`로 노출한다. 이 API는 `@backstage/frontend-plugin-api`의 `coreApis.appHistory`로 사용할 수 있다. 페이지 라우터, 내비게이션 훅, 내비게이션 분석(analytics)이 모두 이 하나의 히스토리를 관찰하므로, 브라우저의 뒤로 가기와 앞으로 가기가 라우트 매칭과 동기화된 상태를 유지한다.

프레임워크 내비게이션에 넘기는 목적지는 앱 기준 절대 경로여야 한다. 즉 `/`로 시작하고 배포 basename을 빼야 한다. `/catalog`는 다른 플러그인의 페이지 라우터 안에서도 항상 앱 루트 기준의 그 경로를 뜻한다. 비어 있는 대상, 쿼리만 있는 대상, 해시만 있는 대상은 현재 pathname을 유지한다. `details`, `.`, `../edit` 같은 경로 기준 상대 대상은 프레임워크 내비게이션에서 거부되며, 대신 페이지 라우터가 자기 라이브러리의 상대 경로 동작 방식을 제공한다. 외부 URL은 브라우저 내비게이션을 쓰고 `replace` 옵션을 반영한다. `navigate`와 `createHref`는 모두 `javascript:` 같은 실행 가능한 URL 스킴을 `about:blank`로 바꾸고 경고를 로그에 남긴다.

해시 기반 배포, 임베디드 뷰, 내비게이션을 소유하는 호스트 애플리케이션이라면 `ApiBlueprint` 팩토리로 `coreApis.appHistory`에 자체 `AppHistoryApi` 구현을 등록한다.

```tsx
import { ApiBlueprint, coreApis } from '@backstage/frontend-plugin-api';

const appHistory = ApiBlueprint.make({
  name: 'app-history',
  params: defineParams =>
    defineParams({
      api: coreApis.appHistory,
      deps: {},
      factory: () => createMyAppHistory(),
    }),
});
```

이 팩토리는 앱 초기화 중에 사용할 수 있어야 한다. 프레디케이트 컨텍스트는 앱 히스토리가 선택된 뒤에 평가되므로, 팩토리의 익스텐션이나 그 익스텐션으로 이어지는 연결 경로에 `if` 프레디케이트가 있으면 오류와 함께 거부된다. 프레디케이트를 없애고, 어떤 구현을 반환할지는 팩토리 안에서 정한다.

테스트에서는 루트 `MemoryRouter`를 `@backstage/frontend-test-utils`의 `renderInTestApp`이나 `renderTestApp`으로 바꾸고, 렌더링 결과의 `apis.get(coreApis.appHistory)`로 내비게이션한다.

### 페이지 라우터를 이용한 페이지 범위 라우팅

페이지는 암묵적인 호환성 계층 덕분에 기존 React Router v6 중첩 라우트, 상대 링크, `useParams`를 그대로 유지하며, 이 계층은 익스텐션마다 한 번씩 개발 경고를 로그에 남긴다. 이 폴백에서 벗어나려면 지연 로드되는 페이지 컴포넌트에서 페이지 라우터를 렌더링한다.

```tsx
import { ReactRouterV6PageRouter } from '@backstage/frontend-adapter-react-router-v6';

export function ToolsPage() {
  return (
    <ReactRouterV6PageRouter>
      {/* 기존 페이지 JSX와 로컬 라우트를 여기에 둔다. */}
    </ReactRouterV6PageRouter>
  );
}
```

어댑터는 `@backstage/frontend-adapter-react-router-v6`, `@backstage/frontend-adapter-react-router-v7`, `@backstage/frontend-adapter-tanstack-router`라는 독립 라이브러리로 배포된다. 어댑터는 페이지를 소유한 패키지에 설치하고, 피어 의존성인 라우팅 라이브러리도 함께 설치한다. 페이지 라우터를 선언하지 않은 페이지나 하위 페이지는 암묵적인 호환성을 유지한다.

페이지 라우터는 페이지 콘텐츠가 선언하므로 라우터를 중첩할 수 있다. 한 라이브러리로 작성한 페이지 안에 다른 라이브러리로 작성한 하위 페이지를 둘 수 있다. 라우트 참조는 앵커가 작성된 페이지를 기준으로 해석되고, 앱 기준 절대 목적지는 플러그인 간에도 동작한다. TanStack Router와 하위 페이지 라우팅을 포함한 전체 가이드는 [페이지에 맞는 라우터 고르기](../building-plugins/10-page-routers.md)를 참고한다.

### `useRouteRefParams`는 선언된 파라미터만 반환한다

이제 `useRouteRefParams`는 넘겨받은 라우트 참조에 선언된 파라미터 이름만 정확히 반환한다. 현재 location이 바인딩하지 않는 파라미터의 값은 `undefined`이고, 선언되지 않은 스플랫 `*`는 더 이상 포함되지 않는다. 이전에는 스플랫을 포함해 현재 location에서 매칭된 파라미터를 모두 반환했다.

```tsx
const detailsRouteRef = createRouteRef({
  params: ['kind', 'namespace', 'name'],
});

// /catalog/component/default/foo 에서:
const params = useRouteRefParams(detailsRouteRef);
// { kind: 'component', namespace: 'default', name: 'foo' }
// 이전에는 페이지에 스플랫 하위 라우트가 있으면 '*'도 포함했다.
```

콘텐츠에 매칭된 나머지 부분이 필요하면 페이지 라우터 자체의 파라미터 API에서 읽는다. 매칭된 익스텐션 파라미터는 하위 라우트 경로에서 추론한 파라미터보다 우선하므로, 하위 페이지 안에서 더 깊이 이동해도 바인딩된 값이 유지된다.

### Backstage UI 내비게이션

이제 Backstage UI(BUI) 컴포넌트는 React Aria의 네이티브 링크 동작에 기반한 명시적 라우팅 통합을 쓴다.

- Backstage 앱에서는 BUI 내비게이션이 자동으로 설정된다. BUI 컨트롤은
  앱 기준 절대 목적지, 쿼리 대상과 해시 대상, 외부 URL을 받는다.
  상대 대상은 페이지 라우터 안에서 동작하며, 컨트롤의 라우트 범위에서 해당
  라이브러리의 동작 방식을 따른다.
- 주변 React Router 통합에 의존하던 독립 실행형 앱은 `BUIProvider`에 `useNavigation` 훅을 제공해야 한다. React Router는 더 이상 `@backstage/ui`의 피어 의존성이 아니다.
- `routerOptions` 프롭은 남아 있지만, 이제 라우터 중립적인 `replace`와 `state` 필드만 지원하므로 라이브러리 전용 옵션은 없어졌다. 사용법은 같다.

```tsx
<Link
  href={entityHref({ kind, namespace, name })}
  routerOptions={{ replace: true, state: { from: 'search' } }}
>
  Entity name
</Link>
```

- `javascript:`, `data:`, `vbscript:` 스킴을 쓰는 href는 콘솔 경고와 함께 동작하지 않는 `about:blank` 링크가 된다. `data:` 링크는 blob URL로 바꾸거나 내용을 직접 표시하고, `javascript:` 링크는 `onClick` 핸들러로 바꾼다.
- 앱 크롬은 앱 히스토리를 따른다. 페이지 탭과 브레드크럼은 배포 접두사를 포함한 앱 기준 절대 경로를 쓰고, 헤더 탭 선택은 대소문자를 구분하지 않으며 가장 구체적으로 일치하는 경로를 고른다. 사이드바를 포함한 레거시 core-components는 앱의 암묵적인 호환성을 통해 계속 React Router를 쓴다.

통합 요구 사항은 [Backstage UI 라우팅 마이그레이션](../building-plugins/10-page-routers.md#migrate-backstage-ui-routing)을 참고한다.

### 페이지 오류와 없는 라우트

페이지 콘텐츠를 렌더링하는 중에 잡히지 않은 오류가 발생하면 이제 앱의 오류 화면이 쓰이며, 이 화면에는 플러그인 정보와 재시도 액션이 들어 있다. 일치하는 라우트가 없으면 계속 not-found 페이지가 표시된다. 앱이 페이지를 자체 오류 경계로 감싸고 있었다면, 이제 앱이 모든 페이지 주위에 이 화면을 렌더링하므로 페이지 콘텐츠에 대해서는 제거해도 된다.

### 내비게이션 테스트

`@backstage/frontend-test-utils`의 `renderInTestApp`은 프레임워크 라우팅으로 `mountPath`를 매칭한다. 요소에 라우팅 라이브러리 컨텍스트가 필요하면 페이지 라우터로 감싼다. `renderInTestApp`과 `renderTestApp`은 모두 API 홀더를 반환하며, 이를 통해 내비게이션과 location 검증에 쓸 `AppHistoryApi`에 접근할 수 있다.

```tsx
import { coreApis } from '@backstage/frontend-plugin-api';
import { renderTestApp } from '@backstage/frontend-test-utils';
import { screen } from '@testing-library/react';

it('renders the tools page and navigates', async () => {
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

테스트 앱 밖에서 메모리 히스토리나 고정된 라우트 참조 경로가 필요한 테스트에는 `mockApis.appHistory()`와 `mockApis.routeResolution()`을 쓴다. 목(mock)도 프로덕션 히스토리와 마찬가지로 경로 기준 상대 목적지를 거부하므로, 앱 기준 절대 경로나 라우트 참조 목적지를 쓴다. 더 많은 예제는 [내비게이션과 앱 히스토리](../building-plugins/02-testing.md#navigation-and-app-history)를 참고한다.

### React 17 지원 제거

이제 대부분의 Backstage 프론트엔드 패키지에 React 18이 필요하다. 해당 의존성을 선언한
패키지에서는 `react`, `react-dom`, `@types/react`의 피어 의존성 범위가
`^17.0.0 || ^18.0.0`에서 `^18.0.0`으로 바뀌었다.

기존 프론트엔드 시스템의 코어 패키지인 `@backstage/core-plugin-api`,
`@backstage/core-app-api`, `@backstage/core-compat-api`,
`@backstage/core-components`는 자체 피어 의존성 범위에 React 17을 유지한다.
하지만 이들의 의존성에 이제 React 18이 필요한 패키지가 포함되어 있으므로,
기존 프론트엔드 시스템을 쓰는 앱도 업그레이드를 계획해야 한다.

앱이나 플러그인의 `package.json` 의존성과 피어 의존성을 알맞게 갱신한다.
예를 들어 플러그인의 피어 의존성을 다음에서

```json title="package.json"
{
  "peerDependencies": {
    "react": "^17.0.0 || ^18.0.0",
    "react-dom": "^17.0.0 || ^18.0.0",
    "@types/react": "^17.0.0 || ^18.0.0"
  }
}
```

다음과 같이 바꿀 수 있다.

```json title="package.json"
{
  "peerDependencies": {
    "react": "^18.0.0",
    "react-dom": "^18.0.0",
    "@types/react": "^18.0.0"
  }
}
```

업그레이드 단계는 [React 18로 마이그레이션하기](../../tutorials/react18-migration.md)를 참고한다.

## 1.50

### 익스텐션 설정을 위한 새 `configSchema` 옵션

`createExtension`과 `createExtensionBlueprint`의 `config.schema` 옵션은 사용 중단되었고, 새로운 최상위 `configSchema` 옵션으로 대체되었다. 새 옵션은 팩토리 함수를 요구하지 않고, JSON Schema를 지원하는 [Standard Schema](https://github.com/standard-schema/standard-schema) 호환 라이브러리의 스키마 값을 직접 받는다. `createSchemaFromZod` 헬퍼도 제거되었다.

`configSchema` 옵션에는 JSON Schema를 지원하는 Standard Schema 인터페이스를 구현한 스키마가 필요하다. 즉 [zod v4](https://zod.dev/)(`zod@^4.0.0`)를 써야 한다. zod v3 패키지의 `zod/v4` 하위 경로 export는 동작하지 **않는다**는 점에 유의한다. 이 export는 Zod v4 API를 노출하지만, 결과로 나오는 스키마 객체가 `configSchema`에 필요한 JSON Schema 변환을 지원하지 않는다. zod v3 스키마를 직접 넘기는 방식도 새 `configSchema` 옵션에서는 지원하지 **않으며**, 사용 중단된 `config.schema` 콜백 형식에서만 지원한다.

예를 들어 이전에 다음과 같이 선언한 익스텐션은

```tsx
createExtension({
  // ...
  config: {
    schema: {
      title: z => z.string().default('Hello'),
      count: z => z.number().optional(),
    },
  },
  factory({ config }) {
    // ...
  },
});
```

이제 [zod v4](https://zod.dev/)(`zod@^4.0.0`)를 써서 다음과 같이 작성해야 한다.

```tsx
import { z } from 'zod';

createExtension({
  // ...
  configSchema: {
    title: z.string().default('Hello'),
    count: z.number().optional(),
  },
  factory({ config }) {
    // ...
  },
});
```

`createExtensionBlueprint`도 마찬가지다.

```tsx
import { z } from 'zod';

const MyBlueprint = createExtensionBlueprint({
  // ...
  configSchema: {
    title: z.string().default('Hello'),
  },
  factory(params, { config }) {
    // ...
  },
});
```

`makeWithOverrides`로 설정을 추가할 때도 같다.

```tsx
import { z } from 'zod';

MyBlueprint.makeWithOverrides({
  configSchema: {
    extra: z.string(),
  },
  factory(originalFactory, { config }) {
    return originalFactory({
      // ...
    });
  },
});
```

`configSchema` 레코드의 각 필드는 팩토리 함수가 아니라 독립된 스키마 값이다. 이렇게 하면 설정 스키마 선언이 특정 zod 버전에 묶이지 않고, JSON Schema를 지원하는 Standard Schema 인터페이스를 구현한 스키마 라이브러리라면 무엇이든 쓸 수 있다.

## 1.31

### `namespace` 파라미터 제거 권장

모든 `createExtension`, `createExtensionBlueprint`, `.make()`, `.makeWithOverrides()` 메서드의 `namespace` 파라미터는 제거해도 된다. 이제 기본값이 `plugin`의 `id`이며, 이미 그렇게 쓰고 있었을 것이다.

### `createExtensionOverrides` -> `createFrontendModule`

프론트엔드에 설치하려면 익스텐션을 모듈로 감싸야 한다. 즉 `createExtensionOverrides` 함수를 `createFrontendModule`로 바꾸고, `pluginId` 파라미터에는 오버라이드하려는 대상 `pluginId`를 설정해야 한다.

예를 들어 다음 코드는

```tsx
import {
  PageBlueprint,
  createExtensionOverrides,
} from '@backstage/frontend-plugin-api';

const customSearchPage = PageBlueprint.make({
  namespace: 'search',
  params: {
    path: '/search',
    loader: () =>
      import('./CustomSearchPage').then(m => <m.CustomSearchPage />),
  },
});

export default createExtensionOverrides({
  extensions: [customSearchPage],
});
```

이제 다음과 같이 작성해야 한다.

```tsx
import {
  PageBlueprint,
  createFrontendModule,
} from '@backstage/frontend-plugin-api';

const customSearchPage = PageBlueprint.make({
  params: {
    path: '/search',
    loader: () =>
      import('./CustomSearchPage').then(m => <m.CustomSearchPage />),
  },
});

export default createFrontendModule({
  pluginId: 'search',
  extensions: [customSearchPage],
});
```

### `createApp` 이동

`createApp` 함수가 새 `@backstage/frontend-defaults` 패키지로 옮겨졌다. `@backstage/frontend-app-api`의 기존 export는 사용 중단되었으므로 새 export로 바꿔야 한다.

### "v1" 익스텐션 지원 제거

1.30 릴리스 이전의 `@backstage/frontend-plugin-api`로 만든 익스텐션은 더 이상 `createApp`에서 지원하지 않는다. 새 앱에서 익스텐션을 쓰려면 `@backstage/frontend-plugin-api` 0.7.0 이상으로 만들어야 한다.

### `ExtensionDefinition`과 `ExtensionBlueprint`의 새 타입 파라미터

`ExtensionDefinition`과 `ExtensionBlueprint`의 타입 파라미터는 읽기 쉽고 발전시키기 쉽도록 객체 하나를 받는 단일 타입 파라미터로 바뀌었다.

기존 사용 코드는 대체로 다음과 같이 갱신하면 된다.

`ExtensionDefinition<any>` -> `ExtensionDefinition`
`ExtensionDefinition<any, any>` -> `ExtensionDefinition`
`ExtensionDefinition<TConfig>` -> `ExtensionDefinition<{ config: TConfig }>`
`ExtensionDefinition<TConfig, TConfigInput>` -> `ExtensionDefinition<{ config: TConfig, configInput: TConfigInput }>`

파라미터를 추론해야 한다면 `ExtensionDefinitionParameters`와 `ExtensionBlueprintParameters`를 쓸 수 있다. 예를 들면 다음과 같다.

```tsx
import {
  ExtensionDefinition,
  ExtensionDefinitionParameters,
} from '@backstage/frontend-plugin-api';

function myUtility<T extends ExtensionDefinitionParameters>(
  ext: ExtensionDefinition<T>,
): T['config'] {
  // ...
}
```

## 1.30

### 익스텐션 입력과 출력 재작업

이전 버전의 프론트엔드 시스템에서는 익스텐션 입력과 출력을 "데이터 맵"으로 정의했다. 맵의 각 이름 있는 속성은 익스텐션 팩토리에서 같은 이름으로 접근할 수 있는 데이터에 대응했다. 익스텐션 오버라이드와 블루프린트를 더 잘 지원하고 혼동 위험을 줄이기 위해, 이 데이터 맵은 데이터 참조 배열로 바뀌었다.

예를 들어 이전에 다음과 같이 선언한 익스텐션은

```tsx
createExtension({
  name: 'example',
  attachTo: { id: 'some-extension', input: 'content' },
  inputs: {
    header: createExtensionInput(
      { element: coreExtensionData.reactElement },
      {
        optional: true,
        singleton: true,
      },
    ),
  },
  output: { element: coreExtensionData.reactElement },
  factory({ inputs }) {
    return {
      element: <ExtensionPage header={inputs.header?.output.element} />,
    };
  },
});
```

이제 다음과 같이 작성한다.

```tsx
createExtension({
  name: 'example',
  attachTo: { id: 'some-extension', input: 'content' },
  inputs: {
    header: createExtensionInput([coreExtensionData.reactElement], {
      optional: true,
      singleton: true,
    }),
  },
  output: [coreExtensionData.reactElement],
  factory({ inputs }) {
    return [
      coreExtensionData.reactElement(
        <ExtensionPage
          header={inputs.header?.get(coreExtensionData.reactElement)}
        />,
      ),
    ];
  },
});
```

`inputs`와 `output` 선언이 바뀐 부분과, 팩토리에서 이를 쓰는 방식에 주목하자. 이제 `inputs`와 `output`은 모두 기대하는 데이터를 배열로 선언하며, 데이터마다 이름을 붙이지 않는다. 입력 데이터에는 입력 객체의 `get` 메서드로 접근하며, 이 메서드는 해당 입력에 선언한 데이터와 일치하는 데이터 참조를 받는다.

실제로 가장 크게 바뀐 부분은 익스텐션 팩토리가 데이터를 출력하는 방식이다. 데이터 값이 담긴 객체를 반환하는 대신, 각 익스텐션 데이터 참조로 값을 감싸고 이렇게 감싼 값의 컬렉션을 팩토리에서 반환한다.

### 익스텐션 생성자 대신 블루프린트

특정 종류의 익스텐션을 만들려고 `createExtension`을 함수로 감싸던 "익스텐션 생성자" 패턴은 [익스텐션 블루프린트](./23-extension-blueprints.md)로 대체되었다. 익스텐션 생성자는 구현하기도 유지하기도 어려웠지만, 블루프린트는 플러그인 개발자와 통합 담당자 모두에게 훨씬 일관되고 강력한 API를 제공한다. 예를 들어 `createPageExtension`은 `PageBlueprint`에 해당하는 익스텐션 생성자였다.

플러그인이나 앱에서 쓰던 익스텐션 생성자를 모두 해당 블루프린트로 바꾼다. 익스텐션 생성자 `create<Kind>Extension`에 해당하는 블루프린트는 `<Kind>Blueprint`다. 둘의 API가 조금 다를 수 있지만, 대부분은 익스텐션 생성자의 kind별 옵션을 블루프린트의 파라미터로 옮기기만 하면 된다. 익스텐션에서 추가 입력이나 설정을 선언했다면 블루프린트의 [`.makeWithOverrides`](./23-extension-blueprints.md#creating-an-extension-from-a-blueprint-with-overrides) 메서드를 써야 한다는 점에 유의한다.

플러그인이 익스텐션 생성자를 export한다면 이것도 블루프린트로 마이그레이션해야 한다.

### 익스텐션 테스터 재작업

`@backstage/frontend-test-utils` 패키지의 `createExtensionTester`는 익스텐션을 더 잘 테스트할 수 있도록 재작업되었다. 새 API에서는 새 `.get(ref)` 메서드로 익스텐션 출력에 직접 접근할 수 있고, 새 `.query(id/extension)` 메서드로 테스트한 모든 익스텐션에 접근할 수 있다.

테스트 대상을 테스트 앱에서 렌더링하던 `.render()` 메서드는 사용 중단되었다. 익스텐션 테스터는 더 이상 전체 앱 트리를 구성하지 않고, 테스트 대상 익스텐션의 트리만 인스턴스화한다. 앱에 출력하는 익스텐션의 렌더링을 테스트하려면 `renderInTestApp` 유틸리티와 익스텐션 테스터의 새 `.reactElement()` 메서드를 함께 쓰면 된다. `renderInTestApp(tester.reactElement())`처럼 쓴다.

### 익스텐션 데이터 참조 갱신

ID의 타입을 추론할 수 있도록 익스텐션 데이터 참조를 선언하는 방식이 바뀌었다. 이제 선언을 함수 호출 두 번으로 나눠야 한다. 하나는 타입을 지정하고, 다른 하나는 옵션을 추론한다. 예를 들어 이전에 다음과 같이 선언한 참조는

```ts
export const myExtension = createExtensionDataRef<MyType>('my-plugin.my-data');
```

다음과 같이 갱신해야 한다.

```ts
export const myExtension = createExtensionDataRef<MyType>().with({
  id: 'my-plugin.my-data',
});
```
