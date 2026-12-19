---
title: 백엔드 만들기
slug: docs/backend-system/building-backends
description: 백엔드 시스템으로 백엔드 만들기
sidebar:
  label: 개요
---

:::note

아직 새 백엔드 시스템을 사용하지 않는 기존 백엔드가 있다면
[마이그레이션](./08-migrating.md)을 참고한다.

:::

이 절에서는 Backstage 백엔드를 직접 설정하고 사용자 정의하는 방법을 다룬다. 백엔드 인스턴스가 더 큰 시스템 안에서 어떤 위치에 있는지도 일부 다루지만, 백엔드 시스템에서 백엔드가 맡는 역할을 더 깊이 알고 싶다면 [아키텍처 절](../architecture/02-backends.md)을 참고한다.

## 개요

최소 구성의 Backstage 백엔드는 매우 가볍다. 주변 도구와 문서를 빼면 `package.json` 파일과 `src/index.ts` 파일만 있는 패키지 하나다. 이 패키지는 보통 Backstage 모노레포의 `packages/backend` 폴더에 두지만, 위치는 자유롭게 정해도 된다. 백엔드 패키지는 `@backstage/create-app`으로 만든 모든 프로젝트에 포함되므로 보통은 직접 만들 필요가 없다.

`@backstage/create-app`으로 새 프로젝트를 만들면 다음과 비슷한 `src/index.ts`가 있는 백엔드 패키지가 생긴다.

```ts
import { createBackend } from '@backstage/backend-defaults'; // 아래 예제에서는 생략한다

const backend = createBackend();

backend.add(import('@backstage/plugin-app-backend'));
backend.add(import('@backstage/plugin-catalog-backend'));
backend.add(import('@backstage/plugin-scaffolder-backend'));
backend.add(
  import('@backstage/plugin-catalog-backend-module-scaffolder-entity-model'),
);

backend.start();
```

초기 설정에는 플러그인과 모듈이 몇 개 더 있지만, 전체 구조는 같다.

이 파일에서는 `createBackend`로 새 백엔드를 만든 뒤, 그 백엔드에 포함할 여러 플러그인, 모듈, 서비스를 설치한다. 플러그인은 독립적인 기능이고, 모듈은 기존 플러그인이나 모듈을 보강하며, 서비스는 더 깊은 사용자 정의를 위해 동작을 오버라이드하는 데 쓸 수 있다. 각 모듈은 플러그인 하나만 대상으로 삼을 수 있고, 그 플러그인도 같은 백엔드에 있어야 한다. 마지막으로 `start` 메서드를 호출해 백엔드를 시작한다.

## 사용자 정의

기존 플러그인과 모듈을 백엔드에 설치하는 것 말고도, 백엔드 설치를 사용자 정의하는 방법이 몇 가지 있다.

### 설정

가장 손쉬운 방법은 정적 설정일 것이다. 자세한 내용은 [설정 작성](../../conf/writing.md) 문서를 참고한다. 백엔드 자체의 동작은 물론 여러 플러그인과 모듈의 동작까지 다양한 측면을 설정할 수 있다. 어떤 설정이 있는지는 각 플러그인이나 모듈의 문서를 참고해야 한다. [코어 서비스](../core-services/01-index.md) 문서에서도 코어 서비스 설정 방법을 다루니 함께 확인하자.

### 서비스

서비스도 중요한 사용자 정의 지점이다. 서비스를 쓰면 백엔드를 더 깊고 폭넓게 사용자 정의할 수 있다. 서비스는 프론트엔드 시스템의 [유틸리티 API](../../api/utility-apis.md)와 비슷하게, 의존성 주입으로 공통 기능을 플러그인과 모듈에 제공한다. 서비스에 관한 자세한 내용은 [아키텍처 절](../architecture/03-services.md)에서 볼 수 있다.

로깅, 데이터베이스 접근, HTTP 제공 등을 위해 모든 백엔드에 반드시 설치해야 하는 코어 서비스 묶음이 있다. 다행히 `@backstage/backend-defaults` 패키지의 `createBackend`를 쓰면 이 서비스가 모두 기본으로 설치된다. 표준 설정이라면 이미 이 방식을 쓰고 있다.

사용자 정의가 필요하면 이 서비스는 모두 직접 만든 구현으로 바꿀 수 있다. 가장 간단한 방법은 기존 서비스 구현에 옵션을 더해 쓰는 것이다. 코어 서비스 상당수는 이렇게 사용자 정의할 수 있지만, 의미 있는 옵션이 없는 서비스도 있어서 전부 되지는 않는다.

예를 들어 원격 설정 로딩을 켜도록 코어 설정 서비스를 사용자 정의하고 싶다고 하자. 다음과 같이 하면 된다.

```ts
import { rootConfigServiceFactory } from '@backstage/backend-app-api';

const backend = createBackend();

backend.add(
  rootConfigServiceFactory({
    remote: { reloadIntervalSeconds: 60 },
  }),
);
```

이렇게 하면 URL을 설정 대상으로 넘길 수 있고, 그 URL에서 60초마다 변경 사항을 폴링한다.

