---
title: 플러그인 모듈
slug: docs/backend-system/architecture/modules
description: 백엔드 플러그인용 모듈
sidebar:
  label: 모듈
---

백엔드 모듈은 [플러그인](./04-plugins.md)이나 때로는 다른 모듈에 기능을 더하거나 기존 동작을 바꾸는 데 쓴다. 모듈은 항상 확장 대상 플러그인과 같은 백엔드 인스턴스에 설치해야 하며, 플러그인 하나만 확장할 수 있다. 모듈은 대상 플러그인이 등록한 [익스텐션 포인트](./05-extension-points.md)로 플러그인과 상호 작용하고, 그 플러그인의 [서비스](./03-services.md)에도 의존할 수 있다.

모듈과 플러그인은 모두 시작할 때 호출되는 `init` 메서드를 등록한다. 플러그인이 시작되기 전에 모듈이 모든 익스텐션을 등록하도록, 각 플러그인의 모든 모듈은 플러그인 자체가 초기화되기 전에 완전히 초기화된다. 실제로는 모듈의 각 `init` 메서드가 반환한 프로미스가 모두 resolve된 뒤에 플러그인의 `init` 메서드가 호출된다는 뜻이다. 그래서 `init` 메서드가 resolve된 뒤에는 익스텐션 포인트와 더 이상 상호 작용할 수 없다.

모듈은 대상 플러그인의 라이브러리 패키지(예: `@backstage/plugin-catalog-node`)가 내보낸 익스텐션 포인트에 의존하며, 플러그인 패키지 자체에 대한 의존성은 직접 선언하지 않는다. 직접 의존하면 플러그인 패키지가 중복 설치될 수 있기 때문이다. 반면 라이브러리 패키지의 중복 설치는 항상 지원되어야 한다.

## 실제 예제

다음은 `catalogProcessingExtensionPoint`로 새 프로세서를 추가하는 모듈을 만드는 예다.

```ts
// plugins/catalog-backend-module-example-processor/src/module.ts
import { createBackendModule } from '@backstage/backend-plugin-api';
import { catalogProcessingExtensionPoint } from '@backstage/plugin-catalog-node';
import { MyCustomProcessor } from './MyCustomProcessor';

export const catalogModuleExampleCustomProcessor = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'example-custom-processor',
  register(env) {
    env.registerInit({
      deps: {
        catalog: catalogProcessingExtensionPoint,
        logger: coreServices.logger,
      },
      async init({ catalog }) {
        catalog.addProcessor(new MyCustomProcessor(logger));
      },
    });
  },
});
```

상호 작용할 익스텐션 포인트를 `deps` 옵션에 넣으면서 동시에 로거 서비스에도 의존하고 있다는 점에 주목하자. 모듈을 초기화할 때는 익스텐션 포인트와 서비스에 구분 없이 의존할 수 있다. 모듈 구현에 필요하다면 여러 익스텐션 포인트에 한꺼번에 의존할 수도 있다.

플러그인과 마찬가지로, 모든 모듈 패키지는 모듈 인스턴스를 패키지의 기본 내보내기(default export)로 내보내는 관례가 있다.

```ts
// plugins/catalog-backend-module-example-processor/src/index.ts
export { catalogModuleExampleCustomProcessor as default } from './module.ts';
```

이렇게 하면 패키지를 참조하는 것만으로 백엔드 인스턴스에 모듈을 설치할 수 있다.

```ts
backend.add(
  import('@internal/backstage-plugin-catalog-backend-module-example-processor'),
);
```

모듈 패키지 하나에는 모듈 하나만 두어야 하지만, 그 모듈은 여러 익스텐션 포인트를 확장할 수 있다. 모듈은 설정을 사용해 특정 익스텐션을 조건부로 켜거나 끌 수도 있다. 이 패턴은 서로 관련된 익스텐션에만 써야 한다. 그렇지 않다면 자체 모듈을 둔 별도 모듈 패키지를 만드는 편이 낫다.
