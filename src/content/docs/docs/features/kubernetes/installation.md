---
title: 설치
description: Backstage에 Kubernetes 플러그인 설치하기
---

Kubernetes 기능은 Backstage 플러그인이며, 소프트웨어 카탈로그에서 엔티티를 볼 때
탭으로 나타난다.

아직 Backstage를 설정하지 않았다면 [시작하기](../../getting-started/index.md) 가이드를 읽는다.

## Kubernetes 프론트엔드 플러그인 추가하기

먼저 Backstage 애플리케이션에 Kubernetes 프론트엔드 플러그인을 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/app add @backstage/plugin-kubernetes
```

설치하면 기본 기능 디스커버리(discovery)를 통해 앱에서 플러그인을 바로 사용할 수 있다. 플러그인은 쿠버네티스 리소스가 연결된 엔티티의 엔티티 페이지에 "Kubernetes" 탭을 추가한다. 자세한 내용과 다른 설치 방법은 [플러그인 설치하기](../../frontend-system/building-apps/05-installing-plugins.md)를 참고한다.

Kubernetes 탭은 엔티티 어노테이션을 기준으로 쿠버네티스 데이터가 있는 엔티티에 기본으로 나타난다. 탭의 엔티티 필터는 `app-config.yaml`에서 바꿀 수 있다.

```yaml title="app-config.yaml"
app:
  extensions:
    - entity-content:kubernetes/kubernetes:
        config:
          filter:
            metadata.annotations.backstage.io/kubernetes-id:
              $exists: true
```

끝났다! 하지만 프론트엔드가 동작하려면 Kubernetes 백엔드 플러그인이 필요하다.

<a id="adding-kubernetes-backend-plugin"></a>

## Kubernetes 백엔드 플러그인 추가하기

먼저 백엔드 패키지를 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-kubernetes-backend
```

그런 다음 백엔드 `index.ts` 파일에 추가한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

/* highlight-add-start */
backend.add(import('@backstage/plugin-kubernetes-backend'));
/* highlight-add-end */

backend.start();
```

끝났다! 이제 Backstage 앱에 Kubernetes 프론트엔드와 백엔드가 추가되었다.

<a id="custom-cluster-discovery"></a>

### 사용자 정의 클러스터 디스커버리

기존
[클러스터 로케이터](https://backstage.io/docs/features/kubernetes/configuration#clusterlocatormethods)가
유스케이스에 맞지 않으면 사용자 정의
[KubernetesClustersSupplier](https://backstage.io/api/stable/interfaces/_backstage_plugin-kubernetes-node.KubernetesClustersSupplier.html)를
구현할 수 있다.

다음은 아주 단순화한 예시다.

```ts title="packages/backend/src/index.ts"
import { createBackend } from '@backstage/backend-defaults';
import { createBackendModule } from '@backstage/backend-plugin-api';
import { Duration } from 'luxon';
import {
  ClusterDetails,
  KubernetesClustersSupplier,
  kubernetesClusterSupplierExtensionPoint,
  kubernetesServiceLocatorExtensionPoint,
} from '@backstage/plugin-kubernetes-node';

export class CustomClustersSupplier implements KubernetesClustersSupplier {
  constructor(private clusterDetails: ClusterDetails[] = []) {}

  static create(refreshInterval: Duration) {
    const clusterSupplier = new CustomClustersSupplier();
    // 갱신을 설정한다. 예를 들어 다음 파일을 복사해 쓴다: https://github.com/backstage/backstage/blob/master/plugins/kubernetes-backend/src/service/runPeriodically.ts
    runPeriodically(
      () => clusterSupplier.refreshClusters(),
      refreshInterval.toMillis(),
    );
    return clusterSupplier;
  }

  async refreshClusters(): Promise<void> {
    this.clusterDetails = []; // 어딘가에서 가져온다
  }

  async getClusters(): Promise<ClusterDetails[]> {
    return this.clusterDetails;
  }
}

const backend = createBackend();

export const kubernetesModuleCustomClusterDiscovery = createBackendModule({
  pluginId: 'kubernetes',
  moduleId: 'custom-cluster-discovery',
  register(env) {
    env.registerInit({
      deps: {
        clusterSupplier: kubernetesClusterSupplierExtensionPoint,
        serviceLocator: kubernetesServiceLocatorExtensionPoint,
      },
      async init({ clusterSupplier, serviceLocator }) {
        // 내부 의존성을 간단히 교체한다
        clusterSupplier.addClusterSupplier(
          CustomClustersSupplier.create(Duration.fromObject({ minutes: 60 })),
        );

        // 필요하면 익스텐션 포인트의 기본 구현 일부에
        // 접근할 수도 있다:
        serviceLocator.addServiceLocator(
          async ({ getDefault, clusterSupplier }) => {
            // 기본 서비스 로케이터에 접근한다:
            const defaultImplementation = await getDefault();

            // clusterSupplier 의존성으로 직접 만든다:
            return new MyNewServiceLocator({ clusterSupplier });
          },
        );
      },
    });
  },
});

// 다른 플러그인...
backend.add(import('@backstage/plugin-kubernetes-backend'));
backend.add(kubernetesModuleCustomClusterDiscovery);

backend.start();
```

:::note

이 예시는 `@backstage/plugin-kubernetes-node`와 `luxon` 패키지의 항목을 사용한다. 예시를 그대로 동작시키려면 이 패키지를 추가해야 한다.

:::

## 설정

코드에 플러그인을 설치한 다음에는
[플러그인을 설정해야 한다](configuration.md).

## 문제 해결

코드에 플러그인을 설치한 뒤 쿠버네티스 정보가 나타나지 않으면
[문제를 해결해야 한다](troubleshooting.md).
