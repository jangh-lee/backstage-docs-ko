---
title: 새 플러그인 스캐폴딩
slug: docs/golden-path/plugins/frontend/first-steps
description: CLI로 새 Backstage 프론트엔드 플러그인을 스캐폴딩하는 방법
sidebar:
  label: 플러그인 스캐폴딩
---

Backstage 리포지터리 루트 디렉터리에서 다음 명령을 실행해 새 프론트엔드 플러그인
패키지를 만든다.

```sh
yarn new --select frontend-plugin --option pluginId=todo --option owner=
```

이 명령은 `@internal/backstage-plugin-todo` 같은 이름의 새 NPM 패키지를 만든다.
이름은 `new` 명령에 전달한 플래그와 루트 `package.json` 설정에 따라 달라진다.
다른 옵션은 [CLI 문서](../../../tooling/cli/module-new.md#new)를 참고한다.

플러그인을 만드는 데 잠시 시간이 걸린다. 명령이 끝나면 `plugins/todo`(경로는
선택한 플러그인 ID에 따라 다르다)에 다음과 같은 구조의 새 폴더가 생긴다.

```text
plugins/todo/
├── dev/          # Standalone dev server setup
├── src/
│   ├── components/
│   │   ├── TodoList/
│   │   └── TodoPage/
│   └── ...       # Plugin definition, routes, tests
└── package.json
```

## 무엇을 만들었나?

주요 파일을 간단히 살펴보자.

- **`src/plugin.tsx`** — 메인 플러그인 정의. 여기서 `createFrontendPlugin`으로
  플러그인을 만들고 `PageBlueprint`로 페이지 익스텐션을 등록한다.

- **`src/plugin.test.ts`** — 플러그인 정의 테스트. 플러그인과 익스텐션이
  올바르게 만들어지는지 검증한다.

- **`src/routes.ts`** — 플러그인 간 내비게이션에 쓰는 라우트 참조 정의.

- **`src/index.ts`** — 패키지 진입점. 플러그인을 기본 내보내기(default export)로
  내보낸다.

- **`src/components/TodoPage/`** — 메인 페이지 컴포넌트. 백엔드에서 할 일 항목을
  가져와 `TodoList` 컴포넌트로 렌더링한다.

- **`src/components/TodoList/`** — `@backstage/ui`로 할 일 항목 테이블을
  렌더링하는 표현 컴포넌트.

- **`dev/index.tsx`** — 이 플러그인만 불러오는 독립 실행형 개발 앱. 플러그인
  디렉터리에서 `yarn start`를 실행해 띄운다.

- **`package.json`** — `backstage.role` 필드가 `"frontend-plugin"`으로 설정되어
  있다. 이 값은 Backstage 도구가 패키지를 어떻게 빌드하고 다룰지 알려 준다.

## 플러그인 확인하기

앱에서 기능 디스커버리(feature discovery)가 활성화되어 있으면(기본값) 플러그인을
자동으로 인식한다. 기능 디스커버리를 쓰지 않는다면 앱에 플러그인을 직접 추가하는
방법을 [설치 문서](../../../frontend-system/building-apps/05-installing-plugins.md)에서
확인한다. 리포지터리 루트에서 전체 앱을 시작한다.

```sh
yarn start
```

그다음 브라우저에서 `http://localhost:3000/todo`로 이동한다(경로는 선택한 플러그인
ID와 같다). 헤더와 예제 데이터가 있는 할 일 페이지가 보인다. 백엔드 할 일
플러그인도 실행 중이면 페이지에 실제 할 일 항목이 대신 표시된다.

독립 실행형 개발 서버로 플러그인만 따로 실행할 수도 있다.

```sh
yarn workspace @internal/backstage-plugin-todo start
```

## 자주 겪는 문제

<details>
  <summary>플러그인 페이지가 나타나지 않는다</summary>

`app-config.yaml`에서 `app.packages`가 `all`로 설정되어 있는지 확인한다.
include/exclude 필터를 쓴다면 플러그인 패키지가 제외되지 않았는지 확인한다.

</details>

<details>
  <summary>설치 중 `yarn new`가 실패한다</summary>

먼저 리포지터리 루트에서 `yarn install`을 실행했는지, Node.js 버전이 프로젝트가
요구하는 버전과 맞는지 확인한다.

</details>

<details>
  <summary>스캐폴딩 후 TypeScript 오류가 난다</summary>

리포지터리 루트에서 `yarn tsc`를 실행해 타입 오류를 확인한다. 새로 스캐폴딩한
코드는 오류 없이 컴파일되어야 한다. 그렇지 않으면 `yarn install`을 다시 실행해
본다.

</details>
