---
title: 프로덕션에 배포하기
slug: docs/golden-path/deployment/deploying
description: Backstage 인스턴스를 프로덕션에 배포하는 방법
sidebar:
  label: 배포
---

대상: 관리자

## 요약

Docker 이미지, 데이터베이스, 인증을 모두 설정했다. 이제 배포할 차례다.
Backstage를 배포하는 _가장 좋은_ 방법은 조직의 다른 소프트웨어를 배포하는
_방식과 같은_ 방법이다. Backstage는 외부 PostgreSQL 데이터베이스를 쓰는
스테이트리스 Node.js 애플리케이션으로 설계되었으므로, 별도 도구 없이도 대부분의
기존 배포 파이프라인에 들어맞는다.

이 페이지는 플랫폼과 관계없이 모든 Backstage 배포에 필요한 것을 설명하고,
특정 대상별 참조 가이드를 안내한다.

## 모든 배포에 필요한 것

어떤 플랫폼을 고르든 배포에서는 다음 사항을 처리해야 한다.

- 리포지터리에서 빌드해, 런타임이 가져올 수 있는 레지스트리에 푸시한 **컨테이너
  이미지**. [Docker 이미지 빌드](./001-docker.md)에서 만든 이미지가 배포되는
  아티팩트다.
- 환경 변수나 마운트한 파일로 실행 중인 컨테이너에 전달하는 **설정과 시크릿**.
  데이터베이스 자격 증명, 인증 프로바이더 클라이언트 시크릿, 통합 토큰이
  여기에 포함된다.
- 앞 단계의 자격 증명으로 실행 중인 인스턴스가 연결할 수 있는 **접근 가능한
  PostgreSQL 데이터베이스**. 자세한 내용은
  [데이터베이스 설정](./002-database.md)을 본다.
- 백엔드를 포트 `7007`에서 사용자에게 HTTPS로 노출하는 **네트워크 진입점**.
  보통 인그레스, 로드 밸런서, 리버스 프록시가 맡는다.
- 응답이 멈추면 컨테이너를 재시작하고, 새 이미지를 게시하면 새 버전을
  롤아웃할 수 있는, **헬스 체크가 적용된 런타임**.
- 사용자가 Backstage에 접속하는 공개 URL로 설정한 `app-config.production.yaml`의
  **`app.baseUrl`과 `backend.baseUrl`**. 인증 프로바이더와 프론트엔드는 이 값이
  실제 진입점과 일치해야 동작한다.

  ```yaml title="app-config.production.yaml"
  app:
    baseUrl: https://backstage.example.com
  backend:
    baseUrl: https://backstage.example.com
    listen:
      port: 7007
  ```

## 배포 대상 선택

Backstage는 Node.js 컨테이너를 실행할 수 있는 곳이면 어디서든 실행된다.
조직이 이미 운영하는 환경에 맞는 옵션을 고른다. Backstage를 실행하려고 새
인프라를 도입할 필요는 없다.

| 대상                     | 적합한 경우                                                             |
| :----------------------- | :---------------------------------------------------------------------- |
| 쿠버네티스               | 조직이 이미 쿠버네티스에서 서비스를 운영할 때.                          |
| Amazon ECS / Fargate     | AWS를 쓰고 관리형 컨테이너 스케줄링을 선호할 때.                        |
| Google Cloud Run         | GCP에서 완전 관리형 요청 기반 컨테이너 런타임을 원할 때.                |
| Azure Container Apps     | Azure를 쓰고 관리형 컨테이너 플랫폼을 원할 때.                          |
| 기존 VM 또는 PaaS        | 리버스 프록시 뒤에서 Node.js 프로세스를 직접 실행하고 싶을 때.          |
| Docker Compose           | 소규모 설치나 개념 증명을 실행할 때.                                    |

Backstage는 쿠버네티스 경로의 참조 가이드를
[쿠버네티스로 배포하기](../../deployment/k8s.md)에서 관리한다. 이 가이드는
네임스페이스, 시크릿, 디플로이먼트, 서비스, 클러스터 안의 PostgreSQL 연결을
단계별로 안내한다.

다른 플랫폼은 Backstage 리포지터리의
[커뮤니티 기여 배포 가이드](https://github.com/backstage/backstage/blob/master/contrib/docs/tutorials/)에서
ECS, Cloud Run, Docker Compose 같은 대상을 다룬다. 이 모든 가이드가 공유하는
기본 모델은 [배포 개요](../../deployment/index.md)에서 설명한다.

## 운영 시 고려 사항

모든 배포에 적용되는 운영 세부 사항이 몇 가지 있다. 사용자에게 Backstage를
열기 전에 제대로 갖춰 두는 것이 좋다.

- 로드 밸런서 뒤에서 **여러 레플리카를 실행**한다. Backstage는 스테이트리스이므로
  여러 인스턴스가 같은 PostgreSQL 데이터베이스를 바탕으로 트래픽을 처리할 수
  있다. 자세한 내용은 [배포 확장](./007-scaling.md)에서 다룬다.
- **시크릿을 안전하게 보관**한다. 컨테이너 플랫폼은 보통 쿠버네티스 시크릿,
  AWS Secrets Manager, GCP Secret Manager, Azure Key Vault 같은 시크릿 기능을
  제공한다. 자격 증명을 커밋하지 말고 환경 변수로 설정에서 이를 참조한다.
- **헬스 체크를 켠다.** 플랫폼의 readiness·liveness 프로브를 Backstage 헬스
  엔드포인트에 연결해, 비정상 인스턴스를 로테이션에서 빼고 자동으로
  재시작하게 한다.
- **HTTPS 뒤에서 실행**한다. 인그레스, 로드 밸런서, 리버스 프록시에서 TLS를
  종료하고, 공개 URL을 `app.baseUrl`과 `backend.baseUrl`로 설정한다.

기업 프록시 뒤에서 Backstage를 실행해야 한다면
[기업 프록시 가이드](../../tutorials/corporate-proxy.md)를 본다.

## 다음 단계

Backstage 인스턴스를 배포했다. 이제 환경별로 설정을 효과적으로 관리하는 방법을
살펴보자.

- [설정 우선 개발](./005-config-first.md)
