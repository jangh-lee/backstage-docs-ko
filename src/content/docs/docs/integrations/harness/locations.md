---
title: Harness 로케이션
description: Harness Code에 저장된 소스 코드를 Backstage 카탈로그와 통합한다
sidebar:
  label: 로케이션
---

Harness Code 통합은 호스팅된 리포지터리에서 카탈로그 엔티티를 불러올 수 있다. 엔티티는
[정적 카탈로그 설정](../../features/software-catalog/configuration.md)에 추가하거나
[catalog-import](https://github.com/backstage/backstage/tree/master/plugins/catalog-import)
플러그인으로 등록할 수 있다.

## 설정

이 통합을 사용하려면 루트 `app-config.yaml`에 설정을 추가한다.

```yaml
integrations:
  harness:
    - host: app.harness.io
      token: ${HARNESS_CODE_BEARER_TOKEN}
      apiKey: ${HARNESS_CODE_APIKEY}
```

`harness` 키 바로 아래에는 프로바이더 설정 목록이 온다. 여기에 데이터를 가져올
Harness 인스턴스를 나열한다.

자세한 내용은 <https://developer.harness.io/docs/platform/automation/api/add-and-manage-api-keys/>를 참고한다.

- `host`: 매칭할 Harness Code 인스턴스의 호스트.
- `token`(선택): 인증에 사용할 비밀번호나 API 토큰.
- `apiKey`(선택): 인증에 사용할 API 키.

Harness 요청은 설정한 Harness 오리진 안에 머무는 리다이렉트를 따라간다.
다른 오리진으로 가는 리다이렉트는 대상이
`backend.reading.allow`에서 허용된 경우에만 따라간다.
