---
title: 인증 모듈
description: Backstage 인스턴스에 인증하는 CLI 명령.
---

인증 모듈(`@backstage/cli-module-auth`)은 CLI가 Backstage 인스턴스에 인증하는 명령을 제공한다.
PKCE를 적용한 OAuth 2.0으로 액세스 토큰을 받고, 이 토큰을 [actions](./module-actions.md) 같은
다른 CLI 명령이 사용한다.

## 사전 요건

연결하려는 Backstage 인스턴스에서 CLI 인증 지원이 활성화되어 있어야 한다. CLI는 인스턴스의
잘 알려진 엔드포인트 `/api/auth/.well-known/oauth-client/cli.json`에서 OAuth 클라이언트
메타데이터를 가져와 이를 확인한다.

<a id="instance-names"></a>

## 인스턴스 이름

인증한 Backstage 인스턴스는 직접 정한 이름으로 저장된다. 이 이름은 다른 명령에서 인스턴스를
가리키는 짧은 레이블이다(예: `--instance production`). 로그인할 때 이름을 지정하지 않으면
CLI가 백엔드 URL의 호스트 이름(예: `backstage.example.com`)에서 이름을 만든다.

## auth login

CLI를 Backstage 인스턴스에 로그인한다. OAuth 인가 흐름이 시작되어 브라우저가 열리고, 인증을
마치면 발급된 자격 증명을 로컬에 저장한다.

```text
Usage: backstage-cli auth login [options]

Log in the CLI to a Backstage instance

Options:
  --backendUrl <url>   Backend base URL
  --noBrowser          Do not open browser automatically
  --instance <name>    A short name for this instance, used to refer to it in
                       other auth commands. Defaults to the backend URL hostname.
```

플래그 없이 실행하면 대화형으로 묻는다. 로컬 `app-config.yaml` 파일을 검색해 백엔드 URL을
찾고, 그중 하나를 고르거나 URL을 직접 입력할 수 있으며, URL 호스트에서 인스턴스 이름을 만든다.

`--noBrowser`를 지정하면 인가 URL을 터미널에 출력하므로 직접 열면 된다.

### 예시

대화형으로 로그인한다.

```bash
yarn backstage-cli auth login
```

특정 백엔드 URL에 로그인한다.

```bash
yarn backstage-cli auth login --backendUrl https://backstage.example.com
```

로그인하면서 나중에 참조할 인스턴스 이름을 정한다.

```bash
yarn backstage-cli auth login --backendUrl https://backstage.example.com --instance production
```

브라우저를 자동으로 열지 않고 로그인한다.

```bash
yarn backstage-cli auth login --backendUrl https://backstage.example.com --noBrowser
```

## auth logout

Backstage 인스턴스에서 로그아웃하고 저장된 자격 증명을 지운다. 서버에서 리프레시 토큰을 폐기하고
(최선을 다해 시도한다) 로컬 저장소에서 토큰과 인스턴스 메타데이터를 모두 제거한다.

```text
Usage: backstage-cli auth logout [options]

Log out the CLI and clear stored credentials

Options:
  --instance <name>    Name of the instance to log out
```

`--instance`를 지정하지 않으면 대화형 프롬프트에서 인증된 인스턴스 목록 중 하나를 고른다.

### 예시

특정 인스턴스에서 로그아웃한다.

```bash
yarn backstage-cli auth logout --instance production
```

대화형으로 로그아웃한다.

```bash
yarn backstage-cli auth logout
```

## auth show

인증된 인스턴스의 상세 정보를 보여 준다. 현재 사용자 아이덴티티와 소유권 엔티티 참조도 포함한다.

```text
Usage: backstage-cli auth show [options]

Show details of an authenticated instance

Options:
  --instance <name>    Name of the instance to show
```

이 명령은 인스턴스의 `/api/auth/v1/userinfo` 엔드포인트에서 사용자 정보를 가져오고, 필요하면
액세스 토큰을 갱신한다.

### 예시

기본 인스턴스의 상세 정보를 본다.

```bash
yarn backstage-cli auth show
```

이름을 지정한 인스턴스의 상세 정보를 본다.

```bash
yarn backstage-cli auth show --instance production
```

## auth list

인증된 인스턴스를 모두 나열한다. 선택된 기본 인스턴스에는 별표(`*`)가 붙는다.

```text
Usage: backstage-cli auth list

List authenticated instances
```

### 예시

```bash
yarn backstage-cli auth list
```

출력 예시:

```text
* production - https://backstage.example.com
  staging - https://backstage-staging.example.com
```

## auth print-token

액세스 토큰을 표준 출력에 출력한다. 토큰이 만료되었거나 곧 만료되면 출력하기 전에 자동으로
갱신한다. 스크립트와 파이프라인에서 유용하다.

```text
Usage: backstage-cli auth print-token [options]

Print an access token to stdout (auto-refresh if needed)

Options:
  --instance <name>    Name of the instance to use
```

### 예시

기본 인스턴스의 액세스 토큰을 출력한다.

```bash
yarn backstage-cli auth print-token
```

curl 명령에서 토큰을 사용한다.

```bash
curl -H "Authorization: Bearer $(yarn backstage-cli auth print-token)" \
  https://backstage.example.com/api/catalog/entities
```

이름을 지정한 인스턴스의 토큰을 출력한다.

```bash
yarn backstage-cli auth print-token --instance staging
```

## auth select

기본 인스턴스를 선택한다. 다른 인증 명령은 `--instance` 플래그가 없으면 기본 인스턴스를 사용한다.

```text
Usage: backstage-cli auth select [options]

Select the default instance

Options:
  --instance <name>    Name of the instance to select
```

`--instance`를 지정하지 않으면 대화형 프롬프트에서 인증된 인스턴스 목록 중 하나를 고른다.

### 예시

특정 인스턴스를 기본으로 선택한다.

```bash
yarn backstage-cli auth select --instance production
```

대화형으로 선택한다.

```bash
yarn backstage-cli auth select
```

## 인스턴스 저장소

인증 상태는 두 곳에 저장된다.

- **인스턴스 메타데이터**는 `~/.config/backstage-cli/auth-instances.yaml` YAML 파일에 저장된다
  (플랫폼에 맞게 XDG 설정 디렉터리를 쓰는 동등한 경로일 수 있다). 이 파일에는 인스턴스 이름,
  백엔드 URL, 토큰 만료 시각, 선택된 인스턴스가 들어 있다.
- **토큰**(액세스 토큰과 리프레시 토큰)은 YAML 파일과 별도로 시스템 시크릿 저장소에 저장된다.
