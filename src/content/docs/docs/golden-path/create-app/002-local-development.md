---
title: 앱을 로컬에서 실행하기
slug: docs/golden-path/create-app/local-development
description: 생성한 Backstage 앱을 시작하고 확인하기
---

대상: 개발자와 관리자

이 단계에서는 생성된 프론트엔드와 백엔드를 시작하고, 기본 앱이 동작하는지
확인한다.

## Backstage 시작

1. 생성된 프로젝트 디렉터리에서 다음을 실행한다.

   ```shell
   yarn start
   ```

   같은 터미널에서 프론트엔드와 백엔드 개발 프로세스가 함께 시작된다. 처음
   시작할 때는 프론트엔드를 컴파일하느라 시간이 조금 더 걸릴 수 있다.

1. 브라우저가 자동으로 열리지 않으면
   [http://localhost:3000](http://localhost:3000)에 접속한다.

1. 로그인하라는 창이 나오면
   [게스트 프로바이더](../../auth/guest/provider.md)를 선택한다. 생성된 앱은
   로컬 개발용으로 게스트 인증을 쓴다.

## 앱 확인

[소프트웨어 카탈로그](../../features/software-catalog/index.md)가 생성된 앱의
홈 페이지다. 카탈로그에 **example-website**
[Component](../../features/software-catalog/system-model.md)가 있는지
확인한다. 이 엔티티는 생성된 프로젝트에 포함된 예제 데이터에서 온다.

개발 프로세스는 다음 포트에서 요청을 받는다.

| 프로세스   | URL                     | 용도                                       |
| ---------- | ----------------------- | ------------------------------------------ |
| 프론트엔드 | `http://localhost:3000` | Backstage 사용자 인터페이스를 제공한다.    |
| 백엔드     | `http://localhost:7007` | 플러그인 API와 애플리케이션 데이터를 제공한다. |

카탈로그가 로드되지 않으면 계속하기 전에 두 프로세스의 터미널 출력에서
오류를 확인한다.

## 로컬 개발 이해하기

프론트엔드는 `packages/app`에 있는 React 애플리케이션이며
[Backstage 프론트엔드 시스템](../../frontend-system/index.md)으로 만들어졌다.
개발 중에는 프론트엔드 파일이 바뀔 때마다 Backstage CLI가 다시 컴파일한다.

백엔드는 `packages/backend`에 있는 Node.js 애플리케이션이며
[Backstage 백엔드 시스템](../../backend-system/index.md)으로 만들어졌다.
백엔드 파일이 바뀌면 개발 프로세스가 백엔드를 다시 시작한다. 임시 PostgreSQL
데이터베이스는 백엔드를 다시 로드해도 데이터를 유지한다. `yarn start`를 새로
실행하면 빈 데이터베이스로 시작한다.

다음 단계에서도 `yarn start`를 계속 실행해 둔다. 튜토리얼을 마치면 터미널에서
**Control+C**를 눌러 두 프로세스를 모두 중지한다.

## 다음 단계

[생성된 포털 둘러보기](./003-explore-app.md)로 넘어간다.
