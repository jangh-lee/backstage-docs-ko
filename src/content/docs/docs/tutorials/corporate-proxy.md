---
title: 사내 프록시 뒤에서 Backstage 실행
description: Node.js 내장 프록시 지원으로 사내 프록시 뒤에서 동작하도록 Backstage를 설정하는 가이드.
---

공개 인터넷에 직접 접근할 수 없고 사내 프록시를 통해서만 접근할 수 있는 환경에서 Backstage를 실행해야 할 때가 있다. 프록시 문제는 대개 백엔드에서 발생한다. 백엔드는 브라우저나 OS의 프록시 설정을 쓰지 않기 때문이다.

## Node.js 내장 프록시 지원 사용

Node.js는 프록시 환경 변수를 내장 지원한다. 이 기능을 켜면 네이티브 `fetch()`, `node:http`, `node:https`가 모두 표준 `HTTP_PROXY`, `HTTPS_PROXY`, `NO_PROXY` 환경 변수를 따르며 추가 패키지는 필요 없다. 자세한 내용은 [Node.js 엔터프라이즈 네트워크 설정 문서](https://nodejs.org/en/learn/http/enterprise-network-configuration#proxy-configuration)를 참고한다.

내장 프록시 지원을 켜려면 프록시 설정과 함께 `NODE_USE_ENV_PROXY` 환경 변수를 설정한다.

```sh
export HTTP_PROXY=http://username:password@proxy.example.net:8888
export HTTPS_PROXY=http://username:password@proxy.example.net:8888
export NO_PROXY=localhost,127.0.0.1,.internal.company.com
export NODE_USE_ENV_PROXY=1
yarn start
```

### 서드파티 fetch 라이브러리와의 호환성

[ADR014](../architecture-decisions/adr014-use-fetch.md)에 따라 Backstage 백엔드 코드는 네이티브 `fetch()`를 써야 하며, 이는 Node.js 프록시와 별다른 설정 없이 동작한다. 일부 코어 패키지와 많은 [커뮤니티 플러그인](https://github.com/backstage/community-plugins/)은 여전히 `node-fetch`([ADR013](../architecture-decisions/adr013-use-node-fetch.md) 참고)나 `cross-fetch`(아이소모픽 패키지용)를 쓴다. 두 라이브러리는 내부적으로 `node:http`/`node:https`에 위임하며 기본적으로 사용자 정의 HTTP 에이전트를 설정하지 **않는다**. 따라서 Node.js 프록시가 이 라이브러리에서도 동작한다.

예외는 fetch 호출에 사용자 정의 `agent`를 명시적으로 전달하는 코드다. 예를 들어 쿠버네티스 플러그인은 TLS 클라이언트 인증서를 위해 `new https.Agent(...)`를 쓴다. 이런 경우에는 사용자 정의 에이전트가 우선하므로 내장 프록시는 우회된다. 이 에이전트는 클러스터 API 같은 특정 엔드포인트에 직접 연결하도록 설정된 것이므로 대체로 의도한 동작이다.
