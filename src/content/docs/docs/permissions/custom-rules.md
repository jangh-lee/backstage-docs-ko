---
title: 사용자 정의 권한 규칙 정의
description: 기존 리소스에 사용자 정의 권한 규칙을 정의하는 방법
---

유스케이스에 따라 플러그인이 제공하는 [규칙](../references/glossary.md#rule-permission-plugin) 외에 사용자 정의 규칙을 정의해야 할 수 있다. [이전 절](./writing-a-policy.md)에서는 `isEntityOwner` 규칙으로 카탈로그 엔티티 접근을 제어했다. 이 정책을 확장해, 엔티티가 어떤 [시스템](https://backstage.io/docs/features/software-catalog/system-model#system)에 속하는지 확인하는 사용자 정의 규칙을 추가해 보자.

## 사용자 정의 규칙 정의

플러그인은 플러그인 백엔드와의 호환성을 보장하는 타입 안전성을 제공하는 규칙 팩토리를 내보내야 한다. 카탈로그 플러그인은 이 용도로 `@backstage/plugin-catalog-backend/alpha`에서 `createCatalogPermissionRule`을 내보낸다. 참고로 `/alpha` 경로는 이 API가 안정 버전으로 표시될 때까지만 쓰는 임시 경로이다. 이 예제에서는 `permissionRules.ts`라는 새 파일에 규칙을 정의하고 조건을 만든다. 이 파일은 권한 정책 모듈([시작하기](./getting-started.md) 절에서 `yarn new`로 뼈대를 만든 패키지)의 `src/` 디렉터리에 만든다.

권한 규칙의 파라미터 스키마에는 Standard Schema를 구현하고, 동기적으로 검증하며,
JSON Schema 변환을 지원하는 라이브러리를 쓸 수 있다. 비동기 refinement와
변환(transform)은 지원하지 않는다. 아래 예제에서는 Zod v4와
`@backstage/catalog-model`을 쓴다. 설치하려면 다음을 실행한다.

```bash title="from your Backstage root directory"
yarn --cwd plugins/permission-backend-module-custom add zod@4 @backstage/catalog-model
```

```ts title="plugins/permission-backend-module-custom/src/permissionRules.ts"
import type { Entity } from '@backstage/catalog-model';
import { catalogEntityPermissionResourceRef } from '@backstage/plugin-catalog-node/alpha';
import {
  createConditionFactory,
  createPermissionRule,
} from '@backstage/plugin-permission-node';
import * as z from 'zod';

export const isInSystemRule = createPermissionRule({
  name: 'IS_IN_SYSTEM',
  description: 'Checks if an entity is part of the system provided',
  resourceRef: catalogEntityPermissionResourceRef,
  paramsSchema: z.object({
    systemRef: z
      .string()
      .describe('SystemRef to check the resource is part of'),
  }),
  apply: (resource: Entity, { systemRef }) => {
    if (!resource.relations) {
      return false;
    }

    return resource.relations
      .filter(relation => relation.type === 'partOf')
      .some(relation => relation.targetRef === systemRef);
  },
  toQuery: ({ systemRef }) => ({
    key: 'relations.partOf',
    values: [systemRef],
  }),
});

const isInSystem = createConditionFactory(isInSystemRule);

...
```

규칙 정의에 대한 더 자세한 설명은 [플러그인 작성자용 문서](./plugin-authors/03-adding-a-resource-permission-check.md#adding-support-for-conditional-decisions)를 참고한다.

규칙을 권한 정책 모듈의 `src/` 디렉터리에 정의했으므로, 정책 클래스에서 조건을 바로 가져올 수 있다.

```ts
...
/* highlight-add-next-line */
import { isInSystem } from '../permissionRules';

export class CustomPolicy implements PermissionPolicy {
  constructor(private readonly userInfo: UserInfoService) {}

  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    if (isResourcePermission(request.permission, 'catalog-entity')) {
      const ownershipRefs = user
        ? (await this.userInfo.getUserInfo(user.credentials)).ownershipEntityRefs
        : [];
      return createCatalogConditionalDecision(
        request.permission,
        /* highlight-remove-start */
        catalogConditions.isEntityOwner({
          claims: ownershipRefs,
        }),
        /* highlight-remove-end */
        /* highlight-add-start */
        {
          anyOf: [
            catalogConditions.isEntityOwner({
              claims: ownershipRefs,
            }),
            isInSystem({ systemRef: 'interviewing' }),
          ],
        },
        /* highlight-add-end */
      );
    }

    return { result: AuthorizeResult.ALLOW };
  }
}
```

## 플러그인 설정 때 규칙 제공

사용자 정의 규칙을 정의해 정책에 추가했으니, 이제 카탈로그 플러그인에 제공해야 한다. 카탈로그 플러그인은 조건부 인가 결과를 평가할 때 규칙의 `toQuery`와 `apply` 메서드를 쓰므로 이 단계가 중요하다. 카탈로그 백엔드와 권한 백엔드가 같은 서버에서 실행된다는 보장이 없으므로, 규칙을 명시적으로 연결해 런타임에 사용할 수 있게 해야 한다.

:::caution

`PermissionsRegistryService`는 비교적 최근에 추가되어 아직 모든 플러그인이 지원하지는 않는다. 일부 플러그인은 확장할 수 없는 기존 `createPermissionIntegrationRouter`를 여전히 쓸 수 있기 때문이다. 플러그인에 사용자 정의 규칙을 설치할 때 오류가 나면, 그 플러그인을 먼저 `PermissionsRegistryService`를 쓰도록 바꿔야 할 수 있다.

:::

플러그인에 사용자 정의 규칙을 설치하려면 [`PermissionsRegistryService`](../backend-system/core-services/permissionsRegistry.md)를 써야 한다. 위에서 만든 `isInSystemRule`을 카탈로그에 추가하는 단계는 다음과 같다.

1. 권한 정책 모듈의 `src/index.ts`에 추가해 `isInSystemRule`을 모듈에서 내보낸다.

   ```ts
   // highlight-add-next-line
   export { isInSystemRule } from './permissionRules';
   export { permissionModuleCustom as default } from './module';
   ```

2. `packages/backend/src/extensions` 폴더에 다음 내용으로 `catalogPermissionRules.ts` 파일을 만든다.

   ```typescript title="packages/backend/src/extensions/catalogPermissionRules.ts"
   import {
     coreServices,
     createBackendModule,
   } from '@backstage/backend-plugin-api';
   import { isInSystemRule } from '@internal/backstage-plugin-permission-backend-module-custom';

   export default createBackendModule({
     pluginId: 'catalog',
     moduleId: 'permission-rules',
     register(reg) {
       reg.registerInit({
         deps: { permissionsRegistry: coreServices.permissionsRegistry },
         async init({ permissionsRegistry }) {
           permissionsRegistry.addPermissionRules([isInSystemRule]);
         },
       });
     },
   });
   ```

3. 다음으로 아래 줄을 추가해 이를 백엔드에 추가한다.

   ```ts title="packages/backend/src/index.ts"
   // catalog plugin
   backend.add(import('@backstage/plugin-catalog-backend'));
   backend.add(
     import('@backstage/plugin-catalog-backend-module-scaffolder-entity-model'),
   );
   /* highlight-add-next-line */
   backend.add(import('./extensions/catalogPermissionRules'));
   ```

4. 이제 Backstage 인스턴스를 `yarn start`로 실행하면 이 규칙이 카탈로그 플러그인에 추가된다.

수정한 정책은 다음 중 하나라도 참이면 카탈로그 엔티티 리소스 권한을 허용한다.

- 사용자가 대상 엔티티를 소유한다
- 대상 엔티티가 'interviewing' 시스템에 속한다
