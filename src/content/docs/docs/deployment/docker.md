---
title: Docker 이미지 빌드
description: 배포용 Backstage Docker 이미지를 빌드하는 방법
sidebar:
  label: Docker
---

## 요약

이 섹션에서는 Backstage 앱을 배포 가능한 Docker 이미지로 빌드하는 방법을 설명한다. 내용은 세 부분으로 나뉜다. 첫 번째는 호스트 빌드 방식으로, 속도가 빠르고 캐시가 더 효율적이며 대개 더 단순하기 때문에 권장한다. 두 번째는 Docker 안에서 전부 빌드하는 멀티 스테이지 빌드를 다루고, 마지막은 프론트엔드와 백엔드를 별도 이미지로 배포하는 방법을 다룬다.

## 사전 요구 사항

이 가이드는 Docker와 그 동작 방식을 기본적으로 이해하고 있다고 가정한다. Docker가 처음이라면 [Docker 개요](https://docs.docker.com/get-started/overview/) 가이드부터 시작하면 된다.

다음 사전 요구 사항도 갖춰 두는 것이 좋다.

1. [시작하기 가이드](../getting-started/index.md)에 따라 앱을 만든다
2. 인증 프로바이더를 설정한다. [인증 가이드](../getting-started/config/authentication.md)부터 보면 좋다. 기본 [게스트 인증 프로바이더](../auth/guest/provider.md)는 컨테이너 환경에서 쓰도록 만든 것이 아니다
3. 접속할 수 있는 Postgres 데이터베이스를 준비한다. [데이터베이스 가이드](../getting-started/config/database.md)가 도움이 된다

:::caution

이 사전 요구 사항을 해결하지 않고 진행하면 원치 않는 결과가 생길 가능성이 매우 높다. 가장 흔한 경우는 적절한 인증 프로바이더를 설정하지 않은 것인데, 기본 [게스트 인증 프로바이더](../auth/guest/provider.md)는 컨테이너 환경에서 쓰도록 만든 것이 아니기 때문이다.

:::

## 호스트 빌드

이 섹션에서는 빌드 대부분을 Docker 밖에서 수행해 Backstage 리포지터리로 Docker 이미지를
빌드하는 방법을 설명한다. 거의 항상 더 빠른 방식이다. 빌드 단계가 더 빨리 실행되는
편이고, 호스트에서 의존성을 더 효율적으로 캐시할 수 있어 변경 하나로 전체 캐시가
무효화되지 않기 때문이다.

호스트 빌드에서 필요한 단계는 `yarn install`로 의존성을 설치하고, `yarn tsc`로 타입
정의를 생성하고, `yarn build:backend`로 백엔드 패키지를 빌드하는 것이다.

:::note
이 명령은 Docker 베이스 이미지와 같은 Node 버전으로 실행한다. 다른 버전을 쓰면 런타임에 네이티브 모듈이 실패한다.
:::

CI 워크플로에서는 루트에서 다음과 같이 실행할 수 있다.

```bash
yarn install --immutable

# tsc는 리포지터리 루트의 dist-types/에 타입 정의를 출력하고, 빌드가 이를 사용한다
yarn tsc

# 백엔드를 빌드한다. 모든 것을 packages/backend/dist 폴더에 번들로 묶는다.
yarn build:backend
```

호스트 빌드가 끝나면 이미지를 빌드할 준비가 된 것이다. `@backstage/create-app`으로 새 앱을
만들면 다음 `Dockerfile`이 포함된다.

```dockerfile
FROM node:24-trixie-slim

# sqlite3 의존성을 설치한다. 이미지에서 sqlite3를 쓰지 않으면 건너뛰어도 되며,
# 그 경우 package.json에서 better-sqlite3도 "devDependencies"로 옮겨야 한다.
RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,target=/var/lib/apt,sharing=locked \
    apt-get update && \
    apt-get install -y --no-install-recommends libsqlite3-dev && \
    rm -rf /var/lib/apt/lists/*

# 여기부터는 최소 권한인 `node` 사용자로 백엔드를 실행한다.
USER node

# 앱 디렉터리가 `node` 소유로 만들어져야 한다.
# 대신 `root` 소유로 만들어지면 아래 `tar` 명령이 실패한다: `can't create directory 'packages/': Permission denied`.
# 이 경우 BuildKit을 켜서(`DOCKER_BUILDKIT=1`) 앱 디렉터리가 `node` 소유로 제대로 만들어지게 한다.
WORKDIR /app

# Yarn에 필요한 파일을 복사한다
COPY --chown=node:node .yarn ./.yarn
COPY --chown=node:node .yarnrc.yml ./
COPY --chown=node:node backstage.json ./

# 많은 Node.js 의존성을 프로덕션 모드로 전환한다.
ENV NODE_ENV=production

# 불필요한 docker 캐시 무효화를 피하려고 리포지터리 골격을 먼저 복사한다.
# 골격에는 모노레포 각 패키지의 package.json이 들어 있으며,
# yarn.lock과 루트 package.json이 함께 있으면 yarn install을 실행하기에 충분하다.
COPY --chown=node:node yarn.lock package.json packages/backend/dist/skeleton.tar.gz ./
RUN tar xzf skeleton.tar.gz && rm skeleton.tar.gz

RUN --mount=type=cache,target=/home/node/.cache/yarn,sharing=locked,uid=1000,gid=1000 \
    yarn workspaces focus --all --production && rm -rf "$(yarn cache clean)"

# 예시를 포함한다. 필요 없으면 이 줄을 지우면 된다
COPY --chown=node:node examples ./examples

# 그다음 나머지 백엔드 번들과 필요한 다른 파일을 복사한다.
COPY --chown=node:node packages/backend/dist/bundle.tar.gz app-config*.yaml ./
RUN tar xzf bundle.tar.gz && rm bundle.tar.gz

CMD ["node", "packages/backend", "--config", "app-config.yaml", "--config", "app-config.production.yaml"]
```

`backend:bundle` 명령과 `skeleton.tar.gz` 파일이 동작하는 방식은
[`backend:bundle` 명령 문서](../tooling/cli/module-build.md#package-bundle)에서 자세히 볼 수
있다.

`Dockerfile`은 `packages/backend/Dockerfile`에 있지만, 리포지터리 루트를 빌드 컨텍스트로
삼아 실행해야 한다. 그래야 루트의 `yarn.lock`과 `package.json`, 그리고 `.npmrc`처럼
필요할 수 있는 다른 파일에 접근할 수 있다.

`@backstage/create-app` 명령은 빌드 컨텍스트 크기를 줄여 빌드 속도를 높이도록 리포지터리
루트에 다음 `.dockerignore`를 추가한다.

```text
.git
.yarn/cache
.yarn/install-state.gz
node_modules
packages/*/src
packages/*/node_modules
plugins
*.local.yaml
```

프로젝트를 빌드하고 `.dockerignore`와 `Dockerfile`을 준비했다면 이제 최종 이미지를 빌드할
수 있다. 리포지터리 루트에서 빌드를 실행한다.

```bash
docker image build . -f packages/backend/Dockerfile --tag backstage
```

이미지를 로컬에서 실행해 보려면 다음을 실행한다.

```sh
docker run -it -p 7007:7007 backstage
```

그러면 터미널에 로그가 나오기 시작하고, 브라우저에서 `http://localhost:7007`을 열 수
있다.

## 멀티 스테이지 빌드

:::note

이 설정에서는 `.dockerignore`가 다르다. 자세한 내용은 아래를 읽어 보자.

:::

이 섹션에서는 Docker 안에서 프로젝트 전체를 빌드하는 멀티 스테이지 Docker 빌드를 설정하는
방법을 설명한다. 보통 호스트 빌드보다 느리지만, 빌드 환경에서 Docker in Docker를 쓸 수
없거나 다른 요구 사항 때문에 이 방식이 필요할 때가 있다.

빌드는 세 단계로 나뉜다. 첫 번째 단계는 초기 설치 단계에 필요한 `package.json` 파일을
모두 찾아, 모든 의존성을 설치하는 초기 `yarn install`을 캐시할 수 있게 한다. 두 번째
단계는 빌드 자체를 실행하며, 호스트 빌드에서 호스트가 실행하는 단계와 비슷하다. 세 번째이자
마지막 단계는 모든 것을 최종 이미지로 패키징하며, 호스트 빌드의 `Dockerfile`과 비슷하다.

다음 `Dockerfile`은 멀티 스테이지 빌드를 실행하며, 리포지터리 루트에 추가해야 한다.

```dockerfile
# 1단계 - yarn install 골격 레이어 생성
FROM node:24-trixie-slim AS packages

WORKDIR /app
COPY backstage.json package.json yarn.lock ./
COPY .yarn ./.yarn
COPY .yarnrc.yml ./

COPY packages packages

# 내부 플러그인이 없으면 이 줄을 주석 처리한다
COPY plugins plugins

RUN find packages \! -name "package.json" -mindepth 2 -maxdepth 2 -exec rm -rf {} \+

# 2단계 - 의존성 설치와 패키지 빌드
FROM node:24-trixie-slim AS build

# sqlite3 의존성을 설치한다. 이미지에서 sqlite3를 쓰지 않으면 건너뛰어도 되며,
# 그 경우 package.json에서 better-sqlite3도 "devDependencies"로 옮겨야 한다.
RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,target=/var/lib/apt,sharing=locked \
    apt-get update && \
    apt-get install -y --no-install-recommends libsqlite3-dev && \
    rm -rf /var/lib/apt/lists/*

USER node
WORKDIR /app

COPY --from=packages --chown=node:node /app .

RUN --mount=type=cache,target=/home/node/.cache/yarn,sharing=locked,uid=1000,gid=1000 \
    yarn install --immutable

COPY --chown=node:node . .

RUN yarn tsc
RUN yarn --cwd packages/backend build

RUN mkdir packages/backend/dist/skeleton packages/backend/dist/bundle \
    && tar xzf packages/backend/dist/skeleton.tar.gz -C packages/backend/dist/skeleton \
    && tar xzf packages/backend/dist/bundle.tar.gz -C packages/backend/dist/bundle

# 3단계 - 실제 백엔드 이미지 빌드와 프로덕션 의존성 설치
FROM node:24-trixie-slim

# sqlite3 의존성을 설치한다. 이미지에서 sqlite3를 쓰지 않으면 건너뛰어도 되며,
# 그 경우 package.json에서 better-sqlite3도 "devDependencies"로 옮겨야 한다.
RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,target=/var/lib/apt,sharing=locked \
    apt-get update && \
    apt-get install -y --no-install-recommends libsqlite3-dev && \
    rm -rf /var/lib/apt/lists/*

# 여기부터는 최소 권한인 `node` 사용자로 백엔드를 실행한다.
USER node

# 앱 디렉터리가 `node` 소유로 만들어져야 한다.
# 대신 `root` 소유로 만들어지면 아래 `tar` 명령이
# 실패한다: `can't create directory 'packages/': Permission denied`.
# 이 경우 BuildKit을 켜서(`DOCKER_BUILDKIT=1`)
# 앱 디렉터리가 `node` 소유로 제대로 만들어지게 한다.
WORKDIR /app

# 빌드 단계와 컨텍스트에서 설치 의존성을 복사한다
COPY --from=build --chown=node:node /app/.yarn ./.yarn
COPY --from=build --chown=node:node /app/.yarnrc.yml  ./
COPY --from=build --chown=node:node /app/backstage.json ./
COPY --from=build --chown=node:node /app/yarn.lock /app/package.json /app/packages/backend/dist/skeleton/ ./

# 참고: 골격 번들에는 package.json 파일만 들어 있다. 앱에 `bin` export를 정의한
# 플러그인이 있으면, yarn install 중에 node_modules/.bin에 링크되도록
# bin 파일도 함께 복사해야 한다.

RUN --mount=type=cache,target=/home/node/.cache/yarn,sharing=locked,uid=1000,gid=1000 \
    yarn workspaces focus --all --production && rm -rf "$(yarn cache clean)"

# 빌드 단계에서 빌드한 패키지를 복사한다
COPY --from=build --chown=node:node /app/packages/backend/dist/bundle/ ./

# 런타임에 필요한 다른 파일을 복사한다
COPY --chown=node:node app-config*.yaml ./

# 예시를 포함한다. 필요 없으면 이 줄을 지우면 된다
COPY --chown=node:node examples ./examples

# 많은 Node.js 의존성을 프로덕션 모드로 전환한다.
ENV NODE_ENV=production

CMD ["node", "packages/backend", "--config", "app-config.yaml", "--config", "app-config.production.yaml"]
```

새로 만든 Backstage 앱에는 보통 `plugins/` 폴더가 없으므로 해당 줄을 주석 처리해야 한다.
또한 이 빌드는 메인 리포지터리에서는 동작하지 않는다. 빌드에 쓰이는 `backstage-cli`가
제대로 설치되지 않기 때문이다.

리포지터리를 새로 클론한 상태가 아닌 곳에서 빌드한다면 `.dockerignore`를 설정해 빌드
속도를 높여야 한다. 이 파일은 호스트 빌드용과 다르다. 빌드에 모든 패키지의 소스 코드가
필요하기 때문이다. 하지만 호스트에 있는 기존 빌드 출력이나 의존성은 무시할 수 있다. 기존
`.dockerignore`의 내용을 다음으로 바꾼다.

```text
dist-types
node_modules
packages/*/dist
packages/*/node_modules
plugins/*/dist
plugins/*/node_modules
*.local.yaml
```

프로젝트 루트에 `Dockerfile`과 `.dockerignore`를 모두 추가했다면, 다음을 실행해 지정한
태그로 컨테이너를 빌드한다.

```sh
docker image build -t backstage .
```

이미지를 로컬에서 실행해 보려면 다음을 실행한다.

```sh
docker run -it -p 7007:7007 backstage
```

그러면 터미널에 로그가 나오기 시작하고, 브라우저에서 `http://localhost:7007`을 열 수
있다.

## 프론트엔드 분리

:::note

이 단계는 선택 사항이며, 이렇게 하면 `@backstage/plugin-app-backend` 플러그인의 기능을
쓸 수 없게 된다. 특히 백엔드가 더 이상 프론트엔드 설정을 주입하지 않으므로, 프론트엔드
번들을 빌드할 때 올바른 설정을 사용해야 한다.

:::

프론트엔드를 백엔드와 분리해서 서빙하고 싶을 때가 있다. 별도 이미지로 서빙하거나 정적
파일 서빙 서비스를 쓰는 경우다. 이를 위한 첫 단계는 백엔드 패키지에서 `app-backend`
플러그인을 제거하는 것이며, 방법은 다음과 같다.

1. `packages/backend/src/plugins/app.ts`를 삭제한다
2. `packages/backend/src/index.ts`에서 다음 줄을 제거한다.

   ```ts
   backend.add(import('@backstage/plugin-app-backend'));
   ```

3. `packages/backend/package.json`에서 `@backstage/plugin-app-backend`와 앱 패키지
   의존성(예: `app`)을 제거한다. 앱 패키지 의존성을 제거하지 않으면 앱이 여전히 빌드되어
   백엔드와 함께 번들된다.

백엔드에서 `app-backend`를 제거하고 나면, 선호하는 정적 파일 서빙 방식으로 프론트엔드를
서빙할 수 있다. NGINX 이미지를 설정하는 예시는
[메인 리포지터리의 contrib 폴더](https://github.com/backstage/backstage/blob/master/contrib/docker/frontend-with-nginx)에
있다.

프론트엔드용 docker 빌드를 따로 만든다면 `.dockerignore`도 알맞게 조정해야 할 것이다.
대개 `packages/app/dist`가 무시되지 않게 하면 된다.

## 문제 해결 팁

Docker 이미지를 빌드하다 보면 가끔 문제가 생길 수 있다. 이럴 때 도움이 되는 유용한 플래그가 두 가지 있다.

- `--progress=plain`: 더 자세한 출력을 보여 주고 로그를 섹션으로 접지 않는다. 오류가 났는데 마지막 명령과 종료 코드 정도만 보일 때 매우 유용하다. 이 플래그를 쓰면 오류가 실제로 어디서 났는지 볼 가능성이 높아진다.
- `--no-cache`: 매번 모든 레이어를 다시 빌드한다. 처음부터 빌드하고 있는지 확실히 하고 싶을 때 유용하다.

다음은 이 플래그를 사용하는 예시다.

```sh
docker image build . -f packages/backend/Dockerfile --tag backstage --progress=plain --no-cache
```

## 커뮤니티가 기여한 Dockerfile 대안

앞에서 언급한 `packages/backend`의 `Dockerfile`은 Backstage 메인테이너가 유지 관리한다. 이 밖에 `contrib/docker`에는 커뮤니티가 기여한 Dockerfile 대안도 있다. `contrib/docker`의 `Dockerfile`은 Backstage 메인테이너가 유지 관리하지 않으며, `packages/backend`의 `Dockerfile`이 갱신될 때 반드시 함께 갱신되지는 않는다.

### 최소 강화 이미지

`contrib/docker/minimal-hardened-image` 디렉터리에는 취약점을 줄이기 위해 [`wolfi-base`](https://github.com/wolfi-dev) 이미지를 사용하는 기여된 `Dockerfile`이 있다. 기여 당시 이 대안 `Dockerfile`로 빌드한 Backstage docker 이미지는 `packages/backend/Dockerfile`로 빌드한 이미지에 비해 취약점이 98.2% 적었다.

유지 관리 부담을 줄이기 위해 `contrib/docker/minimal-hardened-image/Dockerfile` 파일에서는 이미지 다이제스트를 제거했다. 다이제스트를 포함한 전체 예시는 `cgr.dev/chainguard/wolfi-base:latest@sha256:3d6dece13cdb5546cd03b20e14f9af354bc1a56ab5a7b47dca3e6c1557211fcf`이며, `Dockerfile`의 `FROM` 줄이 다이제스트를 사용하도록 갱신하기를 권한다. 최신 다이제스트를 얻으려면 이미지를 docker pull 한다. 다이제스트를 사용하면 Dependabot이나 Renovate 같은 도구가 어떤 이미지 다이제스트를 쓰는지 정확히 알 수 있고, 새 다이제스트가 나오면 풀 리퀘스트를 생성할 수 있다.

해결된 취약점 수정이 자주 반영되도록 Dependabot/Renovate나 비슷한 도구를 설정해 이미지를 최신 상태로 유지하기를 권한다.
