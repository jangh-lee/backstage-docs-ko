---
title: 쿠버네티스 인증
description: 쿠버네티스 플러그인의 인증
---

쿠버네티스 인증 과정은 `KubernetesAuthProviders`에 의존한다. 이는 애플리케이션의
인증 프로바이더와 다르다. 기본 프로바이더는
`plugins/kubernetes-react/src/kubernetes-auth-provider/KubernetesAuthProviders.ts`에
정의되어 있으며, 필요하면 여기에 사용자 정의 프로바이더를 추가할 수 있다.

이 프로바이더는 쿠버네티스 플러그인이 여러분이 접근할 수 있는 클러스터를 찾아 접근하도록
설정된다. 일부 프로바이더는 해당 서드파티에 특별한 요구 사항이 있다. 예를 들어 Microsoft
Entra ID(이전 이름 Azure Active Directory) 구독이 필요하거나 클러스터에서 Azure RBAC 지원이
활성화되어 있어야 한다.

현재 사용할 수 있는 프로바이더를 아래에 정리했다.

## 서버 측 프로바이더

이 프로바이더는 <em>애플리케이션</em>을 클러스터에 인증한다. 즉 Backstage 앱에 로그인한
사람은 게스트 사용자를 포함해 모두 쿠버네티스 오브젝트에 같은 접근 권한을 받는다.

서버 측 프로바이더는 다음과 같다.

- `aws`
- `azure`
- `microsoft`
- `googleServiceAccount`
- `localKubectlProxy`
- `serviceAccount`

### AWS

AWS를 쓰려면 쿠버네티스 설정 외에 AWS 인증도 설정해야 한다. AWS 서버 측 인증
프로바이더는 [AWS Identity and Access Management(IAM)][3]로 대상 계정에 인증한다.
자세한 내용은 [Integration AWS node][4] 페이지에서 볼 수 있다.

이 플러그인으로 여러 AWS 계정에 인증할 수 있다. [정적 AWS 액세스 키][5],
[역할 위임(assume role)][6]으로 생성한 단기 액세스 키, OIDC 페더레이션을 쓰는
환경(GCP Workload Identity Federation 등)을 위한 [웹 아이덴티티 토큰 파일][9] 중 하나를
사용한다. 정적 키나 역할 위임을 쓰려면 [AWS CLI 유틸리티][7]를 설치하고 링크한 문서의
단계에 따라 설정해야 한다.

정적 AWS 보안 자격 증명을 생성했다면 AWS 설정 블록은 다음과 같다.

```yaml
aws:
  mainAccount:
  accounts:
    - accountId: '<account-number>'
      accessKeyId: ${AWS_ACCESS_KEY_ID}
      secretAccessKey: ${AWS_SECRET_ACCESS_KEY}
      region: <region>
  accountDefaults:
```

역할을 위임받도록 환경을 설정했다면 설정은 대신 다음과 같다.

```yaml
aws:
  mainAccount:
    roleName: <name-of-the-role-to-assume>
    region: <region>
  accounts:
  accountDefaults:
```

AWS가 아닌 환경에서 Backstage를 실행하면서 OIDC 페더레이션(예: GCP Workload Identity
Federation)을 쓴다면 웹 아이덴티티 토큰 파일을 사용할 수 있다. 모든 계정에 적용하려면
`accountDefaults`로 설정하고, 특정 계정에만 적용하려면 개별 `accounts` 항목을 쓴다.

```yaml
aws:
  accountDefaults:
    roleName: <name-of-the-role-to-assume>
    webIdentityTokenFile: <path-to-token-file>
```

특정 계정에만 적용하는 예는 다음과 같다.

```yaml
aws:
  accounts:
    - accountId: '<account-number>'
      roleName: <name-of-the-role-to-assume>
      webIdentityTokenFile: <path-to-token-file>
```

`kubernetes.io/aws-assume-role`을 설정하면 역할 ARN의 계정 ID로 일치하는 `accounts`나
`accountDefaults` 설정을 찾는다. 설정을 찾으면 그 자격 증명을 원본 자격 증명으로 삼아
어노테이션에 지정한 역할을 위임받는다.

AWS 계정에 설정한 자격 증명을 직접 쓰려면 `kubernetes.io/aws-account-id`를 그 계정의
ID로 설정한다. 이 방식은 웹 아이덴티티 토큰 파일 자격 증명에서도 동작하며, 두 번째
`AssumeRole` 요청을 보내지 않는다. 두 어노테이션을 모두 설정하면 계정 ID가 원본 자격
증명을 고르고, `kubernetes.io/aws-assume-role`은 클러스터용으로 위임받을 별도 역할을
지정한다.

