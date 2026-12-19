---
title: GitHub 커넥션
description: GitHub 커넥션을 설정하고 소비한다
---

`github` 커넥션 유형은 GitHub나 GitHub Enterprise 호스트를 나타낸다.
[멀티톤 카디널리티](../01-concepts.md#cardinality)이고 `host`
[조회 전략](../01-concepts.md#lookup-strategies)을 쓴다.

GitHub는 유형 전용 [인증 선택](../01-concepts.md#what-happens-during-find)을
제공하므로, 호스트 하나에서 조직마다 다른 GitHub App을 쓸 수 있다.

## GitHub 설정하기

```yaml title="app-config.yaml"
connections:
  - type: github
    title: Public GitHub
    baseUrl: https://github.com/
    apiBaseUrl: https://api.github.com
    rawBaseUrl: https://raw.githubusercontent.com
    auth:
      - method: app
        title: Backstage organization app
        appId: ${GITHUB_APP_ID}
        privateKey: ${GITHUB_APP_PRIVATE_KEY}
        clientId: ${GITHUB_APP_CLIENT_ID}
        clientSecret: ${GITHUB_APP_CLIENT_SECRET}
        orgs:
          - backstage
      - method: token
        title: Fallback token
        token: ${GITHUB_TOKEN}
```

`orgs`에는 조직 이름을 소문자로 쓴다. 조회 URL에서 파싱한 조직 이름은 비교 전에
소문자로 정규화된다.

## 커넥션 필드

| 필드         | 타입     | 필수   | 설명                                                              |
| ------------ | -------- | ------ | ----------------------------------------------------------------- |
| `baseUrl`    | `string` | 예     | 인스턴스의 HTTP(S) 기본 URL. 조회에 이 URL의 호스트를 쓴다         |
| `apiBaseUrl` | `string` | 아니요 | GitHub API의 기본 URL. GitHub Enterprise에서는 명시적으로 설정한다 |
| `rawBaseUrl` | `string` | 아니요 | 리포지터리 원본 콘텐츠를 가져올 때 쓰는 기본 URL                   |

## 인증 방식

| 방식    | 필드            | 타입               | 필수   | 설명                                                    |
| ------- | --------------- | ------------------ | ------ | ------------------------------------------------------- |
| `none`  | 없음            | —                  | —      | 인증 필드를 받지 않는다                                 |
| `token` | `token`         | `string`           | 예     | GitHub 액세스 토큰                                      |
| `app`   | `appId`         | `string \| number` | 예     | GitHub App ID                                           |
| `app`   | `privateKey`    | `string`           | 예     | GitHub App 개인 키                                      |
| `app`   | `clientId`      | `string`           | 예     | GitHub App 클라이언트 ID                                |
| `app`   | `clientSecret`  | `string`           | 예     | GitHub App 클라이언트 시크릿                            |
| `app`   | `webhookSecret` | `string`           | 아니요 | 웹훅 페이로드를 검증할 때 쓰는 시크릿                   |
| `app`   | `publicAccess`  | `boolean`          | 아니요 | 앱이 공개 리포지터리에 읽기 전용 접근을 제공할 수 있는지 여부 |
| `app`   | `orgs`          | `string[]`         | 아니요 | 이 앱을 쓰는 조직(소문자)                               |

`app` 방식은 정적 GitHub App 설정을 반환한다. 설치 토큰은 반환하지 않는다. GitHub
자격 증명 프로바이더가 애플리케이션 자격 증명을 토큰으로 교환하고, 토큰 수명 동안
캐시해야 한다.

소비자가 인증 없이 공개 GitHub 콘텐츠에 접근할 수 있으면 `none`을 명시적으로 쓴다.

## 조회와 선택

소비자는 GitHub URL이 담긴 [조회 쿼리](../01-concepts.md#lookup-queries)를 넘긴다.
서비스는 `baseUrl` 호스트가 파싱한 URL 호스트와 정확히 일치하는 커넥션을 고른다.

[플러그인 범위 지정](../01-concepts.md#plugin-scoping)을 적용한 뒤, GitHub는 다음
순서로 인증 항목을 고른다.

1. URL에서 파싱한 조직이 `orgs`에 들어 있는 앱
1. `orgs` 제한이 없는 앱
1. 앱이 정확히 하나만 남았을 때 보이는 유일한 앱
1. 토큰
1. `none` 방식

선택된 방식은 소비자의 `authMethods` 목록에 있어야 한다. 이 목록은 GitHub의 선택
우선순위를 바꾸지 않는다.

## GitHub 커넥션 소비하기

```ts
const connection = await connections.find({
  type: 'github',
  query: { url: 'https://github.com/backstage/backstage' },
  authMethods: ['app', 'token', 'none'],
});

connection.baseUrl; // string
connection.apiBaseUrl; // string | undefined

if (connection.auth.method === 'app') {
  connection.auth.appId; // string | number
  connection.auth.privateKey; // string
}
```

## 선택 예제

서비스는 호스트 커넥션을 고르고, [플러그인 범위 지정](../01-concepts.md#plugin-scoping)을
적용한 다음, 남은 항목에 GitHub의 인증 우선순위를 적용한다. 다음 예제는 서로 독립된
설정이다. 어떤 항목이 선택되었는지 알아보기 쉽도록 인증 항목에 제목을 붙였다.

### 조직별로 앱 선택하기

서로 다른 GitHub App 설치가 필요한 조직마다 앱을 따로 설정하고, 그 뒤에 대체 방식을
둔다.

```yaml title="app-config.yaml"
connections:
  - type: github
    baseUrl: https://github.com/
    auth:
      - method: app
        title: Backstage organization app
        appId: ${GITHUB_BACKSTAGE_APP_ID}
        privateKey: ${GITHUB_BACKSTAGE_PRIVATE_KEY}
        clientId: ${GITHUB_BACKSTAGE_CLIENT_ID}
        clientSecret: ${GITHUB_BACKSTAGE_CLIENT_SECRET}
        orgs:
          - backstage
      - method: app
        title: Acme organization app
        appId: ${GITHUB_ACME_APP_ID}
        privateKey: ${GITHUB_ACME_PRIVATE_KEY}
        clientId: ${GITHUB_ACME_CLIENT_ID}
        clientSecret: ${GITHUB_ACME_CLIENT_SECRET}
        orgs:
          - acme
      - method: token
        title: Fallback token
        token: ${GITHUB_FALLBACK_TOKEN}
      - method: none
        title: Public access
```

URL 경로의 첫 번째 세그먼트에 따라 어떤 조직 전용 앱이 선택될지 정해진다.

```ts
const backstage = await connections.find({
  type: 'github',
  query: { url: 'https://github.com/backstage/backstage' },
  authMethods: ['app', 'token', 'none'],
});

backstage.auth.method; // 'app'
backstage.auth.title; // 'Backstage organization app'

const acme = await connections.find({
  type: 'github',
  query: { url: 'https://github.com/acme/service' },
  authMethods: ['app', 'token', 'none'],
});

acme.auth.method; // 'app'
acme.auth.title; // 'Acme organization app'

const other = await connections.find({
  type: 'github',
  query: { url: 'https://github.com/example/service' },
  authMethods: ['app', 'token', 'none'],
});

other.auth.method; // 'token'
other.auth.title; // 'Fallback token'
```

마지막 조회에서는 `example`에 일치하는 앱이 없다. 보이는 앱이 두 개 남아 있으므로
유일한 앱으로 돌아가는 규칙은 적용되지 않는다. 토큰이 `none`보다 먼저 선택된다. 토큰
항목을 제거하면 같은 조회가 `none` 방식의 `Public access`를 고른다.

### 토큰보다 제한 없는 앱 우선하기

`orgs`가 없거나 빈 `orgs` 목록이 있는 앱은 제한이 없다. 더 구체적인 앱이 없는 모든
조직에 이 앱이 선택된다.

```yaml title="app-config.yaml"
connections:
  - type: github
    baseUrl: https://github.com/
    auth:
      - method: app
        title: Backstage organization app
        appId: ${GITHUB_BACKSTAGE_APP_ID}
        privateKey: ${GITHUB_BACKSTAGE_PRIVATE_KEY}
        clientId: ${GITHUB_BACKSTAGE_CLIENT_ID}
        clientSecret: ${GITHUB_BACKSTAGE_CLIENT_SECRET}
        orgs:
          - backstage
      - method: app
        title: Unrestricted app
        appId: ${GITHUB_DEFAULT_APP_ID}
        privateKey: ${GITHUB_DEFAULT_PRIVATE_KEY}
        clientId: ${GITHUB_DEFAULT_CLIENT_ID}
        clientSecret: ${GITHUB_DEFAULT_CLIENT_SECRET}
      - method: token
        title: Fallback token
        token: ${GITHUB_FALLBACK_TOKEN}
```

```ts
const connection = await connections.find({
  type: 'github',
  query: { url: 'https://github.com/example/service' },
  authMethods: ['app', 'token'],
});

connection.auth.method; // 'app'
connection.auth.title; // 'Unrestricted app'
```

제한 없는 앱이 토큰보다 먼저 선택된다. `backstage` URL이면 여전히 조직 전용 앱이 제한
없는 앱보다 먼저 선택된다.

### 보이는 유일한 앱으로 돌아가기

보이는 앱이 정확히 하나 남으면, 그 앱의 `orgs` 목록에 URL의 조직이 없더라도 그 앱이
선택된다.

```yaml title="app-config.yaml"
connections:
  - type: github
    baseUrl: https://github.com/
    auth:
      - method: app
        title: Backstage organization app
        appId: ${GITHUB_BACKSTAGE_APP_ID}
        privateKey: ${GITHUB_BACKSTAGE_PRIVATE_KEY}
        clientId: ${GITHUB_BACKSTAGE_CLIENT_ID}
        clientSecret: ${GITHUB_BACKSTAGE_CLIENT_SECRET}
        orgs:
          - backstage
      - method: token
        title: Fallback token
        token: ${GITHUB_FALLBACK_TOKEN}
```

```ts
const connection = await connections.find({
  type: 'github',
  query: { url: 'https://github.com/example/service' },
  authMethods: ['app', 'token'],
});

connection.auth.method; // 'app'
connection.auth.title; // 'Backstage organization app'
```

유일한 앱으로 돌아가는 규칙이 토큰으로 돌아가는 규칙보다 앞선다. 따라서 앱의 `orgs`
목록은 선택에 영향을 주지만, 다른 조직에 그 앱이 반환되지 않도록 막는 규칙은 아니다.

### 선호가 아니라 처리 능력 선언하기

`authMethods`의 순서는 GitHub의 선택 우선순위를 덮어쓰지 않는다. 이 목록은 선택된
방식 가운데 소비자가 처리할 수 있는 방식을 선언한다. 위의 앱 하나짜리 설정에서 다음
조회는 토큰으로 돌아가지 않는다.

```ts
await connections.find({
  type: 'github',
  query: { url: 'https://github.com/example/service' },
  authMethods: ['token'],
});
// GitHub가 앱을 선택했지만 소비자가 'app' 방식 지원을 선언하지 않았으므로
// 예외가 발생한다.
```

`token`을 `app`보다 앞에 나열해도 결과는 같다.

```ts
const connection = await connections.find({
  type: 'github',
  query: { url: 'https://github.com/example/service' },
  authMethods: ['token', 'app'],
});

connection.auth.method; // 'app'
```

### 플러그인 범위 지정으로 보이는 항목 바꾸기

플러그인별 인증 항목은 일치하는 플러그인에만 보인다. 또한 GitHub가 선택을 하기 전에
제한 없는 항목보다 앞에 놓인다.

```yaml title="app-config.yaml"
connections:
  - type: github
    baseUrl: https://github.com/
    auth:
      - method: app
        title: Shared app
        appId: ${GITHUB_SHARED_APP_ID}
        privateKey: ${GITHUB_SHARED_PRIVATE_KEY}
        clientId: ${GITHUB_SHARED_CLIENT_ID}
        clientSecret: ${GITHUB_SHARED_CLIENT_SECRET}
      - method: app
        title: Catalog app
        match:
          plugins:
            - catalog
        appId: ${GITHUB_CATALOG_APP_ID}
        privateKey: ${GITHUB_CATALOG_PRIVATE_KEY}
        clientId: ${GITHUB_CATALOG_CLIENT_ID}
        clientSecret: ${GITHUB_CATALOG_CLIENT_SECRET}
```

`catalog` 플러그인에 주입된 커넥션 서비스에서는 두 앱이 모두 보이며, 플러그인 전용
앱을 먼저 검토한다.

```ts
const connection = await connections.find({
  type: 'github',
  query: { url: 'https://github.com/backstage/backstage' },
  authMethods: ['app'],
});

connection.auth.title; // 'Catalog app'
```

다른 플러그인에서는 선택 전에 `Catalog app`이 빠지므로 같은 조회가 `Shared app`을
반환한다. 보이는 항목 여러 개가 같은 선택 단계를 만족하면 처음 보이는 항목이 선택된다.
플러그인에 일치한 항목이 먼저 오고, 그렇지 않으면 설정 순서로 정해진다.

플러그인 범위 설정 예제는
[조직별 GitHub App 선택하기](../02-configuring-connections.md#select-a-github-app-by-organization)를
본다.

[내장 커넥션 유형 목록](../04-built-in-connection-types.md)으로 돌아간다.
