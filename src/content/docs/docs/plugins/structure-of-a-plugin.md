---
title: 플러그인의 구조
description: 플러그인의 구조 상세 설명
---

:::caution[레거시 문서]

이 페이지는 **기존 프론트엔드 시스템** 플러그인의 구조를 설명한다. 새 프론트엔드 시스템은 [프론트엔드 플러그인 만들기](../frontend-system/building-plugins/01-index.md)를 참고한다. 폴더 구조는 대체로 비슷하지만 `plugin.ts`의 플러그인 연결 방식은 크게 다르다.

:::

새 플러그인이 생겼다. 이 플러그인을 어떻게 키워 훌륭한 일을 하게 할지는 곧 살펴본다. 먼저 기본으로 무엇이 만들어지는지 보자.

## 폴더 구조

새 플러그인은 대략 다음과 같다.

```text
new-plugin/
    dev/
        index.ts
    node_modules/
    src/
        components/
            ExampleComponent/
                ExampleComponent.test.tsx
                ExampleComponent.tsx
                index.ts
            ExampleFetchComponent/
                ExampleFetchComponent.test.tsx
                ExampleFetchComponent.tsx
                index.ts
        index.ts
        plugin.test.ts
        plugin.ts
        routes.ts
        setupTests.ts
    .eslintrc.js
    package.json
    README.md
```

눈에 띄는 점이 몇 가지 있다. 플러그인은 `package.json`과 `src` 폴더를 갖춘 작은 프로젝트처럼 보인다. 플러그인을 별도 패키지로 두려는 의도 때문이다. 덕분에 플러그인을 npm으로 배포할 수 있고, 규모가 큰 Backstage 앱의 다른 플러그인을 모두 로드하지 않고도 플러그인 하나만 따로 작업할 수 있다.

`index.ts` 파일은 특정 파일이 아닌 폴더 경로에서 가져오게 해 준다. 폴더마다 파일 하나로 내보내기를 관리하는 방법이다.

## 기본 파일

플러그인 정보를 채울 readme와, 플러그인의 의존성·메타데이터·스크립트를 선언하는 package.json이 생성된다.

## 플러그인 파일

`src` 폴더부터 흥미로운 부분이 시작된다. `plugin.ts`를 보자.

```jsx
import {
  createPlugin,
  createRoutableExtension,
} from '@backstage/core-plugin-api';

import { rootRouteRef } from './routes';

export const examplePlugin = createPlugin({
  id: 'example',
  routes: {
    root: rootRouteRef,
  },
});

export const ExamplePage = examplePlugin.provide(
  createRoutableExtension({
    name: 'ExamplePage',
    component: () =>
      import('./components/ExampleComponent').then(m => m.ExampleComponent),
    mountPoint: rootRouteRef,
  }),
);
```

여기서 플러그인을 만들고, 앱에서 가져다 쓸 익스텐션을 만들어 내보낸다. [`createPlugin`](https://backstage.io/api/stable/functions/_backstage_core-plugin-api.index.createPlugin.html) 참조 문서나 새로운 [컴포저빌리티 시스템](./composability.md) 소개를 참고한다.

## 컴포넌트

생성된 플러그인에는 플러그인 구조 방식을 보여 주는 예제 컴포넌트가 두 개 들어 있다. 보통 페이지 컴포넌트가 하나 이상 있고, 그 옆에 UI를 원하는 만큼 여러 컴포넌트로 나눌 수 있다.

`ExampleComponent`는 Backstage 페이지 컴포넌트의 예제다. `ExampleFetchComponent`는 공개 API에 비동기 요청을 보내고 응답 데이터를 Material UI 컴포넌트로 표에 그리는 흔한 작업을 보여 준다.

이 컴포넌트들은 수정하거나 이름을 바꾸거나 완전히 교체해도 된다.

## 플러그인을 Backstage 앱에 연결하기

Backstage 앱이 플러그인을 쓰려면 두 가지가 필요하다.

1. `app/package.json`에 플러그인을 의존성으로 추가한다.
2. 플러그인 익스텐션을 하나 이상 가져와 사용한다. 예를 들어 `app/src/App.tsx`에서 쓴다.

Backstage CLI로 플러그인을 만들면 이 두 단계는 자동으로 처리된다.

## 외부와 통신하기

플러그인이 Backstage 환경 밖의 서비스와 통신해야 하면 CORS 정책이나 백엔드 쪽 인가 같은 문제를 만날 가능성이 크다. 이 과정을 수월하게 하려면 프록시를 쓸 수 있다. 이미 쓰고 있는 프록시(Nginx, HAProxy 등)나 Backstage 백엔드용으로 제공하는 proxy-backend 플러그인을 쓰면 된다. [자세히 보기](https://github.com/backstage/backstage/blob/master/plugins/proxy-backend/README.md)
