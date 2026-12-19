---
title: 증분 엔티티 프로바이더
description: 페이지네이션을 지원하는 대규모 데이터 소스용 증분 엔티티 프로바이더를 만드는 방법
---

페이지네이션은 지원하지만 메모리에 다 담기지 않을 수 있는 대규모 데이터 소스라면, 증분 엔티티 프로바이더가 여러 번의 "버스트(burst)"에 걸쳐 데이터를 페이지 단위로 수집한다. 전체 데이터 집합을 한꺼번에 들고 있지 않고도 삭제와 갱신을 처리하므로 소스 크기와 관계없이 메모리 사용량을 예측할 수 있다.

## 증분 엔티티 프로바이더를 쓰는 이유

표준 [엔티티 프로바이더](entity-providers.md)는 `delta`와 `full` 두 가지 변경(mutation)을 제공한다. 둘 다 아주 큰 데이터 소스(레코드 10만 개 이상)를 다룰 때 한계가 있다.

- `full` 변경은 차이를 계산하려고 모든 엔티티를 메모리에 올려야 한다. 규모가 커지면 프로세스 메모리가 바닥날 수 있다.
- `delta` 변경은 메모리 문제를 피하지만 이벤트를 놓치지 않는다고 보장할 수 없다. DELETE 이벤트가 도착할 때 Backstage 인스턴스가 내려가 있으면 카탈로그는 일관성이 깨진 상태가 된다.
- `delta` 변경을 쓰더라도 처음 엔티티 목록을 만들 방법은 여전히 필요하다. 예를 들어 웹훅으로 GitHub의 모든 리포지터리를 수집하더라도 시작 집합은 따로 있어야 한다.
- `full` 변경으로 많은 엔티티를 한꺼번에 커밋하면 처리 큐가 넘치고 다른 프로바이더의 처리가 늦어진다.

증분 엔티티 프로바이더는 `delta` 변경과 마크 앤 스윕(mark-and-sweep) 방식을 함께 써서 이 문제를 모두 해결한다.

## 동작 방식

증분 엔티티 프로바이더는 `full` 변경 한 번 대신 짧은 버스트를 여러 번 실행한다. 버스트가 끝날 때마다 다음을 한다.

1. 받은 엔티티를 데이터베이스에 하나씩 표시(mark)한다.
1. `delta` 변경으로 엔티티를 커밋한다.

프로바이더는 설정한 간격만큼 기다린 뒤 다음 버스트로 넘어간다.

소스에 더 이상 결과가 없으면, 프로바이더는 이전에 커밋한 모든 엔티티를 현재 수집 주기에 표시한 엔티티와 비교한다. 표시되지 않은 엔티티는 삭제한다. 그다음 설정한 간격만큼 쉰 뒤 새 주기를 시작한다.

![증분 엔티티 프로바이더의 실행 흐름을 보여 주는 다이어그램](../../../assets/software-catalog/incremental-ingestion-diagram.png)

이 방식의 장점은 다음과 같다.

- 수집 지연 감소 — 버스트마다 엔티티를 커밋하므로 전체 데이터 집합을 다 읽기 전에도 카탈로그가 처리할 수 있다.
- 처리 파이프라인에 걸리는 부하 안정 — 버스트 사이의 쉬는 시간 덕분에 파이프라인이 과부하 없이 안정될 시간을 얻는다.
- 재시도와 백오프 내장 — 실패한 버스트는 설정 가능한 백오프 간격으로 자동 재시도한다.
- 고아 엔티티 방지 — 삭제된 엔티티는 마크 앤 스윕 방식으로 적은 메모리만 써서 제거한다.

## 요구 사항

증분 엔티티 프로바이더는 페이지 단위로 결과를 주는 데이터 소스를 위해 설계되었다. 버스트마다 페이지를 하나 이상 처리하려고 한다. 플러그인은 설정한 버스트 길이 안에서 가능한 한 많은 페이지를 가져오며, 반복할 때마다 다음 페이지를 위한 커서를 받기를 기대한다.

