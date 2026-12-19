---
title: Microsoft Azure 인증 프로바이더
description: Backstage에 Microsoft Azure를 인증 프로바이더로 추가하기
sidebar:
  label: Azure
---

Backstage `core-plugin-api` 패키지에는 Azure OAuth로 사용자를 인증할 수 있는
Microsoft 인증 프로바이더가 들어 있다.

## Azure에서 앱 등록 설정하기

회사의 보안 통제 수준에 따라 아래 안내의 일부 또는 전부를 디렉터리 관리자가 해야 할 수도 있다.

[Azure Portal > App registrations](https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade)로 가서 기존 앱 등록을 찾거나 새로 만든다.
Backstage용 앱 등록이 이미 있다면 새로 만들지 말고 그것을 쓴다.

앱 등록의 개요 페이지에서 다음 설정으로 새 `Web` 플랫폼 설정을 추가한다.

- **Redirect URI**: `https://your-backstage.com/api/auth/microsoft/handler/frame` (로컬 개발에서는 보통 `http://localhost:7007/api/auth/microsoft/handler/frame`)
- **Front-channel logout Url**: 비워 둔다
- **Implicit grant and hybrid flows**: 모두 체크 해제

**API permissions** 탭에서 `Add Permission`을 누른 다음 `Microsoft Graph` API에 다음 `Delegated` 권한을 추가한다.

- `email`
- `offline_access`
- `openid`
- `profile`
- `User.Read`
- app-config.yaml 파일에 정의한 `Microsoft Graph` API의 선택적 사용자 정의 스코프

