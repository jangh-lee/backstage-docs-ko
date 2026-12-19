---
title: Harness 커넥션
description: Harness 커넥션을 설정하고 사용한다
---

`harness` 커넥션 유형은 Harness 호스트를 나타낸다.
[멀티톤 카디널리티](../01-concepts.md#cardinality)를 가지며 `host`
[조회 전략](../01-concepts.md#lookup-strategies)을 사용한다.

## Harness 설정

```yaml title="app-config.yaml"
connections:
  - type: harness
    baseUrl: https://app.harness.io/
    auth:
      - method: token
        token: ${HARNESS_TOKEN}
        apiKey: ${HARNESS_API_KEY}
```

## 커넥션 필드

| 필드      | 유형     | 필수 | 설명                                                    |
| --------- | -------- | ---- | ------------------------------------------------------- |
| `baseUrl` | `string` | 예   | 인스턴스의 HTTP(S) 기본 URL. 이 URL의 호스트로 조회한다. |

## 인증 방식

Harness는 인증이 필요하며 `none` 방식을 지원하지 않는다.

| 방식    | 필드     | 유형     | 필수   | 설명                |
| ------- | -------- | -------- | ------ | ------------------- |
| `token` | `token`  | `string` | 예     | Harness 인증 토큰.  |
| `token` | `apiKey` | `string` | 아니요 | 추가 Harness API 키. |

선택 항목인 `apiKey`는 두 값이 모두 필요한 사용자를 위해 토큰과 함께
반환된다.

## 조회와 선택

사용하는 쪽은 Harness URL이 담긴 [조회 쿼리](../01-concepts.md#lookup-queries)를
넘긴다. 서비스는 `baseUrl`의 호스트가 파싱한 URL의 호스트와 정확히 일치하는
커넥션을 선택한다.

호출한 플러그인이 볼 수 있는 토큰 항목이 둘 이상이면 처음 보이는 항목을
선택한다. 특정 플러그인에 다른 자격 증명을 주려면
[플러그인 범위 지정](../01-concepts.md#plugin-scoping)을 사용한다. 그렇지 않으면
설정 순서에 따라 선택할 항목이 정해진다.

## Harness 커넥션 사용

```ts
const connection = await connections.find({
  type: 'harness',
  query: { url: 'https://app.harness.io/ng/account/example' },
  authMethods: ['token'],
});

connection.baseUrl; // string
connection.auth.method; // 'token'
connection.auth.token; // string
connection.auth.apiKey; // string | undefined
```

[내장 커넥션 유형 목록](../04-built-in-connection-types.md)으로 돌아간다.
