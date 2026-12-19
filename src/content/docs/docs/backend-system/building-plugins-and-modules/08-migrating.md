---
title: 백엔드 플러그인을 새 백엔드 시스템으로 마이그레이션하기
slug: docs/backend-system/building-plugins-and-modules/migrating
description: 기존 백엔드 플러그인을 새 백엔드 시스템으로 마이그레이션하는 방법
sidebar:
  label: 마이그레이션 가이드
---

기존 백엔드 플러그인을 새 백엔드 시스템으로 마이그레이션하는 일은 꽤 간단하다. 대부분의 플러그인은 `Router`를 반환하고, 이 라우터를 백엔드의 `index.ts` 파일에서 연결하므로 과정이 거의 같다. 주로 할 일은 플러그인에 필요한 의존성을 쓸 수 있게 하고, 라우터를 HTTP 라우터 서비스에 등록하는 것이다.

Kubernetes 백엔드 플러그인을 마이그레이션하는 예시를 보자. 기존(이전) 시스템에서 kubernetes 백엔드는 다음과 같은 구조다.

```ts
// @backstage/plugin-kubernetes-backend/src/service/router.ts

import { KubernetesBuilder } from './KubernetesBuilder';
export interface RouterOptions {
  logger: Logger;
  config: Config;
  catalogApi: CatalogApi;
  clusterSupplier?: KubernetesClustersSupplier;
  discovery: PluginEndpointDiscovery;
}

export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
  const { router } = await KubernetesBuilder.createBuilder(options)
    .setClusterSupplier(options.clusterSupplier)
    .build();
  return router;
}
```

새 백엔드 시스템에서도 `KubernetesBuilder`가 만든 `router`를 다시 쓸 수 있다. 위 `RouterOptions`에 지정된 의존성을 쓸 수 있게만 하면 된다. 이 의존성은 모두 `coreServices`에 속하므로 마이그레이션이 쉽다.

```ts
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { catalogServiceRef } from '@backstage/plugin-catalog-node';
import { Router } from 'express';
import { KubernetesBuilder } from './KubernetesBuilder';

export const kubernetesPlugin = createBackendPlugin({
  pluginId: 'kubernetes',
  register(env) {
    env.registerInit({
      deps: {
        logger: coreServices.logger,
        config: coreServices.rootConfig,
        catalogApi: catalogServiceRef,
        discovery: coreServices.discovery,
        // http 라우터 서비스로 KubernetesBuilder가 만든 라우터를 등록한다.
        http: coreServices.httpRouter,
      },
      async init({ config, logger, catalogApi, discovery, http }) {
        const { router } = await KubernetesBuilder.createBuilder({
          config,
          logger,
          catalogApi,
          discovery,
        }).build();

        // 라우터를 http 서비스에 등록한다.
        http.use(router);
      },
    });
  },
});
```

마지막으로 `src/index.ts`에서 플러그인 인스턴스를 패키지의 기본 내보내기(default export)로 다시 내보낸다.

```ts
export { kubernetesPlugin as default } from './plugin.ts';
```

끝났다. 이제 이 플러그인 사용자는 플러그인 패키지를 가져와 다음과 같이 백엔드에 등록할 수 있다.

```ts
// packages/backend/src/index.ts
backend.add(import('@backstage/plugin-kubernetes-backend'));
```

눈썰미 좋은 독자라면 알아챘겠지만 빠진 것이 하나 있다. 원래 플러그인에 있던 `clusterSupplier` 옵션이 없다. 이 옵션을 추가하면서 몇 가지 방법을 살펴보자.

한 가지 방법은 정적 설정으로 클러스터 공급자(cluster supplier)를 만들 수 있게 하는 것이다. 예를 들어 여러 내장 구현 중에서 고르게 하거나, `ClusterSupplier`의 동작 로직을 전부 설정으로 정하게 하거나, 둘을 섞을 수 있다. 가능하다면 언제나 정적 설정으로 사용자화하는 방법이 가장 좋다. 이 경우 클러스터 공급자를 다음과 같이 설정할 수 있다고 생각해 볼 수 있다.

```ts
/* import는 생략했지만 위와 같다 */

const kubernetesPlugin = createBackendPlugin({
  pluginId: 'kubernetes',
  register(env) {
    env.registerInit({
      deps: {
        /* 의존성은 생략했지만 위와 같다 */
      },
      async init({ config, logger, catalogApi, discovery, http }) {
        // 실제 구현에서는 `KubernetesBuilder`가 이 일을 하겠지만,
        // 여기서는 예시를 강조하려고 별도 호출로 뽑아냈다.
        const configuredClusterSupplier = readClusterSupplierFromConfig(config);

        const { router } = await KubernetesBuilder.createBuilder({
          config,
          logger,
          catalogApi,
          discovery,
        })
          .setClusterSupplier(configuredClusterSupplier)
          .build();
        http.use(router);
      },
    });
  },
});
```

