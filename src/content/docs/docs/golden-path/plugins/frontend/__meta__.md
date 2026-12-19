---
title: 메타
---

<!-- THIS FILE IS NOT INTENDED TO BE DISPLAYED ON THE DOCSITE -->

# 섹션

## 첫 플러그인 만들기

### 새 플러그인 스캐폴딩

`backstage-cli create` 명령을 실행하는 방법과 그 명령이 만드는 결과물을 설명한다. 왜 `packages/app`에 설치하는지도 다룬다.

### 디버깅

흔한 오류를 처리하는 방법.

## 새 플러그인으로 첫걸음 떼기

### 스캐폴딩된 코드 살펴보기

생성된 TodoPage와 TodoList 컴포넌트, 플러그인 정의, 그리고 이들이 어떻게 맞물리는지 차례로 살펴본다.

### 컴포넌트를 동적으로 제어하기

PageBlueprint 설정 스키마와 팩토리에 전달되는 검증된 설정을 사용해(configApiRef 없이) 익스텐션을 비활성화하고 동적으로 설정하는 방법을 보여 준다.

### HTTP API

스캐폴딩된 플러그인은 이미 백엔드에서 데이터를 가져온다. discoveryApiRef와 fetchApiRef가 함께 동작하는 방식을 살펴보고, 클라이언트 클래스를 분리하는 방법을 보여 준다.

### 테스트

단위 테스트 - React Testing Library로 단위 테스트를 작성해 모든 것이 예상대로 동작하는지 확인하자.
통합 테스트 - Playwright로 통합 테스트를 작성해 모든 것이 _정말로_ 동작하는지 확인하자.
