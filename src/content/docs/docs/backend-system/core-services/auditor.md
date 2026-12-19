---
title: Auditor 서비스
description: Auditor 서비스 문서
sidebar:
  label: Auditor
---

## 개요

이 문서는 Auditor 서비스를 설명한다. Auditor 서비스는 애플리케이션 안에서 일어나는 보안 관련 이벤트를 기록하고 보고하는 코어 서비스다. 기본적으로 이 서비스는 로깅에 `rootLogger` 코어 서비스를 쓴다.

## 주요 기능

- 보안 이벤트를 기록하는 표준 방법을 제공한다.
- 이벤트를 심각도 수준별로 분류할 수 있다.
- 이벤트마다 상세한 메타데이터를 지원한다.
- 이벤트의 성공·실패를 보고할 수 있다.
- 인증 서비스, 플러그인 서비스와 통합해 더 풍부한 컨텍스트를 담는다.
- Backstage 플러그인과 쉽게 통합할 수 있도록 서비스 팩토리를 제공한다.

## 동작 방식

Auditor 서비스는 `AuditorService` 인터페이스를 구현하는 `Auditor` 클래스를 정의한다. 이 클래스는 `logFn`으로 다양한 심각도 수준의 감사 이벤트를 관련 메타데이터와 함께 기록한다. 또한 인증 서비스, 플러그인 서비스와 통합해 행위자(actor) 정보와 플러그인 컨텍스트를 담는다.

`auditorServiceFactory`는 `rootLogger` 코어 서비스를 감싸고, 개별 플러그인용 자식 로거를 만드는 팩토리 함수를 제공한다. 그래서 플러그인마다 상속받은 메타데이터와 추가 메타데이터를 가진 자체 로거를 둘 수 있다.

## 사용 지침

Auditor 서비스는 특별한 주의가 필요하거나 컴플라이언스 규정의 적용을 받는 보안 관련 이벤트를 기록하기 위해 만들어졌다. 이런 이벤트는 주로 다음과 같은 동작과 관련된다.

- 사용자 세션 관리
- 데이터 접근과 수정
- 시스템 설정 변경

보안상 중요하지 않은 일반 애플리케이션 로깅에는 Backstage가 제공하는 표준 `LoggerService`를 써야 한다. 그래야 감사 로그가 핵심에 집중하고 관련성을 유지한다.

## 서비스 사용하기

Backstage 플러그인에서는 의존성 주입으로 Auditor 서비스에 접근할 수 있다. 다음은 Express 라우트 핸들러 안에서 서비스에 접근해 감사 이벤트를 만드는 예시다.

```typescript
export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
  const { auditor } = options;

  const router = Router();
  router.use(express.json());

  router.post('/my-endpoint', async (req, res) => {
    const auditorEvent = await auditor.createEvent({
      eventId: 'my-endpoint-call',
      request: req,
      meta: {
        // ... 요청에 대한 메타데이터
      },
    });

    try {
      // ... 요청을 처리한다

      await auditorEvent.success();
      res.status(200).json({ message: 'Succeeded!' });
    } catch (error) {
      await auditorEvent.fail({ error });
      res.status(500).json({ message: 'Failed!' });
      throw error;
    }
  });

  return router;
}
```

이 예시에서는 `/my-endpoint`로 들어오는 요청마다 감사 이벤트를 만든다. 요청 처리 결과에 따라 `success`나 `fail` 메서드를 호출한다.

## 이름 짓기 규칙

감사 이벤트를 정의할 때는 일관성과 명확성을 위해 다음 지침을 따른다.

