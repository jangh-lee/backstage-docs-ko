---
title: Azure Blob Storage 커넥션
description: Azure Blob Storage 커넥션을 설정하고 소비한다
---

`azure-blob-storage` 커넥션 유형은 Azure Blob Storage나 호환 엔드포인트를 나타낸다.
[멀티톤 카디널리티](../01-concepts.md#cardinality)이고 `host`
[조회 전략](../01-concepts.md#lookup-strategies)을 쓴다.

## Azure Blob Storage 설정하기

```yaml title="app-config.yaml"
connections:
  - type: azure-blob-storage
    baseUrl: https://backstage.blob.core.windows.net/
    accountName: backstage
    auth:
      - method: accountKey
        accountKey: ${AZURE_STORAGE_ACCOUNT_KEY}
```

## 커넥션 필드

| 필드             | 타입     | 필수   | 설명                                                  |
| ---------------- | -------- | ------ | ----------------------------------------------------- |
| `baseUrl`        | `string` | 예     | 인스턴스의 HTTP(S) 기본 URL. 조회에 이 URL의 호스트를 쓴다 |
| `accountName`    | `string` | 아니요 | Azure Storage 계정 이름                               |
| `endpoint`       | `string` | 아니요 | 사용자 정의 Blob Storage 엔드포인트                   |
| `endpointSuffix` | `string` | 아니요 | 스토리지 환경에서 쓰는 사용자 정의 엔드포인트 접미사  |

## 인증 방식

| 방식               | 필드               | 타입     | 필수 | 설명                                   |
| ------------------ | ------------------ | -------- | ---- | -------------------------------------- |
| `none`             | 없음               | —        | —    | 인증 필드를 받지 않는다                |
| `accountKey`       | `accountKey`       | `string` | 예   | Azure Storage 계정 키                  |
| `sasToken`         | `sasToken`         | `string` | 예   | 공유 액세스 서명 토큰                  |
| `connectionString` | `connectionString` | `string` | 예   | Azure Storage 커넥션 문자열              |
| `aadCredential`    | `clientId`         | `string` | 예   | Microsoft Entra ID 클라이언트 ID       |
| `aadCredential`    | `tenantId`         | `string` | 예   | Microsoft Entra ID 테넌트 ID           |
| `aadCredential`    | `clientSecret`     | `string` | 예   | Microsoft Entra ID 클라이언트 시크릿   |

`aadCredential` 방식 이름은 설정에서 그대로 유지되며 Microsoft Entra ID 클라이언트
자격 증명을 나타낸다. 커넥션 서비스는 정적 값을 반환하며 토큰 교환은 하지 않는다.

인증이 필요 없는 공개 컨테이너나 호환 엔드포인트에는 `none`을 명시적으로 쓴다.

## 조회와 선택

소비자는 blob URL이 담긴 [조회 쿼리](../01-concepts.md#lookup-queries)를 넘긴다.
서비스는 `baseUrl` 호스트가 파싱한 URL 호스트와 정확히 일치하는 커넥션을 고른다.

호출한 플러그인에 보이는 인증 항목이 여러 개면 처음 보이는 항목을 고른다. 특정
플러그인에 다른 자격 증명을 주려면 [플러그인 범위 지정](../01-concepts.md#plugin-scoping)을
쓴다. 그렇지 않으면 설정 순서에 따라 선택되는 항목이 정해진다.

## Azure Blob Storage 커넥션 소비하기

```ts
const connection = await connections.find({
  type: 'azure-blob-storage',
  query: {
    url: 'https://backstage.blob.core.windows.net/catalog/entities.json',
  },
  authMethods: [
    'accountKey',
    'sasToken',
    'connectionString',
    'aadCredential',
    'none',
  ],
});

connection.baseUrl; // string
connection.accountName; // string | undefined
connection.auth.method; // 선택된 인증 방식
```

[내장 커넥션 유형 목록](../04-built-in-connection-types.md)으로 돌아간다.