반복은 매번 다른 레플리카에서 일어날 수 있으며, 그에 따라 다음과 같은 조건이 붙는다.

- 커서는 JSON으로 직렬화할 수 있어야 한다(대부분의 RESTful 또는 GraphQL 기반 API에서는 문제가 되지 않는다).
- 클라이언트는 상태가 없어야 한다. 처리를 여러 레플리카에 분산할 수 있도록 반복할 때마다 클라이언트를 새로 만든다.
- 추가 데이터를 감당할 만큼 Postgres 저장 공간이 충분해야 한다.

<a id="installation"></a>

## 설치

1. Backstage 루트 디렉터리에서 패키지를 설치한다.

   ```sh
   yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-incremental-ingestion
   ```

1. 백엔드에 모듈을 추가한다.

   ```ts title="packages/backend/src/index.ts"
   const backend = createBackend();

   /* highlight-add-start */
   backend.add(
     import('@backstage/plugin-catalog-backend-module-incremental-ingestion'),
   );
   /* highlight-add-end */

   backend.start();
   ```

## 증분 엔티티 프로바이더 작성하기

증분 엔티티 프로바이더에는 메서드 세 개가 필요하다.

- `getProviderName` — 다른 프로바이더와 충돌하지 않도록 고유한 이름.
- `around` — 반복 과정을 감싸고 준비와 정리를 맡는다(예: API 클라이언트 생성).
- `next` — 커서를 앞으로 옮기며 엔티티의 특정 페이지를 가져온다.

전체 인터페이스는 다음과 같다.

```ts
interface IncrementalEntityProvider<TCursor, TContext> {
  getProviderName(): string;
  next(
    context: TContext,
    cursor?: TCursor,
  ): Promise<EntityIteratorResult<TCursor>>;
  around(burst: (context: TContext) => Promise<void>): Promise<void>;
}
```

이 안내에서는 가상의 페이지네이션 API와 통신하는 증분 엔티티 프로바이더를 만든다.

### 타입 정의

API 클라이언트, 그 응답, 페이지네이션 상태를 추적하는 커서의 타입부터 정의한다.

```ts
interface MyApiClient {
  getServices(page: number): MyPaginatedResults<Service>;
}

interface MyPaginatedResults<T> {
  items: T[];
  totalPages: number;
}

interface Service {
  name: string;
}
```

### 클래스 준비

커서 타입과 컨텍스트 타입으로 프로바이더 클래스를 만든다. 커서는 페이지네이션 상태를 담고, 컨텍스트는 반복하는 동안 필요한 것(API 클라이언트 등)을 담는다.

```ts
import { IncrementalEntityProvider } from '@backstage/plugin-catalog-backend-module-incremental-ingestion';

interface Cursor {
  page: number;
}

interface Context {
  apiClient: MyApiClient;
}

export class MyIncrementalEntityProvider
  implements IncrementalEntityProvider<Cursor, Context>
{
  private readonly token: string;
  private readonly mySource: string;

  constructor(token: string, mySource: string) {
    this.token = token;
    this.mySource = mySource;
  }

  getProviderName() {
    return `MyIncrementalEntityProvider`;
  }
}
```

### `around` 구현

`around` 메서드는 페이지 반복 주기의 앞뒤에서 실행된다. 준비(클라이언트 생성, 커넥션 획득)와 정리에 쓴다.

```ts
async around(burst: (context: Context) => Promise<void>): Promise<void> {
  const apiClient = new MyApiClient(this.token);
  await burst({ apiClient });
  // 필요하면 여기에 정리 로직을 넣는다
}
```

### `next` 구현

`next` 메서드는 커서로 데이터 한 페이지를 가져와 결과를 엔티티로 바꾸고, 다음 커서 위치와 `done` 플래그를 함께 반환한다.

