---
title: 유틸리티 API
slug: docs/frontend-system/architecture/utility-apis
description: 유틸리티 API
---

## 개요

유틸리티 API는 독립적인 기능 단위로, 플러그인이 요청해서 사용할 수 있는 인터페이스다. 유틸리티 API는 TypeScript 인터페이스와 구현에 접근하는 데 쓰는 참조("API 참조")로 정의된다. 플러그인과 코어 프레임워크 모두 유틸리티 API를 제공할 수 있으며, 유틸리티 API 자체도 입력을 가질 수 있고 교체될 수 있으며 app-config에서 선언적으로 설정할 수 있는 [익스텐션](../architecture/20-extensions.md)이다.

유틸리티 API의 흔한 예로 카탈로그 클라이언트처럼 플러그인의 백엔드 부분과 상호 작용하는 클라이언트 인터페이스가 있다. 그러면 어떤 프론트엔드 플러그인이든 그 인터페이스의 구현을 요청해 요청을 보낼 수 있다.

다음 다이어그램은 플러그인 두 개에 의존하고 추가 오버라이드도 제공하는 가상의 애플리케이션을 보여 준다. 플러그인과 코어 프레임워크가 모두 유틸리티 API를 제공하고, 이 API들이 서로 의존한다는 점에 주목하자. 앱은 오버라이드 메커니즘을 이용해 API 하나의 대체 구현도 제공하며, 이 구현이 기본 구현보다 우선한다. 따라서 그 API를 쓰는 모든 소비자는 새 구현을 받게 된다.

![프론트엔드 시스템 유틸리티 API 다이어그램](../../assets/frontend-system/architecture-utility-apis.drawio.svg)

## 익스텐션 구조

모든 유틸리티 API는 `ApiBlueprint.dataRefs.factory` 출력 데이터 타입을 구현한다. 누가 제공했든 유틸리티 API는 반드시 `core` 익스텐션의 `apis` 입력에만 연결되어야 한다. 프레임워크의 `ApiBlueprint`는 이 두 가지를 기본으로 설정한다.

유틸리티 API는 익스텐션이므로 고급 유스케이스에서는 입력을 가질 수도 있다. 이는 도입 조직이 추가 프로그래밍 기능으로 확장할 수 있는 복잡한 API에 가끔 유용하다.

## 링크

- 플러그인 문서의 [유틸리티 API 절](../utility-apis/01-index.md)
- [유틸리티 API](../../api/utility-apis.md)에 대한 레거시 문서
