---
title: 공개된 스킬
description: 흔한 Backstage 개발 작업을 위한 재사용 가능한 AI 스킬.
---

Backstage는 엄선한 _AI 스킬_ 모음을 공개한다. AI 스킬은 AI 코딩 어시스턴트에게 흔한 Backstage 엔지니어링 작업을 수행하는 방법을 알려 주는 독립형 안내 파일이다. 스킬은 `backstage.io`의 [잘 알려진 엔드포인트](https://backstage.io/.well-known/skills/)에 공개되며, [`skills.sh`](https://skills.sh/) 도구로 리포지터리에 설치할 수 있다.

## 스킬 설치하기

`npx`를 실행하려면 [Node.js](https://nodejs.org/)가 필요하다.

```bash
npx skills add https://backstage.io
```

이 명령은 `https://backstage.io/.well-known/skills/index.json`에서 공개 색인을 읽은 뒤, 사용할 수 있는 스킬 중 리포지터리에 설치할 스킬을 고를 수 있게 한다.

### 스킬이 설치되는 위치

`skills.sh`는 선택한 코딩 에이전트별로, 각 에이전트가 스킬을 읽는 폴더에 스킬을 설치한다. 예를 들어 Claude Code는 `.claude/skills/`를 읽고, Codex, Cursor, GitHub Copilot은 `.agents/skills/`를 읽는다. 모든 프로젝트에 설치하려면 `-g`를 붙인다. 에이전트별 경로는 [지원 에이전트 목록](https://github.com/vercel-labs/skills/blob/main/docs/agents.md)을 참고한다.

설치한 스킬에 업데이트가 있는지 보려면 `npx skills check`를, 업데이트를 설치하려면 `npx skills update`를 실행한다. 설치한 스킬을 프로젝트 관례에 맞게 수정했다면 업데이트한 뒤 그 변경 사항을 검토한다.

### AI 어시스턴트에서 스킬 사용하기

스킬을 지원하는 에이전트는 설치된 각 스킬의 설명을 읽고 작업이 맞아떨어지면 해당 스킬을 불러온다. 따라서 에이전트에게 `SKILL.md` 파일을 직접 가리킬 필요가 없다. 특정 스킬을 반드시 쓰게 하려면 요청에서 스킬 이름을 언급한다.

예를 들어 `mui-to-bui-migration` 스킬로 플러그인을 Material-UI에서 Backstage UI로
마이그레이션할 때는, 공식 codemod 레시피를 실행하고 남은 부분을 마무리할지,
단독 안내를 따라 직접 마이그레이션할지 고른다. 스킬은 기계적인 변경에는
codemod를 권장하지만 두 방법 모두 지원한다. 원하는 방식을 요청에 적는다.
적지 않으면 어시스턴트가 시작하기 전에 묻는다. 예: "codemod를 실행하지 말고
단독 안내를 따라 이 플러그인을 Backstage UI로 마이그레이션해 줘."

## 새 스킬 기여하기

스킬은 Backstage 모노레포의 `.agents/skills/`에서 작성한다. 각 스킬은 자체 하위 디렉터리에 두며, 주 진입점으로 `SKILL.md` 파일을 반드시 포함해야 한다. Backstage 리포지터리에서 작업하는 AI 어시스턴트는 이 폴더의 모든 스킬을 불러온다. Claude Code를 위해 `.claude/skills/`가 같은 폴더에 링크되어 있다. Windows에서는 Git이 심볼릭 링크를 체크아웃해야만 Claude Code가 이 스킬을 볼 수 있으며, 이를 위해 개발자 모드와 `git config core.symlinks true`가 필요하다.

### 스킬 디렉터리 구조

```text
.agents/skills/
  index.json                        # Skills published to backstage.io
  <skill-name>/
    SKILL.md                        # Primary skill entry point (required)
    <optional-supporting-files>
```

### SKILL.md 작성하기

`SKILL.md` 파일에는 다음 필드를 담은 YAML 프론트매터 블록이 반드시 있어야 한다.

```markdown
---
name: <skill-name>
description: <short description used in the published index>
---

# Skill Title

Introductory paragraph explaining when and why to use this skill.

...
```

`name`은 디렉터리 이름과 같아야 한다. `description`은 사용자가 스킬을 둘러보거나 설치할 때 표시되며, 스킬이 다루는 작업을 한두 문장으로 설명하는 것이 좋다.

스킬은 잘 정의된 작업 하나에 집중한다. 너무 많은 시나리오를 다루려는 스킬은 효과적으로 쓰기 어렵다. 구체적인 단계별 안내, 동작하는 코드 예시, 흔한 함정에 관한 명시적인 메모를 우선한다.

### 스킬 공개하기

`.agents/skills/index.json`에 나열된 스킬만 `backstage.io`에 공개되며 `npx skills add`로 설치할 수 있다. 릴리스 도구처럼 Backstage 리포지터리 자체에서 작업할 때만 쓸모 있는 스킬은 색인에서 뺀다.

스킬을 공개하려면 색인에 스킬 이름으로 항목을 추가한다.

```json
{
  "skills": [{ "name": "<skill-name>" }]
}
```

그런 다음 스킬 폴더에서 설명과 파일 목록을 채운다.

```bash
node scripts/verify-skills.js --fix
```

공개된 스킬의 이름을 바꾸거나 제거하거나, 설명이나 파일을 바꾼 뒤에도 같은 명령을 실행한다. CI는 `--fix` 없이 이 스크립트를 실행하며, 색인이 최신이 아니면 실패한다.

또한 [잘 알려진 스킬](./well-known-skills.md) 페이지의 알맞은 절에 스킬을 나열하고, 그 항목이 스킬이 다루는 내용과 맞도록 유지한다. 스크립트는 페이지에 공개되지 않은 스킬이 있거나 공개된 스킬이 빠져 있으면 실패하지만, 항목 문구가 낡았는지는 알아내지 못한다.

### 검토 절차

스킬 변경은 모두 표준 Backstage 풀 리퀘스트 절차를 거친다. 스킬을 작성하거나 검토할 때 다음을 고려한다.

- **정확성** — 스킬이 현재 Backstage API와 관례를 반영하는가?
- **완결성** — 개발자가 마주칠 가장 흔한 경우를 다루는가?
- **안전성** — 보안이나 정확성 문제를 일으킬 수 있는 패턴을 피하는가?
- **범위** — 스킬이 작업 하나에 집중하는가, 아니면 나눠야 하는가?

스킬은 공개된 Backstage 문서의 일부이므로 나머지 문서와 같은 기여 가이드라인을 따른다. 전체 기여 절차는 [CONTRIBUTING.md](https://github.com/backstage/backstage/blob/master/CONTRIBUTING.md)를 참고한다.
