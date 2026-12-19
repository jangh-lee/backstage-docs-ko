---
title: 액션 모듈
description: Backstage 액션을 찾고 실행하는 CLI 명령.
---

액션 모듈(`@backstage/cli-module-actions`)을 쓰면 Backstage UI를 거치지 않고 명령줄에서
Backstage 액션을 찾고 실행할 수 있다.

Backstage 플러그인이 노출할 수 있는 액션 목록은 [잘 알려진 액션](../../ai/well-known-actions.md) 문서를 참고한다.

## 사전 요건

액션 명령을 사용하기 전에 [`auth login`](./module-auth.md#auth-login)으로 Backstage 인스턴스에
인증해야 한다. 액션 명령은 저장된 자격 증명으로 백엔드와 통신한다.

모든 액션 명령은 기본적으로 선택된 인스턴스를 대상으로 동작한다. 인증된 인스턴스가 여러 개라면
`--instance` 플래그에 인스턴스 이름을 지정해 특정 인스턴스를 대상으로 한다. 인스턴스 이름이
동작하는 방식은 [인스턴스 이름](./module-auth.md#instance-names)을 참고한다.

## 플러그인 소스

액션 모듈은 어떤 백엔드 플러그인에서 액션을 찾을지 알아야 한다. 이를 **플러그인 소스**라고 하며,
인증된 인스턴스의 메타데이터로 저장된다. 액션을 나열하거나 실행하기 전에 `actions sources`
명령으로 플러그인 소스를 관리한다.

## actions list

설정된 모든 플러그인 소스에서 사용할 수 있는 액션을 나열한다.

```text
Usage: backstage-cli actions list [options]

List available actions from configured plugin sources

Options:
  --instance <name>    Instance name to use (defaults to the selected instance)
```

설정된 플러그인 소스가 없으면 `actions sources add`로 소스를 추가하라는 안내를 출력한다.

### 예시

사용할 수 있는 모든 액션을 나열한다.

```bash
yarn backstage-cli actions list
```

이름을 지정한 인스턴스의 액션을 나열한다.

```bash
yarn backstage-cli actions list --instance production
```

## actions execute

액션을 실행한다. 액션 ID는 `<pluginId>:<actionName>` 형식이다.

```text
Usage: backstage-cli actions execute [options] <action-id>

Execute an action

Options:
  --instance <name>    Instance name to use (defaults to the selected instance)
```

이 명령은 `--instance` 플래그 외에도 액션의 입력 JSON Schema에서 플래그를 동적으로 생성한다.
스키마의 각 프로퍼티는 타입이 자동으로 매핑된 CLI 플래그가 된다.

- `string` 프로퍼티는 `String` 플래그가 된다
- `number`와 `integer` 프로퍼티는 `Number` 플래그가 된다
- `boolean` 프로퍼티는 `Boolean` 플래그가 된다
- 복합 타입(객체, 배열, 유니언)은 JSON 입력을 받는 `String` 플래그가 된다

액션 ID와 함께 `--help`를 쓰면 해당 액션에서 사용할 수 있는 전체 플래그를 렌더링된 설명과 함께 볼 수 있다.

### 예시

동적으로 생성된 플래그를 포함해 특정 액션의 도움말을 본다.

```bash
yarn backstage-cli actions execute my-plugin:my-action --help
```

플래그를 지정해 액션을 실행한다.

```bash
yarn backstage-cli actions execute my-plugin:create-resource --name my-resource --count 3
```

복합 입력을 JSON 문자열로 전달한다.

```bash
yarn backstage-cli actions execute my-plugin:configure --options '{"timeout": 30, "retries": 3}'
```

## actions sources add

액션을 찾을 플러그인 소스를 하나 이상 추가한다. 플러그인 소스는 인증된 인스턴스의 메타데이터로 저장된다.

```text
Usage: backstage-cli actions sources add <plugin-ids...>

Add a plugin source for action discovery
```

이미 설정된 플러그인 소스는 경고를 출력하고 건너뛴다.

### 예시

플러그인 소스 하나를 추가한다.

```bash
yarn backstage-cli actions sources add scaffolder
```

플러그인 소스 여러 개를 한 번에 추가한다.

```bash
yarn backstage-cli actions sources add scaffolder catalog
```

## actions sources list

현재 인스턴스에 설정된 모든 플러그인 소스를 나열한다.

```text
Usage: backstage-cli actions sources list

List configured plugin sources
```

### 예시

```bash
yarn backstage-cli actions sources list
```

## actions sources remove

현재 인스턴스에서 플러그인 소스를 하나 이상 제거한다.

```text
Usage: backstage-cli actions sources remove <plugin-ids...>

Remove a plugin source
```

설정되지 않은 플러그인 소스는 경고를 출력하고 건너뛴다.

### 예시

플러그인 소스 하나를 제거한다.

```bash
yarn backstage-cli actions sources remove scaffolder
```

플러그인 소스 여러 개를 한 번에 제거한다.

```bash
yarn backstage-cli actions sources remove scaffolder catalog
```

## 워크플로 예시

일반적인 워크플로는 다음과 같다.

```bash
# 1. Backstage 인스턴스에 로그인
yarn backstage-cli auth login --backendUrl https://backstage.example.com

# 2. 액션을 찾을 플러그인 소스 추가
yarn backstage-cli actions sources add scaffolder

# 3. 사용할 수 있는 액션 나열
yarn backstage-cli actions list

# 4. 특정 액션의 도움말 확인
yarn backstage-cli actions execute scaffolder:create-component --help

# 5. 액션 실행
yarn backstage-cli actions execute scaffolder:create-component --name my-service --owner team-a
```
