---
title: 알림과 통합
slug: docs/golden-path/plugins/integrations/notifications
description: Component의 현재 소유자에게 TODO 리마인더 보내기
sidebar:
  label: 알림
---

## 알림

### Backstage 알림이란?

[Backstage 알림](../../../notifications/index.md#about-notifications)은 사용자마다 앱 내 받은 편지함을 제공한다.
백엔드 플러그인은 알림 시스템에 그 받은 편지함에 메시지를 넣어 달라고 요청할 수 있다.

플러그인이 메시지와 [수신자](../../../notifications/index.md#about-notifications)를 정한다.
수신자는 한 사람이거나 소프트웨어 카탈로그의 Group일 수 있다.
플러그인이 Group에 알림을 보내면 알림 시스템이 그 Group에 속한 사용자에게 전달한다.

이 가이드에서 todo 플러그인은 TODO가 기한이 되면 리마인더를 보낸다.
`todo.forEntityRef`가 가리키는 Component를 찾고, 그 Component를 소유한 Group을 읽어 그 Group들에 리마인더를 보낸다.

```text
TODO reaches its due time
  -> find the related Component
  -> find the Groups that own the Component
  -> send the reminder to those Groups
```

TODO는 Component 참조를 저장하지만 Component의 소유자나 Group의 구성원은 저장하지 않는다.
todo 플러그인은 리마인더를 보낼 때 그 정보를 조회한다.
소유권이 바뀌면 다음 리마인더는 새 소유 Group에 간다.

## 소유 Group에 리마인더 보내기

### 사전 준비

시작하기 전에 다음을 확인한다.

- [검색](003-search.md)을 마친다.
- Group에 대한 `ownedBy` 관계가 있는 컴포넌트를 준비한다.

### 진행 내용

다음 작업을 한다.

1. 각 TODO에 기한과 "리마인더 전송" 시각을 추가한다.
2. TODO를 만들 때 호출자가 기한을 지정할 수 있게 한다.
3. 리마인더 기한이 된 TODO를 찾는 [스케줄 태스크](../../../backend-system/core-services/scheduler.md)를 실행한다.
4. 각 TODO의 Component를 현재 어떤 Group이 소유하는지 카탈로그에 묻는다.
5. 그 Group에 알림을 보낸다.
6. Backstage 받은 편지함에서 리마인더를 확인한다.

알림 서비스 패키지를 설치한다.

```shell
yarn workspace @internal/backstage-plugin-todo-backend add @backstage/plugin-notifications-node
```

### 1단계: 리마인더 상태 저장

기한과 리마인더를 보낸 시각을 추가한다.

```js title="plugins/todo-backend/migrations/<timestamp>_todo_reminders.js"
exports.up = async knex => {
  await knex.schema.alterTable('todo', table => {
    table.timestamp('due_at').nullable().index();
    table.timestamp('reminder_sent_at').nullable();
  });
};

exports.down = async knex => {
  await knex.schema.alterTable('todo', table => {
    table.dropColumn('due_at');
    table.dropColumn('reminder_sent_at');
  });
};
```

서비스와 데이터베이스 행 타입에 필드를 추가한다.

```diff title="plugins/todo-backend/src/services/TodoListService.ts"
 export interface TodoItem {
   id: string;
   title: string;
   createdBy: string;
   forEntityRef: string;
+  dueAt?: string;
+  reminderSentAt?: string;
   createdAt: string;
 }

 interface TodoDatabaseRow {
   id: string;
   title: string;
   created_by: string;
   for_entity_ref: string;
+  due_at: string | Date | null;
+  reminder_sent_at: string | Date | null;
   created_at: string;
 }
```

같은 파일의 행 매퍼를 갱신해 쓰기와 읽기에서 두 필드를 모두 다루게 한다.

```diff title="plugins/todo-backend/src/services/TodoListService.ts"
 private toDatabaseRow(todo: TodoItem): TodoDatabaseRow {
   return {
     id: todo.id,
     title: todo.title,
     created_by: todo.createdBy,
     for_entity_ref: todo.forEntityRef,
+    due_at: todo.dueAt ?? null,
+    reminder_sent_at: todo.reminderSentAt ?? null,
     created_at: todo.createdAt,
   };
 }

 private fromDatabaseRow(row: TodoDatabaseRow): TodoItem {
   return {
     id: row.id,
     title: row.title,
     createdBy: row.created_by,
     forEntityRef: row.for_entity_ref,
+    dueAt: toIsoString(row.due_at),
+    reminderSentAt: toIsoString(row.reminder_sent_at),
     createdAt: row.created_at,
   };
 }
```

PostgreSQL은 타임스탬프 컬럼을 `Date` 객체로, SQLite는 문자열로 반환한다.
매퍼 옆에 항상 ISO 문자열을 만들어 주는 헬퍼를 추가한다.

```ts title="plugins/todo-backend/src/services/TodoListService.ts"
function toIsoString(value: string | Date | null): string | undefined {
  return value === null ? undefined : new Date(value).toISOString();
}
```

`reminderSentAt`은 리마인더가 중복되는 것을 막는다.
알림이 리마인더를 받아들일 때까지 비어 있다가, 받아들이면 보낸 시각을 기록한다.

### 2단계: 기한 받기

생성 요청과 서비스 입력을 확장한다.

```diff title="plugins/todo-backend/src/router.ts"
 const todoSchema = z.object({
   title: z.string(),
   entityRef: z.string(),
+  dueAt: z.string().datetime().optional(),
 });
```

```diff title="plugins/todo-backend/src/services/TodoListService.ts"
 async createTodo(
   input: {
     title: string;
     entityRef: string;
+    dueAt?: string;
   },
   // ...
 ) {
   // ...
   const newTodo = {
     id,
     title,
     createdBy,
     forEntityRef,
+    dueAt: input.dueAt,
     createdAt: new Date().toISOString(),
   };
```

이 따라 하기에서 TODO 프론트엔드는 계속 읽기 전용이다.
확인 단계에서 터미널로 기존 생성 라우트에 `dueAt`을 보낸다.
다음 가이드에서는 스캐폴더가 두 번째 호출자가 된다.

스케줄 태스크가 사용하는 쿼리를 추가한다.

```ts title="plugins/todo-backend/src/services/TodoListService.ts"
async findDueReminders(options: { now: Date }): Promise<TodoItem[]> {
  const rows = await this.#database<TodoDatabaseRow>('todo')
    .whereNotNull('due_at')
    .whereNull('reminder_sent_at')
    .where('due_at', '<=', options.now.toISOString())
    .select();

  return rows.map(row => this.fromDatabaseRow(row));
}

async markReminderSent(request: { id: string; sentAt: Date }): Promise<void> {
  await this.#database<TodoDatabaseRow>('todo')
    .where({ id: request.id })
    .update({ reminder_sent_at: request.sentAt.toISOString() });
}
```

### 3단계: 스케줄 태스크 추가

현재 소유권을 찾고 리마인더를 보내는 데 필요한 서비스에 의존하게 한다.

```ts title="plugins/todo-backend/src/plugin.ts"
import { notificationService } from '@backstage/plugin-notifications-node';
import { catalogServiceRef } from '@backstage/plugin-catalog-node';
import { fireDueTodoReminders } from './reminders/fireDueTodoReminders';

// env.registerInit 안에서:
deps: {
  auth: coreServices.auth,
  catalog: catalogServiceRef,
  logger: coreServices.logger,
  notifications: notificationService,
  scheduler: coreServices.scheduler,
  todoList: todoListServiceRef,
  // ...기존 의존성
},
async init({ auth, catalog, logger, notifications, scheduler, todoList }) {
  await scheduler.scheduleTask({
    id: 'todo-owner-reminders',
    frequency: { minutes: 1 },
    timeout: { minutes: 1 },
    fn: () =>
      fireDueTodoReminders({
        auth,
        catalog,
        logger,
        notifications,
        todoList,
      }),
  });

  // ...라우터 등록
}
```

1분 간격은 따라 하기를 빠르게 테스트하기 위한 값이다.
프로덕션 앱에서 리마인더가 바로 도착할 필요가 없다면 태스크를 더 드물게 실행해도 된다.

### 4단계: 소유자 확인과 전송

스케줄 태스크 구현을 만든다.

```ts title="plugins/todo-backend/src/reminders/fireDueTodoReminders.ts"
import type { AuthService, LoggerService } from '@backstage/backend-plugin-api';
import { parseEntityRef, RELATION_OWNED_BY } from '@backstage/catalog-model';
import type { CatalogService } from '@backstage/plugin-catalog-node';
import type { NotificationService } from '@backstage/plugin-notifications-node';
import type { todoListServiceRef } from '../services/TodoListService';

export async function fireDueTodoReminders(options: {
  auth: AuthService;
  catalog: CatalogService;
  logger: LoggerService;
  notifications: NotificationService;
  todoList: typeof todoListServiceRef.T;
}) {
  const due = await options.todoList.findDueReminders({ now: new Date() });
  const credentials = await options.auth.getOwnServiceCredentials();

  for (const todo of due) {
    const entity = await options.catalog.getEntityByRef(todo.forEntityRef, {
      credentials,
    });
    if (!entity) {
      options.logger.warn(
        `Skipping TODO reminder because ${todo.forEntityRef} was not found`,
      );
      continue;
    }

    const ownerGroupRefs = (entity.relations ?? [])
      .filter(relation => relation.type === RELATION_OWNED_BY)
      .map(relation => relation.targetRef)
      .filter(
        ref => parseEntityRef(ref).kind.toLocaleLowerCase('en-US') === 'group',
      );

    if (ownerGroupRefs.length === 0) {
      options.logger.warn(
        `Skipping TODO reminder because ${todo.forEntityRef} has no Group owner`,
      );
      continue;
    }

    const { kind, namespace, name } = parseEntityRef(todo.forEntityRef);
    await options.notifications.send({
      recipients: {
        type: 'entity',
        entityRef: ownerGroupRefs,
      },
      payload: {
        title: `TODO reminder: ${todo.title}`,
        description: `Due for ${todo.forEntityRef}`,
        link: `/catalog/${namespace}/${kind}/${name}/todos`,
        severity: 'normal',
        topic: 'todo.reminder',
        scope: `todo.reminder:${todo.id}`,
      },
    });

    await options.todoList.markReminderSent({
      id: todo.id,
      sentAt: new Date(),
    });
  }
}
```

`logger: coreServices.logger`를 플러그인 의존성에 추가하고 다른 서비스와 함께 `fireDueTodoReminders`에 전달한다.

소유 Group 참조를 알림에 그대로 보낸다.
todo 플러그인이 그 Group의 구성원을 한 명씩 조회할 필요는 없다.
그 일은 알림이 한다.
소유 Group 여러 곳에 같은 사람이 속해 있어도 그 사람은 알림을 한 번만 받는다.

`scope` 값은 이 리마인더에 고정된 식별자를 준다.
스케줄 태스크가 같은 리마인더를 다시 보내려 하면, 알림은 받은 편지함에 중복 항목을 추가하지 않고 기존 알림을 갱신한다.

### 5단계: 리마인더 확인

1. 권한 가이드의 소유자 아이덴티티를 설정하고 Backstage를 다시 시작한다.
2. 그 아이덴티티가 소유한 Component를 골라, 2분 뒤가 기한인 TODO를 만든다.

   ```shell
   ENTITY_REF=component:default/example-website
   DUE_AT=$(node -e 'console.log(new Date(Date.now() + 120000).toISOString())')
   BACKSTAGE_TOKEN=$(curl -s http://localhost:7007/api/auth/guest/refresh | jq -r '.backstageIdentity.token')

   curl http://localhost:7007/api/todo/todos \
     -H "Authorization: Bearer $BACKSTAGE_TOKEN" \
     -H "Content-Type: application/json" \
     --data "$(jq -n \
       --arg entityRef "$ENTITY_REF" \
       --arg dueAt "$DUE_AT" \
       '{title: "Review onboarding docs", entityRef: $entityRef, dueAt: $dueAt}')"
   ```

   `ENTITY_REF`를 고른 Component로 바꾼다.

3. TODO가 Component의 **Todos** 탭과 검색에 나타나는지 확인한다.
4. 스케줄 태스크가 실행될 때까지 기다린 뒤 알림 받은 편지함을 연다.
5. 리마인더가 하나 나타나고 Component의 **Todos** 탭으로 연결되는지 확인한다.
6. 스케줄 실행이 한 번 더 지나도록 기다려 중복 항목이 생기지 않는지 확인한다.
7. 권한 가이드의 소유자가 아닌 아이덴티티로 바꿔, 링크로 TODO가 보이지 않는지 확인한다.

현재 소유권을 확인하려면 컴포넌트의 디스크립터에서 소유자를 바꾸고 카탈로그를 갱신한 뒤 기한이 있는 TODO를 하나 더 만든다.
TODO에는 소유자 참조가 저장되어 있지 않으므로 다음 리마인더는 새 소유 Group에 가야 한다.

### 정리

TODO에 기한을 추가하고, 기한이 된 리마인더를 찾는 스케줄 태스크를 추가했다.
태스크는 리마인더를 보내기 전에 카탈로그에 Component를 현재 소유한 Group을 묻고, Component의 **Todos** 탭으로 연결되는 받은 편지함 알림을 하나 보낸다.

이후 리마인더는 카탈로그의 소유권 변경을 따르고, 반복 실행해도 중복 알림이 생기지 않는다.

## 더 읽을거리

이 가이드는 백엔드 플러그인에서 앱 내 알림을 보내는 일반적인 경우를 다룬다.
이메일이나 Slack 전달, 알림 설정, Backstage 밖 시스템이 보내는 메시지는 [알림 사용법](../../../notifications/usage.md)과 [프로세서](../../../notifications/processors.md) 가이드에서 이어서 다룬다.

[스캐폴더](005-scaffolder.md)에서는 소프트웨어 템플릿으로 소유자에게 보이는 온보딩 TODO를 만든다.
