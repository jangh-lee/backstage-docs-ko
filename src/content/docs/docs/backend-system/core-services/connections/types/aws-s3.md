---
title: AWS S3 커넥션
description: AWS S3 커넥션을 설정하고 소비한다
---

`aws-s3` 커넥션 유형은 Amazon Simple Storage Service(S3)나 S3 호환 엔드포인트를
나타낸다. [멀티톤 카디널리티](../01-concepts.md#cardinality)이고 `host`
[조회 전략](../01-concepts.md#lookup-strategies)을 쓴다.

## AWS S3 설정하기

```yaml title="app-config.yaml"
connections:
  - type: aws-s3
    title: Internal object storage
    baseUrl: https://s3.example.com/
    endpoint: https://s3.example.com
    s3ForcePathStyle: true
    auth:
      - method: accessKey
        accessKeyId: ${S3_ACCESS_KEY_ID}
        secretAccessKey: ${S3_SECRET_ACCESS_KEY}
```

## 커넥션 필드

| 필드               | 타입      | 필수   | 설명                                                  |
| ------------------ | --------- | ------ | ----------------------------------------------------- |
| `baseUrl`          | `string`  | 예     | 인스턴스의 HTTP(S) 기본 URL. 조회에 이 URL의 호스트를 쓴다 |
| `endpoint`         | `string`  | 아니요 | 사용자 정의 S3 API 엔드포인트                         |
| `s3ForcePathStyle` | `boolean` | 아니요 | S3 클라이언트가 경로 방식 버킷 URL을 쓸지 여부         |

## 인증 방식

| 방식         | 필드              | 타입     | 필수   | 설명                              |
| ------------ | ----------------- | -------- | ------ | --------------------------------- |
| `none`       | 없음              | —        | —      | 인증 필드를 받지 않는다           |
| `accessKey`  | `accessKeyId`     | `string` | 예     | 정적 AWS 액세스 키 ID             |
| `accessKey`  | `secretAccessKey` | `string` | 예     | 정적 AWS 시크릿 액세스 키         |
| `assumeRole` | `roleArn`         | `string` | 예     | 위임받을 역할의 ARN               |
| `assumeRole` | `externalId`      | `string` | 아니요 | 역할을 위임받을 때 넘기는 외부 ID |

인증 없는 접근을 허용하는 엔드포인트에는 `none`을 명시적으로 쓴다. 서비스는 `auth`
배열이 없다고 해서 인증 없는 접근으로 추론하지 않는다.

`assumeRole`이면 서비스는 역할 파라미터를 반환한다. 역할 위임과 자격 증명 갱신은
별도의 AWS 자격 증명 프로바이더가 한다.

## 조회와 선택

소비자는 URL이 담긴 [조회 쿼리](../01-concepts.md#lookup-queries)를 넘긴다.
서비스는 `baseUrl` 호스트가 파싱한 URL 호스트와 정확히 일치하는 커넥션을 고른다.
포트가 있으면 포트까지 비교한다.

호출한 플러그인에 보이는 인증 항목이 여러 개면 처음 보이는 항목을 고른다. 특정
플러그인에 다른 자격 증명을 주려면 [플러그인 범위 지정](../01-concepts.md#plugin-scoping)을
쓴다. 그렇지 않으면 설정 순서에 따라 선택되는 항목이 정해진다.

## AWS S3 커넥션 소비하기

```ts
const connection = await connections.find({
  type: 'aws-s3',
  query: { url: 'https://s3.example.com/catalog/catalog-info.yaml' },
  authMethods: ['accessKey', 'assumeRole', 'none'],
});

connection.baseUrl; // string
connection.endpoint; // string | undefined
connection.s3ForcePathStyle; // boolean | undefined
```

방식별 자격 증명 필드를 읽기 전에 `connection.auth.method`로 타입을 좁힌다.

[내장 커넥션 유형 목록](../04-built-in-connection-types.md)으로 돌아간다.
