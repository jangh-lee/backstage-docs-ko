---
title: Bitbucket 인증 프로바이더
description: Backstage에 Bitbucket OAuth를 인증 프로바이더로 추가하기
sidebar:
  label: Bitbucket
---

Backstage `core-plugin-api` 패키지에는 Bitbucket Cloud로 사용자를 인증하는
Bitbucket 인증 프로바이더가 들어 있다. 이 프로바이더는 Bitbucket Server에서는
동작하지 **않는다**.

## Bitbucket에서 OAuth Consumer 만들기

Bitbucket Cloud 인증을 추가하려면 OAuth Consumer를 만들어야 한다.

`https://bitbucket.org/<your-project-name>/workspace/settings/api`로 이동한다.

Add Consumer를 클릭한다.

로컬 개발용 설정은 다음과 같다.

- Application name: Backstage(또는 사용자 정의 앱 이름)
- Callback URL: `http://localhost:7007/api/auth/bitbucket`
- 나머지는 선택 사항
- (중요) **Permissions: Account - Read, Workspace membership - Read**

## 설정

그런 다음 `app-config.yaml`의 최상위 `auth` 설정 아래에 프로바이더 설정을 추가한다.

```yaml
auth:
  environment: development
  providers:
    bitbucket:
      development:
        clientId: ${AUTH_BITBUCKET_CLIENT_ID}
        clientSecret: ${AUTH_BITBUCKET_CLIENT_SECRET}
        ## 사용자 세션 수명을 설정하려면 주석을 해제한다
        # sessionDuration: { hours: 24 } # `ms` 라이브러리 형식(예: '24h', '2 days'), ISO 기간, 코드에서 쓰는 "사람이 읽는 기간"을 지원한다
        signIn:
          resolvers:
            # 다른 리졸버는 https://backstage.io/docs/auth/bitbucket/provider#resolvers 참고
            - resolver: userIdMatchingUserEntityAnnotation
```

Bitbucket 프로바이더는 설정 키 두 개로 이루어진 구조다.

- `clientId`: Bitbucket에서 생성한 Key. 예:
  `b59241722e3c3b4816e2`
- `clientSecret`: 생성한 Key에 연결된 Secret.

### 선택 항목

- `sessionDuration`: 사용자 세션의 수명.

<a id="resolvers"></a>

### 리졸버

이 프로바이더에는 바로 쓸 수 있는 리졸버가 몇 가지 내장되어 있다.

- `emailMatchingUserEntityProfileEmail`: 인증 프로바이더에서 받은 이메일 주소를 `spec.profile.email` 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.
- `emailLocalPartMatchingUserEntityName`: 인증 프로바이더에서 받은 이메일 주소의 [로컬 파트](https://en.wikipedia.org/wiki/Email_address#Local-part)를 `name` 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.
- `userIdMatchingUserEntityAnnotation`: 인증 프로바이더에서 받은 `userId`를 `bitbucket.org/user-id` 어노테이션 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.
- `usernameMatchingUserEntityAnnotation`: 인증 프로바이더에서 받은 `username`을 `bitbucket.org/username` 어노테이션 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.

:::note

리졸버는 순서대로 시도하며, `NotFoundError`를 던질 때만 건너뛴다.

:::

이 리졸버들이 요구에 맞지 않으면 사용자 정의 리졸버를 만들 수 있다. 방법은 로그인 아이덴티티와 리졸버 문서의 [사용자 정의 리졸버 만들기](../identity-resolver.md#building-custom-resolvers) 절에서 다룬다.

## 백엔드 설치

백엔드에 프로바이더를 추가하려면 먼저 다음 명령을 실행해 패키지를 설치한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-bitbucket-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend-module-bitbucket-provider'));
/* highlight-add-end */
```

## Backstage 프론트엔드에 프로바이더 추가하기

프론트엔드에 프로바이더를 추가하려면 [로그인 페이지에 프로바이더 추가하기](../index.md#sign-in-configuration)에 나온 대로
`bitbucketAuthApi` 참조와 `SignInPage` 컴포넌트를 추가한다.
