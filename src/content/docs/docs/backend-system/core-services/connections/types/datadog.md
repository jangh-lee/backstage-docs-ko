---
title: Datadog 커넥션
description: Datadog 커넥션을 설정하고 소비한다
---

`datadog` 커넥션은 API 키와 애플리케이션 키로 리전별 API에 접근할 때 쓴다.

## 설정

### API 키와 애플리케이션 키 설정하기

플러그인이 읽어야 하는 Datadog 조직의 API 키와 애플리케이션 키를 만든다. 애플리케이션
키에는 해당 API에 필요한 권한을 준다. Datadog의
[API 인증 안내](https://docs.datadoghq.com/api/latest/authentication/)를 따르고,
두 키를 리전에 맞는 API 주소와 함께 설정한다.

`apiKey` 방식에서는 두 키 모두 비어 있지 않고 공백이 없어야 한다. 두 키는
`DD-API-KEY`와 `DD-APPLICATION-KEY` 헤더로 보낸다. 모든 커넥션에 이 키 쌍이
필요하며, OAuth와 익명 접근은 지원하지 않는다.

```yaml title="app-config.yaml"
connections:
  - type: datadog
    baseUrl: https://api.datadoghq.com/
    auth:
      - method: apiKey
        apiKey: ${DATADOG_API_KEY}
        applicationKey: ${DATADOG_APPLICATION_KEY}
```

### 리전별 API 주소 고르기

`baseUrl`에는 조직의 [Datadog 사이트](https://docs.datadoghq.com/getting_started/site/)에
맞는 API 루트를 지정한다. 예를 들면 `https://api.datadoghq.com/`이나
`https://api.datadoghq.eu/`이다. API 주소를 직접 넣는다. 커넥션은 브라우저 호스트나
SDK 사이트 이름을 변환하지 않는다.

백엔드가 프록시를 거쳐 그 API에 접근하면 `apiBaseUrl`에 컨텍스트 경로를 포함한
프록시 루트를 지정한다. 그렇지 않으면 지정하지 않고 요청에 `baseUrl`을 쓴다. 이
루트에는 `api/v2/`를 넣지 않는다. API 라우트는 소비자가 붙인다. 두 루트 모두 HTTP나
HTTPS를 받으며, 자격 증명, 쿼리, 프래그먼트는 받지 않는다. 신뢰할 수 없는 네트워크를
거칠 때는 키를 보호하기 위해 HTTPS를 쓴다. 설치 경로와 인코딩된 문자는 유지되며, 상대
라우트를 붙일 수 있도록 끝에 슬래시가 붙는다.

조회는 `baseUrl`의 호스트와 기본값이 아닌 포트를 쓴다. 프록시 주소와 URL 경로로는
다른 커넥션이나 조직을 고르지 않는다. 같은 호스트의 커넥션은 중복이 되므로, API
호스트를 공유하는 서로 다른 조직에 플러그인마다 접근해야 하면
[플러그인별 키 쌍](../01-concepts.md#plugin-scoping)을 쓴다.

## 소비

### 서비스 카탈로그 읽기

[커넥션 의존성을 선언](../03-consuming-connections.md#declare-and-resolve-the-connection)하고
조회에 리전별 API URL을 넘긴다. 두 키를 모두 쓸 수 있도록 `apiKey` 인증을 요청한다.
이 예제는 프록시 루트가 설정되어 있으면 그것을, 없으면 리전별 API 루트를 써서 카탈로그
엔티티를 읽는다.

```ts
import type { ConnectionsService } from '@backstage/connections';
import { ResponseError } from '@backstage/errors';

export async function readDatadogCatalog(
  connections: ConnectionsService,
  apiUrl: string,
) {
  const connection = await connections.find({
    type: 'datadog',
    query: { url: apiUrl },
    authMethods: ['apiKey'],
  });
  const url = new URL(
    'api/v2/catalog/entity',
    connection.apiBaseUrl ?? connection.baseUrl,
  );
  const response = await fetch(url, {
    redirect: 'error',
    headers: {
      'DD-API-KEY': connection.auth.apiKey,
      'DD-APPLICATION-KEY': connection.auth.applicationKey,
      Accept: 'application/json',
    },
  });
  if (!response.ok) {
    throw await ResponseError.fromResponse(response);
  }
  return response.json();
}
```

위 설정에서는 요청이 `https://api.datadoghq.com/api/v2/catalog/entity`로 간다.
프록시의 컨텍스트 경로가 유지되도록 라우트는 앞에 슬래시 없이 붙인다.

키가 유효한지, 요청한 API에 접근할 수 있는지는 Datadog이 확인한다. 예제는 JSON을 읽기
전에 HTTP 오류를 확인하고 리다이렉트를 거부한다. 공통
[자격 증명 처리 안내](../03-consuming-connections.md#keep-connection-data-on-the-backend)에
따라 두 키를 백엔드에 둔다.
