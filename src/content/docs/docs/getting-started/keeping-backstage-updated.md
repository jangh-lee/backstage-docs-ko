---
title: Backstage 최신 상태로 유지하기
description: Backstage 앱을 최신 상태로 유지하는 방법
---

대상: 개발자와 관리자

:::note
이 절의 개념을 잘 이해하려면 [모노레포](https://semaphoreci.com/blog/what-is-monorepo), [유의적 버전](https://semver.org), [CHANGELOG](https://keepachangelog.com)를 알아 두는 것이 좋다.
:::

## 요약

Backstage는 계속 개선되므로 최신 릴리스와 보조를 맞추는 것이 좋다. Backstage는 애플리케이션이나 서비스보다는 라이브러리에 가깝다. `create-react-app`처럼 `@backstage/create-app` 도구도 앞으로 발전시켜 나갈 출발점을 제공한다.

## backstage-cli로 Backstage 버전 올리기

Backstage CLI에는 사용 중인 모든 `@backstage` 패키지와 의존성을 최신 버전으로 올리는 명령 [versions:bump](../tooling/cli/module-migrate.md#versionsbump)가 있다.

```bash
yarn backstage-cli versions:bump
```

모든 `@backstage` 패키지를 한꺼번에 올리는 이유는 패키지끼리 맺고 있는 의존 관계를 유지하기 위해서다.

<a name="plugin"></a>
:::tip

버전 올리기 과정을 더 쉽고 간편하게 하려면 [Backstage yarn 플러그인](#managing-package-versions-with-the-backstage-yarn-plugin)을 사용하기를 강력히 권장한다

:::

기본적으로 bump 명령은 `@backstage` 패키지를 매달 릴리스되는 최신 `main` 릴리스 라인으로 올린다. 매주 릴리스되는 `next` 릴리스 라인을 따라가려면 `--release next` 옵션을 쓴다.

```bash
yarn backstage-cli versions:bump --release next
```

`--release` 옵션으로 특정 버전을 지정할 수도 있다. 앱을 특정 릴리스에 고정하거나 이전 버전으로 내려야 할 때(예: `1.45.0`에서 `1.43.0`으로 되돌리기) 유용하다.

:::caution
Backstage가 의존성을 관리하는 방식 때문에, 릴리스가 크게 벌어진 버전으로(예: 2~3개 릴리스 전으로) 내리면 패키지 불일치나 오류가 생길 수 있다. 이 방법은 작은 조정에 알맞다.
:::

```bash
yarn backstage-cli versions:bump --release 1.43.0
```

다른 플러그인도 쓰고 있다면 `--pattern` 옵션을 넘겨 `@backstage/*` 의존성 외의 것도 함께 업데이트할 수 있다.

```bash
yarn backstage-cli versions:bump --pattern '@{backstage,roadiehq}/*'
```

## create-app 템플릿 변경 사항 따라가기

`@backstage/create-app` 명령은 **템플릿**으로 Backstage 설치의 초기 구조를 만든다. Backstage 리포지터리의 템플릿 소스는 주기적으로 업데이트되지만, 로컬 `app`과 `backend` 패키지는 `create-app`을 실행한 시점에 만들어진 것이라 템플릿 업데이트가 자동으로 반영되지 않는다.

그래서 템플릿이 바뀔 때마다 업그레이드 안내와 함께 `@backstage/create-app` 패키지의 [변경 로그](https://github.com/backstage/backstage/blob/master/packages/create-app/CHANGELOG.md)에 기록한다. 패키지를 올릴 때는 이 변경 로그에서 해당하는 업데이트가 있는지 살펴보기를 권장한다. 대안으로 [Backstage Upgrade Helper](https://backstage.github.io/upgrade-helper/)는 Backstage 두 버전 사이의 모든 변경 사항을 한곳에 모아 보여 준다. 현재 설치한 Backstage 버전은 `backstage.json`에서 확인할 수 있다.

## 자동화된 codemod 적용하기

패키지 버전을 올리고 create-app / Upgrade Helper의 차이(diff)를 반영한 뒤에는 해당 릴리스의 _versioned_ Codemod Registry 레시피를 실행한다. Material-UI에서 Backstage UI로 옮기는 것 같은 큰 작업은 준비가 되면 _misc_ 레시피를 사용한다. 명령과 자세한 내용은 [Codemods](../tooling/codemods.md)에 있다.

<a id="managing-package-versions-with-the-backstage-yarn-plugin"></a>

## Backstage yarn 플러그인으로 패키지 버전 관리하기

Backstage yarn 플러그인은 `backstage.json`에 적힌 Backstage 전체 버전을 기준으로 패키지마다 알맞은 버전을 정해 주므로 Backstage 패키지 버전을 더 쉽게 관리할 수 있다. 그러면 Backstage 모노레포 전체의 package.json을 일일이 업데이트하지 않아도 되고, 새 `@backstage` 의존성을 추가할 때도 현재 설치된 Backstage 릴리스에 맞는 버전을 직접 찾을 필요가 없다.

### 요구 사항

yarn 플러그인을 쓰려면 yarn 4.1.1 이상을 사용해야 한다.

### 설치

yarn 플러그인을 설치하려면 Backstage 모노레포에서 다음 명령을 실행한다.

```bash
yarn plugin import https://versions.backstage.io/v1/tags/main/yarn-plugin
```

그 결과로 파일 시스템에 생긴 변경 사항은 리포지터리에 커밋해야 한다.

:::tip

Backstage를 업그레이드하려는 시점에 Backstage Yarn 플러그인을 추가하면 모든 것이 정상 동작하는지 확인하기 쉬워 가장 좋다.

:::

### 사용법

yarn 플러그인을 설치하면 현재 릴리스된 `@backstage` 패키지의 버전을 package.json에서 `"backstage:^"` 문자열로 바꿀 수 있다. 이 문자열은 yarn이 `backstage.json`의 Backstage 전체 버전을 기준으로 버전을 결정하게 한다.

:::tip

`backstage.json`은 플러그인이 동작하는 데 핵심이므로, 이 파일을 CI/CD 파이프라인과 컨테이너 빌드에 반드시 포함해야 한다.

:::

위에서 설명한 `backstage-cli versions:bump` 명령은 yarn 플러그인이 설치되어 있는지 감지하며, 설치되어 있으면 모노레포 전체의 의존성이 이 플러그인을 쓰도록 자동으로 마이그레이션한다.

## 의존성 불일치 추가 정보

Backstage는 [Yarn 워크스페이스](https://classic.yarnpkg.com/en/docs/workspaces/)를 쓰는 모노레포로 구성되어 있다. 따라서 `app`과 `backend` 패키지, 그리고 직접 추가한 사용자 정의 플러그인은 각자 `package.json`과 의존성이 있는 별개의 패키지다.

패키지끼리 어떤 의존성의 버전이 _같으면_ 그 의존성은 모노레포 루트의 메인 `node_modules` 폴더로 끌어올려져(hoisting) 패키지 사이에서 공유된다. 같은 의존성의 _다른_ 버전이 있으면 Yarn은 해당 패키지 안에 `node_modules` 폴더를 따로 만든다. 그러면 같은 패키지의 여러 버전이 설치되어 한 앱에서 함께 쓰일 수 있다.

Backstage 코어 패키지는 `@backstage/core-plugin-api`, `@backstage/core-components`, `@backstage/plugin-catalog-react`, `@backstage/backend-plugin-api` 같은 패키지가 중복 설치되어도 견디도록 설계되어 있다. 그래도 여러 버전이 있으면 번들 크기와 설치 시간이 늘어나고, 오래된 간접 의존성이 lockfile에 남을 수 있다.

### `yarn dedupe`로 중복 제거하기

Backstage 패키지를 업그레이드한 뒤에는 `yarn why`로 특정 패키지를 필요로 하는 의존성을 확인한다.

```bash
yarn why @backstage/plugin-techdocs-node
```

`yarn dedupe`를 실행하면 호환되는 의존성 해석 결과를 하나로 합친다.

```bash
yarn dedupe
```

의존성 범위가 호환되지 않으면 Yarn은 버전을 중복 제거하지 못한다. 여러 버전이 남아 있으면 의존성 범위를 검토하고, 오래된 버전을 요구하는 패키지를 업그레이드한다. 그 결과로 바뀐 lockfile을 검토하고, 커밋하기 전에 애플리케이션의 빌드와 테스트를 실행한다.

## 프록시

Backstage CLI는 `NODE_USE_ENV_PROXY=1`이 설정되어 있으면 표준 환경 변수 `HTTP_PROXY`, `HTTPS_PROXY`, `NO_PROXY`를 따른다. 자세한 내용은 [기업 프록시 가이드](../tutorials/corporate-proxy.md)를 참고한다.

인터넷 접근이 제한된 환경에서는 yarn에도 프록시가 필요할 때가 있다. yarn은 다른 모듈과 다른 설정을 쓴다. 위에서 [설명한](#managing-package-versions-with-the-backstage-yarn-plugin) Backstage yarn 플러그인을 쓰기로 했다면 프록시 값을 추가로 설정해야 한다.
모든 환경과 상황에서 프록시 설정이 항상 필요하다면 [yarnrc.yml 파일](https://yarnpkg.com/configuration/yarnrc)에 `httpProxy`와 `httpsProxy` 값을 추가하면 된다. 일부 환경(예: 개발자 워크스테이션)에서만 필요하고 다른 환경(예: AWS에서 돌아가는 CI 빌드 서버)에서는 필요 없다면 yarnrc.yml 파일을 고치지 말고, 프록시가 필요한 환경과 상황에서만 환경 변수 `YARN_HTTP_PROXY`와 `YARN_HTTPS_PROXY`를 설정한다.

**Backstage yarn 플러그인을 쓸 계획이라면 플러그인을 설치하고 `versions:bump` 명령을 실행할 때 이 추가 yarn 프록시 설정이 모두 필요하다**. Backstage yarn 플러그인을 쓰지 않을 계획이라면 프록시 설정만으로 충분한 것으로 보인다.

### 설정 예시

```bash
export HTTP_PROXY=http://proxy.company.com:8080
export HTTPS_PROXY=http://proxy.company.com:8080
export NO_PROXY=localhost,internal.company.com
export NODE_USE_ENV_PROXY=1
export YARN_HTTP_PROXY=${HTTP_PROXY}                          # optional
export YARN_HTTPS_PROXY=${HTTPS_PROXY}                        # optional
```

## 마이그레이션 롤백

문제가 생겼거나 테스트 환경에서 새 Backstage 버전을 검증하느라 Backstage 인스턴스를 이전 버전으로 내려야 할 때가 있다. Knex로 마이그레이션을 롤백하는 방법은 [Knex를 사용한 수동 롤백](../tutorials/manual-knex-rollback.md) 가이드를 참고한다.
