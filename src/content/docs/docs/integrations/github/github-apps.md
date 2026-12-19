---
title: GitHub Apps 인증
description: 백엔드 인증을 위한 GitHub Apps 설정
---

Backstage가 백엔드 인증에 GitHub Apps를 쓰도록 설정할 수 있다. 이 방식은
속도 제한(rate limit)가 더 높고, Backstage가 사용자나 봇 계정이 아닌
애플리케이션으로 동작할 수 있다는 장점이 있다.

또한 OAuth 앱과 그 스코프에 비해 인가 모델이 훨씬 명확하고 낫다.

<a id="caveats"></a>

## 주의 사항

- 이 인증 방식은 개인 리포지터리가 아니라 조직 리포지터리에 인증하도록 만들어졌다.
- Backstage가 처리하도록 같은 GitHub 조직에 Backstage GitHub App을 여러 개
  설치할 수는 없다. 등록된 GitHub App을 모두 확인해 특정 리포지터리에 어떤 앱이
  설치됐는지 가려내지 않는다. 현재는 조직 전체에 설치한 경우만 인정한다.
- 앱 권한은 Backstage가 관리하지 않는다. 앱은 간단한 기본 권한으로 만들어지며,
  필요에 따라 바꿀 수 있다. 다만 지금은 Backstage가 아니라 GitHub 웹 콘솔에서
  바꿔야 한다. 기본 권한은 `metadata:read`와 `contents:read`다.
- 만들어진 GitHub App은 기본적으로 비공개다. github.com에서는 대체로 이 상태가
  적합하지만, GitHub Enterprise에서는 GHE 조직들이 앱을 공유할 수 있도록
  앱을 공개로 바꾸기를 권장한다.

CLI로 만든 GitHub App은 기본적으로 읽기 권한을 가진다. 앱에 더 많은 권한을
부여해야 하면 GitHub에서 GitHub App 설정을 직접 바꿔야 한다.

## CLI 사용하기(공개 GitHub 전용)

`backstage-cli`는 Backstage가 제공하는 매니페스트 파일로 GitHub App을 만들 수 있다.
GitHub App을 만드는 데 필요한 작업 일부를 자동화하는 방법이다.

```shell
yarn backstage-cli create-github-app <github org>
```

