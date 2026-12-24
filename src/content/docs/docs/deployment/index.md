---
title: Backstage 배포
description: Backstage를 패키징하고 프로덕션에 배포하기
sidebar:
  label: 개요
---

Backstage는 Docker 이미지를 빌드하는 도구를 제공하지만, Docker를 쓰든 안 쓰든 다양한
인프라에 배포할 수 있다. Backstage를 배포하는 _가장 좋은_ 방법은 조직에서 다른
소프트웨어를 배포하는 것과 <em>같은 방식</em>으로 배포하는 것이다.

이 문서에서는 Backstage를 처음 배포할 때나 정해진 배포 방식이 없는 경우에 참고할 만한
일반적인 예시를 소개한다.

:::note

Backstage를 살펴보는 _가장 쉬운_ 방법은
[라이브 데모 사이트](https://demo.backstage.io)에 방문하는 것이다.

:::

Spotify에서는 보통 다음과 같이 소프트웨어를 배포한다.

1. Docker 이미지를 빌드한다
2. Docker 이미지를 컨테이너 레지스트리에 저장한다
3. 쿠버네티스 디플로이먼트(Deployment) YAML에서 이미지를 참조한다
4. 그 디플로이먼트를 쿠버네티스 클러스터에 적용한다

이 방식은 [Docker 이미지 빌드](docker.md)와
[쿠버네티스로 배포](k8s.md)에서 다룬다.

Backstage를 배포하는 방법은 아주 많다! [커뮤니티가 기여한 가이드](https://github.com/backstage/backstage/blob/master/contrib/docs/tutorials/)에서 더 많은 예시를 찾을 수 있다.

사내 프록시 뒤에서 Backstage를 실행해야 한다면 [사내 프록시 가이드](../tutorials/corporate-proxy.md)를 참고한다.
