---
title: 이벤트 기반 업데이트를 엔티티 프로바이더와 통합하기
description: 이벤트 시스템을 EntityProvider에 통합해 카탈로그를 즉시 업데이트하는 방법을 안내하는 가이드
---

이 가이드는 이벤트를 받는 HTTP 엔드포인트를 설정하고, 이벤트 시스템을 EntityProvider에 통합해 카탈로그를 즉시 업데이트하는 방법을 안내한다. 이벤트 시스템은 다른 유스케이스도 지원하지만, 이 가이드는 EntityProvider에서 HTTP 기반 이벤트를 사용하는 경우만 다룬다.

예제에서는 `Frobs`라는 가상의 외부 서비스에서 엔티티를 수집하는 방법을 보여 준다.

기본 흐름은 다음과 같다.

- 외부 서비스(이 예제에서는 `Frobs`)가 `@backstage/plugin-events-backend` 플러그인이 노출하는 HTTP 엔드포인트로 이벤트를 보낸다. 이 엔드포인트는 직접 정의한 토픽(예: `frobs`)에 대응한다.

- `@backstage/plugin-events-backend` 플러그인을 확장하는 모듈이 사용자 정의 Router를 노출한다. 이 모듈은 일반 토픽으로 들어온 이벤트를 처리하고, 각 이벤트 페이로드의 내용에 따라 더 구체적인 하위 토픽으로 라우팅한다.

- `EntityProvider`가 이 구체적인 하위 토픽 이벤트를 구독한다. 이벤트를 받으면 그에 맞게 카탈로그의 엔티티를 추가, 갱신, 삭제한다.

## HTTP 엔드포인트로 이벤트 받기

`@backstage/plugin-events-backend` 플러그인은 HTTP 엔드포인트로 이벤트를 받는 기능을 기본으로 제공한다. 받은 이벤트는 `EventsService`에 발행된다.

특정 토픽의 HTTP 엔드포인트를 만들려면 app-config.yaml에 설정해야 한다.

```yaml
events:
  http:
    topics:
      - frobs
```

이 설정에 명시한 토픽만 HTTP 엔드포인트로 사용할 수 있다.

위 예제는 다음 엔드포인트를 만든다.

`POST /api/events/http/frobs`

외부 서비스에서 웹훅을 설정할 때 이 URL을 페이로드 URL로 쓸 수 있다. 이 엔드포인트로 이벤트가 오면 events-backend가 이를 Events Service에 발행하고, 구독 중인 모든 엔티티 프로바이더가 이벤트를 받을 수 있다.

## 일반 토픽을 구체적인 하위 토픽으로 라우팅하기

이벤트를 효과적으로 관리하려면 `events-backend` 플러그인용 모듈을 만들어 이벤트 시스템을 확장하고, 일반 토픽을 더 구체적인 하위 토픽으로 라우팅할 수 있다.

예를 들어 `POST /api/events/http/frobs` 엔드포인트로 `Frobs` 서비스의 웹훅을 설정하면, 들어오는 모든 이벤트는 처음에 일반 토픽인 `frobs`로 발행된다. 이때 페이로드의 type 필드 같은 값을 기준으로 이벤트를 더 구체적인 하위 토픽으로 다시 발행하면, EntityProvider는 범위가 넓은 `frobs` 토픽의 모든 이벤트를 처리하지 않고 필요한 하위 토픽만 구독할 수 있다.

다음은 일반 토픽 `frobs`를 구독한 뒤, 이벤트 페이로드의 `$.type` 값에 따라 더 구체적인 하위 토픽으로 이벤트를 발행하는 `SubTopicEventRouter` 예제다.

```ts
import {
  EventParams,
  EventsService,
  SubTopicEventRouter,
} from '@backstage/plugin-events-node';

/**
 * 일반 토픽 `frobs`를 구독하고,
 * 이벤트 페이로드의 `$.type` 값에 따라
 * 더 구체적인 하위 토픽으로 이벤트를 발행한다.
 *
 * @public
 */
export class FrobsEventRouter extends SubTopicEventRouter {
  constructor(options: { events: EventsService }) {
    super({
      events: options.events,
      topic: 'frobs',
    });
  }

  protected getSubscriberId(): string {
    return 'FrobsEventRouter';
  }

  protected determineSubTopic(params: EventParams): string | undefined {
    if ('type' in (params.eventPayload as object)) {
      const payload = params.eventPayload as { type: string };
      return payload.type;
    }

    return undefined;
  }
}
```

## 엔티티 프로바이더에 이벤트 통합하기

엔티티 프로바이더는 특정 이벤트 토픽을 구독하고 들어오는 이벤트에 반응할 수 있다. 덕분에 외부 트리거에 따라 카탈로그를 즉시 업데이트할 수 있다.

