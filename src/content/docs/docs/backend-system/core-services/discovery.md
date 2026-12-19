---
title: 디스커버리 서비스
description: 디스커버리(discovery) 서비스 문서
sidebar:
  label: 디스커버리
---

플러그인을 만들다 보면 다른 플러그인과 통신하려고 그 플러그인의 기본 URL을 찾아야 할 때가 있다. 예를 들어 HTTP 라우트나 `ws` 프로토콜 URL이 그렇다. 이를 위해 주어진 플러그인 ID의 내부 기본 URL과 외부 기본 URL을 모두 알려 주는 디스커버리(discovery) 서비스가 있다.

## 서비스 사용하기

다음 예시는 `example` 백엔드 플러그인에서 디스커버리 서비스를 받아 `derp` 플러그인의 내부 기본 URL과 외부 기본 URL로 요청을 보내는 방법을 보여 준다.

```ts
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';

createBackendPlugin({
  pluginId: 'example',
  register(env) {
    env.registerInit({
      deps: {
        discovery: coreServices.discovery,
      },
      async init({ discovery }) {
        const url = await discovery.getBaseUrl('derp'); // 외부 URL은 discovery.getExternalBaseUrl로 가져올 수도 있다
        const response = await fetch(`${url}/hello`);
      },
    });
  },
});
```