[`backstage-cli create-github-app`](../../tooling/cli/module-github.md#create-github-app) 명령은 링크에서 더 자세히 볼 수 있다.

CLI 명령을 마치면 프로젝트 루트에 YAML 파일이 만들어진다. 이 파일을
`app-config.yaml`에서 `include`로 사용하면 된다. 이미 앱이 있다면
[건너뛰어도](#including-in-integrations-config) 된다.

만들어진 앱에는 기본적으로 비활성화된 웹훅이 있고, 이 웹훅은 로컬 개발용인
`smee.io`를 가리킨다. 현재 Backstage에는 이 웹훅을 사용하는 부분도 없다.

<a id="github-enterprise"></a>

## GitHub Enterprise

GitHub Enterprise는 매니페스트로 앱을 만드는 기능을 지원하지 않으므로 다음
[안내](https://docs.github.com/en/free-pro-team@latest/developers/apps/creating-a-github-app)에
따라 GitHub 애플리케이션을 직접 만들어야 한다.

애플리케이션을 만들었으면 애플리케이션의 프라이빗 키를 생성해 YAML 파일에 넣는다.

YAML 파일에는 다음 정보가 들어 있어야 한다. `privateKey`의 들여쓰기는 반드시
지켜야 한다.

```yaml
appId: app id
clientId: client id
clientSecret: client secret
webhookSecret: webhook secret
privateKey: |
  -----BEGIN RSA PRIVATE KEY-----
  ...Key content...
  -----END RSA PRIVATE KEY-----
```

<a id="including-in-integrations-config"></a>

## Integrations 설정에 포함하기

`create-github-app`이 생성했거나 [GitHub Enterprise](#github-enterprise)
안내에 따라 직접 만든 YAML 파일에 자격 증명을 저장했다면, 이를
`app-config.yaml`의 `integrations` 섹션에 포함할 수 있다.

자격 증명 파일은 매우 민감하므로 어떤 버전 관리에도 커밋하면 안 된다.
대신 선호하는 안전한 시크릿 배포 방법을 사용한다.

```yaml
integrations:
  github:
    - host: github.com
      apps:
        - $include: example-backstage-app-credentials.yaml
```

환경 변수를 사용할 수도 있다.

```yaml
integrations:
  github:
    - host: github.com
      apps:
        - appId: ${AUTH_ORG_APP_ID}
          clientId: ${AUTH_ORG_CLIENT_ID}
          clientSecret: ${AUTH_ORG_CLIENT_SECRET}
          privateKey: ${AUTH_ORG1_PRIVATE_KEY}
          webhookSecret: ${AUTH_ORG_WEBHOOK_SECRET}
```

:::note
위 두 예시에서 `apps`는 배열이다. [주의 사항](#caveats) 절에서 말했듯이 GitHub 조직이 서로 다르다면 `$include`나 환경 변수로 GitHub App을 여러 개 추가할 수 있다.
:::

## GitHub App 설치 제한하기

Backstage에 보이는 GitHub App 설치를 제한하려면 `allowedInstallationOwners`
옵션을 포함할 수 있다(선택). 앱을 여러 개 설정했다면 이 옵션을 지정했을 때
Backstage가 URL에 쓸 앱을 더 쉽게 고를 수 있어 성능이 조금 좋아진다.

```yaml
appId: app id
allowedInstallationOwners: ['GlobexCorp']
clientId: client id
clientSecret: client secret
webhookSecret: webhook secret
privateKey: |
  -----BEGIN RSA PRIVATE KEY-----
  ...Key content...
  -----END RSA PRIVATE KEY-----
```

이렇게 하면 Backstage는 허용 목록에 없는 설치를 사용하지 않는다.

<a id="app-permissions"></a>

## 앱 권한

GitHub App을 만들 때는 앱의 접근 수준을 정하는 권한을 선택해야 한다.
필요한 권한은 통합을 어떻게 쓰는지에 따라 다르다.

- 소프트웨어 컴포넌트 읽기:
  - `Contents`: `Read-only`
  - `Commit statuses`: `Read-only`
- 조직 데이터 읽기:
  - `Members`: `Read-only`
- 소프트웨어 템플릿 게시:

  - `Administration`: `Read & write` (리포지터리 생성용)
  - `Contents`: `Read & write`
  - `Metadata`: `Read-only`
  - `Pull requests`: `Read & write`
  - `Issues`: `Read & write`
  - `Workflows`: `Read & write` (템플릿에 GitHub 워크플로가 포함된 경우)
  - `Variables`: `Read & write` (템플릿에 GitHub Action 리포지터리 변수가 포함된 경우)
  - `Secrets`: `Read & write` (템플릿에 GitHub Action 리포지터리 시크릿이 포함된 경우)
  - `Environments`: `Read & write` (템플릿에 GitHub 환경이 포함된 경우)

## 권한 업데이트

GitHub App의 권한을 업데이트해야 할 때가 있다. 다음 URL에서 해당 GitHub App에 바로 접근할 수 있다.

```sh
https://github.com/organizations/{ORG}/settings/apps/{APP_NAME}/permissions
```

**권한을 바꾸면 앱 소유자에게 이메일이 가며, 이를 먼저 승인해야 변경이
적용된다.**

![이메일](../../assets/integrations/github/email.png)

## 문제 해결

`HttpError: This endpoint requires you to be authenticated.`

이 메시지는 내부적으로 `NotFoundError: No app installation found`를 감싸는 경우가 많다. 조직에
앱을 설치하지 않았을 때 나타난다. 조직의 구성원이자 앱 관리자로서 `backstage-cli`로 앱을 만들었더라도
앱은 자동으로 설치되지 않는다. 앱 설정에서 `Install` 메뉴를 보려면 조직의 `Owner` 역할이 있어야 하며,
`Install`을 직접 눌러 애플리케이션을 승인해야 한다.
