---
title: Azure DevOps 로케이션
description: Azure DevOps에 저장된 소스 코드를 Backstage 카탈로그에 통합하기
sidebar:
  label: 로케이션
---

Azure DevOps 통합은 Azure DevOps에서 카탈로그 엔티티를 불러오는 기능을
지원한다. 엔티티는
[정적 카탈로그 설정](../../features/software-catalog/configuration.md)에
추가하거나
[catalog-import](https://github.com/backstage/backstage/tree/master/plugins/catalog-import)
플러그인으로 등록할 수 있다.

## 인증

Azure 통합은 Azure DevOps에 인증하는 여러 방법을 지원한다. 아래 절에서는 인증 방법별로 통합을 설정하는 방법을 설명한다.

Azure DevOps 조직마다 인증 방법을 따로 설정할 수도 있다. 조직이 여러 개이고 조직마다 다른 자격 증명을 쓰고 싶거나 써야 할 때 유용하다.

<a id="using-a-service-principal-with-a-client-secret"></a>

### 클라이언트 시크릿과 함께 서비스 주체 사용하기

서비스 주체(service principal)는 Azure DevOps 인증에 쓸 수 있는 Entra ID 아이덴티티다. 서비스 주체는 Entra ID에서 만들며 클라이언트 ID와 클라이언트 시크릿을 가진다(사용자 이름과 비밀번호에 해당한다).

다음은 서비스 주체로 Azure DevOps에 인증하는 설정이다.

```yaml
integrations:
  azure:
    - host: dev.azure.com
      credentials:
        - clientId: ${AZURE_CLIENT_ID}
          clientSecret: ${AZURE_CLIENT_SECRET}
          tenantId: ${AZURE_TENANT_ID}
```

[서비스 주체](https://learn.microsoft.com/en-us/azure/devops/integrate/get-started/authentication/service-principal-managed-identity)에 접근 권한을 부여하는 방법은 Azure DevOps 문서를 참고한다.

### 클라이언트 인증서와 함께 서비스 주체 사용하기

서비스 주체는 클라이언트 시크릿 대신 인증서로도 인증할 수 있다. 개인 키를 포함한 PEM 인코딩 인증서를 `clientCertificate`로 직접 넣거나 `clientCertificatePath`로 파일을 지정한다.

```yaml
integrations:
  azure:
    - host: dev.azure.com
      credentials:
        - clientId: ${AZURE_CLIENT_ID}
          clientCertificatePath: /path/to/cert.pem # 또는 clientCertificate: ${AZURE_CLIENT_CERTIFICATE}
          tenantId: ${AZURE_TENANT_ID}
```

<a id="using-a-system-assigned-managed-identity"></a>

#### 시스템 할당 관리 ID 사용하기

시스템 할당 [관리 ID(managed identity)](https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/overview)는 특정 Azure 리소스에 묶여 Azure가 관리하는 Entra ID 아이덴티티다. 사용자 할당 관리 ID와 달리 시스템 할당 관리 ID는 할당된 리소스와 라이프사이클을 함께하며, Azure는 그 리소스만 이 아이덴티티를 쓸 수 있도록 보장한다.

다음은 시스템 할당 관리 ID로 Azure DevOps에 인증하는 설정이다.

```yaml
integrations:
  azure:
    - host: dev.azure.com
      credentials:
        - clientId: system-assigned
```

[관리 ID](https://learn.microsoft.com/en-us/azure/devops/integrate/get-started/authentication/service-principal-managed-identity)에 접근 권한을 부여하는 방법은 Azure DevOps 문서를 참고한다.

#### 사용자 할당 관리 ID 사용하기

사용자 할당 [관리 ID](https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/overview)는 사용자가 독립 리소스로 만들어 하나 이상의 Azure 리소스에 할당하는 Entra ID 아이덴티티다. 같은 관리 ID를 여러 리소스에서 함께 쓸 수 있다.

다음은 사용자 할당 관리 ID로 Azure DevOps에 인증하는 설정이다.

```yaml
integrations:
  azure:
    - host: dev.azure.com
      credentials:
        - clientId: ${AZURE_CLIENT_ID}
```

[관리 ID](https://learn.microsoft.com/en-us/azure/devops/integrate/get-started/authentication/service-principal-managed-identity)에 접근 권한을 부여하는 방법은 Azure DevOps 문서를 참고한다.

### 개인 액세스 토큰(PAT) 사용하기

:::caution[Azure DevOps Services에서 사용 중단(deprecated)]

개인 액세스 토큰은 Azure DevOps Services(`dev.azure.com`과 `*.visualstudio.com`)에서 사용 중단되었다. Microsoft는 접근할 수 있는 모든 조직에서 동작하는 [전역 개인 액세스 토큰을 2027년 1월 27일에 폐기한다](https://devblogs.microsoft.com/devops/retirement-of-global-personal-access-tokens-in-azure-devops/). 조직 범위 개인 액세스 토큰은 계속 동작하지만, Microsoft는 모든 개인 액세스 토큰보다 Microsoft Entra ID 자격 증명을 권장한다. Azure DevOps Services에 개인 액세스 토큰이 설정되어 있으면 Backstage는 시작할 때 경고를 로그로 남긴다. 단, `NODE_ENV`가 `development`이면 남기지 않는다.

- 프로덕션에서는 [서비스 주체](#using-a-service-principal-with-a-client-secret)나 [관리 ID](#using-a-system-assigned-managed-identity)를 사용한다.
- Microsoft Entra ID 자격 증명은 `dev.azure.com` 호스트에서만 동작한다. 통합에서 레거시 `*.visualstudio.com` 호스트를 쓴다면 자격 증명을 바꾸기 전에 통합의 `host`와 카탈로그 로케이션 같은 리포지터리 URL을 `dev.azure.com`으로 바꾼다. 그러지 않으면 Backstage가 시작되지 않는다.
- 로컬 개발에서는 Azure CLI로 로그인(`az login`)하고 `dev.azure.com`의 `credentials`를 비워 둔다. 그러면 Backstage가 [`DefaultAzureCredential`](https://learn.microsoft.com/en-us/javascript/api/@azure/identity/defaultazurecredential)로 대체해 Azure CLI 로그인 정보를 사용한다.

Azure DevOps Server에서는 개인 액세스 토큰을 계속 지원한다.

:::

Azure DevOps Services에서 여전히 개인 액세스 토큰이 필요하다면 전역 토큰 대신 조직 범위 토큰을 만들고 `organizations`로 해당 조직에만 쓰도록 제한한다.

```yaml
integrations:
  azure:
    - host: dev.azure.com
      credentials:
        - organizations:
            - my-org
          personalAccessToken: ${PERSONAL_ACCESS_TOKEN}
```

만료되었거나 폐기된 전역 토큰이어서 Azure DevOps가 개인 액세스 토큰을 거부하면, Azure DevOps에서 읽기가 실패하고 자격 증명이 거부되었다는 오류가 난다.

개인 액세스 토큰(PAT)은 범위와 만료일을 지정해 직접 생성하는 토큰이다. Backstage는 이 토큰으로 사용자를 대신해 Azure DevOps에 인증한다.

다음은 개인 액세스 토큰으로 Azure DevOps에 인증하는 설정이다.

```yaml
integrations:
  azure:
    - host: dev.azure.com
      credentials:
        - personalAccessToken: ${PERSONAL_ACCESS_TOKEN}
```

[개인 액세스 토큰](https://docs.microsoft.com/en-us/azure/devops/organizations/accounts/use-personal-access-tokens-to-authenticate)을 만드는 방법은 Azure DevOps 문서를 참고한다.

### 관리 ID로 클라이언트 어설션을 생성해 서비스 주체 사용하기

관리 ID로 클라이언트 어설션(client assertion)을 생성하는 방식은 고급 시나리오다. Azure Entra ID의 앱 등록에 페더레이션 자격 증명을 설정해야 한다.

관리 ID와 [다른 테넌트에 있는 Azure DevOps 조직에 인증](#authenticate-against-an-azure-devops-organization-in-a-different-tenant)할 때 가장 유용하다. 그 밖의 경우에는 [일반 관리 ID](#using-a-system-assigned-managed-identity)가 더 알맞을 것이다.

#### 페더레이션 자격 증명 추가하기

관리 ID로 클라이언트 어설션을 생성하려면 Azure Entra ID에서 페더레이션 자격 증명을 만들어야 한다. 다음 단계를 따른다.

1. Entra ID에서 앱 등록을 만든다(또는 기존 앱 등록을 쓴다).
2. 앱 등록의 "Certificates & secrets" 탭으로 이동한다.
3. "Customer managed keys" 시나리오로 새 페더레이션 자격 증명을 추가한다.
4. 클라이언트 어설션 생성에 쓸 관리 ID를 선택한다.
5. 이름과 설명을 입력한다.
6. "Add"를 누른다.

이제 Backstage의 Azure DevOps 통합에 필요한 설정을 추가할 수 있다. `${APP_REGISTRATION_CLIENT_ID}`는 페더레이션 자격 증명을 추가한 Entra ID 앱 등록의 클라이언트 ID다.

<a id="using-a-system-assigned-managed-identity-to-generate-the-client-assertion"></a>

#### 시스템 할당 관리 ID로 클라이언트 어설션 생성하기

가장 안전한 방법이다. Azure는 그 리소스만 이 아이덴티티를 쓸 수 있도록 보장하지만, 사용자 할당 관리 ID는 같은 테넌트의 어떤 리소스에도 할당할 수 있기 때문이다.

```yaml
integrations:
  azure:
    - host: dev.azure.com
      credentials:
        - clientId: ${APP_REGISTRATION_CLIENT_ID}
          managedIdentityClientId: system-assigned
          tenantId: ${AZURE_TENANT_ID}
```

<a id="using-a-user-assigned-managed-identity-to-generate-the-client-assertion"></a>

#### 사용자 할당 관리 ID로 클라이언트 어설션 생성하기

```yaml
integrations:
  azure:
    - host: dev.azure.com
      credentials:
        - clientId: ${APP_REGISTRATION_CLIENT_ID}
          managedIdentityClientId: ${MANAGED_IDENTITY_CLIENT_ID}
          tenantId: ${AZURE_TENANT_ID}
```

### 여러 Azure DevOps 조직에 인증하기

자격 증명에 `organizations` 필드를 지정하면 Azure DevOps 조직마다 다른 자격 증명을 쓸 수 있다.

```yaml
integrations:
  azure:
    - host: dev.azure.com
      credentials:
        - organizations:
            - my-org
            - my-other-org
          clientId: ${AZURE_CLIENT_ID}
          clientSecret: ${AZURE_CLIENT_SECRET}
          tenantId: ${AZURE_TENANT_ID}
        - organizations:
            - another-org
          clientId: ${AZURE_CLIENT_ID}
        - organizations:
            - yet-another-org
          personalAccessToken: ${PERSONAL_ACCESS_TOKEN}
```

`organizations` 필드를 지정하지 않으면 그 자격 증명은 다른 자격 증명이 설정되지 않은 모든 조직에 쓰인다.

<a id="authenticate-against-an-azure-devops-organization-in-a-different-tenant"></a>

### 다른 테넌트의 Azure DevOps 조직에 인증하기

서비스 주체와 다른 테넌트에 있는 Azure DevOps 조직에 인증해야 한다면 다음 중 하나를 해야 한다.

- [Entra ID에서 멀티 테넌트 애플리케이션 만들기](https://learn.microsoft.com/en-us/entra/identity-platform/single-and-multi-tenant-apps).
- [기존 애플리케이션을 멀티 테넌트 애플리케이션으로 전환하기](https://learn.microsoft.com/en-gb/entra/identity-platform/howto-convert-app-to-be-multi-tenant#update-registration-to-be-multitenant).

:::note

애플리케이션이 Graph API 권한을 하나 이상 요청하도록 해야 한다. 그래야 다른 테넌트에 애플리케이션을 설치할 수 있다. 요청할 수 있는 최소 권한은 유형이 `Delegated`인 [`email` 권한](https://learn.microsoft.com/en-us/graph/permissions-reference#email)이다. 이 권한으로 애플리케이션은 로그인한 사용자의 이메일 주소를 읽을 수 있지만, [`openid` 권한](https://learn.microsoft.com/en-us/graph/permissions-reference#openid)이 없으면 사용자가 실제로 로그인할 수는 없다.

:::

그다음 다른 테넌트의 관리자가 요청된 권한에 관리자 동의를 해서 애플리케이션을 설치해야 한다. 다음 URL에 접속하면 된다.

```plaintext
https://login.microsoftonline.com/<other-tenant-id>/oauth2/authorize?client_id=<client-id>&response_type=code&redirect_uri=<redirect-uri>
```

`<other-tenant-id>`는 다른 테넌트의 테넌트 ID, `<client-id>`는 (내 테넌트에 있는) 애플리케이션의 클라이언트 ID, `<redirect-uri>`는 애플리케이션에 설정된 리디렉션 URI다. 리디렉션 URI는 애플리케이션 등록에 있는 유효한 URI여야 하지만, 이 용도로는 `https://backstage.io`처럼 아무 유효한 URI나 써도 된다.

관리자가 애플리케이션에 동의하면 다른 테넌트에 원래 테넌트의 앱 등록과 같은 클라이언트 ID를 가진 엔터프라이즈 애플리케이션(서비스 주체라고도 한다)이 만들어진다. 이제 이 서비스 주체에 다른 테넌트의 Azure DevOps 조직 접근 권한을 부여할 수 있다. 다른 테넌트의 Azure DevOps 조직에 인증하려면 앞과 같은 서비스 주체를 쓰되 테넌트 ID를 다른 테넌트의 것으로 지정한다.

```yaml
integrations:
  azure:
    - host: dev.azure.com
      credentials:
        - clientId: ${APP_REGISTRATION_CLIENT_ID}
          managedIdentityClientId: system-assigned
          tenantId: ${OTHER_TENANT_ID}
```

여기서 `${APP_REGISTRATION_CLIENT_ID}`는 내 테넌트에 만든 멀티 테넌트 앱 등록의 클라이언트 ID이고, `${OTHER_TENANT_ID}`는 다른 테넌트의 테넌트 ID다.

:::note

위 예시는 [시스템 할당 관리 ID로 클라이언트 어설션을 생성](#using-a-system-assigned-managed-identity-to-generate-the-client-assertion)한다. [사용자 할당 관리 ID로 클라이언트 어설션을 생성](#using-a-user-assigned-managed-identity-to-generate-the-client-assertion)하거나 클라이언트 시크릿으로 애플리케이션을 인증해도 된다.

하지만 다음 이유로 시스템 할당 관리 ID가 가장 안전하다.

- Azure는 그 리소스만 이 아이덴티티를 쓸 수 있도록 보장하지만, 사용자 할당 관리 ID는 어떤 리소스든 쓸 수 있다.
- 밑에 있는 시크릿을 관리할 필요가 없다. Azure가 대신 관리한다.

:::

### 레거시 `{org}.visualstudio.com` 도메인

Backstage는 앞에서 설명한 모든 인증 방법과 함께 레거시 `{org}.visualstudio.com` 도메인도 지원한다. 단, Azure DevOps 조직마다 설정에 따로 정의하고 자격 증명을 하나만 지정해야 한다.

예를 들어 다음은 동작한다.

```yaml
integrations:
  azure:
    - host: my-org.visualstudio.com
      credentials:
        - clientId: ${AZURE_CLIENT_ID}
          clientSecret: ${AZURE_CLIENT_SECRET}
          tenantId: ${AZURE_TENANT_ID}
```

다음도 동작한다.

```yaml
integrations:
  azure:
    - host: my-other-org.visualstudio.com
      credentials:
        - personalAccessToken: ${PERSONAL_ACCESS_TOKEN}
```

하지만 다음은 동작하지 않는다.

```yaml
integrations:
  azure:
    - host: my-org.visualstudio.com
      credentials:
        - organizations:
            - my-org
            - my-other-org
          clientId: ${AZURE_CLIENT_ID}
          clientSecret: ${AZURE_CLIENT_SECRET}
          tenantId: ${AZURE_TENANT_ID}
```

## 설정 스키마

설정은 다음 요소로 이루어진 구조다.

- `credentials`: (선택): 다음 중 하나여야 한다.
  - 클라이언트 시크릿을 쓰는 서비스 주체
  - 클라이언트 인증서를 쓰는 서비스 주체
  - 관리 ID 클라이언트 어설션을 쓰는 서비스 주체
  - 관리 ID
  - 개인 액세스 토큰

`credentials` 요소는 배열이며, 각 항목은 정확히 다음 요소로 이루어진 구조다.

- 클라이언트 시크릿을 쓰는 서비스 주체:
  - `clientId`: 서비스 주체의 클라이언트 ID
  - `clientSecret`: 서비스 주체의 클라이언트 시크릿
  - `tenantId`: 서비스 주체의 테넌트 ID
- 클라이언트 인증서를 쓰는 서비스 주체:
  - `clientId`: 서비스 주체의 클라이언트 ID
  - `clientCertificate` 또는 `clientCertificatePath`(둘 중 정확히 하나): 개인 키를 포함한 PEM 인코딩 인증서, 또는 이를 담은 파일의 경로
  - `tenantId`: 서비스 주체의 테넌트 ID
- 관리 ID 클라이언트 어설션을 쓰는 서비스 주체:
  - `clientId`: 서비스 주체의 클라이언트 ID
  - `managedIdentityClientId`: 클라이언트 어설션 토큰 생성에 쓰는 관리 ID의 클라이언트 ID. 시스템 할당 관리 ID는 `system-assigned`를, 사용자 할당 관리 ID는 그 클라이언트 ID를 쓴다.
  - `tenantId`: 서비스 주체의 테넌트 ID
- 관리 ID:
  - `clientId`: 클라이언트 어설션 토큰 생성에 쓰는 관리 ID의 클라이언트 ID
- 개인 액세스 토큰:
  - `personalAccessToken`: 개인 액세스 토큰

:::note

- Azure DevOps Server(온프레미스) 조직에는 서비스 주체나 관리 ID를 쓸 수 없다.
- 서비스 주체나 관리 ID는 Microsoft Entra ID(이전 이름 Azure Active Directory) 기반 Azure DevOps 조직에서만 쓸 수 있다.
- 조직을 지정하지 않은 자격 증명은 호스트마다 하나만 지정할 수 있다.
- 개인 액세스 토큰은 Azure DevOps가 생성한 원본 토큰을 `raw_token` 형식 그대로, base64 인코딩 없이 넣어야 한다. 형식 변환과 base64 인코딩은 Azure DevOps API를 다루는 의존 라이브러리가 처리한다.
- 클라이언트 어설션 생성에 쓰는 관리 ID는 앱 등록과 같은 Entra ID 테넌트에 있어야 한다.

:::