쿠버네티스 설정에서 `aws` `authProvider`를 쓰려면 위 섹션 중 하나가 있어야 한다.
쿠버네티스 설정은 다음과 같다.

```yaml
kubernetes:
  serviceLocatorMethod:
    type: 'multiTenant'
  clusterLocatorMethods:
    - type: 'config'
      clusters:
        - url: https://<unique-identifier>.<region>.eks.amazonaws.com
          name: ${CLUSTER_NAME_TO_DISPLAY}
          authProvider: 'aws'
          caData: ${EKS_CA_DATA}
          authMetadata:
            kubernetes.io/aws-assume-role: ${AWS_IAM_ROLE_ARN}
            kubernetes.io/x-k8s-aws-id: ${CLUSTER_NAME_IN_AWS_CONSOLE}
```

선택한 계정의 자격 증명을 직접 쓰려면 계정 ID 방식을 사용한다.

```yaml
kubernetes:
  serviceLocatorMethod:
    type: 'multiTenant'
  clusterLocatorMethods:
    - type: 'config'
      clusters:
        - url: https://<unique-identifier>.<region>.eks.amazonaws.com
          name: ${CLUSTER_NAME_TO_DISPLAY}
          authProvider: 'aws'
          caData: ${EKS_CA_DATA}
          authMetadata:
            kubernetes.io/aws-account-id: ${AWS_ACCOUNT_ID}
            kubernetes.io/x-k8s-aws-id: ${CLUSTER_NAME_IN_AWS_CONSOLE}
```

클러스터 URL과 CA는 AWS 콘솔에서 `EKS` > `Your cluster` > `Overview` > `Details`로
이동하면 바로 얻을 수 있다. 각각 'API server endpoint'와 'Certificate authority'
아래에 있다.

Backstage가 EKS 클러스터에 인증할 때 역할을 위임받아야 한다면 `authMetadata`에
`kubernetes.io/aws-assume-role` 파라미터와 원하는 역할의 ARN을 추가할 수 있다. 선택 사항인
`kubernetes.io/aws-external-id` 파라미터는 [STS의 `AssumeRole` API][8]의 `ExternalId`
파라미터에 해당한다.

### Azure

Azure 프로바이더는 서버에서 Azure CLI로 인증하는 방식으로 동작한다.
[Microsoft Entra 인증][1]이 필수이며 AKS 클러스터에서 활성화되어 있어야 한다. 그다음 아래
단계를 따른다.

- Backstage 애플리케이션이 실행될 환경에 [Azure CLI를 설치한다][2].
- 서버 터미널에서 `az login`으로 Azure/Microsoft 계정에 로그인한다.
- Azure 콘솔에서 AKS 클러스터의 리소스 페이지로 이동해 `Connect` 탭의 단계에 따라 구독을
  설정하고 `kubectl` 통합용 자격 증명을 얻는다.
- 다음과 같이 클러스터가 `azure` 인증 프로바이더를 쓰도록 설정한다.

```yaml
kubernetes:
  clusterLocatorMethods:
    - type: 'config'
      clusters:
        - name: My AKS cluster
          url: ${AZURE_CLUSTER_API_SERVER_ADDRESS}
          authProvider: azure
          skipTLSVerify: true
```

Azure 클러스터의 API 서버 주소를 얻으려면 Azure 콘솔에서 클러스터 리소스 페이지로 이동해
`Overview` > `Properties` 탭 > `Networking` 섹션에서 API 서버 주소를 복사해 `url`
필드에 그대로 붙여 넣는다.

### Microsoft

