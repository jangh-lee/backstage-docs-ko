---
title: SonarQube 커넥션
description: SonarQube 커넥션을 설정하고 사용한다
---

`sonarqube` 커넥션은 브라우저 링크는 인스턴스 주소를 가리키게 두면서 SonarQube
Server나 Cloud API를 읽을 때 사용한다.

## 설정

### SonarQube 토큰 설정

플러그인에 필요한 SonarQube 데이터에 접근할 수 있는 토큰을 만든다. 배포 환경에 맞게
[Server Web API](https://docs.sonarsource.com/sonarqube-server/extension-guide/web-api)
또는 [Cloud Web API](https://docs.sonarsource.com/sonarqube-cloud/appendices/web-api)
문서를 참고한 다음, 인스턴스 주소와 함께 토큰을 설정한다. 예시는 대시보드 링크에는
공개 SonarQube URL을 그대로 쓰고 API에는 내부 주소를 쓴다.

`token`에는 공백 없는 비어 있지 않은 토큰을 넣는다. `authType`의 기본값은
`bearer`다. 엔드포인트가 토큰을 Basic 인증 사용자 이름으로, 비밀번호는 빈 값으로
요구할 때만 `basic`으로 설정한다. 익명 읽기에는 SonarQube가 허용할 때만 `none`을
사용한다.

```yaml title="app-config.yaml"
connections:
  - type: sonarqube
    baseUrl: https://quality.example.com/sonar/
    apiBaseUrl: http://sonarqube.internal:9000/sonar/api/
    auth:
      - method: token
        token: ${SONARQUBE_TOKEN}
        authType: bearer
```

### 브라우저 주소와 API 주소 정하기

`baseUrl`은 대시보드 링크에 쓰는 인스턴스 루트로 설정하고,
`https://quality.example.com/sonar/`처럼 설치 경로를 포함한다. Cloud라면 리전에
맞게 `https://sonarcloud.io/` 또는 `https://sonarqube.us/`를 고른다. 조직은 요청에서
선택한다. 커넥션은 주소로 조직을 추론하지 않는다.

백엔드 요청이 다른 주소를 쓸 때는 `apiBaseUrl`을 설정하고 그 루트에 `/api/`를
포함한다. 예를 들어 `baseUrl`은 브라우저 주소로 두고
`http://sonarqube.internal:9000/sonar/api/`로 API에 접근한다. 이 재정의가 없으면
사용하는 쪽은 `baseUrl`에 `api/`를 붙인다.

두 루트 모두 자격 증명, 쿼리, 프래그먼트가 없는 HTTP 또는 HTTPS 주소를 받는다.
신뢰할 수 없는 네트워크에서는 HTTPS를 사용한다. 설치 경로와 인코딩된 문자는
유지되며, 끝의 슬래시 덕분에 호출하는 쪽이 `/sonar/`를 잃지 않고 API 라우트를
덧붙일 수 있다.

조회는 `baseUrl`의 호스트와 기본값이 아닌 포트로 일치 여부를 판단한다. 내부 API
호스트로는 커넥션을 선택할 수 없다. 한 호스트의 서로 다른 경로에 있는 두 설치는
커넥션을 따로 둘 수 없다. 한 인스턴스나 호스트를 공유하는 Cloud 조직에 플러그인마다
다른 토큰이 필요하면 [플러그인 범위 지정](../01-concepts.md#plugin-scoping)을
사용한다.

## 사용

### 사용 가능한 메트릭 읽기

[커넥션 의존성을 선언](../03-consuming-connections.md#declare-and-resolve-the-connection)하고
조회에는 브라우저 링크에 쓰는 인스턴스 URL을 넘긴다. 예시는 `token`과 `none`을
지원하고, 그에 맞는 인증 헤더를 고르며, 내부 주소가 설정되어 있으면 그 주소로 API
요청을 보낸다.

```ts
import type { ConnectionsService } from '@backstage/connections';
import { ResponseError } from '@backstage/errors';

export async function readSonarQubeMetrics(
  connections: ConnectionsService,
  instanceUrl: string,
) {
  const connection = await connections.find({
    type: 'sonarqube',
    query: { url: instanceUrl },
    authMethods: ['token', 'none'],
  });
  const headers: Record<string, string> = {};
  if (connection.auth.method === 'token') {
    headers.Authorization =
      connection.auth.authType === 'basic'
        ? `Basic ${Buffer.from(`${connection.auth.token}:`).toString('base64')}`
        : `Bearer ${connection.auth.token}`;
  }
  const apiRoot = connection.apiBaseUrl ?? new URL('api/', connection.baseUrl);
  const response = await fetch(new URL('metrics/search', apiRoot), {
    redirect: 'error',
    headers,
  });
  if (!response.ok) {
    throw await ResponseError.fromResponse(response);
  }
  return response.json();
}
```

위 설정이면 메트릭은 `http://sonarqube.internal:9000/sonar/api/metrics/search`에서
가져온다. 백엔드 요청이 설정한 설치 경로를 유지하도록 API 라우트는 상대 경로로 둔다.

### 대시보드 링크 만들기

API 재정의와 상관없이 브라우저 링크를 만들려면 `connection.baseUrl`을 넘긴다.

```ts
export function sonarDashboardUrl(baseUrl: string, projectKey: string) {
  const dashboard = new URL('dashboard', baseUrl);
  dashboard.searchParams.set('id', projectKey);
  return dashboard;
}
```

이 함수는 `https://quality.example.com/sonar/` 아래의 대시보드 링크를 만들고, API
요청은 여전히 내부 주소를 쓴다. 이 요청의 토큰 유효성과 권한은 SonarQube가 검사한다.
fetch 예시는 리다이렉트를 거부하고 HTTP 오류를 확인한다. 공통
[자격 증명 처리 안내](../03-consuming-connections.md#keep-connection-data-on-the-backend)에
따라 토큰은 백엔드에 둔다.
