---
title: 아키텍처 결정 기록(ADR)
description: 아키텍처 결정 기록(ADR) 개요
sidebar:
  label: 개요
---

Backstage 프로젝트에서 내린 주요 아키텍처 결정을 여기에 모아 둔다.
ADR이 무엇인지, 언제 왜 작성하는지 더 알아보려면
[이 블로그 글](https://engineering.atspotify.com/2020/04/when-should-i-write-an-architecture-decision-record/)을
참고한다.

기록은 삭제하지 않는다. 다만 새 결정으로 대체됨(superseded) 또는 사용
중단(deprecated)으로 표시할 수 있다.

기록은 `architecture-decisions` 디렉터리 아래에 저장해야 한다.

## 기여하기

### ADR 작성하기

- `docs/architecture-decisions/adr000-template.md`를
  `docs/architecture-decisions/adr000-my-decision.md`로 복사한다(my-decision은
  내용을 알 수 있는 이름이어야 한다. ADR 번호는 붙이지 않는다).
- 템플릿의 안내에 따라 ADR을 채운다.
- 풀 리퀘스트를 제출한다.
- 커뮤니티의 피드백을 검토하고 반영한다.
- 최종적으로 번호를 붙인다.
- 마이크로사이트 사이드바의
  [`sidebars.ts`](https://github.com/backstage/backstage/blob/master/microsite/sidebars.ts)에
  ADR 경로를 추가한다.
- [`mkdocs.yml`](https://github.com/backstage/backstage/blob/master/mkdocs.yml)에
  ADR 경로를 추가한다.
- 풀 리퀘스트를 머지한다.

## ADR 대체하기

새 ADR이 이전 ADR을 대체하면 이전 ADR의 상태를 "superseded by ADR-XXXX"로 바꾸고
새 ADR로 연결하는 링크를 단다.
