---
title: Azure Blob Storage 계정 로케이션
slug: docs/integrations/azure-blobStorage/locations
description: Azure Blob Storage 계정 통합 설정
sidebar:
  label: 로케이션
---

Azure Blob Storage 계정 통합은 Blob 스토리지 계정 컨테이너에서 카탈로그 엔티티를 불러오는 기능을 지원한다.
엔티티는
[정적 카탈로그 설정](../../features/software-catalog/configuration.md)에 추가하거나
[catalog-import](https://github.com/backstage/backstage/tree/master/plugins/catalog-import)
플러그인으로 등록할 수 있다.

## 설정

이 통합을 사용하려면 `app-config.yaml`에 설정을 추가한다.

Azure Active Directory 자격 증명을 사용하는 경우:

```yaml
integrations:
  azureBlobStorage:
    - accountName: ${ACCOUNT_NAME} # required
      endpoint: ${CUSTOM_ENDPOINT} # 사용자 정의 엔드포인트는 aadCredentials나 sasToken이 필요하다
      aadCredential:
        clientId: ${CLIENT_ID}
        tenantId: ${TENANT_ID}
        clientSecret: ${CLIENT_SECRET}
```

Azure 스토리지 계정 SAS 토큰을 사용하는 경우:

```yaml
integrations:
  azureBlobStorage:
    - accountName: ${ACCOUNT_NAME} # required
      endpoint: ${CUSTOM_ENDPOINT} # 사용자 정의 엔드포인트는 aadCredentials나 sasToken이 필요하다
      sasToken: ${SAS_TOKEN}
```

Azure 스토리지 계정 액세스 키를 사용하는 경우:

```yaml
integrations:
  azureBlobStorage:
    - accountName: ${ACCOUNT_NAME} # required
      endpoint: ${CUSTOM_ENDPOINT} # 사용자 정의 엔드포인트는 aadCredentials나 sasToken이 필요하다
      accountKey: ${ACCOUNT_KEY}
```
