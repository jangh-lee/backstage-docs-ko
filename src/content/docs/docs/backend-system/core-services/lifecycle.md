---
title: 라이프사이클 서비스
description: 라이프사이클(Lifecycle) 서비스 문서
sidebar:
  label: 라이프사이클
---

이 서비스를 사용하면 플러그인이 서비스가 종료될 때(예: 파드가 내려가거나 로컬 개발 중에 `Ctrl+C`를 누를 때) 리소스를 정리하는 훅을 등록할 수 있다. 다른 코어 서비스도 내부적으로 같은 메커니즘을 써서 깔끔하게 멈춘다.

백엔드는 `SIGTERM`, `SIGINT`를 받거나 Node.js 프로세스가 `beforeExit`를 내보낼 때 종료된다.

## 서비스 사용하기

다음 예시는 `example` 백엔드 플러그인에서 라이프사이클 서비스를 받아, 서비스가 종료될 때 오래 실행되는 인터벌을 정리하는 방법을 보여 준다.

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
        lifecycle: coreServices.lifecycle,
        logger: coreServices.logger,
      },
      async init({ lifecycle, logger }) {
        // 종료할 때 멈추고 싶은 예시 작업
        const interval = setInterval(async () => {
          await fetch('http://google.com/keepalive').then(r => r.json());
          // 다른 작업을 한다.
        }, 1000);

        lifecycle.addShutdownHook(() => clearInterval(interval));
      },
    });
  },
});
```
