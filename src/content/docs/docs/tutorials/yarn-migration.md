---
title: Yarn 4로 마이그레이션하기
description: Backstage 프로젝트가 Yarn 4를 사용하도록 마이그레이션하는 방법을 안내하는 가이드
---

`@backstage/create-app`으로 만든 Backstage 프로젝트는 이제 [Yarn 4](https://yarnpkg.com/)를 사용한다. 이전 버전의 Backstage가 아직 [Yarn 1](https://classic.yarnpkg.com/)을 쓰고 있어서 마이그레이션하려는 경우, 이 튜토리얼이 도움이 된다.

## 마이그레이션

이 가이드와 함께 [Yarn 마이그레이션 가이드](https://yarnpkg.com/getting-started/migration)도 꼭 확인한다.

### 무시 파일 업데이트

먼저 앱에 최신 무시(ignore) 항목이 있는지 확인한다. 새로 만든 프로젝트에는 모두 포함되어 있지만, 기존 프로젝트에는 없을 수 있다.

`.gitignore`에 다음을 추가한다.

```text
# Yarn files
.pnp.*
.yarn/*
!.yarn/patches
!.yarn/plugins
!.yarn/releases
!.yarn/sdks
!.yarn/versions
```

`.dockerignore`에는 다음을 추가한다.

```text
.yarn/cache
.yarn/install-state.gz
```

### 설치

이제 실제 설치로 넘어간다. 되돌아가 문제를 디버깅해야 할 때를 대비해, 대부분의 단계를 별도의 Git 커밋으로 남기기를 권장한다. Yarn 4를 설치하려면 프로젝트 루트에서 다음 명령을 실행한다.

```bash
yarn set version 4.x
```

:::note

위 명령이 동작하지 않으면 `yarn set version latest`를 실행해야 할 수 있다. 다만 Yarn 4보다 높은 버전으로 올라갈 수 있으므로 주의해서 사용한다.

:::

나중에 Yarn 워크스페이스 도구 플러그인이 필요하므로 함께 설치한다.

```bash
yarn plugin import @yarnpkg/plugin-workspace-tools
```

이제 모든 의존성을 다시 설치할 준비가 끝났다. 이 과정에서 `yarn.lock`이 업데이트되고, 프로젝트는 Yarn 노드 링커로 `node-modules`를 쓰도록 전환된다.

`.yarnrc`가 있었다면 이제 삭제해도 되지만, 옵션은 반드시 `.yarnrc.yml`로 옮긴다. 전체 옵션 목록은 [Yarn 설정 문서](https://yarnpkg.com/configuration/manifest)를 참고한다. 예를 들어 `registry`는 이제 `npmRegistryServer`이고, `network-timeout`은 `httpTimeout`이다.

### 사용 방식 마이그레이션

여기까지 하면 Yarn 4 설정이 모두 끝난다. 남은 일은 Yarn의 [마이그레이션 가이드](https://yarnpkg.com/getting-started/migration)에 따라 Yarn 사용 방식을 마이그레이션하는 것이다. 예를 들어 `yarn install --frozen-lockfile` 명령은 모두 `yarn install --immutable`로 바꿔야 한다.

`Dockerfile`도 모두 수정해, Yarn 4 설치 파일을 이미지로 복사하는 명령을 추가해야 한다.

```dockerfile
COPY .yarn ./.yarn
COPY .yarnrc.yml ./
```

멀티 스테이지 `Dockerfile`에서는 `yarn` 명령을 실행하는 각 스테이지에도 Yarn 4 설치 파일이 필요하다. 예를 들어 최종 스테이지에 다음을 추가해야 할 수 있다.

```dockerfile
COPY --from=build --chown=node:node /app/.yarn ./.yarn
COPY --from=build --chown=node:node /app/.yarnrc.yml  ./
```

Yarn 4에서는 `yarn install`의 `--production` 플래그가 제거되었다. 대신 `yarn workspaces focus --all --production`을 써야 프로덕션 배포에 개발 의존성이 설치되지 않는다. 다만 `yarn workspaces focus`는 `--immutable` 플래그를 지원하지 않는다.

```dockerfile
RUN yarn workspaces focus --all --production && rm -rf "$(yarn cache clean)"
```

또한 `yarn config`는 임의의 키-값 쌍을 저장할 수 있던 방식에서 미리 정의된 몇 가지 쌍만 지원하는 방식으로 바뀌었다. 이전에는 [node-gyp 관련 문제](https://github.com/backstage/backstage/issues/11583)를 우회하려고 선호하는 `python3` 인터프리터를 설정했는데, 이제는 적절한 대체 방법을 제공해야 한다.

```dockerfile
# highlight-add-start
# `node-gyp`가 사용할 Python 인터프리터를 설정한다
ENV PYTHON=/usr/bin/python3
# highlight-add-end

# sqlite3 의존성을 설치한다. 이미지에서 sqlite3를 쓰지 않으면 건너뛸 수 있다.
# 이 경우 better-sqlite3도 package.json의 "devDependencies"로 옮겨야 한다.
RUN apt-get update && \
    apt-get install -y --no-install-recommends libsqlite3-dev python3 build-essential && \
    # highlight-remove-start
    rm -rf /var/lib/apt/lists/* && \
    yarn config set python /usr/bin/python3
    # highlight-remove-end
    # highlight-add-next-line
    rm -rf /var/lib/apt/lists/*
```

설치 중 일부 모듈이 `node-gyp`를 간접적으로 실행하므로, `PYTHON` 환경 변수는 `Yarn`이 실행되기 전의 비교적 이른 시점에 선언해야 한다.

프로젝트에 `package.json`의 `"bin"` 항목으로 노출되는 내부 CLI 도구가 있다면, 이 패키지를 프로젝트 루트 `package.json`의 의존성으로 추가해야 한다. 그래야 Yarn이 실행 파일을 인식해 `yarn <executable>`로 쓸 수 있다.
