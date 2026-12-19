---
title: Google Cloud Storage 커넥션
description: Google Cloud Storage 커넥션을 설정하고 사용한다
---

`google-gcs` 커넥션 유형은 Google Cloud Storage 호스트를 나타낸다.
[멀티톤 카디널리티](../01-concepts.md#cardinality)를 가지며 `host`
[조회 전략](../01-concepts.md#lookup-strategies)을 사용한다.

## Google Cloud Storage 설정

```yaml title="app-config.yaml"
connections:
  - type: google-gcs
    baseUrl: https://storage.googleapis.com/
    auth:
      - method: serviceAccount
        clientEmail: ${GCS_CLIENT_EMAIL}
        privateKey: ${GCS_PRIVATE_KEY}
```

## 커넥션 필드

| 필드      | 유형     | 필수 | 설명                                                    |
| --------- | -------- | ---- | ------------------------------------------------------- |
| `baseUrl` | `string` | 예   | 인스턴스의 HTTP(S) 기본 URL. 이 URL의 호스트로 조회한다. |

## 인증 방식

| 방식             | 필드          | 유형     | 필수 | 설명                                 |
| ---------------- | ------------- | -------- | ---- | ------------------------------------ |
| `none`           | 없음          | —        | —    | 인증 필드를 받지 않는다.             |
| `serviceAccount` | `clientEmail` | `string` | 예   | Google 서비스 계정 클라이언트 이메일. |
| `serviceAccount` | `privateKey`  | `string` | 예   | Google 서비스 계정 개인 키.          |

서비스는 정적인 서비스 계정 설정을 반환한다. 사용할 수 있는 자격 증명을 만들거나
갱신하는 일은 Google Cloud 자격 증명 프로바이더가 맡는다.

공개적으로 읽을 수 있는 오브젝트에는 `none`을 명시적으로 지정한다.

## 조회와 선택

사용하는 쪽은 Google Cloud Storage URL이 담긴 [조회 쿼리](../01-concepts.md#lookup-queries)를
넘긴다. 서비스는 `baseUrl`의 호스트가 파싱한 URL의 호스트와 정확히 일치하는
커넥션을 선택한다.

호출한 플러그인이 볼 수 있는 인증 항목이 둘 이상이면 처음 보이는 항목을
선택한다. 특정 플러그인에 다른 자격 증명을 주려면
[플러그인 범위 지정](../01-concepts.md#plugin-scoping)을 사용한다. 그렇지 않으면
설정 순서에 따라 선택할 항목이 정해진다.

## Google Cloud Storage 커넥션 사용

```ts
const connection = await connections.find({
  type: 'google-gcs',
  query: { url: 'https://storage.googleapis.com/acme/catalog-info.yaml' },
  authMethods: ['serviceAccount', 'none'],
});

if (connection.auth.method === 'serviceAccount') {
  connection.auth.clientEmail; // string
  connection.auth.privateKey; // string
}
```

[내장 커넥션 유형 목록](../04-built-in-connection-types.md)으로 돌아간다.