하지만 정적 설정으로는 할 수 없는 사용자화도 많다. 이 경우에는 통합 담당자가 `ClusterSupplier` 인터페이스를 마음대로 구현할 수 있어야 하고, 결국 코드로 구현해야 한다. 이럴 때 새 백엔드 시스템의 [익스텐션 포인트](../architecture/05-extension-points.md)가 유용하다.

새 [익스텐션 포인트](../architecture/05-extension-points.md) API를 쓰면 [모듈](../architecture/06-modules.md)이 백엔드 플러그인 자체에 기능을 더할 수 있다. 여기서는 `ClusterSupplier`를 하나 더 추가하는 것이다. 익스텐션 포인트로 사용자 정의 공급자를 설치하는 기능을 어떻게 추가하는지 보자. 이렇게 하면 통합 담당자가 사용자 정의 `ClusterSupplier` 구현을 담은 내부 모듈을 직접 만들 수 있다.

먼저 익스텐션 포인트를 정의할 `@backstage/plugin-kubernetes-node` 패키지를 만든다. 플러그인 패키지에 직접 의존하지 않도록 별도 패키지를 쓴다. 새 패키지를 만들었으면 익스텐션 포인트를 다음과 같이 정의한다.

```ts
import { createExtensionPoint } from '@backstage/backend-plugin-api';

export interface KubernetesClusterSupplierExtensionPoint {
  setClusterSupplier(supplier: KubernetesClustersSupplier): void;
}

/**
 * 다른 플러그인이 클러스터 공급자를 설정할 수 있게 하는 익스텐션 포인트.
 */
export const kubernetesClustersSupplierExtensionPoint =
  createExtensionPoint<KubernetesClusterSupplierExtensionPoint>({
    id: 'kubernetes.cluster-supplier',
  });
```

