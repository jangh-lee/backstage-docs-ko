---
title: GitHub 디스커버리
description: GitHub 조직이나 앱의 리포지터리에서 카탈로그 엔티티를 자동으로 찾기
sidebar:
  label: 디스커버리
---

## GitHub 프로바이더

GitHub 통합에는 GitHub 조직이나 앱 안의 카탈로그 엔티티를 찾는 디스커버리 프로바이더가 있다.
이 프로바이더는 GitHub 조직이나 앱을 크롤링해 설정한 경로와 일치하는 엔티티를 등록한다.
정적 로케이션이나 카탈로그에 직접 추가하는 방식의 대안으로 쓸 수 있다.
카탈로그에 엔티티를 수집하는 데 권장하는 방법이다.

## 설치

GitHub 엔티티 프로바이더는 기본으로 설치돼 있지 않으므로 백엔드에 추가해야 한다.
백엔드 패키지에 `@backstage/plugin-catalog-backend-module-github` 의존성을 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-github
```

그다음 백엔드에 다음 줄을 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend-module-github'));
```

## 이벤트 지원

GitHub용 카탈로그 모듈은 이벤트 지원이 켜진 상태로 제공된다. 이 모듈은 관련 토픽(`github.push`, `github.repository`)을 구독하며, 이 이벤트가 `EventsService`를 통해 발행되기를 기대한다.

### 사전 요구 사항

내장 이벤트 지원을 쓰려면 두 가지가 필요하다.

1. GitHub에서 웹훅 만들기
2. `@backstage/plugin-events-backend-module-github` 설치 및 설정

#### GitHub에서 웹훅 설정하기

