---
title: 백엔드 피처 로더
slug: docs/backend-system/architecture/feature-loaders
description: 백엔드 피처 로더
sidebar:
  label: 피처 로더
---

백엔드 피처 로더(feature loader)는 Backstage 백엔드에서 기능을 프로그래밍 방식으로 골라 설치하는 데 쓴다. 정적 설정에 따라 기능을 켜거나 끄기, 런타임에 기능을 동적으로 로드하기, 시스템 상태에 따라 기능을 조건부로 로드하기 같은 다양한 유스케이스에 쓸 수 있다.

피처 로더는 `@backstage/backend-plugin-api`가 내보내는 `createBackendFeatureLoader` 함수로 정의한다. 이 함수는 `loader` 함수와, 서비스 의존성을 선언하는 선택적 `deps` 오브젝트를 받는다. 플러그인이나 모듈과 달리 피처 로더는 루트 스코프 서비스에만 의존할 수 있다. 그래도 [루트 설정](../core-services/root-config.md)이나 [루트 로거](../core-services/root-logger.md) 같은 서비스에는 접근할 수 있다.

`loader` 함수는 여러 방식으로 정의할 수 있으며, 핵심 조건은 어떤 형태로든 `BackendFeature` 목록을 반환하는 것이다. 백엔드 기능이란 `backend.add(...)`에 넘길 수 있는 종류의 오브젝트로, 서비스 팩토리, 플러그인, 모듈, 심지어 다른 피처 로더도 해당한다. `loader` 함수는 동기나 비동기 함수일 수 있고, 더 복잡한 로직이 필요하면 제너레이터 함수로 정의할 수도 있다.

## 예제

다음은 피처 로더를 사용하는 몇 가지 예다.

### 단순한 기능 목록

피처 로더는 설치할 기능 목록을 그냥 반환할 수 있다.

```ts
export default createBackendFeatureLoader({
  loader() {
    return [
      import('@backstage/plugin-search-backend'),
      import('@backstage/plugin-search-backend-module-catalog'),
      import('@backstage/plugin-search-backend-module-explore'),
      import('@backstage/plugin-search-backend-module-techdocs'),
    ];
  },
});
```

사용자 정의 기능 모음을 캡슐화할 수도 있다.

```ts
export default createBackendFeatureLoader({
  // 비동기 로더도 괜찮다
  async loader() {
    return [
      createBackendPlugin({
        ...
      }),
      createBackendModule({
        ...
      }),
    ]
  },
});
```

### 조건부 로딩

피처 로더는 설정 서비스 같은 루트 스코프 서비스에 접근할 수 있다. 그래서 설정에 따라 기능을 조건부로 로드할 수 있다. 이 용도에는 제너레이터 함수를 쓰면 편할 때가 많다.

```ts
export default createBackendFeatureLoader({
  deps: {
    config: coreServices.rootConfig,
  },
  // 함수 이름 앞의 `*`가 이 함수를 제너레이터 함수로 만든다
  *loader({ config }) {
    // 검색을 켜는 사용자 정의 설정 플래그 예시
    if (config.getOptionalString('customFeatureToggle.search')) {
      yield import('@backstage/plugin-search-backend');
      yield import('@backstage/plugin-search-backend-module-catalog');
      yield import('@backstage/plugin-search-backend-module-explore');
      yield import('@backstage/plugin-search-backend-module-techdocs');
    }
  },
});
```

### 서비스 팩토리 오버라이드

피처 로더가 등록한 서비스 팩토리는 `backend.add`로 직접 추가한 팩토리보다 우선순위가 낮다. 그래서 피처 로더로 여러 서비스 구현을 한꺼번에 넣으면서도 개별 서비스는 오버라이드할 수 있다.

여러 피처 로더나 서비스 팩토리를 추가하는 순서는 상관없다. 피처 로더 사이에도 우선순위가 없어서, 서로 다른 두 피처 로더가 같은 서비스의 팩토리를 추가하면 백엔드가 시작되지 않는다.

```ts
const backend = createBackend();

backend.add(
  createBackendFeatureLoader({
    async *loader() {
      yield import('./commonDiscoveryService'); // discovery service
      yield import('./commonRootLoggerService'); // 루트 로거 서비스
    },
  }),
);

backend.add(import('./myDiscoveryService')); // discovery service
```

위 예제를 실행하면 백엔드는 `./myDiscoveryService`를 디스커버리 서비스 구현으로 사용해 시작하고, `./commonDiscoveryService`는 무시된다. `./commonRootLoggerService`는 그대로 사용된다.

### 동적 로직

피처 로더는 비동기로 동작할 수도 있어서, 예를 들어 외부 소스에서 데이터를 가져와 로드할 기능을 정할 수 있다.

```ts
export default createBackendFeatureLoader({
  // 함수 이름 앞의 `async *`가 이 함수를 비동기 제너레이터 함수로 만든다.
  async *loader() {
    const localMetadata = await readMetadataFromDisk();

    if (localMetadata.enableSearch) {
      yield import('@backstage/plugin-search-backend');
      yield import('@backstage/plugin-search-backend-module-catalog');

      const remoteMetadata = await fetchMetadata();

      if (remoteMetadata.enableExplore) {
        yield import('@backstage/plugin-search-backend-module-explore');
      }
      if (remoteMetadata.enableTechDocs) {
        yield import('@backstage/plugin-search-backend-module-techdocs');
      }
    }
  },
});
```
