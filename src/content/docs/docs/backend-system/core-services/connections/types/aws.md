---
title: AWS 커넥션
slug: docs/backend-system/core-services/connections/types/aws-connection
description: AWS 계정 커넥션을 설정하고 소비한다
---

`aws` 커넥션 유형은 Amazon Web Services(AWS) 계정 하나 이상의 자격 증명을
나타낸다. [싱글톤 카디널리티](../01-concepts.md#cardinality)이므로 설정에는 `aws`
커넥션이 최대 하나만 들어간다. 개별 계정은 그 커넥션 안의 `account`
[인증 항목](../01-concepts.md#authentication-entry)으로 나타낸다.

대부분의 내장 유형과 달리 AWS는 `aws`
[조회 전략](../01-concepts.md#lookup-strategies)을 쓴다. 소비자는 URL 호스트가 아니라
계정 번호나 Amazon 리소스 이름(ARN)으로 조회한다.

## AWS 설정하기

```yaml title="app-config.yaml"
connections:
  - type: aws
    title: Company AWS accounts
    roleName: BackstageReadRole
    region: eu-west-1
    auth:
      - method: account
        title: Main account
        mainAccount: true
        profile: backstage-main
      - method: account
        title: Production workload account
        accountId: '123456789012'
        roleName: BackstageReadRole
```

메인 계정은 계정이 정확히 일치하는 항목이 없는 조회의 대체 항목이다. 커넥션 수준의
`roleName`으로 다른 계정의 역할을 위임받을 때 원본 자격 증명도 메인 계정이 제공한다.

## 커넥션 필드

| 필드                   | 타입     | 필수   | 설명                                                                          |
| ---------------------- | -------- | ------ | ----------------------------------------------------------------------------- |
| `roleName`             | `string` | 아니요 | 자체 인증 항목이 없는 계정에서 위임받을 역할                                  |
| `partition`            | `string` | 아니요 | 커넥션 수준 역할 위임에 쓰는 AWS 파티션. `roleName`이 필요하다                 |
| `region`               | `string` | 아니요 | 커넥션 수준 역할 위임에 연결된 AWS 리전. `roleName`이 필요하다                 |
| `externalId`           | `string` | 아니요 | 커넥션 수준 역할 위임 중에 넘기는 외부 ID. `roleName`이 필요하다               |
| `webIdentityTokenFile` | `string` | 아니요 | 커넥션 수준 역할 위임 중에 쓰는 웹 아이덴티티 토큰의 경로. `roleName`이 필요하다 |

`externalId`와 `webIdentityTokenFile`은 함께 쓸 수 없다.

## `account` 인증 방식

`account` 방식은 다음 필드를 지원한다.

| 필드                   | 타입      | 필수   | 설명                                                                                                        |
| ---------------------- | --------- | ------ | ----------------------------------------------------------------------------------------------------------- |
| `accountId`            | `string`  | 조건부 | 항목이 나타내는 AWS 계정 번호. `mainAccount`가 `true`가 아니면 필수다                                       |
| `mainAccount`          | `boolean` | 조건부 | 항목을 대체 항목이자 커넥션 수준 역할 위임의 자격 증명 원본으로 표시한다. `accountId`를 생략하면 `true`로 설정한다 |
| `accessKeyId`          | `string`  | 아니요 | 정적 액세스 키 ID. `secretAccessKey`와 함께 설정해야 한다                                                   |
| `secretAccessKey`      | `string`  | 아니요 | 정적 시크릿 액세스 키. `accessKeyId`와 함께 설정해야 한다                                                   |
| `profile`              | `string`  | 아니요 | 계정에 쓰는 로컬 AWS 프로필                                                                                 |
| `roleName`             | `string`  | 아니요 | 이 항목의 계정에서 위임받을 역할                                                                            |
| `partition`            | `string`  | 아니요 | 항목 역할의 AWS 파티션. `roleName`이 필요하다                                                               |
| `region`               | `string`  | 아니요 | 계정이나 역할의 AWS 리전                                                                                    |
| `externalId`           | `string`  | 아니요 | 항목의 역할을 위임받을 때 넘기는 외부 ID. `roleName`이 필요하다                                             |
| `webIdentityTokenFile` | `string`  | 아니요 | 항목의 역할을 위임받을 때 쓰는 웹 아이덴티티 토큰의 경로. `roleName`이 필요하다                              |

AWS 유형은 커넥션 전체를 검증한다.

- 계정 ID는 고유해야 한다.
- `mainAccount: true`는 항목 하나만 설정할 수 있다.
- 메인 계정에는 `roleName`을 정의할 수 없다.
- 정적 액세스 키 필드는 함께 제공해야 한다.
- `profile`은 정적 액세스 키나 `roleName`과 함께 쓸 수 없다.
- `webIdentityTokenFile`은 정적 액세스 키, `profile`, `externalId`와 함께 쓸 수
  없다.
- 커넥션 수준 `roleName`을 쓰려면 메인 계정 항목이 있어야 한다.

## 조회와 선택

소비자는 `accountId`, `arn`, 또는 둘 다를 넘길 수 있다. 둘 다 있으면 `accountId`가
우선한다. `accountId`를 생략하면 유형이 유효한 ARN에서 계정 번호를 뽑는다.

선택은 다음 순서를 따른다.

1. `accountId`가 쿼리와 일치하는 항목을 반환한다.
1. 정확히 일치하는 항목이 없으면 `mainAccount`로 표시한 항목을 반환한다.
1. 둘 다 없으면 일치하는 항목이 없다고 반환한다.

ARN 형식이 잘못되면 메인 계정으로 돌아가지 않고 `InputError`가 발생한다.

[플러그인 범위 지정](../01-concepts.md#plugin-scoping)으로 플러그인이 볼 수 있는
계정 항목을 제한할 수 있다. 선택 순서는 그 플러그인에 보이는 항목에만 적용된다.

예를 들어 한 플러그인에는 특정 계정 접근을, 다른 플러그인에는 다른 계정 접근을 주려면
다음과 같이 한다.

```yaml title="app-config.yaml"
connections:
  - type: aws
    auth:
      - method: account
        title: Catalog account
        accountId: '111111111111'
        match:
          plugins:
            - catalog
      - method: account
        title: Scaffolder account
        accountId: '222222222222'
        match:
          plugins:
            - scaffolder
```

`catalog` 플러그인은 계정 `111111111111`만 보고, `scaffolder` 플러그인은 계정
`222222222222`만 본다.

`mainAccount`로 표시한 항목에도 같은 범위 지정 규칙이 적용된다. 조회가 메인 계정으로
돌아갈 때 메인 계정 항목이 호출한 플러그인에 보여야 한다. 메인 계정 항목의 범위가 다른
플러그인으로 지정되어 있으면 대체가 적용되지 않고 조회 결과는 일치 없음이 된다.

## AWS 커넥션 소비하기

```ts
const connection = await connections.find({
  type: 'aws',
  query: {
    arn: 'arn:aws:iam::123456789012:role/BackstageReadRole',
  },
  authMethods: ['account'],
});

connection.auth.method; // 'account'
connection.auth.accountId; // string | undefined
connection.auth.roleName; // string | undefined
```

반환된 필드는 AWS 자격 증명 프로바이더에 넘기는 정적 입력이다. 커넥션 서비스는
프로필을 읽거나, 웹 아이덴티티 토큰 파일을 읽거나, 역할 위임을 하지 않는다.

[내장 커넥션 유형 목록](../04-built-in-connection-types.md)으로 돌아간다.
