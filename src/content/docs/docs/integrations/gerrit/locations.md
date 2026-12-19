---
title: Gerrit 로케이션
description: Gerrit에 저장된 소스 코드를 Backstage 카탈로그에 통합하기
sidebar:
  label: 로케이션
---

Gerrit 통합은 Gerrit이 호스팅하는 Git에서 카탈로그 엔티티를 불러오는 기능을 지원한다. 엔티티는
[정적 카탈로그 설정](../../features/software-catalog/configuration.md)에
추가하거나
[catalog-import](https://github.com/backstage/backstage/tree/master/plugins/catalog-import)
플러그인으로 등록할 수 있다.

Gerrit 3.9 이상은 URL을 통한 인라인 편집을 지원한다. 통합은 인라인 편집에 쓰는 Gerrit의 [공식 URL 패턴](https://gerrit-review.googlesource.com/Documentation/user-inline-edit.html#create_from_url)에 따라 이 기능을 기본으로 켠다.

## 설정

이 통합을 사용하려면 루트 `app-config.yaml`에 Gerrit 설정을 하나 이상 추가한다.

```yaml
integrations:
  gerrit:
    - host: gerrit.company.com
      gitilesBaseUrl: https://gerrit.company.com/gitiles
      baseUrl: https://gerrit.company.com/gerrit
      cloneUrl: https://gerrit.company.com/clone
      disableEditUrl: false
      username: ${GERRIT_USERNAME}
      password: ${GERRIT_PASSWORD}
```

`gerrit` 키 바로 아래는 프로바이더 설정 목록이다.
데이터를 가져올 Gerrit 인스턴스를 여기에 나열한다. 각 항목은
최대 여섯 개의 요소로 이루어진 구조다.

- `host`: Gerrit 인스턴스의 호스트. 예: `gerrit.company.com`.
- `gitilesBaseUrl`: Gitiles 인스턴스의 기본 URL.
- `baseUrl` (선택): Gerrit 인스턴스가 `host` 옵션의 기본 주소(예:
  `https://gerrit.company.com`)에서 접근되지 않을 때 필요하다. 이 주소를 여기에 설정한다.
  브라우저에서 여는 주소다.
- `cloneUrl` (선택): HTTP 클론에 쓰는 기본 URL. 설정하지 않으면 `baseUrl`이 기본값이다.
  리포지터리를 클론할 때 쓰는 주소는 `cloneUrl`에 리포지터리 이름을 붙인 것이다.
- `disableEditUrl` (선택): 편집 모드를 끈다.
- `username` (선택): API 요청에 사용할 Gerrit 사용자 이름. 사용자 이름과
  비밀번호를 모두 제공하지 않으면 익명으로 접근한다.
- `password` (선택): Gerrit 사용자의 비밀번호 또는 HTTP 토큰.
