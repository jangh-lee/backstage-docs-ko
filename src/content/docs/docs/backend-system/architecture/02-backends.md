---
title: 백엔드 인스턴스
slug: docs/backend-system/architecture/backends
description: 백엔드 인스턴스
sidebar:
  label: 백엔드
---

## 백엔드 인스턴스

백엔드를 만드는 주 진입점이다. 그 자체로는 아무 기능이 없고, 여러 요소를 서로 연결하는 일만 맡는다.
백엔드를 몇 개나 배포할지는 직접 정한다. 모든 기능을 하나에 담을 수도 있고, 여러 개의 작은 배포로 나눌 수도 있다.

아래는 카탈로그 플러그인만 설치하고 시작하는 간단한 백엔드 예제다.

```ts
import { createBackend } from '@backstage/backend-defaults';
import scaffolderPlugin from '@backstage/plugin-scaffolder-backend';

// 백엔드 인스턴스를 만든다
const backend = createBackend();

// 원하는 기능을 설치한다
backend.add(import('@backstage/plugin-catalog-backend'));

// 명시적인 참조로도 기능을 설치할 수 있다
backend.add(scaffolderPlugin);

// 백엔드를 시작한다
backend.start();
```

`createBackend`를 호출해 새 백엔드 인스턴스를 만든다. 이 인스턴스는 앱에 제공하는 모든 기능을 서로 연결한다. 또한 플러그인에서 쓸 모든 [코어 서비스](../core-services/01-index.md)의 기본 구현을 제공한다. 다만 백엔드를 만드는 시점에는 실제 작업이 일어나지 않고, 모두 `backend.start()` 호출로 미뤄진다.

백엔드 인스턴스에 기능을 추가하려면 `.add(...)` 메서드를 쓴다. 기능은 플러그인, 모듈, 서비스 팩토리 중 하나다. 플러그인과 모듈을 만드는 방법은 [플러그인과 모듈 만들기 문서](../building-plugins-and-modules/01-index.md)에서, 서비스 팩토리를 설치하는 방법은 [백엔드 만들기 문서](../building-backends/01-index.md)에서 더 읽을 수 있다.

원하는 기능을 모두 추가했으면 `.start()` 메서드를 호출한다. 그러면 백엔드가 시작되고 모든 기능을 초기화한다. 백엔드는 시작할 때 충돌이 없는지 모든 기능을 검증한다. 예를 들어 순환 의존성이 없는지 확인한다.

내부적으로 `createBackend`는 `@backstage/backend-app-api`의 `createSpecializedBackend`를 호출한다. 이 함수가 서비스나 기능 없이 백엔드 인스턴스를 실제로 만든다. `createBackend`는 '필요한 것을 모두 갖춘' 방식이고, `createSpecializedBackend`는 더 저수준이라고 생각하면 된다.

앞서 말했듯이 프로젝트에 이런 백엔드를 여러 개 만들어 백엔드를 나누고, 서로 독립적으로 스케일할 수 있는 여러 백엔드를 배포할 수도 있다. 예를 들어 카탈로그 플러그인만 활성화한 백엔드와 스캐폴더(Scaffolder) 플러그인만 활성화한 백엔드를 따로 배포할 수 있다.

### 백엔드 시작 결과

`Backend.start()` 메서드는 모든 플러그인과 모듈의 상세한 성공/실패 상태와 소요 시간 정보가 담긴 `BackendStartupResult`를 반환한다. 시작에 실패하면 전체 시작 결과가 담긴 `BackendStartupError`를 던지므로, 어느 플러그인이나 모듈이 실패했는지 진단하기가 쉬워진다.

```ts
backend.start(
  ({ result }) => {
    console.log(`Backend startup result: ${JSON.stringify(result, null, 2)}`);
  },
  error => {
    if (error instanceof BackendStartupError) {
      console.error(
        `Backend startup failed: ${JSON.stringify(error.result, null, 2)}`,
      );
    } else {
      console.error(
        `Unexpected error during backend startup: ${error.message}`,
      );
    }
  },
);
```

이 정보는 주로 백엔드에 모니터링이나 디버깅 도구를 추가하려 할 때 유용하다. 이 정보는 시작 과정에서 이미 로그로 남기는 내용을 구조화해 나타낸 것이다.
