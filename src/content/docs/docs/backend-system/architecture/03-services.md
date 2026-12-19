---
title: 백엔드 서비스
slug: docs/backend-system/architecture/services
description: 백엔드 플러그인용 서비스
sidebar:
  label: 서비스
---

백엔드 서비스는 모든 백엔드 플러그인과 모듈이 쓸 수 있는 공유 기능을 제공한다. 서비스는 서비스 인터페이스를 나타내는 타입을 담은 서비스 참조로 제공되며, 이는 Backstage 프론트엔드 시스템의 [유틸리티 API](../../api/utility-apis.md)가 동작하는 방식과 비슷하다. 플러그인이나 모듈에서 서비스를 쓰려면 서비스 참조로 해당 서비스의 구현을 요청한다.

서비스를 둘러싼 시스템은 서비스 인터페이스와 구현 사이에 간접 계층을 두기 위해 존재한다. 이는 의존성 주입의 한 구현이며, 각 백엔드 인스턴스가 의존성 주입 컨테이너 역할을 한다. 각 서비스의 구현은 서비스 팩토리가 제공하며, 서비스 팩토리는 각 서비스 인스턴스를 만드는 로직을 캡슐화한다.

## 서비스 인터페이스

서비스 인터페이스는 어떤 TypeScript 타입이든 될 수 있지만, 메서드가 여러 개 있는 객체 인터페이스로 만드는 것이 가장 좋다. 인터페이스 설계의 일반 지침이 그대로 적용된다. 메서드는 적지만 강력하게, 단순하고 간결하게 유지한다. 개별 메서드가 발전할 여지를 막아 버리지 않도록 주의한다. 보통은 옵션 객체 하나만 파라미터로 받고 결과 객체를 반환하는 메서드를 쓰는 것이 좋다. 메서드를 비동기로 해야 할지 조금이라도 확신이 없다면 항상 비동기로 만든다. 예를 들어 최소한의 인터페이스라면 보통 다음 패턴을 쓴다.

```ts
export interface FooService {
  foo(options: FooOptions): Promise<FooResult>;
}
```

## 서비스 참조

서비스 인터페이스를 정의했으면 `createServiceRef` 함수로 서비스 참조를 만들어야 한다. 그러면 `ServiceRef` 인스턴스가 생기며, 사용자가 서비스와 상호 작용할 수 있도록 이 참조를 내보낸다. 개념적으로는 프론트엔드 시스템의 `ApiRef`와 매우 비슷하다. 예를 들면 다음과 같다.

```ts
import { createServiceRef } from '@backstage/backend-plugin-api';

export interface FooService {
  foo(options: FooOptions): Promise<FooResult>;
}

export const fooServiceRef = createServiceRef<FooService>({
  id: 'example.foo', // 여기서 이 서비스의 소유자는 'example' 플러그인이다
});
```

위에서 만든 `fooServiceRef`는 내보내야 한다. 그러면 이를 이용해 `FooService` 인터페이스에 대한 의존성을 선언하고 런타임에 그 구현을 받을 수 있다.

