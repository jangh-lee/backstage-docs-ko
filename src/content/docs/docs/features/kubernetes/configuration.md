---
title: Kubernetes 통합 설정
description: 엔티티의 오브젝트를 보여 주도록 Backstage의 Kubernetes 통합 설정하기
sidebar:
  label: 설정
---

Backstage Kubernetes 통합 설정은 두 단계로 이루어진다.

1. 백엔드가 쿠버네티스 클러스터에서 오브젝트를 수집하도록 활성화한다.
2. 쿠버네티스 오브젝트를 카탈로그 엔티티에 보여 준다.

<a id="configuring-kubernetes-clusters"></a>

## 쿠버네티스 클러스터 설정

다음은 `app-config.yaml`의 전체 예시 항목이다.

```yaml
kubernetes:
  frontend:
    podDelete:
      enabled: true
  serviceLocatorMethod:
    type: 'multiTenant'
  clusterLocatorMethods:
    - type: 'config'
      clusters:
        - url: http://127.0.0.1:9999
          name: minikube
          authProvider: 'serviceAccount'
          skipTLSVerify: false
          skipMetricsLookup: true
          serviceAccountToken: ${K8S_MINIKUBE_TOKEN}
          dashboardUrl: http://127.0.0.1:64713 # 다음 명령을 실행해 복사한 URL: minikube service kubernetes-dashboard -n kubernetes-dashboard
          dashboardApp: standard
          caData: ${K8S_CONFIG_CA_DATA}
          caFile: '' # CA 파일의 로컬 경로
          customResources:
            - group: 'argoproj.io'
              apiVersion: 'v1alpha1'
              plural: 'rollouts'
        - url: http://127.0.0.2:9999
          name: aws-cluster-1
          title: 'My AWS Cluster Number One'
          authProvider: 'aws'
    - type: 'gke'
      projectId: 'gke-clusters'
      region: 'europe-west1'
      skipTLSVerify: true
      skipMetricsLookup: true
      exposeDashboard: true
```

### `frontend` (선택)

일부 프론트엔드 기능을 설정하는 배열이다.

유효한 값은 다음과 같다.

- `podDelete`

#### `podDelete` (선택)

컨테이너 패널에 있는 파드 삭제 버튼의 동작을 설정한다.

유효한 설정은 다음과 같다.

- `enabled`

##### `enabled`

이 기능을 보여 줄지 정하는 설정이다.

유효한 값은 다음과 같다.

- `true`
- `false`

기본값은 `false`다.

#### 국제화

일부 컴포넌트의 텍스트를 바꾸거나 번역하려면 다음 방법을 쓴다.

```js
import { createTranslationMessages } from '@backstage/core-plugin-api/alpha';
import { kubernetesReactTranslationRef } from '@backstage/plugin-kubernetes-react/alpha';
import { kubernetesTranslationRef } from '@backstage/plugin-kubernetes/alpha';
import { kubernetesClusterTranslationRef } from '@backstage/plugin-kubernetes-cluster/alpha';

const app = createApp({
  __experimentalTranslations: {
    resources: [
      createTranslationMessages({
        ref: kubernetesReactTranslationRef,
        messages: {
          "podDrawer.buttons.delete": 'Restart Pod'
        }
      }),
      createTranslationMessages({
        ref: kubernetesTranslationRef,
        messages: {
          'kubernetesContentPage.permissionAlert.title': 'Insufficient permissions',
          'kubernetesContentPage.permissionAlert.message': 'You do not have permissions to view Kubernetes objects.',
        },
      }),
      createTranslationMessages({
        ref: kubernetesClusterTranslationRef,
        messages: {
          'kubernetesClusterContentPage.permissionAlert.title': 'Insufficient permissions',
          'kubernetesClusterContentPage.permissionAlert.message': 'You do not have permissions to view Kubernetes objects.',
        },
      }),
    ]
  },
  ...
```

### `serviceLocatorMethod`

컴포넌트가 어느 클러스터에서 실행 중인지 판단하는 방법을 설정한다.

유효한 값은 다음과 같다.

- `multiTenant` - 모든 컴포넌트가 지정한 모든 클러스터에서 실행된다고
  가정한다.

- `singleTenant` - 현재 컴포넌트가 지정한 클러스터 중 한 클러스터에서 실행된다고 가정한다.

- `catalogRelation` - 현재 컴포넌트가 자신이 의존하는 모든 클러스터에서만 실행된다고 가정한다.

### `clusterLocatorContinueOnError` (선택)

하나 이상의 클러스터 로케이터가 실패했을 때 Kubernetes 백엔드가 클러스터를
계속 반환할지 정한다. `true`로 두면 개별 로케이터의 오류는 로그로 남기고,
성공한 나머지 로케이터의 클러스터는 그대로 반환한다. `false`(기본값)로 두면
로케이터 하나만 실패해도 클러스터 목록 요청 전체가 실패한다.

