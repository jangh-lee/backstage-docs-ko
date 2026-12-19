---
title: Azure EasyAuth 프로바이더
slug: docs/auth/microsoft/easy-auth
description: Backstage에 Azure EasyAuth 프록시를 인증 프로바이더로 추가하기
sidebar:
  label: Azure Easy Auth
---

Backstage `core-plugin-api` 패키지에는 Microsoft 인증 프로바이더가 들어 있다. 이 프로바이더는 Azure App Services처럼 Easy Auth를 지원하고 Azure에서 호스팅되는 PaaS 서비스에서 Microsoft Entra ID(이전 이름 Azure Active Directory)로 사용자를 인증할 수 있다.

## Azure 설정

Azure 설정 방법은 Backstage를 호스팅하는 Azure 서비스에 따라 다르다.

### Azure App Services

App Services에서 EasyAuth를 쓰려면 Entra ID(이전 이름 Azure Active Directory) 인증을 켠다.
토큰 저장소도 활성화해야 한다.

다음 예시는 bicep 템플릿으로 이를 설정하는 방법을 보여 준다.

```bicep
resource webApp 'Microsoft.Web/sites@2022-03-01' existing = {
  name: 'MY-WEBAPP-NAME'

  resource authConfig 'config' = {
    name: 'authsettingsV2'
    properties: {
      globalValidation: {
        redirectToProvider: 'AzureActiveDirectory'
        requireAuthentication: true
        unauthenticatedClientAction: 'RedirectToLoginPage'
      }
      login: {
        tokenStore: {
          enabled: true
        }
      }
      platform: {
        enabled: true
      }
      identityProviders: {
        azureActiveDirectory: {
          enabled: true
          login: {
            loginParameters: [ 'domain_hint=MYCOMPANY.COM' ]
          }
          registration: {
            clientId: 'CLIENT-ID'
            clientSecretSettingName: 'CLIENT-SECRET-NAME'
            openIdIssuer: 'https://sts.windows.net/${tenant().tenantId}/v2.0'
          }
        }
      }
    }
  }
}
```

## 설정

`app-config.yaml`의 최상위 `auth` 설정 아래에 다음을 추가한다.

```yaml title="app-config.yaml"
auth:
  providers:
    azureEasyAuth:
      signIn:
        resolvers:
          # 다른 리졸버는 https://backstage.io/docs/auth/microsoft/easy-auth#resolvers 를 참고한다
          - resolver: idMatchingUserEntityAnnotation
```

<a id="resolvers"></a>

### 리졸버

이 프로바이더에는 바로 쓸 수 있는 리졸버가 여럿 들어 있다.

- `emailMatchingUserEntityProfileEmail`: 인증 프로바이더의 이메일 주소를 `spec.profile.email`이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.
- `emailLocalPartMatchingUserEntityName`: 인증 프로바이더 이메일 주소의 [로컬 부분](https://en.wikipedia.org/wiki/Email_address#Local-part)을 `name`이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.
- `idMatchingUserEntityAnnotation`: 인증 프로바이더의 사용자 ID를 `graph.microsoft.com/user-id` 어노테이션이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.

:::note

리졸버는 순서대로 시도되며, `NotFoundError`를 던질 때만 다음 리졸버로 넘어간다.

:::

이 리졸버들이 맞지 않으면 사용자 정의 리졸버를 만들 수 있다. 로그인 아이덴티티와 리졸버 문서의 [사용자 정의 리졸버 만들기](../identity-resolver.md#building-custom-resolvers) 절에서 다룬다.

## 백엔드 설치

백엔드에 프로바이더를 추가하려면 먼저 다음 명령을 실행해 패키지를 설치한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-azure-easyauth-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(
  import('@backstage/plugin-auth-backend-module-azure-easyauth-provider'),
);
/* highlight-add-end */
```

## Backstage 프론트엔드에 프로바이더 추가하기

로그인 페이지를 설정하고 로컬 개발에서도 매끄럽게 동작하게 하는 방법은 [프록시 프로바이더로 로그인하기](../index.md#sign-in-with-proxy-providers)를 참고한다. 프로바이더 이름으로는 `azureEasyAuth`를 쓴다.

[사용자 정의 로그인 리졸버를 제공한다면](../identity-resolver.md#building-custom-resolvers) `signIn` 블록은 통째로 생략해도 된다.
