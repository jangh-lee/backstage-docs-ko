---
title: Bitbucket Cloud 디스커버리
slug: docs/integrations/bitbucketCloud/discovery
description: Bitbucket Cloud 리포지터리에서 카탈로그 엔티티를 자동으로 찾기
sidebar:
  label: 디스커버리
---

Bitbucket Cloud 통합에는 [Bitbucket Cloud](https://bitbucket.org)에 있는 카탈로그 파일을 찾는 전용 엔티티 프로바이더가 있다.
이 프로바이더는 Bitbucket Cloud 계정을 검색해 설정한 경로와 일치하는 카탈로그 파일을
Location 엔티티로 등록하고, 이후 처리 단계를 거쳐 파일에 담긴 카탈로그 엔티티를 모두 추가한다.
정적 로케이션이나 카탈로그에 직접 추가하는 방식의 대안으로 쓸 수 있다.

## 이벤트 기반 디스커버리

이벤트 기반 업데이트에서 지원하는 이벤트는 다음과 같다.

- [`repo:push`](https://support.atlassian.com/bitbucket-cloud/docs/event-payloads/#Push)
  `bitbucket.repo:push`로 수신
- [`repo:updated`](https://support.atlassian.com/bitbucket-cloud/docs/event-payloads/#Updated)
  `bitbucket.repo:updated`로 수신
  - 리포지터리 슬러그/이름이 바뀌어 URL이 새로 생기면 변경이 트리거된다.

이벤트를 받으려면 Bitbucket Cloud에서 웹훅 구독을 추가해야 한다.
받으려는 트리거(이벤트 유형)를 활성화한다.
엔티티 프로바이더는 위의 이벤트 유형("Repository Push" 및/또는 "Repository Updated")만 지원하며,
그 밖의 이벤트 유형은 무시한다(예: 다른 유스케이스나 통합에서 쓰는 이벤트).

이벤트 기반 디스커버리를 설정하는 방법은 아래 설치 안내를 참고한다.

## 설치

백엔드의 카탈로그 초기화 코드에 엔티티 프로바이더를 추가해야 한다. 이 프로바이더는
기본으로 설치돼 있지 않으므로 백엔드 패키지에
`@backstage/plugin-catalog-backend-module-bitbucket-cloud` 의존성을 추가해야 한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-bitbucket-cloud
```

그다음 백엔드에 다음을 추가한다.

```ts title="packages/backend/src/index.ts"
// 외부 이벤트를 HTTP 엔드포인트로 받으려면 추가한다(선택)
// backend.add(import('@backstage/plugin-events-backend'));
// 외부 이벤트를 HTTP 엔드포인트 대신 AWS SQS로 받으려면 추가한다(선택)
// backend.add(import('@backstage/plugin-events-backend-module-aws-sqs'));
backend.add(import('@backstage/plugin-events-backend-module-bitbucket-cloud'));
backend.add(import('@backstage/plugin-catalog-backend-module-bitbucket-cloud'));
```

외부 소스의 이벤트를 어떤 방식으로 받을지 정해야 한다.

- [HTTP 엔드포인트](https://github.com/backstage/backstage/tree/master/plugins/events-backend/README.md)
- [AWS SQS 큐](https://github.com/backstage/backstage/tree/master/plugins/events-backend-module-aws-sqs/README.md)
- [Google Pub/Sub](https://github.com/backstage/backstage/tree/master/plugins/events-backend-module-google-pubsub/README.md)
- [Kafka 토픽](https://github.com/backstage/backstage/tree/master/plugins/events-backend-module-kafka/README.md)

추가 문서:

- <https://github.com/backstage/backstage/tree/master/plugins/events-backend/README.md>
- <https://github.com/backstage/backstage/tree/master/plugins/events-backend-module-aws-sqs/README.md>
- <https://github.com/backstage/backstage/tree/master/plugins/events-backend-module-bitbucket-cloud/README.md>

## 설정

엔티티 프로바이더를 사용하려면 [Bitbucket Cloud 통합을 설정](locations.md)해야 한다.

통합 자격 증명으로 호출할 수 있으면 엔티티 프로바이더는 Bitbucket Cloud의
[워크스페이스 코드 검색 API](https://developer.atlassian.com/cloud/bitbucket/rest/api-group-workspaces/#api-workspaces-workspace-codesearch-post)를
사용한다. 이 API에는 사용자를 식별하는 자격 증명이 필요하다. 예를 들어 `username`(Atlassian
계정 이메일)과 `read:repository:bitbucket`, `read:workspace:bitbucket` 스코프를 가진
API `token`이다. 검색 한 번으로 워크스페이스 전체를 처리하므로 규모가 큰
워크스페이스에서는 API 토큰이 더 빠르다.

사용자를 식별하지 못하는 자격 증명에는 Bitbucket Cloud가 `403`으로 응답한다.
OAuth 컨슈머(`clientId`와 `clientSecret`), 앱 비밀번호, API 키가 여기에 해당한다.
`read:workspace:bitbucket` 스코프가 없는 API 토큰도 `403`으로 응답한다.
이 스코프를 추가하면 워크스페이스 코드 검색이 다시 동작한다.
워크스페이스에서 코드 검색이 활성화되지 않았으면 `404`로 응답한다. 이 경우 디스커버리는
조건에 맞는 리포지터리를 나열하고, 통합의 다른 기능과 같은 자격 증명을 받는
소스 API로 카탈로그 경로를 확인한다.
`/catalog-info.yaml` 같은 절대 카탈로그 경로는 리포지터리당 요청 한 번이다. 와일드카드 경로는
`*`나 `?`가 없는 가장 긴 디렉터리 접두사부터 탐색한다. 예를 들어
`/services/*/catalog-info.yaml`은 `services`를 나열하고 관련 없는 디렉터리는
건너뛴다. 상대 경로와 `/catalog-*.yaml`처럼 첫 세그먼트에 와일드카드가 있는 절대 경로는
여전히 리포지터리 루트부터 탐색한다. 규모가 큰 워크스페이스에서 소스 API 대체 모드로 동작할 때
상대 경로나 와일드카드가 있는 `catalogPath` 값은 비용이 크다. 리포지터리마다
따로 탐색하므로 리포지터리가 수천 개면 디스커버리가 느려지거나
`429` 응답을 받을 수 있다. 워크스페이스가 크면 절대 카탈로그 경로나
`read:workspace:bitbucket`을 포함한 API 토큰을 권장한다. 접두사가
없거나 그 위치에 파일이 있으면 로케이션이 추가되지 않는다.

그리고 엔티티 프로바이더 인스턴스를 설정한다.

```yaml title="app-config.yaml"
catalog:
  providers:
    bitbucketCloud:
      yourProviderId: # 수집한 데이터셋을 식별한다
        catalogPath: /catalog-info.yaml # default value
        filters: # optional
          projectKey: '^apis-.*$' # optional; RegExp
          repoSlug: '^service-.*$' # optional; RegExp
        schedule: # SchedulerServiceTaskScheduleDefinition과 같은 옵션
          # cron, ISO duration, 코드에서 쓰는 "human duration" 형식을 지원한다
          frequency: { minutes: 30 }
          # ISO duration, 코드에서 쓰는 "human duration" 형식을 지원한다
          timeout: { minutes: 3 }
        workspace: workspace-name
```

:::note

프로바이더 ID 단계를 생략할 수는 있지만 권장하지 않는다.

> 생략하면 `default`가 프로바이더 ID로 쓰인다.

:::

- **`catalogPath`** _(선택)_:
  기본값: `/catalog-info.yaml`.
  `catalog-info.yaml` 파일을 찾을 경로.
  `/`로 시작하면 리포지터리 루트 기준 절대 경로다.
  그렇지 않으면 리포지터리 루트와 모든 폴더에 있는 파일과 일치한다.
  경로에서 `*`는 `/`를 포함한 모든 문자와, `?`는 문자 하나와 일치한다.
- **`filters`** _(선택)_:
  - **`projectKey`** _(선택)_:
    프로젝트 키로 결과를 거르는 정규식.
  - **`repoSlug`** _(선택)_:
    리포지터리 슬러그로 결과를 거르는 정규식.
- **`schedule`**:
  - **`frequency`**:
    태스크를 실행할 주기. 시스템은 호출이 겹치지 않도록 최선을 다한다.
  - **`timeout`**:
    태스크 한 번의 호출에 허용되는 최대 시간.
  - **`initialDelay`** _(선택)_:
    첫 호출이 일어나기 전에 지나야 하는 시간.
  - **`scope`** _(선택)_:
    `'global'` 또는 `'local'`. 동시성 제어의 범위를 정한다.
- **`workspace`**:
  조직 계정/워크스페이스 이름.
  워크스페이스를 여러 개 추가하려면 워크스페이스마다 프로바이더 설정을 하나씩 추가해야 한다.
