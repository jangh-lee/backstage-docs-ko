---
title: GitLab 조직 데이터
description: GitLab의 사용자와 그룹을 Backstage로 가져오기
sidebar:
  label: 조직 데이터
---

Backstage 카탈로그는 GitLab에서 사용자와 그룹 같은 조직 데이터를 직접 수집하도록 설정할 수 있다. 수집하면 조직 구성을 그대로 반영한
[`User`](../../features/software-catalog/descriptor-format.md#kind-user)와
[`Group`](../../features/software-catalog/descriptor-format.md#kind-group)
엔티티 계층이 만들어진다.

## 설치

이 프로바이더는 기본 프로바이더가 아니므로 먼저 GitLab 프로바이더 플러그인을 설치해야 한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-gitlab @backstage/plugin-catalog-backend-module-gitlab-org
```

그런 다음 백엔드 초기화 코드에 다음을 추가한다.

```ts title="packages/backend/src/index.ts"
// 외부 이벤트를 받을 HTTP 엔드포인트가 필요하면 추가한다(선택)
// backend.add(import('@backstage/plugin-events-backend'));
// HTTP 엔드포인트 대신 AWS SQS로 외부 이벤트를 받으려면 추가한다(선택)
// backend.add(import('@backstage/plugin-events-backend-module-aws-sqs'));
// 선택 - gitlab 이벤트 라우터. 참고: https://github.com/backstage/backstage/blob/master/plugins/events-backend-module-gitlab/README.md
// backend.add(eventsModuleGitlabEventRouter);
// 선택 - gitlab 토픽의 토큰 검증기
// backend.add(eventsModuleGitlabWebhook);
backend.add(import('@backstage/plugin-catalog-backend-module-gitlab-org'));
```

## 이벤트 지원

GitLab Org 카탈로그 모듈은 이벤트 지원이 켜진 채로 제공된다. 모듈이 관련 토픽을 구독하며, 이 이벤트가 `EventsService`로 발행되기를 기대한다.

프로바이더는 다음 토픽을 구독한다.

- `gitlab.group_create`
- `gitlab.group_destroy`
- `gitlab.group_rename`
- `gitlab.user_create`
- `gitlab.user_destroy`
- `gitlab.user_add_to_group`
- `gitlab.user_remove_from_group`

### 사전 요구 사항

내장 이벤트 지원을 쓰려면 두 가지가 필요하다.

1. GitLab에서 시스템 훅 만들기
2. 다음 모듈 설치와 설정: `@backstage/plugin-events-backend-module-gitlab`

#### GitLab에서 시스템 훅 설정하기

[시스템 훅 설정](https://docs.gitlab.com/ee/administration/system_hooks.html)은 공식 문서를 참고한다.

웹훅은 `group_create`, `group_destroy`, `group_rename`, `user_create`, `user_destroy`, `user_add_to_group`, `user_remove_from_group` 이벤트에 반응하도록 설정해야 한다.

#### GitLab 이벤트 모듈 설치와 설정

[GitLab 디스커버리 — GitLab 이벤트 모듈 설치와 설정](./discovery.md#install-and-configure-gitlab-events-module)에 설명된 대로 `@backstage/plugin-events-backend-module-gitlab`을 설치하고 설정한다. [gitlab 이벤트 모듈](https://github.com/backstage/backstage/tree/master/plugins/events-backend-module-gitlab/README.md)은 일반 토픽 `gitlab`으로 받은 이벤트를 이벤트 유형에 따라 더 구체적인 토픽(예: `gitlab.user_add_to_group`)으로 전달한다. 내장 조직 이벤트 지원이 기대하는 것은 이렇게 구체화된 이벤트이다.

### Backstage에서 이벤트 받기

아래 옵션 중 하나로 Backstage 인스턴스가 이 이벤트를 받는 방법을 설정한다.

- [HTTP 엔드포인트로 이벤트 설정하기](./discovery.md#events-setup-using-http-endpoint)
- [AWS SQS 모듈로 이벤트 설정하기](./discovery.md#events-setup-using-aws-sqs-module)
- [Google Pub/Sub 모듈로 이벤트 설정하기](./discovery.md#events-setup-using-google-pubsub-module)
- [Kafka 모듈로 이벤트 설정하기](./discovery.md#events-setup-using-kafka-module)

## 설정

엔티티 프로바이더를 쓰려면 [GitLab 통합을 설정](https://backstage.io/docs/integrations/gitlab/locations)해야 한다.

```yaml
integrations:
  gitlab:
    - host: gitlab.com
      token: ${GITLAB_TOKEN}
```

이 설정은 GitLab 인스턴스의 모든 사용자와 그룹을 조회한다. 데이터 양에 따라 상당한 시간과 리소스가 들 수 있다.

사용하는 토큰에는 `read_api` 스코프가 있어야 하며, 가져오는 User와 Group은 토큰을 발급한 계정에서 볼 수 있는 것들이다.

:::note

`schedule`은 아래 예시처럼 설정에 반드시 지정해야 한다.

:::

```yaml
catalog:
  providers:
    gitlab:
      yourProviderId:
        host: gitlab.com
        orgEnabled: true
        group: org/teams # `orgEnabled: true`일 때 gitlab.com에서는 필수, 자체 관리형에서는 선택. 슬래시로 끝나면 안 된다. 이 그룹과 주어진 경로 아래 그룹만 받는다(경로는 잘라 낸다)
        relations: # Optional
          - INHERITED # 선택. 상위 그룹의 구성원도 현재 그룹의 구성원으로 본다.
          - DESCENDANTS # 선택. 하위 그룹의 구성원도 현재 그룹의 구성원으로 본다.
          - SHARED_FROM_GROUPS # 선택. 초대된 그룹의 구성원도 현재 그룹의 구성원으로 본다.
        groupPattern: '[\s\S]*' # 선택. 찾은 그룹을 주어진 패턴으로 거른다. 기본값 `[\s\S]*`는 아무것도 거르지 않는다는 뜻이다
        schedule: # SchedulerServiceTaskScheduleDefinition과 같은 옵션. 레거시 백엔드 시스템에서는 선택.
          # cron, ISO 기간, 코드에서 쓰는 "사람이 읽는 기간"을 지원한다
          frequency: { minutes: 30 }
          # ISO 기간, 코드에서 쓰는 "사람이 읽는 기간"을 지원한다
          timeout: { minutes: 3 }
```

### 그룹

`group` 파라미터를 지정하면 고유한 엔티티 이름을 계산할 때 일치하는 각 그룹에서 해당 경로 접두사를 제거한다. 예를 들어 `group`이 `org/teams`이면 `org/teams/avengers/gotg`의 이름은 `avengers-gotg`가 된다.

gitlab.com에서 `orgEnabled: true`이면 수집 범위를 조직 안의 그룹으로 제한하기 위해 `group` 파라미터가 필수이다. `Group` 엔티티는 설정한 그룹과 그 하위 그룹만 수집하며, 설정한 그룹 경로보다 위에 있는 상위 그룹은 수집하지 않는다. 멤버가 있는 그룹만 수집한다.

### 하위 그룹 멤버십

GitLab 그룹과 하위 그룹은 프로젝트와 사용자를 조직하는 계층 구조를 제공한다. 상위 그룹의 멤버십은 하위 그룹으로 자동으로 확장되므로 모든 수준에서 일관된 권한이 유지된다. 한 그룹을 다른 그룹에 추가하는 초대된 그룹으로도 멤버십을 관리할 수 있다. GitLab과 통합하는 Backstage 사용자는 이 [상속 모델](https://docs.gitlab.co.jp/ee/user/group/subgroups/#subgroup-membership)과 초대된 그룹의 개념을 이해해야 그룹 엔티티와 사용자 엔티티를 정확히 매핑하고 관리할 수 있다.

`GitLabOrgDiscoveryEntityProvider`는 GitLab의 멤버십 동작을 다음과 같이 반영한다.

- 기본적으로 GitLab 그룹의 모든 직접 멤버는 Backstage의 해당 그룹에서도 멤버이다.
- 하위 그룹의 멤버를 상위 그룹의 멤버로 포함하려면 `relations` 배열에 `DESCENDANTS` 옵션을 설정한다.
- 상위 그룹의 멤버를 하위 그룹의 멤버로 포함하려면 `relations` 배열에 `INHERITED` 옵션을 설정한다. 이렇게 하면 직접 멤버가 없는 하위 그룹도 그룹 수집 과정에서 건너뛰지 않고 Backstage에 그룹 엔티티로 추가된다.
- 초대된 그룹의 멤버를 초대한 그룹의 멤버로 포함하려면 `relations` 배열에 `SHARED_FROM_GROUPS` 옵션을 설정한다.

이전의 `allowInherited`는 이후 버전에서 사용 중단(deprecated)될 예정이다. 대신 `relations` 배열에 `INHERITED` 옵션을 쓴다.

```yaml
catalog:
  providers:
    gitlab:
      development:
        relations:
          - INHERITED
          - DESCENDANTS
          - SHARED_FROM_GROUPS
```

자세한 내용은 [GitLab Group Member Relation](https://docs.gitlab.com/ee/api/graphql/reference/#groupmemberrelation) 문서를 참고한다.

### 사용자

셀프 호스팅에서는 기본적으로 인스턴스 전체의 모든 `User` 엔티티를 수집한다.

gitlab.com에서는 설정한 그룹 경로의 최상위 그룹에 [직접 또는 상속 멤버십](https://docs.gitlab.com/ee/user/project/members/index.html#membership-types)이 있는 사용자의 `User` 엔티티를 수집한다.

SaaS와 셀프 호스팅 두 경우 모두 설정 키 `restrictUsersToGroup: true`를 지정하면 수집하는 사용자를 `app-config.yaml`에 정의한 그룹에 직접 할당된 사용자로 제한할 수 있다. 사용자 수가 많아 기본으로 모두 가져오고 싶지 않을 때 특히 유용하다.

SaaS에서는 유료 시트가 없는 사용자도 수집 대상에 포함하도록 선택할 수 있다. GitLab 무료 버전을 쓰거나 GitLab Ultimate에서 게스트 사용자를 쓸 때 유용하다. 다만 일부 기술 계정이 사용자 목록에 함께 들어올 수 있다. 프로젝트·그룹 액세스 토큰은 걸러지지만 서비스 계정은 남는다. [과금 대상 사용자 자세히 알아보기](https://docs.gitlab.com/ee/subscriptions/self_managed/index.html#billable-users).

```yaml
catalog:
  providers:
    gitlab:
      yourProviderId:
        host: gitlab.com ## Could also be self hosted.
        orgEnabled: true
        group: org/teams # `orgEnabled: true`일 때 gitlab.com에서는 필수, 자체 관리형에서는 선택. 슬래시로 끝나면 안 된다. 이 그룹과 주어진 경로 아래 그룹만 받는다(경로는 잘라 낸다)
        restrictUsersToGroup: true # 선택: Backstage는 org/teams에 직접 배정된 사용자만 수집한다.
        includeUsersWithoutSeat: false # 선택: true면 유료 시트가 없는 사용자도 넣는다. SaaS에만 해당
```

### 프로바이더에서 `User`와 `Group` 엔티티 수집 제한하기

`orgEnabled: true`를 쓸 때 다음 `rules` 설정으로 프로바이더가 수집하는 엔티티 유형을 `User`와 `Group` 엔티티로만 제한할 수 있다(선택).

```yaml
catalog:
  providers:
    gitlab:
      yourOrgDataProviderId:
        host: gitlab.com
        orgEnabled: true
        group: org/teams
        rules:
          - allow: [Group, User]
```

### 사용자 정의 트랜스포머

GitLab API 응답을 Backstage 엔티티로 매핑하는 변환 로직을 직접 넣을 수 있다. 사용자 요청과 그룹 요청에 적용해 이 엔티티를 추가로 처리하거나 수정할 수 있다.

이렇게 하려면 `GitlabOrgDiscoveryEntityProvider`에 함수를 전달한다. `UserTransformer`, `GroupEntitiesTransformer`, `GroupNameTransformer` 중 하나 또는 모두 전달할 수 있다. 이 함수는 API가 반환한 항목(사용자 또는 그룹)마다 호출된다.

아래 예시는 groupNameTransformer 옵션으로 Backstage Group 엔티티의 metadata.name 속성을 바꾼다. GitLab에서 오는 일반적인 `group.full_path` 데이터 대신 `group.id`를 쓴다.

```ts
import { loggerToWinstonLogger } from '@backstage/backend-common';
import {
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { catalogProcessingExtensionPoint } from '@backstage/plugin-catalog-node';
import { eventsServiceRef } from '@backstage/plugin-events-node';
import {
  GitlabOrgDiscoveryEntityProvider,
  /* highlight-add-next-line */
  GroupNameTransformerOptions,
} from '@backstage/plugin-catalog-backend-module-gitlab';

/* highlight-add-start */
function customGroupNameTransformer(
  options: GroupNameTransformerOptions,
): string {
  return `${options.group.id}`;
}
/* highlight-add-end */

/**
 * GitlabDiscoveryEntityProvider를 카탈로그 처리 익스텐션 포인트에 등록한다.
 *
 * @alpha
 */
export const catalogModuleGitlabOrgDiscoveryEntityProvider =
  createBackendModule({
    pluginId: 'catalog',
    moduleId: 'gitlabOrgDiscoveryEntityProvider',
    register(env) {
      env.registerInit({
        deps: {
          config: coreServices.rootConfig,
          catalog: catalogProcessingExtensionPoint,
          logger: coreServices.logger,
          scheduler: coreServices.scheduler,
          events: eventsServiceRef,
        },
        async init({ config, catalog, logger, scheduler, events }) {
          const gitlabOrgDiscoveryEntityProvider =
            GitlabOrgDiscoveryEntityProvider.fromConfig(config, {
              /* highlight-add-next-line */
              groupNameTransformer: customGroupNameTransformer,
              logger: loggerToWinstonLogger(logger),
              events,
              scheduler,
            });
          catalog.addEntityProvider(gitlabOrgDiscoveryEntityProvider);
        },
      });
    },
  });
```

## 문제 해결

**참고**: 수집 대상 그룹 중에 빈 그룹(프로젝트가 없는 그룹)이 있고, 토큰을 발급한 사용자가 [그룹 공유](https://docs.gitlab.com/ee/user/group/manage.html#share-a-group-with-another-group)로 상위 수준 그룹과 공유되어 있는데 카탈로그에서 기대한 수의 `Group` 엔티티가 보이지 않는다면 이 [GitLab 이슈](https://gitlab.com/gitlab-org/gitlab/-/issues/267996)에 해당할 수 있다.
