---
title: Snyk 커넥션
description: Snyk 커넥션을 설정하고 사용한다
---

`snyk` 커넥션은 API 토큰으로 리전별 REST API나 V1 API를 읽을 때 사용한다.

## 설정

### API 토큰 설정

[API 인증 가이드](https://docs.snyk.io/developer-tools/snyk-api/authentication-for-api)에
따라 플러그인이 쓰는 Snyk 계정의 API 토큰을 만든다. 계정의 요금제와 토큰 권한이
필요한 API를 허용하는지 확인한 다음, 리전의 API 주소와 함께 토큰을 설정한다.

`token` 방식에는 공백 없는 비어 있지 않은 토큰이 필요하며, 요청은
`Authorization: token ...`을 보낸다. 모든 커넥션에는 토큰이 필요하다. 직접 관리하는 토큰을 넣는다. 커넥션은
토큰을 교환하거나 갱신하지 않는다.

```yaml title="app-config.yaml"
connections:
  - type: snyk
    baseUrl: https://api.eu.snyk.io/
    auth:
      - method: token
        token: ${SNYK_TOKEN}
```

### 리전 API 루트 정하기

`baseUrl`은 리전에 맞는 API 루트로 설정한다. `https://api.snyk.io/`,
`https://api.us.snyk.io/`, `https://api.eu.snyk.io/`, `https://api.au.snyk.io/` 중
하나다. API 주소를 직접 쓴다. 브라우저 URL로는 리전을 선택할 수 없다.
[REST API URL](https://docs.snyk.io/developer-tools/snyk-api/rest-api/about-the-rest-api#api-urls)과
[V1 API URL](https://docs.snyk.io/developer-tools/snyk-api/v1-api#api-urls)을 참고한다.

백엔드가 API 프록시를 쓴다면 `apiBaseUrl`을 그 루트로 설정한다. 그렇지 않으면
사용하는 쪽은 `baseUrl`을 쓴다. 프록시 컨텍스트 경로는 포함하되, 호출하는 쪽이
요청마다 API를 고를 수 있도록 `rest/`와 `v1/`은 이 루트에 넣지 않는다.
두 루트 모두 자격 증명, 쿼리, 프래그먼트가 없는 HTTP 또는 HTTPS 주소를 받는다.
신뢰할 수 없는 네트워크에서는 토큰을 보호하도록 HTTPS를 사용한다. 커넥션은
경로와 인코딩된 문자를 유지하고, 상대 라우트를 덧붙일 수 있도록 끝에 슬래시를
붙인다.

커넥션은 `baseUrl`의 호스트와 기본값이 아닌 포트로 식별한다. API 재정의도, 요청
경로의 조직도 조회 식별자를 추가하지 않는다. 같은 호스트를 쓰는 커넥션은 중복이
된다. 같은 리전 API에서 조직마다 플러그인에 다른 토큰이 필요하면
[플러그인 범위 지정](../01-concepts.md#plugin-scoping)을 사용한다.

## 사용

### 조직의 프로젝트 목록 조회

[커넥션 의존성을 선언](../03-consuming-connections.md#declare-and-resolve-the-connection)하고
`token` 인증으로 리전 API URL을 조회한다. 이 함수에는 조직 ID와 지원하는 REST API
버전을 넘긴다. 둘 다 조회가 아니라 요청에 쓰이는 값이다. `apiBaseUrl`이 설정되어
있으면 그 주소로 요청을 보낸다.

```ts
import type { ConnectionsService } from '@backstage/connections';
import { ResponseError } from '@backstage/errors';

export async function readSnykProjects(
  connections: ConnectionsService,
  apiUrl: string,
  organizationId: string,
  apiVersion: string,
) {
  const connection = await connections.find({
    type: 'snyk',
    query: { url: apiUrl },
    authMethods: ['token'],
  });
  const url = new URL(
    `rest/orgs/${encodeURIComponent(organizationId)}/projects`,
    connection.apiBaseUrl ?? connection.baseUrl,
  );
  url.searchParams.set('version', apiVersion);
  const response = await fetch(url, {
    redirect: 'error',
    headers: { Authorization: `token ${connection.auth.token}` },
  });
  if (!response.ok) {
    throw await ResponseError.fromResponse(response);
  }
  return response.json();
}
```

EU 설정이면 요청은 `https://api.eu.snyk.io/rest/orgs/`로 시작하고 그 뒤에 조직 ID와
`projects`가 붙는다. `version` 쿼리 파라미터로 REST API 버전을 선택한다. 설정한
프록시 경로가 요청에 남도록 상대 라우트를 덧붙인다.

API 사용 가능 여부와 토큰 권한은 Snyk가 요청을 처리할 때 검사한다. 예시는 실패한
응답을 확인하고 리다이렉트를 거부한다. 토큰은 백엔드에 둔다. 공통
[자격 증명 처리 안내](../03-consuming-connections.md#keep-connection-data-on-the-backend)를
참고한다.
