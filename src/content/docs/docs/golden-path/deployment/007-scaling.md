---
title: 배포 확장
slug: docs/golden-path/deployment/scaling
description: 사용량이 늘 때 Backstage를 확장하는 방법
sidebar:
  label: 확장
---

대상: 관리자

## 요약

Backstage 인스턴스 하나로도 많은 사용자를 잘 처리할 수 있다. 하지만 조직이
커지고 플러그인이 늘면 확장이 필요할 수 있다. 이 페이지는 사용할 수 있는
전략을 다룬다.

## 수평 확장

가장 간단한 방법은 로드 밸런서 뒤에서 똑같은 Backstage 인스턴스를 여러 개
실행하는 것이다. 모든 인스턴스는 같은 외부 데이터베이스(그리고 선택 사항인 캐시
또는 검색 서비스)를 공유한다. 백엔드 플러그인은 데이터베이스를 통해 조율하며
상태를 공유하고 작업을 분배한다.

쿠버네티스에서는 디플로이먼트의 레플리카 수를 늘리면 된다.

```yaml
spec:
  replicas: 3
```

추가 설정은 필요 없다. 인스턴스 사이의 조율은 데이터베이스가 처리한다.

## 백엔드 분리

대규모 설치에서는 백엔드를 여러 서비스로 나누고 서비스마다 다른 플러그인
집합을 실행할 수 있다. 예를 들어 카탈로그와 스캐폴더를 별도 배포로 실행하면
무거운 카탈로그 처리가 스캐폴더 성능에 영향을 주지 않는다.

이 방식은 더 고급 접근이며 다음이 필요하다.

- 필요한 플러그인만 임포트하는 별도의 백엔드 패키지.
- 플러그인 ID에 따라 요청을 올바른 백엔드로 라우팅하는 사용자 정의
  `DiscoveryService` 구현.
- 외부(인그레스) 트래픽과 내부(백엔드 간) 트래픽을 모두 적절히 라우팅.

설정 방법은
[백엔드 시스템 문서](../../backend-system/building-backends/01-index.md#split-into-multiple-backends)를
본다.

## 프론트엔드 분리

기본적으로 프론트엔드는 `@backstage/plugin-app-backend` 플러그인을 통해 백엔드
배포에서 제공된다. 백엔드 부하를 줄이거나 성능을 높이려고 CDN에서 프론트엔드를
제공하려면 프론트엔드를 따로 배포할 수 있다.

과정은 다음과 같다.

1. 백엔드에서 `@backstage/plugin-app-backend` 플러그인을 제거한다.
2. 프론트엔드를 정적 번들로 빌드한다.
3. 별도 컨테이너(예: NGINX)나 정적 호스팅 제공업체에서 제공한다.

NGINX 설정 예시는
[contrib/docker/frontend-with-nginx](https://github.com/backstage/backstage/blob/master/contrib/docker/frontend-with-nginx)
폴더에 있다.

:::note

프론트엔드를 따로 제공하면 백엔드가 런타임에 설정을 주입하지 않는다. 프론트엔드
빌드 시점에 올바른 설정을 제공해야 한다.

:::

## 확장이 필요한 시점

다음 신호가 보이면 확장을 고려한다.

- API 응답 시간이 늘어난다.
- 카탈로그 처리가 밀린다(`catalog.processing.duration` 메트릭에서 확인할 수
  있다).
- 스캐폴더 태스크가 예상보다 오래 대기한다.
- 사용자가 페이지 로딩이 느리다고 보고한다.
- 이벤트 루프 지연이나 가비지 컬렉션 시간 같은 NodeJS 메트릭이 눈에 띄게
  나빠진다.

백엔드 분리를 고려하기 전에 수평 확장(레플리카 늘리기)부터 시작한다. 더 간단하고
대부분의 성장 시나리오를 처리한다.

## 다음 단계

배포 골든 패스의 끝에 도달했다. Backstage 인스턴스는 컨테이너화되었고,
프로덕션 데이터베이스를 쓰며, 실제 인증 프로바이더로 보호되고, 배포되어
모니터링되며, 조직과 함께 성장할 준비가 되었다. 앞으로 갈 수 있는 길은
다음과 같다.

### 골든 패스 이어가기

프로덕션에서 실행하는 시점부터 도입 작업이 시작된다. 도입 골든 패스는 여기서
이어진다.

- [출시 후 운영](../adoption/007-operate-after-launch.md)은 피드백, 측정,
  우선순위 정하기의 리듬을 만든다.
- [소유권 관리](../adoption/008-govern-ownership.md)는 플러그인, 엔티티,
  인스턴스 자체를 누가 유지하는지 정한다.
- [카탈로그 확장](../adoption/009-scale-catalog.md)은 정확성을 잃지 않고
  카탈로그 범위를 넓힌다.

배포 위에 직접 기능을 만들 계획이라면
[플러그인 골든 패스](../plugins/index.md)에서 풀스택 플러그인을 만드는 과정을
안내한다.

### 확장 더 알아보기

- [Backstage 배포 확장](../../deployment/scaling.md)은 이 페이지에서 다룬
  전략의 참조 문서다.
- [여러 백엔드로 분리](../../backend-system/building-backends/01-index.md#split-into-multiple-backends)는
  서로 다른 플러그인을 별도 배포에서 실행하는 방법을 설명한다.
- [엔티티의 생애](../../features/software-catalog/life-of-an-entity.md)는
  Backstage 백엔드에서 보통 가장 무거운 워크로드인 카탈로그 처리 파이프라인을
  설명한다.
- [검색 엔진](../../features/search/search-engines.md)은 레플리카 사이에서
  인덱스를 공유하지 않는 기본 인메모리 검색 엔진에서 벗어나는 방법을 다룬다.
- [캐시](../../backend-system/core-services/cache.md)와
  [데이터베이스](../../backend-system/core-services/database.md) 코어 서비스는
  플러그인이 인스턴스 사이에서 상태를 공유하는 방법을 설명한다.

### 배포를 정상 상태로 유지하기

- [Backstage를 최신 상태로 유지하기](../../getting-started/keeping-backstage-updated.md)는
  릴리스를 따라가는 방법을 설명한다.
- [Backstage 위협 모델](../../overview/threat-model.md)은 프로덕션 인스턴스
  운영자가 고려할 보안 사항을 설명한다.
