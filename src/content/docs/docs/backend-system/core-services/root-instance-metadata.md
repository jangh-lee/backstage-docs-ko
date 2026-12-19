---
title: 루트 인스턴스 메타데이터 서비스
description: 루트 인스턴스 메타데이터(Root Instance Metadata) 서비스 문서
sidebar:
  label: 루트 인스턴스 메타데이터
---

루트 인스턴스 메타데이터 서비스는 실행 중인 특정 Backstage 백엔드 인스턴스의 정보를 제공한다. 전역에서 고유한 인스턴스 ID와 설치된 모든 백엔드 플러그인 목록이 여기에 포함된다.

_백엔드 인스턴스_ 는 `createBackend`나 `createSpecializedBackend`를 호출할 때마다 반환되는 개별 `Backend` 오브젝트다. 같은 프로세스에서 만든 여러 인스턴스를 포함해 모든 백엔드 인스턴스는 각자의 ID를 가진다. 인스턴스 ID는 원래 인스턴스가 멈춘 뒤에도 다른 백엔드 인스턴스와 공유하거나 재사용해서는 절대 안 된다.

:::note

루트 인스턴스 메타데이터 서비스는 현재 실행 중인 특정 Backstage 인스턴스의 정보만 제공한다. Backstage 인스턴스가 여러 개인 더 복잡한 배포에서는 이 서비스가 모든 인스턴스에 걸친 전체 플러그인 목록을 제공하지 않는다.

:::

## 서비스 사용하기

다음 예시는 `example` 백엔드 플러그인에서 루트 인스턴스 메타데이터 서비스로 인스턴스 ID와 설치된 백엔드 플러그인 목록에 접근하는 방법을 보여 준다.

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
        instanceMetadata: coreServices.rootInstanceMetadata,
      },
      async init({ instanceMetadata }) {
        const instanceId = instanceMetadata.getId();
        const plugins = await instanceMetadata.getInstalledPlugins();
        console.log('Instance ID:', instanceId);
        console.log('Installed plugins:', plugins);
      },
    });
  },
});
```

인스턴스 ID는 백엔드 인스턴스가 살아 있는 동안 바뀌지 않으며, 불투명한 문자열로 다뤄야 한다(should). 기본적으로 백엔드 인스턴스를 만들 때마다 새 무작위 UUID를 따로 생성한다.

## 인스턴스 ID 지정하기

백엔드를 만들 때 인스턴스 ID를 넘길 수 있다. 배포 환경이 백엔드 인스턴스마다 전역에서 고유한 새 식별자를 할당할 때 유용하다.

```ts
import { createBackend } from '@backstage/backend-defaults';

const backend = createBackend({
  instanceId: process.env.BACKSTAGE_INSTANCE_ID,
});
```

설정한 인스턴스 ID는 전역에서 고유해야 하며 다른 백엔드 인스턴스가 재사용해서는 안 된다. Backstage는 넘겨받은 ID의 고유성을 검증하지 않으므로, 이 요구 사항을 지키는 책임은 호출하는 쪽에 있다.

## 동적 플러그인 등록

루트 인스턴스 메타데이터 서비스는 시작 시점에 `backend.start()` 호출로 등록된 플러그인을 인식한다. 새로 설치한 플러그인을 인식시키려면 실행 중인 백엔드 인스턴스를 재시작해야 한다.
