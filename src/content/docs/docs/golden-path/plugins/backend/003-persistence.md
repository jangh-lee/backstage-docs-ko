---
title: 할 일 영속화하기
slug: docs/golden-path/plugins/backend/persistence
description: 백엔드 플러그인에 데이터베이스 영속성을 추가하는 방법
---

## 플러그인 상태를 영구히 저장하기

Backstage 백엔드를 재시작하면 할 일 목록이 사라지는 것을 봤을 것이다. `yarn start`를 다시 실행하지 않고 백엔드를 재시작하려면 `yarn start`를 실행 중인 터미널에서 ENTER를 누른다. 그러면 Backstage 백엔드가 완전히 재시작되어 메모리에 있던 데이터는 모두 지워지고 모든 것이 처음부터 다시 시작된다. 데이터베이스만은 예외다.

생성된 앱은 로컬 개발에 임시 PostgreSQL 데이터베이스를 쓴다. 플러그인이 할 일을 이 데이터베이스에 저장하면, 같은 `yarn start` 세션 안에서는 백엔드를 다시 불러와도 할 일이 남는다. 새 세션을 시작하면 데이터베이스는 비어 있다.

### 저장된 데이터는 어떤 모양일까?

데이터베이스에 쓰려면 테이블이 필요하고, 그러려면 무엇을 저장할지 먼저 간단히 정해야 한다. `title`, `id`, `createdBy`, `createdAt` 키로 이뤄진 할 일 객체는 데이터베이스 스키마와 1:1로 대응시키기에 알맞다.

## 플러그인에 `databaseService` 추가하기

### 기본 배선

먼저 `databaseService`를 쓰는 일반적인 흐름을 연결해 두자.

먼저 `databaseService` 서비스 의존성을 추가한다.

```diff title="src/services/TodoListService.ts"

export const todoListServiceRef = createServiceRef<Expand<TodoListService>>({
  id: 'todo.list',
  defaultFactory: async service =>
    createServiceFactory({
      service,
      deps: {
        logger: coreServices.logger,
        catalog: catalogServiceRef,
+        database: coreServices.database,
      },
      async factory(deps) {
        return TodoListService.create(deps);
      },
    }),
});
```

그다음 이를 서비스에 추가한다.

```diff title="src/services/TodoListService.ts"
+import type { Knex } from 'knex';
import {
  coreServices,
  createServiceFactory,
  createServiceRef,
  LoggerService,
+ DatabaseService,
} from '@backstage/backend-plugin-api';

export class TodoListService {
+  readonly #database: Knex;

-  readonly #storedTodos = new Array<TodoItem>();

-  static create(options: {
+  static async create(options: {
    logger: LoggerService;
    catalog: typeof catalogServiceRef.T;
+    database: DatabaseService;
  }) {
+    const knex = await options.database.getClient();
-    return new TodoListService(options.logger, options.catalog);
+    return new TodoListService(options.logger, options.catalog, knex);
  }

  private constructor(
    logger: LoggerService,
    catalog: typeof catalogServiceRef.T,
+    database: Knex,
  ) {
    this.#logger = logger;
    this.#catalog = catalog;
+    this.#database = database;
  }
```

이제 데이터베이스와 통신할 수 있는, 다른 플러그인과 분리된 `knex` 클라이언트가 생겼다.

### 테이블 만들기

그런데 데이터베이스에 테이블이 없으면 `knex` 클라이언트가 할 수 있는 일이 별로 없다. _마이그레이션_ 을 만들어야 한다. Knex는 마이그레이션을 JavaScript/TypeScript 파일로 저장하고, `knex.migrate.latest()`를 호출할 때 이 파일을 실행한다. 기본적으로 `migrations/` 디렉터리에 저장한다.

시작해 보자. 먼저 `knex` CLI와 가져온 `Knex` 타입을 모두 쓸 수 있도록 `knex`를 의존성으로 설치한다.

```bash
yarn workspace @internal/backstage-plugin-todo-backend add knex
```

이제 다음 명령을 실행하면 `migrations/` 디렉터리에 파일이 스캐폴딩된다.

```bash
yarn workspace @internal/backstage-plugin-todo-backend knex migrate:make init --migrations-directory ./migrations
```

다음과 같은 메시지가 출력된다.

```bash
Created Migration: ~/Projects/backstage/backstage/plugins/todo-backend/migrations/20260323130057_init.js
```

이 파일을 열어 보자.

```js
/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function up(knex) {
  // await knex.schema...
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function down(knex) {
  // await knex.schema...
};
```

`up`과 `down` 두 함수가 있다. `up`은 마이그레이션을 적용할 때 호출하고, `down`은 앞서 적용한 마이그레이션을 되돌릴 때 쓴다. 두 함수는 서로 되돌릴 수 있어야 한다. `up`을 호출한 뒤 `down`을 호출하면 데이터베이스가 대체로 두 명령을 실행하기 전과 같은 상태여야 한다.

테이블을 만들어 보자.

```diff
- exports.up = function up(knex) {
+ exports.up = async function up(knex) {
+  await knex.schema.createTable('todo', table => {
+    table.uuid('id').primary();
+    table.string('created_by', 255).notNullable();
+    table.string('title').notNullable();
+    table.datetime('created_at').defaultTo(knex.fn.now()).notNullable();

+    table.index(['created_by'], 'todo_user_idx');
  });
};
```

`camelCase`가 아니라 `snake_case`를 쓰는 점에 주목하자. SQL은 관례상 이렇게 쓴다.

`down` 마이그레이션도 빠뜨리지 말고 추가하자.

