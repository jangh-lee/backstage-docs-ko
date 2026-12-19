---
title: 프론트엔드 플러그인 만들기
slug: docs/frontend-system/building-plugins
description: 새 프론트엔드 시스템으로 프론트엔드 플러그인 만들기
sidebar:
  label: 개요
---

이 섹션은 프론트엔드 [플러그인](../architecture/15-plugins.md)과
[오버라이드](../architecture/25-extension-overrides.md)를 직접 만드는 방법을 다룬다. 이 둘을 묶어 프론트엔드 *기능*이라고 부르기도 하며,
Backstage 프론트엔드 [앱](../architecture/10-app.md)을 구성하기 위해 설치하는 대상이다.

## 새 플러그인 만들기

이 가이드는 Backstage 프로젝트가 이미 준비되어 있다고 가정한다. 배포용 플러그인 하나만 개발하려는 경우라도 표준 Backstage 모노레포 프로젝트에서 개발하기를 권장한다. 결국 여러 패키지가 필요해지는 경우가 많기 때문이다. 새 프로젝트를 준비하는 방법은 [시작하기](../../getting-started/index.md) 문서를 참고한다.

프론트엔드 플러그인을 만들려면 `yarn new`를 실행하고 `plugin`을 고른 다음 나머지 질문에 답한다. 그러면 `plugins/<pluginId>`에 새 패키지가 생기며, 이 패키지가 플러그인의 주 진입점이 된다.

:::note
지금은 생성된 플러그인이 레거시 프론트엔드 시스템용 템플릿으로 만들어지므로, 기존 플러그인 연결 코드를 바꿔야 한다.
:::

## 플러그인 인스턴스

프론트엔드 플러그인의 출발점은 `createFrontendPlugin` 함수다. 이 함수는 옵션 객체 하나만 파라미터로 받는다. `@backstage/frontend-plugin-api`에서 가져오며, 플러그인을 만드는 데 쓰는 공통 API도 대부분 이 패키지에 있다.

최소한의 플러그인은 다음과 같이 만든다.

```tsx title="in src/plugin.ts"
import { createFrontendPlugin } from '@backstage/frontend-plugin-api';

export const examplePlugin = createFrontendPlugin({
  pluginId: 'example',
  extensions: [],
});
```

```tsx title="in src/index.ts"
export { examplePlugin as default } from './plugin';
```

`src/index.ts`에서 플러그인을 패키지의 기본 내보내기(default export)로 내보낸다는 점에 주의한다. 이 부분이 중요하다. 이렇게 해야 플러그인 사용자가 코드에서 플러그인 인스턴스를 참조하지 않고도 Backstage 앱에 플러그인 패키지를 매끄럽게 설치할 수 있다.

플러그인 ID는 소문자를 대시로 구분한 문자열이어야 하고, 플러그인 인스턴스 변수는 ID를 카멜 표기법으로 바꾸고 `Plugin` 접미사를 붙인 이름이어야 한다. 프론트엔드 시스템의 이름 짓기 패턴은 [이름 짓기 패턴 문서](../architecture/50-naming-patterns.md)를 참고한다. 이 패턴을 지키면 플러그인 사용자가 플러그인이 내보내는 항목과 기능을 더 쉽게 알아볼 수 있다.

## 익스텐션 추가

위에서 만든 플러그인은 비어 있어서 실제 기능이 없다. 플러그인에 기능을 더하려면 [익스텐션](../architecture/20-extensions.md)을 하나 이상 만들어 플러그인에 제공해야 한다. 이어서 앱 사이드바에 제목과 아이콘이 나타나는 독립 페이지를 플러그인에 추가해 보자.

