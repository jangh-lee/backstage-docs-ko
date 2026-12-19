---
title: Gitea 로케이션
description: Gitea에 저장된 소스 코드를 Backstage 카탈로그에 통합하기
sidebar:
  label: 로케이션
---

Gitea 통합은 호스팅된 리포지터리에서 카탈로그 엔티티를 불러오는 기능을 지원한다. 엔티티는
[정적 카탈로그 설정](../../features/software-catalog/configuration.md)에
추가하거나
[catalog-import](https://github.com/backstage/backstage/tree/master/plugins/catalog-import)
플러그인으로 등록할 수 있다.

## 설정

이 통합을 사용하려면 루트 `app-config.yaml`에 설정을 추가한다.

```yaml
integrations:
  gitea:
    - host: gitea.example.com
      password: ${GITEA_TOKEN}
    - host: gitea.example.com
      username: ${GITEA_USERNAME}
      password: ${GITEA_PASSWORD}
```

`gitea` 키 바로 아래는 프로바이더 설정 목록이다.
데이터를 가져올 Gitea 인스턴스를 여기에 나열한다. 각 항목은 최대 네 개의 요소로 이루어진 구조다.

- `host`: 일치시킬 Gitea 인스턴스의 호스트.
- `baseUrl` (선택): Gitea 인스턴스가 `host` 옵션의 기본 주소(예: `https://git.company.com/gitea`)에서 접근되지 않을 때 필요하다. 브라우저에서 여는 주소다.
- `username` (선택): API 요청에 사용할 Gitea 사용자 이름.
- `password` (선택): 인증에 사용할 비밀번호 또는 API 토큰.

API 액세스 토큰(설정 > 애플리케이션에서 생성)으로 인증하는 경우에는 `password` 필드만 제공해도 된다.
