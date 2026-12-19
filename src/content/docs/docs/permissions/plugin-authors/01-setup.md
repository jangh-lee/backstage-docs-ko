---
title: 1. 튜토리얼 설정
description: 플러그인 작성자로서 권한 프레임워크를 시작하는 방법
---

이 튜토리얼은 플러그인 작성자가 플러그인에 권한 지원을 추가하도록 돕기 위한 것이다. 예제 `todo-list`와 `todo-list-backend` 플러그인에 권한 지원을 추가하지만, 다른 플러그인도 과정은 비슷하다.

이 페이지의 나머지는 `todo-list`와 `todo-list-backend` 플러그인을 Backstage 인스턴스에 추가하는 내용이다. 대신 직접 만든 플러그인에 권한 지원을 추가하려면 [다음 절](./02-adding-a-basic-permission-check.md)로 건너뛰어도 된다.

## 튜토리얼 설정

**참고**: [시작하기](../getting-started.md) 문서에서 만든 파일을 수정한다. 이 튜토리얼은 해당 단계를 이미 읽고 따라 했다고 가정한다.

`todo-list`와 `todo-list-backend` 플러그인, 그리고 이들이 의존하는 `todo-list-common`으로 구성된 "Todo list" 기능을 만든다.

소스 코드는 여기에 있다.

- [todo-list](https://github.com/backstage/backstage/blob/master/plugins/example-todo-list)
- [todo-list-backend](https://github.com/backstage/backstage/blob/master/plugins/example-todo-list-backend)
- [todo-list-common](https://github.com/backstage/backstage/blob/master/plugins/example-todo-list-common)

1. 세 폴더를 Backstage 애플리케이션 리포지터리의 plugins 폴더에 복사해 붙여 넣는다(각 폴더 이름에서 `example-` 접두사를 제거한다). 또는 Backstage 애플리케이션 루트에서 다음 스크립트를 실행한다.

   ```bash
   $ cd $(mktemp -d)
     git clone --depth 1 --quiet --no-checkout --filter=blob:none https://github.com/backstage/backstage.git .
     git checkout master -- plugins/example-todo-list/
     git checkout master -- plugins/example-todo-list-backend/
     git checkout master -- plugins/example-todo-list-common/
     sed -i '' 's/workspace:\^/\*/g' plugins/example-todo-list/package.json
     sed -i '' 's/workspace:\^/\*/g' plugins/example-todo-list-backend/package.json
     sed -i '' 's/workspace:\^/\*/g' plugins/example-todo-list-common/package.json
     for file in plugins/*; do mv "$file" "$OLDPWD/${file/example-todo/todo}"; done
     cd -
   ```

   이제 프로젝트의 `plugins` 디렉터리에 `todo-list`, `todo-list-backend`, `todo-list-common`이 있어야 한다.

   **중요**: **Windows**를 쓴다면 위 스크립트를 실행하기 전에 WSL과 git이 설치되어 있는지 확인한다.

2. 이 패키지들을 Backstage 앱의 의존성으로 추가한다.

   ```sh title="From your Backstage root directory"
   yarn --cwd packages/backend add @backstage/plugin-permission-backend @backstage/plugin-permission-backend-module-allow-all-policy @internal/plugin-todo-list-backend @internal/plugin-todo-list-common
   yarn --cwd packages/app add @internal/plugin-todo-list
   ```

3. 백엔드와 프론트엔드 플러그인을 애플리케이션에 포함한다.

   `packages/backend/src/index.ts`에 다음 변경을 적용한다.

   ```ts title="packages/backend/src/index.ts"
   import { createBackend } from '@backstage/backend-defaults';
   //...
   const backend = createBackend();
   //...
   /* highlight-add-start */
   // 권한 플러그인 설치
   backend.add(import('@backstage/plugin-permission-backend'));
   // 모두 허용 권한 정책 모듈 설치
   backend.add(
     import('@backstage/plugin-permission-backend-module-allow-all-policy'),
   );
   // todolist 플러그인 설치
   backend.add(import('@internal/plugin-todo-list-backend'));
   /* highlight-add-end */
   //...
   backend.start();
   ```

   `packages/app/src/App.tsx`에 다음 변경을 적용한다.

   ```tsx title="packages/app/src/App.tsx"
   /* highlight-add-next-line */
   import { TodoListPage } from '@internal/plugin-todo-list';
   //...

   const routes = (
     <FlatRoutes>
       {/* ... */}
       {/* highlight-add-next-line */}
       <Route path="/todo-list" element={<TodoListPage />} />
       {/* ... */}
     </FlatRoutes>
   );
   ```

이제 애플리케이션을 시작하면 `/todo-list` 페이지에 접속할 수 있다.

![Todo List 플러그인 페이지](../../assets/permissions/permission-todo-list-page.png)

---

## 새 플러그인 통합

UI를 이리저리 사용해 보면 다음 동작을 할 수 있다.

- 새 todo 항목 만들기(`POST /todos`)
- todo 항목 보기(`GET /todos`)
- 기존 todo 항목 수정(`PUT /todos`)

이 동작 하나하나에 인가를 적용해 보자.
