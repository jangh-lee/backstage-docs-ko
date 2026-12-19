---
title: 로거 서비스
description: 로거(Logger) 서비스 문서
sidebar:
  label: 로거
---

이 서비스를 사용하면 플러그인이 로그 정보를 출력할 수 있다. 로거 서비스는 사실 두 가지다. 하나는 루트 로거이고, 다른 하나는 개별 플러그인에 묶인 플러그인 로거다. 플러그인 로거 덕분에 로그 줄에 플러그인 ID가 표시된 보기 좋은 메시지를 얻을 수 있다.

## 서비스 사용하기

다음 예시는 `example` 백엔드 플러그인에서 로거를 받아 콘솔에 보기 좋게 출력되는 경고 메시지를 만드는 방법을 보여 준다.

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
        log: coreServices.logger,
      },
      async init({ log }) {
        log.warn("Here's a nice log line that's a warning!");
      },
    });
  },
});
```
