---
title: 교체 가능 컴포넌트
slug: docs/frontend-system/building-plugins/swappable-components
description: 교체 가능 컴포넌트를 설정하거나 오버라이드하는 방법
---

교체 가능 컴포넌트(swappable component)는 Backstage 앱에서 쓰는 컴포넌트의 구현을 대체할 수 있게 해 주는 프론트엔드 시스템 기능이다.
교체 가능 컴포넌트는 `createSwappableComponent`로 정의하며, 플러그인의 `-react` 패키지에서 익스포트할 수 있다. 이렇게 하면 다른 플러그인에서 사용할 수 있고, Backstage 통합 담당자가 새 구현으로 다시 바인딩할 수도 있다.

## 교체 가능 컴포넌트 만들기

교체 가능 컴포넌트를 만들려면 `@backstage/frontend-plugin-api` 패키지의 `createSwappableComponent` 함수를 사용해야 한다. 컴포넌트의 기본 구현을 제공할 수 있고, 외부 컴포넌트의 props와 컴포넌트 구현이 사용하는 props를 분리하는 방법도 제공할 수 있다.

```tsx title="in @internal/plugin-example-react"
import { createSwappableComponent } from '@backstage/frontend-plugin-api';

export const ExampleSwappableComponent = createSwappableComponent({
  name: 'example',

  // `SwappableComponentBlueprint`로 만든 오버라이드 구현이 없을 때
  // 컴포넌트의 기본 구현을 로드하는 로더다.
  // 아래처럼 동기여도 되고, `loader: () => import('./DefaultImplementation').then(m => m.DefaultImplementation)`처럼 비동기여도 된다.
  loader: () => (props: { name: string }) =>
    <div>Your name is {props.name}</div>,

  // 외부 컴포넌트의 props를 변환하는 데 쓸 수 있는 선택적 함수다.
  // 제공하지 않으면 외부 컴포넌트의 props가 바뀌지 않고 그대로 전달된다.
  // 보통은 쓰지 않으며 처음부터 정의할 필요도 없다.
  // 기존 플러그인의 사용처를 깨뜨리지 않고 교체 가능 컴포넌트의 내부 API를 발전시킬 수 있는 유용한 API다.
  transformProps: (props: { lastName: string; firstName: string }) => ({
    name: `${props.firstName} ${props.lastName}`,
  }),
});
```

## 교체 가능 컴포넌트 사용하기

교체 가능 컴포넌트는 다른 React 컴포넌트와 똑같이 사용한다. `createSwappableComponent`의 반환값은 자신의 플러그인에서, 또는 `-react` 패키지를 사용하는 어느 플러그인에서든 바로 렌더링할 수 있다.

```tsx title="in @internal/plugin-example"
import { ExampleSwappableComponent } from '@internal/plugin-example-react';

<ExampleSwappableComponent firstName="John" lastName="Doe" />;
```

## 교체 가능 컴포넌트 오버라이드

교체 가능 컴포넌트를 오버라이드하려면 `SwappableComponentBlueprint`를 만들어 `app` 플러그인과 함께 설치해야 한다.
`app` 플러그인에 익스텐션을 추가하는 방법은 두 가지이며, 아래에서 `Progress` 교체 가능 컴포넌트를 오버라이드하는 예로 둘 다 보여 준다.

```tsx title="in packages/app/src/App.tsx"
import { Progress, createFrontendModule } from '@backstage/frontend-plugin-api';
import { SwappableComponentBlueprint } from '@backstage/plugin-app-react';
import { MyCustomProgress } from './CustomProgress';
import { createApp } from '@backstage/frontend-defaults';
import appPlugin from '@backstage/plugin-app';

const app = createApp({
  features: [
    // 모듈을 사용해 앱에 익스텐션 제공
    createFrontendModule({
      pluginId: 'app',
      extensions: [
        SwappableComponentBlueprint.make({
          name: 'core-progress',
          params: defineParams =>
            defineParams({
              component: Progress,
              loader: () => MyCustomProgress,
            }),
        }),
      ],
    }),
    // app 플러그인에 이미 포함된 코어 컴포넌트는 getExtension()으로 오버라이드할 수 있다
    appPlugin.withOverrides({
      extensions: [
        appPlugin.getExtension('component:app/core-progress').override({
          params: defineParams =>
            defineParams({
              component: Progress,
              loader: () => MyCustomProgress,
            }),
        }),
      ],
    }),
  ],
});
```

## 기본 교체 가능 컴포넌트

현재 구현을 교체할 수 있는 내장 교체 가능 컴포넌트는 세 가지뿐이며, 모두 `@backstage/frontend-plugin-api`에 있다. 목록은 다음과 같다.

- `<Progress />`: 컴포넌트 고유 props를 받지 않는다. 사용자 정의 구현은 props 타입으로 `{}`를 쓸 수 있다.
- `<ErrorDisplay />`
- `<NotFoundErrorPage />`

이 컴포넌트는 [정의](https://github.com/backstage/backstage/blob/master/packages/frontend-plugin-api/src/components/DefaultSwappableComponents.tsx)에서 자세히 볼 수 있으며, 기본 구현은 [`app-plugin`](https://github.com/backstage/backstage/blob/master/plugins/app/src/extensions/components.tsx) 안에 포함되어 있다.

## 테스트에서의 구현

기본적으로 `createSwappableComponent`에 `loader`를 넘기지 않으면 기본 폴백 컴포넌트가 렌더링된다. 이는 주로 테스트에서 유용하다. `loader`가 없는 교체 가능 컴포넌트의 기본 구현은 다음과 같다.

```tsx
props => <div data-testid={swappableComponentRef.id} {...props} />;
```

따라서 테스트에서 `getByTestId`를 사용해 이 컴포넌트가 페이지에 렌더링되었는지 검증할 수 있다.