다음은 이벤트 구독을 포함한 EntityProvider의 기본 구조다. 각 단계는 아래 번호 표시를 참고한다.

```ts title="plugins/catalog-backend-module-frobs/src/FrobsProvider.ts"
import { Entity } from '@backstage/catalog-model';
import {
  EntityProvider,
  EntityProviderConnection,
} from '@backstage/plugin-catalog-node';
import {
  SchedulerServiceTaskRunner,
  UrlReaderService,
} from '@backstage/backend-plugin-api';
import { EventsService, EventParams } from '@backstage/plugin-events-node';

/**
 * 가상의 Frobs 서비스에서 엔티티를 제공한다.
 */
export class FrobsProvider implements EntityProvider {
  private readonly env: string;
  private readonly reader: UrlReaderService;
  private readonly taskRunner: SchedulerServiceTaskRunner;
  private readonly events?: EventsService;
  private connection?: EntityProviderConnection;

  constructor(
    env: string,
    reader: UrlReaderService,
    taskRunner: SchedulerServiceTaskRunner,
    /** [1] */
    events?: EventsService,
  ) {
    this.env = env;
    this.reader = reader;
    this.taskRunner = taskRunner;
    this.events = events;
  }

  getProviderName(): string {
    return `frobs-${this.env}`;
  }

  async connect(connection: EntityProviderConnection): Promise<void> {
    this.connection = connection;

    /** [2] */
    await this.events?.subscribe({
      id: this.getProviderName(),
      topics: ['frobs-add', 'frobs-delete', 'frobs-modify'],
      /** [3] */
      onEvent: async (params: EventParams) => {
        const id = params.eventPayload.id;
        const baseUrl = `https://frobs-${id}.example.com/data`;

        const response = await this.reader.readUrl(baseUrl);
        const data = JSON.parse((await response.buffer()).toString());
        const entities: Entity[] = frobsToEntities(data);

        if (params.topic === 'frobs-add') {
          await this.connection!.applyMutation({
            type: 'delta',
            added: entities,
            removed: [],
          });
        } else if (params.topic === 'frobs-delete') {
          await this.connection!.applyMutation({
            type: 'delta',
            added: [],
            removed: entities,
          });
        } else if (params.topic === 'frobs-modify') {
          const oldResponse = await this.reader.readUrl(
            `${baseUrl}/previous-state`,
          );
          const oldData = JSON.parse((await oldResponse.buffer()).toString());
          const oldEntities: Entity[] = frobsToEntities(oldData);

          await this.connection!.applyMutation({
            type: 'delta',
            added: entities,
            removed: oldEntities,
          });
        }
      },
    });

    await this.taskRunner.run({
      id: this.getProviderName(),
      fn: async () => {
        await this.run();
      },
    });
  }

  async run(): Promise<void> {
    if (!this.connection) {
      throw new Error('FrobsProvider not initialized');
    }

    const response = await this.reader.readUrl(
      `https://frobs-${this.env}.example.com/data`,
    );
    const data = JSON.parse((await response.buffer()).toString());
    const entities: Entity[] = frobsToEntities(data);

    await this.connection.applyMutation({
      type: 'full',
      entities: entities.map(entity => ({
        entity,
        locationKey: `frobs-provider:${this.env}`,
      })),
    });
  }
}
```

이 통합의 핵심 부분을 하나씩 살펴보자.

1. **EventsService를 의존성으로 추가**: EntityProvider의 생성자에 `EventsService`를 선택적 의존성으로 추가한다. 이렇게 하면 프로바이더가 이벤트 시스템과 상호작용할 수 있다.

2. **connect에서 토픽 구독**: connect 함수 안에서 플러그인이 반응해야 하는 특정 이벤트 토픽(예: 'frobs-add', 'frobs-delete', 'frobs-modify')을 구독한다.

3. **`onEvent` 메서드 구현**: `onEvent` 메서드가 핵심이다. 프로바이더가 구독한 토픽의 이벤트를 받을 때마다 이 메서드가 호출된다. 이 메서드 안에서는 다음을 한다.

   - `params.eventPayload`로 접근할 수 있는 이벤트 페이로드 정보를 바탕으로, 어떤 엔티티를 추가, 삭제, 수정할지 결정하는 로직을 구현한다.
   - 델타 뮤테이션(delta mutation)으로 엔티티를 명시적으로 upsert하거나 삭제한다. 이 방식은 카탈로그 전체를 처음부터 다시 갱신하는 것보다 효율적이다. 뮤테이션에 관한 자세한 내용은 ["프로바이더 뮤테이션" 절](https://backstage.io/docs/features/software-catalog/external-integrations/entity-providers#provider-mutations)을 참고한다.
