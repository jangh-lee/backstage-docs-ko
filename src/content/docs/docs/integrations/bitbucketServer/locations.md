---
title: Bitbucket Server 로케이션
slug: docs/integrations/bitbucketServer/locations
description: Bitbucket Server에 저장된 소스 코드를 Backstage 카탈로그에 통합하기
sidebar:
  label: 로케이션
---

Bitbucket Server 통합은 Bitbucket Server에서 카탈로그 엔티티를 불러오는 기능을 지원한다.
엔티티는
[정적 카탈로그 설정](../../features/software-catalog/configuration.md)에
추가하거나
[catalog-import](https://github.com/backstage/backstage/tree/master/plugins/catalog-import)
플러그인으로 등록할 수 있다.

## 설정

```yaml
integrations:
  bitbucketServer:
    - host: bitbucket.mycompany.com
      apiBaseUrl: https://bitbucket.mycompany.com/rest/api/1.0
      token: ${BITBUCKET_SERVER_TOKEN}
```

기본 인증(Basic Auth)을 쓰는 경우

```yaml
integrations:
  bitbucketServer:
    - host: bitbucket.company.com
      apiBaseUrl: https://bitbucket.mycompany.com/rest/api/1.0
      username: ${BITBUCKET_SERVER_USERNAME}
      password: ${BITBUCKET_SERVER_PASSWORD}
```

`bitbucketServer` 키 바로 아래는 프로바이더 설정 목록이다.
데이터를 가져올 Bitbucket Server 프로바이더를 여기에 나열한다. 각 항목은
다음 요소로 이루어진 구조다.

- `host`: Bitbucket Server 인스턴스의 호스트. 예: `bitbucket.mycompany.com`.
- `token` (선택):
  Bitbucket Server가 요구하는 [개인 액세스 토큰](https://confluence.atlassian.com/bitbucketserver/personal-access-tokens-939515499.html).
- `username` (선택):
  Bitbucket Server의 [기본 인증](https://developer.atlassian.com/server/bitbucket/how-tos/command-line-rest/#authentication)에 사용한다.
- `password` (선택):
  Bitbucket Server의 [기본 인증](https://developer.atlassian.com/server/bitbucket/how-tos/command-line-rest/#authentication)에 사용한다.
  참고: 비밀번호 대신 토큰을 쓸 수도 있다. [HTTP 액세스 토큰](https://confluence.atlassian.com/bitbucketserver/personal-access-tokens-939515499.html)을 참고한다.
- `apiBaseUrl` (선택): Bitbucket Server API의 URL. 자체 호스팅
  설치에서는 보통 `https://<host>/rest/api/1.0`이다.
