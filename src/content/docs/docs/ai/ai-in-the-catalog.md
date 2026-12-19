---
title: 소프트웨어 카탈로그의 AI
description: AiResource 엔티티, MCP 서버 API, 그 관계를 포함해 Backstage 소프트웨어 카탈로그에서 AI 관련 리소스를 모델링하는 방법.
---

Backstage에는 다른 소프트웨어 컴포넌트와 함께 AI 관련 리소스를 모델링하기 위한 카탈로그 엔티티 유형이 있다. AI 스킬, 거버넌스 규칙, MCP 서버의 소유권, 라이프사이클, 관계를 카탈로그의 나머지 항목과 같은 방식으로 추적할 수 있다.

이 페이지에서 설명하는 모든 엔티티는 `name`, `description`, `tags`, `annotations`, `labels` 같은 표준 [메타데이터 필드](../features/software-catalog/descriptor-format.md#common-to-all-kinds-the-metadata)를 사용한다.

## 설치

`AiResource` 엔티티 `kind`와 `mcp-server` API 유형은 모두 `@backstage/plugin-catalog-backend-module-ai-model` 모듈이 제공한다. 백엔드에 추가한다.

```bash title="From your root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-ai-model
```

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
// ...
backend.add(import('@backstage/plugin-catalog-backend-module-ai-model'));
// ...
backend.start();
```

<a id="airesource-entity-kind"></a>

## AiResource 엔티티 kind

`AiResource` 엔티티 `kind`는 스킬과 거버넌스 규칙처럼 AI 코딩 도구가 사용하는 맥락 정보와, 이를 패키징하고 배포하는 데 쓰는 플러그인과 마켓플레이스를 나타낸다. `spec.type` 필드에 따라 사용할 수 있는 추가 스펙 필드가 정해진다.

### 스킬

스킬은 AI 코딩 도구를 위한 재사용 가능한 맥락 지식이다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: AiResource
metadata:
  name: frontend-design
  description: Skill for creating production-grade frontend interfaces
spec:
  type: skill
  lifecycle: production
  owner: ai-platform-team
  system: ai-tooling
  disciplines:
    - web
  categories:
    - framework
  agents:
    - claude-code
  dependsOn:
    - airesource:default/base-coding-standards
  allowedTools: Read Edit Bash(git:*)
  license: Apache-2.0
  compatibility: Node.js 20+, macOS/Linux
```

스킬 전용 필드:

- `disciplines`(선택): 스킬이 적용되는 분야 목록. 예: `web`, `backend`.
- `categories`(선택): 스킬을 정리하기 위한 카테고리 목록.
- `agents`(선택): 스킬이 대상으로 하는 AI 에이전트 목록.
- `dependsOn`(선택): 이 스킬이 의존하는 다른 `AiResource` 엔티티 참조.
- `allowedTools`(선택): [Agent Skills 사양](https://agentskills.io)에 정의된 대로, 스킬이 사전 승인을 받아 사용할 수 있는 도구를 공백으로 구분한 목록. 예: `Read Edit Bash(git:*)`.
- `license`(선택): `MIT`나 `Apache-2.0` 같은 [SPDX 라이선스 식별자](https://spdx.org/licenses/), 또는 스킬 콘텐츠의 자유 형식 라이선스.
- `compatibility`(선택): 필요한 제품, 시스템 패키지, 네트워크 접근 등 스킬이 요구하는 환경. 최대 500자.

### 규칙

규칙은 AI 코딩 도구에 대한 제약과 거버넌스 정책을 정의한다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: AiResource
metadata:
  name: no-direct-db-access
  description: Prevent AI tools from generating direct database queries
spec:
  type: rule
  lifecycle: production
  owner: platform-team
  category: security
  rationale: All database access must go through the service layer to maintain audit trails
  disciplines:
    - backend
```

규칙 전용 필드:

- `category`(필수): 규칙의 카테고리. 예: `security`, `quality`.
- `rationale`(필수): 규칙이 있는 이유에 대한 설명.
- `disciplines`(선택): 규칙이 적용되는 분야 목록.

### 플러그인

플러그인은 스킬 묶음을 패키징해 하나의 단위로 배포하고 설치할 수 있게 한다. Claude Code, Codex, Cursor 같은 AI 코딩 도구가 사용하는 플러그인 패턴을 따른다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: AiResource
metadata:
  name: code-review-plugin
  description: A plugin for automated code review
spec:
  type: plugin
  lifecycle: production
  owner: team-developer-tools
  system: ai-tooling
  skills:
    - airesource:default/typescript-best-practices
    - airesource:default/security-review
  version: '1.0.0'
```

플러그인 전용 필드:

- `skills`(필수): 플러그인에 포함된 `AiResource` 스킬 엔티티 참조.
- `version`(선택): 플러그인 버전. 예: `1.0.0`.

### 마켓플레이스

마켓플레이스는 팀이 플러그인을 찾아 설치할 수 있는 엄선된 플러그인 레지스트리다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: AiResource
metadata:
  name: company-ai-tools
  description: Company marketplace for AI coding tools
spec:
  type: marketplace
  lifecycle: production
  owner: ai-platform-team
  system: ai-tooling
  plugins:
    - airesource:default/code-review-plugin
    - airesource:default/testing-plugin
  version: '1.0.0'
```

마켓플레이스 전용 필드:

- `plugins`(필수): 마켓플레이스에서 제공하는 `AiResource` 플러그인 엔티티 참조.
- `version`(선택): 마켓플레이스 버전. 예: `1.0.0`.

마켓플레이스, 플러그인, 스킬은 함께 계층을 이룬다. 마켓플레이스는 플러그인을 나열하고, 각 플러그인은 자신이 포함한 스킬을 나열한다.

### 기본 필드

모든 `AiResource` 엔티티는 유형과 관계없이 다음 스펙 필드를 공유한다.

- `type`(필수): AI 리소스 유형. 지원하는 값은 `skill`, `rule`, `plugin`, `marketplace`다. 그 밖의 문자열도 받지만, 그 경우 기본 필드만 검증한다.
- `lifecycle`(필수): 리소스의 라이프사이클 단계. 예: `experimental`, `production`.
- `owner`(필수): 소유 엔티티 참조. 보통 그룹이나 사용자다.
- `system`(선택): 이 리소스가 속한 시스템 참조.

### 관계

카탈로그는 `AiResource` 스펙 필드로부터 다음 관계를 만든다. `kind`가 없는 참조는 표에 표시된 `kind`를 기본값으로 쓰고, 네임스페이스가 없는 참조는 해당 엔티티의 네임스페이스를 쓴다.

| 필드             | 적용 대상     | 관계        | 역관계           | 기본 kind    |
| ---------------- | ------------- | ----------- | ---------------- | ------------ |
| `spec.owner`     | 모든 유형     | `ownedBy`   | `ownerOf`        | `Group`      |
| `spec.system`    | 모든 유형     | `partOf`    | `hasPart`        | `System`     |
| `spec.dependsOn` | `skill`       | `dependsOn` | `dependencyOf`   | `AiResource` |
| `spec.skills`    | `plugin`      | `hasPart`   | `partOf`         | `AiResource` |
| `spec.plugins`   | `marketplace` | `hasPart`   | `partOf`         | `AiResource` |

`spec.owner`는 `Group`과 `User` 참조를 받는다. 나머지 참조 필드는 기본 `kind`만 받는다.

### 스킬과 규칙 콘텐츠에 접근하기

스킬과 규칙의 실제 콘텐츠는 엔티티 스펙에 저장하지 않는다. 대신 표준 `backstage.io/source-location` 어노테이션으로 참조한다. 어노테이션이 가리키는 대상은 유형에 따라 다르다.

- `skill`은 `SKILL.md` 파일 자체가 아니라 그 파일이 들어 있는 디렉터리를 가리킨다. CLI 모듈은 이 디렉터리를 설치할 수 있다. [스킬을 설치 가능하게 만들기](#making-skills-installable)를 참고한다.
- `rule`은 규칙 파일을 가리킨다.

<a id="making-skills-installable"></a>

### 스킬을 설치 가능하게 만들기

`@backstage/cli-module-ai` CLI 모듈은 리포지터리에 적용되는 스킬을 코딩 에이전트에 설치한다. 사용법은 [AI 모듈](../tooling/cli/module-ai.md)을 참고한다. 스킬 엔티티를 설치할 수 있으려면 다음 요건을 충족해야 한다.

- `backstage.io/source-location` 어노테이션이 `url:<git tree URL>` 형식(예: `url:https://github.com/acme/skills/tree/main/skills/frontend-design`)이고, `SKILL.md` 파일 자체나 리포지터리 루트가 아니라 `SKILL.md` 파일이 들어 있는 디렉터리를 가리킨다.
- 개발 중일 때처럼 자기 컴퓨터의 디렉터리에서 스킬을 설치하려면 대신 `file:<absolute path to the skill directory>`를 사용한다. 로컬 소스는 명령을 `--allow-file-sources`와 함께 실행하지 않으면 건너뛴다. 숨김 파일과 심볼릭 링크의 내용까지 디렉터리 전체가 복사되므로 시크릿이 들어 있지 않게 한다. [로컬 스킬 소스](../tooling/cli/module-ai.md#local-skill-sources)를 참고한다.
- 디렉터리 바로 아래에 `SKILL.md`가 있어야 하며, 그 프론트매터에 `name`과 `description`이 있어야 한다. 그렇지 않으면 `skills`가 대신 하위 폴더에서 찾은 스킬을 설치하게 되므로 CLI 모듈은 해당 스킬을 설치하지 않는다. 설치된 스킬의 이름은 `SKILL.md` 프론트매터에서 가져오므로 디렉터리 이름이 `metadata.name`과 같을 필요는 없다.
- URL의 ref에는 `/`가 들어갈 수 없다. 그런 ref를 쓴 스킬은 건너뛴다.
- 스킬이 컴포넌트의 시스템에 `partOf` 관계로 속하거나, 컴포넌트 소유자 중 하나, 로그인한 사용자의 그룹 중 하나, 또는 컴포넌트 소유자나 그 그룹의 상위 그룹이 스킬을 소유한다. [스킬 선택 방식](../tooling/cli/module-ai.md#how-skills-are-selected)을 참고한다.
- `spec.agents`를 설정하면 `claude-code`, `codex`, `cursor` 같은 [`skills`](https://github.com/vercel-labs/skills) 에이전트 ID를 나열한다. `spec.agents`가 없는 스킬은 명령의 대상 에이전트에 설치된다. 각 스킬은 적용되는 모든 에이전트의 스킬 디렉터리에 복사된다. 둘 다 `.agents/skills`를 쓰는 `codex`와 `cursor`처럼 스킬 디렉터리를 공유하는 에이전트는 구분할 수 없으므로, 그중 하나를 대상으로 한 스킬은 나머지 에이전트에서도 쓸 수 있다.

### 보안 고려 사항

CLI 모듈이 선택한 스킬은 확인 없이 설치되며, 카탈로그의 소유권과 시스템 소속은 검증된 것이 아니라 선언된 것이다. 널리 공유되는 상위 그룹이 소유하거나 어떤 시스템에 `partOf`로 속하는 `AiResource`를 등록할 수 있는 사람이라면 누구든, 조건에 맞는 모든 사용자에게 그 스킬이 설치되게 할 수 있다. 카탈로그 로케이션을 등록할 수 있는 사람을 통제하고, 무엇이 설치될지 `ai resolve`나 `ai skills sync --dry-run`으로 검토한다. AI 모듈의 [보안 고려 사항](../tooling/cli/module-ai.md#security-considerations)을 참고한다.

<a id="mcp-server-api-type"></a>

## MCP 서버 API 유형

`mcp-server` 유형은 [`API` 엔티티 kind](../features/software-catalog/descriptor-format.md#kind-api)의 구조화된 하위 유형이다. 카탈로그에서 MCP 서버를 나타낼 때 사용한다. `openapi`나 `graphql` 같은 다른 API 유형이 쓰는 `definition` 필드 대신 `remotes` 목록에 전송 엔드포인트를 담는다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: API
metadata:
  name: backstage-mcp-server
  description: An MCP server that exposes tools related to the Backstage ecosystem
  tags:
    - mcp
    - ai
spec:
  type: mcp-server
  lifecycle: experimental
  owner: team-a
  remotes:
    - type: streamable-http
      url: http://localhost:7007/api/mcp-actions/v1
```

### 필드

- `type`(필수): 반드시 `mcp-server`여야 한다.
- `lifecycle`(필수): 서버의 라이프사이클 단계. 예: `experimental`, `production`.
- `owner`(필수): 소유 엔티티 참조. 보통 그룹이나 사용자다.
- `system`(선택): 이 서버가 속한 시스템 참조.
- `remotes`(필수): 전송 엔드포인트 배열. 항목이 하나 이상 있어야 한다. 각 항목에는 다음이 있다.
  - `type`(필수): 전송 프로토콜. 예: `streamable-http`, `stdio`.
  - `url`(필수): MCP 서버의 엔드포인트 URL.