새 익스텐션을 만들 때는 보통 프레임워크 자체나 다른 플러그인이 제공하는 미리 정의된 [익스텐션 블루프린트](../architecture/23-extension-blueprints.md)를 쓴다. 여기서는 `@backstage/frontend-plugin-api`의 `PageBlueprint`를 쓴다. 페이지를 가리키는 참조로 쓸 [라우트 참조도 만들어야](../architecture/36-routes.md#creating-a-route-reference) 한다. 라우트 참조가 있으면 페이지로 연결되는 URL을 동적으로 만들 수 있다.

```tsx title="in src/routes.ts"
import { createRouteRef } from '@backstage/frontend-plugin-api';

// 순환 import를 피하기 위해 보통 모든 라우트를 src/routes.ts에 정의한다.

// 예시 페이지의 라우트 참조다. 다른 곳에서 이 페이지로 링크하려면
// 이 참조로 대상 경로를 만들 수 있다.
export const rootRouteRef = createRouteRef();
```

```tsx title="in src/plugin.ts"
import {
  createFrontendPlugin,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import { RiPuzzleLine } from '@remixicon/react';
import { rootRouteRef } from './routes';

// 이 익스텐션은 내보내지 않고 플러그인만 내보낸다는 점에 주의한다.
// 테스트를 위해 로컬에서 내보낼 수는 있지만 플러그인 패키지에서는 내보내지 않는다.
const examplePage = PageBlueprint.make({
  params: {
    routeRef: rootRouteRef,

    // 이 페이지의 기본 경로다. 통합하는 쪽에서 자유롭게 재정의할 수 있다
    path: '/example',

    // 제목과 아이콘은 앱 사이드바를 자동으로 채우는 데 쓰인다
    title: 'Example',
    icon: <RiPuzzleLine />,

    // 페이지 익스텐션은 항상 React.lazy()로 동적으로 불러온다.
    // 이 페이지의 기능은 모두 일반 React 컴포넌트인
    // ExamplePage 컴포넌트에 구현되어 있다.
    // highlight-next-line
    loader: () =>
      import('./components/ExamplePage').then(m => <m.ExamplePage />),
  },
});

// 위와 같은 플러그인에 익스텐션을 추가했다
export const examplePlugin = createFrontendPlugin({
  pluginId: 'example',
  extensions: [examplePage],
  // 다른 플러그인이 라우트를 쓸 수 있게 공개할 수도 있다.
  // highlight-start
  routes: {
    root: rootRouteRef,
  },
  // highlight-end
});
```

여기서 만든 것은 아주 흔한 유형의 플러그인이다. 페이지 하나를 제공하는 최상위 도구로, 앱이 이 페이지를 찾아 사이드바에 자동으로 링크한다. 페이지 컴포넌트(여기서는 강조 표시한 `ExamplePage`)의 구현은 얼마든지 복잡해도 된다. 간단한 정보 페이지 하나일 수도 있고, 하위 페이지가 여럿인 완전한 애플리케이션일 수도 있다.

라우트 참조를 플러그인의 `routes` 옵션에 넘겨 외부에서도 접근할 수 있게 했다. 이렇게 하면 앱을 통합하는 쪽에서 다른 플러그인의 외부 링크를 이 플러그인 페이지에 바인딩할 수 있다. 동작 방식은 [외부 라우트 참조](../architecture/36-routes.md#external-route-references) 섹션에서 자세히 볼 수 있다.

## 개발 서버 실행

프론트엔드 플러그인 패키지마다 `dev/` 폴더가 있으며, `yarn start`를 실행할 때 진입점으로 쓰인다. 개발 중에 플러그인을 따로 떼어 실행하기 편한 방법이다. `@backstage/frontend-dev-utils` 패키지는 이를 위한 최소한의 앱을 준비해 주는 `createDevApp` 헬퍼를 제공한다.

```tsx title="in dev/index.ts"
import { createDevApp } from '@backstage/frontend-dev-utils';
import myPlugin from '../src';

createDevApp({ features: [myPlugin] });
```

그러면 플러그인 하나만 설치된 Backstage 앱이 만들어져 렌더링된다. 플러그인이 의존하는 기능을 더 넣어야 하면 `features` 배열에 함께 넘긴다. 플러그인이 의존하는 외부 라우트는 `bindRoutes`로 연결할 수 있다.

개발 환경은 플러그인 디렉터리에서 `yarn start`를 실행해 시작한다. 이 명령은 `backstage-cli package start` 명령을 쓴다. 전체 앱과 마찬가지로 핫 리로딩을 지원하는 로컬 개발 서버를 띄운다.

## 유틸리티 API

자주 쓰는 또 다른 익스텐션 유형은 [유틸리티 API](../utility-apis/01-index.md)다. 유틸리티 API는 백엔드 서비스용 API 클라이언트처럼 플러그인에서 공유하는 기능을 캡슐화할 수 있다. 필요하면 유틸리티 API를 내보내 다른 플러그인이 쓰게 하거나, 통합하는 쪽에서 유틸리티 API 구현을 자체 구현으로 바꾸게 할 수 있다. 플러그인에서 유틸리티 API를 직접 정의하고 제공하는 방법은 [유틸리티 API 만들기](../utility-apis/02-creating.md) 섹션을 참고한다.

여기서는 플러그인 안에서만 쓰는 간단한 유틸리티 API의 전체 예시를 보여 준다.

```tsx title="src/api.ts - Defining an interface, API reference, and default implementation"
import { createApiRef } from '@backstage/frontend-plugin-api';

export interface ExampleApi {
  getExample(): { example: string };
}

export const exampleApiRef = createApiRef<ExampleApi>({
  id: 'plugin.example.api',
});

export class DefaultExampleApi implements ExampleApi {
  getExample(): { example: string } {
    return { example: 'Hello World!' };
  }
}
```

```tsx title="src/components/ExamplePage.tsx - Using the API in our page component"
import { useApi } from '@backstage/frontend-plugin-api';
import { exampleApiRef } from '../api';

export function ExamplePage() {
  // highlight-next-line
  const exampleApi = useApi(exampleApiRef);

  return (
    <div>
      <h1>Example Page</h1>
      <p>Example: {exampleApi.getExample().example}</p>
    </div>
  );
}
```

```tsx title="in src/plugin.ts - Registering a factory for our API"
import { ApiBlueprint } from '@backstage/frontend-plugin-api';
import { exampleApiRef, DefaultExampleApi } from './api';

// highlight-add-start
const exampleApi = ApiBlueprint.make({
  name: 'example',
  params: defineParams =>
    defineParams({
      api: exampleApiRef,
      deps: {},
      factory: () => new DefaultExampleApi(),
    }),
});
// highlight-add-end

/* examplePage와 rootRouteRef 정의는 생략했다. */

export const examplePlugin = createFrontendPlugin({
  pluginId: 'example',
  extensions: [
    // highlight-add-next-line
    exampleApi,
    examplePage,
  ],
  routes: {
    root: rootRouteRef,
  },
});
```

<a id="plugin-specific-extensions"></a>

## 플러그인별 익스텐션

익스텐션으로 기능을 확장할 수 있는 플러그인은 많다. 그중 하나가 Backstage의 핵심 기능인 [카탈로그 플러그인](../../features/software-catalog/index.md)이다. 카탈로그 플러그인으로 조직의 소프트웨어를 카탈로그에 등록할 수 있으며, 카탈로그의 항목마다 해당 카탈로그 엔티티와 관련된 도구와 정보로 채울 수 있는 페이지가 있다. 이 예시에서는 플러그인이 엔티티 페이지에 표시할 도구를 어떻게 제공하는지 살펴본다.

```tsx title="in src/plugin.ts - An example entity content extension"
import { EntityContentBlueprint } from '@backstage/plugin-catalog-react/alpha';

// 엔티티 콘텐츠 익스텐션은 라우트에서 렌더링된다는 점에서 페이지 익스텐션과 비슷하다.
// 다만 여러 콘텐츠 사이를 페이지 안에서 오갈 수 있도록 제목도 갖는다.
// 페이지 익스텐션처럼 콘텐츠는 지연 로딩되며, 콘텐츠로 링크하는 URL을
// 만들려면 라우트 참조를 제공할 수도 있다.
const exampleEntityContent = EntityContentBlueprint.make({
  params: {
    path: 'example',
    title: 'Example',
    loader: () =>
      import('./components/ExampleEntityContent').then(m => (
        <m.ExampleEntityContent />
      )),
  },
});

export const examplePlugin = createFrontendPlugin({
  pluginId: 'example',
  extensions: [
    // highlight-add-next-line
    exampleEntityContent,
    exampleApi,
    examplePage,
  ],
  routes: {
    root: rootRouteRef,
  },
});
```

`ExampleEntityContent` 자체도 원하는 기능을 무엇이든 구현할 수 있는 일반 React 컴포넌트다. 콘텐츠를 렌더링하는 대상 엔티티에 접근하려면 `@backstage/plugin-catalog-react`의 `useEntity` 훅을 쓴다. 카탈로그 React 라이브러리가 제공하는 API 전체 목록은 [API 참조](https://backstage.io/api/stable/modules/_backstage_plugin-catalog-react.index.html)에서 볼 수 있다.

플러그인용으로 만들 수 있는 여러 익스텐션 종류의 더 자세한 목록은 [익스텐션 블루프린트](./03-common-extension-blueprints.md) 섹션을 참고한다.

## 관련 주제

다음 가이드는 프론트엔드 플러그인을 만들 때 공통으로 고려할 사항을 다룬다.

- [국제화(i18n)](./07-internationalization.md) — `createTranslationRef`와 `useTranslationRef`로 플러그인에 번역 추가하기.
- [플러그인 분석](./08-analytics.md) — `AnalyticsImplementationBlueprint`를 사용해 Analytics API로 사용자 상호작용 계측하기.
- [기능 플래그](./09-feature-flags.md) — `createFrontendPlugin`의 `featureFlags` 옵션으로 기능 플래그 정의하고 사용하기.
