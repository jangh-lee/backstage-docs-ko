---
title: AI 모듈
description: Backstage 카탈로그의 AI 스킬 중 리포지터리에 적용되는 것을 찾아 코딩 에이전트에 설치하고, 설치 현황을 보고하며, 세션 시작 훅으로 동기화를 유지하는 실험적 CLI 모듈.
---

AI 모듈(`@backstage/cli-module-ai`)은 실험적 CLI 모듈이다. Backstage 카탈로그의 `AiResource` 스킬 중
현재 작업 중인 리포지터리에 적용되는 것을 찾아 코딩 에이전트에 설치한다. 어떤 스킬이 왜 적용되는지는
`backstage-cli ai resolve`로, 설치는 `backstage-cli ai skills sync`로, 설치된 스킬 확인은
`backstage-cli ai skills status`로 한다. 에이전트 세션을 시작할 때마다 동기화를 유지하려면
`backstage-cli ai hooks install`을 사용한다.

## 설치

이 모듈은 `@backstage/cli-defaults`에 포함되지 않는다. 루트 `package.json`에 추가하면 CLI가 자동으로
찾는다. 루트에 CLI 모듈을 하나라도 설치하면 CLI에 내장된 기본 모듈 폴백이 꺼진다. 따라서
`@backstage/cli-defaults`나 사용하는 개별 모듈도 루트 `package.json`에 함께 선언해야 한다.

```bash title="From your root directory"
yarn add --dev @backstage/cli-defaults @backstage/cli-module-ai
```

## 사전 요건

이 모듈에는 다음이 필요하다.

