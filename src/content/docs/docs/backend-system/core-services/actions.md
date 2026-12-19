---
title: 액션(알파)
description: Actions 서비스 문서
---

## 개요

Actions 서비스는 Backstage 백엔드 플러그인 안에 등록된 액션을 찾고 실행하는 표준 인터페이스를 제공하는 코어 서비스다. 이 서비스는 Actions Registry 서비스로 등록된 액션을 소비하는 쪽의 API 역할을 한다. 플러그인은 이 서비스로 사용할 수 있는 액션 목록을 보고, 적절한 인증과 입력 검증을 거쳐 액션을 호출할 수 있다.

## 동작 방식

Actions 서비스는 `ActionsService` 인터페이스를 구현하며, 이 인터페이스는 두 가지 주요 메서드를 제공한다.

- **`list()`:** 사용할 수 있는 모든 액션을 전체 메타데이터와 함께 조회한다. 선언된 시크릿 스키마도 포함한다
- **`invoke()`:** 입력 데이터와 선택적 시크릿을 넘겨 특정 ID의 액션을 실행한다

이 서비스는 [Actions Registry 서비스](./actions-registry.md)와 함께 동작한다. 플러그인이 Actions Registry 서비스에 액션을 등록하면, 이 서비스로 액션을 찾고 실행할 수 있다.

## 액션 식별

액션은 정해진 형식을 따르는 고유 ID로 식별한다.

- 모든 액션 ID에는 액션을 등록한 플러그인의 ID가 접두사로 붙으며, `pluginId:actionName` 패턴을 따른다
- `catalog` 플러그인이 등록한 `fetch-user-info` 액션의 ID는 `catalog:fetch-user-info`다
- `actionsRegistryServiceMock`을 쓰면 플러그인 ID 접두사는 `test:`가 된다

이 이름 규칙으로 액션 이름이 모든 플러그인에서 전역적으로 고유해지고, 소유권이 분명히 드러난다.

## 설정

### 플러그인별로 액션 출처 제한하기

`pluginSources` 설정은 액션을 등록할 수 있는 플러그인을 제한한다.

```yaml
backend:
  actions:
    pluginSources:
      - catalog
```

<a id="filtering-actions"></a>

### 액션 필터링하기

플러그인 수준 제한 외에도 Actions 서비스는 include와 exclude 규칙으로 액션을 필터링할 수 있다. 이를 이용해 Backstage 인스턴스에서 어떤 액션을 노출하거나 실행할 수 있게 할지 세밀하게 제어할 수 있다.

액션은 `id`(glob 패턴 사용)나 `attributes`(`destructive`, `readOnly`, `idempotent`)로 필터링할 수 있다.

**필터 규칙 평가 방식:**

- 한 규칙 안에서 `id`와 `attributes`는 AND로 결합한다
- 같은 `include`나 `exclude` 배열 안의 여러 규칙은 OR로 결합한다

#### 특정 액션 포함하기

```yaml
backend:
  actions:
    filter:
      include:
        # 파괴적이지 않은 catalog 액션을 모두 포함한다
        - id: 'catalog:*'
          attributes:
            destructive: false
        # 또는 모든 플러그인의 fetch 액션을 모두 포함한다
        - id: '*:fetch-*'
```

#### 특정 액션 제외하기

```yaml
backend:
  actions:
    filter:
      exclude:
        # 모든 플러그인의 delete 액션을 모두 제외한다
        - id: '*:delete-*'
        # 또는 파괴적인 액션을 모두 제외한다
        - attributes:
            destructive: true
```

### 권한

`visibilityPermission` 필드와 함께 등록된 액션은 권한 프레임워크로 자동 검사된다. 액션 목록을 조회하면 현재 권한 정책이 거부한 액션은 결과에서 빠진다. 거부된 액션을 호출하면 `404 Not Found` 오류를 반환한다. 액션에 권한을 설정하는 방법은 [Actions Registry 권한](./actions-registry.md#permissions) 문서를 참고한다.

## 서비스 사용하기

### 사용할 수 있는 액션 목록 조회하기

다음은 사용할 수 있는 모든 액션의 목록을 조회하는 예시다.

```typescript
import { ActionsService } from '@backstage/backend-plugin-api';

export async function listAvailableActions(
  actionsService: ActionsService,
  credentials: BackstageCredentials,
) {
  try {
    const { actions } = await actionsService.list({ credentials });

    console.log(`Found ${actions.length} available actions:`);

    actions.forEach(action => {
      console.log(`- ${action.id}: ${action.title}`);
      console.log(`  Description: ${action.description}`);
      console.log(`  Attributes: ${JSON.stringify(action.attributes)}`);

      if (action.schema.input) {
        console.log(
          `  Input Schema: ${JSON.stringify(action.schema.input, null, 2)}`,
        );
      }
    });

    return actions;
  } catch (error) {
    console.error('Failed to list actions:', error);
    throw error;
  }
}
```

### 액션 호출하기

다음은 특정 액션을 실행하는 예시다.

```typescript
import { ActionsService } from '@backstage/backend-plugin-api';

export async function executeAction(
  actionsService: ActionsService,
  actionId: string,
  input: JsonObject,
  credentials: BackstageCredentials,
  secrets?: JsonObject,
) {
  try {
    const { output } = await actionsService.invoke({
      id: actionId,
      input,
      secrets,
      credentials,
    });

    console.log(`Action ${actionId} executed successfully`);
    console.log('Output:', JSON.stringify(output, null, 2));

    return output;
  } catch (error) {
    console.error(`Failed to execute action ${actionId}:`, error);
    throw error;
  }
}

// 사용 예시
async function fetchUserInfo(
  actionsService: ActionsService,
  credentials: BackstageCredentials,
) {
  const output = await executeAction(
    actionsService,
    'catalog:fetch-user-info', // 참고: 액션 ID에는 플러그인 접두사가 포함된다
    {
      userRef: 'user:default/john.doe',
      includeGroups: true,
    },
    credentials,
  );

  return output;
}
```

## 시크릿과 함께 액션 호출하기

일부 액션은 최종 사용자에게서 받아야 하는 외부 자격 증명을 위해 `secrets` 스키마를 선언한다. 어떤 액션에 시크릿이 필요한지는 `list()`가 반환한 액션 메타데이터의 `schema.secrets` 필드를 보면 알 수 있다. 시크릿이 필요한 액션을 호출할 때는 입력과 함께 시크릿을 넘긴다.

```typescript
const { actions } = await actionsService.list({ credentials });
const action = actions.find(a => a.id === 'my-plugin:create-issue');

if (action?.schema.secrets) {
  // 이 액션에는 시크릿이 필요하다. 먼저 사용자에게서 받는다
  const { output } = await actionsService.invoke({
    id: action.id,
    input: { repo: 'backstage/backstage', title: 'My issue' },
    secrets: { githubToken: collectedToken },
    credentials,
  });
}
```

시크릿 스키마를 선언하지 않은 액션에 시크릿을 넘기면 호출이 `InputError`로 거부된다. 마찬가지로 필수 시크릿을 빠뜨려도 `InputError`가 발생한다.

액션에 시크릿을 선언하는 방법은 [Actions Registry 시크릿](./actions-registry.md#secrets) 문서에서 자세히 볼 수 있다.

## 모범 사례

액션 설계, 이름 규칙, 스키마 설계를 폭넓게 다룬 안내는 [Actions Registry 모범 사례](./actions-registry.md#best-practices) 문서를 참고한다.
