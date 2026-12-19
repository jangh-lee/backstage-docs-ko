---
title: 카탈로그 설정
description: 소프트웨어 카탈로그 설정 문서
---

## 프로세서

카탈로그에는 원격 소스에서 원시 엔티티 데이터를 읽고, 파싱하고, 변환하고,
검증하는 등 카탈로그 수집(ingestion) 작업을 맡는 _프로세서_ 개념이 있다.
프로세서는 `catalog.processors` 설정 키 아래에서 설정한다.

<a id="static-location-configuration"></a>

### 정적 로케이션 설정

기본 `@backstage/create-app` 템플릿에서 볼 수 있듯이 가장 간단한 카탈로그
설정은 [정적 설정](../../conf/index.md)으로 YAML 파일을 가리키는 로케이션을
선언적으로 추가하는 것이다.

로케이션은 `catalog.locations` 키 아래에 추가한다.

```yaml
catalog:
  locations:
    - type: url
      target: https://github.com/backstage/backstage/blob/master/packages/catalog-model/examples/components/artist-lookup-component.yaml
```

`url` 유형 로케이션은 카탈로그에 포함된 표준 프로세서(`UrlReaderProcessor`)가
처리하므로 프로세서를 따로 설정할 필요가 없다. _다만_ 이 프로세서가 주어진
URL을 가져오는 방법을 알려면 [통합](../../integrations/index.md)이 필요하다.
위 예시라면 [github.com](https://github.com/)의 파일을 읽을 수 있도록
[GitHub 통합](../../integrations/github/locations.md)을 설정해야 한다.

정적 설정으로 추가한 로케이션은 카탈로그 로케이션 API로 제거할 수 없다.
이런 로케이션을 제거하려면 설정에서 지워야 한다.

`catalog-info.yaml` 파일에 있는 구문 오류나 그 밖의 오류는 조사할 수 있도록
로그로 남는다. 오류가 있어도 처리가 중단되지는 않는다.

`metadata.name` 속성이 같은 `catalog-info.yaml` 파일이 여러 개 발견되면 하나만
처리하고 나머지는 모두 건너뛴다. 이 동작은 나중에 조사할 수 있도록 로그로 남는다.

### 로컬 파일(`type: file`) 설정

url 로케이션 외에 `file` 로케이션 유형으로 로컬 파일 시스템의 내용을 가져올 수도 있다. 이 방식은 로컬 개발, 테스트 환경, 예시 데이터에만 써야 하며 운영 데이터에는 쓰지 않아야 한다.
또한 이 로케이션에서는 `$text`, `$json`, `$yaml` 같은 플레이스홀더를 쓸 수 없다. 다만 현재 파일을 기준으로 한 상대 경로로 다른 파일을 참조할 수는 있다. 자세한 예시는 [전체 카탈로그 예시 데이터 세트](https://github.com/backstage/backstage/tree/master/packages/catalog-model/examples)를 참고한다.

다음은 examples 폴더의 `all.yaml` 파일을 가져오는 예시다. 백엔드의 현재 실행 경로에서 두 단계 위로 올라가려고 `../../`를 쓴 점에 주목한다. 실행 경로는 보통 `packages/backend/`다.

```yaml
catalog:
  locations:
    - type: file
      target: ../../examples/all.yaml
```

:::note
도커 컨테이너에서 `file` 설정을 테스트해야 할 때가 있다. 이 경우 기본 설정에서는 백엔드가 프론트엔드를 서빙하므로 경로는 루트를 기준으로 한다. 또한 **파일을 컨테이너 안으로 복사해 두어야 한다**.

위 예시라면 다음과 같다.

```yaml
catalog:
  locations:
    - type: file
      target: ./examples/all.yaml
```

:::

### 통합 프로세서

통합은 외부 프로바이더의 `url` 로케이션 유형을 처리하는 방법만 제공할 수도
있고, GitHub 조직에서 [엔티티 디스크립터 파일](descriptor-format.md)을 찾아
훑는 GitHub [디스커버리(discovery)](../../integrations/github/discovery.md)
프로세서처럼 추가 프로세서를 기본으로 함께 제공할 수도 있다.

각 통합이 무엇을 제공하는지는 [통합](../../integrations/index.md) 문서에서
확인한다.

### 사용자 정의 프로세서

이미 소프트웨어를 추적하고 있는 기존 시스템에서 엔티티를 수집하려면 기존
시스템과 Backstage 디스크립터 형식 사이를 변환하는 _사용자 정의 프로세서_를
직접 작성할 수도 있다. 자세한 내용은
[외부 통합](external-integrations/index.md)에 있다.

<a id="processor-configuration"></a>

### 프로세서 설정

프로세서는 `catalog.processorOptions` 키 아래에서 설정할 수 있다. 프로세서마다
이름으로 옵션을 정의한다. 프로세서 옵션으로 프로세서를 끄거나 우선순위를 정할 수 있다.

```yaml
catalog:
  processorOptions:
    processorName:
      disabled: false # 기본값은 false
      priority: 100
```

우선순위는 프로세서가 실행되는 순서를 정하는 숫자다. 숫자가 작을수록 우선순위가
높다. 기본 우선순위는 `20`이다.

## 프로바이더 설정

설정으로 엔티티 프로바이더를 끌 수도 있다. 프로바이더는 `catalog.providerOptions`
키 아래에서 설정한다. 키는 프로바이더 이름이다.

```yaml
catalog:
  providerOptions:
    providerName:
      disabled: true
```

<a id="catalog-rules"></a>

## 카탈로그 규칙

기본적으로 카탈로그는 `kind`가 `Component`, `API`, `Location`인 엔티티만
수집하도록 허용한다. 다른 `kind`의 엔티티를 추가할 수 있게 하려면 카탈로그에
규칙을 추가해야 한다. 규칙은 별도의 `catalog.rules` 키에 추가하거나 정적으로
설정한 로케이션에 추가한다.

예를 들어 다음 설정이 있다고 하자.

```yaml
catalog:
  rules:
    - allow: [Component, API, Location, Template]

  locations:
    - type: url
      target: https://github.com/org/example/blob/master/org-data.yaml
      rules:
        - allow: [Group]
```

이 설정에서는 어느 로케이션에서든 `kind`가 `Component`, `API`, `Location`,
`Template`인 엔티티를 추가할 수 있고, `org-data.yaml`에서는 `Group` 엔티티도
추가할 수 있다. `org-data.yaml`도 정적으로 설정한 로케이션으로 읽힌다.

`catalog.rules` 키가 있으면 기본값을 대체한다는 점에 주의한다. 즉 기본
`kind`를 계속 허용하려면 그 `kind`에 대한 규칙도 추가해야 한다.

다음 설정은 어떤 `kind`의 엔티티도 카탈로그에 추가하지 못하게 거부한다.

```yaml
catalog:
  rules: []
```

## 읽기 전용 모드

프로세서를 [정적 로케이션 설정](#static-location-configuration)이나
[GitHub 디스커버리](../../integrations/github/discovery.md) 같은 디스커버리
프로세서와 함께 쓰면 엔티티 수집을 자동화하기 좋다. 엔티티를 찾을 때 반드시
프로세서를 쓰도록 강제하려면 카탈로그를 `readonly` 모드로 설정하면 된다.
이 설정은 카탈로그 API로 로케이션을 등록하거나 삭제하는 기능을 끈다.

```yaml
catalog:
  readonly: true
```

> **카탈로그 API로 엔티티를 생성, 갱신, 삭제하는 플러그인은 이 모드에서
> 동작하지 않는다는 점에 주의한다.**

이 모드에서도 UUID로 엔티티를 삭제하는 `DELETE /entities/by-uid/:uid`는 허용된다. 삭제한 엔티티는 [명시적 삭제](life-of-an-entity.md#explicit-deletion)에서 설명한 대로 다시 발견될 수 있다.

이 설정의 흔한 유스케이스는 조직에 Backstage로 미러링해야 하는 원격 소스가 있는
경우다. Backstage를 이 원격 소스의 미러로 만들려면 사용자가
[catalog-import](https://github.com/backstage/backstage/tree/master/plugins/catalog-import)
플러그인 등으로 새 엔티티를 따로 등록할 수 없어야 한다.

## 로케이션 분석 권한

카탈로그 로케이션 분석 엔드포인트는 설정된 로케이션 분석기를 호출한다. 분석기는
설정된 소스 제어 통합을 쓸 수 있고, 카탈로그 처리 파이프라인의 일부를 드라이
런(dry run) 모드로 실행할 수 있다. 권한 시스템이 켜져 있으면 호출자에게
`catalog.location.analyze` 권한이 부여되어 있어야 한다.

분석은 설정된 통합과 `UrlReaderService`를 거쳐 읽을 수 있는데, 이들은 서비스
컨텍스트에서 동작한다. 이런 소스를 살펴봐도 되는 사용자에게만 권한을 부여하고,
`backend.reading.allow`는
[Backstage 위협 모델](../../overview/threat-model.md#common-backend-configuration)에
맞게 범위를 좁혀 둔다.

## 고아 엔티티 자동 제거

엔티티는 여러 이유로 고아 엔티티(orphan)가 될 수 있다. 예를 들어 버전 관리 시스템에서 catalog-info YAML 파일을 다른 위치로 옮기면서 카탈로그의 등록 정보를 갱신하지 않은 경우다. 기본 동작은 고아 엔티티를 자동으로 제거하는 것이다. 고아 엔티티에 관한 자세한 내용은 [여기](life-of-an-entity.md#orphaning)에서 읽을 수 있다.

고아 엔티티를 유지하고 싶다면 다음 설정을 쓴다. 그러면 자동 정리가 꺼진다.

```yaml
catalog:
  orphanStrategy: keep
```

## 고아가 된 엔티티 프로바이더의 엔티티 자동 제거

기본적으로 카탈로그에 엔티티를 제공하던 엔티티 프로바이더가 더 이상 설정되어 있지 않으면 그 프로바이더가 제공한 엔티티는 자동으로 제거된다.

이 엔티티를 유지하려면 다음 설정을 쓴다.

```yaml
catalog:
  orphanProviderStrategy: keep
```

예전에 설치했던 프로바이더가 카탈로그에 수집한 엔티티를 유지하고 싶다면 그 프로바이더를 카탈로그에 다시 추가하기를 권장한다. 프로바이더가 실행되지 않기를 원한다면 아주 긴 간격으로 스케줄을 잡으면 된다.

<a id="processing-interval"></a>

## 처리 간격

[처리 루프](./life-of-an-entity.md#processing)는 등록된 프로세서를 모든 엔티티에
일정한 간격으로 실행하는 역할을 한다. 이 간격은 `processingInterval`
app-config 파라미터로 설정할 수 있다.

```yaml
catalog:
  processingInterval: { minutes: 45 }
```

값은 기간(duration) 객체로, `years`, `months`, `weeks`, `days`, `hours`,
`minutes`, `seconds`, `milliseconds` 필드 중 하나 이상을 가진다.
`{ hours: 1, minutes: 15 }`처럼 조합할 수 있으며, 이는 처리 루프가 대략 75분에
한 번씩 엔티티를 방문하게 하겠다는 뜻이다.

이 값은 권장 최솟값일 뿐이며 실제 간격은 더 길 수 있다. 카탈로그는 내부적으로
이 숫자를 약간 키운 범위에서 무작위 값을 골라 부하를 분산한다. 카탈로그에 부하가
몰려 간격 안에 모든 엔티티를 처리하지 못하면 특정 엔티티의 처리 실행 사이 간격이
여기서 지정한 것보다 길어질 수도 있다.

이 값을 너무 낮게 잡으면 catalog-info 파일을 보관하는 버전 관리 시스템처럼
프로세서가 조회하는 외부 시스템의 속도 제한(rate limit)를 소진할 위험이 있다.

## 스티칭

[스티칭(stitching)](./life-of-an-entity.md#stitching)은 워커 큐로 엔티티를 비동기로 마무리한다. `catalog.stitchingStrategy` 아래에서 다음 파라미터를 조정할 수 있다.

- `pollingInterval` - 스티칭이 필요한 엔티티를 폴링하는 간격
- `stitchTimeout` - 끝나지 않은 스티칭 작업을 다시 가져갈 수 있게 되기 전까지의 임대(lease) 기간

실패한 스티칭 시도는 큐에 남아 다시 시도된다. 연속으로 실패하면 획득 시 할당되는
임대 기간이 제곱으로 늘어난다. 설정한 타임아웃에 (1 + 실패 횟수)의 제곱을 곱하고,
최대 1시간으로 제한한 뒤 최대 10%의 지터(jitter)를 더한다. 설정한 타임아웃이
1시간보다 길면 그 값이 최솟값으로 유지된다. 첫 시도에는 지터 없이 설정한
타임아웃을 쓴다. 프로세스 재시작이나 임대 만료만으로는 실패 횟수가 늘지 않는다.

새 스티칭 요청이 들어오면 기존 임대 기간을 줄이지 않은 채 실패 횟수를 초기화한다.
시도 중에 요청이 들어오면 그 시도가 끝나거나 실패할 때 새 요청을 처리할 수 있는
상태로 만든다. 오류는 계속 로그로 남으며, 재시도 횟수 때문에 실패한 작업을 버리는
일은 없다.

이 파라미터는 `processingInterval` 파라미터와 마찬가지로 기간 객체를 받는다.

```yaml title="app-config.yaml"
catalog:
  stitchingStrategy:
    pollingInterval: { seconds: 1 }
    stitchTimeout: { minutes: 1 }
```

두 기간 모두 0보다 커야 하며, 잘못된 값이면 카탈로그가 시작되지 않는다. 기본값은
폴링 간격 1초, 임대 기간 1분이다. 임대가 만료되면 다른 워커가 끝나지 않은 작업을
다시 가져갈 수 있다. 원래 시도를 취소하거나 데이터베이스 쿼리 타임아웃을 거는 것은
아니다.

<a id="subscribing-to-catalog-errors"></a>

## 카탈로그 오류 구독

카탈로그 오류는 [events 플러그인](https://github.com/backstage/backstage/tree/master/plugins/events-node)(`@backstage/plugin-events-node`)으로 발행된다. 이벤트를 구독해 오류에 대응할 수 있다. 예를 들어 오류를 로그로 남길 수 있다.

먼저 Backstage 애플리케이션에 events 백엔드 플러그인을 추가한다. Backstage 애플리케이션 디렉터리로 이동해 플러그인 패키지를 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-events-backend
```

이제 백엔드에 events 백엔드 플러그인을 설치한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-events-backend'));
```

### 오류 로그 남기기

카탈로그 오류를 로그로 남기려면 `@backstage/plugin-catalog-backend-module-logs` 모듈을 설치하면 된다.

카탈로그 logs 모듈을 설치한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-logs
```

백엔드에 모듈을 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend-module-logs'));
```

이렇게 하면 오류가 `warn` 레벨로 로그에 남는다.

이제 카탈로그가 이벤트를 내보낼 때마다 로그가 보인다. 예시는 다음과 같다.

```log
[1] 2024-06-07T00:00:28.787Z events warn Policy check failed for user:default/guest; caused by Error: Malformed envelope, /metadata/tags must be array entity=user:default/guest location=file:/Users/foobar/code/backstage-demo-instance/examples/org.yaml
```

### 사용자 정의 오류 처리

로그를 남기는 것과 다른 로직으로 카탈로그 오류를 처리하고 싶다면 아래 내용으로 시작해 볼 수 있다. 예를 들어 알림을 보내거나 누군가 조사할 수 있도록 티켓을 만들 수 있다.

카탈로그 오류 이벤트를 구독하는 백엔드 모듈을 만든다. 토픽은 `experimental.catalog.errors`다.

```ts title="packages/backend/src/index.ts"
import { CATALOG_ERRORS_TOPIC } from '@backstage/plugin-catalog-backend';
import {
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { eventsServiceRef, EventParams } from '@backstage/plugin-events-node';

interface EventsPayload {
  entity: string;
  location?: string;
  errors: Error[];
}

interface EventsParamsWithPayload extends EventParams {
  eventPayload: EventsPayload;
}

const eventsModuleCatalogErrors = createBackendModule({
  pluginId: 'events',
  moduleId: 'catalog-errors',
  register(env) {
    env.registerInit({
      deps: {
        events: eventsServiceRef,
        logger: coreServices.logger,
      },
      async init({ events, logger }) {
        events.subscribe({
          id: 'catalog',
          topics: [CATALOG_ERRORS_TOPIC],
          async onEvent(params: EventParams): Promise<void> {
            const event = params as EventsParamsWithPayload;
            const { entity, location, errors } = event.eventPayload;
            // 오류에 대응하는 사용자 정의 로직을 여기에 추가한다
            for (const error of errors) {
              logger.warn(error.message, {
                entity,
                location,
              });
            }
          },
        });
      },
    });
  },
});
```

이제 모듈을 설치한다.

```ts title="packages/backend/src/index.ts"
backend.add(eventsModuleCatalogErrors);
```

## OpenAPI·AsyncAPI 플레이스홀더 지원

**OpenAPI 카탈로그 백엔드 모듈**은 `openapi`(와 `asyncapi`) 플레이스홀더 키에 대한 JSON Schema 플레이스홀더 리졸버를 등록한다. 이 모듈을 쓰면 카탈로그 엔티티에서 `$openapi`와 `$asyncapi` 참조를 쓸 수 있고, 그 안의 모든 `$ref` 포인터가 스키마 처리 과정에서 해석되어 하나로 묶인다.

### 설치

1. 백엔드에 패키지를 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-openapi
```

2. 백엔드에 모듈을 등록한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend-module-openapi'));
```

### 사용법

`$ref` 해석을 실행하려면 카탈로그 엔티티 정의에서 `$openapi`(또는 `$asyncapi`) 플레이스홀더를 쓴다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: API
metadata:
  name: example
  description: Example API
spec:
  type: openapi
  lifecycle: production
  owner: team
  definition:
    $openapi: ./spec/openapi.yaml # $openapi를 쓰면 Backstage가 모든 $ref 인스턴스를 해석한다
```

## Backstage OpenAPI 모듈

Backstage가 카탈로그와 스캐폴더(Scaffolder) 같은 핵심 API를 정의하는 데 OpenAPI를 점점 더 많이 쓰고 있으므로, 외부 도구를 통합하려면 이 API를 찾아 쓸 수 있어야 한다.

**Backstage OpenAPI 모듈**을 설치하면 Backstage 인스턴스 플러그인의 OpenAPI 명세를 카탈로그에 바로 노출할 수 있다.

### 설치

1. 백엔드에 모듈을 설치한다.

```bash
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-backstage-openapi
```

2. 백엔드에 모듈을 등록한다.

```ts title="packages/backend/src/index.ts"
backend.add(
  import('@backstage/plugin-catalog-backend-module-backstage-openapi'),
);
```

3. `app-config.yaml`에 설정을 추가한다.

```yaml title="app-config.yaml"
catalog:
  providers:
    backstageOpenapi:
      plugins:
        - catalog
        - scaffolder
      # 선택 설정:
      # definitionFormat은 생성된 정의를 직렬화하는 방식을 정한다.
      # 지원하는 값: 'json'(기본값) 또는 'yaml'.
      # definitionFormat: json
      # entityOverrides로 생성된 엔티티의 일부를 오버라이드할 수 있다.
      # 예를 들어 생성된 모든 API에 태그를 추가하려면 다음과 같다.
      # entityOverrides:
      #   metadata:
      #     tags:
      #       - from-openapi
```
