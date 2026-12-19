---
title: Backstage 배포 스케일링
description: Backstage 프로덕션 배포 스케일링
sidebar:
  label: 스케일링
---

Backstage 배포를 스케일링하는 방법은 여러 가지다. 가장 간단한 방법은 동일한
인스턴스를 여러 개 배포하고 들어오는 요청을 그 인스턴스들에 분산하는 것이다. 이 방식이
동작하려면 모든 인스턴스가 데이터베이스와 선택 사항인 캐시나 검색 서비스 같은 외부
리소스를 공유해야 한다는 요구 사항 하나만 충족하면 된다. Backstage 백엔드 플러그인은
데이터베이스를 통해 조율하면서 상태를 공유하고 작업을 나눈다.

Backstage 배포를 스케일링하는 또 다른 방법은 백엔드를 여러 서비스로 나누어 각 서비스가
서로 다른 플러그인 집합을 실행하게 하는 것이다. 이 방법은 더 고급 접근법이며, 플러그인
ID를 기준으로 요청을 알맞은 백엔드로 라우팅할 수 있어야 한다. 인그레스뿐 아니라
Backstage 백엔드 간 내부 트래픽도 라우팅해야 하는데, 후자는
[DiscoveryService](https://backstage.io/api/stable/interfaces/_backstage_backend-plugin-api.index.DiscoveryService.html) 인터페이스의 사용자 정의 구현을 만들어 처리한다. 배포를 여러 백엔드 인스턴스로 나누는 방법은 [백엔드 시스템 문서](../backend-system/building-backends/01-index.md#split-into-multiple-backends)에서 자세히 볼 수 있다.

마지막으로, Backstage 배포를 여러 리전에 복제할 수도 있다.
이 패턴은 기본적으로 지원하지 않으며, 보통 개별 백엔드 플러그인에만
적용할 만하다.