- **kebab-case 사용:** 이벤트 ID는 kebab-case로 쓴다(예: `user-session`, `file-download`, `entity-fetch`).
- **논리적 그룹은 `eventId`로:** `eventId`는 관련 작업을 묶는 넓은 범주나 논리적 그룹을 나타낸다. 예를 들어 `entity-fetch`는 엔티티 조회 이벤트를 모두 묶고, `location-mutate`는 로케이션을 변경하는 동작을 모두 묶는다.
- **그룹 안의 구체적인 동작은 `meta.queryType`(또는 관련 필드)으로:** `queryType`, `actionType` 같은 `meta` 필드로 넓은 `eventId` 그룹 안에서 실제로 일어난 동작이나 쿼리를 지정한다.
  - 예를 들어 `eventId: entity-fetch`에서 ID로 엔티티를 조회했다면 `meta: { queryType: 'by-id' }`를 쓴다. 다른 예시는 다음과 같다.
    - 모든 엔티티 조회는 `meta: { queryType: 'all' }`.
    - 쿼리로 엔티티 조회는 `meta: { queryType: 'by-query' }`.
    - 엔티티를 삭제했다면 `eventId: entity-mutate`에 `meta: { actionType: 'delete' }`.
    - 로케이션을 추가했다면 `eventId: location-mutate`에 `meta: { actionType: 'create' }`.
  - 추적하는 이벤트에 컨텍스트를 더하려면 `meta` 필드를 쓴다.
- **중복 접두사 피하기:** 이벤트 이름에 플러그인 ID와 관련된 중복 접두사를 넣지 않는다. 플러그인 컨텍스트는 이미 따로 제공된다.
- **명확하고 간결하게:** 감사하는 이벤트를 명확하고 간결하게 나타내는 이름을 고른다.

## 자주 쓰는 meta 키와 값

다음 표는 감사 이벤트의 `meta` 오브젝트에 자주 나오는 키와 그 형식이다.

| 키            | 설명                                                          | 형식                              | 예시                                                                      |
| ------------- | ------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------- |
| `queryType`   | 데이터를 조회할 때 수행한 쿼리 유형.                          | kebab-case 문자열                 | `all`, `by-id`, `by-name`, `by-query`, `by-refs`, `ancestry`, `by-entity` |
| `actionType`  | 데이터를 수정할 때 수행한 동작 유형.                          | kebab-case 문자열                 | `create`, `delete`, `refresh`                                             |
| `entityRef`   | `kind`, 네임스페이스, 이름을 포함한 엔티티의 전체 참조.       | `[kind]:[namespace]/[name]`       | `component:default/my-component`, `group:my-org/team-a`                   |
| `locationRef` | 작업 대상 로케이션에 대한 구체적인 참조.                      | 로케이션을 나타내는 임의의 문자열 | `url:https://example.com/catalog-info.yaml`, `custom:default/my-location` |
| `uid`         | 작업에 관련된 로케이션이나 다른 오브젝트의 고유 식별자.       | 유효한 고유 ID 문자열             | `9a4e740b-e557-427f-b9f2-0d4f092b1c1e`                                    |

이 규칙을 따르면 검색, 필터링, 이해가 쉬운, 더 구조적이고 유익한 감사 기록이 남는다. 기록되는 이벤트를 더 잘 묶고 이해할 수 있다.

## 감사 이벤트 예시

이 이름 규칙과 meta 필드를 실제로 어떻게 쓰는지 보여 주기 위해, 다음 예시는 흔한 작업의 전형적인 감사 이벤트를 보여 준다.

**전형적인 읽기 작업 예시:**

모든 엔티티를 조회하는 작업의 전형적인 감사 이벤트는 다음과 같다.

```json
{
  "eventId": "entity-fetch",
  "meta": {
    "queryType": "all"
  }
  ...
}
```

**전형적인 쓰기 작업 예시:**

엔티티를 삭제하는 작업의 전형적인 감사 이벤트는 다음과 같다.

```json
{
  "eventId": "entity-mutate",
  "meta": {
    "actionType": "delete",
    "uid": "some-entity-uid",
    "entityRef": "component:default/petstore"
  },
  "severityLevel": "medium"
  ...
}
```

## Auditor 구현 실전 예시

Auditor 기능을 효과적으로 쓰는 방법을 알려면 Catalog Backend를 살펴보기를 권장한다. 여기에는 유용한 자료가 두 가지 있다.

