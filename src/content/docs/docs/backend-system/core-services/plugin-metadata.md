---
title: 플러그인 메타데이터 서비스
description: 플러그인 메타데이터(Plugin Metadata) 서비스 문서
sidebar:
  label: 플러그인 메타데이터
---

이 서비스로 현재 플러그인의 메타데이터를 조회할 수 있다. 특히 플러그인 범위의 다른 서비스가 자신을 인스턴스화하는 대상 플러그인의 ID를 알아야 할 때 이 서비스를 사용한다.

## 서비스 사용하기

다음 예시는 자신이 어느 플러그인에 "속하는지" 알고 싶어 하는 가상의 플러그인 범위 서비스를 보여 준다.

```ts
import {
  coreServices,
  createServiceFactory,
} from '@backstage/backend-plugin-api';

export const myServiceFactory = createServiceFactory({
  service: myServiceRef,
  deps: {
    logger: coreServices.logger,
    plugin: coreServices.pluginMetadata,
  },
  async factory({ logger, plugin }) {
    const pluginId = plugin.getId();
    logger.info(`Creating an instance of my service for plugin '${id}'`);
    return ...; // TODO
  },
});
```
