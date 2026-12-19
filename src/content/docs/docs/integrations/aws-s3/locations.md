---
title: Amazon Web Services S3 로케이션
description: Amazon Web Services S3 통합 설정
sidebar:
  label: 로케이션
---

AWS S3 통합은 S3 버킷에서 카탈로그 엔티티를 불러오는 기능을 지원한다.
엔티티는
[정적 카탈로그 설정](../../features/software-catalog/configuration.md)에 추가하거나
[catalog-import](https://github.com/backstage/backstage/tree/master/plugins/catalog-import)
플러그인으로 등록할 수 있다.

## 설정

이 통합을 사용하려면 `app-config.yaml`에 설정을 추가한다.

```yaml
integrations:
  awsS3:
    - accessKeyId: ${AWS_ACCESS_KEY_ID}
      secretAccessKey: ${AWS_SECRET_ACCESS_KEY}
```

그리고 Backstage를 실행할 때 환경 변수 `AWS_ACCESS_KEY_ID`와
`AWS_SECRET_ACCESS_KEY`가 설정되어 있는지 확인한다.

AWS 계정이 여러 개인 사용자는 다른 AWS 계정에 있는 S3 스토리지용 역할을 쓰고 싶을 수 있다.
아래처럼 `roleArn` 파라미터를 쓰면 AWS S3 리더가 S3에 접근하기 전에
역할을 맡도록 지정할 수 있다.

```yaml
integrations:
  awsS3:
    - accessKeyId: ${AWS_ACCESS_KEY_ID}
      secretAccessKey: ${AWS_SECRET_ACCESS_KEY}
      roleArn: 'arn:aws:iam::xxxxxxxxxxxx:role/example-role'
      externalId: 'some-id' # optional
```

역할이 속한 AWS 계정에 `aws.accounts` 아래 자체 항목이 있고 그 항목이 이미 같은 역할을 맡고 있다면
(예: 웹 아이덴티티 토큰 파일 사용) 리더는 역할을 한 번 더 맡지 않고 그 자격 증명을 그대로 사용한다.
따라서 역할이 자기 자신을 신뢰하도록 설정할 필요가 없다.

```yaml
aws:
  accounts:
    - accountId: '111111111111'
      roleName: 'example-role'
      webIdentityTokenFile: '/var/run/secrets/aws/token'

integrations:
  awsS3:
    - roleArn: 'arn:aws:iam::111111111111:role/example-role'
```

통합에 `externalId`가 설정되어 있으면 역할을 한 번 더 맡는다.
외부 ID는 역할을 맡을 때만 확인하므로, 계정 자격 증명을 재사용하면
역할의 신뢰 정책이 요구할 수 있는 확인을 건너뛰게 된다.

설정에서 사용자 정의 S3 엔드포인트와
[경로 방식 액세스](https://docs.aws.amazon.com/AmazonS3/latest/userguide/VirtualHosting.html)를
지정할 수 있어
[LocalStack](https://github.com/localstack/localstack) 같은 프로바이더와 통합할 수 있다.

```yaml
integrations:
  awsS3:
    - endpoint: 'http://localhost:4566'
      s3ForcePathStyle: true
      accessKeyId: ${AWS_ACCESS_KEY_ID}
      secretAccessKey: ${AWS_SECRET_ACCESS_KEY}
```
