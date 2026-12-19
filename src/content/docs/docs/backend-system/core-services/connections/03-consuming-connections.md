---
title: 커넥션 소비하기
slug: docs/backend-system/core-services/connections/consuming-connections
description: Backstage 백엔드 플러그인이나 모듈에서 커넥션을 선언하고 조회한다
---

백엔드 플러그인이나 모듈은 [커넥션 선언](./01-concepts.md#connection-declaration)을
추가하고, 플러그인 범위의 [커넥션 서비스](./01-concepts.md#connection-service)를
요청한 뒤, [조회 쿼리](./01-concepts.md#lookup-queries)와 자신이 이해하는
[인증 방식](./01-concepts.md#authentication-method)을 넘겨
`ConnectionsService.find`를 호출해 커넥션을 소비한다.

:::caution[실험적 서비스]
공개 패키지 `@backstage/connections`에는 공유 서비스 계약, 커넥션 유형, 타입
헬퍼가 들어 있다. 실험적 서비스 참조와 `declareConnection` 헬퍼는
`@backstage/backend-plugin-api/alpha`에서 가져온다. 두 API 모두 실험적 기능이다.
서비스 구현은 내부에 남아 있으므로 플러그인은 `@backstage/connections-node`에
의존하지 않아야 한다.
:::

`@backstage/backend-defaults`의 `createBackend`로 만든 백엔드에는 기본 커넥션
서비스가 들어 있다. `startTestBackend`를 쓰는 테스트에도 들어 있다.
`createSpecializedBackend`를 쓰는 사용자 정의 백엔드는
`@backstage/backend-defaults/alpha`의 `connectionsServiceFactory`를 설치할 수 있다.

## 백엔드 플러그인으로 시작하기

`app-config.yaml`에 GitHub 커넥션을 설정하고, 백엔드 환경으로 `GITHUB_TOKEN`을
제공한다.

```yaml title="app-config.yaml"
connections:
  - type: github
    baseUrl: https://github.com/
    auth:
      - method: token
        token: ${GITHUB_TOKEN}
```

<a id="declare-and-resolve-the-connection"></a>

### 커넥션 선언하고 가져오기

플러그인과 모듈은 `register` 중에, `registerInit`을 호출하기 전에 유형마다
선언한다. 선언을 조회와 분리하는 이유는
[커넥션 선언 개념](./01-concepts.md#connection-declaration)을 본다.

```ts
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import {
  connectionsServiceRef,
  declareConnection,
} from '@backstage/backend-plugin-api/alpha';

export const examplePlugin = createBackendPlugin({
  pluginId: 'example',
  register(reg) {
    declareConnection(reg, {
      type: 'github',
      description: 'Reads repository metadata from GitHub',
    });

    reg.registerInit({
      deps: {
        connections: connectionsServiceRef,
        logger: coreServices.logger,
      },
      async init({ connections, logger }) {
        const connection = await connections.find({
          type: 'github',
          query: { url: 'https://github.com/backstage/backstage' },
          authMethods: ['app', 'token'],
        });
        logger.info(`Resolved GitHub connection for ${connection.baseUrl}`);
      },
    });
  },
});
```

내보낸 플러그인을 `createBackend`로 만든 백엔드에 추가한다.

```ts
import { createBackend } from '@backstage/backend-defaults';
import { examplePlugin } from './examplePlugin';

const backend = createBackend();
backend.add(examplePlugin);
backend.start();
```

플러그인 예제는 백엔드 진입점 옆에 `examplePlugin.ts`로 저장한다. 시작할 때
플러그인은 설정된 커넥션을 가져와 인증 값이 아닌 호스트만 로그에 남긴다. 이
백엔드에는 커넥션 서비스를 따로 설치할 필요가 없다. 커넥션을 가져와도 GitHub에
접속하거나 토큰이 동작하는지 확인하지는 않는다.

선언은 플러그인이나 모듈 등록 하나에 적용된다. 모듈이 GitHub를 쓰고 그 부모
플러그인도 GitHub를 쓰면, 두 등록 모두 `github` 유형을 선언한다.

런타임은 선언하지 않은 조회를 거부한다. 이렇게 하면 플러그인 메타데이터에서 커넥션
사용이 드러나고, 플러그인이 설정된 자격 증명 유형을 아무것이나 요청하지 못한다.

## 호스트 기반 커넥션 조회하기

호스트 기반 유형은 URL이 담긴 쿼리를 받는다. 서비스는 URL을 파싱해 `baseUrl`의
호스트가 일치하는 커넥션을 고른다.

```ts
const connection = await connections.find({
  type: 'github',
  query: {
    url: 'https://github.com/backstage/backstage',
  },
  authMethods: ['app', 'token'],
});

connection.baseUrl; // string
connection.auth.method; // 'app' | 'token'
```

`type`과 `authMethods`의 리터럴 값으로 TypeScript가 타입을 추론한다. 이 예제에서
결과는 GitHub 커넥션이고, `connection.auth`에는 앱 인증이나 토큰 인증이 들어갈 수
있다. 방식별 필드에 접근하기 전에 `connection.auth.method`로 타입을 좁힌다.

:::caution[인증 값은 만료될 수 있다]
`ConnectionsService.find`는 정적 설정이나 부트스트랩 자료를 반환한다. 반환한
토큰이 아직 유효한지 확인하거나, 만료를 추적하거나, 갱신하지 않는다. 인증 방식의
라이프사이클이 동적이면 별도의 자격 증명 프로바이더를 쓴다. 커넥션 서비스의
[한계](./01-concepts.md#limitations)를 본다.
:::

`authMethods`는 소비자가 처리하도록 구현된
[인증 방식](./01-concepts.md#authentication-method)의 비어 있지 않은 목록이다.
대체 순서를 정하는 선호 목록이 아니다. 커넥션 유형이 먼저
[인증 항목](./01-concepts.md#authentication-entry)을 고르고, 그다음 서비스가
선택된 방식을 소비자가 지원하는지 확인한다.

## 여러 인증 방식 처리하기

유스케이스상 어떤 방식을 제외해야 하는 경우가 아니라면 커넥션 유형의 모든 인증
방식을 지원하기를 권장한다. 그러면 도입 조직이 플러그인을 바꾸지 않고도 인증
방법을 고를 수 있다. `authMethods`에 나열한 방식마다 처리를 구현한다. 방식을
나열한다고 해서 자격 증명 교환이나 갱신이 저절로 구현되지는 않는다.

GitHub 예제는 `app`과 `token` 인증을 모두 받는다. GitHub는 인증 없는 접근을 위한
`none`도 지원하므로, 유스케이스가 인증 없는 요청을 허용하면 `none`도 넣는다.

코드가 처리할 수 있는 방식을 모두 나열한 뒤, 반환된 구별된 유니언(discriminated
union)을 `connection.auth.method`로 좁힌다.

```ts
const connection = await connections.find({
  type: 'github',
  query: { url: repositoryUrl },
  authMethods: ['app', 'token'],
});

switch (connection.auth.method) {
  case 'token':
    return createClientWithToken({
      baseUrl: connection.baseUrl,
      token: connection.auth.token,
    });
  case 'app':
    return createClientWithGitHubApp({
      baseUrl: connection.baseUrl,
      appId: connection.auth.appId,
      privateKey: connection.auth.privateKey,
      clientId: connection.auth.clientId,
      clientSecret: connection.auth.clientSecret,
    });
}
```

앱 필드는 설치 토큰이 아니라 정적 자격 증명이다. `createClientWithGitHubApp`
계층은 커넥션 서비스와 별개이며, 토큰 교환과 캐싱을 맡는다.

## AWS 계정 조회하기

`aws` 유형은 계정 번호, ARN, 또는 둘 다를 받는다.

```ts
const connection = await connections.find({
  type: 'aws',
  query: {
    arn: 'arn:aws:iam::123456789012:role/BackstageReadRole',
  },
  authMethods: ['account'],
});

connection.auth.method; // 'account'
connection.auth.accountId; // string | undefined
connection.auth.roleName; // string | undefined
```

AWS 커넥션 유형은 ARN에서 계정 번호를 뽑아 계정이 정확히 일치하는 항목이 있으면
그것을 고른다. 없으면 `mainAccount`로 표시한 항목이 설정되어 있을 때 그 항목을
반환한다.

## 커넥션을 받는 함수에 타입 지정하기

헬퍼, 클라이언트 팩토리, 자격 증명 프로바이더가 서비스나 가져온 커넥션을 받을
때는 `@backstage/connections`의 공개 계약을 쓴다.

```ts
import type { Connection, ConnectionsService } from '@backstage/connections';

export async function findGitHubToken(
  connections: ConnectionsService,
  repositoryUrl: string,
): Promise<Connection<'github', 'token'>> {
  return connections.find({
    type: 'github',
    query: { url: repositoryUrl },
    authMethods: ['token'],
  });
}
```

유용한 공개 헬퍼는 다음과 같다.

| 타입                               | 용도                                                                 |
| ---------------------------------- | -------------------------------------------------------------------- |
| `ConnectionsService`               | 플러그인 범위 조회 서비스의 타입                                     |
| `Connection<TType, TAuthMethod>`   | 가져온 커넥션의 타입. 선택된 인증 방식으로 좁힐 수도 있다             |
| `ConnectionTypeKey`                | 내장 유형 키의 유니언                                                |
| `ConnectionAuthMethodKey<TType>`   | 한 유형의 인증 방식 유니언                                           |
| `LookupConnectionType<T>`          | 유형 키를 해당 커넥션 유형 디스크립터로 변환                          |
| `ConnectionAuthValue<TAuthConfig>` | 인증 설정 형태에 프레임워크가 제공하는 인증 제목을 추가               |

프로바이더별 커넥션 형태를 플러그인 패키지에 복사하기보다 이 공유 타입을 쓰는 편이
좋다.

<a id="handle-lookup-errors"></a>

## 조회 오류 처리하기

`find`는 쓸 수 있는 커넥션을 반환하지 못하면 거부(reject)된다. 플러그인이 복구할
수 있는 결과만 처리한다.

```ts
import { InputError, NotAllowedError, NotFoundError } from '@backstage/errors';

try {
  const connection = await connections.find({
    type: 'gitlab',
    query: { url: repositoryUrl },
    authMethods: ['token'],
  });
  return createGitLabClient(connection);
} catch (error) {
  if (error instanceof NotFoundError) {
    logger.info(`No GitLab connection matches ${repositoryUrl}`);
    return undefined;
  }
  if (error instanceof NotAllowedError) {
    throw new InputError(
      'The GitLab connection does not provide an authentication method this plugin supports',
    );
  }
  throw error;
}
```

선언하지 않은 커넥션 오류를 단순히 커넥션이 없는 경우로 잡아 처리하지 않는다.
빠진 선언을 플러그인이나 모듈 등록에 추가한다.

<a id="keep-connection-data-on-the-backend"></a>

## 커넥션 데이터는 백엔드에 둔다

가져온 커넥션에는 비밀 값이 들어 있을 수 있다. 선택된 방식이 `none`이더라도 반환된
객체를 민감 정보로 다룬다.

- 커넥션 전체나 인증 값을 로그에 남기지 않는다.
- 백엔드 HTTP 라우트로 커넥션 객체를 반환하지 않는다.
- 서비스를 프론트엔드 플러그인에 직접 노출하지 않는다.
- 클라이언트나 자격 증명 프로바이더에 필요한 최소한의 필드만 넘긴다.
- 자격 증명마다 붙은 권한은 외부 시스템이 강제하게 한다.

<a id="known-credential-providers"></a>

## 알려진 자격 증명 프로바이더

일부 인증 방식은 부트스트랩 자료를 반환하며, 자격 증명 프로바이더가 이를 쓸 수 있는
단기 자격 증명으로 교환해야 한다. 아래 표는 이 단계가 필요한 내장 방식과 프로바이더가
맡는 일을 정리한 것이다.

| 프로바이더                          | 커넥션 유형                                                                                           | 인증 방식                                 | 프로바이더가 하는 일                                                         |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------- |
| GitHub App                          | [`github`](./types/github.md)                                                                         | `app`                                     | 애플리케이션 ID와 개인 키를 설치 토큰으로 교환하고, 토큰 수명 동안 캐시한다 |
| AWS STS                             | [`aws`](./types/aws.md), [`aws-codecommit`](./types/aws-codecommit.md), [`aws-s3`](./types/aws-s3.md) | `account`(`roleName`과 함께), `assumeRole` | STS로 역할을 위임받아 임시 세션 자격 증명을 얻고, 만료 전에 갱신한다          |
| Azure / Entra ID 클라이언트 자격 증명 | [`azure`](./types/azure.md), [`azure-blob-storage`](./types/azure-blob-storage.md)                  | `clientCredentials`, `aadCredential`      | Entra ID를 상대로 OAuth 2.0 클라이언트 자격 증명 토큰 교환을 한다            |
| Azure 관리 ID                       | [`azure`](./types/azure.md)                                                                           | `managedIdentity`                         | 실행 중인 호스트에서 쓸 수 있는 관리 ID 엔드포인트에서 토큰을 얻는다          |
| Bitbucket Cloud OAuth               | [`bitbucket-cloud`](./types/bitbucket-cloud.md)                                                       | `oauth`                                   | 클라이언트 ID와 시크릿을 OAuth 2.0 액세스 토큰으로 교환한다                  |
| Google Cloud 서비스 계정            | [`google-gcs`](./types/google-gcs.md)                                                                 | `serviceAccount`                          | 서비스 계정 키로 JWT에 서명하고, 이를 Google 액세스 토큰으로 교환한다         |

`token`, `basic`, `pat`, `accessKey`, `accountKey`처럼 여기에 없는 인증 방식은
중간 교환 단계 없이 바로 쓸 수 있는 자격 증명을 반환한다.

설정과 범위 지정 예제는 [커넥션 설정과 관리](./02-configuring-connections.md)를
본다.
