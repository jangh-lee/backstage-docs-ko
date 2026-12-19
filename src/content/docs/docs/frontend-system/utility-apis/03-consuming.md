---
title: 유틸리티 API 사용하기
slug: docs/frontend-system/utility-apis/consuming
description: 유틸리티 API 사용하기
sidebar:
  label: API 사용하기
---

설치한 플러그인을 통해 앱에 전달된 모든 유틸리티 API 익스텐션은 프레임워크가 올바른 순서로 인스턴스화하고 설정한 뒤 사용할 수 있게 제공한다. 이 인스턴스는 다음 방법으로 다룰 수 있다.

## 코어 유틸리티 API

프론트엔드 시스템이 제공하는 유틸리티 API를 참조하려면 `@backstage/frontend-plugin-api`의
`coreApis`를 쓴다. 예를 들어 설정을 읽을 때는 `coreApis.config`,
로그인한 사용자의 아이덴티티에 접근할 때는 `coreApis.identity`, 알림을 표시할 때는
`coreApis.toast`를 쓴다.

프레임워크 인프라 API는 `coreApis.internal` 아래에 모여 있다.
`appLifecycle`, `oauthRequest`, `pluginHeaderActions`, `pluginWrapper`,
`swappableComponents`가 있다. 이 API는 앱 초기화, 인증 조율, 렌더링 인프라를
지원한다. 플러그인은 보통 `PluginWrapperBlueprint`, `PluginHeaderActionBlueprint`,
`createSwappableComponent` 같은 더 높은 수준의 추상화를 쓴다. 이 중첩 객체는 공개 API다.
`coreApis.internal`은 안정성 수준이 다르다는 뜻이 아니라 대상 사용자를 나타낸다.

`@backstage/frontend-plugin-api`가 내보내는 개별 코어 참조(예: `configApiRef`)는
사용 중단(deprecated)되었다. 대응하는 `coreApis` 또는 `coreApis.internal` 멤버로
바꾼다. 두 형태 모두 같은 API 참조를 가리키므로 마이그레이션 중에도 기존
팩토리와 구현이 함께 동작한다. 기존 프론트엔드 시스템의 `@backstage/core-plugin-api`
패키지에서 가져오는 import에는 영향이 없다.

`githubAuthApiRef` 같은 프로바이더별 인증 참조는 계속 별도로 내보내며
사용 중단되지 않았다. 프로바이더와 무관한 OAuth 요청 조율기는
`coreApis.internal.oauthRequest`로 쓸 수 있다. 사용 중단된 Alert API는
포함되지 않는다. 알림에는 `coreApis.toast`를 쓴다.

## React 훅으로 사용하기

가장 흔한 사용 패턴은 React 컴포넌트 안에서 `useApi` 훅을 호출해 API 참조로 구현을 얻는 것이다. 코어 프레임워크가 제공한 API든 플러그인이 제공한 API든 똑같다.

```tsx
import { useApi, coreApis } from '@backstage/frontend-plugin-api';

const MyComponent = () => {
  const configApi = useApi(coreApis.config);
  const title = configApi.getString('app.title');
  // ...
};
```

`useApi` 훅은 항상 값을 반환하며, API 참조를 등록된 구현으로 확인할 수 없으면 예외를 던진다. 런타임에 제공될 수도 있고 아닐 수도 있는 유틸리티 API를 명시적으로 선택적으로 요청하려는 고급 유스케이스에서는 하위 수준의 `useApiHolder` 훅을 대신 쓸 수 있다.

```tsx
import { useApiHolder, coreApis } from '@backstage/frontend-plugin-api';

const MyComponent = () => {
  const apis = useApiHolder();
  const configApi = apis.get(coreApis.config); // undefined를 반환할 수 있다
  if (configApi) {
    const title = configApi.getString('app.title');
    // ...
  }
};
```

<a id="promise-valued-apis"></a>

### 프로미스 값 API

