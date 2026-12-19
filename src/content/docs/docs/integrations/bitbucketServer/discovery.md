---
title: Bitbucket Server 디스커버리
slug: docs/integrations/bitbucketServer/discovery
description: Bitbucket Server 리포지터리에서 카탈로그 엔티티를 자동으로 찾기
sidebar:
  label: 디스커버리
---

Bitbucket Server 통합에는 Bitbucket Server에 있는 카탈로그 파일을 찾는 전용 엔티티 프로바이더가 있다.
이 프로바이더는 Bitbucket Server 계정을 검색해 설정한 경로와 일치하는 카탈로그 파일을
Location 엔티티로 등록하고, 이후 처리 단계를 거쳐 파일에 담긴 카탈로그 엔티티를 모두 추가한다.
정적 로케이션이나 카탈로그에 직접 추가하는 방식의 대안으로 쓸 수 있다.

## 설치

백엔드의 카탈로그 초기화 코드에 엔티티 프로바이더를 추가해야 한다. 이 프로바이더는
기본으로 설치돼 있지 않으므로 백엔드 패키지에
`@backstage/plugin-catalog-backend-module-bitbucket-server` 의존성을 추가해야 한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-bitbucket-server
```

그다음 백엔드에 다음을 추가한다.

```ts title="packages/backend/src/index.ts"
// 외부 이벤트를 HTTP 엔드포인트로 받으려면 추가한다(선택)
// backend.add(import('@backstage/plugin-events-backend'));
// 외부 이벤트를 HTTP 엔드포인트 대신 AWS SQS로 받으려면 추가한다(선택)
// backend.add(import('@backstage/plugin-events-backend-module-aws-sqs'));
backend.add(import('@backstage/plugin-events-backend-module-bitbucket-server'));
backend.add(
  import('@backstage/plugin-catalog-backend-module-bitbucket-server'),
);
```

외부 소스의 이벤트를 어떤 방식으로 받을지 정해야 한다.

- [HTTP 엔드포인트](https://github.com/backstage/backstage/tree/master/plugins/events-backend/README.md)
- [AWS SQS 큐](https://github.com/backstage/backstage/tree/master/plugins/events-backend-module-aws-sqs/README.md)
- [Google Pub/Sub](https://github.com/backstage/backstage/tree/master/plugins/events-backend-module-google-pubsub/README.md)
- [Kafka 토픽](https://github.com/backstage/backstage/tree/master/plugins/events-backend-module-kafka/README.md)

추가 문서:

- <https://github.com/backstage/backstage/tree/master/plugins/events-backend/README.md>
- <https://github.com/backstage/backstage/tree/master/plugins/events-backend-module-aws-sqs/README.md>
- <https://github.com/backstage/backstage/tree/master/plugins/events-backend-module-bitbucket-server/README.md>

## 설정

엔티티 프로바이더를 사용하려면 [Bitbucket Server 통합을 설정](locations.md)해야 한다.

그리고 엔티티 프로바이더 인스턴스를 설정한다.

```yaml title="app-config.yaml"
catalog:
  providers:
    bitbucketServer:
      yourProviderId: # 수집한 데이터셋을 식별한다
        host: 'bitbucket.mycompany.com'
        catalogPath: /catalog-info.yaml # default value
        filters: # optional
          projectKey: '^apis-.*$' # optional; RegExp
          repoSlug: '^service-.*$' # optional; RegExp
          skipArchivedRepos: true # optional; boolean
        validateLocationsExist: false # optional; boolean
        schedule: # SchedulerServiceTaskScheduleDefinition과 같은 옵션
          # cron, ISO duration, 코드에서 쓰는 "human duration" 형식을 지원한다
          frequency: { minutes: 30 }
          # ISO duration, 코드에서 쓰는 "human duration" 형식을 지원한다
          timeout: { minutes: 3 }
```

- **`host`**:
  Bitbucket Server 인스턴스의 호스트. **참고**: 이 호스트는 통합으로도 등록돼 있어야 한다. [로케이션](locations.md)을 참고한다.
- **`catalogPath`** _(선택)_:
  기본값: `/catalog-info.yaml`.
  `catalog-info.yaml` 파일을 찾을 경로.
  `/`로 시작하면 리포지터리 루트 기준 절대 경로다.
- **`filters`** _(선택)_:
  - **`projectKey`** _(선택)_:
    프로젝트 키로 결과를 거르는 정규식.
  - **`repoSlug`** _(선택)_:
    리포지터리 슬러그로 결과를 거르는 정규식.
  - **`skipArchivedRepos`** _(선택)_:
    보관 처리된 리포지터리를 제외하는 불리언 플래그.
- **`validateLocationsExist`** _(선택)_:
  기본값은 `false`.
  로케이션을 내보내기 전에 실제로 존재하는지 검증할지 여부.
  이 옵션을 켜면 소스 리포지터리에 없는 카탈로그 정보 파일의 로케이션을 만들지 않는다.
- **`schedule`**:
  - **`frequency`**:
    태스크를 실행할 주기. 시스템은 호출이 겹치지 않도록 최선을 다한다.
  - **`timeout`**:
    태스크 한 번의 호출에 허용되는 최대 시간.
  - **`initialDelay`** _(선택)_:
    첫 호출이 일어나기 전에 지나야 하는 시간.
  - **`scope`** _(선택)_:
    `'global'` 또는 `'local'`. 동시성 제어의 범위를 정한다.
