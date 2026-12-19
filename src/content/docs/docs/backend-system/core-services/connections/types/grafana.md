---
title: Grafana 커넥션
description: 인증이 필요한 Grafana 인스턴스 API를 설정하고 사용한다
---

Grafana Cloud 스택과 자체 호스팅 Grafana OSS·Enterprise 서버의 API에 인증해
접근하려면 `grafana` 커넥션 유형을 사용한다. 서비스 계정 토큰과 자체 호스팅
환경의 기본 인증을 지원한다.

## 설정

### Grafana 커넥션 설정

플러그인이 접근해야 하는 Grafana 조직에
[서비스 계정](https://grafana.com/docs/grafana/latest/administration/service-accounts/)을
만들고, 플러그인에 필요한 권한을 준 뒤 토큰을 만든다. 이 토큰과 인스턴스 주소를
커넥션 설정에 넣는다. 자체 호스팅 Grafana에서 서버가 기본 인증을 켜 두었다면
기본 인증도 쓸 수 있다.

아래 예시는 더미 자격 증명을 쓴다. 실제 배포에서는
[환경 변수 참조](../../../../conf/writing.md#environment-variable-substitution)로
바꾼다.

```yaml title="app-config.yaml"
connections:
  - type: grafana
    baseUrl: https://example.grafana.net/
    auth:
      - method: token
        token: dummy-service-account-token

  - type: grafana
    baseUrl: https://monitoring.example.com:8443/grafana/
    apiBaseUrl: http://grafana.internal:3000/grafana/api/
    auth:
      - method: basic
        username: backstage-reader
        password: dummy-password
        orgId: 2
```

### 인스턴스 주소와 API 주소 정하기

| 필드         | 유형     | 필수   | 설명                                                                  |
| ------------ | -------- | ------ | --------------------------------------------------------------------- |
| `baseUrl`    | `string` | 예     | Grafana 인스턴스 루트. 조회할 때 이 주소의 호스트로 커넥션을 식별한다. |
| `apiBaseUrl` | `string` | 아니요 | 요청이 다른 주소를 쓸 때 지정하는 별도 API 루트. API 접두사를 포함한다. |

`baseUrl`에는 대시보드 링크처럼 플러그인이 쓰는 리소스 URL의 인스턴스 루트를
넣는다. 파싱한 호스트(기본값이 아닌 포트 포함)로 커넥션을 식별한다. 별도의
`host` 필드는 없다. 공통 [호스트 조회 규칙](../01-concepts.md#lookup-strategies)을
참고한다.

백엔드가 다른 주소로 API에 접근할 때는 `apiBaseUrl`을 설정한다. 예를 들어
`https://monitoring.example.com:8443/grafana/`로 인스턴스를 식별하고, 백엔드는
`http://grafana.internal:3000/grafana/api/`로 API에 접근한다. 이 재정의는 조회
식별자를 추가하지 않는다. 생략하면 반환된 커넥션에 `apiBaseUrl`이 없으며, 아래
사용 예시는 `baseUrl`에서 API 루트를 만든다.

리버스 프록시 뒤에서도 요청이 올바른 설치 위치에 닿도록 Grafana
[`root_url` 설정](https://grafana.com/docs/grafana/latest/setup-grafana/configure-grafana/#root_url)의
설치 하위 경로를 포함한다. 대시보드 라우트와 API 접두사는 `baseUrl`에 넣지 않는다.
`apiBaseUrl`에는 API 접두사를 넣어 사용하는 쪽이 `api`를 반복하지 않고 `search`
같은 라우트를 덧붙일 수 있게 한다.

두 URL 필드 모두 자격 증명, 쿼리, 프래그먼트가 없는 절대 HTTP 또는 HTTPS 주소여야
한다. 설치 경로와 인코딩된 문자는 그대로 유지되며, 끝에 슬래시가 없으면 붙는다.
신뢰할 수 없는 네트워크에서는 요청과 함께 보내는 자격 증명을 보호하도록 HTTPS를
사용한다.

인스턴스마다 조회 호스트가 달라야 한다. 같은 호스트의 서로 다른 하위 경로에 있는
두 설치는 조회로 구별할 수 없으므로 커넥션을 따로 둘 수 없다. URL의 `orgId`
쿼리로 다른 조직의 자격 증명을 선택할 수도 없다. 같은 인스턴스에서 플러그인마다
다른 조직의 자격 증명이 필요하면 [플러그인 범위 지정](../01-concepts.md#plugin-scoping)을
사용한다.

### 인증 방식 정하기

Grafana
[HTTP API 인증 가이드](https://grafana.com/docs/grafana/latest/developer-resources/api-reference/http-api/authentication/)에
나온 대로 Cloud와 자체 호스팅 인스턴스 모두 bearer 서비스 계정 토큰을 사용한다.
기본 인증은 자체 호스팅 인스턴스에서만 동작한다. 모든 커넥션에는 자격 증명이
필요하며 `none`은 지원하지 않는다.

| 방식    | 필드       | 유형     | 필수   | 설명                                                              |
| ------- | ---------- | -------- | ------ | ----------------------------------------------------------------- |
| `token` | `token`    | `string` | 예     | 비어 있지 않은 bearer 서비스 계정 토큰. `Bearer ` 접두사와 공백 없이 쓴다. |
| `basic` | `username` | `string` | 예     | 비어 있지 않은 사용자 로그인 이름. 콜론과 줄바꿈 없이 쓴다.        |
| `basic` | `password` | `string` | 예     | 비어 있지 않은 사용자 비밀번호.                                   |
| `basic` | `orgId`    | `number` | 아니요 | `X-Grafana-Org-Id`에 쓰는 양의 정수 조직 ID.                      |

서비스 계정 토큰은 한 조직에 속하며 다른 조직으로 바꿀 수 없다. 그래서 `token`
방식에는 `orgId` 필드가 없다. 기본 인증에서 요청이 특정 조직을 써야 하면 `orgId`를
설정한다. 설정하지 않으면 Grafana는 사용자의 활성 조직을 쓴다. 사용자는 선택한
조직에 접근할 수 있어야 한다. 서비스는 호스트 이름으로 Cloud 배포를 감지하지
않으므로 Grafana Cloud에는 토큰을 선택한다.

예전 인스턴스 API 키도 같은 bearer 헤더를 쓰지만, Grafana는 이를 서비스 계정으로
대체했다. Grafana Cloud 관리 API와 Mimir, Loki, Tempo 텔레메트리 API를 직접
호출하려면 대신
[Cloud Access Policies](https://grafana.com/docs/grafana-cloud/learn-and-build/developer-resources/api-reference/cloud-api/)가
필요하다. 이 토큰으로는 Grafana 인스턴스 API 요청을 인증할 수 없다. 임베드된
대시보드와 브라우저 세션은 따로 설정한다.

## 사용

### Grafana 대시보드 검색

백엔드 플러그인에서 `ConnectionsService`를 받으려면
[커넥션 의존성을 선언](../03-consuming-connections.md#declare-and-resolve-the-connection)한다.
플러그인이나 엔티티 설정에서 Grafana 리소스 URL을 가져와 조회에 넘긴다.
`apiBaseUrl`의 호스트는 추가 조회 식별자가 아니다.

공통 [자격 증명 선택 순서](../01-concepts.md#what-happens-during-find)가 적용된다.
플러그인이 구현한 방식을 요청한다. 선택된 방식을 지원하지 않으면 다음 자격 증명을
시도하지 않고 조회가 실패한다. 요청을 보내기 전에
[조회 오류](../03-consuming-connections.md#handle-lookup-errors)를 처리한다.

이 예시는 서비스 계정 토큰으로 대시보드를 검색한다. 설정된 API 루트가 있으면 그것을
쓰고, 없으면 인스턴스 루트에 `api/`를 붙인다. 플러그인이 지원하는 Grafana API 버전에
맞는 라우트를 고른다. 사용할 수 있는 API는 Grafana
[HTTP API 참조](https://grafana.com/docs/grafana/latest/developer-resources/api-reference/http-api/)에
나와 있다.

```ts
import type { ConnectionsService } from '@backstage/connections';
import { ResponseError } from '@backstage/errors';

async function searchDashboards(
  connections: ConnectionsService,
  dashboardUrl: string,
) {
  const connection = await connections.find({
    type: 'grafana',
    query: { url: dashboardUrl },
    authMethods: ['token'],
  });

  // 설정된 두 URL 루트는 모두 끝에 슬래시가 있어 컨텍스트 경로가 유지된다.
  const apiRoot = connection.apiBaseUrl ?? new URL('api/', connection.baseUrl);
  const url = new URL('search?type=dash-db', apiRoot);
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${connection.auth.token}` },
    redirect: 'error',
  });
  if (!response.ok) {
    throw await ResponseError.fromResponse(response);
  }
  return response.json();
}
```

`baseUrl: https://example.grafana.net/`이면 요청은
`https://example.grafana.net/api/search?type=dash-db`로 간다.
`apiBaseUrl: http://grafana.internal:3000/grafana/api/`를 쓰는 토큰 커넥션이면
`http://grafana.internal:3000/grafana/api/search?type=dash-db`로 간다.

예시는 `token`에 대해 `Authorization: Bearer <token>`을 보낸다. `basic`을 지원하는
플러그인은 base64로 인코딩한 `username:password`를 담은 HTTP Basic `Authorization`을
보낸다. `orgId`가 설정되어 있으면 조직 API 요청에 `X-Grafana-Org-Id: <orgId>`를
보내고, 서버 관리자 엔드포인트에는 보내지 않는다.

예시처럼 결과를 읽기 전에 실패한 응답을 확인한다. 서비스는 자격 증명 필드와 그
형식을 검사하지만, 토큰의 유효성, 만료, 권한은 여전히 Grafana가 검사한다. 기본
인증이라면 서버에서 기본 인증이 켜져 있는지도 확인한다. 반환된 요청 대상을 쓰고
공통 [백엔드 자격 증명 처리 안내](../03-consuming-connections.md#keep-connection-data-on-the-backend)를
따라 자격 증명이 백엔드에 머물고 설정된 서버로만 가게 한다. 예시는 자격 증명이
다른 호스트로 가지 않도록 리다이렉트를 거부한다.

[내장 커넥션 유형 목록](../04-built-in-connection-types.md)으로 돌아간다.
