---
title: Storybook에 기여하기
description: Storybook에 기여하는 방법에 관한 문서
---

Backstage Storybook에서는 재사용할 수 있는 Backstage 사용자 인터페이스 요소를 살펴보고,
Backstage 코어와 플러그인을 개발할 때 그 요소를 어떻게 쓰는지 알아볼 수 있다. 이런 UI
요소를 흔히 "컴포넌트"라고 부르며, 버튼, 테이블, 특정 서식을 갖춘 전용 위젯 등이
여기에 속한다.

Storybook은
[http://backstage.io/storybook](http://backstage.io/storybook)에서 볼 수 있다.

[디자인 소개](design.md)에서 언급했듯이 Backstage의 디자인은
[Material UI](https://material-ui.com/)를 기반으로 한다. UI 요소 상당수는 Material UI를
그대로 사용하며, 특정 기능을 제공하기 위해 확장하거나 직접 작성한 사용자 정의 요소도 있다.

![Storybook 페이지](../assets/dls/storybook-page.png)

Storybook의 "스토리(Story)"는 특정 컴포넌트를 사용하는 예시를 보여 주며, 시각적인 모습과
복사해 쓸 수 있는 샘플 코드로 함께 표시된다.

사용자 정의 Backstage 컴포넌트를 만들면 `@backstage/core-components` 패키지에 넣고
Storybook에 추가한다.

기존 Material UI 컴포넌트(`@material-ui/core`)로 충분해서 감싸거나 복제할 필요가 없을
때도 있다. 하지만 Backstage 안에서 그 컴포넌트를 쓰는 _권장_ 방식을 정하고 싶을 수
있다. 이런 경우 기존 컴포넌트를 사용하는 방법을 보여 주는 스토리도 Storybook에 넣는다.

Material UI를 사용하는 스토리 예시가 특정 색상, 변형, 파라미터 등을 요구할 만큼
복잡해지면, 완전한 Backstage 코어 컴포넌트로 리팩터링할 후보가 될 수 있다.

## 새 스토리 만들기

> 스토리는 기본적으로 컴포넌트의 시각적 상태 하나를 나타낸다.

새 스토리를 만들려면 Storybook에 문서화하려는 컴포넌트와 같은 위치에 새 파일을 만든다.

다음은 구조 예시다.

```text
core
└── src
    └── components
        └── Progress
            ├── Progress.tsx
            └── Progress.stories.tsx
```

:::note

컴포넌트 스토리 파일이 다음 형식을 따르는지 확인한다.
componentName.stories.tsx
:::

## 로컬에서 실행하기

`storybook`으로 이동해 `yarn install`을 실행해 의존성을 설치한 다음, 명령줄에서
`yarn storybook`을 실행한다.

![Storybook 명령 시작 화면](../assets/dls/running-storybook.png)

_위 이미지와 같은 로그가 보여야 한다._

모든 것이 잘 동작하면 서버가 **포트 6006**에서 실행된다. 브라우저에서
`http://localhost:6006/`으로 이동한다. Storybook 페이지를 둘러볼 수 있어야 한다.
