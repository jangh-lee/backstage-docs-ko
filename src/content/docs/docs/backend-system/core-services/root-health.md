---
title: 루트 헬스 서비스
description: 헬스(Health) 서비스 문서
sidebar:
  label: 루트 헬스
---

루트 헬스 서비스는 백엔드에 헬스 체크 엔드포인트를 제공한다. 기본적으로 `rootHttpRouter`는 `/.backstage/health/v1/readiness`와 `/.backstage/health/v1/liveness` 엔드포인트를 노출한다. 이 엔드포인트는 루트 헬스 서비스 구현에 따라 백엔드 서비스의 상태를 담은 JSON 오브젝트를 반환한다.

## 서비스 설정하기

다음 예시는 루트 헬스 서비스 구현을 재정의하는 방법을 보여 준다.

```ts
import {
  RootHealthService,
  coreServices,
  createServiceFactory,
} from '@backstage/backend-plugin-api';

const backend = createBackend();

class MyRootHealthService implements RootHealthService {
  async getLiveness() {
    // 자체 구현을 제공한다
    return { status: 200, payload: { status: 'ok' } };
  }

  async getReadiness() {
    // 자체 구현을 제공한다
    return { status: 200, payload: { status: 'ok' } };
  }
}

backend.add(
  createServiceFactory({
    service: coreServices.rootHealth,
    deps: {},
    async factory({}) {
      return new MyRootHealthService();
    },
  }),
);
```

### 헬스 체크 응답의 사용자 정의 헤더

루트 헬스 서비스에 직접 구현되어 있지는 않지만, [RootHttpRouter](./root-http-router.md) 서비스의 기본 구현에는 헬스 체크 응답에 넣을 추가 헤더를 지정하는 설정 옵션이 있다. 예를 들어 다음 설정으로 `service-name` 헤더를 추가할 수 있다.

```yaml
backend:
  health:
    headers:
      service-name: my-service
```

여러 서비스가 함께 도는 환경에서는 헬스 체크 응답에 서비스를 고유하게 식별하는
헤더를 지정해 두는 것이 좋다. 그러면 서비스에 설정한 헬스 체크가 다른 서비스가
아니라 실제로 그 서비스에 닿는지 확인할 수 있다.

예를 들어 Envoy를 쓴다면 [`service_name_matcher`](https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/health_checking#health-check-identity) 설정을 쓰고
`x-envoy-upstream-healthchecked-cluster` 헤더를 일치하는 값으로 지정할 수 있다. 예를 들면 다음과 같다.

```yaml
backend:
  health:
    headers:
      x-envoy-upstream-healthchecked-cluster: my-service
```
