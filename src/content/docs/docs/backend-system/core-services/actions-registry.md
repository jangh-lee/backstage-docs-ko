---
title: 액션 레지스트리(알파)
description: Actions Registry 서비스 문서
---

## 개요

Actions Registry 서비스는 Backstage 백엔드 플러그인 안에서 실행할 수 있는 액션의 분산 레지스트리를 제공하는 코어 서비스다. 플러그인은 이 서비스로 스키마와 실행 로직이 잘 정의된 재사용 가능한 액션을 등록할 수 있다. 덕분에 Backstage 생태계 전반에서 일관성과 재사용성이 높아진다.

<a id="action-structure"></a>

## 액션 구조

서비스에 등록하는 액션은 모두 `ActionsRegistryActionOptions` 타입을 따라야 한다. 이 타입에는 다음이 포함된다.

### 필수 속성

- **`name`:** 액션의 고유 식별자(string)
- **`title`:** 사람이 읽을 수 있는 액션 제목(string)
- **`description`:** 액션이 하는 일에 대한 자세한 설명(string)
- **`schema`:** 스키마 정의를 담은 오브젝트
  - **`input`:** 입력 검증용 Zod 스키마를 반환하는 함수
  - **`output`:** 출력 검증용 Zod 스키마를 반환하는 함수
  - **`secrets`:** (선택) 시크릿 검증용 Zod 스키마를 반환하는 함수. 아래 [시크릿](#secrets)을 참고한다.
- **`action`:** 액션 로직을 실행하는 비동기 함수

<a id="optional-properties"></a>

### 선택 속성

- **`visibilityPermission`:** 권한 프레임워크로 액션의 노출과 접근을 제어하는 `BasicPermission`. 아래 [권한](#permissions)을 참고한다.
- **`attributes`:** 동작 플래그를 담은 오브젝트
  - **`destructive`:** 액션이 데이터를 수정하거나 삭제하는지 나타내는 불리언
  - **`idempotent`:** 액션을 여러 번 실행해도 결과가 같은지 나타내는 불리언
  - **`readOnly`:** 액션이 데이터를 수정하지 않고 읽기만 하는지 나타내는 불리언

### 액션 컨텍스트

액션이 실행되면 다음을 담은 컨텍스트 오브젝트(`ActionsRegistryActionContext`)를 받는다.

- **`input`:** 정의한 입력 스키마에 맞게 검증된 입력 데이터
- **`secrets`:** 정의한 시크릿 스키마에 맞게 검증된 시크릿 데이터. 시크릿 스키마를 선언하지 않았으면 `undefined`
- **`logger`:** 액션 안에서 로깅할 LoggerService 인스턴스
- **`credentials`:** 인증과 인가에 쓰는 BackstageCredentials

## 서비스 사용하기

### 액션 등록하기

다음은 Actions Registry 서비스에 액션을 등록하는 예시다.

```typescript
import { ActionsRegistryService } from '@backstage/backend-plugin-api/alpha';

export function registerMyActions(actionsRegistry: ActionsRegistryService) {
  // 간단한 읽기 전용 액션을 등록한다
  actionsRegistry.register({
    name: 'fetch-user-info',
    title: 'Fetch User Information',
    description: 'Retrieves user information from the catalog',
    schema: {
      input: z =>
        z.object({
          userRef: z.string(),
          includeGroups: z.boolean().optional(),
        }),
      output: z =>
        z.object({
          user: z.object({
            name: z.string(),
            email: z.string(),
            groups: z.array(z.string()).optional(),
          }),
        }),
    },
    attributes: {
      readOnly: true,
      idempotent: true,
    },
    action: async ({ input, logger, credentials }) => {
      logger.info(`Fetching user info for ${input.userRef}`);

      // 여기서 액션 로직을 수행한다
      const user = await fetchUserFromCatalog(input.userRef, credentials);

      return {
        output: {
          user: {
            name: user.name,
            email: user.email,
            groups: input.includeGroups ? user.groups : undefined,
          },
        },
      };
    },
  });

  // 파괴적인 액션을 등록한다
  actionsRegistry.register({
    name: 'delete-entity',
    title: 'Delete Entity',
    description: 'Removes an entity from the catalog',
    schema: {
      input: z =>
        z.object({
          entityRef: z.string(),
          force: z.boolean().optional(),
        }),
      output: z =>
        z.object({
          deletedEntities: z.array(z.string()),
        }),
    },
    attributes: {
      destructive: true,
      idempotent: false,
    },
    action: async ({ input, logger, credentials }) => {
      logger.warn(`Deleting entity ${input.entityRef}`);

      // 여기서 삭제 로직을 수행한다
      const { deletedEntities } = await deleteEntityFromCatalog(
        input.entityRef,
        input.force,
        credentials,
      );

      return {
        output: deletedEntities,
      };
    },
  });
}
```

### 플러그인에서 서비스에 접근하기

플러그인에서 Actions Registry 서비스를 쓰려면 의존성 주입으로 접근한다.

```typescript
import {
  createBackendPlugin,
  coreServices,
} from '@backstage/backend-plugin-api';
import { actionsRegistryServiceRef } from '@backstage/backend-plugin-api/alpha';

export const myPlugin = createBackendPlugin({
  pluginId: 'my-plugin',
  register(env) {
    env.registerInit({
      deps: {
        actionsRegistry: actionsRegistryServiceRef,
        logger: coreServices.logger,
      },
      async init({ actionsRegistry, logger }) {
        logger.info('Registering actions...');
        registerMyActions(actionsRegistry);
        logger.info('Actions registered successfully');
      },
    });
  },
});
```

<a id="permissions"></a>

## 권한

액션은 선택적으로 `visibilityPermission`을 선언해 Backstage 권한 프레임워크로 노출과 접근을 제어할 수 있다. `visibilityPermission`은 리소스 권한이 아닌 `BasicPermission`이어야 한다. 이 값을 설정하면 인가된 호출자에게만 액션이 목록에 보이고 접근할 수 있다.

Actions 서비스나 `/.backstage/actions/v1/...` HTTP 엔드포인트로 접근할 때 권한 정책이 거부한 액션은 목록 결과에서 빠지고, 호출하면 존재하지 않는 것처럼 `404 Not Found`를 반환한다.

액션에 선언한 권한은 `PermissionsRegistryService`에 자동으로 등록되므로 권한 정책 시스템에 나타난다.

### 액션 제공 여부 확인하기

백엔드 서비스는 서비스 자격 증명으로 해당 플러그인에
`GET /.backstage/actions/v1/status`를 요청해 플러그인이 액션을 등록했는지 확인할 수
있다. 응답에는 `hasActions` 불리언이 들어 있다.

이 상태는 플러그인이 액션을 하나라도 등록했는지를 나타낸다.
`backend.actions.pluginSources`, `backend.actions.filter`, 호출자별 노출 권한과는
무관하며, 액션 메타데이터를 노출하지 않는다.
이 엔드포인트에는 서비스 주체(service principal)만 접근할 수 있다.

### 액션에 권한 추가하기

```typescript
import { createPermission } from '@backstage/plugin-permission-common';

// 액션용 권한을 정의한다
const myDeletePermission = createPermission({
  name: 'my-plugin.actions.deleteEntity',
  attributes: { action: 'delete' },
});

actionsRegistry.register({
  name: 'delete-entity',
  title: 'Delete Entity',
  description: 'Removes an entity from the catalog',
  visibilityPermission: myDeletePermission,
  schema: {
    input: z => z.object({ entityRef: z.string() }),
    output: z => z.object({ deleted: z.boolean() }),
  },
  action: async ({ input }) => {
    // 액션 로직
    return { output: { deleted: true } };
  },
});
```

`visibilityPermission` 필드가 없는 액션은 하위 호환성을 위해 모든 호출자에게 계속 보이고 접근할 수 있다.

<a id="secrets"></a>

## 시크릿

액션은 `secrets` 스키마를 선언해 최종 사용자에게 외부 자격 증명을 요청할 수 있다. API 토큰, 개인 액세스 토큰(personal access token)처럼 Backstage 자체 인증 시스템에 속하지 않는 민감한 값이 그 예다. 시크릿은 입력 스키마와 분리되어 있으므로, 액션을 MCP 도구로 노출할 때 도구 정의나 LLM 컨텍스트에 나타나지 않는다.

### 시크릿 스키마 선언하기

`schema` 오브젝트에 `input`, `output`과 함께 `secrets` 함수를 추가한다. 입력 스키마와 같은 방식으로 동작하며, Zod 인스턴스를 받아 Zod 오브젝트 스키마를 반환한다.

```typescript
actionsRegistry.register({
  name: 'create-issue',
  title: 'Create GitHub Issue',
  description: 'Creates an issue in a GitHub repository',
  schema: {
    input: z =>
      z.object({
        repo: z.string(),
        title: z.string(),
        body: z.string().optional(),
      }),
    output: z =>
      z.object({
        issueUrl: z.string(),
      }),
    secrets: z =>
      z.object({
        githubToken: z
          .string()
          .describe('GitHub Personal Access Token with repo scope'),
      }),
  },
  attributes: {
    destructive: false,
  },
  action: async ({ input, secrets, credentials }) => {
    const octokit = new Octokit({ auth: secrets.githubToken });

    const { data } = await octokit.issues.create({
      owner: input.repo.split('/')[0],
      repo: input.repo.split('/')[1],
      title: input.title,
      body: input.body,
    });

    return { output: { issueUrl: data.html_url } };
  },
});
```

액션 컨텍스트의 `secrets` 필드는 선언한 스키마에 따라 완전히 타입이 지정된다. `secrets` 스키마가 없는 액션은 `secrets` 필드로 `undefined`를 받는다.

### 시크릿이 시스템을 거치는 흐름

시크릿은 입력과 같은 방식으로 Zod 스키마에 맞춰 검증된다. 시크릿이 필수인데 제공되지 않았거나 검증에 실패하면 액션은 `InputError`를 반환한다. 시크릿 스키마를 선언하지 않은 액션에 시크릿을 넘겨도 요청이 거부된다.

시크릿 스키마는 목록 엔드포인트가 반환하는 액션 메타데이터에 포함된다. 그래서 호출자는 액션을 호출하기 전에 어떤 시크릿이 필요한지 알 수 있다.

<a id="best-practices"></a>

## 모범 사례

### 이름 짓기 규칙

- **kebab-case 사용:** 액션 이름은 kebab-case로 쓴다(예: `fetch-user-info`, `create-repository`)
- **설명적으로:** 액션이 하는 일을 분명히 드러내는 이름을 고른다
- **중복 피하기:** 플러그인 컨텍스트는 따로 있으므로 액션 이름에 플러그인 이름을 넣지 않는다
- **동사 사용:** 액션 이름은 동작을 나타내는 동사로 시작한다(예: `fetch`, `create`, `delete`, `update`)

## 오류 처리

액션에 문제가 생기면 `@backstage/errors`의 오류 클래스를 쓴다. 이 오류는 Actions 서비스와 [MCP Actions Backend](../../ai/mcp-actions.md) 같은 소비자가 인식하며, 호출자에게 오류 메시지를 전달한다. 인식하지 못하는 오류 타입은 일반적인 `500 Server Error`가 될 수 있다.

```ts
import { NotFoundError, NotAllowedError } from '@backstage/errors';

actionsRegistry.register({
  name: 'update-resource',
  title: 'Update Resource',
  description: 'Updates a resource by ID',
  schema: {
    input: z => z.object({ id: z.string() }),
    output: z => z.object({ updated: z.boolean() }),
  },
  attributes: { destructive: false, readOnly: false, idempotent: true },
  action: async ({ input, credentials }) => {
    const resource = await getResource(input.id);

    if (!resource) {
      throw new NotFoundError(`Resource ${input.id} not found`);
    }

    if (!hasPermission(credentials, resource)) {
      throw new NotAllowedError(
        `Insufficient permissions for resource ${input.id}`,
      );
    }

    await updateResource(resource);
    return { output: { updated: true } };
  },
});
```

<a id="action-attributes-reference"></a>

## 액션 속성 참조

| 속성          | 타입    | 기본값                                  | 설명                                                        |
| ------------- | ------- | --------------------------------------- | ----------------------------------------------------------- |
| `destructive` | boolean | 읽기 전용이면 `false`, 아니면 `true`    | 액션이 데이터를 수정하거나 삭제함을 나타낸다. 주의해서 쓴다. |
| `idempotent`  | boolean | `false`                                 | 액션을 여러 번 실행해도 결과가 같음을 나타낸다              |
| `readOnly`    | boolean | `false`                                 | 액션이 데이터를 수정하지 않고 읽기만 함을 나타낸다          |

이 속성은 액션 소비자가 액션의 동작을 이해하고, 액션의 특성에 맞는 안전장치, 재시도, 최적화를 구현하는 데 도움이 된다.