서비스 참조를 만들 때는 ID를 지정해야 한다. 이 ID는 전역에서 고유해야 하며, 일반적으로 `'<pluginId>.<serviceName>'` 형식이어야 한다. 서비스와 관련된 다른 이름 패턴은 [이름 패턴](./08-naming-patterns.md#services) 페이지를 참고한다.

이름에 관한 참고: 프론트엔드 시스템과 백엔드 시스템은 꽤 비슷한 개념에 일부러 "API"와 "서비스"라는 서로 다른 이름을 쓴다. 문서와 논의, 그리고 코드에서 둘을 혼동하지 않기 위해서다. 두 시스템은 꽤 비슷하지만 똑같지는 않으며, 서로 바꿔 쓸 수 없다.

## 서비스 팩토리

서비스 참조로 서비스 인터페이스에 의존하려면 당연히 그 구체적인 구현을 만들 방법도 있어야 한다. 이 로직을 캡슐화하기 위해 서비스 팩토리를 쓴다. 서비스 팩토리는 서비스 인스턴스를 만드는 방법과, 구현에 필요한 다른 서비스를 함께 정의한다.

서비스 팩토리는 여러 곳에서 올 수 있다. 내장 서비스 팩토리가 있고, 다른 패키지에서 가져오는 외부 서비스 팩토리가 있으며, 직접 만들 수도 있다. 특정 서비스 팩토리는 의존성 주입 컨테이너 역할을 하는 각 백엔드 인스턴스에 설치한다. 한 백엔드 인스턴스에서는 서비스마다 지정된 서비스 팩토리가 하나만 있을 수 있다.

서비스 팩토리를 정의하려면 `createServiceFactory`를 쓴다.

```ts
import { createServiceFactory } from '@backstage/backend-plugin-api';

class DefaultFooService implements FooService {
  async foo(options: FooOptions): Promise<FooResult> {
    // ...
  }
}

export const fooServiceFactory = createServiceFactory({
  service: fooServiceRef,
  deps: { bar: barServiceRef },
  factory({ bar }) {
    return new DefaultFooService(bar);
  },
});
```

서비스 팩토리를 만들려면 팩토리가 인스턴스를 만들 `service`의 참조, 팩토리가 의존하는 다른 서비스를 나열한 `deps` 객체, 서비스 인스턴스를 만들 때 호출할 `factory` 함수를 제공해야 한다. 백엔드 시스템은 `deps` 객체에 나열한 각 의존성의 서비스 인스턴스가 담긴 객체를 인자로 `factory` 함수를 호출한다. 서비스 구현이 다른 서비스에 의존하지 않으면 `deps`는 빈 객체(`{}`)로 둔다. `factory` 함수는 서비스 인터페이스를 구현한 값을 반환해야 한다.

서비스 인스턴스를 비동기로 만들어야 한다면 `factory` 함수를 async로 만들 수 있다. 예를 들면 다음과 같다.

```ts
export const fooServiceFactory = createServiceFactory({
  service: fooServiceRef,
  deps: {},
  async factory() {
    const foo = new DefaultFooService();
    await foo.init();
    return foo;
  },
});
```

서비스 팩토리 사이의 순환 의존성은 허용되지 않는다. 이는 런타임에 검증하며, 충돌을 발견하면 백엔드 인스턴스가 시작을 거부한다. 마찬가지로 서비스 팩토리가 등록된 어떤 서비스 팩토리도 제공하지 않는 서비스에 의존하면 백엔드가 시작되지 않는다.

## 코어 서비스

백엔드 시스템은 여러 코어 서비스 정의를 제공한다. 이 서비스들은 백엔드의 주요 기능을 구현하는 데 도움을 주고, 로깅, 데이터베이스 접근, 잡 스케줄링 같은 공통 관심사를 위한 유틸리티도 제공한다. 이 코어 서비스는 `createBackend`로 만든 백엔드 인스턴스에 항상 있으며, 필요하면 모두 사용자 정의 구현으로 덮어쓸 수 있다.

모든 코어 서비스의 서비스 참조는 `@backstage/backend-plugin-api` 패키지에서 제공하는 전용 `coreServices` 객체로 내보낸다. 예를 들어 로깅 서비스는 `coreServices.logger`로 접근할 수 있다.

어떤 코어 서비스가 있고 어떻게 쓰는지는 [코어 서비스](../core-services/01-index.md) 절에서 더 읽을 수 있다.

## 서비스 범위

기본적으로 서비스의 범위는 개별 플러그인이다. 즉 플러그인마다 별도의 서비스 인스턴스가 만들어진다. 예를 들어 위의 `fooFactory`에서는 서비스에 의존하는 플러그인마다 `DefaultFooService` 인스턴스가 따로 만들어진다. 덕분에 개별 플러그인에 맞게 서비스 구현을 조정할 수 있고, 플러그인 사이에 어느 정도 분리도 보장된다.

서비스 범위는 `createServiceRef`를 호출할 때 정의하며, 기본값은 플러그인 범위다. 따라서 위의 `fooServiceRef` 정의는 다음과 같다.

```ts
export const fooServiceRef = createServiceRef<FooService>({
  scope: 'plugin',
  id: 'example.foo',
});
```

서비스 범위는 `'plugin'`과 `'root'` 두 가지뿐이다.

## 루트 범위 서비스

서비스를 루트 범위 서비스로 정의하면, 팩토리가 만든 구현을 모든 플러그인과 서비스가 공유한다. 루트 범위 서비스의 또 다른 차이점은 플러그인이 의존하든 안 하든 항상 초기화된다는 점이다. 그래서 특정 플러그인에 국한되지 않는 백엔드 전체 관심사를 구현하기에 알맞다.

루트 범위 서비스를 쓰는 데는 제약이 있다. 루트 범위 서비스의 구현은 다른 루트 범위 서비스에만 의존할 수 있다. 반면 플러그인 범위 서비스는 루트 범위와 플러그인 범위 서비스 모두에 의존할 수 있다. 이 제약 때문에 루트 범위 서비스를 정의하는 주된 이유 중 하나는 다른 루트 범위 서비스가 그 서비스에 의존할 수 있게 하는 것이다.

이런 제약과 특정한 유스케이스 때문에 루트 범위 서비스는 플러그인 범위 서비스보다 드문 편이다. 일반적으로 앞서 말한 두 유스케이스 중 하나를 구현하는 것이 아니라면 서비스를 플러그인 범위로 정의하는 것이 좋다.

어떤 서비스는 플러그인 범위와 루트 범위 서비스 정의가 한 쌍으로 제공된다. 예를 들어 `rootLogger` 서비스는 루트 범위 서비스이고 `logger` 서비스는 플러그인 범위 서비스다. `rootLogger` 서비스에는 주 로깅 구현이 들어 있고, `logger` 서비스는 `rootLogger`를 바탕으로 플러그인별 레이블을 추가할 뿐이다. 이렇게 나눈 것은 다른 루트 범위 서비스도 로깅 서비스에 접근할 수 있게 하려는 것이지만, 가능하면 나누지 않는 편이 항상 낫다. 결국 이 패턴을 구현하게 된다면 루트 범위 서비스 이름에 `root` 접두사를 붙인다. 이는 플러그인 범위 서비스를 대신 쓰도록 유도하기 위해서다.

## 플러그인 메타데이터

플러그인 범위 서비스는 플러그인 메타데이터 서비스에 접근할 수 있다. 이는 백엔드 시스템이 제공하는 특별한 서비스로, 덮어쓸 수 없다. 플러그인 메타데이터 서비스는 서비스 인스턴스를 만드는 대상 플러그인의 정보를 제공한다. 이 서비스 자체도 플러그인 범위 서비스이며, 다른 서비스처럼 `coreServices.pluginMetadata` 참조로 의존할 수 있다.

플러그인 메타데이터 서비스는 서비스를 플러그인별로 사용자 정의하는 모든 작업의 바탕이 된다. 예를 들어 플러그인 범위 로거 서비스의 기본 구현은 플러그인 메타데이터 서비스를 이용해 모든 로그 메시지에 플러그인 ID를 필드로 붙인다.

```ts
export const loggerServiceFactory = createServiceFactory({
  service: coreServices.logger,
  deps: {
    rootLogger: coreServices.rootLogger,
    pluginMetadata: coreServices.pluginMetadata,
  },
  factory({ rootLogger, pluginMetadata }) {
    return rootLogger.child({ plugin: pluginMetadata.getId() });
  },
});
```

## 서비스 팩토리의 루트 컨텍스트

어떤 서비스는 서비스의 모든 인스턴스가 공유하는 컨텍스트가 있으면 도움이 될 수 있다. 루트 범위 서비스는 인스턴스가 하나뿐이므로 이는 물론 플러그인 범위 서비스에만 해당한다. 루트 컨텍스트는 예를 들어 데이터베이스 접근용 공용 커넥션 풀, 개발용으로 생성한 시크릿, 그 밖의 공유 기능을 나누는 데 쓸 수 있다. 다만 운영 환경에서 플러그인 사이에 상태를 공유하는 데 이것을 쓰면 안 된다. [플러그인 격리 규칙](./04-plugins.md#rules-of-plugins)을 어기게 되기 때문이다.

루트 컨텍스트는 서비스 팩토리에 `createRootContext` 옵션을 넘겨 정의한다.

```ts
export const fooServiceFactory = createServiceFactory({
  service: fooServiceRef,
  deps: { rootLogger: coreServices.rootLogger, bar: barServiceRef },
  createRootContext({ rootLogger }) {
    return new FooRootContext(rootLogger);
  }
  factory({ bar }, ctx) {
    return ctx.forPlugin(bar)
  },
});
```

`createRootContext` 함수가 반환한 값은 무엇이든 공유되며, `factory` 함수를 호출할 때마다 두 번째 인자로 전달된다. 이렇게 하면 각 플러그인 인스턴스를 만들 때 쓰는 공유 컨텍스트를 만들 수 있다. `factory` 함수와 달리 `createRootContext` 함수는 의존성으로 루트 범위 서비스만 받지만, `factory` 함수와 마찬가지로 `async`로 만들 수 있다.

## 기본 서비스 팩토리

표준 Backstage 백엔드 인스턴스에는 기본으로 설치되는 서비스가 많다. 이런 서비스는 항상 있다고 기대해도 되고, 쓸 수 있게 하려고 따로 해야 할 일도 없다. 하지만 외부 패키지에서 가져오는 서비스는 꼭 그렇지 않다. 플러그인이나 모듈 사용자가 백엔드에 그 서비스의 팩토리를 설치하지 않았을 수 있기 때문이다. 플러그인을 통합하는 사람에게 플러그인이 의존하는 서비스의 팩토리를 설치해 달라고 요청하지 않아도 되도록, 서비스의 기본 팩토리를 정의할 수 있다.

기본 서비스 팩토리는 `createServiceRef`에 `defaultFactory` 옵션을 넘겨 서비스 참조의 일부로 정의한다.

```ts
import {
  createServiceFactory,
  createServiceRef,
} from '@backstage/backend-plugin-api';

export const fooServiceRef = createServiceRef<FooService>({
  id: 'example.foo',
  defaultFactory: async service =>
    createServiceFactory({
      service,
      deps: {},
      factory() {
        return new DefaultFooService();
      },
    }),
});
```

서비스 팩토리를 만들 때 `fooServiceRef`를 쓰지 않고 기본 팩토리 콜백의 `service` 파라미터를 쓴다는 점에 주의한다. `fooServiceRef`를 직접 쓰려 하면 순환 참조가 생기기 때문이다.

서비스가 기본 팩토리를 정의하면, 백엔드에 해당 서비스의 팩토리가 명시적으로 등록되지 않았을 때 그 기본 팩토리를 쓴다. 덕분에 서비스 사용자는 설치 여부를 걱정하지 않고 서비스를 바로 가져와 쓸 수 있다. 다른 플러그인이나 모듈에서 쓰도록 내보내는 서비스에는 항상 기본 팩토리를 정의하기를 권장한다.

서비스에 기본 팩토리를 정의하면 런타임에 구현이 중복될 수 있다. 이는 팩토리의 공유 루트 컨텍스트와 서비스의 플러그인별 인스턴스 모두에 해당한다. 패키지 의존성 버전 범위가 완벽하게 맞지 않아 같은 패키지가 중복 설치될 수 있기 때문이다. 이런 일은 같은 서비스를 쓰는 서로 다른 두 플러그인 사이에서도, 플러그인과 그 모듈 사이에서도 일어날 수 있다. 이런 상황에서 서비스가 깨진다면 기본 팩토리를 정의하지 말고, 서비스 사용자가 백엔드 인스턴스에 팩토리를 명시적으로 설치하도록 요구해야 한다.

## 서비스 팩토리 사용자 정의

서비스 팩토리를 선언할 때 구현 자체의 구성 블록도 내보내고 싶을 수 있다. 그러면 전체 서비스를 처음부터 다시 구현하지 않고도, 정적 설정으로 할 수 있는 범위를 넘어 코드로 서비스 구현을 더 사용자 정의할 수 있다. 예를 들어 예제 `DefaultFooService` 클래스를 내보내면서, 발전시키기 쉽도록 생성 로직을 정적 `create` 팩토리 메서드로 옮길 수 있다.

```ts
export class DefaultFooService {
  static create(options: { transform?: (foo: string) => string }) {
    return new DefaultFooService(options.transform ?? (foo => foo));
  }

  private constructor(private readonly transform: (foo: string) => string) {}

  foo(foo: string): string {
    return this.transform(foo);
  }
}
```

`DefaultFooService`를 내보내면 서비스의 고급 사용자가 구현을 비교적 쉽게 사용자 정의할 수 있다. 제공된 구현을 쓰는 자체 서비스 팩토리를 정의하면 된다.

```ts
export const customFooServiceFactory = createServiceFactory({
  service: fooServiceRef,
  deps: {},
  factory() {
    return DefaultFooService.create({
      transform: foo => foo.toUpperCase(),
    });
  },
});
```

이렇게 하면 정적 설정으로는 표현할 수 없는 고급 옵션을 서비스 구현에 제공할 수 있다. 또한 서비스 구현 사용자가 의존성 주입으로 다른 서비스에 접근할 수 있어 사용자 정의에 유용하다.

## 멀티톤

기본적으로 서비스 참조는 서비스의 싱글톤 인스턴스를 가리킨다. 즉 새 서비스 팩토리가 이 참조를 쓰면 이전 팩토리를 덮어쓴다. 이것이 가장 흔한 유스케이스지만, 같은 서비스의 인스턴스를 여러 개 두고 싶을 때도 있다.
어떤 서비스는 기능을 덮어쓰기보다 확장하는 편이 바람직하다. 예를 들어 특정 이벤트를 처리하는 핸들러가 여러 개 있는 서비스라면, 이전 핸들러를 덮어쓰는 대신 새 핸들러를 추가하고 싶을 수 있다. 이런 경우 서비스 참조를 만들 때 `multiton` 옵션을 쓸 수 있다.

```ts
// example-service-ref.ts
import { createServiceRef } from '@backstage/backend-plugin-api';

export interface FooService {
  foo(options: FooOptions): Promise<FooResult>;
}

export const fooServiceRef = createServiceRef<FooService>({
  id: 'example.foo',
  multiton: true, // 이 서비스 참조는 인스턴스 배열이 된다
});
```

이 `serviceRef`를 팩토리의 의존성으로 추가하면, 팩토리는 인스턴스 하나가 아니라 인스턴스 배열을 받는다.

```ts
deps: {fooServices: fooServiceRef},
  factory(fooServices) {
    // fooServices는 인스턴스 배열이다
    return new Bar(fooServices);
  },
```

## 서비스 팩토리 옵션 패턴

:::note

이 패턴은 권장하지 않으므로 꼭 필요할 때만 쓴다. 가능하면 정적 설정이나 재구현으로 서비스를 설정할 수 있게 하는 편이 좋다.

:::

서비스 구현이 아니라 서비스 팩토리 자체에 사용자가 옵션을 넘길 수 있게 하는 편이 나은 경우도 있다. 서비스 팩토리를 재설정된 팩토리를 반환하는 함수로도 정의하면 이렇게 할 수 있다. 예를 들면 다음과 같다.

```ts
const fooServiceFactoryWithOptions = (options?: {
  transform?: (foo: string) => string;
}) =>
  createServiceFactory<FooService>({
    service: fooServiceRef,
    deps: {},
    factory() {
      return DefaultFooService.create({
        transform: options?.transform,
      });
    },
  });

export const fooServiceFactory = Object.assign(
  fooServiceFactoryWithOptions,
  fooServiceFactoryWithOptions(),
);
```

이렇게 하면 `fooServiceFactory`를 바로 쓸 수도 있고, 추가 옵션을 넘겨 사용자 정의 팩토리를 만들 수도 있다.

```ts
backend.add(fooServiceFactory);
// 또는
backend.add(fooServiceFactory({ transform: foo => foo.toLowerCase() }));
```

이 패턴은 의존성 주입으로 다른 서비스에 접근할 수 없어서 권장하지 않는다. 하지만 서비스를 재구현하지 않고 옵션을 바로 넘길 수 있는 점이 매우 편리한 몇몇 곳에서는 Backstage 프레임워크도 이 패턴을 쓴다. `@backstage/backend-test-utils`의 `mockServices`가 그 예다.
