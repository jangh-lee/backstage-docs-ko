---
title: AWS CodeCommit 커넥션
description: AWS CodeCommit 커넥션을 설정하고 소비한다
---

`aws-codecommit` 커넥션 유형은 AWS CodeCommit 엔드포인트와 리전을 나타낸다.
[멀티톤 카디널리티](../01-concepts.md#cardinality)이고 `host`
[조회 전략](../01-concepts.md#lookup-strategies)을 쓰므로, 설정한 항목마다 호스트가
고유해야 한다.

## AWS CodeCommit 설정하기

```yaml title="app-config.yaml"
connections:
  - type: aws-codecommit
    baseUrl: https://git-codecommit.eu-west-1.amazonaws.com/
    region: eu-west-1
    auth:
      - method: assumeRole
        roleArn: arn:aws:iam::123456789012:role/BackstageCodeCommit
        externalId: ${AWS_CODECOMMIT_EXTERNAL_ID}
```

## 커넥션 필드

| 필드      | 타입     | 필수 | 설명                                                  |
| --------- | -------- | ---- | ----------------------------------------------------- |
| `baseUrl` | `string` | 예   | 인스턴스의 HTTP(S) 기본 URL. 조회에 이 URL의 호스트를 쓴다 |
| `region`  | `string` | 예   | CodeCommit 리포지터리가 있는 AWS 리전                 |

## 인증 방식

AWS CodeCommit은 인증이 필요하며 `none` 방식을 지원하지 않는다.

| 방식         | 필드              | 타입     | 필수   | 설명                            |
| ------------ | ----------------- | -------- | ------ | ------------------------------- |
| `accessKey`  | `accessKeyId`     | `string` | 예     | 정적 AWS 액세스 키 ID           |
| `accessKey`  | `secretAccessKey` | `string` | 예     | 정적 AWS 시크릿 액세스 키       |
| `assumeRole` | `roleArn`         | `string` | 예     | 위임받을 역할의 ARN             |
| `assumeRole` | `externalId`      | `string` | 아니요 | 역할을 위임받을 때 넘기는 외부 ID |

서비스는 설정한 정적 액세스 키나 역할 파라미터를 반환한다. 역할 위임과 임시 자격 증명
갱신은 AWS 자격 증명 프로바이더가 맡는다.

## 조회와 선택

소비자는 URL이 담긴 [조회 쿼리](../01-concepts.md#lookup-queries)를 넘긴다.
서비스는 `query.url`을 파싱해 `baseUrl` 호스트가 정확히 일치하는 커넥션을 고른다.

호출한 플러그인에 보이는 인증 항목이 여러 개면 처음 보이는 항목을 고른다. 특정
플러그인에 다른 자격 증명을 주려면 [플러그인 범위 지정](../01-concepts.md#plugin-scoping)을
쓴다. 그렇지 않으면 설정 순서에 따라 선택되는 항목이 정해진다. 선택된 방식은 소비자의
`authMethods` 목록에 있어야 한다.

## AWS CodeCommit 커넥션 소비하기

```ts
const connection = await connections.find({
  type: 'aws-codecommit',
  query: {
    url: 'https://git-codecommit.eu-west-1.amazonaws.com/v1/repos/example',
  },
  authMethods: ['accessKey', 'assumeRole'],
});

if (connection.auth.method === 'assumeRole') {
  connection.auth.roleArn; // string
  connection.auth.externalId; // string | undefined
}
```

[내장 커넥션 유형 목록](../04-built-in-connection-types.md)으로 돌아간다.
