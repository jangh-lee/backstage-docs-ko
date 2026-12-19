---
title: 통합
description: 통합을 사용해 외부 프로바이더의 데이터를 읽거나 게시하도록 Backstage를 설정한다
sidebar:
  label: 개요
---

통합을 사용하면 Backstage가 GitHub, GitLab, Bitbucket, LDAP, 클라우드 프로바이더
같은 외부 프로바이더를 이용해 데이터를 읽거나 게시할 수 있다.

## 설정

통합은 Backstage의 여러 핵심 기능과 다른 플러그인에서 사용하므로
`app-config.yaml`의 루트 수준에서 설정한다.

`integrations` 아래의 각 키는 외부 프로바이더 하나에 대한 별도 설정이다.
프로바이더마다 설정이 다르다. 다음은 GitHub를 사용하는 설정 예시다.

```yaml
integrations:
  github:
    - host: github.com
      token: ${GITHUB_TOKEN}
```

설정에 관한 자세한 내용은 통합 유형별 문서를 참고한다.