```ts
import {
  ANNOTATION_LOCATION,
  ANNOTATION_ORIGIN_LOCATION,
} from '@backstage/catalog-model';

async next(
  context: Context,
  cursor: Cursor = { page: 1 },
): Promise<EntityIteratorResult<Cursor>> {
  const { apiClient } = context;
  const location = `${this.getProviderName()}:${this.mySource}`;

  const data = await apiClient.getServices(cursor.page);
  const nextPage = cursor.page + 1;
  const done = nextPage > data.totalPages;

  const entities = data.items.map(item => ({
    entity: {
      apiVersion: 'backstage.io/v1beta1',
      kind: 'Component',
      metadata: {
        name: item.name,
        annotations: {
          [ANNOTATION_LOCATION]: location,
          [ANNOTATION_ORIGIN_LOCATION]: location,
        },
      },
      spec: {
        type: 'service',
        lifecycle: 'production',
        owner: 'unknown',
      },
    },
  }));

  return {
    done,
    entities,
    cursor: { page: nextPage },
  };
}
```

한 페이지에는 같은 엔티티가 많아야 한 번만 들어 있어야 한다. 한 페이지에 참조가 같은 엔티티가 둘 이상 있으면 마지막 것만 남고 경고가 로그에 남는다. 중복된 엔티티의 내용이 다르고 실행마다 순서가 일정하지 않으면 실행할 때마다 엔티티가 바뀔 수 있으므로, 프로바이더에서 중복을 제거한다. 이벤트 핸들러가 반환하는 엔티티에도 똑같이 적용된다.

## 증분 엔티티 프로바이더 설치하기