익스텐션 포인트를 설계하는 방법은 [익스텐션 포인트](../architecture/05-extension-points.md#extension-point-design) 문서를 참고한다.

다음으로 Kubernetes 백엔드 플러그인 자체에서 이 익스텐션 포인트를 지원하게 한다.

```ts
/* 다른 import는 생략했지만 위와 같다 */
import { kubernetesClustersSupplierExtensionPoint } from '@backstage/plugin-kubernetes-node';

export const kubernetesPlugin = createBackendPlugin({
  pluginId: 'kubernetes',
  register(env) {
    let clusterSupplier: KubernetesClustersSupplier | undefined = undefined;

    // 익스텐션 포인트를 백엔드에 등록한다. 그러면 모듈이
    // 자체 ClusterSupplier를 등록할 수 있다.
    env.registerExtensionPoint(kubernetesClustersSupplierExtensionPoint, {
      setClusterSupplier(supplier) {
        if (clusterSupplier) {
          throw new Error('ClusterSupplier may only be set once');
        }
        clusterSupplier = supplier;
      },
    });

    env.registerInit({
      deps: {
        /* 의존성은 생략했지만 위와 같다 */
      },
      async init({ config, logger, catalogApi, discovery, http }) {
        const { router } = await KubernetesBuilder.createBuilder({
          config,
          logger,
          catalogApi,
          discovery,
        })
          .setClusterSupplier(clusterSupplier)
          .build();
        http.use(router);
      },
    });
  },
});
```

이것으로 끝이다. 이제 kubernetes 백엔드 플러그인에 클러스터를 추가하는 모듈을 만들 수 있다. 다음은 kubernetes 백엔드에 `GoogleContainerEngineSupplier`를 추가하는 모듈의 예시다.

```ts
import { kubernetesClustersSupplierExtensionPoint } from '@backstage/plugin-kubernetes-node';

// ClusterSupplier 인터페이스의 사용자 정의 구현이다.
import { GoogleContainerEngineSupplier } from './GoogleContainerEngineSupplier';

export default createBackendModule({
  pluginId: 'kubernetes',
  moduleId: 'gke-supplier',
  register(env) {
    env.registerInit({
      deps: {
        supplier: kubernetesClustersSupplierExtensionPoint,
      },
      async init({ supplier }) {
        supplier.setClusterSupplier(new GoogleContainerEngineSupplier());
      },
    });
  },
});
```

통합 담당자는 위 모듈을 kubernetes 백엔드 플러그인과 함께 설치할 수 있다.

```ts
backend.add(import('@backstage/plugin-kubernetes-backend'));
backend.add(import('@internal/gke-cluster-supplier'));
```

### 개발 서버

마이그레이션한 플러그인을 로컬 개발 서버에서 실행하려면 다음 단계를 따른다.

1. 먼저 `src/run.ts`와 `src/service/standaloneServer.ts` 파일이 있으면 삭제한다(예전에는 `backstage-cli`가 이 파일로 레거시 백엔드 플러그인을 로컬에서 실행했지만 이제는 필요 없다).

2. 다음으로 `dev/index.ts` 파일에 새 개발용 백엔드를 만든다. 개발 서버는 주로 플러그인을 로컬에서 실행하는 데 쓰는 가벼운 백엔드 앱이다. 간단한 `kubernetes` 백엔드 로컬 개발 서버는 다음과 같다.

```ts title="in dev/index.js"
// 이 패키지는 `dev` 의존성으로 설치해야 한다
import { createBackend } from '@backstage/backend-defaults';

const backend = createBackend();
// 플러그인을 기본 내보내기로 내보내는 파일의 경로
backend.add(import('../src'));
backend.start();
```

위에서 만든 개발 서버는 기본 의존성 팩토리로 자동 설정된다. 플러그인이 의존하는 서비스 중 일부(예: `rootConfig` 서비스)를 목으로 대체해야 한다면 `mockServices` 팩토리 중 하나를 쓸 수 있다.

```ts title="in dev/index.js"
//...
// 이 패키지는 `devDependencies`로 설치해야 한다
import { mockServices } from '@backstage/backend-test-utils';

const backend = createBackend();
// ...
backend.add(
  mockServices.rootConfig.factory({
    data: {
      // 목으로 쓸 설정 값을 여기에 넣는다
    },
  }),
);
// ...
```

하나 이상의 서비스용 사용자 정의 목 팩토리를 만들고 싶다면 [사용자 정의 서비스 구현](https://backstage.io/docs/backend-system/building-backends/index#custom-service-implementations) 문서와 [코어 서비스 설정](https://backstage.io/docs/backend-system/core-services/index) 페이지를 확인한다.

3. 이제 플러그인 루트 폴더에서 `yarn start`를 실행해 플러그인을 로컬에서 시작할 수 있다.

## 기존 백엔드 시스템 지원 제거하기

위 가이드를 따라 새 백엔드 플러그인을 내보냈다면, 기존 백엔드 플러그인을 사용 중단하고 제거하는 단계는 다음과 같다.

### 기본 내보내기 외의 공개 내보내기를 사용 중단으로 표시하기

먼저 `createRouter`와 `routerOptions`를 사용 중단(deprecated)으로 표시해 사용자에게 새 시스템으로 마이그레이션할 시간과 신호를 준다(한 릴리스에서 사용 중단으로 표시하고 다음 릴리스에서 제거하기를 권장한다).
레거시 내보내기에 `@deprecated` 어노테이션을 붙이면 된다. 플러그인 내부에서는 `createRouter`를 계속 써도 되지만 공개 API로 내보내서는 안 된다. 마이그레이션한 플러그인에서 create router와 상대 경로 import를 재사용한다면, `createRouter` 내보내기가 삭제될 때 내부 코드를 리팩터링해 사용 중단된 import를 없앤다. 마이그레이션한 플러그인에서는 `@backstage/backend-common`과 `@backstage/backend-tasks`를 쓰지 않기를 권장한다. 이 패키지는 레거시 시스템 지원이 끝날 때 함께 삭제된다. 사용 중단된 import 대부분에는 새 백엔드 시스템으로 마이그레이션한 뒤 그것을 쓰지 않는 방법이 안내되어 있다.

```ts title="@backstage/plugin-kubernetes-backend/src/service/router.ts"
import { KubernetesBuilder } from './KubernetesBuilder';

/**
* @public
// highlight-add-next-line
* @deprecated Please migrate to the new backend system.
*/
export interface RouterOptions {
  logger: Logger;
  config: Config;
  catalogApi: CatalogApi;
  clusterSupplier?: KubernetesClustersSupplier;
  discovery: PluginEndpointDiscovery;
}

/**
* @public
// highlight-add-next-line
* @deprecated Please migrate to the new backend system.
*/
export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
  const { router } = await KubernetesBuilder.createBuilder(options)
    .setClusterSupplier(options.clusterSupplier)
    .build();
  return router;
}
```

플러그인에 `api-report.md` 파일이 있다면 그다음에 `yarn build:api-reports`를 실행한다.
API 리포트를 살펴보고 새 백엔드 플러그인 외의 다른 내보내기가 있는지 확인하기를 권장한다. 새 백엔드 시스템의 플러그인은 옵션을 직접 넘기는 방식이 아니라 익스텐션 포인트로 확장하므로, 그런 내보내기도 대부분 사용 중단으로 표시해야 할 것이다. 백엔드 플러그인과 함께 쓰는 빌더나 헬퍼 메서드는 그 플러그인 전용 라이브러리 패키지(예: `plugin-kubernetes-backend-node` 패키지)로 옮겨야 한다. 자세한 내용은 [패키지 역할](https://backstage.io/docs/tooling/cli/build-system/#package-roles) 문서를 참고한다.

사용 중단된 항목을 제거하고 나면 `index.ts`에는 기본 내보내기만 남아야 한다.

```ts title="@backstage/plugin-kubernetes-backend/src/index.ts"
export { kubernetesPlugin as default } from './plugin';
```

### `/alpha` 하위 경로가 있으면 사용 중단으로 표시하기

예전에 `alpha` 내보내기로 새 백엔드 시스템을 지원했다면, alpha 내보내기를 사용 중단으로 표시하고 `index.ts`에서 다시 내보낸다.

```ts title="@backstage/<plugin-name>-backend/src/alpha.ts"
/**
* @alpha
// highlight-add-next-line
* @deprecated Please import from the root path instead.
*/
export default createPlugin({
  //...
});
```
