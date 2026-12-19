---
title: 앱 인스턴스
slug: docs/frontend-system/architecture/app
description: 앱 인스턴스
sidebar:
  label: 앱
---

## 앱 인스턴스

앱 인스턴스는 프론트엔드 앱을 만드는 주 진입점이다. 앱 인스턴스 자체가 하는 일은 많지 않으며, 대신 시스템의 다른 부분에서 기능으로 제공된 것들을 서로 연결하는 역할을 한다.

다음은 앱 인스턴스를 만들고 렌더링하는 간단한 예다.

```ts
import ReactDOM from 'react-dom/client';
import { createApp } from '@backstage/frontend-defaults';

// 앱 인스턴스를 만든다
const app = createApp({
  // 플러그인 같은 기능은 명시적으로 설치할 수 있지만, 다른 방법은 뒤에서 살펴본다
  features: [catalogPlugin],
});

// 앱 전체를 렌더링하는 React 엘리먼트를 만든다
const root = app.createRoot();

// 다른 React 앱과 마찬가지로 루트 엘리먼트가 필요하다. 서버 사이드 렌더링은 쓰지 않는다.
const rootEl = document.getElementById('root')!;

ReactDOM.createRoot(rootEl).render(root);
```

`createApp`을 호출해 새 앱 인스턴스를 만든다. 이 인스턴스는 앱에 제공하는 모든 기능을 서로 연결하는 역할을 한다. 또한 앱의 기반을 만드는 데 도움이 되는 내장 [익스텐션](./20-extensions.md) 묶음과 함께, [유틸리티 API](./33-utility-apis.md) 구현, 컴포넌트, 아이콘, 테마, 설정을 불러오는 방식 등 여러 시스템의 기본값도 제공한다. 다만 앱을 만드는 시점에는 실제 작업이 이루어지지 않으며, 모든 작업은 `app.createRoot()`가 반환한 엘리먼트를 렌더링할 때까지 미뤄진다.

앱을 만들 때 기능을 명시적으로 설치할 수도 있지만, 보통은 뒤에서 살펴볼 자동 디스커버리로 찾는다. 어느 쪽이든 이 기능들이 [익스텐션](./20-extensions.md)을 제공해 앱의 실제 기능을 만들어 간다. 앱은 이 익스텐션들을 앱 익스텐션 트리라는 트리 구조로 연결한다. 트리의 각 노드는 자식 노드에게서 데이터를 받고 부모에게 데이터를 전달한다. 다음 다이어그램은 작은 앱 익스텐션 트리의 형태를 보여 준다.

![프론트엔드 시스템 앱 구조 다이어그램](../../assets/frontend-system/architecture-app.drawio.svg)

이 트리의 각 노드는 부모 노드와 자식이 있는 익스텐션이다. 색칠된 도형은 익스텐션 데이터 입력과 출력을 나타내며, 색마다 고유한 데이터 유형 하나를 뜻한다. 부모가 무시하는 데이터를 출력하는 익스텐션도 있고, 입력은 받지만 자식이 없는 익스텐션도 있다는 것을 볼 수 있다. 익스텐션을 만들 때 입력과 출력의 요구 사항을 정의하는 몇 가지 도구를 쓸 수 있으며, 이는 [익스텐션](./20-extensions.md) 절에서 더 자세히 다룬다.

익스텐션 사이에서 흔히 공유하는 데이터 유형은 React 엘리먼트와 컴포넌트다. 이들은 각자의 React 컴포넌트 안에서 서로를 렌더링할 수 있으며, 그 결과 앱 익스텐션 트리와 비슷한 형태의 React 컴포넌트 트리가 나란히 만들어진다. 앱 익스텐션 트리의 맨 위에는 내장 루트 익스텐션이 있으며, 이 익스텐션은 무엇보다 React 엘리먼트를 출력한다. 이 엘리먼트가 나란히 만들어지는 React 트리의 루트가 되며, `app.createRoot()`가 반환한 React 엘리먼트가 이를 렌더링한다.

<a id="feature-discovery"></a>

## 기능 디스커버리

앱 기능 디스커버리(discovery)를 쓰면 앱의 의존성이 제공하는 기능을 자동으로 찾아 설치할 수 있다. 실제로는 코드에서 기능을 직접 `import`할 필요 없이, `package.json`에 의존성으로 추가하기만 하면 바로 설치된다는 뜻이다.

기능 디스커버리는 컴파일 과정과 상호 작용해야 하므로 `@backstage/cli`로 앱을 빌드할 때만 쓸 수 있다. 기능 디스커버리는 WebPack 컴파일 과정에 연결되어 앱 패키지에서 호환되는 의존성을 찾아내고, 이를 앱 컴파일 번들에 포함한다.

