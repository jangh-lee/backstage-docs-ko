---
title: Bitbucket Cloud 커넥션
description: Bitbucket Cloud 커넥션을 설정하고 소비한다
---

`bitbucket-cloud` 커넥션 유형은 Bitbucket Cloud 호스트를 나타낸다.
[멀티톤 카디널리티](../01-concepts.md#cardinality)이고 `host`
[조회 전략](../01-concepts.md#lookup-strategies)을 쓴다.

## Bitbucket Cloud 설정하기

```yaml title="app-config.yaml"
connections:
  - type: bitbucket-cloud
    baseUrl: https://bitbucket.org/
    auth:
      - method: appPassword
        username: ${BITBUCKET_USERNAME}
        appPassword: ${BITBUCKET_APP_PASSWORD}
```

## 커넥션 필드

| 필드      | 타입     | 필수 | 설명                                                  |
| --------- | -------- | ---- | ----------------------------------------------------- |
| `baseUrl` | `string` | 예   | 인스턴스의 HTTP(S) 기본 URL. 조회에 이 URL의 호스트를 쓴다 |

## 인증 방식

| 방식          | 필드           | 타입     | 필수 | 설명                                    |
| ------------- | -------------- | -------- | ---- | --------------------------------------- |
| `none`        | 없음           | —        | —    | 인증 필드를 받지 않는다                 |
| `token`       | `username`     | `string` | 예   | 토큰에 연결된 Bitbucket 사용자 이름     |
| `token`       | `token`        | `string` | 예   | Bitbucket 액세스 토큰                   |
| `appPassword` | `username`     | `string` | 예   | 앱 비밀번호에 연결된 Bitbucket 사용자 이름 |
| `appPassword` | `appPassword`  | `string` | 예   | Bitbucket 앱 비밀번호                   |
| `oauth`       | `clientId`     | `string` | 예   | OAuth 클라이언트 ID                     |
| `oauth`       | `clientSecret` | `string` | 예   | OAuth 클라이언트 시크릿                 |

`oauth` 방식은 정적 클라이언트 자격 증명을 반환한다. 이를 쓸 수 있는 액세스 토큰으로
교환하는 일은 자격 증명 프로바이더가 맡는다.

소비자에게 공개 Bitbucket 콘텐츠만 필요하면 `none`을 명시적으로 쓴다.

## 조회와 선택

소비자는 Bitbucket URL이 담긴 [조회 쿼리](../01-concepts.md#lookup-queries)를
넘긴다. 서비스는 `baseUrl` 호스트가 파싱한 URL 호스트와 정확히 일치하는 커넥션을
고른다.

호출한 플러그인에 보이는 인증 항목이 여러 개면 처음 보이는 항목을 고른다. 특정
플러그인에 다른 자격 증명을 주려면 [플러그인 범위 지정](../01-concepts.md#plugin-scoping)을
쓴다. 그렇지 않으면 설정 순서에 따라 선택되는 항목이 정해진다. 선택된 방식은 소비자의
`authMethods` 목록에 있어야 한다.

## Bitbucket Cloud 커넥션 소비하기

```ts
const connection = await connections.find({
  type: 'bitbucket-cloud',
  query: { url: 'https://bitbucket.org/acme/example' },
  authMethods: ['token', 'appPassword', 'oauth', 'none'],
});

if (connection.auth.method === 'appPassword') {
  connection.auth.username; // string
  connection.auth.appPassword; // string
}
```

[내장 커넥션 유형 목록](../04-built-in-connection-types.md)으로 돌아간다.
