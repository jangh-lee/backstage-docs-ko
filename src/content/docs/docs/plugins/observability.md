---
title: 옵저버빌리티
description: 플러그인에 옵저버빌리티 추가하기
---

:::caution[레거시 문서]

이 절은 레거시 플러그인 문서에 속한다. 새 백엔드 시스템의 로깅은 [로거](../backend-system/core-services/logger.md)와 [루트 로거](../backend-system/core-services/root-logger.md) 코어 서비스 문서를 참고한다. 헬스 체크는 [루트 헬스](../backend-system/core-services/root-health.md)를 참고한다.

:::

이 문서는 Backstage 통합 담당자가 쓸 수 있는 옵저버빌리티(observability) 옵션을 간단히 설명한다.

## Datadog RUM 이벤트

앱에 Datadog 이벤트를 설치하는 방법은 [여기](../integrations/datadog-rum/installation.md)를 참고한다.

## 로깅

### 새 백엔드

백엔드는 `coreServices`에서 중앙 로깅 서비스인 [`rootLogger`](../backend-system/core-services/root-logger.md)와 플러그인별 로거인 [`logger`](../backend-system/core-services/logger.md)를 제공한다. 로그를 더 세분화하려면 플러그인별 로거에서 `.child()` 메서드로 자식 로거를 만들고 JSON 데이터를 넘기면 된다. 예를 들어 플러그인의 특정 구간에 대한 항목을 기록하려면 다음과 같이 한다.

```ts
export function createRouter({ logger }) {
  const router = Router();

  router.post('/task/:taskId/queue', (req, res) => {
    const { taskId } = req.params;
    const taskLogger = logger.child({ task: taskId });
    taskLogger.log('Queueing this task.');
  });

  router.get('/task/:taskId/results', (req, res) => {
    const { taskId } = req.params;
    const taskLogger = logger.child({ task: taskId });
    taskLogger.log('Getting the results of this task.');
  });
}
```

`rootLogger` 구현을 오버라이드해 Backstage 인스턴스의 모든 로그에 메타데이터를 추가할 수도 있다. 예시는 [`rootLogger` 문서](../backend-system/core-services/root-logger.md#configuring-the-service)에 있다.

### 기존 백엔드

백엔드는 중앙 [winston](https://github.com/winstonjs/winston) 루트 로거를 제공하며, 플러그인은 로깅에 이 로거를 쓰도록 되어 있다. 기본 프로덕션 설정에서는 구조화된 JSON 로그를 stdout으로 내보내며, `"service": "backstage"` 필드와 플러그인별 태그가 붙는다. 로그 메시지를 낸 프로세스의 부분을 더 세밀하게 밝히려는 플러그인은 `"component"` 필드를 추가한다.

로그 한 줄은 다음과 같다.

```json
{
  "service": "backstage",
  "type": "plugin",
  "plugin": "catalog",
  "component": "catalog-all-locations-refresh",
  "level": "info",
  "message": "Locations Refresh: Refreshing location bootstrap:bootstrap"
}
```

## 헬스 체크

### 새 백엔드(1.29.0 이후)

새 백엔드는 `RootHealthService`를 제공한다. 이 서비스는 `/.backstage/health/v1/readiness`와 `/.backstage/health/v1/liveness` 엔드포인트를 구현해 백엔드 인스턴스 전체의 헬스 체크를 제공한다.

이 서비스와 사용자 정의 방법은 [루트 헬스 서비스 문서](../backend-system/core-services/root-health.md)에서 더 볼 수 있다.

### 새 백엔드(1.29.0 이전)

새 백엔드는 헬스 체크를 플러그인 기반으로 옮겨 가는 중이라, 헬스 체크 라우트를 제공하는 플러그인은 아직 없다. 하지만 직접 쉽게 추가할 수 있다.

```ts
import {
  coreServices,
  createBackendModule,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';

const healthCheck = createBackendPlugin({
  pluginId: 'healthcheck',

  register(env) {
    env.registerInit({
      deps: {
        rootHttpRouter: coreServices.rootHttpRouter,
      },
      init: async ({ rootHttpRouter }) => {
        // 필요에 따라 라우트 이름과 응답을 바꿀 수 있다.
        rootHttpRouter.use('/healthcheck', (req, res) => {
          res.json({ status: 'ok' });
        });
      },
    });
  },
});
```

### 기존 백엔드

Backstage 리포지터리의 기존 백엔드 예제는 `/healthcheck` 라우트에 아주 기본적인 헬스 체크 엔드포인트를 [제공한다](https://github.com/backstage/backstage/blob/bc18571b7a742863a770b2a54e785d6bbef7e184/packages/backend/src/index.ts#L99). 이런 핸들러를 직접 만든 백엔드에 추가하고, 필요한 헬스 체크 방식에 맞는 로직을 넣을 수 있다.