기능 디스커버리 설정 방법과 다른 설치 옵션은 [플러그인 설치](../building-apps/05-installing-plugins.md)를 참고한다.

<a id="preparing-an-app-in-phases"></a>

## 단계별로 앱 준비하기

대부분의 앱은 `@backstage/frontend-defaults`의 `createApp`을 써야 하며, 이 함수가 앱 준비를 내부에서 모두 처리한다. 더 고급 유스케이스를 위해 `@backstage/frontend-app-api`에는 저수준 API인 `prepareSpecializedApp`도 있다.

이 API는 로그인이나 기타 세션에 의존하는 상태를 기다리는 동안처럼, 전체 앱을 확정(finalize)하기 전에 부트스트랩 트리를 렌더링해야 할 때 유용하다. 이 API를 쓰면 부트스트랩 앱 트리에 바로 접근할 수 있고, `onFinalized()`로 확정을 구독하거나 `finalize()`로 동기적으로 확정할 수 있으며, 준비된 세션을 나중의 앱 인스턴스에서 재사용할 수 있다.

```tsx
import {
  FinalizedSpecializedApp,
  prepareSpecializedApp,
} from '@backstage/frontend-app-api';

const preparedApp = prepareSpecializedApp({
  config,
  features: [appPlugin, ...features],
});

const bootstrapApp = preparedApp.getBootstrapApp();

const unsubscribe = preparedApp.onFinalized(
  (finalizedApp: FinalizedSpecializedApp) => {
    console.log(finalizedApp.sessionState);
  },
);
```

`getBootstrapApp()` 메서드는 부트스트랩 중에 쓸 수 있는 부분 앱 트리를 노출한다. `onFinalized()`를 호출하면 부트스트랩이 주도하는 확정 흐름을 구독하게 된다. 로그인의 경우 로그인 페이지는 `onSignInSuccess` 콜백을 받으며, 이 콜백으로 아이덴티티를 제공하면 전체 앱이 확정되고 `onFinalized()` 구독자에게 알림이 간다.

대신 `finalize()`를 호출하면 확정을 직접 책임지게 된다. 이 방법은 앱을 동기적으로 확정할 수 있을 때만 동작한다. 예를 들어 조건식 컨텍스트를 이미 모두 쓸 수 있거나, 재사용 가능한 세션 상태를 미리 `prepareSpecializedApp()`에 넘긴 경우다.

```tsx
const preparedApp = prepareSpecializedApp({
  config,
  features: [appPlugin, ...features],
  advanced: {
    sessionState,
  },
});

const app = preparedApp.finalize();
```

단계별 앱 준비를 쓰면 `app/root.children`이 주 세션 경계 역할을 한다. 이 경계 뒤에 있는 조건부 익스텐션은 확정 중에 평가된다. 조건부 `app/root.elements`와 API 분기도 확정 때까지 미뤄지며, 부트스트랩에서 보이는 그 밖의 조건식은 무시되고 경고로 보고된다.

`app/root.elements`의 엘리먼트는 부트스트랩 중에, 즉 `app/root.children` 뒤에 있는 페이지의 라우트가 알려지기 전에 렌더링된다. 이 동안 `@backstage/frontend-plugin-api`의 `useRouteRef`는 그 라우트에 대해 `undefined`를 반환하며, 앱이 확정되면 엘리먼트가 해석된 라우트로 다시 렌더링된다. 직접 작성한 코드에서 앱이 확정되는 시점을 알려면 `AppLifecycleApi`를 쓴다.

부트스트랩 중에 처음 구체화된 유틸리티 API는 그 앱 인스턴스가 살아 있는 동안 고정된다. 확정 단계에서도 새 API를 추가할 수 있고 부트스트랩 중에 구체화되지 않은 기존 API 참조를 오버라이드할 수 있다. 하지만 이미 구체화된 부트스트랩 API를 나중에 오버라이드하려는 시도는 무시되고 앱 오류로 보고된다.

## 플러그인 정보 해석

