---
title: Backstage 설정 읽기
description: Backstage 설정을 읽는 방법 문서
---

## 설정 API

프론트엔드와 백엔드 플러그인이 함께 쓰는 공통 설정 API가 있다. API 참조는
[여기](https://backstage.io/api/stable/types/_backstage_config.Config.html)에서 볼 수 있다.

설정 API는 설정이 없거나 잘못되면 빠르게 실패하도록 만들어졌다. 설정 오류는 언제나
프로그래밍 실수로 볼 수 있고, 결정적으로 실패하기 때문이다.

### 타입 안전성

원시값을 읽는 메서드에는 타입이 지정되어 있고, 런타임에 그 타입을 검증한다. 예를 들어
`getNumber()`는 실제 값이 숫자여야 하며, 다른 타입을 원하는 타입으로 강제 변환하려고
하지 않는다. `getNumber()`가 문자열 값을 받으면 오류를 던지면서, 잘못된 설정이 어디서
왔는지, 기대한 타입과 실제 타입이 무엇인지 설명한다.

### 중첩된 설정 읽기

설정 데이터는 중첩된 JSON 구조다. 객체 안에 객체가 있고, 객체 안에 배열이 있는
식이다. 설정을 읽을 때 중첩된 값에 접근하는 방법은 몇 가지가 있지만, 기본 방법은
점으로 구분한 경로를 쓰는 것이다.

예를 들어 다음 설정이 있다고 하자.

```yaml
app:
  baseUrl: http://localhost:3000
```

`config.getString('app.baseUrl')`로 `baseUrl`에 접근할 수 있다. 이 문법 때문에 설정
키에는 점을 쓸 수 없다. 실제로 설정 키는 다음 정규 표현식으로 검증한다.
`/^[a-z][a-z0-9]*(?:[-_][a-z][a-z0-9]*)*$/i`. 즉 키에는 `a`부터 `z`까지의 문자와
숫자만 쓸 수 있고, 이를 대시나 밑줄로 구분한 그룹으로 묶는다. 또한 각 그룹의 첫
글자는 숫자가 아닌 문자여야 한다.

`baseUrl` 값에 접근하는 다른 방법은 설정의 하위 뷰를 만드는 것이다.
`config.getConfig('app').getString('baseUrl')`처럼 쓴다. 값 하나를 읽을 때는 점 경로
패턴이 낫지만, 설정 일부를 별도 함수에 넘겨 읽게 하려면 하위 뷰를 만드는 방법이
유용하다. 예를 들어 다음과 같은 설정이 있다면

```yaml
my-plugin:
  items:
    a:
      title: Item A
      path: /a
    b:
      title: Item B
      path: /b
```

`.keys()` 메서드로 모든 항목 목록을 얻은 뒤, 각 하위 뷰를 넘겨 개별로 처리할 수 있다.

```ts
for (const itemKey of config.keys('my-plugin.items')) {
  const itemConfig = config.getConfig(`my-plugin.items`).getConfig(itemKey);
  const title = itemConfig.getString('title');
  // ...
}
```

설정 키를 순회하는 또 다른 방법은 `config.get('my-plugin.items')`를 호출하는 것이다.
이 메서드는 검증 없이 해당 위치의 JSON 구조를 그대로 반환한다. 특히 외부 라이브러리에
설정을 넘길 때 가끔 편리하다. 그래도 하위 뷰 방식에는 분명한 장점이 있다. 사용자가 훨씬
자세하고 관련 있는 오류 메시지를 받는다는 점이다. 예를 들어 위 예제에서 boolean 값이
들어와 `itemConfig.getString('title')`이 실패하면, 사용자는 `my-plugin.items.b.title`
같은 전체 경로와 잘못된 값이 든 설정 파일 이름이 담긴 오류 메시지를 받는다. 반대로 원시
JSON에서 없는 필드에 접근하면 대개 JavaScript의 매우 기술적이고 이해하기 어려운 타입
오류를 만나게 된다.

중첩된 설정을 어떤 방법으로 읽든 같은 병합 규칙이 적용된다. 중첩된 설정에 어떻게
접근하든 항상 같은 값을 얻는다.

```ts
// a.b.c가 있고 문자열이기만 하면 모두 같다
config.getString('a.b.c');
config.getConfig('a.b').getString('c');
config.get('a').b.c;
```

### 필수 설정과 선택 설정

설정 읽기는 필수와 선택 두 가지로 나눌 수 있다. 선택 설정을 읽을 때는
`getOptionalString` 같은 선택 메서드를 쓴다. 이 메서드는 설정 값이 없으면 `undefined`를
반환하므로, 호출한 쪽에서 기본값으로 대체할 수 있다. 하지만 선택 메서드도 타입은
검증하므로, `config.getOptionalNumber` 호출에서 문자열을 받으면 여전히 오류를 던진다.

선택 설정 값을 읽을 때는 `??` 연산자를 쓰는 패턴이 좋다. 예를 들면 다음과 같다.

```ts
const title = config.getOptionalString('my-plugin.title') ?? 'My Plugin';
```

필수 설정을 읽으려면 `getString`처럼 `Optional`이 없는 메서드를 쓰면 된다. 이 메서드는
값이 없으면 오류를 던진다.

## 프론트엔드 플러그인에서 ConfigApi 사용하기

프론트엔드의 [ConfigApi](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ConfigApi.html)는
[유틸리티 API](../api/utility-apis.md)다. 평소처럼 `@backstage/core-plugin-api`에서
내보내는 `configApiRef`로 접근할 수 있다.

```ts
import { useApi, configApiRef } from '@backstage/core-plugin-api';
...
const MyReactComponent = (...) => {
  const config = useApi(configApiRef);
  ...
}
```

다만 다른 API에서 설정 API에 의존하는 방식은 조금 다르다. `ConfigApi` 구현은 다른
API처럼 인스턴스화하지 않고 앱 자체가 제공하기 때문이다. 이 연결을 어떻게 하는지는
[packages/app-legacy/src/apis.ts](https://github.com/backstage/backstage/blob/244eef851f5aa19f91c7c9b5c12d5df95cf482ca/packages/app-legacy/src/apis.ts#L66)
예제를 본다.

`dev/index.ts`에서 플러그인을 독립 실행하도록 설정할 때는 설정 API를 정적으로 목(mock)
처리한 구현으로 팩토리를 등록한다. `@backstage/config`의 `ConfigReader`로 인스턴스를
만들고, `@backstage/core-plugin-api`의 `configApiRef`에 등록한다.

## 백엔드 플러그인에서 ConfigApi 사용하기

백엔드 시스템에서 플러그인은 의존성으로 설정에 직접 접근할 수 있다. 다음과 같이 설정에 접근한다.

```ts title="plugins/your-plugin-backend/src/plugin.ts"
export const yourPlugin = createBackendPlugin({
  pluginId: 'yourPlugin',
  register(env) {
    env.registerInit({
      deps: {
        httpRouter: coreServices.httpRouter,
        logger: coreServices.logger,
        // highlight-next-line
        config: coreServices.rootConfig,
      },
      async init({
        httpRouter,
        logger,
        // highlight-next-line
        config,
      }) {
        // highlight-next-line
        console.log(config.getOptionalString('backend.test.property'));
      },
    });
  },
});
```

### 기존 백엔드 시스템

기존 백엔드 시스템의 플러그인에서는 메인 백엔드 패키지가 옵션으로 설정을 넘겨준다.
