---
title: 새 백엔드 시스템
description: 새 백엔드 시스템 상세 설명
---

:::caution[레거시 문서]

이 절은 레거시 플러그인 문서에 속한다. 백엔드 시스템의 정식 문서는 [백엔드 시스템](../backend-system/index.md) 섹션으로 옮겨졌다. 이 섹션에는 [플러그인과 모듈 만들기](../backend-system/building-plugins-and-modules/01-index.md), [아키텍처](../backend-system/architecture/01-index.md), [코어 서비스](../backend-system/core-services/01-index.md)에 대한 더 자세하고 최신인 가이드가 있다.

:::

## 상태

새 백엔드 시스템은 릴리스되었고 프로덕션에서 쓸 수 있다. 이미 많은 플러그인과 모듈이 마이그레이션되었다. 모든 플러그인과 배포 환경에서 새 시스템으로 마이그레이션하기를 권장한다.

백엔드 설정 예시는 [백엔드 패키지](https://github.com/backstage/backstage/tree/master/packages/backend)에서 볼 수 있다.

## 개요

새 Backstage 백엔드 시스템은 백엔드 플러그인 설치를 단순하게 하고 프로젝트를 최신으로 유지하기 쉽게 하려고 만들었다. 또한 시스템의 기반을 바꿔, 중단이나 호환성을 깨는 변경을 최소화하면서 플러그인과 시스템 자체를 훨씬 쉽게 발전시킬 수 있게 했다. 이유는 [최초 RFC](https://github.com/backstage/backstage/issues/11611)에서 더 읽을 수 있다.

새 시스템의 목표 중 하나는 Backstage 백엔드를 설정하고 플러그인을 설치하는 데 필요한 코드를 줄이는 것이다. 다음은 새 시스템에서 백엔드를 만들고 기능을 추가하고 시작하는 예시다.

```ts
import { createBackend } from '@backstage/backend-defaults';

// 백엔드 인스턴스를 만든다
const backend = createBackend();

// 원하는 기능을 모두 설치한다
backend.add(import('@backstage/plugin-catalog-backend'));

// 백엔드를 시작한다
backend.start();
```

백엔드 설정이 이만큼 간결해진 데에는 의존성 주입 시스템을 도입한 것이 크다. 이 시스템은 Backstage 프론트엔드의 것과 매우 비슷하다.

## 구성 요소

이 절에서는 새 시스템을 이루는 상위 수준의 구성 요소를 소개한다. 모두 기존 시스템에도 어떤 형태로든 있던 개념이지만, 새 시스템에서는 핵심 관심사로 끌어올려졌다.

### 백엔드

백엔드는 백엔드 인스턴스 자체이며 배포 단위로 생각하면 된다. 자체적으로는 아무 기능도 없고, 여러 요소를 연결하는 일만 맡는다.

백엔드를 몇 개 배포할지는 직접 정한다. 모든 기능을 하나에 넣을 수도 있고 여러 개의 더 작은 배포로 나눌 수도 있다. 개별 기능을 얼마나 확장하고 격리해야 하는지에 따라 정하면 된다.

### 플러그인

플러그인은 기존 시스템처럼 실제 기능을 제공한다. 플러그인은 서로 완전히 독립적으로 동작한다. 플러그인끼리 통신하려면 네트워크를 거쳐야 한다. 코드를 통한 플러그인 간 직접 통신은 불가능하다. 이 제약 때문에 각 플러그인은 자체 마이크로서비스로 볼 수 있다.

### 서비스

서비스는 플러그인을 더 쉽게 구현하도록 돕는 유틸리티를 제공해, 플러그인마다 모든 것을 처음부터 구현하지 않아도 되게 한다. 로깅, 데이터베이스 접근, 설정 읽기 같은 내장 서비스가 많이 있고, 서드파티 서비스를 가져오거나 직접 만들 수도 있다.

서비스는 개별 백엔드 설치를 사용자 정의하는 지점이기도 하다. 서비스를 직접 만든 구현으로 오버라이드할 수도 있고, 기존 서비스를 조금만 사용자 정의할 수도 있다.

### 익스텐션 포인트

많은 플러그인에는 확장하는 방법이 있다. 예를 들어 카탈로그의 엔티티 프로바이더나 스캐폴더(Scaffolder)의 사용자 정의 액션이 그렇다. 이런 확장 패턴이 이제 익스텐션 포인트로 정리되었다.

익스텐션 포인트는 서비스처럼 의존성으로 선언해 쓰므로 서비스와 조금 비슷해 보인다. 중요한 차이는 익스텐션 포인트를 플러그인이 직접 등록하고 제공한다는 점이다. 각 플러그인이 어떤 사용자 정의를 열어 둘지에 따라 달라진다.

익스텐션 포인트는 플러그인 인스턴스와 별도로 내보내며, 플러그인 하나가 여러 익스텐션 포인트를 동시에 노출할 수도 있다. 그래서 하나의 큰 API 표면을 다루는 대신 개별 익스텐션 포인트를 시간에 따라 발전시키고 사용 중단하기가 쉬워진다.

### 모듈

모듈은 플러그인의 익스텐션 포인트를 사용해 플러그인에 새 기능을 추가한다. 예를 들어 카탈로그 엔티티 프로바이더 하나, 또는 스캐폴더 액션 하나 이상을 추가할 수 있다. 모듈은 기본적으로 플러그인을 위한 플러그인이다.

모듈 하나는 플러그인 하나만 확장할 수 있고, 같은 백엔드 인스턴스에서 그 플러그인과 함께 배포해야 한다. 모듈은 플러그인이 등록한 익스텐션 포인트를 통해서만 해당 플러그인과 통신할 수 있다.

모듈도 플러그인처럼 서비스에 접근할 수 있고, 자체 서비스 구현에 의존할 수 있다. 다만 확장하는 플러그인과 서비스를 공유하며, 모듈 전용 서비스 구현은 없다.

## 플러그인 만들기

플러그인은 `createBackendPlugin` 함수로 만든다. 모든 플러그인에는 ID와 register 메서드가 있어야 한다. 플러그인은 선택 또는 필수인 옵션 객체도 받을 수 있다. 옵션은 register 메서드의 두 번째 파라미터로 전달되며, 옵션 타입은 추론되어 반환되는 플러그인 팩토리 함수에 전달된다.

```ts
import {
  configServiceRef,
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';

// export type ExamplePluginOptions = { exampleOption: boolean };
export const examplePlugin = createBackendPlugin({
  // 플러그인의 고유 ID
  pluginId: 'example',
  // 플러그인에 옵션을 제공할 수 있다
  // register(env, options: ExamplePluginOptions) {
  register(env) {
    env.registerInit({
      deps: {
        logger: coreServices.logger,
      },
      // logger는 위의 loggerServiceRef 의존성에 따라 백엔드가 제공한다.
      async init({ logger }) {
        logger.info('Hello from example plugin');
      },
    });
  },
});
```

그러면 반환된 플러그인 팩토리 함수로 백엔드에 플러그인을 설치할 수 있다.

```ts
backend.add(examplePlugin);
```

플러그인이 옵션도 받게 하려면 register 메서드의 두 번째 파라미터로 옵션을 받는다.

```ts
export const examplePlugin = createBackendPlugin({
  pluginId: 'example',
  register(env, options?: { silent?: boolean }) {
    env.registerInit({
      deps: { logger: coreServices.logger },
      async init({ logger }) {
        if (!options?.silent) {
          logger.info('Hello from example plugin');
        }
      },
    });
  },
});
```

설치할 때 플러그인에 옵션을 전달하는 방법은 다음과 같다.

```ts
backend.add(examplePlugin({ silent: true }));
```

## 모듈 만들기

모듈의 특징은 다음과 같다.

- 모듈은 플러그인이 등록한 `ExtensionPoint`를 사용해 플러그인에 기능을 추가할 수 있다.
- 모듈은 플러그인 하나만 확장할 수 있지만, 그 플러그인이 등록한 여러 `ExtensionPoint`와 상호작용할 수 있다.
- 모듈은 확장하는 플러그인보다 항상 먼저 초기화된다.

모듈은 대상 플러그인의 라이브러리 패키지(예: `@backstage/plugin-catalog-node`)가 내보내는 `ExtensionPoint`에 의존하며, 플러그인 패키지 자체에 대한 의존성은 직접 선언하지 않는다.

다음은 `catalogProcessingExtensionPoint`로 새 프로세서를 추가하는 모듈을 만드는 예시다.

```ts
import { createBackendModule } from '@backstage/backend-plugin-api';
import { catalogProcessingExtensionPoint } from '@backstage/plugin-catalog-node';
import { MyCustomProcessor } from './processor';

export const exampleCustomProcessorCatalogModule = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'example-custom-processor',
  register(env) {
    env.registerInit({
      deps: {
        catalog: catalogProcessingExtensionPoint,
      },
      async init({ catalog }) {
        catalog.addProcessor(new MyCustomProcessor());
      },
    });
  },
});
```

### 익스텐션 포인트

모듈은 `deps` 섹션에 지정해 일반 의존성처럼 익스텐션 포인트에 의존한다.

#### 익스텐션 포인트 정의하기

```ts
import { createExtensionPoint } from '@backstage/backend-plugin-api';

export interface ScaffolderActionsExtensionPoint {
  addAction(action: ScaffolderAction): void;
}

export const scaffolderActionsExtensionPoint =
  createExtensionPoint<ScaffolderActionsExtensionPoint>({
    id: 'scaffolder.actions',
  });
```

#### 익스텐션 포인트 등록하기

익스텐션 포인트는 플러그인이 등록하고 모듈이 확장한다.

## 백엔드 서비스

기본 백엔드는 설정, 로깅, 데이터베이스 등에 접근할 수 있는 여러 [코어 서비스](https://github.com/backstage/backstage/blob/master/packages/backend-plugin-api/src/services/definitions/coreServices.ts)를 기본으로 제공한다. 서비스 의존성은 플러그인이나 모듈의 `deps` 섹션에 `ServiceRef`로 선언하며, 구현체는 플러그인이나 모듈의 `init` 메서드로 전달된다.

### 서비스 참조

`ServiceRef`는 인터페이스를 가리키는 이름 있는 참조이며, 나중에 구체적인 서비스 구현을 확인하는 데 쓰인다. 개념적으로 프론트엔드의 `ApiRef`와 매우 비슷하다. 서비스는 이전에 `PluginEnvironment`에 있던 설정, 로깅, 데이터베이스 같은 공통 유틸리티를 제공한다.

시작할 때 백엔드는 서비스를 초기화한 뒤에 그 서비스에 의존하는 플러그인이나 모듈로 전달한다. ServiceRef에는 스코프가 있다. 스코프는 서비스를 만드는 서비스 팩토리가 플러그인·모듈마다 새 인스턴스를 만들지, 공유되는 인스턴스를 만들지 결정한다. `plugin` 스코프 서비스는 플러그인·모듈마다 한 번씩, `root` 스코프 서비스는 백엔드 인스턴스마다 한 번씩 만들어진다.

#### 서비스 정의하기

```ts
import {
  createServiceFactory,
  coreServices,
} from '@backstage/backend-plugin-api';
import { ExampleImpl } from './ExampleImpl';

export interface ExampleApi {
  doSomething(): Promise<void>;
}

export const exampleServiceRef = createServiceRef<ExampleApi>({
  id: 'example',
  scope: 'plugin', // 'root' 또는 'plugin'일 수 있다

  // defaultFactory는 구현하지 않아도 되지만, 백엔드에 다른 팩토리가 제공되지 않으면 사용된다.
  // 덕분에 백엔드가 미리 연결하지 않고도 서비스의 기본 구현을 제공할 수 있다.
  defaultFactory: async service =>
    createServiceFactory({
      service,
      deps: {
        logger: coreServices.logger,
        plugin: coreServices.pluginMetadata,
      },
      // logger는 root 스코프 서비스이고 백엔드 인스턴스마다 한 번 만들어지므로 팩토리에서 바로 쓸 수 있다.
      async factory({ logger, plugin }) {
        // plugin은 plugin 스코프 서비스이고 플러그인마다 한 번 만들어지므로 쓸 수 있다.
        return async ({ plugin }) => {
          // 이 서비스에 의존하는 플러그인마다 이 블록이 한 번씩 실행된다
          logger.info('Initializing example service plugin instance');
          return new ExampleImpl({ logger, plugin });
        };
      },
    }),
});
```

### 서비스 오버라이드

이 예시에서는 기본 루트 로거 서비스 구현을 GCP로 로그를 스트리밍하는 사용자 정의 구현으로 바꾼다. `rootLoggerServiceRef`의 스코프는 `'root'`이므로 이 서비스에는 플러그인별 인스턴스가 없다.

```ts
import {
  createServiceFactory,
  rootLoggerServiceRef,
  LoggerService,
} from '@backstage/backend-plugin-api';

// 이 사용자 정의 구현은 보통 백엔드 설정 코드와 따로 둔다.
// 가까운 곳에 두거나
//   packages/backend/src/services/logger/GoogleCloudLogger.ts
// 별도 라이브러리 패키지에 둘 수 있다.
class GoogleCloudLogger implements LoggerService {
  static factory = createServiceFactory({
    service: rootLoggerServiceRef,
    deps: {},
    async factory() {
      return new GoogleCloudLogger();
    },
  });
  // 사용자 정의 구현 ...
}

// packages/backend/src/index.ts
const backend = createBackend();

// 백엔드에 추가 서비스나 대체 서비스를 제공한다
backend.add(GoogleCloudLogger.factory);
```

## 테스트

백엔드 플러그인과 모듈을 테스트하는 유틸리티는 `@backstage/backend-test-utils`에 있다. `startTestBackend`는 `supertest`와 함께 플러그인을 테스트하는 데 쓸 수 있는 HTTP 서버를 반환한다.

```ts
import { startTestBackend } from '@backstage/backend-test-utils';
import request from 'supertest';

describe('My plugin tests', () => {
  it('should return 200', async () => {
    const { server } = await startTestBackend({
      features: [myPlugin()],
    });

    const response = await request(server).get('/api/example/hello');
    expect(response.status).toBe(200);
  });
});
```

## 패키지 구조

패키지 아키텍처에 대한 자세한 설명은 [Backstage 아키텍처 개요](../overview/architecture-overview.md#package-architecture)에 있다. 이 시스템에서 가장 중요한 패키지는 `backend`, `plugin-<pluginId>-backend`, `plugin-<pluginId>-node`, `plugin-<pluginId>-backend-module-<moduleId>`다.

- `plugin-<pluginId>-backend`에는 플러그인 자체의 구현이 들어 있다.
- `plugin-<pluginId>-node`에는 익스텐션 포인트와, 모듈이나 다른 플러그인에 필요할 수 있는 그 밖의 유틸리티가 들어 있다.
- `plugin-<pluginId>-backend-module-<moduleId>`에는 익스텐션 포인트로 플러그인을 확장하는 모듈이 들어 있다.
- `backend`는 모든 것을 연결해 배포할 수 있는 형태로 만드는 백엔드 자체다.