클러스터 로케이터를 여러 개 설정했고, 한 소스의 문제(예: GKE 프로젝트 하나의
권한 오류)가 다른 모든 클러스터를 막지 않게 하고 싶을 때 유용하다.

```yaml
kubernetes:
  clusterLocatorContinueOnError: true
```

기본값은 `false`다.

### `clusterLocatorMethods`

클러스터 설정을 어디서 가져올지 정하는 배열이다.

유효한 클러스터 로케이터 방식은 다음과 같다.

- [`catalog`](#catalog)
- [`config`](#config)
- [`gke`](#gke)
- [`localKubectlProxy`](#localkubectlproxy)
- [사용자 정의 `KubernetesClustersSupplier`](#custom-kubernetesclusterssupplier)

#### `catalog`

이 클러스터 로케이터 방식은 카탈로그에서
[유형](https://backstage.io/docs/features/software-catalog/descriptor-format#spectype-required-4)이
`kubernetes-cluster`인
[Resource](https://backstage.io/docs/features/software-catalog/system-model#resource)를
모아 Kubernetes 플러그인의 클러스터로 취급한다. 이 방식으로 리소스를 감지하려면
리소스에 다음
[어노테이션](https://backstage.io/docs/features/software-catalog/descriptor-format#annotations-optional)도
있어야 한다(코드의
[이 부분](https://github.com/backstage/backstage/blob/86baccb2d7d378baed74eaebf017c60b410986e5/plugins/kubernetes-backend/src/cluster-locator/CatalogClusterLocator.ts#L51-L61)
참고).

- [`kubernetes.io/api-server`](https://backstage.io/docs/reference/plugin-kubernetes-common.annotation_kubernetes_api_server/):
  쿠버네티스 컨트롤 플레인의 기본 URL
- [`kubernetes.io/api-server-certificate-authority`](https://backstage.io/docs/reference/plugin-kubernetes-common.annotation_kubernetes_api_server_ca/):
  PEM 형식의 인증 기관 번들을 base64로 인코딩한 값. Backstage는 컨트롤
  플레인이 이 기관이 서명한 인증서를 제시하는지 확인한다.
- [`kubernetes.io/auth-provider`](https://backstage.io/docs/reference/plugin-kubernetes-common.annotation_kubernetes_auth_provider/):
  컨트롤 플레인 인증에 쓸 방식

클러스터 리소스에는 Backstage의 통신 방식을 설정하는 다른 어노테이션도 많이
붙일 수 있다. 자세한 내용은 API 참조 문서의
[이 부분](https://backstage.io/docs/reference/plugin-kubernetes-common#variables)에
정리되어 있다. 다음은 카탈로그에 있는 클러스터 예시를 보여 주는 YAML 조각이다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: Resource
metadata:
  name: my-cluster
  annotations:
    kubernetes.io/api-server: 'https://my-cluster.example.com'
    kubernetes.io/api-server-certificate-authority: # base64로 인코딩한 CA
    kubernetes.io/auth-provider: 'oidc'
    kubernetes.io/oidc-token-provider: 'microsoft'
    kubernetes.io/skip-metrics-lookup: 'true'
spec:
  type: kubernetes-cluster
  owner: user:guest
```

카탈로그 엔티티의 어노테이션에 쿠버네티스 서비스 어카운트 토큰을 저장하는 것은
안전하지 않다(카탈로그 API로 실수로 노출되기 쉽다). 그래서 [`config`](#config)
클러스터 로케이터가 쓰는
[`serviceAccountToken` 필드](#clustersserviceaccounttoken-optional)에 해당하는
어노테이션은 없다. 같은 이유로 카탈로그 클러스터 로케이터는
[`serviceAccount`](#clustersauthprovider) 인증 방식을 지원하지 않으며, 이 방식을
쓰려는 카탈로그 엔티티는 무시한다.

카탈로그 클러스터 로케이터는 카탈로그가 모든 엔티티에 붙이는
`backstage.io/managed-by-location` 어노테이션을 기준으로, 신뢰하는 카탈로그
로케이션의 클러스터만 사용한다.

[`GkeEntityProvider`](https://backstage.io/api/stable/classes/_backstage_plugin-catalog-backend-module-gcp.index.GkeEntityProvider.html)나
[`AwsEKSClusterProcessor`](https://backstage.io/api/stable/classes/_backstage_plugin-catalog-backend-module-aws.index.AwsEKSClusterProcessor.html)가
수집한 클러스터는 항상 신뢰한다. 직접 작성한 카탈로그 파일에 기술한 클러스터라면
그 파일을 읽어 오는 로케이션을 `trustedLocations`에 나열한다. 직접 만든 엔티티
프로바이더나 프로세서에서 온 클러스터도 해당 로케이션을 나열해야 한다. 각 항목은
로케이션과 정확히 일치하거나, `/*`로 끝나거나 `my-provider:*`처럼 로케이션 유형
전체를 가리키면 접두사로 일치한다. 그 밖의 로케이션에서 온 클러스터는 무시하며,
경고에 해당 로케이션 이름이 나온다.

```yaml
kubernetes:
  clusterLocatorMethods:
    - type: catalog
      trustedLocations:
        - 'url:https://github.com/my-org/infra-catalog/*'
```

내용을 직접 관리하는 로케이션만 나열한다. 신뢰하는 로케이션의 파일을 바꿀 수
있는 사람은 누구나 클러스터가 아무 API 서버나 가리키게 할 수 있다.

카탈로그에서 가져온 클러스터의 API 서버 URL은 HTTPS를 써야 하며, 사설·링크 로컬·
루프백·클라우드 메타데이터 주소를 대상으로 해서는 안 된다. 이 검사를 통과하지
못한 엔티티는 무시하고 경고를 로그로 남긴다. 로컬 개발(예: `127.0.0.1`의
minikube)에서는 운영자가 카탈로그 클러스터 로케이터 방식의
`dangerouslyAllowClusterUrls`에 신뢰하는 호스트를 나열해, 그 호스트가 HTTP나
공개되지 않은 주소를 쓰게 할 수 있다. `dangerouslyAllowSkipTLSVerify`는 TLS 검증
생략 어노테이션을 활성화한다.

```yaml
kubernetes:
  clusterLocatorMethods:
    - type: catalog
      dangerouslyAllowClusterUrls:
        - '127.0.0.1'
        - 'localhost'
      # dangerouslyAllowSkipTLSVerify: true
```

`kubernetes.io/skip-tls-verify` 어노테이션은 `dangerouslyAllowSkipTLSVerify`를
활성화하지 않으면 무시된다. 클러스터 인증 메타데이터에는 `kubernetes.io/*`
어노테이션만 전달된다. `serviceAccountToken`과 그 밖의 민감한 키는 카탈로그
엔티티에서 제공할 수 없다.

이 방식은
[`GkeEntityProvider`](https://backstage.io/api/stable/classes/_backstage_plugin-catalog-backend-module-gcp.index.GkeEntityProvider.html)
([설치 문서](https://github.com/backstage/backstage/tree/master/plugins/catalog-backend-module-gcp#installation))나
[`AwsEKSClusterProcessor`](https://backstage.io/api/stable/classes/_backstage_plugin-catalog-backend-module-aws.index.AwsEKSClusterProcessor.html)
같은 수집 절차와 함께 쓰면, Backstage가 추적하는 클러스터 목록을 자동으로 갱신할
수 있어 꽤 유용하다.

이 방식이 동작하려면, 카탈로그의 엔티티 페이지에서 이 `Resource`로 Kubernetes
세부 정보를 보여 주려는 엔티티마다 `dependsOn` 관계를 설정해야 한다. 간단한 예시는 다음과 같다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  annotations:
    backstage.io/kubernetes-id: dice-roller
    backstage.io/kubernetes-namespace: default
  name: dice-roller
  description: It rolls dice
  tags:
    - go
spec:
  type: service
  lifecycle: production
  owner: guest
  dependsOn: ['resource:my-cluster']
```

이 예시는 기본 네임스페이스를 쓴다고 가정한다. 그렇지 않다면 `resource:my-namespace/my-cluster`처럼 네임스페이스를 꼭 포함한다.

#### `config`

이 클러스터 로케이터 방식은 app-config에서 클러스터 정보를 읽는다(아래 참고).

##### `clusters`

`config` 클러스터 로케이터 방식이 쿠버네티스 클라이언트를 만들 때 쓴다.

##### `clusters.\*.url`

쿠버네티스 컨트롤 플레인의 기본 URL이다. `kubectl cluster-info` 명령을 실행했을
때 나오는 "Kubernetes master" 결과에서 찾을 수 있다.

##### `clusters.\*.name`

이 클러스터를 나타내는 이름으로, `clusters` 배열 안에서 고유해야 한다. 사용자는
소프트웨어 카탈로그의 Kubernetes 플러그인에서 이 값을 보게 된다.

##### `clusters.\*.title`

사람이 읽기 쉬운 클러스터 이름이다. 카탈로그에 표시할 때 이 값이 `name` 필드를
대신한다.

##### `clusters.\*.authProvider`

쿠버네티스 클라이언트가 쿠버네티스 클러스터에 인증하는 방법을 정한다. 유효한
값은 다음과 같다.

| 값                     | 설명                                                                                                                                                                                                                                                                                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aks`                  | [Microsoft 인증 프로바이더](https://backstage.io/docs/auth/microsoft/provider)에서 받은 사용자의 AKS 액세스 토큰으로 AKS 클러스터의 쿠버네티스 API에 접근한다.                                                                                                                                                                           |
| `aws`                  | AWS 자격 증명으로 EKS 클러스터의 리소스에 접근한다.                                                                                                                                                                                                                                                                                       |
| `azure`                | [Azure Identity](https://docs.microsoft.com/en-us/azure/active-directory/managed-identities-azure-resources/overview)로 클러스터의 리소스에 접근한다.                                                                                                                                                                                     |
| `google`               | [Google 인증 프로바이더](https://backstage.io/docs/auth/google/provider)에서 받은 사용자의 Google 액세스 토큰으로 GKE 클러스터의 쿠버네티스 API에 접근한다.                                                                                                                                                                              |
| `googleServiceAccount` | Google Cloud 서비스 어카운트 자격 증명으로 클러스터의 리소스에 접근한다.                                                                                                                                                                                                                                                                  |
| `oidc`                 | [OIDC 토큰](https://kubernetes.io/docs/reference/access-authn-authz/authentication/#openid-connect-tokens)으로 쿠버네티스 API에 인증한다. 이 값을 쓸 때는 `oidcTokenProvider` 필드도 설정해야 한다. 클러스터가 OIDC를 지원해야 한다는 점에 유의한다. 이 문서를 쓰는 시점에 AKS 클러스터는 OIDC를 지원하지 않는다.                      |
| `serviceAccount`       | 쿠버네티스 [서비스 어카운트](https://kubernetes.io/docs/reference/access-authn-authz/service-accounts-admin/)로 쿠버네티스 API에 접근한다. 이 값을 쓸 때는 `serviceAccountToken` 필드도 설정하거나, Backstage를 클러스터 안에서 실행해야 한다.                                                                                         |

자세한 설명은 [Kubernetes 인증][4] 절을 참고한다.

##### `clusters.\*.skipTLSVerify`

쿠버네티스 클라이언트가 API 서버가 제시한 TLS 인증서를 검증할지 정한다. 기본값은
`false`다.

##### `clusters.\*.skipMetricsLookup`

쿠버네티스 클라이언트가 API 서버가 반환한 파드의 CPU/메모리 리소스 메트릭을
조회할지 정한다. 기본값은 `false`다.

<a id="clustersserviceaccounttoken-optional"></a>

##### `clusters.\*.serviceAccountToken` (선택)

`serviceAccount` 인증 프로바이더를 쓸 때 사용할 서비스 어카운트 토큰이다.
효과적인 자격 증명 교체 절차를 갖추었거나, 쿠버네티스 클러스터 하나에서
Backstage와 모든 서비스를 함께 실행하는 경우가 아니라면 이 인증 프로바이더는
프로덕션에 적합하지 않을 가능성이 높다.

네임스페이스 `NAMESPACE`에 `SERVICE_ACCOUNT_NAME`이라는 서비스 어카운트를 이미
만들었고 충분한 [권한](#role-based-access-control)이 있다고 가정할 때, 이
프로바이더에 쓸 장기 서비스 어카운트 토큰을 얻는 절차 예시는 다음과 같다.

- [1.24 이전](https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.24.md#no-really-you-must-read-this-before-you-upgrade-1) 쿠버네티스 버전에서는
  다음 명령으로 서비스 어카운트의 (자동 생성된) 토큰을 얻을 수 있었다.

  ```sh
  kubectl -n <NAMESPACE> get secret $(kubectl -n <NAMESPACE> get sa <SERVICE_ACCOUNT_NAME> -o=json \
  | jq -r '.secrets[0].name') -o=json \
  | jq -r '.data["token"]' \
  | base64 --decode
  ```

- 쿠버네티스 1.24 이상에서는 [이 가이드](https://kubernetes.io/docs/concepts/configuration/secret/#service-account-token-secrets)에서
  설명한 대로 시크릿을 만들어 장기 토큰을 얻을 수 있다.

  ```sh
  kubectl apply -f - <<EOF
  apiVersion: v1
  kind: Secret
  metadata:
    name: <SECRET_NAME>
    namespace: <NAMESPACE>
    annotations:
      kubernetes.io/service-account.name: <SERVICE_ACCOUNT_NAME>
  type: kubernetes.io/service-account-token
  EOF
  ```

  토큰 컨트롤러가 토큰을 채울 때까지 기다린 다음 다음 명령으로 가져온다.

  ```sh
  kubectl -n <NAMESPACE> get secret <SECRET_NAME> -o go-template='{{.data.token | base64decode}}'
  ```

클러스터에 `authProvider: serviceAccount`가 있고 `serviceAccountToken` 필드를
생략하면, Backstage는 설정한 URL과 인증서 데이터를 무시하고
[이 예시](https://github.com/kubernetes-client/javascript/blob/master/examples/in-cluster.js)처럼
클러스터 내부 클라이언트로 쿠버네티스 API에 접근하려 한다.

##### `clusters.\*.assumeRole` (선택)

`aws` 인증 프로바이더를 쓸 때 맡을(assume) IAM 역할 ARN이다. 클러스터마다 다른
역할을 쓸 수 있다. 클러스터의 `authMetadata`에 `kubernetes.io/aws-assume-role`을
설정하는 것과 같다. 둘 다 설정하면 `authMetadata` 값이 우선한다.

##### `clusters.\*.externalId` (선택)

IAM 역할의 신뢰 정책이 요구할 때, 역할을 맡으면서 제공할 외부 ID다. 이 값은
비밀값으로 취급하며, 클러스터의 `authMetadata`에 `kubernetes.io/aws-external-id`를
설정하는 것과 같다. 둘 다 설정하면 `authMetadata` 값이 우선한다.

##### `clusters.\*.oidcTokenProvider` (선택)

`oidc` 인증 프로바이더를 쓸 때 사용하는 필드다. 설정한
[Backstage 인증 프로바이더](https://backstage.io/docs/auth/)의 ID 토큰으로
클러스터에 인증한다. 이것이 동작하려면 선택한 `oidcTokenProvider`를 `auth` 아래에
올바르게 설정해야 한다.

```yaml
kubernetes:
  clusterLocatorMethods:
    - type: 'config'
      clusters:
        - name: test-cluster
          url: http://localhost:8080
          authProvider: oidc
          oidcTokenProvider: okta # 이 값은 auth.providers 아래 설정과 일치해야 한다
auth:
  providers:
    okta:
      development:
        clientId: ${AUTH_OKTA_CLIENT_ID}
        clientSecret: ${AUTH_OKTA_CLIENT_SECRET}
        audience: ${AUTH_OKTA_AUDIENCE}
```

프론트엔드는 다음 값을 기본으로 지원한다. `gitlab`(인증 프로바이더가 `clientId`를
쓰는 애플리케이션에 `openid` 스코프를 부여해야 한다), `google`, `microsoft`,
`okta`, `onelogin`.

`oidcTokenProvider`는 토큰 발급자일 뿐이라는 점에 유의한다. OIDC를 활성화한
클러스터라면 이 중 어느 것이든 쓸 수 있다. 예를 들어 EKS 클러스터의 발급자로
`microsoft`를 쓸 수도 있다.

##### `clusters.\*.dashboardUrl` (선택)

이 클러스터를 관리하는 쿠버네티스 대시보드 링크를 지정한다.

쿠버네티스 리소스 링크를 올바른 형식으로 만들려면 `dashboardApp` 속성으로
대시보드에 쓰는 앱을 지정해야 한다는 점에 유의한다. 지정하지 않으면 표준
대시보드를 실행한다고 가정한다.

또한 GKE처럼 일부 대시보드에서는 이 속성이 선택 사항이며, 대신
`dashboardParameters` 옵션에 추가 파라미터를 지정해야 한다.

##### `clusters.\*.dashboardApp` (선택)

쿠버네티스 대시보드를 제공하는 앱을 지정한다.

대시보드 안의 쿠버네티스 오브젝트 링크 형식을 만드는 데 쓴다.

지원하는 대시보드는 `aks`, `eks`, `gke`, `headlamp`, `openshift`, `rancher`, `standard`다. 다만 아직 모두 구현되지는 않았으니 기여를 부탁한다!

기본값은 쿠버네티스 프로젝트가 제공하는 일반 대시보드(`standard`)이며, 어떤
쿠버네티스 클러스터에서도 실행할 수 있다.

`gke` 앱을 쓸 때는 `dashboardParameters` 옵션에 추가 정보를 반드시 제공해야
한다.

앱 프로젝트에서 `clusterLinksFormatters` 딕셔너리에 직접 만든 포매터를 등록해
추가할 수도 있다.

예시:

```ts
import { clusterLinksFormatters } from '@backstage/plugin-kubernetes';
clusterLinksFormatters.myDashboard = (options) => ...;
```

실제 예시는
<https://github.com/backstage/backstage/tree/master/plugins/kubernetes-react/src/api/formatters>도
참고한다.

##### `clusters.\*.dashboardParameters` (선택)

선택한 `dashboardApp` 포매터에 필요한 추가 정보를 지정한다.

`dashboardParameters`는 선택 사항이지만, GKE처럼 일부 대시보드에서는 필수일 수
있다는 점에 유의한다.

###### GKE 필수 파라미터

| 이름          | 설명                                                                     |
| ------------- | ------------------------------------------------------------------------ |
| `projectId`   | 쿠버네티스 클러스터가 있는 GCP 프로젝트의 ID                             |
| `region`      | 쿠버네티스 클러스터가 있는 GCP 리전                                      |
| `clusterName` | `projectId` GCP 프로젝트 안에 있는 쿠버네티스 클러스터 이름              |

`exposeDashboard` 속성을 `true`로 설정하면 GKE 클러스터 로케이터가
`dashboardApp`과 `dashboardParameters` 옵션 값을 자동으로 제공할 수 있다.

예시:

```yaml
kubernetes:
  serviceLocatorMethod:
    type: 'multiTenant'
  clusterLocatorMethods:
    - type: 'config'
      clusters:
        - url: http://127.0.0.1:9999
          name: my-cluster
          dashboardApp: gke
          dashboardParameters:
            projectId: my-project
            region: us-east1
            clusterName: my-cluster
```

##### `clusters.\*.caData` (선택)

PEM 형식의 인증 기관 번들을 base64로 인코딩한 값이다. 쿠버네티스 클라이언트는
API 서버가 제시한 TLS 인증서가 이 CA로 서명되었는지 검증한다.

이 값은 `kubeconfig` 파일(보통 `~/.kube/config`)의
`clusters[*].cluster.certificate-authority-data`에서 확인할 수 있다. GKE에서는
다음 명령을 실행해 값을 얻는다.

```shell
gcloud container clusters describe <YOUR_CLUSTER_NAME> \
    --zone=<YOUR_COMPUTE_ZONE> \
    --format="value(masterAuth.clusterCaCertificate)"
```

`gcloud` 없이 GKE를 쓰는 방법은
<https://cloud.google.com/kubernetes-engine/docs/how-to/api-server-authentication#environments-without-gcloud>
문서를 참고한다.

##### `clusters.\*.caFile` (선택)

PEM 형식의 인증 기관 번들이 있는 파일 시스템 경로(Backstage 프로세스가 실행 중인
호스트 기준)다. 쿠버네티스 클라이언트는 API 서버가 제시한 TLS 인증서가 이 CA로
서명되었는지 검증한다. 이 방법으로는 [`config`](#config) 클러스터 로케이터 방식으로
app-config에 정의한 클러스터만 설정할 수 있다.

<a id="clusterscustomresources-optional"></a>

##### `clusters.\*.customResources` (선택)

클러스터에 속한 엔티티의 쿠버네티스 리소스를 반환할 때 찾을
[사용자 정의 리소스][3]를 설정한다. 스펙은 [`customResources`](#customresources-optional)와 같다.

#### `headlamp`

대시보드로 `headlamp`를 쓸 때는 두 가지 설정 방법이 있다.

1. 외부 Headlamp 인스턴스:

```yaml
kubernetes:
  clusterLocatorMethods:
    - type: 'config'
      clusters:
        - url: http://127.0.0.1:9999
          name: my-cluster
          dashboardUrl: http://headlamp.example.com # Headlamp 인스턴스 URL
          dashboardApp: 'headlamp'
          dashboardParameters:
            clusterName: 'my-cluster' # 선택. 기본값은 'default'
```

2. 내부 Headlamp(Backstage용 Headlamp 플러그인을 쓸 때):

```yaml
kubernetes:
  clusterLocatorMethods:
    - type: 'config'
      clusters:
        - url: http://127.0.0.1:9999
          name: my-cluster
          dashboardApp: 'headlamp'
          dashboardParameters:
            internal: true
            headlampRoute: '/headlamp' # 선택. 기본값은 '/headlamp'
            clusterName: 'my-cluster' # 선택. 기본값은 'default'
```

#### `gke`

이 클러스터 로케이터는 [GKE][1]에서 실행 중인 쿠버네티스 클러스터와 함께 쓰도록
만들어졌다. Google Cloud 프로젝트 안에서 실행 중인 클러스터에 요청을 보내도록
Kubernetes 백엔드 플러그인을 설정한다.

이 클러스터 로케이터 방식은 `google` 인증 방식을 쓴다.

사용할 Google Cloud 서비스 어카운트는 `GOOGLE_APPLICATION_CREDENTIALS` 환경
변수로 설정할 수 있다. 자세한 내용은 [Google Cloud 문서][2]를 참고한다.

예시:

```yaml
- type: 'gke'
  projectId: 'gke-clusters'
  region: 'europe-west1' # optional
  authProvider: 'google' # optional
  skipTLSVerify: false # optional
  skipMetricsLookup: false # optional
  exposeDashboard: false # optional
  matchingResourceLabels: # optional
    - key: 'environment'
      value: 'production'
```

이렇게 하면 Kubernetes 플러그인이 `europe-west1` 리전의 `gke-clusters` 프로젝트에
있는 모든 GKE 클러스터에 연결하도록 설정된다.

`exposeDashboard` 옵션을 활성화하면 GKE 클러스터 로케이터가 `dashboardApp`과
`dashboardParameters` 옵션 값을 자동으로 제공할 수 있다.

##### `projectId`

쿠버네티스 클러스터를 찾을 Google Cloud 프로젝트다.

##### `region` (선택)

쿠버네티스 클러스터를 찾을 Google Cloud 리전이다. 기본값은 모든 리전이다.

##### `authProvider` (선택)

클러스터를 찾고 리소스 정보를 모을 때 쓰는 인증 방식을 설정한다.

기본값은 `google`이며, 로그인한 사용자의 Google OAuth 자격 증명을 활용한다.

`googleServiceAccount`로 설정하면 애플리케이션 기본 사용자 인증 정보(Application
Default Credentials, <https://cloud.google.com/docs/authentication/application-default-credentials>)를
활용한다. 서비스 어카운트 JSON 키를 쓰려면(권장하지 않음) Backstage 백엔드에서
`GOOGLE_APPLICATION_CREDENTIALS` 환경 변수를 서비스 어카운트 키 파일 경로로 설정한다.

##### `skipTLSVerify` (선택)

쿠버네티스 클라이언트가 API 서버가 제시한 TLS 인증서를 검증할지 정한다. 기본값은
`false`다.

##### `skipMetricsLookup` (선택)

쿠버네티스 클라이언트가 API 서버가 반환한 파드의 CPU/메모리 리소스 메트릭을
조회할지 정한다. 기본값은 `false`다.

##### `exposeDashboard` (선택)

Kubernetes 플러그인에서 GKE 대시보드를 보여 주도록 `dashboardApp`과
`dashboardParameters`를 자동으로 설정할지 정한다.

기본값은 `false`다.

##### `matchingResourceLabels` (선택)

일치하는
[리소스 레이블](https://cloud.google.com/resource-manager/docs/creating-managing-labels)이
없는 클러스터를 걸러 내는 데 쓰는 키-값 레이블 배열이다.

#### `localKubectlProxy`

이 클러스터 로케이터 방식은 기본 포트(8001)로 로컬에서 실행 중인 [`kubectl proxy`](https://kubernetes.io/docs/tasks/extend-kubernetes/http-proxy-access-api/#using-kubectl-to-start-a-proxy-server) 프로세스가 있다고 가정한다.

참고: 이 클러스터 로케이터 방식은 로컬 개발 전용이며 프로덕션에서 쓰면 안 된다.

<a id="custom-kubernetesclusterssupplier"></a>

#### 사용자 정의 `KubernetesClustersSupplier`

설정 기반 클러스터 로케이터가 유스케이스에 맞지 않으면
[사용자 정의 `KubernetesClustersSupplier`](installation.md#custom-cluster-discovery)를
구현할 수도 있다.

### `proxy` (선택)

Kubernetes API 프록시(`/api/kubernetes/proxy`) 옵션이다.

#### `proxy.middlewareCache` (선택)

프록시는 클러스터마다 `http-proxy-middleware` 인스턴스를 하나씩 캐시한다. 항목은 클러스터 세부 정보가 바뀔 때, 설정한 TTL이 지났을 때, 캐시가 크기 한도에 도달했을 때 갱신된다.

**config**에서 가져온 클러스터는 백엔드가 시작될 때 불러온다. 이 값을 갱신하려면 `app-config`를 바꾼 뒤 여전히 재시작해야 한다. 카탈로그와 그 밖의 동적 클러스터 소스는 클러스터 공급자가 새 세부 정보를 반환하면 재시작 없이도 클러스터 세부 정보 변경을 반영할 수 있다.

```yaml
kubernetes:
  proxy:
    middlewareCache:
      maxSize: 100
      ttl:
        milliseconds: 60000
```

- `maxSize` — 캐시할 미들웨어 인스턴스 최대 개수(기본값 `100`).
- `ttl.milliseconds` — 캐시 항목 수명, 밀리초 단위(기본값 `60000`).

<a id="customresources-optional"></a>

### `customResources` (선택)

엔티티의 쿠버네티스 리소스를 반환할 때 기본으로 찾을 [사용자 정의 리소스][3]를
설정한다.

**참고:**

- 선택 속성인 `kubernetes.customResources`는 [클러스터 수준](#clusterscustomresources-optional)의 `customResources`가 덮어쓴다.
- 클러스터에서 어떤 리소스 유형이 `404`를 반환하면(예: 해당 클러스터에 설치되지 않은 CRD) 조용히 건너뛰고, 없다는 사실은 debug 수준으로 로그에 남긴다. 다른 리소스 유형은 평소대로 가져온다.

기본값은 빈 배열이다. 예시:

```yaml
---
kubernetes:
  customResources:
    - group: 'argoproj.io'
      apiVersion: 'v1alpha1'
      plural: 'rollouts'
```

#### `customResources.\*.group`

사용자 정의 리소스의 그룹이다.

#### `customResources.\*.apiVersion`

사용자 정의 리소스의 `apiVersion`이다.

#### `customResources.\*.plural`

사용자 정의 리소스를 나타내는 복수형 이름이다.

### `apiVersionOverrides` (선택)

해당 오브젝트를 요청할 때 쓰는 API 버전을 덮어쓴다. 오래된 쿠버네티스 버전을
쓴다면 이 설정으로 기본 API 버전을 클러스터가 지원하는 버전으로 바꿀 수 있다.

예시:

```yaml
---
kubernetes:
  apiVersionOverrides:
    cronjobs: 'v1beta1'
```

클러스터가 지원하는 API 버전은 사용 중인 쿠버네티스 버전의 쿠버네티스 API 문서를
참고한다(예:
[v1.22의 API 그룹](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.22/#-strong-api-groups-strong-)
).

### `objectTypes` (선택)

클러스터에서 가져오는 쿠버네티스 오브젝트 유형을 덮어쓴다. 기본 오브젝트 유형은 다음과 같다.

- `pods`
- `services`
- `configmaps`
- `limitranges`
- `resourcequotas`
- `deployments`
- `replicasets`
- `horizontalpodautoscalers`
- `jobs`
- `cronjobs`
- `ingresses`
- `statefulsets`
- `daemonsets`

특정 유형만 원한다면 이 설정으로 기본 오브젝트 유형을 덮어쓸 수 있다.
다만 현재 추가로 가져올 수 있는 오브젝트 유형은 `secrets`뿐이다.

예시:

```yaml
---
kubernetes:
  objectTypes:
    - configmaps
    - deployments
    - limitranges
    - pods
    - services
    - statefulsets
    - secrets
```

<a id="role-based-access-control"></a>

### 역할 기반 접근 제어

현재 필요한 RBAC 권한은 클러스터 전체의 읽기 전용 권한이다. 아래 쿠버네티스
매니페스트는 어떤 오브젝트가 필요한지 기술하며, 플러그인이 올바르게 동작하도록
보장한다.

```yaml
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: backstage-read-only
rules:
  - apiGroups:
      - '*'
    resources:
      - pods
      - pods/log
      - configmaps
      - services
      - deployments
      - replicasets
      - horizontalpodautoscalers
      - ingresses
      - statefulsets
      - limitranges
      - resourcequotas
      - daemonsets
    verbs:
      - get
      - list
      - watch
  - apiGroups:
      - batch
    resources:
      - jobs
      - cronjobs
    verbs:
      - get
      - list
      - watch
  - apiGroups:
      - metrics.k8s.io
    resources:
      - pods
    verbs:
      - get
      - list
```

## 쿠버네티스 컴포넌트를 엔티티의 일부로 보여 주기

쿠버네티스 컴포넌트를 엔티티의 일부로 보여 주는 방법은 두 가지다.
레이블 셀렉터가 어노테이션/서비스 ID보다 우선한다.

### 공통 `backstage.io/kubernetes-id` 레이블

#### 엔티티 어노테이션 추가

엔티티에 쿠버네티스 컴포넌트가 있다는 것을 Backstage가 감지하려면, 엔티티의
`catalog-info.yaml`에 다음 어노테이션을 추가해야 한다.

```yaml
annotations:
  'backstage.io/kubernetes-id': dice-roller
```

#### 네임스페이스 어노테이션 추가

엔티티에 `backstage.io/kubernetes-namespace` 어노테이션을 붙일 수 있다. 이
어노테이션이 있으면 해당 네임스페이스에서 엔티티의 쿠버네티스 리소스를 찾는다.

```yaml
annotations:
  'backstage.io/kubernetes-namespace': dice-space
```

#### 쿠버네티스 컴포넌트에 레이블 붙이기

쿠버네티스 컴포넌트가 소프트웨어 카탈로그에서 엔티티의 일부로 나타나게 하려면,
쿠버네티스 컴포넌트 자체에 다음 레이블을 붙이면 된다.

```yaml
'backstage.io/kubernetes-id': <BACKSTAGE_ENTITY_NAME>
```

### 레이블 셀렉터 쿼리 어노테이션

Backstage가 오브젝트를 찾을 때 쓸 레이블 셀렉터 쿼리를 직접 작성할 수 있다
(`kubectl --selector="your query here"`와 비슷하다). 자세한 내용은
[레이블과 셀렉터에 관한 쿠버네티스 문서](https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/)를
참고한다.

```yaml
'backstage.io/kubernetes-label-selector': 'app=my-app,component=front-end'
```

### 클러스터 선택 어노테이션

`singleTenant` serviceLocatorMethod에만 적용된다.

이제 정의한 모든 쿠버네티스 클러스터 중에서 엔티티가 속한 `single` 쿠버네티스 클러스터를 선택할 수 있다. 적용하려면 다음 어노테이션을 쓴다.

단일 테넌트 클러스터:

```yaml
'backstage.io/kubernetes-cluster': dice-cluster
```

위 예시에서는 엔티티의 `catalog-info.yaml` 파일에 "backstage.io/kubernetes-cluster" 어노테이션을 설정해, 현재 컴포넌트가 "dice-cluster"라는 단일 클러스터에서 실행 중임을 지정했다. 따라서 이 클러스터는 `app-config.yaml`의 Kubernetes 클러스터 설정 아래에 지정되어 있어야 한다(자세한 내용은 [`쿠버네티스 클러스터 설정`](#configuring-kubernetes-clusters) 참고).

어노테이션을 지정하지 않으면 Backstage는 기본적으로 정의된 모든 쿠버네티스 클러스터에서 가져온다.

[1]: https://cloud.google.com/kubernetes-engine
[2]: https://cloud.google.com/docs/authentication/production#linux-or-macos
[3]: https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/
[4]: https://backstage.io/docs/features/kubernetes/authentication
