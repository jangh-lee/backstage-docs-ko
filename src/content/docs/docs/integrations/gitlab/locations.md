---
title: GitLab 로케이션
description: GitLab에 저장된 소스 코드를 Backstage 카탈로그와 통합한다
sidebar:
  label: 로케이션
---

GitLab 통합은 gitlab.com이나 자체 호스팅 GitLab에서 카탈로그 엔티티를 불러올 수 있다.
엔티티는 [정적 카탈로그 설정](../../features/software-catalog/configuration.md)에
추가하거나
[catalog-import](https://github.com/backstage/backstage/tree/master/plugins/catalog-import)
플러그인으로 등록할 수 있다.

```yaml
integrations:
  gitlab:
    - host: gitlab.com
      token: ${GITLAB_TOKEN}
```

:::note

편의를 위해 공개 GitLab 프로바이더는 시작할 때 자동으로 추가된다. 따라서 [토큰](https://docs.gitlab.com/ee/user/profile/personal_access_tokens.html)을 제공하려는 경우에만 목록에 넣으면 된다.

:::

`gitlab` 키 바로 아래에는 프로바이더 설정 목록이 온다. 여기에 데이터를 가져올
GitLab 프로바이더를 나열한다. 각 항목은 최대 네 개의 요소로 이루어진 구조다.

- `host`: GitLab 인스턴스의 호스트. 예: `gitlab.company.com`.
- `token`(선택): GitLab이 요구하는 형식의 인증 토큰. 토큰에는 최소한 `api`, `read_repository`, `write_repository` 스코프가 있어야 한다.
  제공하지 않으면 익명 접근을 사용한다.
- `apiBaseUrl`(선택): GitLab API의 URL. 자체 호스팅 설치에서는 보통
  `https://<host>/api/v4`이다. gitlab.com은 값을 유추할 수 있으므로 이 설정이
  필요 없다.
- `baseUrl`(선택): 이 프로바이더의 기본 URL. 예:
  `https://gitlab.com`. 제공하지 않으면
  `https://{host}`로 간주한다.
