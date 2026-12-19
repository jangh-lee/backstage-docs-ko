---
title: 사용자 정의 단계 레이아웃 작성
description: 기본 단계 폼 레이아웃을 재정의하는 방법
---

::::note
이 문서는 새 Backstage 앱의 기본값인 새 프론트엔드 시스템을 기준으로 작성했다.
Backstage 앱이 아직 기존 프론트엔드 시스템을 쓴다면
[이 가이드의 기존 프론트엔드 시스템 버전](./writing-custom-step-layouts--old.md)을
읽는다.
::::

:::caution
새 프론트엔드 시스템은 아직 사용자 정의 단계 레이아웃을 지원하지 않는다.
스캐폴더(Scaffolder) 플러그인은 새 시스템에서 사용자 정의 레이아웃을 등록하는 익스텐션 블루프린트나 입력을
제공하지 않는다.

사용자 정의 단계 레이아웃이 필요하면 `createScaffolderLayout`과
`ScaffolderLayouts` 컴포넌트를 쓰는 [기존 프론트엔드 시스템](./writing-custom-step-layouts--old.md)
방식을 계속 쓸 수 있다.
:::
