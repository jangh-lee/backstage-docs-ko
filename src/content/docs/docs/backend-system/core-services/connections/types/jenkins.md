---
title: Jenkins 커넥션
description: Jenkins 커넥션을 설정하고 사용한다
---

`jenkins` 커넥션은 사용자 API 토큰이나 익명 접근으로 컨트롤러의 API를 읽을 때
사용한다.

## 설정

### Jenkins API 토큰 설정

플러그인에 필요한 잡을 읽을 권한이 있는 Jenkins 사용자의 API 토큰을 만든다.
Jenkins의 [스크립트 클라이언트 인증](https://www.jenkins.io/doc/book/system-administration/authenticating-scripted-clients/)
가이드를 따른 다음 사용자 이름, 토큰, 컨트롤러 주소를 설정한다.

`apiToken`에는 비어 있지 않은 사용자 이름과 API 토큰을 넣는다. 요청은 HTTP Basic
인증으로 `username:apiToken`을 보내므로 사용자 이름에 콜론이 들어가면 안 된다.
공개 읽기에는 컨트롤러가 익명 접근을 허용할 때만 `none`을 설정한다. 지원하는
Jenkins 버전에서는 API 토큰에 crumb가 필요하지 않다. 이 커넥션은 다른 인증이나
CSRF 흐름을 관리하지 않는다.

```yaml title="app-config.yaml"
connections:
  - type: jenkins
    baseUrl: https://ci.example.com/jenkins/
    auth:
      - method: apiToken
        username: backstage-bot
        apiToken: ${JENKINS_API_TOKEN}
```

### 컨트롤러 주소 정하기

`baseUrl`에는 `https://ci.example.com/jenkins/`처럼 컨트롤러의
[컨텍스트 경로](https://www.jenkins.io/doc/book/system-administration/reverse-proxy-configuration-troubleshooting/#context-path)를
포함한다. 백엔드가 내부 주소를 쓴다면 `apiBaseUrl`을 컨텍스트 경로를 포함한 그
컨트롤러 루트로 설정한다. 잡 라우트와 `api/json`은 두 루트 모두에 넣지 않는다.
재정의가 없으면 사용하는 쪽은 `baseUrl`을 쓴다.

두 루트 모두 자격 증명, 쿼리, 프래그먼트가 없는 HTTP와 HTTPS 주소를 받는다.
신뢰할 수 없는 네트워크로 자격 증명을 보낼 때는 HTTPS를 사용한다. 커넥션은 경로와
인코딩된 문자를 유지하고 끝에 슬래시를 붙인다. 그래서 사용하는 쪽이 `/jenkins/`를
잃지 않고 잡 라우트를 덧붙일 수 있다.

조회할 때는 `baseUrl`의 호스트와 기본값이 아닌 포트로 컨트롤러를 식별한다. API
재정의는 요청 주소일 뿐이다. 한 호스트의 서로 다른 경로에 있는 컨트롤러는 커넥션을
따로 둘 수 없다. 한 컨트롤러에 플러그인마다 다른 자격 증명이 필요하면
[플러그인 범위 지정](../01-concepts.md#plugin-scoping)을 사용한다.

## 사용

### 잡 읽기

[커넥션 의존성을 선언](../03-consuming-connections.md#declare-and-resolve-the-connection)하고
컨트롤러 URL을 조회한다. 이 예시는 `apiToken`과 `none`을 모두 지원하며, 선택된
방식이 `apiToken`일 때만 Basic 자격 증명을 보낸다.

```ts
import type { ConnectionsService } from '@backstage/connections';
import { ResponseError } from '@backstage/errors';

export async function readJenkinsJob(
  connections: ConnectionsService,
  controllerUrl: string,
) {
  const connection = await connections.find({
    type: 'jenkins',
    query: { url: controllerUrl },
    authMethods: ['apiToken', 'none'],
  });
  const headers: Record<string, string> = {};
  if (connection.auth.method === 'apiToken') {
    headers.Authorization = `Basic ${Buffer.from(
      `${connection.auth.username}:${connection.auth.apiToken}`,
    ).toString('base64')}`;
  }
  const url = new URL(
    'job/example/api/json',
    connection.apiBaseUrl ?? connection.baseUrl,
  );
  const response = await fetch(url, { redirect: 'error', headers });
  if (!response.ok) {
    throw await ResponseError.fromResponse(response);
  }
  return response.json();
}
```

이 설정이면 예시는 `https://ci.example.com/jenkins/job/example/api/json`을 읽는다.
컨트롤러의 컨텍스트 경로가 유지되도록 잡 라우트는 상대 경로로 둔다.

선택된 사용자나 익명 호출자가 잡을 읽을 수 있는지는 Jenkins가 판단한다. 예시처럼
JSON을 읽기 전에 실패한 응답을 확인하고, 자격 증명을 보낼 때는 리다이렉트를
거부한다. API 토큰을 백엔드에 두는 방법은 공통
[자격 증명 처리 안내](../03-consuming-connections.md#keep-connection-data-on-the-backend)를
참고한다.