```diff
/**
 * @param {import('knex').Knex} knex
 */
- exports.down = function up(knex) {
+ exports.down = async function down(knex) {
+  await knex.schema.dropTable('todo');
};
```

이제 `knex` 클라이언트가 이 마이그레이션을 자동으로 적용하도록 해야 한다. 플러그인의 `init` 함수에 `database` 서비스를 추가한다.

```diff title="src/plugin.ts"
import {
coreServices,
createBackendPlugin,

+ resolvePackagePath,
  } from '@backstage/backend-plugin-api';

// ...

      deps: {
        httpAuth: coreServices.httpAuth,
        httpRouter: coreServices.httpRouter,

+        logger: coreServices.logger,
+        database: coreServices.database,
        todoList: todoListServiceRef,
      },

-      async init({ httpAuth, httpRouter, todoList }) {

+      async init({ httpAuth, logger, httpRouter, database, todoList }) {
+        const knex = await database.getClient();
+
+        if (!database.migrations?.skip) {
+          logger.info('Running database migrations...');
+
+          const migrationsDir = resolvePackagePath(
+            '@internal/backstage-plugin-todo-backend',
+            'migrations',
+          );
+
+          await knex.migrate.latest({
+            directory: migrationsDir,
+          });
+        }

        httpRouter.use(
          await createRouter({
            httpAuth,
            todoList,
          }),
        );

```

작성한 코드를 하나씩 살펴보자.

1. `database.migrations?.skip`: 설정으로 마이그레이션을 건너뛸 수 있게 하는 관례다.
1. `const migrationsDir = resolvePackagePath`: 환경과 관계없이 올바른 마이그레이션 디렉터리를 전달한다.
1. `await knex.migrate.latest(`: 마이그레이션을 실제로 실행한다. 위에서 작성한 `up` 메서드를 호출한다.

한 가지 더 해야 한다.

```diff title="package.json"
"files": [
-    "dist"
+    "dist",
+    "migrations"
  ],
```

이렇게 하면 플러그인의 마이그레이션이 모든 사용자에게서 동작한다.

자세한 내용이 궁금하다면 [Knex 마이그레이션 문서](https://knexjs.org/guide/migrations.html#migration-cli) 전체를 참고하자.

### 타입 정의하기

테이블이 생겼으니 런타임 비호환을 막도록 이 테이블의 타입을 추가해야 한다. 여기서는 직접 작성한다.

```diff title="src/services/TodoListService.ts"
+export interface TodoDatabaseRow {
+  title: string;
+  id: string;
+  created_by: string;
+  created_at: string;
+}

export interface TodoItem {
  title: string;
  id: string;
  createdBy: string;
  createdAt: string;
}
```

위의 데이터베이스 스키마와 맞아야 하므로 스네이크 케이스로 바뀐 점에 주목하자. 이제 쓸 때는 `TodoItem`을 `TodoDatabaseRow`로, 읽을 때는 `TodoDatabaseRow`를 `TodoItem`으로 변환해야 한다.

```diff title="src/services/TodoListService.ts"
  private constructor(
    logger: LoggerService,
    catalog: typeof catalogServiceRef.T,
    database: Knex,
  ) {
    this.#logger = logger;
    this.#catalog = catalog;
    this.#database = database;
  }

+  private toDatabaseRow(todo: TodoItem): TodoDatabaseRow {
+    return {
+      id: todo.id,
+      title: todo.title,
+      created_by: todo.createdBy,
+      created_at: todo.createdAt,
+    };
+  }

+  private fromDatabaseRow(row: TodoDatabaseRow): TodoItem {
+    return {
+      id: row.id,
+      title: row.title,
+      createdBy: row.created_by,
+      createdAt: row.created_at,
+    };
+  }
```

이것으로 끝이다. 이제 데이터베이스에서 실제로 읽고 쓸 준비가 됐다.

### 테이블에 쓰기

테이블을 만드는 일은 꽤 큰 작업이었다. 다행히 테이블에 쓰는 일은 훨씬 쉽다.

```diff title="src/services/TodoListService.ts"

  async createTodo(
    // ...
    const id = crypto.randomUUID();
    const createdBy = options.credentials.principal.userEntityRef;
    const newTodo = {
      title,
      id,
      createdBy,
      createdAt: new Date().toISOString(),
    };

-    this.#storedTodos.push(newTodo);
+    await this.#database
+      .insert(this.toDatabaseRow(newTodo))
+      .into('todo');

    return newTodo;
  }
```

서비스 호출이 `this.#storedTodos` 대신 `this.#database`를 쓰도록 바꿨을 뿐이다.

### 테이블에서 읽기

데이터베이스에 데이터가 들어갔으니, 다시 꺼내려면 어떻게 해야 할까?

```diff title="src/services/TodoListService.ts"

  async listTodos(): Promise<{ items: TodoItem[] }> {
-    return { items: Array.from(this.#storedTodos) };
+    const rows = await this.#database('todo').select();
+    return { items: rows.map(row => this.fromDatabaseRow(row)) };
  }

  async getTodo(request: { id: string }): Promise<TodoItem> {
-    const todo = this.#storedTodos.find(item => item.id === request.id);
+    const item = await this.#database('todo').where({ id: request.id }).first();
-    if (!todo) {
+    if (!item) {
      throw new NotFoundError(`No todo found with id '${request.id}'`);
    }
-    return todo;
+    return this.fromDatabaseRow(item);
  }
```

이것으로 끝이다.

## 변경 사항 테스트하기

이 흐름을 확인하려면 [이 가이드의 지난 절](./002-poking-around.md#testing-locally)에서 실행한 명령을 그대로 쓴다.

모든 것이 올바르게 동작하면 지난번과 같은 응답이 나온다.