[설치](#installation) 단계를 마쳤으면 프로바이더용 백엔드 모듈을 만든다. 이 예에서는 `packages/backend/src/extensions/catalogCustomIncrementalIngestion.ts`에 둔다.

```ts title="packages/backend/src/extensions/catalogCustomIncrementalIngestion.ts"
import {
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { incrementalIngestionProvidersExtensionPoint } from '@backstage/plugin-catalog-backend-module-incremental-ingestion';

export const catalogModuleCustomIncrementalIngestionProvider =
  createBackendModule({
    pluginId: 'catalog',
    moduleId: 'custom-incremental-ingestion-provider',
    register(env) {
      env.registerInit({
        deps: {
          incrementalBuilder: incrementalIngestionProvidersExtensionPoint,
          config: coreServices.rootConfig,
        },
        async init({ incrementalBuilder, config }) {
          const token = config.getString('myApiClient.token');
          const myEntityProvider = new MyIncrementalEntityProvider(
            token,
            'production',
          );

          incrementalBuilder.addProvider({
            provider: myEntityProvider,
            options: {
              burstLength: { seconds: 3 },
              burstInterval: { seconds: 3 },
              restLength: { days: 1 },
              backoff: [
                { seconds: 5 },
                { seconds: 30 },
                { minutes: 10 },
                { hours: 3 },
              ],
              rejectRemovalsAbovePercentage: 5,
              rejectEmptySourceCollections: true,
            },
          });
        },
      });
    },
  });
```

`options` 오브젝트는 증분 수집 엔진의 동작 방식을 정한다.

- `burstLength` — 페이지를 읽는 버스트 한 번이 실행될 수 있는 시간. 짧게 유지한다.
- `burstInterval` — 버스트 사이의 쉬는 시간.
- `restLength` — 처음부터 다시 수집하기 전에 기다리는 시간.
- `backoff` — 오류가 난 뒤의 재시도 지연 시간. 순서대로 적용한다.
- `rejectRemovalsAbovePercentage` — 한 주기에 지정한 비율보다 많은 엔티티가 삭제되지 않게 막는다. 일부 결과만 반환하는 불안정한 업스트림 소스로부터 보호한다.
- `rejectEmptySourceCollections` — 엔티티가 하나도 없는 성공 응답을 거부해서, 이 소스의 카탈로그 항목이 실수로 모두 삭제되는 일을 막는다.

`packages/backend/src/index.ts`에 모듈을 추가한다.

```ts title="packages/backend/src/index.ts"
/* highlight-add-next-line */
import { catalogModuleCustomIncrementalIngestionProvider } from './extensions/catalogCustomIncrementalIngestion';

const backend = createBackend();

backend.add(
  import('@backstage/plugin-catalog-backend-module-incremental-ingestion'),
);
/* highlight-add-next-line */
backend.add(catalogModuleCustomIncrementalIngestionProvider);

backend.start();
```

## 관리용 라우트

증분 수집 플러그인은 실행 중에 프로바이더를 관리하는 REST 엔드포인트를 제공한다.

| 메서드 | 경로                                                   | 권한                       | 설명                                                                   |
| :----- | :----------------------------------------------------- | :------------------------- | :--------------------------------------------------------------------- |
| GET    | `/api/catalog/incremental/health`                      | `catalog.ingestion.read`   | 모든 증분 프로바이더의 상태를 확인한다.                                |
| GET    | `/api/catalog/incremental/providers`                   | `catalog.ingestion.read`   | 알려진 모든 증분 엔티티 프로바이더를 나열한다.                         |
| GET    | `/api/catalog/incremental/providers/:provider`         | `catalog.ingestion.read`   | 특정 프로바이더의 상태(resting, interstitial 등)를 확인한다.           |
| POST   | `/api/catalog/incremental/providers/:provider/trigger` | `catalog.ingestion.manage` | 프로바이더의 다음 동작을 즉시 실행한다.                                |
| POST   | `/api/catalog/incremental/providers/:provider/start`   | `catalog.ingestion.manage` | 현재 수집 주기를 멈추고 새 주기를 즉시 시작한다.                       |
| POST   | `/api/catalog/incremental/providers/:provider/cancel`  | `catalog.ingestion.manage` | 현재 수집 주기를 멈추고 24시간 뒤에 새 주기를 시작한다.                |
| DELETE | `/api/catalog/incremental/providers/:provider`         | `catalog.ingestion.manage` | 프로바이더의 모든 레코드를 삭제하고 24시간 뒤에 다시 시작한다.         |
| GET    | `/api/catalog/incremental/providers/:provider/marks`   | `catalog.ingestion.read`   | 현재 주기의 수집 표시를 조회한다.                                      |
| DELETE | `/api/catalog/incremental/providers/:provider/marks`   | `catalog.ingestion.manage` | 현재 주기의 수집 표시를 모두 삭제한다.                                 |
| POST   | `/api/catalog/incremental/cleanup`                     | `catalog.ingestion.manage` | 모든 프로바이더의 모든 레코드를 삭제하고 24시간 뒤에 다시 시작한다.    |

모든 경우에 `:provider`는 `getProviderName`이 반환하는 이름이다.

`@backstage/plugin-catalog-common/alpha` 패키지는 [권한 정책](../../../permissions/overview.md)에서 쓸 수 있도록 `catalogIngestionReadPermission`과 `catalogIngestionManagePermission`을 내보낸다. 카탈로그 백엔드는 이 권한을 자동으로 등록한다. Backstage는 기본적으로 기본(basic) 권한을 허용하므로, 이 작업을 제한하려면 반드시 정책을 설정해야 한다.

:::caution
cleanup 엔드포인트는 모든 프로바이더의 레코드를 삭제한다. 프로바이더가 곧바로 다시 수집하지 않으면 고아 엔티티가 생길 수 있으니 주의해서 쓴다.
:::

## 오류 처리

`around`나 `next` 메서드가 오류를 던지면, 증분 엔티티 프로바이더는 오류를 로그에 남기고 다음 백오프 간격 뒤에 재시도한다. 설정한 백오프 단계를 거치며 계속 재시도한다. 재시도를 모두 소진하면 현재 수집 주기를 취소하고 처음부터 다시 시작한다. 재시도 로직을 직접 구현할 필요는 없다.

기술적인 세부 사항은 [증분 수집 플러그인 README](https://github.com/backstage/backstage/tree/master/plugins/catalog-backend-module-incremental-ingestion)를 참고한다.
