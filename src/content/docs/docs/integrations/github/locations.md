---
title: GitHub 로케이션
description: GitHub에 저장된 소스 코드를 Backstage 카탈로그에 통합하기
sidebar:
  label: 로케이션
---

GitHub 통합은 github.com 또는 GitHub Enterprise에서 카탈로그 엔티티를 불러오는 기능을
지원한다. 엔티티는
[정적 카탈로그 설정](../../features/software-catalog/configuration.md)에
추가하거나
[catalog-import](https://github.com/backstage/backstage/tree/master/plugins/catalog-import)
플러그인으로 등록하거나, GitHub 조직에서 [찾아서](discovery.md) 추가할 수 있다. 사용자와
그룹도 [조직에서 불러올](org.md) 수 있다.

## 설정

이 통합을 사용하려면 루트 `app-config.yaml`에 설정을 추가한다.

```yaml
integrations:
  github:
    - host: github.com
      token: ${GITHUB_TOKEN}
    - host: ghe.example.net
      apiBaseUrl: https://ghe.example.net/api/v3
      rawBaseUrl: https://ghe.example.net/raw
      token: ${GHE_TOKEN}
```

:::note

편의를 위해 공개 GitHub 프로바이더가 시작할 때 자동으로 추가된다. 따라서 [토큰](https://docs.github.com/en/github/authenticating-to-github/creating-a-personal-access-token)을 제공하려는 경우에만 목록에 넣으면 된다.

:::

`github` 키 바로 아래는 프로바이더 설정 목록이다.
데이터를 가져올 GitHub 호환 프로바이더를 여기에 나열한다.
각 항목은 최대 네 개의 요소로 이루어진 구조다.

- `host` (선택): 일치시킬 로케이션 대상의 호스트.
  기본 호스트는 `github.com`이다.
- `token` (선택): GitHub가 요구하는 인증 토큰. 제공하면 이 프로바이더에
  보내는 모든 호출(API와 raw 모두)에 함께 전달된다. 제공하지 않으면
  익명으로 접근한다.
- `apiBaseUrl` (선택): 이 프로바이더와 APIv3 방식으로 통신하려면 엔드포인트의
  기본 URL을 끝에 슬래시 없이 여기에 지정한다. 대상이 GitHub이면 생략해도
  자동으로 추론한다. GitHub Enterprise 설치에서는 보통
  `https://api.<host>` 또는 `https://<host>/api/v3`이다.
- `rawBaseUrl` (선택): 이 프로바이더와 raw HTTP 방식으로 통신하려면 엔드포인트의
  기본 URL을 끝에 슬래시 없이 여기에 지정한다. 대상이 공개 GitHub이면 생략해도
  자동으로 추론한다. GitHub Enterprise 설치에서는 보통
  `https://<host>/raw`이다.

`apiBaseUrl`과 `rawBaseUrl` 중 하나 또는 둘 다 제공해야 한다(공개 GitHub는
추론할 수 있으므로 예외). `token`이 있으면 항상 `apiBaseUrl`을 우선 사용하고,
없으면 `rawBaseUrl`을 우선 사용한다.

<a id="token-scopes"></a>

### 토큰 스코프

GitHub에서 개인 액세스 토큰을 만들 때는 토큰의 접근 수준을 정하는 스코프를
선택해야 한다. 필요한 스코프는 통합을 어떻게 쓰는지에 따라 다르다.

- 소프트웨어 컴포넌트 읽기:
  - `repo`
- 조직 데이터 읽기:
  - `read:org`
  - `read:user`
  - `user:email`
- 소프트웨어 템플릿 게시:
  - `repo`
  - `workflow` (템플릿에 GitHub 워크플로가 포함된 경우)

## GitHub Apps로 인증하기

GitHub 조직에서는 대안으로 백엔드 인증에 GitHub Apps를 쓸 수 있다. 이 방식은
속도 제한(rate limit)가 더 높고 인가 모델이 더 명확하다. 설정 방법은 [github-apps](github-apps.md)를 참고한다.
