---
title: 권한
description: Kubernetes 플러그인의 권한 설정
---

Kubernetes 플러그인은 권한 프레임워크와 통합된다. 관리자는 PermissionPolicy를 정의해
`/clusters`, `/services/:serviceId`, `/resources`, `/proxy` 엔드포인트 접근을 제한할 수 있다.

이 기능은 Backstage 인스턴스에서 [권한 프레임워크](https://backstage.io/docs/permissions/getting-started)를 활성화했다고 가정한다.

### 사용 가능한 권한

| 이름                      | 정책 | 설명                                                                                                                               |
| ------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| kubernetes.clusters.read  | read   | 사용자가 `/clusters` 아래의 쿠버네티스 클러스터 정보를 읽을 수 있게 한다                                                                 |
| kubernetes.resources.read | read   | 사용자가 `/services/:serviceId`와 `/resources` 아래의 쿠버네티스 리소스 정보를 읽을 수 있게 한다                                    |
| kubernetes.proxy          |        | 사용자가 `/proxy` 아래에서 [REST API](https://kubernetes.io/docs/reference/using-api/api-concepts/)로 임의의 요청을 보낼 수 있게 한다 |