`ApiRef<Promise<WorkApi>>`로 선언한 참조에 대해 `useApi`는 `WorkApi`를 반환한다.
프로미스가 대기 중이면 일시 중단(suspend)하고, 초기화가 실패하면 거부 사유를
던진다. `PageBlueprint`가 쓰는 것을 포함한 익스텐션 경계는 Suspense와 오류 경계를
제공한다. 이 경계 밖에서 렌더링한다면 직접 제공한다.

```tsx
<Suspense fallback={<Loading />}>
  <WorkComponent />
</Suspense>
```

거부된 초기화는 오류 경계로 처리한다. 프레임워크는 API 팩토리가 반환한 프로미스를
캐시하므로 실패한 초기화를 렌더링할 때마다 다시 시도하지 않는다. 사용자 정의
홀더도 조회 사이에 같은 프로미스를 유지해야 한다. 조회할 때마다 새 프로미스를
만들면 일시 중단이 반복될 수 있다.

API를 선택 사항으로 다룰 때는 `@backstage/errors`의 `NotImplementedError.is(error)`로
`NotImplementedError`만 잡는다. 그 밖에 던져진 값은 모두 React까지 전달되게 한다.
모든 것을 잡으면 일시 중단 프로미스와 초기화 실패까지 삼켜서, 존재하는 API가
없는 것처럼 보이게 된다.

홀더 직접 조회는 선언한 API 값을 그대로 유지한다.

```ts
const workPromise = apis.get(workApiRef); // Promise<WorkApi> | undefined
if (workPromise === undefined) {
  throw new Error('Work API is not available');
}
const workApi = await workPromise;
```

팩토리 의존성도 프로미스를 그대로 받는다. 이행된 API가 필요한 곳에서 await해야
한다. 비동기 메서드가 있는 API도 동기 값일 수 있다. `useApi`를 일시 중단시키는
것은 프로미스 값 API뿐이다.

이 훅의 반환 타입은 `Awaited<T>`이므로 프로미스와 호출 가능한 `then` 속성을 가진
객체는 재귀적으로 풀린다. 동기 API 값은 그대로 반환된다. `@backstage/core-plugin-api`의
레거시 `useApi` 훅은 프로미스를 포함해 선언한 값을 풀거나 일시 중단하지 않고 반환한다.

기존 참조를 프로미스로 바꾸면 계약이 바뀐다. 소비자, 팩토리, 릴리스 요구 사항은
[API를 프로미스로 바꾸기](./02-creating.md#changing-an-api-to-a-promise)를
참고한다. 동기 튜플 목과 일시 중단을 검증하는 프로미스 목은
[유틸리티 API 테스트](./05-testing.md#provide-apis-to-components-and-extensions)를
참고한다.

## 의존성으로 사용하기

유틸리티 API는 팩토리에서 다른 유틸리티 API에 의존할 수 있다. `createApiFactory`에 `deps`를 선언하고 `factory`에서 결과를 읽으면 된다.

```tsx
import { coreApis, ApiBlueprint } from '@backstage/frontend-plugin-api';
import { MyApiImpl } from './MyApiImpl';

const myApi = ApiBlueprint.make({
  params: defineParams =>
    defineParams({
      api: myApiRef,
      deps: {
        configApi: coreApis.config,
        discoveryApi: coreApis.discovery,
      },
      factory: ({ configApi, discoveryApi }) => {
        return new MyApiImpl({ configApi, discoveryApi });
      },
    }),
});
```

`deps` 절은 사실상 여러분이 고른 자유로운 이름을 API 참조에 붙이는 역할을 한다. 여기서는 `coreApis.config`를 `configApi`라는 이름에 연결했지만 관례일 뿐이다. 프레임워크는 이 의존성을 모두 인스턴스화해 `deps`와 같은 이름으로 `factory` 함수에 전달한다. 그 시점에서 `configApi`는 해당 API 참조의 실제로 동작하는 인스턴스를 가리킨다.
