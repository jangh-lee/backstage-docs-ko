---
title: 포털 둘러보기
slug: docs/golden-path/create-app/explore-app
description: 생성한 Backstage 앱의 기능과 예제 데이터 둘러보기
---

대상: 개발자와 관리자

이 단계에서는 설정을 바꾸지 않고 기본 앱을 둘러본다. 따라 하는 동안
`yarn start`로 앱을 계속 실행해 둔다.

## 소프트웨어 카탈로그 둘러보기

1. [http://localhost:3000](http://localhost:3000)을 연다. 생성된 앱은
   [소프트웨어 카탈로그](../../features/software-catalog/index.md)를 홈
   페이지로 연다.

1. 카탈로그에서 다음 [엔티티 kind](../../features/software-catalog/system-model.md)를
   찾는다.

   - **example-website**: Component.
   - **examples**: System.
   - **example-grpc-api**: API.

1. **example-website**를 열어 관계를 확인한다. 이 컴포넌트는 **examples**
   시스템에 속하고 **example-grpc-api**를 제공한다.

이 엔티티들은 `examples/entities.yaml`에서 로드된다. 소유권, 라이프사이클,
API, 관계를 나타내는
[카탈로그 디스크립터 형식](../../features/software-catalog/descriptor-format.md)을
보여 주는 예제다.

## 카탈로그 검색

1. 사이드바에서 **Search**를 연다.
1. `example-website`를 검색한다.
1. 일치하는 카탈로그 결과를 연다.

생성된 백엔드에는 [검색 플러그인](../../features/search/getting-started.md)과
[카탈로그 검색 콜레이터](../../features/search/collators.md)가 포함되어 있어,
별도 설정 없이 예제 엔티티를 검색할 수 있다.

## 소프트웨어 템플릿 살펴보기

1. 사이드바에서 **Create**를 연다.
1. **Example Node.js Template**을 찾는다.
1. 템플릿을 열어 입력 필드를 살펴보되, 실행하지는 않는다.

[소프트웨어 템플릿](../../features/software-templates/index.md)은
`examples/template/template.yaml`에서 로드된다. 템플릿을 실행하면 GitHub에
리포지터리를 게시하는데, 이를 위해서는
[GitHub 통합](../../integrations/github/locations.md)을 설정해야 한다. 통합은
조직에 맞게 Backstage를 조정할 때 설정하며, 기본 앱을 다루는 이 튜토리얼에서는
설정하지 않는다.

## 로컬 아이덴티티와 환경 설정 확인

사이드바에서 **Settings**를 연다. 생성된 앱은 로컬 개발용으로
[게스트 인증 프로바이더](../../auth/guest/provider.md)를 쓰므로, 프로필에
게스트 사용자로 표시된다. 기본 제공되는 라이트 테마와 다크 테마도 전환할 수
있다.

프로덕션 배포에서는 게스트 인증을 적절한
[아이덴티티 프로바이더](../../auth/index.md)로 바꿔야 한다. 이 요구 사항은
[배포 골든 패스](../deployment/index.md)에서 다룬다.

## 이해도 확인

계속하기 전에 다음을 할 수 있는지 확인한다.

- 카탈로그에서 예제 컴포넌트, 시스템, API를 찾는다.
- 엔티티 사이의 관계를 따라간다.
- Search로 카탈로그 엔티티를 찾는다.
- 예제 소프트웨어 템플릿의 위치를 안다.
- Settings에서 현재 게스트 사용자를 확인한다.

## 다음 단계

[생성된 프로젝트 이해하기](./004-understand-project.md)로 넘어간다.