- **코드 구현 예시(createRouter.ts):**
  - Catalog Backend의 [`createRouter.ts`](https://github.com/backstage/backstage/blob/master/plugins/catalog-backend/src/service/createRouter.ts) 파일은 Backstage 백엔드 플러그인에 `AuditorService`를 실제로 통합한 예를 보여 준다.
  - 특히 감사 이벤트를 만드는 줄을 보면 된다. `eventId`, `severityLevel` 같은 핵심 파라미터를 설정하고 `queryType`, `entityRef` 같은 관련 메타데이터를 넣는 방법이 나온다.
- **문서 예시:**
  - 소프트웨어 카탈로그 [감사 문서](../../features/software-catalog/audit-events.md)의 "Audit Events" 절은 발생하는 감사 이벤트를 문서화한 좋은 구조의 예시다.
  - 플러그인 작업별로 다양한 `eventId` 값과 그에 대응하는 `meta` 필드(예: `queryType`, `actionType`)를 자세히 적는 방법을 보여 준다.

이 예시는 Backstage 플러그인에서 `AuditorService`로 감사 이벤트를 효과적으로 관리하는 방법을 코드 수준의 시연과 문서화 지침 양쪽으로 보여 준다.

## 심각도와 로그 수준 매핑

Auditor 서비스는 플러그인이 중요한 이벤트를 심각도별로 분류해 기록할 수 있게 한다. `severityLogLevelMappings` 설정 옵션으로 이 심각도 수준을 Backstage 백엔드의 실제 로그 수준에 어떻게 매핑할지 사용자 정의할 수 있다. 그래서 감사 로그의 상세도를 정밀하게 제어할 수 있다.

### 설정

`severityLogLevelMappings`는 `app-config.yaml` 파일의 `backend.auditor` 섹션에서 설정한다. 이 구조로 Auditor 서비스가 지원하는 심각도 수준마다 로그 수준을 지정할 수 있다. 전체 매핑을 바꾸지 않고 개별 심각도 수준만 오버라이드할 수도 있다.

설정 예시:

```yaml
backend:
  auditor:
    severityLogLevelMappings:
      low: debug
      medium: info
      high: warn
      critical: error
```

<a id="severity-levels-and-default-mappings"></a>

### 심각도 수준과 기본 매핑

Auditor 서비스는 다음 심각도 수준을 지원한다.

- `low`: 중요도가 낮은 이벤트. 보통 정보성 또는 디버그 수준이다.
- `medium`: 어느 정도 주의가 필요한, 중간 중요도의 이벤트.
- `high`: 문제나 보안 이슈를 나타낼 수 있는, 중요도가 높은 이벤트.
- `critical`: 즉각적인 주의가 필요한 치명적인 이벤트.

기본적으로 이 심각도 수준은 다음 로그 수준에 매핑된다.

- `low`: `debug`
- `medium`: `info`
- `high`: `info`
- `critical`: `info`

그래서 기본적으로 medium, high, critical 이벤트는 info 수준으로 기록되고, low 수준 이벤트는 debug로 취급된다.

## 감사 로그 출력 분리하기

기본적으로 감사 이벤트는 백엔드 로거를 쓴다. 출력을 따로 설정하려면 사용자 정의
auditor 서비스 팩토리에서 `@backstage/backend-defaults/auditor`의
`DefaultRootAuditorService`를 쓴다.

```ts
import {
  coreServices,
  createServiceFactory,
} from '@backstage/backend-plugin-api';
import { DefaultRootAuditorService } from '@backstage/backend-defaults/auditor';

backend.add(
  createServiceFactory({
    service: coreServices.auditor,
    deps: {
      auth: coreServices.auth,
      config: coreServices.rootConfig,
      httpAuth: coreServices.httpAuth,
      plugin: coreServices.pluginMetadata,
    },
    createRootContext() {
      return DefaultRootAuditorService.create({
        meta: { deployment: 'production' },
      });
    },
    factory(deps, auditor) {
      return auditor.forPlugin(deps);
    },
  }),
);
```

분리된 출력은 타임스탬프와 `isAuditEvent` 필드가 포함된 JSON을 쓴다.
`create`에 넘기는 옵션에서 Winston 3 형식과 트랜스포트를 포함해 사용자 정의
`format`이나 `transports`를 지정할 수 있다. 사용자 정의 형식과 트랜스포트에 필요한
의존성은 백엔드 패키지에 설치한다.

`WinstonRootAuditorService`는 `DefaultRootAuditorService`의 사용 중단된 별칭이다.
사용 중단된 `WinstonRootAuditorServiceOptions` 타입은 트랜스포트를 검사하거나 감싸는
기존 코드를 위해 Winston 트랜스포트 멤버를 유지한다. 새 구현에는
`DefaultRootAuditorServiceOptions`를 쓴다.
