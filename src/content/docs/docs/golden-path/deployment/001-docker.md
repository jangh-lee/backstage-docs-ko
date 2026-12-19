---
title: Docker 이미지 빌드
slug: docs/golden-path/deployment/docker
description: Backstage 앱을 배포 가능한 Docker 이미지로 빌드하는 방법
---

대상: 개발자와 관리자

## 요약

Backstage의 모든 프로덕션 배포는 Docker 이미지에서 시작한다. 이미지는
프론트엔드와 백엔드를 하나의 아티팩트로 묶으므로, 컨테이너를 실행할 수 있는
어디에나 배포할 수 있다.

이 페이지를 마치면 컨테이너 레지스트리에 푸시할 Docker 이미지가 준비된다.

## Docker 이미지에는 무엇이 들어 있는가?

`@backstage/create-app`으로 앱을 만들면 `Dockerfile`이
`packages/backend/Dockerfile`에 생성된다. 빌드 과정은 프론트엔드와 백엔드를 하나의 이미지에
계층화한다.

1. **백엔드**를 컴파일해 `packages/backend/dist/`에 번들한다.
2. **프론트엔드**를 빌드하면, 백엔드에 기본으로 포함된
   `@backstage/plugin-app-backend` 플러그인이 이를 제공한다.
3. 프로덕션 의존성을 설치하고, 결과물을 가벼운 Node.js 이미지로 패키징한다.

이미지는 root가 아닌 `node` 사용자로 실행되며 `NODE_ENV=production`을
설정한다.

## 이미지 빌드

권장 방식은 **호스트 빌드**다. 컴파일은 내 컴퓨터(또는 CI 러너)에서 하고,
Docker는 결과물을 패키징하기만 한다. 이 방식이 더 빠르고 캐시도 더 잘
활용한다.

리포지터리 루트에서 실행한다.

```shell
yarn install
yarn tsc
yarn build:backend
```

그다음 Docker 이미지를 빌드한다.

```shell
docker image build . -f packages/backend/Dockerfile --tag backstage
```

로컬에서 동작하는지 확인한다.

```shell
docker run -it -p 7007:7007 backstage
```

터미널에 로그가 나타나고 브라우저에서 `http://localhost:7007`을 열 수 있어야
한다.

:::tip[문제 해결]

빌드에 문제가 생기면 Docker 플래그 두 가지가 도움이 된다.

- `--progress=plain`은 접힌 로그 섹션 대신 자세한 출력을 보여 준다.
- `--no-cache`는 모든 레이어를 처음부터 다시 빌드한다.

```shell
docker image build . -f packages/backend/Dockerfile --tag backstage --progress=plain --no-cache
```

:::

## 더 읽을거리

모든 작업을 Docker 안에서 처리하는 전체 멀티 스테이지 Docker 빌드나 프론트엔드
분리 배포는
[Docker 이미지 빌드](../../deployment/docker.md) 참조 문서를 본다.

## 다음 단계

배포하기 전에 프로덕션 의존성 두 가지, 즉 데이터베이스와 인증 프로바이더를
설정해야 한다.

- [프로덕션 데이터베이스 설정](./002-database.md)