플러그인은 앱에 설치될 때 최종 사용자와 관리자에게 유용한 플러그인 정보의 출처를 제공할 수 있다. 실행 중인 플러그인 버전, 플러그인을 소유한 팀, 지원 문의처 같은 정보가 여기에 속한다. 플러그인이 이 정보를 제공하는 방법은 [플러그인 `info` 옵션 절](./15-plugins.md#info-option)에서 자세히 볼 수 있다.

기본적으로 앱은 `package.json` 파일에서 흔히 쓰는 필드 몇 개를 가져오고, 불투명(opaque) 매니페스트는 정보를 더 얻을 수 있는 `catalog-info.yaml` 파일이라고 가정한다. 이렇게 얻은 정보는 플러그인 인스턴스의 `info()` 메서드로 얻을 수 있으며, `FrontendPluginInfo` 타입의 구조를 반환한다.

### 플러그인 정보 확장하기

기본 플러그인 정보는 그 위에 더 쌓아 가는 기반으로 쓰도록 만들어졌다. 앱을 설정하면서 플러그인 정보를 해석하는 방식을 사용자 정의할 수도 있고, `FrontendPluginInfo` 타입을 확장해 정보를 더 넣을 수도 있다.

`FrontendPluginInfo` 타입을 확장하려면 [TypeScript 모듈 보강(module augmentation)](https://www.typescriptlang.org/docs/handbook/declaration-merging.html#module-augmentation)을 쓴다. 이렇게 하면 `FrontendPluginInfo` 인터페이스에 필드를 추가할 수 있고, 추가한 필드에 대한 사용자 정의 해석 로직을 넣고 앱 안에서 그 필드에 접근할 수 있다. 예를 들어 다음과 같이 `slackChannel` 필드를 추가할 수 있다.

```ts
declare module '@backstage/frontend-plugin-api' {
  interface FrontendPluginInfo {
    /**
     * 이 플러그인의 지원 요청에 쓸 Slack 채널.
     */
    slackChannel?: string;
  }
}
```

### 플러그인 정보 해석 사용자 정의하기

새 `slackChannel` 필드를 추가했으니, 이제 플러그인 정보 출처에서 이 정보를 추출하는 방법을 아는 사용자 정의 리졸버를 제공해야 한다. 이는 `createApp`에 사용자 정의 `pluginInfoResolver`를 넘겨서 하며, 이 예제에서는 다음과 같이 선언한다.

```ts title="pluginInfoResolver.ts"
import { createPluginInfoResolver } from '@backstage/frontend-plugin-api';

// 위의 모듈 보강도 이 파일에 함께 두는 것을 권장한다

export const pluginInfoResolver: FrontendPluginInfoResolver = async ctx => {
  // 이 예제 앱에서는 모든 플러그인 매니페스트가 catalog-info.yaml 파일이라고 가정한다
  const manifest = (await ctx.manifest?.()) as Entity | undefined;

  // 기본 리졸버를 호출해 공통 필드를 채운다
  const { info } = await ctx.defaultResolver({
    packageJson: await ctx.packageJson(),
    manifest: manifest,
  });

  // 이 예제에서는 카탈로그 모델에 metadata.slackChannel 필드를 추가해 확장했다
  const slackChannel = manifest?.metadata?.slackChannel?.toString();

  if (slackChannel) {
    info.slackChannel = slackChannel;
    info.links = [
      ...(info.links ?? []),
      {
        title: 'Slack Channel',
        url: `https://our-workspace.enterprise.slack.com/archives/${slackChannel}`,
      },
    ];
  }

  return { info };
};
```

그리고 다음과 같이 앱에 포함한다.

```ts title="App.tsx"
import { pluginInfoResolver } from './pluginInfoResolver';

const app = createApp({
  pluginInfoResolver,
  // ... 그 밖의 옵션
});
```

### 플러그인 정보 오버라이드하기

플러그인 정보를 사용자 정의하는 또 다른 방법은 `app.pluginOverrides` 정적 설정 키를 쓰는 것이다. 이 오버라이드는 플러그인 정보가 해석된 뒤, 사용자에게 제공되기 전 마지막 단계로 적용된다. 이 오버라이드는 서드파티 플러그인의 정보를 오버라이드할 때 특히 유용하다. 예를 들어 조직에서 소프트웨어 카탈로그 유지 보수를 맡은 팀이 따로 있다면 다음과 같이 오버라이드를 설정할 수 있다.

```yaml
app:
  pluginOverrides:
    - match:
        pluginId: catalog
      info:
        ownerEntityRefs: [catalog-owners]
```

플러그인의 `pluginId`와 `packageName` 중 하나 또는 둘 다로 일치시킬 수 있다. 다만 `packageName`은 플러그인이 `package.json` 파일 로더를 제공할 때만 지원된다. `/<pattern>/` 형식을 쓰면 정규식 패턴으로 일치시킬 수도 있다. 예를 들어 `@acme` 네임스페이스의 모든 플러그인의 소유자를 오버라이드하려면 다음과 같이 한다.

```yaml
app:
  pluginOverrides:
    - match:
        packageName: /@acme/.*/
      info:
        ownerEntityRefs: [acme-owners]
```
