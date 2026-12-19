---
title: 백엔드 플러그인 익스텐션 포인트
slug: docs/backend-system/architecture/extension-points
description: 백엔드 플러그인의 익스텐션 포인트
sidebar:
  label: 익스텐션 포인트
---

플러그인은 정적 설정으로 가벼운 수준의 사용자 정의를 지원할 수 있지만, 사용자가 플러그인을 확장할 수 있게 하려면 금방 한계에 부딪힌다. 이럴 때를 위해 백엔드 시스템은 플러그인이 익스텐션 포인트를 제공하는 메커니즘을 갖추고 있다. 익스텐션 포인트로 플러그인의 더 깊은 사용자 정의를 노출할 수 있다. 익스텐션 포인트는 모듈이 사용하며, 모듈은 백엔드에서 플러그인 곁에 설치된다. 모듈은 [다음 절](./06-modules.md)에서 자세히 다룬다.

익스텐션 포인트는 서비스와 꽤 비슷하다. 둘 다 참조 오브젝트 안에 인터페이스를 캡슐화한다. 핵심 차이는 익스텐션 포인트는 플러그인 자신이 등록하고 제공하며, 연결된 팩토리가 없다는 점이다. 또한 특정 플러그인의 익스텐션 포인트는 같은 플러그인을 확장하는 모듈만 접근할 수 있다.

플러그인 익스텐션 포인트는 항상 플러그인 node 라이브러리 패키지(예: `@backstage/plugin-catalog-node`)에서 내보내야 한다. 이렇게 하면 모듈이 플러그인에 직접 의존하지 않아도 되고, 익스텐션 포인트를 시간이 지나면서 발전시키기도 쉬워진다. 익스텐션 포인트는 원하는 만큼 내보낼 수 있지만, API 표면의 복잡도는 염두에 두어야 한다. 다만 메서드가 많은 익스텐션 포인트 몇 개보다 메서드가 적은 익스텐션 포인트 여러 개를 내보내는 편이 유지 보수하기 쉬워서 대체로 더 낫다.

## 익스텐션 포인트 정의하기

익스텐션 포인트는 `@backstage/backend-plugin-api`의 `createExtensionPoint` 메서드로 만든다. 타입과 ID를 함께 지정해야 한다.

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

## 익스텐션 포인트 등록하기

모듈이 익스텐션 포인트를 사용하려면 플러그인이 그 구현을 등록해야 한다. 플러그인 정의의 `register` 콜백에서 `registerExtensionPoint` 메서드로 등록한다.

```ts
export const scaffolderPlugin = createBackendPlugin(
  {
    pluginId: 'scaffolder',
    register(env) {
      const actions = new Map<string, TemplateAction<any>>();

      env.registerExtensionPoint(
        scaffolderActionsExtensionPoint,
        {
          addAction(action) {
            if (actions.has(action.id)) {
              throw new Error(`Scaffolder actions with ID '${action.id}' has already been installed`);
            }
            actions.set(action.id, action);
          },
        },
      );

      env.registerInit({
        deps: { ... },
        async init({ ... }) {
          // 스캐폴더를 설정할 때 등록된 액션을 사용한다 ...
          const installedActions = Array.from(actions.values());
        },
      });
    },
  },
);
```

익스텐션 포인트 사용자가 `addAction`을 호출하면 공유된 `actions` 구조에 추가하는 클로저를 만들었다는 점에 주목하자. 플러그인을 확장하는 모든 모듈은 플러그인이 초기화되기 전에 완전히 초기화되므로, 플러그인의 `init` 메서드에서 `actions`에 접근해도 안전하다. 즉 `init` 메서드가 호출되는 시점에는 모든 액션이 추가되어 있어 접근할 수 있다.

## 팩토리 기반 익스텐션 포인트

경우에 따라 시작 실패가 났을 때 플러그인 시작 전체를 실패시키기보다 익스텐션을 제공한 모듈의 실패로 돌리고 싶을 수 있다. 이때는 구현을 직접 제공하는 대신 구현을 만들어 내는 팩토리 함수를 등록하는 `registerExtensionPoint`의 변형을 쓰면 된다. 이 팩토리는 `ExtensionPointFactoryContext`를 받는데, 여기 있는 `reportModuleStartupFailure` 메서드로 시작 실패를 보고하고 그 원인을 모듈로 돌릴 수 있다.

