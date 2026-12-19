---
title: GitLab 디스커버리
description: GitLab 리포지터리에서 카탈로그 엔티티를 자동으로 찾기
sidebar:
  label: 디스커버리
---

GitLab 통합에는 GitLab에서 카탈로그 엔티티를 찾는 전용 엔티티 프로바이더가 있다. 이 엔티티 프로바이더는 GitLab 인스턴스를 크롤링해 설정한 경로와 일치하는 엔티티를 등록한다. 정적 로케이션이나 카탈로그에 직접 항목을 추가하는 방법의 대안으로 쓸 수 있다.

[GitLab 웹훅](https://docs.gitlab.com/ee/user/project/integrations/webhooks.html#configure-a-webhook-in-gitlab)을 기반으로 GitLab 데이터를 수집하도록 이 프로바이더를 설정할 수도 있다. 현재 받을 수 있는 이벤트는 다음과 같다.

- [`push`](https://docs.gitlab.com/ee/user/project/integrations/webhook_events.html#push-events).

## 설치

이 프로바이더는 기본 프로바이더가 아니므로 먼저 GitLab 카탈로그 플러그인을 설치해야 한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-gitlab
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
backend.add(import('@backstage/plugin-catalog-backend-module-gitlab'));
```

## 이벤트 지원

GitLab 카탈로그 모듈은 이벤트 지원이 켜진 채로 제공된다. 모듈이 관련 토픽(`gitlab.push`)을 구독하며, 이 이벤트가 `EventsService`로 발행되기를 기대한다.

### 사전 요구 사항

내장 이벤트 지원을 쓰려면 두 가지가 필요하다.

1. GitLab에서 그룹 수준 또는 프로젝트 수준 웹훅 만들기
2. 다음 모듈 설치와 설정: `@backstage/plugin-events-backend-module-gitlab`

#### GitLab에서 웹훅 설정하기

그룹 수준 웹훅이나 프로젝트 수준 웹훅 중 하나를 설정할 수 있다. [설정 방법](https://docs.gitlab.com/user/project/integrations/webhooks/)은 공식 문서를 참고한다.

웹훅은 `push` 이벤트에 반응하도록 설정해야 한다.

GitLab에서 웹훅을 만들 때 "URL"은 다음과 같은 형태이다: `https://<your-instance-name>/api/events/http/gitlab`.

<a id="install-and-configure-gitlab-events-module"></a>

#### GitLab 이벤트 모듈 설치와 설정

내장 이벤트 지원을 쓰려면 `@backstage/plugin-events-backend-module-gitlab`을 설치하고 설정해야 한다. 이 모듈은 일반 토픽 `gitlab`으로 받은 이벤트를 이벤트 유형에 따라 더 구체적인 토픽(예: `gitlab.push`)으로 전달한다. 내장 이벤트 지원이 기대하는 것은 이렇게 구체화된 이벤트이다.

1. GitLab 이벤트 패키지를 추가한다.

   ```bash title="from your Backstage root directory"
   yarn --cwd packages/backend add @backstage/plugin-events-backend-module-gitlab
   ```

2. GitLab 이벤트 모듈을 Backstage 백엔드에 추가한다.

   ```ts title="in packages/backend/src/index.ts"
   backend.add(import('@backstage/plugin-events-backend'));
   /* highlight-add-start */
   backend.add(import('@backstage/plugin-events-backend-module-gitlab'));
   /* highlight-add-end */
   ```

3. GitLab 이벤트 모듈을 설정한다.

   ```yaml title="app-config.yaml"
   events:
     modules:
       gitlab:
         webhookSecret: ${GITLAB_WEBHOOK_SECRET}
   ```

마지막 단계는 기술적으로 선택 사항이지만, 받은 이벤트가 외부 악의적 주체가 아니라 GitLab에서 온 것임을 확인하기 위해 포함하는 것이 좋다.

이 예시의 `${GITLAB_WEBHOOK_SECRET}` 값은 GitLab에서 웹훅을 만들 때 쓴 값과 같아야 한다.

<a id="events-setup-using-http-endpoint"></a>

### HTTP 엔드포인트로 이벤트 설정하기

이벤트에 HTTP 엔드포인트를 쓰는 것은 Events 백엔드의 내장 기능이므로 `app-config.yaml`에 설정을 조금 추가하기만 하면 된다. 다음과 같다.

```yaml title="app-config.yaml"
events:
  http:
    topics:
      - gitlab
```

이렇게 하면 다음과 같은 엔드포인트가 노출된다: <http://localhost/api/events/http/gitlab>

<a id="events-setup-using-aws-sqs-module"></a>

### AWS SQS 모듈로 이벤트 설정하기

HTTP 엔드포인트 대신 AWS SQS 모듈을 쓸 수도 있다. 방법은 다음과 같다.

1. AWS SQS 이벤트 패키지를 추가한다.

   ```bash title="from your Backstage root directory"
   yarn --cwd packages/backend add @backstage/plugins-events-backend-module-aws-sqs
   ```

2. AWS SQS 이벤트 모듈을 Backstage 백엔드에 추가한다.

   ```ts title="in packages/backend/src/index.ts"
   backend.add(import('@backstage/plugin-events-backend'));
   backend.add(import('@backstage/plugin-events-backend-module-gitlab'));
   /* highlight-add-start */
   backend.add(import('@backstage/plugins-events-backend-module-aws-sqs'));
   /* highlight-add-end */
   ```

3. AWS SQS 이벤트 모듈을 설정한다.

   ```yaml title="app-config.yaml"
   events:
     modules:
       awsSqs:
         awsSqsConsumingEventPublisher:
           topics:
             gitlab:
               queue:
                 url: 'https://sqs.us-east-2.amazonaws.com/123456789012/MyQueue'
                 region: us-east-2
   ```

설정 옵션의 자세한 내용은 [AWS SQS 모듈 `README`](https://github.com/backstage/backstage/blob/master/plugins/events-backend-module-aws-sqs/README.md#configuration)에 있다. 위 예시에는 필수 옵션만 들어 있다.

<a id="events-setup-using-google-pubsub-module"></a>

### Google Pub/Sub 모듈로 이벤트 설정하기

HTTP 엔드포인트 대신 Google Pub/Sub 모듈을 쓸 수도 있다. 방법은 다음과 같다.

1. Google Pub/Sub 이벤트 패키지를 추가한다.

   ```bash title="from your Backstage root directory"
   yarn --cwd packages/backend add @backstage/plugin-events-backend-module-google-pubsub
   ```

2. Google Pub/Sub 이벤트 모듈을 Backstage 백엔드에 추가한다.

   ```ts title="in packages/backend/src/index.ts"
   backend.add(import('@backstage/plugin-events-backend'));
   backend.add(import('@backstage/plugin-events-backend-module-gitlab'));
   /* highlight-add-start */
   backend.add(import('@backstage/plugin-events-backend-module-google-pubsub'));
   /* highlight-add-end */
   ```

3. Google Pub/Sub 이벤트 모듈을 설정한다.

   ```yaml title="app-config.yaml"
   events:
     modules:
       googlePubSub:
         googlePubSubConsumingEventPublisher:
           subscriptions:
             # 구독의 고유 키. 로깅과 메트릭에 쓰인다
             mySubscription:
               # 구독의 정규화된 전체 이름
               subscriptionName: 'projects/my-google-project/subscriptions/gitlab-events'
               # 이벤트를 전달할 이벤트 시스템 토픽. 단순한 문자열이어도 된다
               targetTopic: 'gitlab.{{ event.attributes.x-gitlab-event }}'
   ```

설정 옵션의 자세한 내용은 [Google Pub/Sub 모듈 `README`](https://github.com/backstage/backstage/blob/master/plugins/events-backend-module-google-pubsub/README.md#configuration)에 있다. 위 예시에는 필수 옵션만 들어 있다.

<a id="events-setup-using-kafka-module"></a>

### Kafka 모듈로 이벤트 설정하기

HTTP 엔드포인트 대신 Kafka 모듈을 쓸 수도 있다. 방법은 다음과 같다.

1. Kafka 이벤트 패키지를 추가한다.

   ```bash title="from your Backstage root directory"
   yarn --cwd packages/backend add @backstage/plugin-events-backend-module-kafka
   ```

2. Kafka 이벤트 모듈을 Backstage 백엔드에 추가한다.

   ```ts title="in packages/backend/src/index.ts"
   backend.add(import('@backstage/plugin-events-backend'));
   backend.add(import('@backstage/plugin-events-backend-module-gitlab'));
   /* highlight-add-start */
   backend.add(import('@backstage/plugin-events-backend-module-kafka'));
   /* highlight-add-end */
   ```

3. Kafka 이벤트 모듈을 설정한다.

   ```yaml title="app-config.yaml"
   events:
     modules:
       kafka:
         kafkaConsumingEventPublisher:
           # Backstage가 Kafka 클러스터에 연결할 때 자신을 식별하는 클라이언트 ID
           clientId: your-client-id
           # 연결할 Kafka 클러스터의 브로커 목록
           brokers:
             - broker1
             - broker2
           topics:
             # 구독자가 기대하는 실제 토픽 이름으로 바꾼다
             - topic: 'backstage.topic'
               kafka:
                 # 구독할 Kafka 토픽
                 topics:
                   - topic1
                 # 토픽 컨슈머가 쓸 GroupId
                 groupId: your-group-id
   ```

설정 옵션의 자세한 내용은 [Kafka 모듈 `README`](https://github.com/backstage/backstage/blob/master/plugins/events-backend-module-kafka/README.md#configuration)에 있다. 위 예시에는 필수 옵션만 들어 있다.

## 설정

디스커버리 프로바이더를 쓰려면 `token`이 있는 GitLab 통합을 [설정](locations.md)해야 한다. 그런 다음 카탈로그 설정에 그룹별 프로바이더 설정을 추가한다.

:::note

`schedule`은 아래 예시처럼 설정에 반드시 지정해야 한다.

:::

```yaml title="app-config.yaml"
catalog:
  providers:
    gitlab:
      yourProviderId:
        host: gitlab-host # 통합에 설정한 호스트 중 하나를 가리킨다
        branch: main # 선택. 특정 브랜치에서 찾을 때 쓴다
        fallbackBranch: master # 선택. GitLab 리포지터리에 기본 브랜치가 설정되지 않았을 때 쓸 대체 브랜치. `branch`가 정의되지 않았을 때만 쓴다. 기본값은 `master`
        skipForkedRepos: false # 선택. 포크한 프로젝트면 리포지터리를 건너뛴다
        skipReposMarkedForDeletion: false # 선택. 삭제 예정으로 표시된 프로젝트를 건너뛴다. 기본값은 `false`
        includeArchivedRepos: false # 선택. 보관된 프로젝트도 리포지터리에 넣는다
        group: example-group # 선택(useSearch가 true면 필수). 리포지터리를 찾을 그룹과 (필요하면) 하위 그룹. 없으면 인스턴스 전체를 훑는다
        groupPattern: # 선택. 정규식 목록으로 그룹을 거른다. 기본값은 필터 없음.
          - '^somegroup$'
          - 'anothergroup'
        entityFilename: catalog-info.yaml # 선택. 리포지터리 루트 기준 파일 이름이나 경로. 예: `.backstage/catalog-info.yaml`. 기본값은 `catalog-info.yaml`
        useSearch: false # 선택. 파일을 찾을 때 GitLab 그룹 검색 API를 쓸지 여부. GitLab 'Premium'이나 'Ultimate' 라이선스가 필요하다. 기본값은 `false`
        projectPattern: '[\s\S]*' # 선택. 찾은 프로젝트를 주어진 패턴으로 거른다. 기본값 `[\s\S]*`는 아무것도 거르지 않는다는 뜻이다
        excludeRepos: [] # 선택. 찾기에서 뺄 프로젝트 경로 목록. 예: group/subgroup/repo. 슬래시로 시작하거나 끝나면 안 된다.
        schedule: # SchedulerServiceTaskScheduleDefinition과 같은 옵션. 레거시 백엔드 시스템에서는 선택
          # cron, ISO 기간, 코드에서 쓰는 "사람이 읽는 기간"을 지원한다
          frequency: { minutes: 30 }
          # ISO 기간, 코드에서 쓰는 "사람이 읽는 기간"을 지원한다
          timeout: { minutes: 3 }
```

`skipReposMarkedForDeletion`을 `true`로 설정하면 `marked_for_deletion_on` 값이 비어 있지 않은 프로젝트를 디스커버리에서 제외한다. 이 필드는 GitLab Premium 또는 Ultimate에서만 쓸 수 있으므로 GitLab Free에서는 이 옵션이 아무 효과도 없다. 기본값은 `false`이다.

이 옵션을 켜면 `simple=true` API 최적화가 꺼진다. 축약된 프로젝트 응답에 `marked_for_deletion_on`이 들어 있지 않기 때문이다.

## 대체 프로세서

엔티티 프로바이더 `GitlabDiscoveryEntityProvider`의 대안으로 `GitLabDiscoveryProcessor`를 계속 쓸 수 있다.

`gitlab-discovery` 타입에 유의한다. 일반 `url` 프로세서가 아니다.

타깃은 세 부분으로 이루어진다.

- 기본 URL. 이 예시에서는 `https://gitlab.com`
- 그룹 경로. 이 예시에서는 `group/subgroup`. 선택 사항이며, 생략하면 프로세서가 GitLab 인스턴스 전체를 스캔한다.
- 각 리포지터리에서 카탈로그 YAML 파일을 찾을 경로. 리포지터리 루트 디렉터리에 카탈로그 파일을 두었다면 보통 `/blob/main/catalog-info.yaml`, `/blob/master/catalog-info.yaml` 또는 비슷한 형태이다. 리포지터리의 기본 브랜치를 쓰려면 `*` 와일드카드를 쓴다. 예: `/blob/*/catalog-info.yaml`

마지막으로 백엔드의 카탈로그 초기화 코드에 프로세서를 추가해야 한다.

```ts title="packages/backend/src/plugins/catalog.ts"
/* highlight-add-next-line */
import { GitLabDiscoveryProcessor } from '@backstage/plugin-catalog-backend-module-gitlab';

export default async function createPlugin(
  env: PluginEnvironment,
): Promise<Router> {
  const builder = await CatalogBuilder.create(env);
  /* highlight-add-start */
  builder.addProcessor(
    GitLabDiscoveryProcessor.fromConfig(env.config, { logger: env.logger }),
  );
  /* highlight-add-end */

  // ..
}
```

그리고 `app-config.yaml`에 다음을 추가한다.

```yaml
catalog:
  locations:
    - type: gitlab-discovery
      target: https://gitlab.com/group/subgroup/blob/main/catalog-info.yaml
```

프로젝트에 컴포넌트 정의 파일이 없을 때 로케이션 오브젝트를 만들고 싶지 않다면 `skipReposWithoutExactFileMatch` 옵션을 설정한다. 이렇게 하면 404 상태 코드를 받는 GitLab 요청 수를 줄일 수 있다.

프로젝트가 포크일 때 로케이션 오브젝트를 만들고 싶지 않다면 `skipForkedRepos` 옵션을 설정한다.

삭제 예정으로 표시된 프로젝트를 건너뛰려면 `GitLabDiscoveryProcessor.fromConfig`의 옵션에 `skipReposMarkedForDeletion: true`를 전달한다. 디스커버리 프로바이더와 마찬가지로 이 옵션의 기본값은 `false`이며 GitLab Premium 또는 Ultimate가 필요하다.

프로젝트가 보관(archived) 상태일 때도 로케이션 오브젝트를 만들고 싶다면 `includeArchivedRepos` 옵션을 설정한다.
