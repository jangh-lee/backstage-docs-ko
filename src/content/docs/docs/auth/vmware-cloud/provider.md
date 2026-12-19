---
title: VMware Cloud 인증 프로바이더
description: Backstage에 VMware Cloud를 인증 프로바이더로 추가하기
sidebar:
  label: VMware Cloud
---

Backstage에는 사용자가 VMware Cloud 계정으로 로그인할 수 있게 해 주는 인증
프로바이더 모듈이 들어 있다. 이 페이지에서는 이 기능을 활성화하기 위해 VMware
Cloud Console과 Backstage 앱에서 해야 할 작업을 설명한다.

## VMware Cloud Console에서 OAuth 앱 만들기

1. [VMware Cloud Console](https://console.cloud.vmware.com)에 로그인한다.
1. [Identity & Access Management > OAuth Apps](https://console.cloud.vmware.com/csp/gateway/portal/#/consumer/usermgmt/oauth-apps)로
   이동해 [Owned Apps](https://console.cloud.vmware.com/csp/gateway/portal/#/consumer/usermgmt/oauth-apps/owned-apps/view)
   탭을 누른다. Organization Owner나 Administrator가 아니라 Member일 뿐이라면,
   역할에 **Developer** 체크 박스가 선택되어 있지 않은 한 이 메뉴 항목이 보이지
   않는다(자세한 내용은 [Organization roles and permissions](https://docs.vmware.com/en/VMware-Cloud-services/services/Using-VMware-Cloud-Services/GUID-C11D3AAC-267C-4F16-A0E3-3EDF286EBE53.html#organization-roles-and-permissions-0)
   문서를 참고한다).
1. **Create App**을 누르고 'Web/Mobile app'을 고른 뒤 **Continue**를 누른다.
1. 다음을 제외하고 기본 설정을 쓴다.
   - `App Name`과 `App Description`은 원하는 대로 정한다.
   - `Redirect URIs`: `${baseUrl}/api/auth/vmwareCloudServices/handler/frame`.
     여기서 `baseUrl`은 Backstage 백엔드에 접근하는 URL이다.
     VMware Cloud는 `http://` 스킴과 `localhost` 호스트 이름의 조합을
     지원하지 않으므로, 로컬에서 테스트할 때는 백엔드 기본 URL을
     `http://127.0.0.1:7007`로 설정하면 도움이 될 수 있다.
   - `Refresh Token`: `Issue refresh token`을 선택한다. 사용자가 브라우저를
     새로 고칠 때 다시 로그인하지 않게 하려면 갱신 토큰이 필요하다.
   - `Define Scopes`: 아래쪽의 `OpenID`를 선택한다.
1. **Create**를 누른다.
1. 결과로 뜨는 모달에서 `App ID`를 적어 둔다. 이것이 Backstage가 쓸 클라이언트
   ID다.

## 설정

`app-config.yaml`의 최상위 `auth` 설정 아래에 다음을 추가한다.

```yaml
auth:
  session:
    secret: your session secret
  environment: development
  providers:
    vmwareCloudServices:
      development:
        clientId: ${APP_ID}
        organizationId: ${ORG_ID}
        ## 사용자 세션 수명을 지정하려면 주석을 해제한다
        # sessionDuration: { hours: 24 } # `ms` 라이브러리 형식(예: '24h', '2 days'), ISO 기간, 코드에서 쓰는 "human duration"을 지원한다
        signIn:
          resolvers:
            # 다른 리졸버는 https://backstage.io/docs/auth/vmware-cloud/provider#resolvers 를 참고한다
            - resolver: emailMatchingUserEntityProfileEmail
```

`APP_ID`는 OAuth 앱을 만들 때 받은 ID이고, `ORG_ID`는 로그인을 활성화하려는
VMware Cloud 조직의 [긴 ID](https://docs.vmware.com/en/VMware-Cloud-services/services/Using-VMware-Cloud-Services/GUID-CF9E9318-B811-48CF-8499-9419997DC1F8.html#view-the-organization-id-1)다.

:::note

VMware Cloud는 OAuth 앱이 인가 코드 흐름을 수행할 때
[PKCE](https://oauth.net/2/pkce/)를 쓰도록 요구한다. 이 프로바이더가 쓰는
라이브러리는 이를 위해 Express 세션 미들웨어가 필요하다. 따라서
`auth.session.secret` 아래의 `your session secret` 값을 Backstage가 설정하는
세션 쿠키에 서명하는 키로 쓸, 길고 복잡하며 고유한 문자열로 바꿔야 한다.

:::

### 선택 사항

- `sessionDuration`: 사용자 세션의 수명이다.

<a id="resolvers"></a>

### 리졸버

이 프로바이더에는 바로 쓸 수 있는 리졸버가 몇 가지 들어 있다.

- `emailMatchingUserEntityProfileEmail`: 인증 프로바이더의 이메일 주소를 `spec.profile.email`이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.
- `emailLocalPartMatchingUserEntityName`: 인증 프로바이더의 이메일 주소 중 [로컬 파트](https://en.wikipedia.org/wiki/Email_address#Local-part)를 `name`이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.

:::note

리졸버는 순서대로 시도하며, `NotFoundError`를 던진 경우에만 다음 리졸버로 넘어간다.

:::

이 리졸버들이 필요에 맞지 않으면 사용자 정의 리졸버를 만들 수 있다. 자세한 내용은 로그인 아이덴티티와 리졸버 문서의 [사용자 정의 리졸버 만들기](../identity-resolver.md#building-custom-resolvers) 절을 참고한다.

## 백엔드 설치

백엔드에 프로바이더를 추가하려면 먼저 다음 명령으로 패키지를 설치한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-vmware-cloud-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(
  import('@backstage/plugin-auth-backend-module-vmware-cloud-provider'),
);
/* highlight-add-end */
```

## Backstage 프론트엔드에 프로바이더 추가하기

프론트엔드에 프로바이더를 추가하려면
[로그인 페이지에 프로바이더 추가하기](../index.md#sign-in-configuration)에 나온 대로
`vmwareCloudAuthApiRef` 참조와 `SignInPage` 컴포넌트를 추가한다.
