---
title: 앱 시각화 도구
slug: docs/frontend-system/building-apps/app-visualizer
description: 프론트엔드 시스템에서 기능과 익스텐션을 살펴보는 App Visualizer 플러그인의 설치와 사용 방법
---

## 개요

이 섹션은 프론트엔드 시스템에 `app-visualizer` 플러그인을 설치하는 방법과 제공하는 화면을 설명한다. 이 플러그인은 프론트엔드 시스템을 평소에 쓸 때나 마이그레이션할 때 모두 쓸 수 있다.

### App Visualizer 플러그인

`app-visualizer` 플러그인은 문제 해결에 도움이 된다. 앱의 익스텐션 트리를 시각적으로 보여 주므로 플러그인이 제대로 설치되었는지 확인하고, 익스텐션이 서로 어떻게 연결되는지 보고, 마이그레이션 중 문제를 찾기 쉽다.

#### 설치

기본 Backstage 앱 템플릿에는 이 플러그인이 이미 들어 있다. 앱에 없다면 의존성으로 추가한다.

```bash
yarn --cwd packages/app add @backstage/plugin-app-visualizer
```

앱에 통합하면 플러그인이 `/visualizer` 라우트를 제공한다. 앱 설정에 따라 사이드바에 **Visualizer** 항목으로 나타나기도 한다.

#### 제공하는 화면

`app-visualizer`는 화면 세 가지를 제공하며, 페이지 위쪽 탭에서 각각 열 수 있다.

- **Tree** — 전체 익스텐션 트리를 대화형 계층 구조로 보여 준다. 각 노드는 익스텐션 하나이며 ID, 소속 플러그인, 활성화 여부를 표시한다. 어떤 플러그인이 자동으로 감지되고 어떤 레거시 익스텐션이 변환되었는지 확인할 수 있어 마이그레이션 중에 가장 유용하다. 노드를 펼치면 하위 익스텐션과 그 설정을 볼 수 있다.

- **Detailed** — 모든 익스텐션을 추가 메타데이터와 함께 목록으로 보여 준다. 익스텐션 각각의 속성, 설정, 연결 지점(attachment point)을 살펴볼 때 쓴다. 설정 재정의를 디버깅하거나 익스텐션이 어떻게 해석되는지 이해할 때 도움이 된다.

- **Text** — 익스텐션 트리를 일반 텍스트로 보여 준다. 앱 구조를 짧고 읽기 쉽게 담아내므로, 도움을 요청할 때 GitHub 이슈나 Discord에 복사해 붙여 넣기 좋다.

화면 예시는 [데모 사이트](https://demo.backstage.io/visualizer)나 아래 스크린샷을 참고한다.

##### Tree

Tree 화면 예시:
![앱 시각화 도구 Tree 화면](../../assets/frontend-system/visualizer-tree.png)

##### Detailed

Detailed 화면 예시:
![앱 시각화 도구 Detailed 화면](../../assets/frontend-system/visualizer-detailed.png)