회사에서 이 권한에 [관리자 동의](https://learn.microsoft.com/en-us/azure/active-directory/manage-apps/user-admin-consent-overview)를 요구할 수 있다.
회사에서 관리자 동의를 요구하지 않더라도, 관리자 동의를 해 두면 사용자가 Backstage에 처음 접근할 때 각자 동의할 필요가 없으므로 그렇게 하는 편이 나을 수 있다.
관리자 동의를 하려면 디렉터리 관리자가 이 페이지에서 **Grant admin consent for COMPANY NAME** 버튼을 눌러야 한다.

![앱 등록 권한](permissions.png)

기존 앱 등록을 쓰고 있고 Backstage용 클라이언트 시크릿이 이미 있다면 그것을 재사용해도 된다.
없다면 **Certificates & Secrets** 페이지의 **Client secrets** 탭으로 가서 새 클라이언트 시크릿을 만든다.
이 값은 다음 절에서 필요하므로 적어 둔다.

### 클라이언트 시크릿 대신 클라이언트 인증서 사용하기

조직에서 클라이언트 시크릿을 허용하지 않는다면 Backstage는 대신
[인증서 자격 증명](https://learn.microsoft.com/en-us/entra/identity-platform/certificate-credentials)으로 Microsoft Entra ID에 인증할 수 있다.
**Certificates & Secrets** 페이지의 **Certificates** 탭으로 가서 공개 인증서(`.cer`, `.pem`, `.crt`)를 업로드한다.
Backstage에는 인증서와 함께 패스프레이즈가 없는 PEM 형식의 RSA 개인 키가 필요하다.
Backstage는 인가 코드를 교환하거나 토큰을 갱신할 때마다 이 개인 키로 클라이언트 어설션에 서명한다.

## 아웃바운드 네트워크 접근

환경에 방화벽 규칙 등으로 외부 접근 제한이 있다면 Backstage 백엔드가 다음
호스트에 접근할 수 있는지 확인한다.

- `login.microsoftonline.com`: 인가 코드와 액세스 토큰을 받고 교환하는 데 쓴다.
- `graph.microsoft.com`: 사용자 프로필 정보를 가져오는 데 쓴다([이 소스 코드](https://github.com/seanfisher/passport-microsoft/blob/0456aa9bce05579c18e77f51330176eb26373658/lib/strategy.js#L93-L95) 참고).
  이 호스트에 접근할 수 없으면 사용자가 로그인할 때 `Authentication failed, failed to fetch user profile` 오류가 표시될 수 있다.

## 설정

그런 다음 `app-config.yaml`의 최상위 `auth` 설정 아래에 프로바이더 설정을
추가한다.

```yaml
auth:
  environment: development
  providers:
    microsoft:
      development:
        clientId: ${AZURE_CLIENT_ID}
        clientSecret: ${AZURE_CLIENT_SECRET}
        tenantId: ${AZURE_TENANT_ID}
        domainHint: ${AZURE_TENANT_ID}
        signIn:
          resolvers:
            # 다른 리졸버는 https://backstage.io/docs/auth/microsoft/provider#resolvers 를 참고한다
            - resolver: userIdMatchingUserEntityAnnotation
```

Microsoft 프로바이더는 필수 설정 키 세 개로 이루어진 구조다.

- `clientId`: 애플리케이션(클라이언트) ID. App Registration > Overview에서 찾을 수 있다.
- `clientSecret`: 시크릿. App Registration > Certificates & secrets에서 찾을 수 있다.
  대신 `clientCertificate`나 `clientCertificatePath`를 설정할 수도 있다. 아래를 참고한다.
- `tenantId`: 디렉터리(테넌트) ID. App Registration > Overview에서 찾을 수 있다.
- `domainHint`(선택): 보통 `tenantId`와 같다.
  앱 등록이 멀티 테넌트라면 비워 둔다.
  지정하면 다른 테넌트의 계정을 자동으로 걸러 내므로, 여러 테넌트에 계정이 있는 사용자의 로그인 불편이 줄어든다.
  자세한 내용은 [홈 영역 검색(Home Realm Discovery)](https://learn.microsoft.com/en-us/azure/active-directory/manage-apps/home-realm-discovery-policy)을 참고한다.
- `additionalScopes`(선택): 필수 스코프에 더해 요청할 앱 등록 스코프 목록.
- `skipUserProfile`(선택): true이면 `User.Read` 스코프가 있어도 사용자 프로필을 불러오지 않는다. Graph가 아닌 리소스(예: Azure Management API)용 토큰을 얻을 때 프로필을 가져오려고 따로 하는 Microsoft Graph 호출도 하지 않게 된다. 성능 최적화 옵션이며, `email` OAuth2 스코프가 있을 때 얻는 `spec.profile.email`의 이메일 주소만 필요한 리졸버와 함께 쓸 수 있다.
- `sessionDuration`(선택): 사용자 세션의 수명.

클라이언트 인증서로 인증하려면 `clientSecret`을 `clientCertificate`(개인 키를 포함한 PEM 인코딩 인증서)나 `clientCertificatePath`(그 인증서가 담긴 파일 경로) 중 정확히 하나로 바꾼다.

```yaml
auth:
  providers:
    microsoft:
      development:
        clientId: ${AZURE_CLIENT_ID}
        clientCertificatePath: /path/to/cert.pem # 또는 clientCertificate: ${AZURE_CLIENT_CERTIFICATE}
        tenantId: ${AZURE_TENANT_ID}
```

<a id="resolvers"></a>

### 리졸버

이 프로바이더에는 바로 쓸 수 있는 리졸버가 여럿 들어 있다.

- `emailMatchingUserEntityProfileEmail`: 인증 프로바이더의 이메일 주소를 `spec.profile.email`이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.
- `emailLocalPartMatchingUserEntityName`: 인증 프로바이더 이메일 주소의 [로컬 부분](https://en.wikipedia.org/wiki/Email_address#Local-part)을 `name`이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.
- `emailMatchingUserEntityAnnotation`: 인증 프로바이더의 이메일 주소를 `microsoft.com/email` 어노테이션 값이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.
- `userIdMatchingUserEntityAnnotation`: 인증 프로바이더의 사용자 프로필 ID를 `graph.microsoft.com/user-id` 어노테이션 값이 일치하는 User 엔티티와 매칭한다. 프로필에 이메일이 없는 사용자를 판단할 때 권장하는 리졸버다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.

:::note

리졸버는 순서대로 시도되며, `NotFoundError`를 던질 때만 다음 리졸버로 넘어간다.

:::

이 리졸버들이 맞지 않으면 사용자 정의 리졸버를 만들 수 있다. 로그인 아이덴티티와 리졸버 문서의 [사용자 정의 리졸버 만들기](../identity-resolver.md#building-custom-resolvers) 절에서 다룬다.

## 백엔드 설치

백엔드에 프로바이더를 추가하려면 먼저 다음 명령을 실행해 패키지를 설치한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-microsoft-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend-module-microsoft-provider'));
/* highlight-add-end */
```

## Backstage 프론트엔드에 프로바이더 추가하기

프론트엔드에 프로바이더를 추가하려면 [로그인 페이지에 프로바이더 추가하기](../index.md#sign-in-configuration)에
나온 대로 `microsoftAuthApiRef` 참조와 `SignInPage` 컴포넌트를 추가한다.