위 내용에는 예외가 하나 있다. 프레임워크가 제공하는 내장 `PluginMetadataService`는 오버라이드할 수 없다.

<a id="custom-service-implementations"></a>

### 사용자 정의 서비스 구현

서비스를 오버라이드할 때 기존 구현만 쓸 수 있는 것은 아니다. 사용자 정의 서비스 팩토리를 직접 제공할 수도 있다. 이렇게 하면 서비스를 완전히 새로운 구현으로 전역 오버라이드하거나, 기존 구현 위에 로직을 덧붙일 수 있다.

서비스를 오버라이드하려면 위와 마찬가지로 `services` 옵션에 제공하되, 이번에는 `createServiceFactory`로 팩토리를 만들어야 한다. 예를 들어 기본 `LoggerService`를 직접 만든 것으로 바꾸려면 다음과 같이 한다.

```ts
const backend = createBackend();

backend.add(
  createServiceFactory({
    service: coreServices.logger,
    deps: {
      rootLogger: coreServices.rootLogger,
      plugin: coreServices.pluginMetadata,
      config: coreServices.rootConfig,
    },
    factory({ rootLogger, plugin, config }) {
      const labels = readCustomLogLabelsForPlugin(config, plugin); // 사용자 정의 로직
      return rootLogger.child(labels);
    },
  }),
);
```

`LoggerService`는 플러그인마다 전용 로거 인스턴스를 만드는 역할을 하고, `RootLoggerService`가 실제 로깅 구현이다. `LoggerService`의 기본 구현은 플러그인 ID를 담은 `plugin` 레이블을 로거에 붙인다. 위의 사용자 정의 구현에서는 설정에서 추가 레이블을 읽어 함께 붙인다.

이 예제에서 보듯 서비스에는 서로 다른 스코프가 있어서, 개별 플러그인 스코프이거나 루트 백엔드 인스턴스 스코프일 수 있다. 자세한 내용은 [아키텍처 절](../architecture/03-services.md)을 참고한다.

<a id="split-into-multiple-backends"></a>

## 여러 백엔드로 분리하기