다음은 팩토리로 익스텐션 포인트를 등록하는 예다.

```ts
import {
  createBackendPlugin,
  ExtensionPointFactoryContext,
} from '@backstage/backend-plugin-api';
import { assertError, ForwardedError } from '@backstage/errors';
import { createProviderConnection, Provider } from './internal';

type ProviderEntry = {
  provider: Provider;
  context: ExtensionPointFactoryContext;
};

export const examplePlugin = createBackendPlugin({
  pluginId: 'example',
  register(env) {
    const providers: ProviderEntry[] = [];

    // 옵션 오브젝트를 받는 registerExtensionPoint 변형을 사용한다.
    env.registerExtensionPoint({
      extensionPoint: exampleProvidersExtensionPoint,
      // 팩토리 함수는 모듈마다 별도 인스턴스를 만든다.
      factory: context => ({
        addProvider(provider) {
          // 나중에 실패를 보고할 수 있도록 컨텍스트를 프로바이더와 함께 저장한다
          providers.push({ provider, context });
        },
      }),
    });

    env.registerInit({
      deps: { database: coreServices.database },
      async init({ database }) {
        for (const { provider, context } of providers) {
          const connection = await createProviderConnection(provider, database);
          try {
            // 모듈이 설치한 각 프로바이더를 연결한다
            await provider.connect(connection);
          } catch (error: unknown) {
            // 연결에 실패하면 플러그인이 아니라 모듈의 실패로 보고할 수 있다
            assertError(error);
            context.reportModuleStartupFailure({
              error: new ForwardedError('Failed to connect provider', error),
            });
          }
        }
      },
    });
  },
});
```

## 모듈 익스텐션 포인트

플러그인처럼 모듈도 자신만의 익스텐션 포인트를 제공할 수 있다. 익스텐션 포인트를 등록하고 사용하는 API는 플러그인과 같다. 다만 모듈은 보통 플러그인 모듈 사용자가 복잡한 내부 사용자 정의를 할 수 있게 하는 용도로만 익스텐션 포인트를 써야 한다. 그래서 이를 위해 별도의 node 라이브러리를 만들기보다 모듈 패키지에서 익스텐션 포인트를 바로 내보내는 방식을 권장한다. 모듈이 내보낸 익스텐션 포인트도 플러그인이 내보낸 익스텐션 포인트와 같은 방식으로 사용한다. 별도의 모듈을 만들고, 상호 작용할 익스텐션 포인트에 대한 의존성을 선언하면 된다.

<a id="extension-point-design"></a>

## 익스텐션 포인트 설계

익스텐션 포인트 인터페이스는 신중하게 설계해야 한다. 플러그인이 오랫동안 유지해야 하는 공개 API 표면이기 때문이다. 모듈 설치는 사용자의 의도적인 행동이므로, 익스텐션 포인트 인터페이스는 항상 추가만 하도록 설계해도 된다는 점을 기억하자. 예를 들어 `scaffolderActionsExtensionPoint`는 액션 제거를 지원할 필요가 없다. 사용자가 해당 액션을 추가한 모듈을 제거하면 되기 때문이다.

또 다른 패턴은 일종의 싱글턴 패턴으로, 익스텐션 포인트를 기본 동작을 추가하거나 오버라이드하는 데 쓰는 방식이다. 예를 들어 스캐폴더(Scaffolder)가 템플릿 태스크 실행을 사용자 정의하는 방법을 노출하려 한다고 하자. 여러 모듈이 각자 태스크 러너를 추가하게 하는 것은 맞지 않으므로, 대신 setter를 써서 태스크 러너가 하나만 설치되게 하고 다른 모듈이 또 설치하려 하면 오류를 던진다.

```ts
interface ScaffolderTaskRunnerExtensionPoint {
  setTaskRunner(taskRunner: SchedulerServiceTaskRunner): void;
}
```

이미 사용 중인 익스텐션 포인트에 호환성을 깨는 변경을 하려면, 기존 익스텐션 포인트를 사용 중단(deprecated)으로 표시하고 다른 이름으로 새로 만들기를 권장한다. 완전히 새로운 이름을 써도 되고, 기존 이름 끝에 버전 번호를 붙여도 된다. 예: `scaffolderActionsV2ExtensionPoint`.
