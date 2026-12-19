---
title: Kubernetes 개요
description: 소프트웨어 카탈로그로 쿠버네티스 기반 서비스 모니터링하기
sidebar:
  label: 개요
---

Backstage의 Kubernetes는 클러스터 관리자가 아니라 서비스 소유자의 필요에 맞춰
설계한 도구다. 이제 개발자는 서비스가 어떤 방식으로 어디에 배포되었든, 즉
테스트용 로컬 호스트에 있든 전 세계 수십 개 클러스터의 프로덕션 환경에 있든
서비스 상태를 쉽게 확인할 수 있다.

오류가 발견되면 눈에 잘 띄게 보여 주고, 서비스의 디플로이먼트, 파드와 그 밖의
오브젝트를 자세히 살펴볼 수 있게 한다.

![Kubernetes 플러그인 스크린샷](../../assets/features/kubernetes/backstage-k8s-2-deployments.png)

이 기능은 두 플러그인으로 이루어진다.
[`@backstage/plugin-kubernetes`](https://github.com/backstage/backstage/tree/master/plugins/kubernetes)
와
[`@backstage/plugin-kubernetes-backend`](https://github.com/backstage/backstage/tree/master/plugins/kubernetes-backend).

프론트엔드 플러그인은 최종 사용자가 이해하기 쉬운 형태로 정보를 보여 주고,
백엔드는 쿠버네티스 클러스터에 연결해 관련 정보를 모으는 동작을 감싼다.
백엔드는 비동기 이터레이터로 실시간 변경 알림을 받는
[리소스 감시(watch)](watch.md)도 지원한다.

## 사용해 보자!

시작하려면 먼저 [Kubernetes 플러그인을 설치](installation.md)한 다음
[설정한다](configuration.md).
