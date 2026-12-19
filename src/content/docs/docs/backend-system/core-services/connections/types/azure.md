---
title: Azure DevOps 커넥션
description: Azure DevOps 커넥션을 설정하고 소비한다
---

`azure` 커넥션 유형은 Azure DevOps 호스트를 나타낸다.
[멀티톤 카디널리티](../01-concepts.md#cardinality)이고 `host`
[조회 전략](../01-concepts.md#lookup-strategies)을 쓴다.

## Azure DevOps 설정하기

```yaml title="app-config.yaml"
connections:
  - type: azure
    baseUrl: https://dev.azure.com/
    auth:
      - method: pat
        personalAccessToken: ${AZURE_DEVOPS_TOKEN}
        orgs:
          - acme
```

## 커넥션 필드

| 필드      | 타입     | 필수 | 설명                                                  |
| --------- | -------- | ---- | ----------------------------------------------------- |
| `baseUrl` | `string` | 예   | 인스턴스의 HTTP(S) 기본 URL. 조회에 이 URL의 호스트를 쓴다 |

## 인증 방식

| 방식                | 필드                      | 타입       | 필수   | 설명                                                              |
| ------------------- | ------------------------- | ---------- | ------ | ----------------------------------------------------------------- |
| `none`              | 없음                      | —          | —      | 인증 필드를 받지 않는다                                           |
| `pat`               | `personalAccessToken`     | `string`   | 예     | Azure DevOps 개인 액세스 토큰                                     |
| `pat`               | `orgs`                    | `string[]` | 아니요 | 이 토큰을 쓰는 Azure DevOps 조직                                  |
| `clientCredentials` | `clientId`                | `string`   | 예     | Microsoft Entra ID 클라이언트 ID                                  |
| `clientCredentials` | `clientSecret`            | `string`   | 예     | Microsoft Entra ID 클라이언트 시크릿                              |
| `clientCredentials` | `tenantId`                | `string`   | 예     | Microsoft Entra ID 테넌트 ID                                      |
| `clientCredentials` | `orgs`                    | `string[]` | 아니요 | 이 자격 증명을 쓰는 Azure DevOps 조직                             |
| `managedIdentity`   | `clientId`                | `string`   | 예     | 인증에 쓸 관리 ID나 앱 등록의 클라이언트 ID                       |
| `managedIdentity`   | `tenantId`                | `string`   | 아니요 | 관리 ID 클라이언트 어설션과 함께 쓰는 Microsoft Entra ID 테넌트 ID |
| `managedIdentity`   | `managedIdentityClientId` | `string`   | 아니요 | 어설션을 생성하는 ID의 클라이언트 ID 또는 `system-assigned`       |
| `managedIdentity`   | `orgs`                    | `string[]` | 아니요 | 이 ID를 쓰는 Azure DevOps 조직                                    |

`orgs`는 정적 설정으로 소비자에게 반환된다. 커넥션 서비스는 Azure 인증 항목을 고를 때
이 값을 쓰지 않는다. 자격 증명 프로바이더는 이 값으로 Azure DevOps 조직을 고르거나
제한할 수 있다.

소비자가 인증 없이 대상에 접근할 수 있으면 `none`을 명시적으로 쓴다.

## 조회와 선택

소비자는 Azure DevOps URL이 담긴 [조회 쿼리](../01-concepts.md#lookup-queries)를
넘긴다. 서비스는 `baseUrl` 호스트가 파싱한 URL 호스트와 정확히 일치하는 커넥션을
고른다.

호출한 플러그인에 보이는 인증 항목이 여러 개면 처음 보이는 항목을 고른다. 특정
플러그인에 다른 자격 증명을 주려면 [플러그인 범위 지정](../01-concepts.md#plugin-scoping)을
쓴다. 그렇지 않으면 설정 순서에 따라 선택되는 항목이 정해진다.

## Azure DevOps 커넥션 소비하기

```ts
const connection = await connections.find({
  type: 'azure',
  query: { url: 'https://dev.azure.com/acme/project/_git/repository' },
  authMethods: ['pat', 'clientCredentials', 'managedIdentity', 'none'],
});

if (connection.auth.method === 'pat') {
  connection.auth.personalAccessToken; // string
  connection.auth.orgs; // string[] | undefined
}
```

[내장 커넥션 유형 목록](../04-built-in-connection-types.md)으로 돌아간다.
