---
title: "ADR005: 카탈로그 핵심 엔티티"
slug: docs/architecture-decisions/adrs-adr005
description: 카탈로그 핵심 엔티티에 관한 아키텍처 결정 기록(ADR) 로그
---

## 맥락

Backstage 카탈로그에서 추적하는 몇 가지 핵심 엔티티를 표준화하려 한다. 그러면
이 엔티티를 중심으로 특화된 플러그인을 만들 수 있다.

## 결정

Backstage는 궁극적으로 다음 핵심 엔티티를 지원해야 한다.

- <strong>컴포넌트(Component)</strong>는 개별 소프트웨어 조각이다
- **API**는 서로 다른 컴포넌트 사이의 경계다
- <strong>리소스(Resource)</strong>는 컴포넌트를 운영하는 데 필요한 물리적 또는 가상
  인프라다

![카탈로그 핵심 엔티티](../assets/architecture-decisions/catalog-core-entities.png)

우선은 Backstage 카탈로그에 Component 엔티티 지원만 구현하는 것으로 시작한다.
나중에 API, 리소스, 그 밖에 유용할 수 있는 엔티티로 확장할 수 있다.

### 컴포넌트

컴포넌트는 소프트웨어 조각이다. 예를 들어 모바일 애플리케이션 기능, 웹사이트,
백엔드 서비스, 데이터 파이프라인 등이 있다(전체 목록은 아니다). 컴포넌트는 소스
관리에서 추적할 수도 있고, 기존 오픈 소스나 상용 소프트웨어를 사용할 수도 있다.
컴포넌트는 다른 컴포넌트가 사용할 API를 구현할 수 있다. 반대로 다른 컴포넌트가
구현한 API나 런타임에 연결되는 리소스에 의존할 수도 있다.

Component 엔티티는 보통 컴포넌트 코드 옆의 YAML 디스크립터 파일에 정의하며,
다음과 같은 모습일 수 있다(실제 스키마는 발전해 나갈 것이다).

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: my-component-name
spec:
  type: service
```

### API

API는 대규모 소프트웨어 생태계가 확장될 수 있게 하는 추상화다. 따라서 API는
Backstage 모델에서 일급 시민이며, 생태계에 있는 기존 기능을 찾는 주된 방법이다.

API는 컴포넌트가 구현하며 컴포넌트의 경계를 명시적으로 드러낸다. API는 RPC
IDL(예: Protobuf, GraphQL 등), 데이터 스키마(예: Avro, TFRecord 등), 또는 코드
인터페이스(예: Swift, Kotlin, Java, C++, TypeScript 등의 프레임워크 API)로 정의할
수 있다. 어떤 경우든 컴포넌트가 노출하는 API는 그 위에 도구와 분석을 더 쌓을 수
있도록 알려진 기계 판독 가능 형식이어야 한다.

API는 보통 소스 관리에 있는 기존 정의에서 인덱싱하므로 자체 디스크립터 파일이
필요하지 않지만, 카탈로그에는 대략 다음과 같이 저장된다(실제 스키마는 발전해
나갈 것이다).

```yaml
apiVersion: backstage.io/v1alpha1
kind: API
metadata:
  name: my-component-api
spec:
  type: grpc
  definition: >
    service HelloService {
      rpc SayHello (HelloRequest) returns (HelloResponse);
    }

    message HelloRequest {
      string greeting = 1;
    }

    message HelloResponse {
      string reply = 1;
    }
```

### 리소스

리소스는 Bigtable 데이터베이스, Pub/Sub 토픽, S3 버킷, CDN처럼 소프트웨어가
런타임에 동작하는 데 필요한 인프라다. 리소스를 컴포넌트, API와 함께 모델링하면
Backstage에서 리소스를 시각화하고 관련 도구를 만들 수 있다.

리소스는 보통 선언적 정의(예: Terraform, GCP Config Connector, AWS Cloud
Formation)나 클라우드 프로바이더의 인벤토리(예: GCP Asset Inventory)에서
인덱싱하므로 자체 디스크립터 파일이 필요하지 않지만, 카탈로그에는 대략 다음과
같이 저장된다(실제 스키마는 발전해 나갈 것이다).

```yaml
apiVersion: backstage.io/v1alpha1
kind: Resource
metadata:
  name: my-component-db
spec:
  type: gcp-spanner
  url: spanner.googleapis.com/projects/prj/instances/my-component-db/databases/my-db
```

## 결과

Backstage 카탈로그의 Component 엔티티 지원을 계속 구체화해 나간다.
