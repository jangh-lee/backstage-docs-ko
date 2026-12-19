---
title: Bitbucket Cloud 로케이션
slug: docs/integrations/bitbucketCloud/locations
description: Bitbucket Cloud에 저장된 소스 코드를 Backstage 카탈로그에 통합하기
sidebar:
  label: 로케이션
---

Bitbucket Cloud 통합은 [bitbucket.org](https://bitbucket.org)에서 카탈로그 엔티티를 불러오는 기능을 지원한다.
엔티티는
[정적 카탈로그 설정](../../features/software-catalog/configuration.md)에
추가하거나
[catalog-import](https://github.com/backstage/backstage/tree/master/plugins/catalog-import)
플러그인으로 등록할 수 있다.

## 설정

API 토큰 사용 예시(권장):

```yaml
integrations:
  bitbucketCloud:
    - username: user@domain.com # username -> 사용자 이메일
      token: my-token
```

Bearer 인증 사용:

```yaml
integrations:
  bitbucketCloud:
    - token: my-token
```

OAuth 2.0 클라이언트 자격 증명 흐름:

```yaml
integrations:
  bitbucketCloud:
    - clientId: client-id
      clientSecret: client-secret
```

:::note

편의를 위해 공개 Bitbucket Cloud 프로바이더가 시작할 때 자동으로 추가된다.
따라서 자격 증명을 제공하려는 경우에만 목록에 넣으면 된다.

:::

:::note

이 유형에 필요한 자격 증명은 [API 토큰](https://support.atlassian.com/bitbucket-cloud/docs/using-api-tokens/), [앱 비밀번호](https://support.atlassian.com/bitbucket-cloud/docs/app-passwords/), [OAuth 2.0 클라이언트 자격 증명](https://support.atlassian.com/bitbucket-cloud/docs/use-oauth-on-bitbucket-cloud/) 중 하나다. Atlassian 계정 API 키는 사용할 수 없다.

:::

`bitbucketCloud` 키 바로 아래는 프로바이더 설정 목록이다.
데이터를 가져올 Bitbucket Cloud 프로바이더를 여기에 나열한다.
Bitbucket Cloud는 항목이 최대 하나다.

이 항목에는 다음 요소가 있다.

- `username`: API 요청에 사용할 Bitbucket Cloud 사용자 이름. 사용자 이름과
  토큰을 모두 제공하지 않으면 익명으로 접근한다.
- `token`: 요청 인증에 사용하는 토큰.
- `appPassword`: Bitbucket Cloud 사용자의 앱 비밀번호.
- `clientId`: Bitbucket Cloud의 OAuth 클라이언트 ID(OAuth 2.0 클라이언트 자격 증명 흐름에서 `clientSecret`과 함께 사용).
- `clientSecret`: Bitbucket Cloud의 OAuth 클라이언트 시크릿(OAuth 2.0 클라이언트 자격 증명 흐름에서 `clientId`와 함께 사용).
