---
title: "스캐폴더 태스크, 파라미터, 단계, 액션 인가하기"
description: 템플릿의 일부를 인가하고 스캐폴더 태스크 접근을 인가하는 방법
---

스캐폴더(Scaffolder) 플러그인은 Backstage [권한 프레임워크](../../permissions/overview.md)와 통합된다. 이를 이용하면 템플릿을 실행하는 사용자에 따라 템플릿의 특정 파라미터와 단계에 대한 접근을 제어할 수 있다. 스캐폴더 태스크에 대한 접근도 제어할 수 있다.

:::tip

아래 예시를 더 잘 이해하려면 진행하기 전에 [권한 정책 작성하기](../../permissions/writing-a-policy.md) 문서를 꼭 읽어 본다.

:::

<a id="authorizing-inline-template-dry-runs"></a>

## 인라인 템플릿 드라이 런 인가하기

`templateDryRunPermission` 권한은 인라인 소프트웨어 템플릿 드라이 런(dry run)을
제출할 수 있는 주체를 제어한다. 이 권한은 `/v2/dry-run` 엔드포인트와
`scaffolder:dry-run-template` 백엔드 액션 모두에 적용된다.

선택한 사용자나 서비스만 인라인 템플릿을 제출할 수 있어야 할 때 이 권한을 쓴다. 직접
보내는 드라이 런 요청에는 `taskCreatePermission`도 필요하며, 백엔드 액션은 호출자의
자격 증명으로 같은 엔드포인트를 호출한다. 드라이 런이 실행하는 각 액션은 여전히
`actionExecutePermission` 권한으로 인가한다.

예를 들어 다음 정책은 사용자 `alice`만 인라인 템플릿 드라이 런을 제출할 수 있게
한다.

```ts title="packages/backend/src/plugins/permission.ts"
import { templateDryRunPermission } from '@backstage/plugin-scaffolder-common/alpha';
import {
  AuthorizeResult,
  isPermission,
  PolicyDecision,
} from '@backstage/plugin-permission-common';
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';

class ExamplePermissionPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    if (isPermission(request.permission, templateDryRunPermission)) {
      return {
        result:
          user?.info.userEntityRef === 'user:default/alice'
            ? AuthorizeResult.ALLOW
            : AuthorizeResult.DENY,
      };
    }

    return { result: AuthorizeResult.ALLOW };
  }
}
```

<a id="authorizing-parameters-and-steps"></a>

## 파라미터와 단계 인가하기

특정 파라미터나 단계에 권한이 필요하다고 표시하려면, 해당 파라미터나 단계에 태그를 하나 이상 담은 `backstage:permissions` 속성을 추가한다. 예를 들면 다음과 같다.

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: my_custom_template
spec:
  type: service
  parameters:
    - title: Provide some simple information
      properties:
        title:
          title: Title
          type: string
    - title: Extra information
      properties:
        description:
          title: Description
          type: string
      backstage:permissions:
        tags:
          - secret
  steps:
    - id: step1
      name: First log
      action: debug:log
      input:
        message: hello
    - id: step2
      name: Log message
      action: debug:log
      input:
        message: hello
      backstage:permissions:
        tags:
          - secret
```

이 예시에서는 `description` 파라미터와 `step2` 단계에 `secret` 태그가 표시되어 있다.

템플릿을 실행하는 사용자에 따라 파라미터와 단계를 조건부로 인가하려면, 스캐폴더 플러그인이 제공하는 `templateParameterReadPermission`과 `templateStepReadPermission` 권한을 대상으로 [권한 정책을 수정한다](../../permissions/writing-a-policy.md). 예를 들면 다음과 같다.

```ts title="packages/backend/src/plugins/permission.ts"
/* highlight-add-start */
import {
  templateParameterReadPermission,
  templateStepReadPermission,
} from '@backstage/plugin-scaffolder-common/alpha';
import {
  createScaffolderActionConditionalDecision,
  scaffolderTemplateConditions,
} from '@backstage/plugin-scaffolder-backend/alpha';
/* highlight-add-end */

class ExamplePermissionPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    /* highlight-add-start */
    if (
      isPermission(request.permission, templateParameterReadPermission) ||
      isPermission(request.permission, templateStepReadPermission)
    ) {
      if (user?.info.userEntityRef === 'user:default/bob')
        return createScaffolderTemplateConditionalDecision(request.permission, {
          not: scaffolderTemplateConditions.hasTag({ tag: 'secret' }),
        });
    }
    /* highlight-add-end */

    return {
      result: AuthorizeResult.ALLOW,
    };
  }
}
```

이 예시에서 사용자 `bob`은 `secret` 태그가 표시된 파라미터나 단계를 읽을 권한이 없다.

이 기능을 위협 모델에서 권장하는 대로 카탈로그의 템플릿 수집(ingestion)을 제한하는 방법과 함께 쓰면, 특정 액션을 제한하는 탄탄한 체계를 만들 수 있다.

<a id="authorizing-actions"></a>

### 액션 인가하기

파라미터나 단계와 마찬가지로, 스캐폴더 플러그인은 특정 액션에 대한 접근을 제한하는 권한을 제공한다. 템플릿을 안전하게 지키고 싶을 때 유용하다.

특정 액션에 대한 접근을 제한하려면 권한 정책을 다음과 같이 수정한다.

```ts title="packages/backend/src/plugins/permission.ts"
/* highlight-add-start */
import { actionExecutePermission } from '@backstage/plugin-scaffolder-common/alpha';
import {
  createScaffolderActionConditionalDecision,
  scaffolderActionConditions,
} from '@backstage/plugin-scaffolder-backend/alpha';
/* highlight-add-end */

class ExamplePermissionPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    /* highlight-add-start */
    if (isPermission(request.permission, actionExecutePermission)) {
      if (user?.info.userEntityRef === 'user:default/alice') {
        return createScaffolderActionConditionalDecision(request.permission, {
          not: scaffolderActionConditions.hasActionId({
            actionId: 'debug:log',
          }),
        });
      }
    }
    /* highlight-add-end */

    return {
      result: AuthorizeResult.ALLOW,
    };
  }
}
```

이 권한 정책을 적용하면 사용자 `alice`는 `debug:log` 액션을 실행할 수 없다.

여러 규칙을 조합해 액션에 전달하는 입력을 제한할 수도 있다.
아래 예시에서 `alice`는 액션 입력으로 `{ "message": "not-this!" }`를 넘기면 `debug:log`를 실행할 수 없다.

```ts title="packages/backend/src/plugins/permission.ts"
/* highlight-add-start */
import { actionExecutePermission } from '@backstage/plugin-scaffolder-common/alpha';
import {
  createScaffolderActionConditionalDecision,
  scaffolderActionConditions,
} from '@backstage/plugin-scaffolder-backend/alpha';
/* highlight-add-end */

class ExamplePermissionPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    /* highlight-add-start */
    if (isPermission(request.permission, actionExecutePermission)) {
      if (user?.info.userEntityRef === 'user:default/alice') {
        return createScaffolderActionConditionalDecision(request.permission, {
          not: {
            allOf: [
              scaffolderActionConditions.hasActionId({ actionId: 'debug:log' }),
              scaffolderActionConditions.hasProperty({
                key: 'message',
                value: 'not-this!',
              }),
            ],
          },
        });
      }
    }
    /* highlight-add-end */

    return {
      result: AuthorizeResult.ALLOW,
    };
  }
}
```

<a id="authorizing-scaffolder-tasks"></a>

### 스캐폴더 태스크 인가하기

스캐폴더 플러그인은 태스크, 태스크 로그, 태스크 생성, 태스크 취소에 대한 접근을 제한하는 권한도 제공한다. 스캐폴더의 이런 영역에 누가 접근할 수 있는지 제어하고 싶을 때 유용하다. 태스크 접근을 만든 사람에게만 허용하면서, 특정 사용자에게는 모든 태스크를 볼 권한을 주도록 정책을 설정할 수 있다.

백엔드 모듈은 `coreServices.permissionsRegistry.addPermissionRules`로
`scaffolder-task` 리소스에 사용자 정의 규칙을 추가할 수 있다. 이 규칙은 개별 태스크
접근과 태스크 목록 필터링에 평가된다. 규칙을 등록한다고 접근이 허용되지는 않는다.
권한 정책이 그 규칙을 쓰는 조건을 반환해야 한다. 읽기 권한과 취소 권한은 계속 따로
관리된다.

다음은 간단한 예시다.

```ts title="packages/src/backend/plugins/permissions.ts"
/* highlight-add-start */
import {
  taskCancelPermission,
  taskCreatePermission,
  taskReadPermission,
} from '@backstage/plugin-scaffolder-common/alpha';
import {
  AuthorizeResult,
  isPermission,
  PolicyDecision,
} from '@backstage/plugin-permission-common';
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';
import {
  createScaffolderTaskConditionalDecision,
  scaffolderTaskConditions,
} from '@backstage/plugin-scaffolder-backend/alpha';
/* highlight-add-end */

class ExamplePermissionPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    /* highlight-add-start */
    if (isPermission(request.permission, taskReadPermission)) {
      // alice는 모든 태스크를 읽을 수 있다
      if (user?.info.userEntityRef === 'user:default/alice') {
        return {
          result: AuthorizeResult.ALLOW,
        };
      }

      // 사용자는 자신이 만든 태스크를 읽을 수 있다
      return createScaffolderTaskConditionalDecision(
        request.permission,
        scaffolderTaskConditions.isTaskOwner({
          createdBy: user?.info.userEntityRef ? [user?.info.userEntityRef] : [],
        }),
      );
    }

    if (isPermission(request.permission, taskCreatePermission)) {
      const userArray = ['user:default/bob', 'user:default/alice'];
      const allowed = userArray.some(
        allowedUser => user?.info.userEntityRef === allowedUser,
      );
      if (allowed) {
        return {
          result: AuthorizeResult.ALLOW,
        };
      }
      return {
        result: AuthorizeResult.DENY,
      };
    }
    if (isPermission(request.permission, taskCancelPermission)) {
      // bob은 자신의 태스크만 취소할 수 있다
      if (user?.info.userEntityRef === 'user:default/bob') {
        return createScaffolderTaskConditionalDecision(
          request.permission,
          scaffolderTaskConditions.isTaskOwner({
            createdBy: user?.info.userEntityRef
              ? [user?.info.userEntityRef]
              : [],
          }),
        );
      }
      // alice는 모든 태스크를 취소할 수 있다
      if (user?.info.userEntityRef === 'user:default/alice') {
        return {
          result: AuthorizeResult.ALLOW,
        };
      }
      return {
        result: AuthorizeResult.DENY,
      };
    }
    /* highlight-add-end */

    return {
      result: AuthorizeResult.DENY,
    };
  }
}
```

위 예시 권한 정책에서는 사용자 `bob`에게 다음 작업과 리소스에 대한 권한만 준다.

- `bob`이 만든 스캐폴더 태스크와 관련 이벤트·로그 읽기
- `bob`이 만든 진행 중인 스캐폴더 태스크 취소
- 소프트웨어 템플릿 실행(사실상 새 스캐폴더 태스크 생성)

반면 사용자 `alice`에게는 다음 권한을 준다.

- 모든 스캐폴더 태스크와 관련 이벤트·로그 읽기
- 진행 중인 모든 스캐폴더 태스크 취소
- 소프트웨어 템플릿 실행

그 밖의 모든 사용자에게는 다음 작업과 리소스에 대한 권한을 준다.

- 자신이 만든 스캐폴더 태스크와 관련 이벤트·로그 읽기

스캐폴더가 제공하는 규칙은 단순하지만, 조합하면 더 복잡한 유스케이스도 구현할 수 있다.