- [`auth login`](./module-auth.md#auth-login)으로 만든, Backstage 인스턴스에 로그인된 세션.
- AI 모델 모듈이 설치된 카탈로그 백엔드. [카탈로그의 AI](../../ai/ai-in-the-catalog.md)를 참고한다.
- `ai skills sync`에는 Node.js 22.20 이상이 필요하다. `skills`가 요구하기 때문이다. 더 낮은 버전에서는 아무것도 설치하기 전에 명령이 실패하며, `--dry-run`은 어떤 버전에서도 동작한다.
- git `origin` 리모트와 현재 폴더의 카탈로그 컴포넌트, 또는 `--entity` 옵션. [컴포넌트를 찾는 방법](#how-the-component-is-found)을 참고한다.

<a id="how-the-component-is-found"></a>

## 컴포넌트를 찾는 방법

`--entity`가 없으면 명령은 git `origin` 리모트의 리포지터리에서 컴포넌트를 찾는다.

1. 현재 폴더에서 리포지터리 루트까지 올라가며 가장 가까운 `catalog-info.yaml`을 사용한다. 이 파일은 `Component`를 정확히 하나 선언해야 한다. 하나도 없거나 여러 개이면 명령이 실패하고 `--entity`를 지정하라고 안내한다.
2. 그 컴포넌트를 엔티티 참조로 카탈로그에서 가져온다.
3. 카탈로그 엔티티는 같은 파일에서 등록된 것이어야 한다. 엔티티가 스스로 설정할 수 없는 `backstage.io/managed-by-location` 어노테이션이 정확히 `url:<repository URL>/blob/<default branch>/<path of the file in the repository>`이거나, `blob` 대신 `tree`를 쓴 같은 형식이어야 한다. GitLab에서는 `-/blob`과 `-/tree`도 허용한다. 퍼센트 인코딩된 경로와 브랜치 이름은 디코딩한 값으로 비교한다. 기본 브랜치는 `origin/HEAD`에서 읽는다. 설정되어 있지 않으면 `git remote set-head origin --auto`를 실행한다.

어느 단계든 실패하면 어느 단계인지 알려 주는 오류와 함께 명령이 실패하고 `--entity`를 제안한다.

`--entity`를 지정하면 이 조회를 건너뛰고 컴포넌트를 직접 고른다. 엔티티는 Component여야 한다.

## ai resolve

현재 리포지터리에 적용되는 카탈로그 스킬과 그 이유를 보여 준다.

```text
Usage: backstage-cli ai resolve [options]

Options:
  --entity <string>    Component to resolve against (skips the catalog-info.yaml lookup)
  --agent <string>     Target agent, repeatable (default: detected)
  --instance <string>  Name of the instance to use
  --allow-file-sources Allow skills whose source location is a local directory (file:)
  --output <string>    Output format: human (default), json
```

해석된 컴포넌트, 그 소유자와 시스템, 사용자의 그룹과 상위 그룹, 그리고 모든 후보 스킬의 선택 여부와
이유를 출력한다. 스킬 선택을 디버깅할 때 사용한다.

카탈로그의 모든 스킬을 선택됨과 건너뜀으로 나열하므로, 적용되지 않은 스킬도 말없이 빠지지 않고 이유가
설명된다. 컴포넌트에 소유자가 여럿이면 출력에는 첫 번째만 표시하지만, 선택에는 모두 반영된다.

스킬은 선택됨과 건너뜀으로 묶어 각각 이유와 함께 보여 주고, 요약 줄로 출력을 마친다. 터미널에서는
출력에 색이 입혀진다. `NO_COLOR`를 설정하면 색을 끄고, 파이프로 넘긴 출력에는 색이 입혀지지 않는다.

```text
Component:       component:default/payments-service
Owner:           group:default/payments
System:          system:default/checkout
User:            user:default/demo-user
User groups:     -
Ancestor groups: group:default/engineering
Target agents:   claude-code

Selected (3)
  ✔ airesource:default/api-error-handling    dependency of airesource:default/payments-code-shape
  ✔ airesource:default/commenting-standards  owned by group:default/engineering
  ✔ airesource:default/payments-code-shape   owned by group:default/payments

Skipped (1)
  ○ airesource:default/growth-testing        outside the component scope

3 selected, 1 skipped
```

### 예시

```bash
# 가장 가까운 catalog-info.yaml의 컴포넌트를 기준으로 해석
yarn backstage-cli ai resolve

# 기계가 읽을 수 있는 출력
yarn backstage-cli ai resolve --output json
```

`--output json`을 지정하면 같은 결과를 JSON으로 출력한다. `decisions`의 참조는 정규화된 엔티티
참조이고, `ownershipRefs`는 아이덴티티 클레임의 대소문자를 유지한다.

## ai skills sync

적용되는 스킬을 코딩 에이전트에 설치한다.

```text
Usage: backstage-cli ai skills sync [options]

Options:
  --entity <string>    Component to resolve against (skips the catalog-info.yaml lookup)
  --agent <string>     Target agent, repeatable (default: detected)
  --global             Install into the user-level skills directories instead of the project
  --dry-run            Print the pending skills commands without running them
  --instance <string>  Name of the instance to use
  --allow-file-sources Allow skills whose source location is a local directory (file:)
  --verbose            Show the full output of skills while installing
  --hook               Run safely from an agent session start hook
```

적용되는 스킬을 해석하고, 스킬의 트리 URL을 소스로 삼아 스킬마다 `skills add`를 한 번씩 실행한다.

```bash
skills add <skill-tree-url> -a <agent> [-a <agent>...] -y [-g]
```

`--global`이 없으면 스킬을 프로젝트에 설치한다. 모듈은 현재 디렉터리를 포함하는 git 리포지터리의
루트에서 `skills`를 실행하므로 스킬이 하위 디렉터리에 설치되지 않는다. `--entity`를 쓰는 경우처럼
git 리포지터리 밖에서는 현재 디렉터리를 사용한다.

`--global`이 없으면 명령은 `skills-lock.json`을 신뢰하며 설치된 스킬을 소스와 비교하지 않는다. 스킬은
다음 에이전트에 설치된다. 해당 에이전트의 스킬 디렉터리(예: Claude Code의 `.claude/skills`)에 스킬
폴더가 없거나, `skills-lock.json`에 같은 리포지터리, ref, 디렉터리의 항목이 없는 경우(예: 카탈로그에서
ref가 바뀐 뒤)다. 나머지 스킬은 그대로 두고 최신 상태로 보고한다. 따라서 같은 ref에서 리포지터리 안의
스킬이 바뀌어도 갱신되지 않는다. 갱신하려면 그 스킬에 `skills remove`를 실행한 뒤 다시 동기화한다.
`--global`이면 전역 락 파일을 읽지 않으므로 적용되는 모든 스킬을 다시 설치한다. `--dry-run`이면
아무것도 가져오거나 설치하지 않는다.

스킬을 설치하기 전에 명령은 카탈로그의 ref로 해당 스킬을 리포지터리에서 가져와, 소스가 단일 스킬인지
확인한다. 즉 `SKILL.md`가 바로 안에 있고 그 프론트매터에 `name`과 `description`이 있는 디렉터리여야
한다. 둘 중 하나라도 없으면 `skills`가 대신 하위 폴더에서 찾은 스킬을 설치하게 되므로, 명령은 오류를
내고 그 스킬을 건너뛴다. 그런 다음 유효한 스킬을 그 이름으로 하나씩 설치하므로 소스의 다른 것은
설치되지 않는다. 최신 상태인 스킬은 가져오지 않는다. 이 과정에는 `git`과 리포지터리에 대한 네트워크
접근이 필요하다. 가져올 수 없는 스킬은 오류를 내고 건너뛰며, 다른 유효한 스킬은 계속 설치한다.
모듈은 `git`에 토큰을 전달하지 않으므로 비공개 리포지터리는 자격 증명 헬퍼처럼 호스트에 대한 사용자의
git 자격 증명으로 가져온다. GitHub 리포지터리가 HTTPS로 가져오기를 거부하면 모듈은 `skills`처럼
`gh` 로그인으로 클론을 시도하고, 그다음 SSH 키로 SSH를 통해 시도한다. `gh`에도 설치할 때와 같은 토큰
규칙이 적용된다. `SKILL.md`에서 `metadata.internal`로 표시된 스킬은 오류를 내고 건너뛴다.
`skills`는 `INSTALL_INTERNAL_SKILLS`가 `1`이나 `true`로 설정된 경우에만 이런 스킬을 설치하기 때문이다. 이 검사는
`skills`처럼 스킬 안의 심볼릭 링크를 따라가며, 스킬 디렉터리 밖을 가리키는 심볼릭 링크나 장치, 이름
있는 파이프처럼 일반 파일이 아닌 파일에서는 실패한다. `--global`과 `--hook`을 쓸 때도 설치하려는
스킬에 이 검사를 실행한다.

스킬은 검사한 것과 같은 커밋에서 설치하므로, 명령이 실행되는 동안 ref가 움직여도 검사한 것과 다른
내용이 설치될 수 없다. `skills-lock.json`에는 카탈로그의 ref가 그대로 기록된다.

프로젝트에서는 대상 에이전트의 스킬 디렉터리, 프로젝트 안에서 그 위에 있는 디렉터리(예: `.claude`),
`skills-lock.json`, 스킬 폴더 중 하나가 심볼릭 링크이면 아무것도 설치하지 않고 명령이 실패한다. 설치하면
리포지터리 밖의 파일을 삭제하거나 덮어쓸 수 있기 때문이다. 심볼릭 링크를 일반 파일이나 디렉터리로
바꾼다. `--global`에는 적용되지 않는다.

스킬은 `SKILL.md`의 `name`을 딴 폴더에 설치되고, `skills`는 설치된 스킬을 그 이름으로 기록한다.
프로젝트에서는 `skills-lock.json`에, `--global`에서는 자체 락 파일에 기록한다. 적용되는 스킬 둘의
이름이 같으면 뒤의 것이 앞의 것을 대체하게 되므로, 스킬이 서로 다른 스킬 디렉터리를 쓰는 에이전트를
대상으로 하더라도 명령은 아무것도 설치하지 않고 실패한다. 스킬마다 고유한 이름을 지정해 해결한다.

명령은 설치하는 동안 스킬마다 한 줄씩 출력하고 마지막에 요약을 출력한다. `skills`의 출력은
`--verbose`를 지정하지 않으면 표시하지 않는다.

```text
Syncing 2 skill(s) for component:default/payments-service into claude-code
  ✔ api-error-handling
  ✔ payments-code-shape

✔ Installed 2 skill(s) into claude-code, 0 up to date. Start a new agent session to use them.
```

검사나 설치에 실패한 스킬은 표준 오류로 보고한다. 명령은 유효한 스킬을 계속 설치하고, 검사나 설치가
하나라도 실패하면 오류로 종료한다. 적용되는 스킬이 없으면 `skills`를 실행하지 않고 정상 종료한다.

**프로젝트** 드라이 런은 설치가 필요한 스킬만 나열하고, 전역 드라이 런은 전역 락 파일을 읽지 않으므로
적용되는 모든 스킬을 나열한다. 표시되는 `--skill` 값은 자리 표시자다. 이름은 설치 중에 소스를 가져온
뒤에 확정되며, 자리 표시자에 대한 안내는 표준 오류로 출력한다. 프로젝트 드라이 런에서 할 일이 없으면
모든 것이 최신 상태라고 알려 준다.

### 예시

```bash
# 가져오거나 설치하지 않고 실행 예정인 skills 명령 출력
yarn backstage-cli ai skills sync --dry-run

# 특정 에이전트용으로 사용자 수준 디렉터리에 설치
yarn backstage-cli ai skills sync --agent claude-code --agent cursor --global

# git에서 감지하지 않고 특정 컴포넌트용으로 설치
yarn backstage-cli ai skills sync --entity component:default/my-service
```

### 훅 모드

`--hook`은 에이전트의 세션 시작 훅이 실행하도록 만든 옵션이다. Claude Code나 Codex용 훅은
[`ai hooks install`](#ai-hooks-install)로 설정하고, 그 밖의 에이전트는 `backstage-cli ai skills sync --hook`을
직접 실행하도록 설정한다. 이 모드에서 명령은 다음과 같이 동작한다.

- 항상 정상 종료한다. 로그인 누락이나 백엔드에 연결할 수 없는 경우 같은 오류는 표준 오류에 짧은
  메시지로 보고한다.
- 로그인을 시작하지 않는다. 로그인되어 있지 않으면 표준 오류로 `backstage-cli auth login`을 실행하라고
  안내한다.
- `--global` 없이 실행하는 `ai skills sync`와 같은 방식으로 최신 상태가 아닌 스킬만 설치한다. 설치할
  스킬은 `ai skills sync`처럼 가져와서 검사하며, 설치된 스킬의 폴더에 대한 검사도 함께 한다. 검사에
  실패한 스킬은 표준 오류에 메시지를 출력하고 건너뛴다.
- 항상 프로젝트에 설치하며 `--global`과 함께 쓸 수 없다.
- `skills`의 출력을 버리고 표준 출력에는 최대 한 줄만 쓴다. 예를 들면
  `Backstage: installed 2 skill(s) (api-error-handling, payments-code-shape), 1 up to date.`처럼
  쓴다. 에이전트가 세션 시작 훅의 출력을 세션 컨텍스트에 추가하기 때문이다. 설치한 스킬이 없으면
  아무것도 출력하지 않는다.
- Claude Code만 대상 에이전트이면 요약을 JSON으로 출력한다. `hookSpecificOutput` 객체의
  `additionalContext`에 요약 줄이, `reloadSkills`에 `true`가 설정되어, Claude Code가 설치된 스킬을
  다음 세션이 아니라 같은 세션에서 로드한다. 다른 에이전트에는 일반 텍스트 한 줄을 출력한다.

에이전트는 너무 오래 실행되는 훅을 중단한다. `ai hooks install`이 쓰는 훅의 타임아웃은 120초다. 처음에
대량으로 설치하면 더 오래 걸릴 수 있으므로, 훅에 의존하기 전에 `ai skills sync`를 수동으로 한 번
실행한다.

## ai skills status

적용되는 스킬 중 프로젝트에 설치된 것을 보여 준다.

```text
Usage: backstage-cli ai skills status [options]

Options:
  --entity <string>    Component to resolve against (skips the catalog-info.yaml lookup)
  --agent <string>     Target agent, repeatable (default: detected)
  --instance <string>  Name of the instance to use
  --allow-file-sources Allow skills whose source location is a local directory (file:)
  --check              Exit with an error when any skill is not installed for every target agent
```

`ai skills sync`처럼 적용되는 스킬을 해석하고, 이를 `skills-lock.json` 및 각 대상 에이전트의 스킬
디렉터리와 비교한다. 아무것도 변경하지 않고 스킬을 가져오지도 않으므로, 설치한 뒤 리포지터리가 바뀐
스킬도 여전히 설치된 것으로 표시된다. 프로젝트 설치만 보고하며, `ai skills sync --global`로 설치한
스킬은 대상이 아니다. 적용되지 않는 스킬은 `ai skills sync`처럼 이유와 함께 표준 오류로 보고한다.

`--check`를 쓰면 어떤 스킬이 모든 대상 에이전트에 설치되어 있지 않을 때 명령이 실패하고, 빠진 스킬의
이름을 알려 준다. 적용되는 스킬이 없거나 모두 건너뛴 경우에는 `--check`가 통과한다. 이때 명령은 표준
출력에 `No applicable skills.`를 출력하고, 건너뛴 스킬마다 이유를 표준 오류로 출력한다. 코딩 에이전트를
감지할 수 없어 `--agent`를 명시적으로 지정해야 하는 스크립트나 CI에서 `--check`를 사용한다.

```bash
# 대상 에이전트에 스킬이 없으면 실패
yarn backstage-cli ai skills status --agent claude-code --check
```

```text
Skill status for component:default/payments-service (claude-code)
  ✔ api-error-handling   installed
  ✖ payments-code-shape  missing (claude-code)

1 installed, 1 missing. Run "ai skills sync" to install them.
```

## ai hooks install

코딩 에이전트로 세션을 시작하거나 재개할 때마다 `ai skills sync --hook`을 실행하는 세션 시작 훅을
설치한다. 이 명령은 POSIX 플랫폼만 지원하며, Windows에서는 `--dry-run`을 써도 오류로 실패한다.

```text
Usage: backstage-cli ai hooks install [options]

Options:
  --agent <string>     Agent to install the hook for, repeatable (required)
  --instance <string>  Name of the instance the hook uses
  --allow-file-sources Let the hook install skills whose source location is a local directory (file:)
  --dry-run            Print the resulting hook files without writing them
  --verbose            Print the full resulting hook files (dry run only)
```

드라이 런은 쓸 파일, 추가할 명령 하나, 파일에서 그대로 유지되는 최상위 설정의 개수를 출력한다. 추적되는
파일을 거부하는 것까지 실제 실행과 같은 검증을 하지만, 아무것도 쓰지 않고 `.git/info/exclude` 목록을
확인하거나 갱신하지도 않는다. 결과 파일 전체도 출력하려면 `--verbose`를 지정한다.

```text
Would write /path/to/repo/.claude/settings.local.json (claude-code, 4 top-level settings kept)
  SessionStart ✔ backstage-cli ai skills sync --hook --agent claude-code
```

이 명령은 Git 리포지터리 안에서 실행해야 하며 훅을 리포지터리 루트에 쓴다. 다른 곳에서는 오류로
실패한다. 연결된 `git worktree`에서는 Claude Code가 메인 체크아웃에서 개인 설정을 읽으므로 훅도
그곳에 쓴다. Codex의 훅은 워킹 트리 자체의 리포지터리 루트에 쓴다.

| 에이전트      | 파일                          | 비고                                                                      |
| ------------- | ----------------------------- | ------------------------------------------------------------------------- |
| `claude-code` | `.claude/settings.local.json` | Claude Code가 팀과 공유하지 않는 개인 파일이다. |
| `codex`       | `.codex/hooks.json`           | Codex는 훅을 실행하기 전에 `/hooks`로 검토하고 신뢰하도록 요청한다. |

두 파일 모두 커밋하지 않는 것이 좋다. 훅에 사용자 컴퓨터에 한정된 경로가 들어 있기 때문이다. git이
아직 해당 파일을 무시하지 않으면 명령이 파일을 리포지터리의 `.git/info/exclude`에 추가하고 그 사실을
알려, 훅이 실수로 커밋되지 않게 한다. `.gitignore`는 변경하지 않는다. Claude Code는 자신이
`settings.local.json`을 쓸 때만 이 파일을 전역 git 제외 목록에 추가한다. git이 이미 파일을 추적하고
있거나(공유하는 `.codex/hooks.json`이 그럴 수 있다), git이 없거나 리포지터리를 쓸 수 없는 경우처럼
확인 자체를 실행할 수 없으면, 명령은 아무것도 쓰지 않고 실패한다.

리포지터리 안의 에이전트 디렉터리(예: `.claude`, `.codex`)가 심볼릭 링크이거나 리포지터리 밖으로
해석되는 경우에도 명령은 아무것도 쓰지 않고 실패한다. git은 심볼릭 링크로 연결된 디렉터리 뒤의 파일이
추적되지 않는다는 것을 알 수 없기 때문이다. 심볼릭 링크를 일반 디렉터리로 바꾼다.

다른 에이전트는 `hooks are not supported for <agent> yet` 오류로 실패하며, 이 경우 어떤 에이전트에도
아무것도 쓰지 않는다. Cursor는 프로젝트 훅을 커밋해 팀 안에서 공유하도록 만들어졌으므로 지원하지
않는다.

`--instance`에는 영문자, 숫자, `.`, `_`, `-`를 쓸 수 있으며 `-`로 시작할 수 없다.

훅 항목의 타임아웃은 120초이고, 이 시간이 지나면 에이전트가 훅을 중단한다. 훅은 `ai hooks install`을
실행한 것과 같은 Node.js와 CLI 바이너리를 절대 경로로 실행하며, `ai skills sync --hook --agent <agent>`와
지정한 `--instance`를 함께 전달한다. 경로가 사용자 컴퓨터에 한정되므로 이 파일은 커밋하지 않는다.
프로젝트의 `node_modules`를 옮기거나 Node.js 버전을 바꾸거나 CLI 위치를 바꾸면 `ai hooks install`을
다시 실행한다. 명령을 다시 실행하면 자신의 항목만 교체하고 다른 설정과 훅은 모두 유지한다. 설정 파일은
들여쓰기 두 칸의 JSON으로 다시 쓴다. 기존 파일이 유효한 JSON이 아니거나 예상한 형태가 아니면 아무것도
쓰지 않고 실패한다. 여러 에이전트를 설치하다가 중간에 쓰기에 실패하면 오류의 `Already installed:`에
설치된 에이전트 이름이 나온다. 명령을 다시 실행해 나머지를 마친다.

훅을 제거하려면 파일에서 명령에 `ai skills sync --hook --agent <agent>`가 들어 있는 항목을 삭제한다.
에이전트는 `claude-code`나 `codex`다.

### 예시

```bash
# 쓸 내용 미리 보기
yarn backstage-cli ai hooks install --agent claude-code --dry-run

# 이름을 지정한 인스턴스로 Claude Code용 훅 설치
yarn backstage-cli ai hooks install --agent claude-code --instance production
```

:::caution

세션 시작 훅은 카탈로그가 선택한 스킬을 매 세션 시작 때 확인 없이 설치한다.
[보안 고려 사항](#security-considerations)의 내용은 명령을 직접 실행할 때만이 아니라 매 세션마다
적용된다. 먼저 `ai resolve`로 선택 결과를 검토하고, 신뢰하는 카탈로그에만 훅을 설치한다.

:::

<a id="local-skill-sources"></a>

## 로컬 스킬 소스

스킬은 Git 리포지터리 대신 `file:<absolute path>` 형식의 소스 위치로 사용자 컴퓨터의 디렉터리를 가리킬
수 있다. 스킬을 먼저 발행하지 않고도 작성하고 테스트하거나 데모를 실행할 수 있다.

```yaml
metadata:
  annotations:
    backstage.io/source-location: file:/home/me/skills/my-skill
```

로컬 소스는 기본적으로 꺼져 있다. 카탈로그 엔티티를 등록할 수 있는 사람이면 누구나 이 어노테이션을 설정할
수 있고, 경로가 사용자 자신의 컴퓨터를 가리키기 때문이다. 사용하려면 `ai resolve`, `ai skills sync`,
`ai skills status`, `ai hooks install`에 `--allow-file-sources`를 지정한다. `ai hooks install`은 이
플래그를 훅 명령에 추가한다. 플래그가 없으면 `ai resolve`는 이 스킬을
`file sources are disabled; pass --allow-file-sources`라는 이유와 함께 건너뜀으로 보고한다.

플래그를 지정하면 경로는 절대 경로여야 하고, 존재해야 하며, 디렉터리여야 하고, `SKILL.md`가 바로 안에
있어야 한다. 끝의 슬래시와 `file:///absolute/path` 형식도 허용하며, `%20` 같은 퍼센트 인코딩 문자는 두
형식 모두에서 디코딩한다. 심볼릭 링크는 실제 경로로 해석하고, `skills add`는 이 경로를 받는다. 디렉터리를
공유하는 스킬은 한 번만 설치한다. `skills-lock.json`에 같은 디렉터리에서 설치한 것으로 기록되어 있고
그 폴더가 있으면 로컬 스킬을 건너뛰므로, 스킬을 수정해도 반영되지 않는다. 다시 설치하려면 그 스킬에
`skills remove`를 실행한 뒤 `--allow-file-sources`로 다시 동기화한다.

:::caution

`skills`는 `.env` 같은 숨김 파일을 포함해 스킬 디렉터리 전체를(`.git`, `__pycache__`,
`metadata.json`만 제외한다) 프로젝트의 `.agents/skills/<name>`이나 `.claude/skills/<name>`에 복사하며
심볼릭 링크도 따라간다. 따라서 스킬 디렉터리에 있는 `.env` 파일이나 개인 키로 연결된 심볼릭 링크가
리포지터리 트리에 들어가 에이전트가 읽을 수 있고 커밋될 수도 있다. 스킬 디렉터리에는 시크릿을 두지 않고,
설치된 스킬 디렉터리를 `.gitignore`에 추가한다. `ai skills sync`는 디렉터리 밖을 가리키는 심볼릭
링크가 있는 스킬에서 실패하지만, 시크릿이 있는지는 찾지 않는다.

어떤 디렉터리를 설치할지도 카탈로그가 정한다. 카탈로그 항목이 가리키는 경로를 직접 통제하는 컴퓨터에서만
`--allow-file-sources`를 사용한다.

:::

<a id="how-skills-are-selected"></a>

## 스킬 선택 방식

다음 조건을 모두 만족하면 스킬이 선택된다.

1. **범위:** 스킬이 컴포넌트의 시스템에 `partOf`이거나, 컴포넌트의 소유자, 사용자의 그룹, 이 둘의 상위 그룹 중 하나 또는 사용자 본인이 `ownedBy`로 소유한다.
2. **에이전트:** 스킬의 `spec.agents`가 없거나 비어 있거나, 대상 에이전트를 하나 이상 포함한다.
3. **설치 가능:** 스킬에 `backstage.io/source-location` 어노테이션이 있고, 그 값이 `url:<git tree URL>` 형식이거나 `--allow-file-sources`와 함께 쓴 `file:<absolute path>` 형식이며 URL이 올바르다. `file:` 소스는 디렉터리에 `SKILL.md`가 있어야 한다. `ai resolve`와 `ai skills status`는 `url:` 소스를 원격으로 가져오거나 검사하지 않는다. `ai skills sync`는 스킬을 설치하기 전에 가져와 `SKILL.md`를 검사한다. [스킬을 설치 가능하게 만들기](../../ai/ai-in-the-catalog.md#making-skills-installable)를 참고한다.

검사에 실패한 스킬은 이유와 함께 건너뜀으로 보고한다. 스킬 `AiResource`가 아닌 엔티티는 `not a
skill`이라는 이유로 건너뜀으로 보고한다.

모듈은 선택된 모든 스킬에서 `dependsOn` 관계를 따라가 참조된 스킬을 전이적으로 추가한다. 의존 스킬은
범위 조건에 맞지 않아도 추가되지만, 에이전트와 설치 가능 검사는 여전히 적용된다.

선택된 스킬은 스킬의 소스 위치를 사용하는 자체 `skills add` 호출로 각각 설치된다. 따라서 선택된 스킬이
여럿인 리포지터리는 스킬마다 한 번씩 가져온다. 소스 위치가 같은 스킬은 한 번만 설치한다.

<a id="security-considerations"></a>

## 보안 고려 사항

`ai skills sync`는 확인을 묻지 않고 스킬을 설치한다. 스킬은 코딩 에이전트가 따르는 지침이므로 카탈로그를
스킬의 신뢰할 수 있는 출처로 취급한다.

- 여러 팀의 상위 그룹처럼 널리 공유되는 그룹이 소유하거나 시스템에 `partOf`인 `AiResource`를 등록할 수 있는 사람은 누구나, 이 명령을 실행하는 해당 사용자 모두에게 그 스킬을 설치되게 할 수 있다.
- 소유권과 시스템 소속은 카탈로그에 선언된 것이며 스킬의 소스 리포지터리와 대조해 검증하지 않는다.
- 동기화하기 전에 `ai resolve`나 `ai skills sync --dry-run`으로 설치될 내용을 검토한다.
- 카탈로그 로케이션 허용 목록과 권한 등으로 카탈로그 로케이션과 엔티티를 등록할 수 있는 사람을 통제한다.

## 에이전트 ID

모듈은 `--agent`와 `AiResource` 엔티티의 `spec.agents` 값에 `claude-code`, `codex`, `cursor` 같은
`skills` 에이전트 ID를 사용한다.

`--agent`를 지정하지 않으면 모듈은 에이전트 제공사가 문서화한 환경 변수로 현재 에이전트를 감지한다.

- Claude Code는 `CLAUDECODE`
- Cursor는 `CURSOR_AGENT`

변수는 `1`로 설정되어 있을 때만 존재하는 것으로 본다.

Codex는 문서화된 변수를 설정하지 않으므로 `--agent codex`를 지정한다. 에이전트를 감지하지 못하면
명령이 실패하고 `--agent`를 지정하라고 안내한다.

## 오류

- 로그인하지 않았거나 토큰이 거부되면 `backstage-cli auth login`을 안내하는 메시지와 함께 명령이 실패한다.
- git 리모트가 없거나 `catalog-info.yaml`이 없거나, 컴포넌트가 기본 브랜치의 그 파일에서 등록되지 않았으면 `--entity`를 제안하는 메시지와 함께 명령이 실패한다.
- `skills add`가 0이 아닌 코드로 종료하면 명령은 어떤 스킬이 실패했는지 보고하고, 나머지 스킬을 계속 처리한 뒤 마지막에 0이 아닌 코드로 종료한다.

## 지원하는 `skills` 버전

이 모듈은 `skills`를 1.7.0 버전으로 고정하고 자체 의존성에서 실행하므로, 명령을 실행할 때 `skills`
패키지 자체를 내려받지 않는다. 모듈은 `skills add` 명령이 GitHub와 GitLab 트리 URL을 파싱하는 방식과
`-a`, `--skill`, `-y`, `-g` 플래그에 의존한다. 다른 버전은 지원하지 않는다.

### 텔레메트리

`skills`는 소스 리포지터리 경로, 스킬 이름, 대상 에이전트가 포함될 수 있는 익명 사용 텔레메트리를
보고할 수 있다. 비공개 리포지터리의 세부 정보가 포함되지 않도록 모듈은 기본적으로
`DISABLE_TELEMETRY=1`로 `skills`를 실행한다. 환경에 이미 `DISABLE_TELEMETRY`를 설정했다면 그 값을
사용한다. 텔레메트리를 켜려면 `DISABLE_TELEMETRY`를 빈 문자열로 설정한다.

### GitHub Enterprise

`skills`는 `GH_HOST` 환경 변수가 호스트와 일치할 때만 GitHub Enterprise 호스트의 트리 URL을 인식한다.
이런 소스에는 모듈이 해당 호출 한 번에 한해서만 `GH_HOST`를 설정한다. 사용자 자신의 `GH_HOST`가 그
호스트가 아니라면 호출에는 `GITHUB_TOKEN`, `GH_TOKEN`, `GH_ENTERPRISE_TOKEN`,
`GITHUB_ENTERPRISE_TOKEN`을 전달하지 않으므로, 카탈로그의 소스 위치가 사용자의 토큰을 다른 호스트로
보낼 수 없다. 이후 `skills`는 해당 호스트에 대한 사용자의 git 자격 증명과 `gh` 로그인을 사용한다.

<a id="github-enterprise-and-gitlab-hosts"></a>

## GitHub Enterprise와 GitLab 호스트

github.com이 아닌 호스트의 소스 위치는 `/-/tree/` 형식이면 GitLab URL로, 아니면 GitHub Enterprise
URL로 해석한다. URL이 두 형식을 모두 만족할 수도 있다. 예를 들어 이름이 `-`인 폴더 아래 `tree`라는
하위 폴더에 있는 GitHub Enterprise 스킬이 그렇다. 이런 URL을 해석할 때 모듈은 호스트에 관해 아는 정보를
사용한다.

- github.com과 `GH_HOST` 환경 변수의 호스트는 GitHub 호스트다. `skills`가 이 호스트의 트리 URL을 GitHub URL로 읽기 때문이다.
- gitlab.com은 GitLab 호스트다.
- 리포지터리 루트의 `app-config.yaml`과 `app-config.local.yaml` 파일에 있는 `integrations.github`와 `integrations.gitlab` 항목의 호스트는 각각 GitHub 호스트와 GitLab 호스트다. 둘 다에 나열된 호스트는 알 수 없는 호스트로 취급한다.

알 수 없는 호스트에서 소스 위치를 두 형식 모두로 읽을 수 있는 스킬은 건너뛰며, 이유로 호스트를
통합에 추가하거나 `GH_HOST`를 설정하라고 안내한다. 알려진 GitLab 호스트의 소스 위치는 `/-/tree/`
형식이어야 한다.

`skills`는 `github.com/<owner>/<repo>`를 포함하는 모든 URL을 GitHub URL로 읽으므로, github.com이 아닌
호스트의 소스 위치가 이를 포함하면 건너뛴다. GitHub Enterprise 호스트에서는 호스트 이름이나 리포지터리에서
일치하는 경우만 인정한다.

## 제한 사항

- 이전에 동기화한 스킬은 더 이상 적용되지 않아도 제거되지 않는다. 제거하려면 `skills remove`를 사용한다.
- 설치된 스킬을 소스와 비교하지 않으므로, 같은 ref에서 바뀐 스킬은 제거한 뒤 다시 동기화하기 전까지 갱신되지 않는다.
- 동기화에는 잠금이 없다. 세션 시작 훅과 `ai skills sync`처럼 한 프로젝트에서 동기화 두 개가 동시에 실행되면 같은 폴더에 설치하고 `skills-lock.json`을 동시에 쓸 수 있으며, 그중 하나가 실패하거나 스킬이 반쯤 설치된 채로 남을 수 있다. `ai skills sync`를 다시 실행해 복구한다.
- `file:` 소스의 스킬은 디렉터리에서 설치하는데, 이 디렉터리는 검사한 뒤 다시 읽는다. 따라서 검사와 설치 사이에 디렉터리가 바뀌면 검사하지 않은 내용이 설치된다.
- 규칙(rules)은 처리하지 않는다. 스킬만 설치한다.
- 소스 위치는 `https:`를 써야 한다. 일반 `http:` 소스 위치의 스킬은 전송 중에 변조될 수 있으므로 건너뛴다.
- `/`가 들어 있는 ref는 트리 URL의 경로와 구분할 수 없으므로 `tree` 뒤의 첫 구간을 ref로 읽는다. `.../tree/release/1.x/skills/a` 같은 소스 위치는 `release/1.x`가 아니라 ref `release`로 읽힌다. 소스 위치에는 슬래시가 없는 ref를 쓴다. `release%2F1.x`처럼 인코딩된 슬래시가 들어 있는 ref는 건너뛴다.
- 포트가 있는 GitHub Enterprise 호스트의 스킬, 그리고 ref나 경로에 `#`, `?`, `\`가 들어 있는 스킬은 건너뛴다.
- GitLab `/-/` 형식이 아닌 소스 위치는 `/tree/` 앞의 경로가 정확히 `owner/repo`여야 한다. 중첩 그룹의 GitLab 소스에는 `/-/tree/` 형식이 필요하다. 두 형식 모두로 읽을 수 있는 URL은 [GitHub Enterprise와 GitLab 호스트](#github-enterprise-and-gitlab-hosts)를 참고한다.
