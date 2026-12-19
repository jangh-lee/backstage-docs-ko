---
title: 개요
slug: docs/tooling/cli/overview
description: Backstage CLI 개요
---

## 소개

Backstage는 프로젝트 안팎에서 즐거운 개발자 경험을 제공하는 것을 목표로 한다. 새 [앱](../../references/glossary.md#app)과 [플러그인](../../references/glossary.md#plugin)은 간단하게 만들 수 있어야 하고, 반복 작업은 빨라야 하며, 사용자 정의 도구를 유지하는 부담은 최소한이어야 한다. 이 목표를 이루려고 Backstage는 자체 빌드 시스템과 도구를 제공한다. 이 도구는 주로 [`@backstage/cli`](https://www.npmjs.com/package/@backstage/cli) [패키지](../../references/glossary.md#package)로 전달된다. [`@backstage/create-app`](https://www.npmjs.com/package/@backstage/create-app)으로 앱을 만들면 일반적인 설정과 가장 자주 쓰는 명령을 실행하는 패키지 스크립트가 미리 갖춰진 프로젝트를 받는다.

내부적으로 CLI는 번들링에 [Webpack](https://webpack.js.org/), 패키지 빌드에 [Rollup](https://rollupjs.org/), 테스트에 [Jest](https://jestjs.io/), 린팅에 [eslint](https://eslint.org/)를 쓴다. 앱을 최신 상태로 유지하거나 정적 설정을 검증하는 등 Backstage 앱 안에서 작업하는 데 필요한 도구도 포함한다. 도구를 더 자세히 알아보려면 [빌드 시스템](./02-build-system.md) 페이지를, 명령 목록은 [명령](./03-commands.md) 페이지를 참고한다.

Backstage 도구는 동작 방식에 대한 의견이 뚜렷하지만, 자체 도구를 부분적으로 또는 전체적으로 사용할 수도 있다. 예를 들어 CLI는 게시용 플러그인 패키지를 빌드하는 명령을 제공하는데, 그 결과물은 트랜스파일된 JavaScript와 TypeScript 타입 선언이 모인 꽤 표준적인 형태다. 따라서 CLI의 이 명령은 필요하면 다른 도구로 보완하거나 대체할 수 있다.

Backstage CLI는 빌드 과정을 오버라이드하거나 사용자 정의하는 훅을 일부러 많이 제공하지 않는다. 넓은 API 표면을 고려하지 않고도 CLI를 발전시키기 위해서다. 덕분에 도구를 반복해서 개선하고 시스템을 더 쉽게 최신으로 유지할 수 있다.

## 모듈식 아키텍처

CLI는 서로 독립적인 **CLI 모듈**의 집합으로 만들어진다. 각 모듈은 관련된 명령 그룹을 제공한다. [CLI 모듈](./05-modules.md) 페이지에 기본 모듈 목록과 모듈 디스커버리 방식이 나온다. 모듈을 오버라이드하거나 제거해 [기본값을 사용자 정의](./05-modules.md#customizing-the-default-modules)할 수도 있고, [직접 모듈을 만들어](./building-cli-modules.md) 조직에 맞는 사용자 정의 명령을 추가할 수도 있다.
