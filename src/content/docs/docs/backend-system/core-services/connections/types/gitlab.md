---
title: GitLab 커넥션
description: GitLab 커넥션을 설정하고 소비한다
---

`gitlab` 커넥션 유형은 GitLab이나 자체 관리형 GitLab 호스트를 나타낸다.
[멀티톤 카디널리티](../01-concepts.md#cardinality)이고 `host`
[조회 전략](../01-concepts.md#lookup-strategies)을 쓴다.

## GitLab 설정하기

```yaml title="app-config.yaml"
connections:
  - type: gitlab
    baseUrl: https://gitlab.example.com
    apiBaseUrl: https://gitlab.example.com/api/v4
    auth:
      - method: token
        token: ${GITLAB_TOKEN}
```

## 커넥션 필드

| 필드         | 타입     | 필수   | 설명                       |
| ------------ | -------- | ------ | -------------------------- |
| `apiBaseUrl` | `string` | 아니요 | GitLab API의 기본 URL      |
| `baseUrl`    | `string` | 예     | GitLab 인스턴스의 기본 URL |

## 인증 방식

| 방식    | 필드    | 타입     | 필수 | 설명                    |
| ------- | ------- | -------- | ---- | ----------------------- |
| `none`  | 없음    | —        | —    | 인증 필드를 받지 않는다 |
| `token` | `token` | `string` | 예   | GitLab 액세스 토큰      |

소비자에게 공개 GitLab 콘텐츠만 필요하면 `none`을 명시적으로 쓴다.

## 조회와 선택

소비자는 GitLab URL이 담긴 [조회 쿼리](../01-concepts.md#lookup-queries)를 넘긴다.
서비스는 `baseUrl` 호스트가 파싱한 URL 호스트와 정확히 일치하는 커넥션을 고른다.

호출한 플러그인에 보이는 인증 항목이 여러 개면 처음 보이는 항목을 고른다. 특정
플러그인에 다른 토큰을 주려면 [플러그인 범위 지정](../01-concepts.md#plugin-scoping)을
쓴다. 그렇지 않으면 설정 순서에 따라 선택되는 항목이 정해진다.

## GitLab 커넥션 소비하기

```ts
const connection = await connections.find({
  type: 'gitlab',
  query: { url: 'https://gitlab.example.com/acme/example' },
  authMethods: ['token', 'none'],
});

connection.baseUrl; // string
connection.apiBaseUrl; // string | undefined

if (connection.auth.method === 'token') {
  connection.auth.token; // string
}
```

[내장 커넥션 유형 목록](../04-built-in-connection-types.md)으로 돌아간다.
