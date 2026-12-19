---
title: 유틸리티 API
description: Backstage 유틸리티 API
---

## 소개

Backstage 플러그인은 가능한 한 많은 기능을 플러그인 자체와 그 백엔드 API 안에 두어 독립적으로 동작하도록 만든다. 하지만 플러그인이 다른 플러그인이나 앱 자체와 같이 자기 경계 밖과 통신해야 할 필요는 늘 있다.

Backstage는 클라이언트 측 코드에서 플러그인이 경계를 넘어 통신하는 주요
방법 두 가지를 제공한다. 첫째는
[`createPlugin`](https://backstage.io/api/stable/functions/_backstage_core-plugin-api.index.createPlugin.html) API와 이 API가
제공할 수 있는 익스텐션이고, 둘째는 유틸리티 API다.
[`createPlugin`](https://backstage.io/api/stable/functions/_backstage_core-plugin-api.index.createPlugin.html) API가
플러그인과 앱의 초기화에 초점을 둔다면, 유틸리티 API는 플러그인이 전체
라이프사이클 동안 통신할 수 있는 방법을 제공한다.

## API 사용하기

각 유틸리티 API는 [`ApiRef`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ApiRef.html)
인스턴스에 연결된다. `ApiRef`는 추가 상태나 기능이 없는 전역 싱글턴
오브젝트이며, 유틸리티 API를 참조하는 것이 유일한 목적이다.
[`ApiRef`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ApiRef.html)는
[`@backstage/core-plugin-api`](https://backstage.io/api/stable/modules/_backstage_core-plugin-api.html)가 내보내는
[`createApiRef`](https://backstage.io/api/stable/functions/_backstage_frontend-plugin-api.index.createApiRef.html)로 만든다.
[`@backstage/core-plugin-api`](https://backstage.io/api/stable/modules/_backstage_core-plugin-api.html)에는 미리 정의된
유틸리티 API도 많으며, 모두 `*ApiRef` 패턴의 이름으로 내보낸다. 예를 들면
[`errorApiRef`](https://backstage.io/api/stable/variables/_backstage_frontend-plugin-api.index.errorApiRef.html)가 있다.

React 컴포넌트 안에서 유틸리티 API에 접근하려면
[`@backstage/core-plugin-api`](https://backstage.io/api/stable/modules/_backstage_core-plugin-api.html)가 내보내는
[`useApi`](https://backstage.io/api/stable/functions/_backstage_frontend-plugin-api.index.useApi.html) 훅을 사용하고, 클래스
컴포넌트를 선호한다면 [`withApis`](https://backstage.io/api/stable/functions/_backstage_core-plugin-api.index.withApis.html) HOC를
사용한다. 예를 들어
[`ErrorApi`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ErrorApi.html)에는 다음과 같이 접근한다.

```tsx
import { useApi, errorApiRef } from '@backstage/core-plugin-api';

export const MyComponent = () => {
  const errorApi = useApi(errorApiRef);

  // 앱에 문제가 생겼음을 알리고 사용자에게 오류를 표시한다.
  const handleError = error => {
    errorApi.post(error);
  };

  // 컴포넌트의 나머지 부분 ...
};
```

[`ErrorApi`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ErrorApi.html)의 타입을 명시하지 않았다는
점에 주목한다.
[`errorApiRef`](https://backstage.io/api/stable/variables/_backstage_frontend-plugin-api.index.errorApiRef.html)에 타입이
포함되어 있어서 [`useApi`](https://backstage.io/api/stable/functions/_backstage_frontend-plugin-api.index.useApi.html)가 타입을
추론할 수 있기 때문이다.

또한 유틸리티 API는 플러그인에서만 쓸 수 있는 것이 아니다.
[`@backstage/core-plugin-api`](https://backstage.io/api/stable/modules/_backstage_core-plugin-api.html)에 있는 컴포넌트를
포함해 Backstage 안의 어느 컴포넌트에서든 사용할 수 있다. 유일한 조건은
React 트리에서 `AppProvider` 아래에 있어야 한다는 것이다.

## API 제공하기

### API 팩토리

API는 [`ApiFactory`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ApiFactory.html) 인스턴스
형태로 등록한다. `ApiFactory`는 API를 인스턴스화하는 과정을 캡슐화하며, 세
가지로 이루어진다. 인스턴스화할 API의
[`ApiRef`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ApiRef.html), 필요한 모든 의존성
목록, 그리고 새 API 인스턴스를 반환하는 팩토리 함수다.

예를 들어 다음은
[`ErrorApi`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ErrorApi.html)의 기본
[`ApiFactory`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ApiFactory.html)다.

```ts
createApiFactory({
  api: errorApiRef,
  deps: { alertApi: alertApiRef },
  factory: ({ alertApi }) => {
    const errorApi = new ErrorAlerter(alertApi, new ErrorApiForwarder());
    UnhandledErrorForwarder.forward(errorApi, { hidden: false });
    return errorApi;
  },
});
```

이 예에서 [`errorApiRef`](https://backstage.io/api/stable/variables/_backstage_frontend-plugin-api.index.errorApiRef.html)는
[`ErrorApi`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ErrorApi.html) 타입을 캡슐화한
API다. [`alertApiRef`](https://backstage.io/api/stable/variables/_backstage_frontend-plugin-api.index.alertApiRef.html)는 유일한
의존성으로, `alertApi`라는 이름을 붙여 팩토리 함수에 넘긴다. 팩토리 함수는
[`ErrorApi`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ErrorApi.html)의 구현을 반환한다.

[`createApiFactory`](https://backstage.io/api/stable/functions/_backstage_frontend-plugin-api.index.createApiFactory.html)
함수는 TypeScript 타입 추론을 가능하게 하는 얇은 래퍼다. 위 예에 타입
어노테이션이 하나도 없는 것은
[`ApiRef`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ApiRef.html)에서 모든 타입을
추론할 수 있기 때문이다. TypeScript는 `factory` 함수의 반환값이 `api`의
[`ApiRef`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ApiRef.html)에 포함된 타입, 이 경우
[`ErrorApi`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ErrorApi.html)와 일치하는지
확인한다. 또한
[`ApiRef`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ApiRef.html)에 포함된 타입을
이용해 `deps`와 `factory` 함수 파라미터의 타입도 맞춰 본다.

## API 팩토리 등록하기

Backstage 앱에 유틸리티 API를 추가하는 책임은 세 곳에 나뉘어 있다.
Backstage 코어 라이브러리, 앱에 포함된 각 플러그인, 그리고 앱 자체다.

### 코어 API

먼저 Backstage 코어 라이브러리는 모든 코어 API의 구현을 제공한다. 코어 API는
[`@backstage/core-plugin-api`](https://backstage.io/api/stable/modules/_backstage_core-plugin-api.html)가 내보내는 API로,
[`errorApiRef`](https://backstage.io/api/stable/variables/_backstage_frontend-plugin-api.index.errorApiRef.html)와
[`configApiRef`](https://backstage.io/api/stable/variables/_backstage_frontend-plugin-api.index.configApiRef.html) 등이 있다.

코어 API는
[`@backstage/core-plugin-api`](https://backstage.io/api/stable/modules/_backstage_core-plugin-api.html)의
[`createApp`](https://backstage.io/api/stable/functions/_backstage_app-defaults.createApp.html)으로 만든 모든 앱에
로드된다. 따라서 이 API를 앱에 포함하기 위해 따로 할 일은 없다.

### 플러그인 API

코어 API 외에도 플러그인은 자체 API를 정의하고 내보낼 수 있다. 이때 보통은
자기 API의 기본 구현도 함께 제공해야 한다. 예를 들어 `catalog` 플러그인은
`catalogApiRef`를 내보내고, `CatalogClient`를 사용하는 그 API의 기본
[`ApiFactory`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ApiFactory.html)도 제공한다.
플러그인이 제공하는 API 팩토리에는 제약이 하나 있다. 플러그인은 코어 API의
팩토리를 제공할 수 없으며, 그렇게 하면 앱이 시작되지 않는다.

플러그인은
[`createPlugin`](https://backstage.io/api/stable/functions/_backstage_core-plugin-api.index.createPlugin.html)의 `apis` 옵션으로 API를 제공한다. 예:

```ts
export const techdocsPlugin = createPlugin({
  id: 'techdocs',
  apis: [
    createApiFactory({
      api: techdocsStorageApiRef,
      deps: { configApi: configApiRef },
      factory({ configApi }) {
        return new TechDocsStorageApi({
          apiOrigin: configApi.getString('techdocs.storageUrl'),
        });
      },
    }),
  ],
});
```

<a id="app-apis"></a>

### 앱 API

마지막으로 앱 자체가 API를 추가할 수 있는 최종 지점이며, 런타임에 어떤 API가
로드될지 최종 결정권을 가진다. 앱은 config, 앱 테마, 아이덴티티 API를
제외한 모든 코어 API와 플러그인 API의 팩토리를 재정의할 수 있다. 이 세
API는 [`createApp`](https://backstage.io/api/stable/functions/_backstage_app-defaults.createApp.html) 구현에 묶인 정적
API여서 재정의할 수 없다.

API 재정의는 동작을 바꿔 자기 환경에 맞추려는 앱에 유용하다. 경우에 따라
플러그인이 같은 API의 구현을 여러 개 내보내기도 하는데, 구현마다 백엔드
스토리지나 주변 환경 같은 요구 사항이 서로 다르다.

앱에 API를 제공하는 방법은 플러그인과 똑같다.

```ts
const app = createApp({
  apis: [
    /* ApiFactories */
  ],
  // ... other options
});
```

흔히 `App.tsx` 옆의 `apis.ts`에서 모든 API 목록을 내보내는 패턴을 쓴다.
예시는 [이 리포지터리의 예제 앱](https://github.com/backstage/backstage/blob/master/packages/app-legacy/src/apis.ts)을
참고한다.

## 유틸리티 API의 사용자 정의 구현

유틸리티 API의 사용자 정의 구현은 쉽게 만들 수 있다. 대상 API를
`implements`하는 클래스를 내보내기만 하면 된다. 예:

```ts
export class IgnoringErrorApi implements ErrorApi {
  post(error: ErrorApiError, context?: ErrorApiErrorContext) {
    // 오류를 무시한다
  }
}
```

그런 다음 앱에서 `IgnoringErrorApi`를 가져와 다음과 같이 연결한다.

```ts
const app = createApp({
  apis: [
    /* ApiFactories */
    createApiFactory(errorApiRef, new IgnoringErrorApi()),

    // 또는
    // API에 의존성이 있다면 오브젝트 형식을 사용한다
    createApiFactory({
      api: errorApiRef,
      deps: { configApi: configApiRef },
      factory({ configApi }) {
        return new IgnoringErrorApi({
          reportingUrl: configApi.getString('error.reportingUrl'),
        });
      },
    }),
  ],
  // ... other options
});
```

`IgnoreErrorApi`가 [`ErrorApi`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ErrorApi.html)를
완전히 구현하지 않으면 위 코드에서 오류가 발생한다는 점에 유의한다. 컴파일
시점에 [`errorApiRef`](https://backstage.io/api/stable/variables/_backstage_frontend-plugin-api.index.errorApiRef.html)에
포함된 타입으로 검사하기 때문이다.

## 사용자 정의 유틸리티 API 정의하기

플러그인은 자체 유틸리티 API를 자유롭게 정의할 수 있다. API의 TypeScript
인터페이스를 정의하고,
[`@backstage/core-plugin-api`](https://backstage.io/api/stable/modules/_backstage_core-plugin-api.html)가 내보내는
[`createApiRef`](https://backstage.io/api/stable/functions/_backstage_frontend-plugin-api.index.createApiRef.html)로
[`ApiRef`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ApiRef.html)를 만들면 된다. 또한
API 구현을 하나 이상 제공하고,
[`createPlugin`](https://backstage.io/api/stable/functions/_backstage_core-plugin-api.index.createPlugin.html)에서 API의 기본
팩토리를 선언해야 한다.

사용자 정의 유틸리티 API는 공개(public)로 할지 비공개(private)로 할지 플러그인이 정한다. 비공개 API는 외부에 API 표면을 노출하지 않으므로, 플러그인의 다른 사용자에게 영향을 주지 않고 호환성을 깨는 변경을 할 수 있다. 반면 API를 공개하면 다른 플러그인이 그 API를 사용할 수 있고, 플러그인 사용자가 앱에서 API를 재정의할 수도 있다. 다만 공개 API는 하위 호환성을 유지하는 것이 중요하다. 그렇지 않으면 플러그인을 사용하는 앱이 깨질 수 있다.

API를 공개하려면 API의
[`ApiRef`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ApiRef.html)와 관련 타입을
내보내면 된다. API를 비공개로 하려면
[`ApiRef`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ApiRef.html)를 내보내지 않으면 된다.
다만 이 경우에도 [`createPlugin`](https://backstage.io/api/stable/functions/_backstage_core-plugin-api.index.createPlugin.html)에
기본 팩토리는 반드시 제공한다.

비공개 API는 React 컴포넌트 밖에서 다른 API에 의존하고 싶지만, 유지 관리해야
할 API 표면 전체를 노출하고 싶지는 않은 플러그인에 유용하다. 비공개 API에서는
구현 클래스의 `typeof`를
[`createApiRef`](https://backstage.io/api/stable/functions/_backstage_frontend-plugin-api.index.createApiRef.html)에 넘기는 타입
파라미터로 써도 괜찮다. 반면 공개 API는 항상 별도의 TypeScript 인터페이스
타입을 정의해야 한다.

플러그인은 React 컴포넌트에서든 API 팩토리의 의존성으로든 다른 플러그인의
API에 의존할 수 있다. 다만 플러그인 사이에 순환 의존성이 생기지 않게 한다.

## 아키텍처

앞에서 언급한 [`ApiRef`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ApiRef.html) 인스턴스는
유틸리티 API의 소비자와 생산자 사이에 간접 계층을 둔다. 덕분에 플러그인과
컴포넌트는 API의 구체적인 구현을 직접 참조하지 않고도 타입 안전하게 API에
의존할 수 있다. 앱도 어떤 구현을 제공할지 폭넓게 선택할 수 있다.
[`ApiRef`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ApiRef.html)가 정한 계약만
지키면 원하는 구현을 자유롭게 고를 수 있다.

아래 그림은 <span class="textPurple" className="textPurple">FooApi</span>의
<span class="textBlue" className="textBlue"> 서로 다른 구현</span>을 제공하는
<span class="textGreen" className="textGreen">여러 앱</span> 사이의 관계를 보여 준다.
플러그인 안의 <span class="textYellow" className="textYellow"> 컴포넌트</span>는
<span class="textRed" className="textRed"> fooApiRef</span>를 통해
<span class="textPurple" className="textPurple"> FooApi</span>에 접근한다.

![유틸리티 API, 이를 제공하는 앱, 이를 사용하는 플러그인 사이의 관계를 보여 주는 그림](../assets/utility-apis-fig1.svg)

현재 유틸리티 API 프로바이더와 소비자를 연결하는 방법은 `App`의 `AppProvider`에
추가되는 `ApiProvider`를 이용해 React 트리로 연결하는 것이다. 앞으로는
React에 묶이지 않는 다른 방법이 생길 수도 있다. 유틸리티 API의 설계 목표
중 하나가 React에 직접 묶이지 않는 것이었다.

유틸리티 API가 제공하는 간접 계층 덕분에 API에 의존하는 컴포넌트를 테스트하기
쉽고, 플러그인에 표준 공통 개발 환경을 제공하기도 쉽다. 목(mock) API 구현을
갖춘 제대로 된 테스트 래퍼는 아직 준비되지 않았지만
[`@backstage/test-utils`](https://backstage.io/api/stable/modules/_backstage_test-utils.html)의 일부로 제공될
예정이다. 이 래퍼는 API의 목 버전과 함께, 컴포넌트와 API의 상호작용을
검증하는 추가 메서드를 제공할 것이다.

플러그인을 위한 공통 개발 환경은
[`@backstage/dev-utils`](https://backstage.io/api/stable/modules/_backstage_dev-utils.html)에 포함되어 있다. 여기서
내보내는 [`createDevApp`](https://backstage.io/api/stable/functions/_backstage_dev-utils.createDevApp.html) 함수는 모든
코어 API의 구현이 이미 갖춰진 애플리케이션을 만든다.
[`createApp`](https://backstage.io/api/stable/functions/_backstage_app-defaults.createApp.html)으로 만든 앱에서
유틸리티 API 구현을 연결하는 방식과 달리,
[`createDevApp`](https://backstage.io/api/stable/functions/_backstage_dev-utils.createDevApp.html)은 자동 의존성
주입을 사용한다. 어떤 API 구현이든 교체할 수 있고, 그 교체가 해당 API에
의존하는 쪽에도 반영되게 하기 위해서다.
