---
title: Git에서 추적하는 할 일
slug: docs/golden-path/plugins/backend/reading-from-source
description: 소스 코드 리포지터리의 할 일을 플러그인으로 수집하는 방법
sidebar:
  label: SCM과 통합하기
---

문제: 사용자의 리포지터리 곳곳에 `// TODO:` 주석이 흩어져 있고, 사용자는 이를 직접 만든 할 일과 함께 보고 싶어 한다. Backstage는 카탈로그 엔티티의 `backstage.io/source-location` 어노테이션으로 각 컴포넌트가 어디에 있는지 이미 알고 있다. 따라서 사용자가 소유한 컴포넌트의 소스를 가져와 이 주석을 모을 수 있다.

이를 위해 세 가지가 필요하다.

1. SCM 프로바이더(GitHub, GitLab 등)와 통신할 **자격 증명**.
2. 대상 리포지터리를 **찾는** 방법.
3. 리포지터리의 내용을 **가져오는** 방법.

Backstage는 `integrations` 설정과 `urlReader` 코어 서비스로 이 세 가지를 모두 제공한다.

## 인증하기

`urlReader` 서비스는 설정의 `integrations` 블록을 보고 SCM마다 인증하는 방법을 알아낸다. 인증 코드를 직접 작성할 필요는 없다. 호스트를 한 번 등록하면 `urlReader`를 거치는 모든 호출이 알맞은 토큰을 가져다 쓴다.

로컬 개발에서는 `app-config.local.yaml`에 통합을 정의한다. 파일이 없으면 프로젝트 루트에 만든다. 이 파일은 Git이 무시하므로 개인 액세스 토큰(Personal Access Token)을 그대로 붙여 넣어도 커밋되거나 공유되는 파일에 들어가지 않는다.

```yaml title="app-config.local.yaml"
integrations:
  github:
    - host: github.com
      token: ghp_yourPersonalAccessTokenHere
```

