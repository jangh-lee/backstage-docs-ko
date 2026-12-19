---
title: Kubernetes 백엔드 프록시 엔드포인트
description: Backstage 플러그인에서 쿠버네티스 API와 상호작용하기
sidebar:
  label: 프록시
---

쿠버네티스 데이터를 바탕으로 개발자 포털 경험을 만들고 싶은
[기여자](https://backstage.io/docs/references/glossary#contributor)는(예: 기존
Kubernetes 플러그인의 기본 동작을 넘어
[사용자 정의 리소스](https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/)와
상호작용하려는 경우) Kubernetes 백엔드 플러그인의 프록시 엔드포인트를 활용해
[REST API](https://kubernetes.io/docs/reference/using-api/api-concepts/)에 임의의 요청을
보낼 수 있다.

다음은 `KubernetesBackendClient` 라이브러리로 네임스페이스를 가져오는 코드 조각이다.

```typescript
import { useApi } from '@backstage/core-plugin-api';
import { kubernetesApiRef } from '@backstage/plugin-kubernetes';

const CLUSTER_NAME = ''; // 알고 있는 클러스터 이름을 쓴다

const kubernetesApi = useApi(kubernetesApiRef);
await kubernetesApi.proxy(CLUSTER_NAME, '/api/v1/namespaces');
```

## 동작 방식

프록시는
[`Backstage-Kubernetes-Cluster`](https://backstage.io/docs/reference/plugin-kubernetes-backend.header_kubernetes_cluster)
헤더를 대상 클러스터의 이름으로 해석한다. 이 이름을 설정된 모든
[클러스터 로케이터](https://backstage.io/docs/features/kubernetes/configuration#clusterlocatormethods)가
반환한 각 클러스터와 비교하고, [`name` 필드](https://backstage.io/docs/features/kubernetes/configuration#clustersname)가
헤더 값과 처음으로 일치하는 클러스터를 대상으로 삼는다.

그런 다음 요청을 그 클러스터로 전달한다.

요청마다 바뀌는 부분은 다음뿐이다.

- 엔드포인트의 기본 URL 접두사를 제거한다.
- `Backstage-Kubernetes-Authorization` 헤더가 요청을 전달할 때 쓰는 `Authorization` 헤더가 된다.
- 호출자의 `Authorization`과 `Cookie` 헤더를 제거하므로, 이 헤더는 대상 클러스터로 절대 전달되지 않는다.

프록시에는 `KubernetesAuthTranslator`를 제공해야 하며, 프록시는 이것으로 기본적으로 모든 요청에 `Auth`를 덧붙인다. 이를 위해 `clusterDetails`에 정의된 `authProvider`를 사용해 `clusterDetails`에 `serviceAccountToken` 필드를 넣는다.

## 인증

프록시는 mTLS를 지원하지 않으므로
[x509 클라이언트 인증서](https://kubernetes.io/docs/reference/access-authn-authz/authentication/#x509-client-certs)
인증 방식을 쓰는 클러스터에 연결하는 데는 사용할 수 없다.\
현재 `/proxy` 구현은 대상 클러스터용
[Bearer 토큰](https://kubernetes.io/docs/reference/access-authn-authz/authentication/#putting-a-bearer-token-in-a-request)을
`Backstage-Kubernetes-Authorization` 헤더로 받는다고 기대한다. 대상 클러스터로 요청을 전달할 때 이 토큰을 `Authorization` 헤더로 사용한다.

## PermissionPolicy로 프록시 엔드포인트 비활성화하기

Kubernetes 플러그인은 권한 프레임워크를 활용해 `proxy` 엔드포인트 사용을 막을 수 있다. 이 통합 덕분에 관리자는 잘 정의된 PermissionPolicy로 엔드포인트 사용을 완전히 제한할 수 있다. 클러스터가 인가할 유효한 ID 토큰이 붙어 있어도 `proxy` 엔드포인트가 403 오류를 반환할 수 있으므로, 통합 담당자는 Backstage가 원치 않는 상대를 대신해 쿠버네티스 클러스터에 접근하지 않는다고 확신할 수 있다.

이 기능은 Backstage 인스턴스에서 [권한 프레임워크](https://backstage.io/docs/permissions/getting-started)를 활성화했다고 가정한다.

다음과 같은 정책 예시는

```typescript
import {
  AuthorizeResult,
  PolicyDecision,
} from '@backstage/plugin-permission-common';
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';

class KubernetesDenyAllProxyEndpointPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    if (request.permission.name === 'kubernetes.proxy') {
      return {
        result: AuthorizeResult.DENY,
      };
    }
    return { result: AuthorizeResult.ALLOW };
  }
}
```

권한 프레임워크를 활용해 다음 응답을 반환한다.

```json
{
  "error": {
    "name": "NotAllowedError"
  }
}
```

클러스터가 인가할 유효한 ID 토큰이 붙어 있어도 마찬가지다.

## 그 밖의 알려진 제약

[Backstage 1.9](../../releases/v1.9.0-changelog.md)에서 릴리스된 프록시에는
알려진 버그가 있다.

- [#15901](https://github.com/backstage/backstage/issues/15901) - 다른 로케이터가 찾은
  클러스터와 이름이 같은 클러스터를 안정적으로 대상으로 삼지 못한다.
