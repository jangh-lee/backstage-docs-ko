---
title: 개요
description: Backstage의 AI 기능 개요.
---

Backstage는 여러 수준에서 AI 코딩 어시스턴트를 지원한다. 소프트웨어 카탈로그는 AI 관련 리소스를 모델링할 수 있고, MCP Actions Backend는 Backstage 기능을 Model Context Protocol(MCP) 도구로 노출하며, 공개된 스킬은 AI 어시스턴트에게 흔한 Backstage 작업을 수행하는 방법을 알려 준다.

## 소프트웨어 카탈로그의 AI

AI 관련 리소스를 [소프트웨어 카탈로그의 엔티티](./ai-in-the-catalog.md)로 표현할 수 있다. [`AiResource`](./ai-in-the-catalog.md#airesource-entity-kind) 엔티티 `kind`는 스킬과 거버넌스 규칙을 소유권, 라이프사이클, 의존성 추적을 갖춘 일급 엔티티로 모델링한다. MCP 서버는 [`type: mcp-server`인 `API` kind](./ai-in-the-catalog.md#mcp-server-api-type)로 표현할 수 있으며, 전송 엔드포인트는 `remotes` 목록에 담는다.

## MCP 액션

[MCP Actions Backend](./mcp-actions.md) 플러그인은 [액션 레지스트리](../backend-system/core-services/actions-registry.md)에 등록된 액션을 MCP 클라이언트가 호출할 수 있는 도구로 노출한다. 그러면 Claude, Cursor, VS Code Copilot 같은 AI 코딩 어시스턴트가 소프트웨어 카탈로그를 조회하고, 소프트웨어 템플릿을 실행하고, 포털 전체를 검색할 수 있다.

MCP 서버는 Streamable HTTP 전송을 사용하며 [Client ID Metadata Documents(CIMD)](./mcp-actions.md#client-id-metadata-documents)를 이용한 OAuth 인증을 지원한다. Backstage에 기본으로 포함된 액션은 [잘 알려진 액션](./well-known-actions.md) 페이지를 참고한다.

## 에이전트 디스커버리

문서 사이트는 에이전트용 진입점을 제공한다. [`/llms.txt`](https://backstage.io/llms.txt)는 모든 문서 페이지의 색인이다. [`/llms-full.txt`](https://backstage.io/llms-full.txt)에는 전체 문서가 한 문서로 담겨 있다. 문서 페이지 URL 끝에 `.md`를 붙이면 해당 페이지를 마크다운으로 돌려준다. 모든 HTML 페이지에는 본문 상단 근처에 에이전트에게 `/llms.txt`를 가리키는, 화면에 보이지 않는 지시문이 들어 있다. 덕분에 에이전트는 사이트의 내비게이션 마크업을 파싱하지 않고도 `/llms.txt`에서 시작해 문서를 읽을 수 있다.

## 공개된 스킬

[공개된 스킬](./skills.md)은 AI 코딩 어시스턴트에게 흔한 Backstage 엔지니어링 작업을 수행하는 방법을 알려 주는 독립형 안내 파일이다. 스킬은 `backstage.io`의 [잘 알려진 엔드포인트](https://backstage.io/.well-known/skills/)에 공개되며, [`skills.sh`](https://skills.sh/) 도구로 어느 리포지터리에든 설치할 수 있다.

스킬은 앱과 플러그인을 새 프론트엔드 시스템으로 마이그레이션하기, 분석 이벤트 계측하기, Material UI(MUI)에서 Backstage UI(BUI)로 마이그레이션하기 같은 작업을 다룬다. 전체 목록은 [잘 알려진 스킬](./well-known-skills.md) 페이지를 참고한다.