Microsoft 프로바이더는 Microsoft Entra 앱과 [OpenID Connect]([10]: https://kubernetes.io/docs/reference/access-authn-authz/authentication/#openid-connect-tokens)로 온프레미스나 Azure가 아닌 클라우드 프로바이더(예: [Amazon EKS](https://aws.amazon.com/blogs/containers/using-azure-active-directory-to-authenticate-to-amazon-eks))에서 호스팅되는 클러스터에 인증하는 시나리오를 지원한다.

:::tip
AKS 사용자에게는 보통 [Azure 프로바이더](#azure)가 더 적합하다.
:::

```yaml
kubernetes:
  clusterLocatorMethods:
    - type: 'config'
      clusters:
        - title: My Self Hosted Kubernetes Cluster
          name: on-prem-cluster0
          url: https://k8s.example.com
          authProvider: microsoft
          authMetadata:
            kubernetes.io/microsoft-entra-id-scope: ${KUBERNETES_ENTERPRISE_APP_SCOPE}
  auth:
    environment: production
    providers:
      microsoft:
        production:
          clientId: ${KUBERNETES_AZURE_CLIENT_ID}
          clientSecret: ${KUBERNETES_AZURE_CLIENT_SECRET}
          tenantId: ${KUBERNETES_AZURE_TENANT_ID}
          allowedScopes:
            - scope: ${KUBERNETES_ENTERPRISE_APP_SCOPE}
              clusterUrls:
                - k8s.example.com
```

자격 증명은 최상위 `auth` 섹션이 아니라 `kubernetes.auth.providers` 아래에 둔다.
최상위 `auth` 섹션은 설계상 프론트엔드 전용이다. 자격 증명은 다음 필수 키 세 개로 이뤄진
구조다.

- `environment`: 읽을 환경별 블록을 고른다. 기본값은 `development`다.
- `tenantId`: 디렉터리(테넌트) ID. App Registration > Overview에 있다.
- `clientId`: 애플리케이션(클라이언트) ID. App Registration > Overview에 있다.
- `clientSecret`: 시크릿. App Registration > Certificates & secrets에 있다.

Entra 애플리케이션 설정에 따라 [Microsoft Azure 인증 프로바이더](../../auth/microsoft/provider.md)와
같은 자격 증명을 재사용할 수도 있고, 사용자 로그인 흐름과 쿠버네티스 백엔드를 확실히
분리하도록 전용 애플리케이션을 쓸 수도 있다.

#### 다른 설정 방법

`catalog` 클러스터 로케이터 방식을 쓸 때는 `kubernetes-cluster` 리소스에 `kubernetes.io/microsoft-entra-id-scope` 어노테이션을 추가하고, `allowedScopes` 아래에 같은 스코프를 클러스터 호스트 이름과 함께 나열한다.

```yaml
kubernetes:
  clusterLocatorMethods:
    - type: 'catalog'
  auth:
    environment: production
    providers:
      microsoft:
        production:
          clientId: ${KUBERNETES_AZURE_CLIENT_ID}
          clientSecret: ${KUBERNETES_AZURE_CLIENT_SECRET}
          tenantId: ${KUBERNETES_AZURE_TENANT_ID}
          allowedScopes:
            - scope: api://my-k8s-app-id/.default
              clusterUrls:
                - k8s.example.com
```

```yaml
apiVersion: backstage.io/v1alpha1
kind: Resource
metadata:
  name: on-prem-cluster0
  namespace: default
  annotations:
    kubernetes.io/api-server: https://k8s.example.com
    kubernetes.io/api-server-certificate-authority: <base64-encoded CA bundle in PEM format>
    kubernetes.io/auth-provider: microsoft
    kubernetes.io/microsoft-entra-id-scope: api://my-k8s-app-id/.default
spec:
  type: kubernetes-cluster
  owner: user:guest
```

#### 스코프 결정

Microsoft 프로바이더가 쿠버네티스 클러스터용 토큰을 요청하려면 OAuth 스코프가 필요하다.
스코프는 다음 순서로 결정한다.

1. 클러스터의 `kubernetes.io/microsoft-entra-id-scope` 어노테이션(위 YAML 예시 참고).
2. 어노테이션이 없으면 `kubernetes.auth.providers.microsoft.<env>.scope` 설정 키를
   대신 쓴다. 여기서 `<env>`는 `kubernetes.auth.environment` 설정 키의 값이다(기본값
   `development`).

내장 기본 스코프는 없다. 어노테이션과 설정 키 중 어느 것도 설정하지 않으면 프로바이더가
런타임에 오류를 던진다. 두 방법 중 적어도 하나로 스코프를 제공해야 한다.

프로바이더는
[클라이언트 자격 증명 흐름](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-client-creds-grant-flow)으로
애플리케이션 토큰을 요청한다. 따라서 스코프는 `api://<app-id>/.default`,
`<app-id>/.default`, `https://graph.microsoft.com/.default`처럼 리소스 식별자 하나 뒤에
`/.default`가 붙은 형태여야 한다. 클러스터의 Entra ID 애플리케이션은 여러분의
애플리케이션에 필요한 애플리케이션 권한을 부여해야 한다. `<app-id>/user.read` 같은 위임
스코프를 포함해 그 밖의 스코프는 토큰을 요청하기 전에 설명이 담긴 오류와 함께 거부된다.

모든 클러스터가 같은 스코프를 쓴다면 설정 키를 사용해 클러스터 항목마다 어노테이션을
반복하지 않아도 된다.

```yaml
kubernetes:
  auth:
    environment: development
    providers:
      microsoft:
        development:
          scope: ${KUBERNETES_ENTERPRISE_APP_SCOPE}
```

클러스터마다 다른 스코프가 필요하면 대신 클러스터별로
`kubernetes.io/microsoft-entra-id-scope` 어노테이션을 설정한다.
어노테이션은 항상 설정 키보다 우선한다.

#### 허용된 스코프와 클러스터

`allowedScopes`는 보안 장치다. 카탈로그에 `kubernetes-cluster` Resource를 등록할 수 있는
사람은 누구나 그 클러스터 URL과 `kubernetes.io/microsoft-entra-id-scope` 어노테이션을 모두
제어한다. 이 목록이 없으면 백엔드는 여러분의 Entra ID 애플리케이션용 토큰을 그 사람이
제어하는 서버로 보내게 되고, 그 사람은 애플리케이션 권한으로 실제 클러스터에 그 토큰을
재사용(replay)할 수 있다.

프로바이더는 결정된 스코프와 클러스터 호스트 이름이
`kubernetes.auth.providers.microsoft.<env>.allowedScopes`의 항목과 일치할 때만 토큰을
요청한다.

- 이 규칙은 모든 클러스터 로케이터 방식의 클러스터에 적용된다.
- `scope` 설정 키의 스코프도 목록에 있어야 한다.
- 목록을 설정하지 않으면 토큰이 발급되지 않는다.
- 호스트 이름 패턴은 `dangerouslyAllowClusterUrls`와 같은 문법을 쓴다. 정확한 호스트
  이름이나 `*.` 뒤에 도메인 접미사를 붙인 형태다. 호스트 이름만 비교하며 포트, 경로,
  스킴은 무시한다.

다음 예시는 AKS API 서버에는 정적 AKS 서버 애플리케이션 스코프를, 자체 호스팅 클러스터
하나에는 사용자 정의 애플리케이션 스코프를 허용한다.

```yaml
kubernetes:
  auth:
    environment: development
    providers:
      microsoft:
        development:
          allowedScopes:
            - scope: 6dae42f8-4368-4678-94ff-3960e28e3630/.default
              clusterUrls:
                - '*.azmk8s.io'
            - scope: api://my-k8s-app-id/.default
              clusterUrls:
                - k8s.example.com
```

:::caution
`*.azmk8s.io` 패턴은 여러분의 구독 밖에 있는 클러스터를 포함해 모든 AKS 클러스터와
일치한다. 정확한 호스트 이름이나 `*.privatelink.<region>.azmk8s.io`처럼 범위가 좁은
접미사를 쓰는 편이 좋다.
:::

## 클라이언트 측 프로바이더

이 프로바이더는 <em>사용자</em>를 클러스터에 인증한다. Backstage 사용자마다 자격 증명을 입력하라는
요청을 받으며, 해당 클러스터에 접근하도록 인가된 동안에는 클러스터에 접근할 수 있다.
Backstage가 클러스터와 통신하도록 설정되어 있지만 사용자가 그 클러스터에 접근하도록 인가되지
않았다면, 사용자에게 클러스터 목록은 보이지만 그 클러스터의 플러그인 페이지에서는 리소스가
보이지 않는다. 오류는 `401` 같은 형태로 표시된다.

클라이언트 측에서 사용할 수 있는 프로바이더는 다음과 같다.

- `aks`
- `google`
- `oidc`

[1]: https://docs.microsoft.com/en-us/azure/aks/managed-aad
[2]: https://docs.microsoft.com/en-us/cli/azure/install-azure-cli?view=azure-cli-latest
[3]: https://docs.aws.amazon.com/IAM/latest/UserGuide/when-to-use-iam.html
[4]: https://github.com/backstage/backstage/blob/master/packages/integration-aws-node/README.md
[5]: https://docs.aws.amazon.com/IAM/latest/UserGuide/id_credentials_access-keys.html
[6]: https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_use.html
[7]: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html
[8]: https://docs.aws.amazon.com/STS/latest/APIReference/API_AssumeRole.html#API_AssumeRole_RequestParameters
[9]: https://docs.aws.amazon.com/STS/latest/APIReference/API_AssumeRoleWithWebIdentity.html
