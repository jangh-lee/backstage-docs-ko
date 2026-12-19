---
title: 루트 설정 서비스
description: 루트 설정(Root Config) 서비스 문서
sidebar:
  label: 루트 설정
---

이 서비스로 `app-config` YAML 파일의 설정값을 읽을 수 있다.

## 서비스 사용하기

다음 예시는 기본 설정 서비스로 설정값을 가져와 콘솔에 로그로 남기는 방법을 보여 준다.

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
        config: coreServices.rootConfig,
      },
      async init({ log, config }) {
        const baseUrl = config.getString('backend.baseUrl');
        log.warn(`The backend is running at ${baseUrl}`);
      },
    });
  },
});
```

## 서비스 설정하기

`config` 코어 서비스를 설정할 때 선택적으로 넘길 수 있는 추가 설정이 있다.

- `argv` - `process.argv` 대신 설정 로더에 넘길 인자를 재정의한다
- `remote` - 원격 설정 로딩을 설정한다

이 추가 옵션은 다음과 같이 `createBackend`를 호출할 때 코어 서비스 재정의를 추가해 설정할 수 있다.

```ts
import { rootConfigServiceFactory } from '@backstage/backend-defaults/rootConfig';

const backend = createBackend();

backend.add(
  rootConfigServiceFactory({
    argv: [
      '--config',
      '/backstage/app-config.development.yaml',
      '--config',
      '/backstage/app-config.yaml',
    ],
    remote: { reloadIntervalSeconds: 60 },
  }),
);
```

더 세밀하게 사용자 정의하려면 `@backstage/config-loader` 패키지의 여러 API로 설정 서비스 구현을 바꿀 수 있다. 기본 구현은 `ConfigSources.default` 메서드를 쓰며, 이 메서드는 `rootConfigServiceFactory` 함수와 같은 옵션을 받는다. 이 API로 자체 설정 서비스 구현을 만들 수 있다.

```ts
import { ConfigSources } from '@backstage/config-loader';
import { createServiceFactory } from '@backstage/backend-plugin-api';

const backend = createBackend();

backend.add(
  createServiceFactory({
    service: coreServices.rootConfig,
    deps: {},
    async factory() {
      const source = ConfigSources.default({
        argv: [
          '--config',
          '/backstage/app-config.development.yaml',
          '--config',
          '/backstage/app-config.yaml',
        ],
        remote: { reloadIntervalSeconds: 60 },
      });
      console.log(`Loading config from ${source}`);
      return await ConfigSources.toConfig(source);
    },
  }),
);
```

`StaticConfigSource` 같은 다른 설정 소스를 쓰고 `ConfigSources.merge(...)`로 다른 소스와 합칠 수도 있다. `ConfigSource` 인터페이스를 구현해 자체 설정 소스를 만들 수도 있다.
