---
title: 쿠버네티스 인증 전략
slug: docs/features/kubernetes/authentication-strategies
description: 쿠버네티스 플러그인의 인증 전략
sidebar:
  label: 인증 전략
---

쿠버네티스 인증 전략(auth strategy)은 쿠버네티스 클러스터에 인증하기 위해 **서버 측**에서 실행하는 인증 단계를 지정한다.
또한 **클라이언트 측 인증 프로바이더**가 필요로 할 때 쿠버네티스 클러스터의 어떤 인증 메타데이터를
프론트엔드에 반환할지도 정의한다.

## 배경

Backstage에는 쿠버네티스 클러스터 인증 과정을 쉽게 해 주는 [쿠버네티스 인증 프로바이더](./authentication.md)가
기본으로 몇 가지 들어 있다. 다음과 같은 것이 있다.

- `localKubectlProxy`나 `serviceAccount` 같은 `Server Side Providers`. Backstage 사용자와 플러그인이
  같은 쿠버네티스 권한 집합을 공유하고 부여받는다.
- `aks`나 `oidc` 같은 `Client Side Providers`. 사용자가 클러스터에 인증하며, 그 사용자에게 부여된
  쿠버네티스 권한만 얻는다.

`Server Side Providers`와 `Client Side Providers`가 따로 있지만, 클러스터에 인증하려면 양쪽 모두에 코드가 필요하다. 한쪽이
대부분의 일을 할 수는 있지만, 일반적으로 쿠버네티스 클러스터 인증 단계가 항상 서버 측이나 클라이언트 측 한쪽에서만 실행되지는 않는다.
쿠버네티스 인증 흐름에 따라 인증 과정을 클라이언트 측 단계**와** 서버 측 단계로 나눠야 할 수도 있다.

## AuthenticationStrategy 인터페이스

