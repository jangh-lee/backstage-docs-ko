---
title: 새 플러그인 스캐폴딩
slug: docs/golden-path/plugins/backend/first-steps
description: CLI로 새 Backstage 백엔드 플러그인을 스캐폴딩하는 방법
sidebar:
  label: 플러그인 스캐폴딩
---

<!-- `backstage-cli create` 명령을 실행하는 방법과 생성되는 출력이 무엇인지 설명한다. 이를 `packages/backend`에 설치하는 이유도 다뤄야 한다. -->

## `yarn new`

Backstage 리포지터리의 루트 디렉터리에서 다음 명령을 실행하고 `backend-plugin`을
선택하면 최소한의 구성을 갖춘 새 백엔드 플러그인 패키지를 만들 수 있다.

```sh
yarn new
```

플러그인 이름을 입력하라고 한다. 이 이름은 NPM 패키지 이름의 일부가 되는
식별자이므로, 소문자와 대시만 써서 짧게 짓는다. 이 예제에서는 `todo`를 입력한다.
앞으로 작성할 플러그인에서도 이 이름은 플러그인이 하는 일을 쉽게 기억할 수 있는
표시여야 한다. 예를 들어 Carmen이라는 시스템과 통합하는 패키지라면 `carmen`이라고
짓는다.

`new` 명령에 넘긴 다른 플래그와 루트 `package.json`의 `new` 명령 설정에 따라,
`@internal/backstage-plugin-carmen-backend` 같은 패키지 이름의 새 NPM 패키지가
만들어진다. 추가 플래그와 설정도 지원한다. 자세한 내용은
[CLI 문서](../../../tooling/cli/module-new.md#new)를 본다.

플러그인을 만드는 데 시간이 조금 걸리니 기다린다. 문제없이 실행되면 초기 설치와
빌드 명령까지 실행하므로 패키지를 바로 개발할 수 있다.

명령이 끝나면 다음 트리와 같은 내용의 새 폴더 `plugins/todo-backend`가 보여야 한다.

```text
/ <- your Backstage app's root directory
    /plugins/
        /todo-backend/
            package.json
            README.md
            eslintrc.js
            /dev/
                index.ts
            /src/
                plugin.ts
                index.ts
                router.ts
                /services/
                    /TodoListService/
                        TodoListService.ts
                        types.ts
                        index.ts
```

<!-- TODO: 위 파일을 각각 설명한다 -->

### 자주 묻는 질문

<!-- 설치 중 흔히 발생하는 문제 목록 -->
