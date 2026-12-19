---
title: PagerDuty 커넥션
description: PagerDuty 커넥션을 설정하고 사용한다
---

`pagerduty` 커넥션은 계정의 REST API에 접근할 때 사용한다. 같은 리전 API
엔드포인트를 공유하는 계정도 자격 증명은 따로 둘 수 있다.

## 설정

### REST API 토큰 설정

[REST 인증 가이드](https://docs.pagerduty.com/developer/authentication)에 따라
플러그인이 접근해야 하는 PagerDuty 계정의 REST API 토큰을 만든다. 이 토큰을 계정의
웹 주소, 리전 API 엔드포인트와 함께 설정한다.

`token`에는 공백 없는 비어 있지 않은 원본 REST API 토큰을 넣는다. 요청은 이 토큰을
`Token token=...` 형태로 보낸다. OAuth Bearer 토큰과 Events API 라우팅 키는 다른
인증 방식을 쓰므로 여기에 사용할 수 없다.

```yaml title="app-config.yaml"
connections:
  - type: pagerduty
    baseUrl: https://example.pagerduty.com/
    apiBaseUrl: https://api.eu.pagerduty.com/
    auth:
      - method: token
        token: ${PAGERDUTY_REST_TOKEN}
```

### 계정과 리전 정하기

`baseUrl`은 `https://example.pagerduty.com/`처럼 계정 웹 주소로 설정한다. 필수인
`apiBaseUrl`은 미국 계정이면 `https://api.pagerduty.com/`로, EU 계정이면
`https://api.eu.pagerduty.com/`로 설정한다. 계정의
[서비스 리전](https://docs.pagerduty.com/get-started/service-regions)을 보고
고른다. 계정 웹 주소만으로는 커넥션이 어느 리전을 쓸지 알 수 없다.

두 루트 모두 자격 증명, 쿼리, 프래그먼트가 없는 HTTP 또는 HTTPS 주소를 받는다.
신뢰할 수 없는 네트워크에서는 REST 토큰을 보호하도록 HTTPS를 사용한다.
프록시 루트에는 컨텍스트 경로가 들어가도 된다. 커넥션은 그 경로와 인코딩된 문자를
유지하고 끝에 슬래시를 붙이므로, `services/...`를 덧붙여도 요청이 설정한 API 루트
아래에 머문다.

조회는 `baseUrl`의 계정 호스트와 기본값이 아닌 포트로 일치 여부를 판단한다. 따라서
여러 계정이 `apiBaseUrl`을 공유하면서도 각자의 토큰을 선택할 수 있다. 같은 계정
호스트의 서로 다른 경로로는 커넥션을 따로 식별할 수 없다. 한 계정에 플러그인마다
다른 자격 증명이 필요하면 [플러그인 범위 지정](../01-concepts.md#plugin-scoping)을
사용한다.

## 사용

### 서비스 읽기

[커넥션 의존성을 선언](../03-consuming-connections.md#declare-and-resolve-the-connection)하고
조회에 계정 리소스 URL을 넘긴다. 요청은 리전 API로 가더라도 조회에는 계정 URL을
쓴다. 공유 API 호스트로는 계정을 식별할 수 없기 때문이다. 예시는 `token` 인증을
요청하고 ID로 서비스를 읽는다.

```ts
import type { ConnectionsService } from '@backstage/connections';
import { ResponseError } from '@backstage/errors';

export async function readPagerDutyService(
  connections: ConnectionsService,
  accountUrl: string,
  serviceId: string,
) {
  const connection = await connections.find({
    type: 'pagerduty',
    query: { url: accountUrl },
    authMethods: ['token'],
  });
  const url = new URL(
    `services/${encodeURIComponent(serviceId)}`,
    connection.apiBaseUrl,
  );
  const response = await fetch(url, {
    redirect: 'error',
    headers: {
      Authorization: `Token token=${connection.auth.token}`,
      Accept: 'application/vnd.pagerduty+json;version=2',
    },
  });
  if (!response.ok) {
    throw await ResponseError.fromResponse(response);
  }
  return response.json();
}
```

설정한 EU 엔드포인트와 서비스 ID `P123456`이면 요청은
`https://api.eu.pagerduty.com/services/P123456`으로 간다. API 프록시의 컨텍스트
경로가 유지되도록 서비스 라우트는 상대 경로로 둔다.

REST 토큰의 유효성과 권한은 PagerDuty가 검사한다. 토큰은 백엔드에 두고 설정한 리전
API로만 보낸다. 예시는 리다이렉트를 거부하고 실패한 응답을 확인한다. 공통
[자격 증명 처리 안내](../03-consuming-connections.md#keep-connection-data-on-the-backend)를
참고한다.