스캔할 리포지터리로만 범위를 좁히고 리포지터리 권한은 **Contents: Read-only**와 **Commit statuses: Read-only**만 준 [세분화된 개인 액세스 토큰](https://docs.github.com/en/authentication/keeping-your-account-secure/managing-your-personal-access-tokens#creating-a-fine-grained-personal-access-token)을 쓴다. `repo` 스코프를 가진 클래식 토큰은 계정이 접근할 수 있는 모든 리포지터리에 쓰기 권한을 주므로 피한다. 공개 리포지터리만 쓰는 환경에서는 토큰을 아예 생략해도 된다.

여기서는 커밋되는 `app-config.yaml`을 일부러 건드리지 않는다. 프로덕션 배포에서는 개인 토큰 대신 [GitHub 앱](https://backstage.io/docs/integrations/github/github-apps)을 써야 한다. Backstage에 필요한 리포지터리에만 설치하고 **Contents**와 **Commit statuses**를 읽기 전용으로 허용한다. URL 리더는 비공개 리포지터리의 종합 커밋 상태도 요청하므로 Contents만으로는 부족하다. 이 경우에도 앱과 함께 자격 증명을 배포해야 하지만, 자격 증명이 자동으로 교체되고 특정 사용자에게 묶이지 않는다. 개발용 토큰을 커밋되는 파일에 넣으면 개인 토큰 설정이 모든 환경에 퍼진다.

### 누가 무엇을 읽을 수 있는가

동기화는 사용자의 자격 증명이 아니라 백엔드의 자격 증명으로 리포지터리를 읽는다. Backstage는 사용자가 그 리포지터리를 직접 열 수 있는지 확인하지 않는다. Component를 등록할 수 있는 사람은 누구나 `backstage.io/source-location` 어노테이션을 백엔드 자격 증명으로 읽을 수 있는 아무 리포지터리로 지정하고, 자기 Group을 소유자로 두고, 동기화를 실행할 수 있다. 그러면 그 리포지터리의 TODO 주석을 해당 Group이 읽을 수 있게 된다.

동기화를 켜기 전에 이 동작이 조직의 신뢰 모델과 맞는지 확인한다.

- 예를 들어 `catalog.location.create` 권한 정책으로 카탈로그 엔티티를 등록할 수 있는 사람을 제한한다. 엔티티의 디스크립터 파일을 수정할 수 있는 사람은 소스 로케이션도 바꿀 수 있으므로, 쓰기 권한을 직접 관리하는 리포지터리에서만 엔티티를 가져온다.
- 앞서 설명한 대로, 통합 자격 증명의 범위를 모든 Component 소유자에게 공개해도 되는 리포지터리로 한정한다.

같은 패턴이 `gitlab`, `bitbucketCloud`, `bitbucketServer`, `azure`에도 적용된다. 전체 목록은 [통합 참조](https://backstage.io/docs/integrations/)를 참고한다.

## 조회하기

인증은 준비됐으니 _어느_ 리포지터리를 스캔할지 알아야 한다. 카탈로그를 활용한다. 사용자가 자기 할 일을 요청하면 사용자가 소유한 컴포넌트를 찾아 각각의 `backstage.io/source-location` 어노테이션을 읽는다.

먼저 이미 있는 카탈로그 클라이언트와 함께 `urlReader` 서비스를 `TodoListService`에 연결한다.

```diff title="src/services/TodoListService.ts"
 import {
   coreServices,
   createServiceFactory,
   createServiceRef,
   LoggerService,
   DatabaseService,
+  UrlReaderService,
 } from '@backstage/backend-plugin-api';

 export const todoListServiceRef = createServiceRef<Expand<TodoListService>>({
   id: 'todo.list',
   defaultFactory: async service =>
     createServiceFactory({
       service,
       deps: {
         logger: coreServices.logger,
         catalog: catalogServiceRef,
         database: coreServices.database,
+        urlReader: coreServices.urlReader,
+        userInfo: coreServices.userInfo,
       },
       async factory(deps) {
         return TodoListService.create(deps);
       },
     }),
 });
```

`urlReader`와 `userInfo`도 이전 단계에서 `database`를 연결한 것과 같은 방식으로 생성자에 연결한다.

다음으로 백엔드에 `@backstage/catalog-model`을 추가한다. 그런 다음 호출한 사용자나 사용자가 속한 Group이 소유한 컴포넌트를 카탈로그에 요청하고, 그 소스 로케이션을 반환하는 메서드를 추가한다.

```shell
yarn workspace @internal/backstage-plugin-todo-backend add @backstage/catalog-model
```

```ts title="src/services/TodoListService.ts"
import {
  getEntitySourceLocation,
  stringifyEntityRef,
} from '@backstage/catalog-model';
import type { BackstageCredentials } from '@backstage/backend-plugin-api';
import type { BackstageUserPrincipal } from '@backstage/backend-plugin-api';

async listOwnedSources(options: {
  // 사용자 주체 타입으로 지정한다. 여기에 오기 전에 라우터가
  // 이미 `allow: ['user']`를 강제한다.
  credentials: BackstageCredentials<BackstageUserPrincipal>;
}): Promise<{ entityRef: string; url: string }[]> {
  // Component는 보통 사용자가 아니라 Group이 소유한다.
  // 그래서 사용자 본인만이 아니라 사용자의 모든 소유권 참조로 필터링한다.
  const { ownershipEntityRefs } = await this.#userInfo.getUserInfo(
    options.credentials,
  );

  // 카탈로그 클라이언트는 빈 필터 값을 아무것도 일치시키지 않는 조건으로
  // 쓰지 않고 버린다. 이 가드가 없으면 아래 쿼리가 모든 Component를
  // 반환한다. 소유권 참조가 없는 사용자는 소유한 소스도 없다.
  if (ownershipEntityRefs.length === 0) {
    return [];
  }

  const { items } = await this.#catalog.getEntities(
    {
      filter: {
        kind: 'Component',
        'relations.ownedBy': ownershipEntityRefs,
      },
      fields: ['kind', 'metadata', 'spec'],
    },
    // 카탈로그가 인가를 강제하도록 호출자의 자격 증명을 전달한다.
    // 요청 핸들러 안에서는 익명 자격 증명으로 카탈로그를 읽지 않는다.
    { credentials: options.credentials },
  );

  return items
    .map(entity => {
      try {
        // `getEntitySourceLocation`은 `backstage.io/source-location`을 해석하고,
        // 없으면 `backstage.io/managed-by-location`으로 대체한다.
        const { type, target } = getEntitySourceLocation(entity);
        if (type !== 'url') return undefined;
        return {
          entityRef: stringifyEntityRef(entity),
          url: target,
        };
      } catch {
        return undefined;
      }
    })
    .filter((s): s is { entityRef: string; url: string } => Boolean(s));
}
```

## 가져오기

`urlReader`는 `readUrl`, `readTree`, `search` 세 메서드를 제공한다. 무엇을 원하는지에 따라 알맞은 메서드가 다르다.

| 메서드     | 사용하는 경우                                               |
| ---------- | ----------------------------------------------------------- |
| `readUrl`  | 원하는 파일의 정확한 경로를 아는 경우.                      |
| `readTree` | 디렉터리나 리포지터리의 모든 파일이 필요한 경우.            |
| `search`   | glob에 맞는 파일이 필요한 경우(여기서 필요한 방식).         |

락 파일이나 바이너리는 빼고 소스 파일만 가져오도록 `search`를 쓴다.

```ts title="src/services/TodoListService.ts"
private static readonly TODO_PATTERN =
  /\b(?:TODO|FIXME)(?:\(([^)]*)\))?:?\s*(.*)/;

// 동기화 1회당 처리 한도. 한도가 없으면 요청 하나가 사용자가 소유한
// 모든 리포지터리의 모든 파일을 스캔해서 Backstage 인스턴스 전체의
// 통합 호출 제한(rate limit)을 소진할 수 있다. 이 카운터는 파일을
// 내려받아 버퍼에 올린 뒤에 동작하므로 다운로드 크기나 최대 메모리는
// 제한하지 못한다.
private static readonly MAX_FILES = 500;
private static readonly MAX_BYTES = 10 * 1024 * 1024;
private static readonly MAX_TODOS = 500;
// 아무것도 찾지 못하는 검색도 API 호출과 아카이브 다운로드 비용이 들 수
// 있으므로, 일치 개수뿐 아니라 검색 횟수와 전체 시간도 제한한다.
private static readonly MAX_SOURCES = 25;
private static readonly SYNC_TIMEOUT_MS = 60_000;

async syncTodosFromSource(options: {
  credentials: BackstageCredentials<BackstageUserPrincipal>;
}): Promise<{ items: TodoItem[] }> {
  const sources = await this.listOwnedSources(options);
  const discovered: DiscoveredTodo[] = [];
  let filesRead = 0;
  let bytesRead = 0;

  if (sources.length > TodoListService.MAX_SOURCES) {
    throw new InputError(
      `Sync covers ${sources.length} source locations; the limit is ${TodoListService.MAX_SOURCES}`,
    );
  }
  // 최선 노력(best-effort) 취소다. 시그널을 검색 요청에 전달하지만
  // 그 안의 일부 프로바이더 요청은 이를 무시하므로 엄격한 마감 시간은 아니다.
  const signal = AbortSignal.timeout(TodoListService.SYNC_TIMEOUT_MS);

  for (const { entityRef, url } of sources) {
    signal.throwIfAborted();
    // `urlReader.search`는 이 glob을 프로바이더별 API 호출(GitHub Trees,
    // GitLab Repository 등)로 바꾸고 `integrations`의 토큰을 사용한다.
    // 호스트별로 따로 연결할 필요가 없다.
    const { files } = await this.#urlReader.search(
      `${url.replace(/\/$/, '')}/**/*.{ts,tsx,js,jsx,go,py,java}`,
      { signal },
    );

    for (const file of files) {
      if (filesRead >= TodoListService.MAX_FILES) {
        throw new InputError(
          `Sync stopped after ${TodoListService.MAX_FILES} files; narrow the source locations you own`,
        );
      }
      const buffer = await file.content();
      filesRead += 1;
      bytesRead += buffer.length;
      if (bytesRead > TodoListService.MAX_BYTES) {
        throw new InputError(
          `Sync stopped after reading ${TodoListService.MAX_BYTES} bytes`,
        );
      }

      const lines = buffer.toString('utf8').split('\n');
      for (let i = 0; i < lines.length; i++) {
        const match = lines[i].match(TodoListService.TODO_PATTERN);
        if (!match) continue;
        if (discovered.length >= TodoListService.MAX_TODOS) {
          throw new InputError(
            `Sync found more than ${TodoListService.MAX_TODOS} TODOs`,
          );
        }

        // `TODO(name)`의 이름은 커밋 권한이 있는 누구나 쓸 수 있는 자유 텍스트다.
        // 제목에만 넣고 아이덴티티로는 쓰지 않는다.
        const [, author, title] = match;
        const text = title.trim() || lines[i].trim();
        discovered.push({
          todo: {
            id: crypto.randomUUID(),
            title: author?.trim() ? `${text} (comment by ${author.trim()})` : text,
            createdBy: options.credentials.principal.userEntityRef,
            createdAt: new Date().toISOString(),
          },
          // 반복 동기화가 알아볼 수 있도록 TODO를 찾은 위치를 기억한다.
          source: { entityRef, file: file.url, line: i + 1 },
        });
      }
    }
  }

  // 동기화 흐름이 행의 모양이나 충돌 해결 방식을 몰라도 되도록
  // 영속화는 `createTodos`에 맡긴다. 실제로 삽입된 TODO만 반환하므로
  // 반복 동기화는 새로 생긴 항목만 보고한다.
  const items = await this.createTodos(discovered);

  return { items };
}
```

사용자가 소유한 리포지터리의 자격 증명이 백엔드에 없으면, `search` 호출은 조용히 빈 결과를 반환하지 않고 명확한 오류와 함께 실패한다. 읽으려는 모든 호스트를 `integrations` 설정이 포함하는지 확인한다.

이 값들은 처리 한도이지 리소스 사용량의 엄격한 상한이 아니다. 소스 개수 한도는 검색 결과가 없어도 적용된다. 60초 시그널은 최선 노력 취소다. GitHub 커밋 상태나 기본 브랜치 조회 같은 일부 프로바이더 요청은 시그널을 받지 못해 시그널이 발동한 뒤에도 대기 상태로 남을 수 있다. 엄격한 마감 시간이 필요하면 나가는 요청에 전송 계층 타임아웃을 설정한다. `search`는 파일을 하나라도 반환하기 전에 아카이브 전체를 가져올 수 있고, `file.content()`는 바이트 수를 검사하기 전에 파일 전체를 메모리에 올린다. 그래서 아주 큰 리포지터리나 파일은 가드가 동작하기 전에 상당한 메모리나 대역폭을 쓸 수 있다. 프로덕션에서는 다운로드와 버퍼링 중에도 한도를 강제한다. 예를 들어 요청 타임아웃, 프록시의 크기 상한, 백엔드 프로세스의 메모리 한도를 쓴다. 한도에 걸리면 부분 결과를 저장하지 않고 오류와 함께 동기화를 멈추므로, 어떤 TODO가 건너뛰어졌는지 사용자가 헷갈리지 않는다. `InputError`는 `@backstage/errors`에서 가져오고, 한도는 리포지터리 규모에 맞게 조정한다. 이 한도는 요청 한 건의 비용을 제한할 뿐, 사용자가 요청을 여러 번 보내는 것까지 막지는 못한다. 프로덕션에서는 HTTP 라우트 대신 [스케줄된 태스크](../../../backend-system/core-services/scheduler.md)에서 동기화를 실행하거나, 사용자별로 라우트에 요청 제한을 건다.

## 한꺼번에 영속화하기

이전 단계의 `createTodo`는 행 하나만 처리한다. 동기화는 한 번에 수백 개를 만들 수 있고, 반복 실행해도 같은 TODO를 다시 삽입하지 않고 멱등하게 동작하길 원한다. 소스에서 찾은 TODO는 그것이 있는 위치로 식별하므로, 위치를 기록하고 중복은 데이터베이스가 거부하게 한다.

두 번째 마이그레이션을 만든다.

```bash
yarn workspace @internal/backstage-plugin-todo-backend knex migrate:make add_source_location --migrations-directory ./migrations
```

```js title="migrations/<timestamp>_add_source_location.js"
exports.up = async function up(knex) {
  await knex.schema.alterTable('todo', table => {
    // 직접 만든 TODO는 null이고, 동기화로 찾은 TODO는 값이 채워진다.
    table.string('entity_ref', 255).nullable();
    table.text('source_file').nullable();
    table.integer('source_line').nullable();

    // null 값은 충돌하지 않으므로 직접 만든 TODO는 영향을 받지 않는다.
    table.unique(['entity_ref', 'source_file', 'source_line'], {
      indexName: 'todo_source_location_uniq',
    });
  });
};

exports.down = async function down(knex) {
  await knex.schema.alterTable('todo', table => {
    table.dropUnique(
      ['entity_ref', 'source_file', 'source_line'],
      'todo_source_location_uniq',
    );
    table.dropColumn('entity_ref');
    table.dropColumn('source_file');
    table.dropColumn('source_line');
  });
};
```

동기화가 영속화 메서드에 넘기는 데이터의 모양을 정의하고, 메서드를 추가한다.

```ts title="src/services/TodoListService.ts"
interface DiscoveredTodo {
  todo: TodoItem;
  source: { entityRef: string; file: string; line: number };
}

async createTodos(todos: DiscoveredTodo[]): Promise<TodoItem[]> {
  // 일부 방언에서 Knex는 `.insert([])`를 거부한다. 그 오류를 처리하는 것보다
  // 왕복을 건너뛰는 편이 싸다. 호출자는 동기화 결과를 미리 거르지 않고
  // 그대로 넘기면 된다.
  if (todos.length === 0) return [];

  const rows: TodoDatabaseRow[] = await this.#database('todo')
    .insert(
      todos.map(({ todo, source }) => ({
        ...this.toDatabaseRow(todo),
        entity_ref: source.entityRef,
        source_file: source.file,
        source_line: source.line,
      })),
    )
    // 반복 동기화를 멱등하게 유지한다. 위치가 바뀌지 않은 TODO는 기존 행과
    // 충돌해 건너뛴다. 다른 줄로 옮겨진 TODO는 새 항목으로 취급한다.
    // 이를 처리하는 일은 이 통합의 범위를 벗어난다.
    .onConflict(['entity_ref', 'source_file', 'source_line'])
    .ignore()
    // 건너뛴 행은 반환되지 않으므로 실제로 삽입된 행만 나온다.
    .returning('*');

  return rows.map(row => this.fromDatabaseRow(row));
}
```

`returning('*')` 호출은 PostgreSQL과 SQLite에서 동작하며, `ignore()`로 건너뛴 충돌 행은 결과에서 빠진다. MySQL은 `returning`을 지원하지 않으므로, MySQL을 쓴다면 삽입된 행을 따로 조회해야 한다.

마지막으로 사용자가 동기화를 실행할 수 있도록 새 메서드를 라우터로 노출한다.

```diff title="src/router.ts"
+  router.post('/todos/sync', async (req, res) => {
+    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
+    const result = await todoList.syncTodosFromSource({ credentials });
+    res.status(200).json(result);
+  });
```

이제 플러그인이 사용자가 소유한 아무 컴포넌트를 가리키게 하고 `POST /api/todo/todos/sync`를 호출하면, 직접 쓴 할 일 옆에 TODO가 나타나는 것을 볼 수 있다.
