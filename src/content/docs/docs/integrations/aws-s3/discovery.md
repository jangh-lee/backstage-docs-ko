---
title: AWS S3 디스커버리
description: AWS S3 버킷에서 카탈로그 엔티티 자동 탐색
sidebar:
  label: 디스커버리
---

AWS S3 통합에는 S3 버킷에 있는 카탈로그 엔티티를 찾아내는 전용 엔티티 프로바이더가 있다.
카탈로그 파일이 여러 개 들어 있는 버킷이 있고 이를 자동으로 찾으려면 이 프로바이더를 쓸 수 있다.
프로바이더는 S3 버킷을 크롤링해 설정한 경로와 일치하는 엔티티를 등록한다.
정적 로케이션이나 카탈로그에 직접 추가하는 방식의 대안으로 쓸 만하다.

엔티티 프로바이더를 사용하려면 `accessKeyId`와 `secretAccessKey`, `roleArn` 중 일부를 쓰거나
이들 없이(예: 프로필 또는 인스턴스 기반 자격 증명) AWS S3 통합을 [설정](locations.md)해야 한다.

프로덕션 배포에서는 보통 인스턴스에 연결된 권한으로 이를 관리한다.

설정에서 버킷마다 프로바이더 설정을 추가한다.

```yaml
# app-config.yaml

catalog:
  providers:
    awsS3:
      yourProviderId: # 설정이 바뀌어도 데이터셋·프로바이더를 식별한다
        bucketName: sample-bucket
        prefix: prefix/ # optional
        region: us-east-2 # 선택. 없으면 기본 리전을 쓴다
        accountId: '123456789012' # 선택. 없으면 기본 계정을 쓴다
        schedule: # SchedulerServiceTaskScheduleDefinition과 같은 옵션
          # cron, ISO duration, 코드에서 쓰는 "human duration"을 지원한다
          frequency: { minutes: 30 }
          # ISO duration, 코드에서 쓰는 "human duration"을 지원한다
          timeout: { minutes: 3 }
```

간단한 설정에서는 설정에서 프로바이더 ID를 생략할 수 있다.
`default`를 쓴 것과 같은 효과다.

```yaml
# app-config.yaml

catalog:
  providers:
    awsS3:
      # 프로바이더 ID로 "default"를 사용한다
      bucketName: sample-bucket
      prefix: prefix/ # optional
      region: us-east-2 # 선택. 없으면 기본 리전을 쓴다
      accountId: '123456789012' # 선택. 없으면 기본 계정을 쓴다
      schedule: # SchedulerServiceTaskScheduleDefinition과 같은 옵션
        # cron, ISO duration, 코드에서 쓰는 "human duration"을 지원한다
        frequency: { minutes: 30 }
        # ISO duration, 코드에서 쓰는 "human duration"을 지원한다
        timeout: { minutes: 3 }
```

이 프로바이더는 기본 프로바이더가 아니므로 먼저 AWS 카탈로그 플러그인을 설치해야 한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-aws
```

그런 다음 백엔드에 다음 줄을 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend-module-aws'));
/* highlight-add-end */
```
