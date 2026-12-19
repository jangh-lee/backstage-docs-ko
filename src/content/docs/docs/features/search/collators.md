---
title: 콜레이터
description: 콜레이터로 Backstage 콘텐츠 인덱싱하기
---

Backstage에는 [카탈로그](#catalog)와 [TechDocs](#techdocs)용 [콜레이터(collator)](./concepts.md#collators) 2개가 기본으로 들어 있다. [Backstage 커뮤니티](#community-collators)에서 만든 콜레이터도 있다!

<a id="catalog"></a>

## 카탈로그

카탈로그 콜레이터는 카탈로그의 모든 엔티티를 인덱싱한다. 기본으로 설치되지만, 직접 추가해야 한다면 다음과 같이 한다.

먼저 백엔드 앱에 플러그인을 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-search-backend-module-catalog
```

그런 다음 다음 줄을 추가한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

// 검색 플러그인
backend.add(import('@backstage/plugin-search-backend'));

/* highlight-add-start */
backend.add(import('@backstage/plugin-search-backend-module-catalog'));
/* highlight-add-end */

backend.start();
```

### 카탈로그 콜레이터 설정하기

다음 절에서는 이 콜레이터에서 사용할 수 있는 설정을 설명한다.

#### 스케줄링

카탈로그 콜레이터는 기본적으로 10분마다 실행된다. 설정에 일정을 추가해 직접 정할 수 있다.

```yaml title="app-config.yaml
search:
  collators:
    catalog:
      schedule: # SchedulerServiceTaskScheduleDefinition과 같은 옵션
        # 코드에서 쓰는 것처럼 cron, ISO 기간, "사람이 읽는 기간"을 지원한다
        initialDelay: { seconds: 90 }
        # 코드에서 쓰는 것처럼 cron, ISO 기간, "사람이 읽는 기간"을 지원한다
        frequency: { hours: 6 }
        # 코드에서 쓰는 것처럼 ISO 기간, "사람이 읽는 기간"을 지원한다
        timeout: { minutes: 3 }
```

#### 필터링

카탈로그 엔티티 중 특정 부분 집합만 수집하고 싶다면 `filter` 설정 옵션을 사용한다. 다음은 기본 예시다.

```yaml title"app-config.yaml"
search:
  collators:
    catalog:
      filter:
        kind: ['component', 'api']
        spec.lifecycle: production
```

위 예시는 `kind`가 `component` 또는 `api`이면서(AND) `spec.lifecycle`이 `production`인 엔티티만 수집한다.

다음과 같이 더 복잡한 필터를 적용할 수도 있다.

```yaml title"app-config.yaml"
search:
  collators:
    catalog:
      filter:
        - kind: ['API']
          spec.type: openapi
        - kind: ['Component']
          spec.lifecycle: experimental
```

이 예시는 `kind`가 `api`이고 `spec.type`이 `openapi`인 모든 엔티티, 또는(OR) `kind`가 `component`이면서(AND) `spec.lifecycle`이 `experimental`인 모든 엔티티를 수집한다.

:::tip

필터 설정은 `EntityFilterQuery` 문법으로 구현되어 있다. 자세한 내용은 [`EntityFilterQuery` 참조 문서](https://backstage.io/api/stable/types/_backstage_catalog-client.index.EntityFilterQuery.html)에 있다.

:::

## TechDocs

TechDocs 콜레이터는 카탈로그의 모든 TechDocs를 인덱싱한다. 기본으로 설치되지만, 직접 추가해야 한다면 다음과 같이 한다.

먼저 백엔드 앱에 플러그인을 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-search-backend-module-techdocs
```

그런 다음 다음 줄을 추가한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

// 검색 플러그인
backend.add(import('@backstage/plugin-search-backend'));

/* highlight-add-start */
backend.add(import('@backstage/plugin-search-backend-module-techdocs'));
/* highlight-add-end */

backend.start();
```

### TechDocs 콜레이터 설정하기

TechDocs 콜레이터는 기본적으로 10분마다 실행된다. 설정에 일정을 추가해 직접 정할 수 있다.

```yaml title="app-config.yaml
search:
  collators:
    techdocs:
      schedule: # SchedulerServiceTaskScheduleDefinition과 같은 옵션
        # 코드에서 쓰는 것처럼 cron, ISO 기간, "사람이 읽는 기간"을 지원한다
        initialDelay: { seconds: 90 }
        # 코드에서 쓰는 것처럼 cron, ISO 기간, "사람이 읽는 기간"을 지원한다
        frequency: { hours: 6 }
        # 코드에서 쓰는 것처럼 ISO 기간, "사람이 읽는 기간"을 지원한다
        timeout: { minutes: 3 }
```

`techdocs.experimentalTechdocsPermissions`를 활성화하면 TechDocs 검색 결과를 쿼리 시점에 `techdocs.entity.read`로 거른다. [TechDocs 접근을 제한하는 방법](../techdocs/how-to-guides.md#how-to-restrict-access-to-techdocs-using-permissions)을 참고한다.

### 카탈로그 콜레이터로 필터링하기

TechDocs 콜레이터는 기본적으로 `metadata.annotations.backstage.io/techdocs-ref` 어노테이션이 있는 카탈로그 엔티티만 골라낸다. 엔티티를 더 걸러 내고 싶다면 `techDocsCollatorEntityFilterExtensionPoint`로 두 가지 방법을 쓸 수 있다.

```typescript
export const exampleCustomCatalogFiltering = createBackendModule({
  pluginId: 'search',
  moduleId: 'search-techdocs-collator-entity-filter',
  register(reg) {
    reg.registerInit({
      deps: {
        customCollatorFilter: techDocsCollatorEntityFilterExtensionPoint,
      },
      async init({ customCollatorFilter }) {
        /* 카탈로그 파라미터로 필터링 */
        customCollatorFilter.setCustomCatalogApiFilters([
          { kind: ['API', 'Component', ...] },
          { metadata: ['...more filters'] },
        ]);

        /* 사용자 정의 함수로 필터링 */
        customCollatorFilter.setEntityFilterFunction((entities: Entity[]) =>
          entities.filter(
            entity => entity.metadata?.annotations?.abc === 'xyz',
          ),
        );
      },
    });
  },
});
```

<a id="community-collators"></a>

## 커뮤니티 콜레이터

Backstage 커뮤니티에서 제공하는 것으로 알려진 검색 콜레이터는 다음과 같다.

- [`@backstage-community/plugin-search-backend-module-explore`](https://github.com/backstage/community-plugins/tree/main/workspaces/explore/plugins/search-backend-module-explore): [Explore 플러그인](https://github.com/backstage/community-plugins/tree/main/workspaces/explore/plugins/explore)의 콘텐츠를 인덱싱한다.
- [`@backstage/plugin-search-backend-module-stack-overflow-collator`](https://github.com/backstage/backstage/tree/master/plugins/search-backend-module-stack-overflow-collator): Stack Overflow의 콘텐츠를 인덱싱한다.
- [`@backstage-community/search-backend-module-adr`](https://github.com/backstage/community-plugins/tree/main/workspaces/adr/plugins/search-backend-module-adr): [ADR 플러그인](https://github.com/backstage/community-plugins/tree/main/workspaces/adr/plugins/adr)의 콘텐츠를 인덱싱한다.
- [`@backstage-community/plugin-search-backend-module-announcements`](https://github.com/backstage/community-plugins/tree/main/workspaces/announcements/plugins/search-backend-module-announcements): [Announcements 플러그인](https://github.com/backstage/community-plugins/tree/main/workspaces/announcements/plugins/announcements)의 콘텐츠를 인덱싱한다.
- [`@backstage-community/plugin-search-backend-module-azure-devops`](https://github.com/backstage/community-plugins/tree/main/workspaces/azure-devops/plugins/search-backend-module-azure-devops): Azure DevOps의 위키 문서를 인덱싱한다.
- [`@backstage-community/plugin-search-backend-module-confluence-collator`](https://github.com/backstage/community-plugins/tree/main/workspaces/confluence/plugins/search-backend-module-confluence-collator): Confluence의 콘텐츠를 인덱싱한다.
- [`@backstage-community/plugin-search-backend-module-github-discussions`](https://github.com/backstage/community-plugins/tree/main/workspaces/github/plugins/search-backend-module-github-discussions): GitHub Discussions의 콘텐츠를 인덱싱한다.
- [`@backstage-community/plugin-search-backend-module-report-portal`](https://github.com/backstage/community-plugins/tree/main/workspaces/report-portal/plugins/search-backend-module-report-portal): ReportPortal의 콘텐츠를 인덱싱한다.

## 사용자 정의 콜레이터

콜레이터를 직접 만드는 방법은 [사용자 정의 콜레이터 작성하기](./custom-collators.md) 가이드를 참고한다.
