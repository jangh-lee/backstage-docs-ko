---
title: Argo CD 커넥션
description: Argo CD 커넥션을 설정하고 소비한다
---

`argocd` 커넥션은 토큰으로 Argo CD 배포의 API를 읽을 때 쓴다.

## 설정

### Argo CD 토큰 설정하기

플러그인에 필요한 애플리케이션에 접근할 수 있는 Argo CD 계정의 API 토큰을 만든다.
Argo CD의
[API 인가 안내](https://argo-cd.readthedocs.io/en/stable/developer-guide/api-docs/#authorization)를
따른 뒤, 서버 주소와 토큰을 커넥션 설정에 넣는다.

토큰은 비어 있지 않아야 하며, 공백, `Bearer ` 헤더 접두사, `argocd.token=` 쿠키
접두사가 없어야 한다. `token` 방식은 이 값을 Bearer 토큰으로 보낸다. 사용자 이름과
비밀번호를 토큰으로 교환하지는 않는다. 모든 커넥션에 토큰이 필요하며, 익명 접근은
지원하지 않는다.

```yaml title="app-config.yaml"
connections:
  - type: argocd
    baseUrl: https://argocd.example.com/argo-cd/
    auth:
      - method: token
        token: ${ARGOCD_TOKEN}
```

### 서버 주소와 API 주소 고르기

`baseUrl`에는 Argo CD 서버 루트를 지정한다. 서버의
[루트 경로 설정](https://argo-cd.readthedocs.io/en/stable/operator-manual/ingress/#argo-cd-server-and-ui-root-path-v153)에
따라 `https://argocd.example.com/argo-cd/`처럼 설치 경로를 넣는다. 애플리케이션
라우트와 `api/v1/`은 이 주소에 넣지 않는다.

백엔드가 다른 주소로 Argo CD에 접근하면 `apiBaseUrl`을 지정한다. 이 API 루트에는
`/api/v1/`을 넣는다. 그렇지 않으면 지정하지 않는다. 아래 소비자는 애플리케이션을
요청하기 전에 `baseUrl`에 `api/v1/`을 붙인다.

두 주소 모두 HTTP나 HTTPS를 받으며, URL에 넣은 자격 증명, 쿼리, 프래그먼트는 받지
않는다. 신뢰할 수 없는 네트워크를 거칠 때는 HTTPS를 쓴다. 커넥션은 설치 경로와
인코딩된 문자를 유지하고 끝에 슬래시를 붙이므로, 상대 API 라우트가 `/argo-cd/`
접두사를 유지한다.

조회는 `baseUrl`의 호스트와 기본값이 아닌 포트를 맞춰 본다. 내부 API 주소는 별도의
조회 호스트가 되지 않으며, 한 호스트의 서로 다른 경로에 있는 두 설치에 커넥션을 따로
둘 수 없다. 같은 서버에 플러그인마다 다른 토큰이 필요하면
[플러그인 범위 지정](../01-concepts.md#plugin-scoping)을 쓴다.

## 소비

### 애플리케이션 목록 가져오기

백엔드 플러그인에서
[커넥션 의존성을 선언](../03-consuming-connections.md#declare-and-resolve-the-connection)한다.
조회에 Argo CD 배포 URL을 넘기고 `token` 인증을 요청한다. 예제는 `apiBaseUrl`이
설정되어 있으면 그것을 쓰고, 없으면 서버 주소로 API 루트를 만든다.

```ts
import type { ConnectionsService } from '@backstage/connections';
import { ResponseError } from '@backstage/errors';

export async function readArgoCdApplications(
  connections: ConnectionsService,
  deploymentUrl: string,
) {
  const connection = await connections.find({
    type: 'argocd',
    query: { url: deploymentUrl },
    authMethods: ['token'],
  });
  const apiRoot =
    connection.apiBaseUrl ?? new URL('api/v1/', connection.baseUrl);
  const response = await fetch(new URL('applications', apiRoot), {
    redirect: 'error',
    headers: { Authorization: `Bearer ${connection.auth.token}` },
  });
  if (!response.ok) {
    throw await ResponseError.fromResponse(response);
  }
  return response.json();
}
```

설정한 서버 주소를 쓰면 요청은
`https://argocd.example.com/argo-cd/api/v1/applications`로 간다. 설치 경로를
유지하려면 라우트를 앞에 슬래시 없는 상대 경로로 둔다.

토큰의 유효성과 애플리케이션 권한은 Argo CD가 확인한다. 토큰은 백엔드에 두고 설정한
API 주소로만 보낸다. 예제는 리다이렉트를 거부하고 실패한 응답을 확인한다. 공통
[자격 증명 처리 안내](../03-consuming-connections.md#keep-connection-data-on-the-backend)를
따른다.
