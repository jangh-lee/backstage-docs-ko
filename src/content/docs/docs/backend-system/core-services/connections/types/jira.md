---
title: Jira 커넥션
description: Jira 커넥션을 설정하고 사용한다
---

`jira` 커넥션은 Jira Cloud 사이트나 Data Center 설치에 접근할 때 사용한다.
토큰이 요구하면 Cloud API 요청에 별도의 게이트웨이 주소를 쓸 수 있다.

## 설정

### 배포 환경에 맞는 자격 증명 설정

`deployment`를 `cloud` 또는 `datacenter`로 설정한다. Cloud라면
[Cloud Basic 인증 가이드](https://developer.atlassian.com/cloud/jira/platform/basic-auth-for-rest-apis/)에
따라 API 토큰을 만들고 `apiToken`으로 계정 이메일과 함께 설정한다. Data Center라면
[개인 액세스 토큰](https://confluence.atlassian.com/enterprise/using-personal-access-tokens-1026032365.html)을
만들고 `pat`를 사용한다. 두 토큰 방식 모두 공백 없는 비어 있지 않은 토큰이 필요하며,
`apiToken`은 유효한 이메일 주소도 필요하다.

Cloud 요청은 이메일과 토큰을 HTTP Basic 인증으로 보낸다. Data Center 요청은 개인
액세스 토큰을 Bearer 토큰으로 보낸다. 서비스는 배포 환경에 맞지 않는 방식을
거부하며, 플러그인 범위로 지정한 자격 증명도 마찬가지다. `none`은 Jira 설치가
허용하는 공개 읽기에만 사용한다.

```yaml title="app-config.yaml"
connections:
  - type: jira
    deployment: cloud
    baseUrl: https://example.atlassian.net/
    apiBaseUrl: https://api.atlassian.com/ex/jira/00000000-0000-4000-8000-000000000000/
    auth:
      - method: apiToken
        email: reader@example.com
        token: ${JIRA_API_TOKEN}
```

### 사이트 주소와 API 주소 정하기

`baseUrl`은 `https://example.atlassian.net/`처럼 사이트 루트로 설정한다. Data
Center라면 `/jira/`처럼 설치 경로를 포함한다. `baseUrl`과 `apiBaseUrl` 모두에
`/rest`를 넣지 않는다. 사용하는 쪽이 배포 환경에 맞는 REST 경로를 덧붙인다. 두
주소 모두 자격 증명, 쿼리, 프래그먼트가 없는 HTTP 또는 HTTPS 주소를 받는다.
신뢰할 수 없는 네트워크에서는 HTTPS를 사용한다. 경로와 인코딩된 문자는 유지되며,
끝의 슬래시 덕분에 상대 REST 라우트가 설치 루트 아래에 머문다.

범위가 지정된(scoped) Cloud 토큰은 사이트의 cloud ID를 써서 `apiBaseUrl`을
`https://api.atlassian.com/ex/jira/<cloudId>/`로 설정해야 한다. YAML 예시가 이
게이트웨이 형식을 보여 준다. cloud ID를 직접 넣고 토큰 범위에 맞는 주소를 골라야
한다(must). 커넥션은 사이트 URL로 이 값을 알아낼 수 없다. 범위가 지정되지 않은
Cloud 토큰이나 Data Center에서 백엔드가 사이트와 같은 주소를 쓴다면 생략해도 된다.

조회에는 `baseUrl`에 있는 사이트의 호스트와 기본값이 아닌 포트를 쓴다. 게이트웨이
주소로는 사이트를 식별하지 않으며, 한 호스트의 서로 다른 설치 경로는 커넥션을 따로
둘 수 없다. 같은 사이트에 플러그인마다 다른 자격 증명이 필요하면
[플러그인 범위 지정](../01-concepts.md#plugin-scoping)을 사용한다.

## 사용

### 인증된 사용자의 프로필 읽기

[커넥션 의존성을 선언](../03-consuming-connections.md#declare-and-resolve-the-connection)하고,
요청이 Cloud 게이트웨이를 거치더라도 조회에는 Jira 사이트 URL을 넘긴다. 예시는
지원하는 두 토큰 방식을 모두 요청하고, 선택된 자격 증명에 맞춰 Basic 또는 Bearer
인증을 쓰며, Cloud에는 REST API 버전 3을, Data Center에는 버전 2를 고른다.

```ts
import type { ConnectionsService } from '@backstage/connections';
import { ResponseError } from '@backstage/errors';

export async function readJiraProfile(
  connections: ConnectionsService,
  siteUrl: string,
) {
  const connection = await connections.find({
    type: 'jira',
    query: { url: siteUrl },
    authMethods: ['apiToken', 'pat'],
  });
  const version = connection.deployment === 'cloud' ? '3' : '2';
  const url = new URL(
    `rest/api/${version}/myself`,
    connection.apiBaseUrl ?? connection.baseUrl,
  );
  const authorization =
    connection.auth.method === 'apiToken'
      ? `Basic ${Buffer.from(
          `${connection.auth.email}:${connection.auth.token}`,
        ).toString('base64')}`
      : `Bearer ${connection.auth.token}`;
  const response = await fetch(url, {
    redirect: 'error',
    headers: { Authorization: authorization },
  });
  if (!response.ok) {
    throw await ResponseError.fromResponse(response);
  }
  return response.json();
}
```

설정에 게이트웨이가 있으면 요청은
`https://api.atlassian.com/ex/jira/00000000-0000-4000-8000-000000000000/rest/api/3/myself`로
간다. 재정의가 없으면 Cloud 사이트는
`https://example.atlassian.net/rest/api/3/myself`를 쓴다. Data Center 설치 경로나
Cloud 게이트웨이 접두사가 유지되도록 REST 경로는 앞에 슬래시 없이 덧붙인다.

토큰의 유효성, 범위, 권한은 Jira가 검사한다. 예시는 리다이렉트를 거부하고 JSON을
읽기 전에 응답을 확인한다. 공통
[자격 증명 처리 안내](../03-consuming-connections.md#keep-connection-data-on-the-backend)에
따라 이메일과 토큰은 백엔드에 둔다.
