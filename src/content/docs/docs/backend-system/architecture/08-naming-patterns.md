---
title: 백엔드 시스템 명명 패턴
slug: docs/backend-system/architecture/naming-patterns
description: 백엔드 시스템의 명명 패턴
sidebar:
  label: 명명 패턴
---

백엔드 시스템에서 지켜야 할 명명 패턴이다. 이 패턴을 따르면 패키지 사이에서 내보내기(export)를 일관되게 유지할 수 있고, 내보낸 항목의 용도와 의도를 이해하기도 쉬워진다.

원칙적으로 모든 이름은 카멜 케이스로 쓴다. 단 플러그인 ID와 모듈 ID는 케밥 케이스로 쓴다.

### 플러그인

| 설명 | 패턴           | 예                              | 비고                                               |
| ----------- | ----------------- | ------------------------------------- | --------------------------------------------------- |
| 내보내기      | `<camelId>Plugin` | `catalogPlugin`, `userSettingsPlugin` |                                                     |
| ID          | `'<kebab-id>'`    | `'catalog'`, `'user-settings'`        | 문자, 숫자, 대시로 구성하며 문자로 시작 |

예:

```ts
export const userSettingsPlugin = createBackendPlugin({
  pluginId: 'user-settings',
  ...
})
```

### 모듈

| 설명 | 패턴                      | 예                            | 비고                                               |
| ----------- | ---------------------------- | ----------------------------------- | --------------------------------------------------- |
| 내보내기      | `<pluginId>Module<ModuleId>` | `catalogModuleGithubEntityProvider` |                                                     |
| ID          | `'<module-id>'`              | `'github-entity-provider'`          | 문자, 숫자, 대시로 구성하며 문자로 시작 |

예:

```ts
export const catalogModuleGithubEntityProvider = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'github-entity-provider',
  ...
})
```

### 익스텐션

| 설명 | 패턴                          | 예                               |
| ----------- | -------------------------------- | -------------------------------------- |
| 인터페이스   | `<PluginId><Name>ExtensionPoint` | `CatalogProcessingExtensionPoint`      |
| 참조   | `<pluginId><Name>ExtensionPoint` | `catalogProcessingExtensionPoint`      |
| ID          | `'<pluginId>.<name>'`            | `'catalog.processing'`, `'foo.barBaz'` |

예:

```ts
export interface CatalogProcessingExtensionPoint {
  ...
}

export const catalogProcessingExtensionPoint = createExtensionPoint<CatalogProcessingExtensionPoint>({
  id: 'catalog.processing',
  ...
})
```

<a id="services"></a>

### 서비스

| 설명 | 패턴                | 예                                           |
| ----------- | ---------------------- | -------------------------------------------------- |
| 인터페이스   | `<Name>Service`        | `LoggerService`, `DatabaseService`                 |
| 참조   | `<name>ServiceRef`     | `loggerServiceRef`, `databaseServiceRef`           |
| ID          | `<pluginId>.<name>`    | `'core.rootHttpRouter'`, `'catalog.catalogClient'` |
| 팩토리     | `<name>ServiceFactory` | `loggerServiceFactory`, `databaseServiceFactory`   |

예:

```ts
export interface CatalogClientService {
  ...
}

export const catalogClientServiceRef = createServiceRef<CatalogClientService>({
  id: 'catalog.catalogClient',
  ...
})

export const catalogClientServiceFactory = createServiceFactory({
  service: catalogClientServiceRef,
  ...
})
```

코어 API에 있는 모든 코어 서비스는 위 서비스 참조 명명 패턴의 예외다. `@backstage/backend-plugin-api`는 모든 코어 서비스 참조를 `coreServices` 컬렉션 하나로 제공한다. 마찬가지로 `@backstage/backend-test-utils`는 모든 목(mock) 서비스 구현을 `mockServices` 컬렉션 하나로 내보낸다. 그래서 위 표는 약간 오해의 소지가 있다. `loggerServiceRef`와 `databaseServiceRef`는 실제로 `coreServices.logger`와 `coreService.database`로 제공되기 때문이다. 내보내야 할 서비스가 아주 많은 경우가 아니라면 플러그인에서는 이 패턴을 피하기를 권장한다.

루트 스코프 서비스에는 `Root` 접두사를 붙이는 편이 대체로 좋지만, 필수는 아니다. 예를 들어 `RootHttpRouterService`와 `RootLifecycleService`는 이 패턴을 따르지만, `ConfigService`는 루트 스코프 서비스인데도 따르지 않는다.
