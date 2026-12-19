---
title: 권한 레지스트리 서비스
slug: docs/backend-system/core-services/permissions-registry
description: 권한 레지스트리(Permissions Registry) 서비스 문서
sidebar:
  label: 권한 레지스트리
---

이 서비스를 사용하면 플러그인이 새 권한, 규칙, 리소스 유형을 등록하고 [권한 프레임워크](../../permissions/overview.md)와 통합할 수 있다.

## 서비스 사용하기

`permissionsRegistry` 서비스를 사용하는 방법을 깊이 알아보려면 [플러그인 작성자를 위한 권한 가이드](../../permissions/plugin-authors/01-setup.md)를 참고한다.

기존 플러그인에 새 사용자 정의 권한 규칙을 추가하기만 하면 된다면 [사용자 정의 권한 규칙 가이드](../../permissions/custom-rules.md)를 참고한다.

## `createPermissionIntegrationRouter`에서 마이그레이션하기

이 서비스가 나오기 전에는 플러그인이 `createPermissionIntegrationRouter`로 같은
기능을 구현했다. 플러그인을 마이그레이션하려면 라우터의
`createPermissionIntegrationRouter` 호출을 찾아 제거하되, 넘기던 옵션은 모두 복사해
둔다. 예를 들면 다음과 같다.

```ts
export async function createRouter() {
  const router = Router();

  /* highlight-remove-start */
  const permissionIntegrationRouter = createPermissionIntegrationRouter({
    resourceType: RESOURCE_TYPE_MY_RESOURCE,
    permissions: [myResourcePermissions],
    rules: [myResourceRule],
  });

  router.use(permissionIntegrationRouter);
  /* highlight-remove-end */

  // ...
}
```

다음으로 플러그인에 `PermissionsRegistryService` 의존성을 추가하고 같은 옵션을
넘긴다.

```ts
export const examplePlugin = createBackendPlugin({
  pluginId: 'example',
  register(env) {
    env.registerInit({
      deps: {
        logger: coreServices.logger,
        /* highlight-add-next-line */
        permissionsRegistry: coreServices.permissionsRegistry,
      },
      /* highlight-remove-next-line */
      async init({ logger }) {
        /* highlight-add-next-line */
      async init({ logger, permissionsRegistry }) {
        logger.log('This is a silly example plugin with no functionality');

        /* highlight-add-start */
        permissionsRegistry.addResourceType({
          resourceType: RESOURCE_TYPE_MY_RESOURCE,
          permissions: [myResourcePermissions],
          rules: [myResourceRule],
        });
        /* highlight-add-end */
      },
    });
  },
});
```

`createPermissionIntegrationRouter`에 `permissions` 옵션만 넘겼다면 대신
`permissionsRegistry.addPermissions`를 사용한다.

`createPermissionIntegrationRouter`에 `resources` 옵션으로 여러 리소스 유형을
넘겼다면 리소스 유형마다 `permissionsRegistry.addResourceType`을 여러 번 호출한다.