[`AuthenticationStrategy`][2] 인터페이스는 쿠버네티스 클러스터에 인증하기 위해 **서버 측**에서 실행하는 단계를 정의한다. 이는 **클라이언트 측**의 해당 단계를 정의하는 [`KubernetesAuthProvider`](https://github.com/backstage/backstage/blob/57397e7d6d2d725712c439f4ab93f2ac6aa27bf8/plugins/kubernetes-react/src/kubernetes-auth-provider/types.ts#L21) 인터페이스와 비슷하다.

```ts title="plugins/kubernetes-node/src/types/types.ts"
export interface AuthenticationStrategy {
  getCredential(
    clusterDetails: ClusterDetails,
    authConfig: KubernetesRequestAuth,
  ): Promise<KubernetesCredential>;

  presentAuthMetadata(authMetadata: AuthMetadata): AuthMetadata;

  validateCluster(authMetadata: AuthMetadata): Error[];
}
```

`AuthenticationStrategy` 인터페이스는 다음 시그니처를 정의한다.

- `getCredential`: 쿠버네티스 클러스터에 인증하기 위해 서버 측에서 필요한 단계를 실행한다. `clusterDetails` 파라미터로 클러스터 정보를, `authConfig` 파라미터로 클라이언트 측에서 제공한 인증 데이터를 받는다.
- `presentAuthMetadata`: 쿠버네티스 클러스터 설정에는 ([AWS 클러스터](authentication.md#aws)처럼) 특정 인증 흐름에 해당하는 추가 메타데이터가 들어갈 수 있다. `presentAuthMetadata` 메서드는 그 메타데이터를 받아, 클라이언트 측 인증 과정에서 프론트엔드에 필요할 수 있는 정보를 걸러 내거나 추가한다. 프론트엔드는 [`/clusters` 엔드포인트](https://github.com/backstage/backstage/blob/57397e7d6d2d725712c439f4ab93f2ac6aa27bf8/plugins/kubernetes-backend/src/service/KubernetesBuilder.ts#L379)로 이 정보를 받는다.
- `validateCluster`: 메타데이터가 유효하지 않은 클러스터를 전략이 거부할 수 있게 한다. 현재 이 메서드는 app-config에서 클러스터를 [읽을](https://github.com/backstage/backstage/blob/57397e7d6d2d725712c439f4ab93f2ac6aa27bf8/plugins/kubernetes-backend/src/cluster-locator/ConfigClusterLocator.ts#L96) 때만 호출된다.

### KubernetesCredential 타입

짚어 둘 점은 `AuthenticationStrategy`의 `getCredential` 메서드가 쿠버네티스 클러스터에 인증하는 방법 하나를 나타내는 [`KubernetesCredential`](https://github.com/backstage/backstage/blob/0226d424f5a3104239eb9e1eaa9f0cbf29cc1f1c/plugins/kubernetes-node/src/types/types.ts#L140) 오브젝트를 반환한다는 것이다. 이 값은 다음 중 하나다.

- 베어러 토큰
- x509 클라이언트 인증서와 키
- 익명 인증

```ts title="plugins/kubernetes-node/src/types/types.ts"
export type KubernetesCredential =
  | { type: 'bearer token'; token: string }
  | { type: 'x509 client certificate'; cert: string; key: string }
  | { type: 'anonymous' };
```

## AuthenticationStrategy 예시

### AksStrategy

일부 쿠버네티스 인증 전략은 꽤 단순하다. 인증 과정을 클라이언트 측에서 `KubernetesAuthProvider`가 이미 실행했기 때문이다.
그래서 [`AksStrategy`](https://github.com/backstage/backstage/blob/57397e7d6d2d725712c439f4ab93f2ac6aa27bf8/plugins/kubernetes-backend/src/auth/AksStrategy.ts#L28)나 [`GoogleStrategy`](https://github.com/backstage/backstage/blob/57397e7d6d2d725712c439f4ab93f2ac6aa27bf8/plugins/kubernetes-backend/src/auth/GoogleStrategy.ts#L29C14-L29C28) 같은 인증 전략은 해당 `KubernetesAuthProvider`가 클라이언트 측에서 반환한 정보를 매핑하기만 한다.

```ts title="plugins/kubernetes-backend/src/auth/AksStrategy.ts"
export class AksStrategy implements AuthenticationStrategy {
  public async getCredential(
    _: ClusterDetails,
    requestAuth: KubernetesRequestAuth,
  ): Promise<KubernetesCredential> {
    const token = requestAuth.aks;
    return token
      ? { type: 'bearer token', token: token as string }
      : { type: 'anonymous' };
  }

  public validateCluster(): Error[] {
    return [];
  }

  public presentAuthMetadata(_authMetadata: AuthMetadata): AuthMetadata {
    return {};
  }
}
```

`AksStrategy`는 꽤 단순하다. [`AksKubernetesAuthProvider.ts`](https://github.com/backstage/backstage/blob/f0ffd38136163edd75ae340e5653cf6b349dcbc1/plugins/kubernetes-react/src/kubernetes-auth-provider/AksKubernetesAuthProvider.ts#L21)가 클라이언트 측 인증 흐름에서 얻은 토큰을 매핑하기만 한다.

### AwsIamStrategy

또 다른 AuthenticationStrategy로 [`AwsIamStrategy`][3]가 있다. 쿠버네티스 토큰을 얻으려고 AWS API 몇 가지를 호출하므로 `AksStrategy`보다 복잡하다.

```ts title="plugins/kubernetes-backend/src/auth/AwsIamStrategy.ts"
export class AwsIamStrategy implements AuthenticationStrategy {
  // ... 코드 ...

  public async getCredential(
    clusterDetails: ClusterDetails,
  ): Promise<KubernetesCredential> {
    return {
      type: 'bearer token',
      token: await this.getBearerToken(
        clusterDetails.authMetadata[ANNOTATION_KUBERNETES_AWS_CLUSTER_ID] ??
          clusterDetails.name,
        clusterDetails.authMetadata[ANNOTATION_KUBERNETES_AWS_ASSUME_ROLE],
        clusterDetails.authMetadata[ANNOTATION_KUBERNETES_AWS_EXTERNAL_ID],
      ),
    };
  }

  private async getBearerToken(
    clusterId: string,
    assumeRole?: string,
    externalId?: string,
  ): Promise<string> {
    // ... 코드 ...

    const request = await signer.presign(
      {
        headers: {
          host: `sts.${region}.amazonaws.com`,
          'x-k8s-aws-id': clusterId,
        },
        hostname: `sts.${region}.amazonaws.com`,
        method: 'GET',
        path: '/',
        protocol: 'https:',
        query: {
          Action: 'GetCallerIdentity',
          Version: '2011-06-15',
        },
      },
      { expiresIn: 0 },
    );

    // ... 코드 ...
  }

  public presentAuthMetadata(_authMetadata: AuthMetadata): AuthMetadata {
    return {};
  }
  public validateCluster(): Error[] {
    return [];
  }
}
```

## 사용자 정의 AuthStrategy

Backstage가 기본으로 지원하지 않는 방식으로 쿠버네티스 클러스터에 인증해야 할 때가 있다. 통합 담당자는 `KubernetesBuilder`의 [`addAuthStrategy`](https://github.com/backstage/backstage/blob/57397e7d6d2d725712c439f4ab93f2ac6aa27bf8/plugins/kubernetes-backend/src/service/KubernetesBuilder.ts#L211) 메서드나 [AuthStrategyExtensionPoint](https://github.com/backstage/backstage/blob/57397e7d6d2d725712c439f4ab93f2ac6aa27bf8/plugins/kubernetes-backend/src/plugin.ts#L112)로 자체 쿠버네티스 인증 전략을 추가할 수 있다. 이어지는 섹션에서는 쿠버네티스 클러스터용 인증 서비스인 [Pinniped][1]를 위한 새 AuthStrategy를 소개한다.

### 백엔드 시스템에서 사용자 정의 Pinniped 인증 전략 만들기

새 AuthStrategy를 추가하려면 Kubernetes-Backend 플러그인을 확장하는 새 Pinniped [백엔드 모듈](../../backend-system/building-plugins-and-modules/01-index.md#modules)을 만들어야 한다. Pinniped 모듈은 Kubernetes-Backend 플러그인이 등록한 [익스텐션 포인트](../../backend-system/architecture/05-extension-points.md)로 플러그인과 상호 작용한다. Kubernetes-Backend 플러그인은 `kubernetesObjectsProvider`, `kubernetesClusterSupplier`, `kubernetesFetcher`, `kubernetesServiceLocator`, `kubernetesAuthStrategy` 같은 여러 익스텐션 포인트를 [등록한다](https://github.com/backstage/backstage/blob/ebe7afad9d19f279469168ca0d4feceb92c1ad36/plugins/kubernetes-backend/src/plugin.ts#L155).

이 가이드는 [쿠버네티스 플러그인](./installation.md)을 이미 설치했다고 가정한다.

백엔드 모듈을 만들려면 `yarn new`를 실행하고 `backend-module`을 선택한다. 그런 다음 다음과 같이 입력한다.

```text
? What do you want to create? backend-module - A new backend module
? Enter the ID of the plugin [required] kubernetes
? Enter the ID of the module [required] pinniped
```

그러면 `plugins/kubernetes-backend-module-pinniped`에 새 패키지가 생긴다. `@backstage/plugin-kubernetes-node`와 `@backstage/plugin-kubernetes-common` 의존성도 필요하다. `@backstage/plugin-kubernetes-node`에는 [kubernetesAuthStrategyExtensionPoint](https://github.com/backstage/backstage/blob/ebe7afad9d19f279469168ca0d4feceb92c1ad36/plugins/kubernetes-node/src/extensions.ts#L77)와 [Pinniped Helper](https://github.com/backstage/backstage/blob/ebe7afad9d19f279469168ca0d4feceb92c1ad36/plugins/kubernetes-node/src/auth/PinnipedHelper.ts#L53) 클래스가 들어 있다.

```bash title="From your Backstage root directory"
yarn --cwd plugins/kubernetes-backend-module-pinniped add @backstage/plugin-kubernetes-node
yarn --cwd plugins/kubernetes-backend-module-pinniped add @backstage/plugin-kubernetes-common
```

`AuthenticationStrategy` 인터페이스를 구현할 Pinniped 인증 전략을 담을 새 파일을 만들자.

```ts title="plugins/kubernetes-backend-module-pinniped/src/PinnipedStrategy.ts"
import { KubernetesRequestAuth } from '@backstage/plugin-kubernetes-common';
import { LoggerService } from '@backstage/backend-plugin-api';
import {
  AuthMetadata,
  AuthenticationStrategy,
  ClusterDetails,
  KubernetesCredential,
  PinnipedClientCerts,
  PinnipedHelper,
  PinnipedParameters,
} from '@backstage/plugin-kubernetes-node';
import { JsonObject } from '@backstage/types';

export class PinnipedStrategy implements AuthenticationStrategy {
  private pinnipedHelper: PinnipedHelper;

  constructor(private readonly logger: LoggerService) {
    this.pinnipedHelper = new PinnipedHelper(logger);
  }

  public async getCredential(
    clusterDetails: ClusterDetails,
    requestAuth: KubernetesRequestAuth,
  ): Promise<KubernetesCredential> {
    const params: PinnipedParameters = {
      token:
        ((requestAuth.pinniped as JsonObject)?.clusteridtoken as string) || '',
      authenticator: {
        apiGroup: 'authentication.concierge.pinniped.dev',
        kind: 'JWTAuthenticator',
        name: 'supervisor',
      },
      tokenCredentialRequest: {
        apiGroup: 'login.concierge.pinniped.dev/v1alpha1',
      },
    };

    const x509Data: PinnipedClientCerts =
      await this.pinnipedHelper.tokenCredentialRequest(clusterDetails, params);
    return {
      type: 'x509 client certificate',
      cert: x509Data.cert,
      key: x509Data.key,
    };
  }

  public validateCluster(): Error[] {
    return [];
  }

  presentAuthMetadata: (authMetadata: AuthMetadata): AuthMetadata => {
    return {
      audience: authMetadata['kubernetes.io/x-pinniped-audience'],
    };
  },
}
```

`PinnipedStrategy`는 `AuthenticationStrategy` 인터페이스를 구현한다. `PinnipedHelper` 클래스를 사용해 (사용자 정의 Pinniped 클라이언트 측 `KubernetesAuthProvider`가 만든) `clusterIdToken`을 x509 인증서로 교환하며, 이 인증서로 쿠버네티스 클러스터를 사용할 수 있다. 또한 `presentAuthMetadata`로 audience 값을 프론트엔드에 반환한다.

> PinnipedHelper 클래스는 토큰 교환만 도와준다. 캐시 계층은 제공하지 않으므로 필요하면 전략에서 직접 도입할 수 있다.

마지막으로 `kubernetesAuthStrategyExtensionPoint`를 사용해 새 PinnipedStrategy를 등록할 수 있다.

```ts title="plugins/kubernetes-backend-module-pinniped/src/module.ts"
import {
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { kubernetesAuthStrategyExtensionPoint } from '@backstage/plugin-kubernetes-node';
import { PinnipedStrategy } from './PinnipedStrategy';

export const kubernetesModulePinniped = createBackendModule({
  pluginId: 'kubernetes',
  moduleId: 'pinniped',
  register(reg) {
    reg.registerInit({
      deps: {
        logger: coreServices.logger,
        authStrategy: kubernetesAuthStrategyExtensionPoint,
      },
      async init({ logger, authStrategy }) {
        authStrategy.addAuthStrategy('pinniped', new PinnipedStrategy(logger));
      },
    });
  },
});
```

### 기존 백엔드 시스템에서 사용자 정의 Pinniped 인증 전략 만들기

새 AuthStrategy를 추가하려면 `KubernetesBuilder`의 [`addAuthStrategy`](https://github.com/backstage/backstage/blob/57397e7d6d2d725712c439f4ab93f2ac6aa27bf8/plugins/kubernetes-backend/src/service/KubernetesBuilder.ts#L211) 메서드를 쓸 수 있다.
앞 섹션에서 만든 `PinnipedStrategy`를 재사용한다. [쿠버네티스 백엔드 플러그인](./installation.md#adding-kubernetes-backend-plugin)을 설정할 때 다음과 같이 새 전략을 추가할 수 있다.

```ts title="packages/backend/src/plugins/kubernetes.ts"
import { KubernetesBuilder } from '@backstage/plugin-kubernetes-backend';
import { Router } from 'express';
import { PluginEnvironment } from '../types';
import { CatalogClient } from '@backstage/catalog-client';
import { AuthenticationStrategy } from '@backstage/plugin-kubernetes-node';
import { PinnipedStrategy } from '@internal/plugin-kubernetes-backend-module-pinniped';

export default async function createPlugin(
  env: PluginEnvironment,
): Promise<Router> {
  const catalogApi = new CatalogClient({ discoveryApi: env.discovery });
  const pinnipedStrategy: AuthenticationStrategy = new PinnipedStrategy(
    env.logger,
  );
  const { router } = await KubernetesBuilder.createBuilder({
    logger: env.logger,
    config: env.config,
    catalogApi,
    permissions: env.permissions,
  })
    .addAuthStrategy('pinniped', pinnipedStrategy)
    .build();
  return router;
}
```

[1]: https://pinniped.dev
[2]: https://github.com/backstage/backstage/blob/57397e7d6d2d725712c439f4ab93f2ac6aa27bf8/plugins/kubernetes-node/src/types/types.ts#L149
[3]: https://github.com/backstage/backstage/blob/f0ffd38136163edd75ae340e5653cf6b349dcbc1/plugins/kubernetes-backend/src/auth/AwsIamStrategy.ts#L52C40-L52C62
