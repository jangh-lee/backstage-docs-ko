---
title: Amazon Web Services CodeCommit 로케이션
description: Amazon Web Services CodeCommit 통합 설정
sidebar:
  label: 로케이션
---

AWS CodeCommit 통합은 CodeCommit 리포지터리에서 카탈로그 엔티티를 불러오는 기능을 지원한다.
엔티티는
[정적 카탈로그 설정](../../features/software-catalog/configuration.md)에 추가하거나
[catalog-import](https://github.com/backstage/backstage/tree/master/plugins/catalog-import)
플러그인으로 등록할 수 있다.

## 설정

이 통합을 사용하려면 `app-config.yaml`에 설정을 추가한다.

```yaml
integrations:
  awsCodeCommit:
    - region: eu-west-1
```

이 가장 기본적인 예시는 다음 정책을 가진 IAM 아이덴티티가 있는 인스턴스에서 Backstage를 실행할 때만 쓸 수 있다.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Action": ["codecommit:GetFile", "codecommit:GetFolder"],
      "Resource": "*",
      "Effect": "Allow"
    }
  ]
}
```

AWS 밖에서 Backstage를 실행하면서 액세스 키 인증을 쓰려면 다음과 같이 설정한다.

```yaml
integrations:
  awsCodeCommit:
    - region: eu-west-1
      accessKeyId: ${AWS_ACCESS_KEY_ID}
      secretAccessKey: ${AWS_SECRET_ACCESS_KEY}
```

그리고 Backstage를 실행할 때 환경 변수 `AWS_ACCESS_KEY_ID`와
`AWS_SECRET_ACCESS_KEY`가 설정되어 있는지 확인한다.

AWS 계정이 여러 개인 사용자는 다른 AWS 계정에 있는 CodeCommit용 역할을 쓰고 싶을 수 있다.
아래처럼 `roleArn` 파라미터를 쓰면 AWS CodeCommit 리더가 CodeCommit에 접근하기 전에
역할을 맡도록 지정할 수 있다.

```yaml
integrations:
  awsCodeCommit:
    - region: eu-west-1
      roleArn: 'arn:aws:iam::xxxxxxxxxxxx:role/example-role'
      externalId: 'some-id' # optional
```

각 항목은 다음 **필수** 요소를 가진 구조다.

- `region`: CodeCommit 서비스와 통신하기 위해 연결할 AWS 리전

다른 통합과 마찬가지로 설정에 `host` 속성을 지정할 수도 있다. 지정하지 않으면 주어진 리전에서 호스트를 정한다.
예를 들어 리전을 `eu-west-1`로 지정하면 Backstage는 호스트 `eu-west-1.console.aws.amazon.com`을 사용해 주어진 URL이 이 통합과 일치하는지 확인한다.

## AWS CodeCommit의 엔티티 등록

AWS CodeCommit 리포지터리에 있는 엔티티를 등록하려면 AWS 콘솔에서 URL을 가져와야 한다.

- AWS 콘솔에서 Code Commit 서비스로 이동한다([https://console.aws.amazon.com/codecommit/home](https://console.aws.amazon.com/codecommit/home)).
- _선택 사항: 기본 리전(us-east-1)을 쓰지 않는다면 올바른 리전을 선택했는지 확인한다._
- 엔티티 파일이 저장된 리포지터리를 선택한다.
- 리포지터리 안에서 Backstage 엔티티 파일(`catalog-info.yaml`)로 이동해 파일을 연다.
- 브라우저의 URL을 복사해 Backstage에 붙여 넣는다.

URL 형식은 다음과 같다.
`https://{region}.console.aws.amazon.com/codesuite/codecommit/repositories/{reponame}/browse/refs/heads/{branch}/--/catalog-info.yaml`