공식 문서에서 [웹훅 설정](https://docs.github.com/en/developers/webhooks-and-events/webhooks/creating-webhooks)과 [요청 보호](https://docs.github.com/en/developers/webhooks-and-events/webhooks/securing-your-webhooks) 방법을 확인할 수 있다.

웹훅은 `push`와 `repository` 이벤트에 반응하도록 설정해야 한다.

:::note

`repository.transferred` 이벤트를 받으려면 새 소유자 계정에 GitHub App이 설치돼 있어야 하고, 앱이 `repository` 이벤트를 구독해야 한다. 이 이벤트는 소유권이 이전된 계정에만 전송된다.

:::

GitHub에서 웹훅을 만들 때 "Payload URL"은 `https://<your-instance-name>/api/events/http/github` 같은 형태이고, "Content Type"은 `application/json`이어야 한다.

새 웹훅을 저장하면 GitHub Webhooks UI가 연결 여부를 확인하는 시험 이벤트를 보낸다. 시험 이벤트가 실패하면 다시 보낼 수 있다. 나중에 문제를 해결해야 할 때는 Recent Deliveries 탭에서 이벤트가 발생하고 있는지 확인할 수 있다.

#### GitHub 이벤트 모듈 설치 및 설정하기

내장 이벤트 지원을 쓰려면 `@backstage/plugin-events-backend-module-github`를 설치하고 설정해야 한다. 이 모듈은 일반 토픽 `github`로 받은 이벤트를 이벤트 유형에 따라 더 구체적인 토픽(예: `github.push`)으로 라우팅한다. 내장 이벤트 지원이 기대하는 것은 이렇게 구체화된 이벤트다.

먼저 패키지를 추가한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-events-backend-module-github
```

그다음 백엔드에 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-events-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-events-backend-module-github'));
/* highlight-add-end */
```

마지막으로 설정한다.

```yaml title="app-config.yaml
events:
  modules:
    github:
      webhookSecret: ${GITHUB_WEBHOOK_SECRET}
```

이 마지막 단계는 기술적으로는 선택이지만, 받는 이벤트가 악의적인 외부 주체가 아니라 GitHub에서 온 것임을 확인하려면 넣는 것이 좋다.

이 예시의 `${GITHUB_WEBHOOK_SECRET}` 값은 GitHub에서 웹훅을 만들 때 쓴 값과 같아야 한다.

### HTTP 엔드포인트로 이벤트 설정하기

이벤트에 HTTP 엔드포인트를 쓰는 것은 Events 백엔드의 내장 기능이므로 `app-config.yaml`에 설정을 조금 추가하기만 하면 된다. 다음과 같다.

```yaml title="app-config.yaml
events:
  http:
    topics:
      - github
```

그러면 다음과 같은 엔드포인트가 노출된다. <http://localhost/api/events/http/github>

### AWS SQS 모듈로 이벤트 설정하기

HTTP 엔드포인트 대신 AWS SQS 모듈을 쓸 수 있다. 방법은 다음과 같다.

먼저 패키지를 추가한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugins-events-backend-module-aws-sqs
```

그다음 백엔드에 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-events-backend'));
backend.add(import('@backstage/plugin-events-backend-module-github'));
/* highlight-add-start */
backend.add(import('@backstage/plugins-events-backend-module-aws-sqs'));
/* highlight-add-end */
```

마지막으로 설정한다.

```yaml title="app-config.yaml
events:
  modules:
    awsSqs:
      awsSqsConsumingEventPublisher:
        topics:
          github:
            queue:
              url: 'https://sqs.us-east-2.amazonaws.com/123456789012/MyQueue'
              region: us-east-2
```

설정 옵션은 [AWS SQS 모듈 `README`](https://github.com/backstage/backstage/blob/master/plugins/events-backend-module-aws-sqs/README.md#configuration)에 더 자세히 나와 있다. 위 예시에는 필수 옵션만 들어 있다.

### Google Pub/Sub 모듈로 이벤트 설정하기

HTTP 엔드포인트 대신 Google Pub/Sub 모듈을 쓸 수 있다. 방법은 다음과 같다.

먼저 패키지를 추가한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-events-backend-module-google-pubsub
```

그다음 백엔드에 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-events-backend'));
backend.add(import('@backstage/plugin-events-backend-module-github'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-events-backend-module-google-pubsub'));
/* highlight-add-end */
```

마지막으로 설정한다.

```yaml title="app-config.yaml
events:
  modules:
    googlePubSub:
      googlePubSubConsumingEventPublisher:
        subscriptions:
          # 로깅과 메트릭에 쓰이는 구독의 고유 키
          mySubscription:
            # 구독의 정규화된 전체 이름
            subscriptionName: 'projects/my-google-project/subscriptions/github-enterprise-events'
            # 전달할 이벤트 시스템 토픽. 단순 문자열이어도 된다
            targetTopic: 'github.{{ event.attributes.x-github-event }}'
```

설정 옵션은 [Google Pub/Sub 모듈 `README`](https://github.com/backstage/backstage/blob/master/plugins/events-backend-module-google-pubsub/README.md#configuration)에 더 자세히 나와 있다. 위 예시에는 필수 옵션만 들어 있다.

### Kafka 모듈로 이벤트 설정하기

HTTP 엔드포인트 대신 Kafka 모듈을 쓸 수 있다. 방법은 다음과 같다.

먼저 패키지를 추가한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-events-backend-module-kafka
```

그다음 백엔드에 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-events-backend'));
backend.add(import('@backstage/plugin-events-backend-module-github'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-events-backend-module-kafka'));
/* highlight-add-end */
```

마지막으로 설정한다.

```yaml title="app-config.yaml
events:
  modules:
    kafka:
      kafkaConsumingEventPublisher:
        # Backstage가 Kafka 클러스터에 연결할 때 자신을 식별하는 클라이언트 ID.
        clientId: your-client-id
        # 연결할 Kafka 클러스터의 브로커 목록.
        brokers:
          - broker1
          - broker2
        topics:
          # 구독자가 기대하는 실제 토픽 이름으로 바꾼다
          - topic: 'backstage.topic'
            kafka:
              # 구독할 Kafka 토픽.
              topics:
                - topic1
              # 토픽 컨슈머가 사용할 GroupId.
              groupId: your-group-id
```

설정 옵션은 [Kafka 모듈 `README`](https://github.com/backstage/backstage/blob/master/plugins/events-backend-module-kafka/README.md#configuration)에 더 자세히 나와 있다. 위 예시에는 필수 옵션만 들어 있다.

## 설정

디스커버리 프로바이더를 사용하려면 [개인 액세스 토큰](../../getting-started/config/authentication.md)이나 [GitHub Apps](./github-apps.md)로 GitHub 통합을
[설정](locations.md)해야 한다. 개인 액세스 토큰은 [필요한 스코프](https://backstage.io/docs/integrations/github/locations/#token-scopes)를 확인해야 하며, 컴포넌트를 읽으려면 최소한 `repo` 스코프가 필요하다. GitHub Apps는 대신 [필요한 권한](https://backstage.io/docs/integrations/github/github-apps#app-permissions)을 부여해야 하며, 컴포넌트를 읽으려면 최소한 `Contents: Read-only` 권한이 필요하다.

그다음 카탈로그 프로바이더 설정에 `github` 설정을 추가한다.

```yaml
catalog:
  providers:
    github:
      # 프로바이더 ID는 camelCase 문자열이면 무엇이든 된다
      providerId:
        organization: 'backstage' # string
        catalogPath: '/catalog-info.yaml' # string
        filters:
          branch: 'main' # string
          repository: '.*' # Regex
        schedule: # SchedulerServiceTaskScheduleDefinition과 같은 옵션
          # cron, ISO 기간, 코드에서 쓰는 "사람이 읽는 기간"을 지원한다
          frequency: { minutes: 30 }
          # ISO 기간, 코드에서 쓰는 "사람이 읽는 기간"을 지원한다
          timeout: { minutes: 3 }
      customProviderId:
        organization: 'new-org' # string
        catalogPath: '/custom/path/catalog-info.yaml' # string
        filters: # optional filters
          branch: 'develop' # optional string
          repository: '.*' # optional Regex
        pageSizes:
          repositories: 25
      wildcardProviderId:
        organization: 'new-org' # string
        catalogPath: '/groups/**/*.yaml' # 모든 폴더에서 .yaml로 끝나는 파일을 찾는다
        filters: # optional filters
          branch: 'develop' # optional string
          repository: '.*' # optional Regex
      topicProviderId:
        organization: 'backstage' # string
        catalogPath: '/catalog-info.yaml' # string
        filters:
          branch: 'main' # string
          repository: '.*' # Regex
          topic: 'backstage-exclude' # optional string
      topicFilterProviderId:
        organization: 'backstage' # string
        catalogPath: '/catalog-info.yaml' # string
        filters:
          branch: 'main' # string
          repository: '.*' # Regex
          topic:
            include: ['backstage-include'] # 선택. 문자열 배열
            exclude: ['experiments'] # 선택. 문자열 배열
      validateLocationsExist:
        organization: 'backstage' # string
        catalogPath: '/catalog-info.yaml' # string
        filters:
          branch: 'main' # string
          repository: '.*' # Regex
        validateLocationsExist: true # optional boolean
      visibilityProviderId:
        organization: 'backstage' # string
        catalogPath: '/catalog-info.yaml' # string
        filters:
          visibility:
            - public
            - internal
      enterpriseProviderId:
        host: ghe.example.net
        organization: 'backstage' # string
        catalogPath: '/catalog-info.yaml' # string
```

이 프로바이더는 고유한 프로바이더 ID로 여러 조직과 앱을 지원한다.

:::note

프로바이더 ID 단계를 생략할 수는 있지만 권장하지 않는다.
생략하면 `default`가 프로바이더 ID로 쓰인다.

:::

- **`catalogPath`** _(선택)_:
  기본값: `/catalog-info.yaml`.
  `catalog-info.yaml` 파일을 찾을 경로.
  와일드카드 `*`, `**`나 [`minimatch`](https://github.com/isaacs/minimatch)가 지원하는 글롭 패턴으로 경로나 파일 이름을 검색할 수 있다.
  `validateLocationsExist` 옵션이 `true`이면 와일드카드를 쓸 수 없다.
- **`filters`** _(선택)_:
  - **`branch`** _(선택)_:
    브랜치 이름으로 결과를 거르는 문자열. 브랜치 이름에는 슬래시(`/`)를 쓸 수 없다.
    기본값은 리포지터리의 기본 브랜치다.
  - **`repository`** _(선택)_:
    리포지터리 이름으로 결과를 거르는 정규식.
  - **`topic`** _(선택)_:
    아래 두 필터는 동시에 쓸 수 있지만 제외 필터의 우선순위가 가장 높다.
    위 예시에서 `backstage-include` 토픽이 있는 리포지터리라도
    `experiments` 토픽이 함께 있으면 제외된다.
    - **`include`** _(선택)_:
      연결된 GitHub 토픽으로 결과를 포함시키는 문자열 배열.
      설정하면 포함 필터에 있는 토픽을 하나 이상 가진 리포지터리만 수집한다.
    - **`exclude`** _(선택)_:
      연결된 GitHub 토픽으로 결과를 제외시키는 문자열 배열.
      설정하면 제외 필터에 있는 토픽을 하나 이상 가진 리포지터리를 _제외한_ 모든 리포지터리를 수집한다.
  - **`visibility`** _(선택)_:
    공개 범위로 결과를 거르는 문자열 배열. 사용할 수 있는 값은 `private`, `internal`, `public`이다. 설정하면(비어 있지 않으면) 필터에 있는 공개 범위의 리포지터리만 수집한다.
  - **`allowArchived`** _(선택)_:
    보관 처리된 리포지터리를 포함할지 여부. 기본값은 `false`.
- **`host`** _(선택)_:
  GitHub Enterprise 인스턴스의 호스트 이름. [integrations.github](locations.md)에 정의된 호스트와 일치해야 한다.
- **`organization`** _(필수, `app`을 설정한 경우 제외)_:
  조직 계정/워크스페이스 이름.
  조직을 여러 개 추가하려면 조직마다 프로바이더 설정을 하나씩 추가하거나 대신 `app`을 지정해야 한다.
- **`app`** _(필수, `organization`을 설정한 경우 제외)_:
  GitHub App의 ID.
- **`validateLocationsExist`** _(선택)_:
  로케이션을 내보내기 전에 실제로 존재하는지 검증할지 여부.
  이 옵션을 켜면 소스 리포지터리에 없는 카탈로그 정보 파일의 로케이션을 만들지 않는다.
  기본값은 `false`.
  GitHub API가 리포지터리 오브젝트를 조회하는 기능에 한계가 있어, 이 옵션은
  `catalogPath`의 와일드카드와 함께 쓸 수 없다.
- **`schedule`**:
  - **`frequency`**:
    태스크를 실행할 주기. 시스템은 호출이 겹치지 않도록 최선을 다한다.
  - **`timeout`**:
    태스크 한 번의 호출에 허용되는 최대 시간.
  - **`initialDelay`** _(선택)_:
    첫 호출이 일어나기 전에 지나야 하는 시간.
  - **`scope`** _(선택)_:
    `'global'` 또는 `'local'`. 동시성 제어의 범위를 정한다.
- **`pageSizes`** _(선택)_:
  GitHub GraphQL API 쿼리의 페이지 크기를 설정한다. `RESOURCE_LIMITS_EXCEEDED` 오류를 막는 데 도움이 된다.
  - **`repositories`** _(선택)_:
    페이지당 가져올 리포지터리 수. 기본값은 `25`. API 리소스 한도에 걸리면 이 값을 줄인다.

## GitHub API 속도 제한

GitHub는 API 요청을 시간당 5,000건(Enterprise 계정은 그 이상)으로 [제한](https://docs.github.com/en/rest/overview/resources-in-the-rest-api#rate-limiting)한다. 아래 스니펫은 Backstage 카탈로그 데이터를 35분마다 갱신하며, 이때 찾은 로케이션마다 API 요청이 한 번씩 발생한다.

요청이 너무 잦으면 속도 제한에 걸릴 수 있다. `app-config.yaml`에서 `schedule`을 조정해 카탈로그의 갱신 주기를 바꿀 수 있다.

```yaml
schedule:
  frequency: { minutes: 35 }
  timeout: { minutes: 3 }
```

스케줄링에 관한 자세한 내용은 [SchedulerServiceTaskScheduleDefinition](https://backstage.io/api/stable/interfaces/_backstage_backend-plugin-api.index.SchedulerServiceTaskScheduleDefinition.html) 페이지를 참고한다.

대안으로, 또는 추가로 [github-apps](github-apps.md) 인증을 설정할 수 있다.
GitHub에서 훨씬 높은 속도 제한을 적용받는다.

GitHub 엔티티를 카탈로그에 추가하는 모든 방법에서 마찬가지지만,
자동 디스커버리에서 특히 한도에 걸리기 쉽다.
