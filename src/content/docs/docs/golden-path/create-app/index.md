---
title: Backstage 앱 만들기
description: 새 Backstage 애플리케이션을 만들고, 실행하고, 둘러보고, 이해하기
---

대상: 개발자와 관리자

## 이 튜토리얼에서 하는 일

이 튜토리얼은
[`@backstage/create-app`](../../frontend-system/building-apps/01-index.md#creating-a-new-app)이
생성하는 애플리케이션을 소개한다.
새 Backstage 프로젝트를 만들고, 로컬에서 실행하고, 포함된 기능을 둘러보며,
[설정](../../conf/index.md), [프론트엔드 시스템](../../frontend-system/index.md),
[백엔드 시스템](../../backend-system/index.md), 예제
[소프트웨어 카탈로그](../../features/software-catalog/index.md) 데이터가
어디에 있는지 알아본다.

튜토리얼을 마치면 수정하지 않은 Backstage 앱이 내 컴퓨터에서 실행되고, 주요
구성 요소가 서로 어떻게 맞물리는지 이해하게 된다. 그다음에는
[플러그인 개발](../plugins/index.md), [배포](../deployment/index.md),
조직 차원의 [개념 증명](../adoption/002-setting-up-a-poc.md)으로 이어갈 수 있다.

이 튜토리얼에서는 [프로덕션 인증](../../auth/index.md)을 설정하거나, 조직의
카탈로그 데이터를 연결하거나, 앱을 배포하도록 준비하지 않는다. 이런 작업은
이후의 골든 패스에서 다룬다.

## 튜토리얼 흐름

1. [앱 스캐폴딩](./001-npx-create-app.md).
1. [앱을 로컬에서 실행하기](./002-local-development.md).
1. [포털 둘러보기](./003-explore-app.md).
1. [프로젝트 이해하기](./004-understand-project.md).

먼저 [Backstage 앱을 스캐폴딩](./001-npx-create-app.md)한다.
