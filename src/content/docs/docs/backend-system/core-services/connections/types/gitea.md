---
title: Gitea 커넥션
description: Gitea 커넥션을 설정하고 소비한다
---

`gitea` 커넥션 유형은 Gitea 호스트를 나타낸다.
[멀티톤 카디널리티](../01-concepts.md#cardinality)이고 `host`
[조회 전략](../01-concepts.md#lookup-strategies)을 쓴다.

## Gitea 설정하기

```yaml title="app-config.yaml"
connections:
  - type: gitea
    baseUrl: https://gitea.example.com
    auth:
      - method: basic
        username: ${GITEA_USERNAME}
        password: ${GITEA_PASSWORD}
```

## 커넥션 필드

| 필드      | 타입     | 필수 | 설명                      |
| --------- | -------- | ---- | ------------------------- |
| `baseUrl` | `string` | 예   | Gitea 인스턴스의 기본 URL |

## 인증 방식

| 방식    | 필드       | 타입     | 필수 | 설명                    |
| ------- | ---------- | -------- | ---- | ----------------------- |
| `none`  | 없음       | —        | —    | 인증 필드를 받지 않는다 |
| `basic` | `username` | `string` | 예   | Gitea 사용자 이름       |
| `basic` | `password` | `string` | 예   | Gitea 비밀번호          |

대상이 인증 없는 접근을 허용하면 `none`을 명시적으로 쓴다.

## 조회와 선택

소비자는 Gitea URL이 담긴 [조회 쿼리](../01-concepts.md#lookup-queries)를 넘긴다.
서비스는 `baseUrl` 호스트가 파싱한 URL 호스트와 정확히 일치하는 커넥션을 고른다.

호출한 플러그인에 보이는 인증 항목이 여러 개면 처음 보이는 항목을 고른다. 특정
플러그인에 다른 자격 증명을 주려면 [플러그인 범위 지정](../01-concepts.md#plugin-scoping)을
쓴다. 그렇지 않으면 설정 순서에 따라 선택되는 항목이 정해진다.

## Gitea 커넥션 소비하기

```ts
const connection = await connections.find({
  type: 'gitea',
  query: { url: 'https://gitea.example.com/acme/example' },
  authMethods: ['basic', 'none'],
});

connection.baseUrl; // string

if (connection.auth.method === 'basic') {
  connection.auth.username; // string
  connection.auth.password; // string
}
```

[내장 커넥션 유형 목록](../04-built-in-connection-types.md)으로 돌아간다.