Backstage를 배포하는 더 고급 방법으로, 백엔드 플러그인을 여러 백엔드 배포로 나눌 수 있다. 그 장점은 [배포 문서](../../deployment/scaling.md)와 [위협 모델](../../overview/threat-model.md#trust-model)에서 설명하므로, 여기서는 방법에 집중한다.

별도 백엔드를 만들려면 백엔드 패키지를 하나 더 만들어야 한다. 이 패키지는 기존 백엔드와 별도로 빌드하고 배포한다. 현재 `yarn new`로 백엔드를 만드는 템플릿은 없으므로, 기존 패키지를 복사해 고치는 방법이 가장 빠르다. 이름은 자유롭게 정하면 되고, 어떻게 나누느냐에 따라 달라진다. 이 예제에서는 간단한 접미사만 붙인다. 디렉터리 구조는 다음과 같은 모습이 될 것이다.

```text
packages/
  backend-a/
    src/
      index.ts
    package.json <- "name": "backend-a"
  backend-b/
    src/
      index.ts
    package.json <- "name": "backend-b"
```

이제 각 `src/index.ts` 파일에서 해당 백엔드에 포함할 플러그인과 모듈만 남기고 정리하면 된다. 예를 들어 스캐폴더(Scaffolder) 플러그인을 분리하려면 다음과 같은 모습이 된다.

```ts
const backend = createBackend();

backend.add(import('@backstage/plugin-app-backend'));
backend.add(import('@backstage/plugin-catalog-backend'));
backend.add(
  import('@backstage/plugin-catalog-backend-module-scaffolder-entity-model'),
);
backend.start();
```

`backend-b`는 다음과 같다. `package.json`의 의존성도 잊지 말고 정리하자.

```ts
const backend = createBackend();

backend.add(import('@backstage/plugin-scaffolder-backend'));
backend.start();
```

이제 백엔드를 별도 배포 두 개로 나눴지만, 둘이 서로 통신할 수 있게 해야 한다. 이 부분이 어렵고 다소 번거로운데, 현재 Backstage는 이를 해결하는 기본 제공 방법이 없기 때문이다. 두 백엔드에 `DiscoveryService`의 사용자 정의 구현을 직접 설정해, 서로 올바른 URL을 반환하게 해야 한다. 마찬가지로 두 백엔드를 라우팅을 처리하는 프록시 뒤에 두지 않는 한, 프론트엔드에도 `DiscoveryApi`의 사용자 정의 구현을 제공해야 한다.

### 분리된 백엔드 배포 아키텍처 예시

아래는 더 정교한 구성의 예로, 백엔드 배포 세 개가 각자 플러그인과 모듈 묶음을 가진다. 프론트엔드 앱과 백엔드 인스턴스 사이에는 트래픽을 알맞은 인스턴스로 라우팅하는 리버스 프록시가 있다. Backstage 배포를 보호하는 방법의 하나로, 이 프록시를 인증 리버스 프록시로 설정해 인증되지 않은 사용자의 백엔드 인스턴스 접근을 막을 수도 있다.

![수평 확장된 백엔드 시스템 세 개로 분리한 Backstage 배포 다이어그램](../../assets/backend-system/scaled-deployments.drawio.svg)

이 예제에서는 카탈로그와 검색 플러그인을 한 백엔드 배포로 분리했다. 프록시는 `/api/catalog/`와 `/api/search/`로 가는 트래픽을 모두 이 인스턴스로 라우팅한다. 이렇게 나누면 두 플러그인을 독립적으로 스케일하고 배포할 수 있고, 성능과 보안 측면에서도 격리된다. 마찬가지로 TechDocs와 스캐폴더 플러그인도 분리하고, 나머지 트래픽은 App, Auth, Proxy 플러그인이 있는 인스턴스로 라우팅한다.

또한 각 플러그인은 자체 논리 데이터베이스를 가지지만, 실제 데이터베이스 관리 시스템(DBMS) 인스턴스는 공유하도록 설정하는 경우가 많다는 것도 볼 수 있다. 물론 필수는 아니며, 필요에 따라 데이터베이스를 더 나누거나 합쳐도 된다.

## 시작 설정

`backend.startup` 설정 블록으로 시작 중에 플러그인이나 플러그인 모듈이 부팅에 실패했을 때 백엔드가 어떻게 동작할지 제어할 수 있다. 기본적으로 플러그인이나 모듈의 부팅 실패는 치명적이어서 백엔드가 중단된다. 이 설정을 쓰면 특정 플러그인이나 모듈을 선택 사항으로 만들거나, 기본값을 뒤집어 명시적으로 필수로 지정한 것만 빼고 모두 선택 사항으로 만들 수 있다.

### 플러그인 부팅 실패 처리

플러그인이 부팅에 실패하면 기본적으로 백엔드는 시작을 중단한다. 플러그인마다 `onPluginBootFailure: continue`로 이 동작을 바꿀 수 있다.

```yaml
backend:
  startup:
    plugins:
      catalog:
        onPluginBootFailure: continue
```

이렇게 설정하면 `catalog` 플러그인이 시작 중에 충돌해도 백엔드는 오류를 로그로 남기고 나머지 플러그인을 계속 시작한다. 데이터에 따라 생기는 문제를 해결할 때 유용하다. 충돌하는 플러그인을 설치한 채로 두면서도 나머지 백엔드는 요청을 처리하게 할 수 있기 때문이다.

### 플러그인 모듈 부팅 실패 처리

`onPluginModuleBootFailure`로 개별 플러그인 모듈에도 같은 제어를 적용할 수 있다.

```yaml
backend:
  startup:
    plugins:
      catalog:
        modules:
          github: # createBackendModule({ moduleId: '...' })에 선언한 moduleId
            onPluginModuleBootFailure: continue
```

이렇게 하면 `github` 카탈로그 모듈이 실패해도 `catalog` 플러그인이나 나머지 백엔드는 멈추지 않는다. `modules` 아래의 키는 플러그인이나 엔티티 프로바이더 이름이 아니라 `createBackendModule`에 선언한 `moduleId`라는 점에 유의한다.

### 전역 기본값 설정

플러그인마다 `continue` 모드를 하나씩 지정하는 대신, 전역 기본값을 뒤집어 모든 플러그인이 실패해도 계속 진행하고 특정 플러그인만 반드시 성공하도록 할 수 있다.

```yaml
backend:
  startup:
    default:
      onPluginBootFailure: continue
    plugins:
      auth:
        onPluginBootFailure: abort
```

이 예제에서는 `auth`를 빼고 모든 플러그인이 선택 사항이다. `auth`는 명시적으로 `abort`로 설정했으므로 반드시 성공적으로 시작해야 한다.

같은 `default` 메커니즘을 `onPluginModuleBootFailure`로 모듈에도 쓸 수 있다.

```yaml
backend:
  startup:
    default:
      onPluginModuleBootFailure: continue
    plugins:
      catalog:
        modules:
          github:
            onPluginModuleBootFailure: abort
```

### 전체 설정 참조

```yaml
backend:
  startup:
    # 플러그인별이나 모듈별로 지정하지 않았을 때 적용되는 전역 기본값
    default:
      # 기본값은 'abort'. 'continue'로 설정하면 모든 플러그인이 기본적으로 선택 사항이 된다.
      onPluginBootFailure: abort # or continue
      # 기본값은 'abort'. 'continue'로 설정하면 모든 플러그인 모듈이 기본적으로 선택 사항이 된다.
      onPluginModuleBootFailure: abort # or continue

    # 플러그인별, 모듈별 오버라이드
    plugins:
      <pluginId>:
        # 이 플러그인의 기본 부팅 실패 동작을 오버라이드한다.
        onPluginBootFailure: abort # or continue
        modules:
          <moduleId>:
            # 이 플러그인 모듈의 기본 부팅 실패 동작을 오버라이드한다.
            onPluginModuleBootFailure: abort # or continue
```
