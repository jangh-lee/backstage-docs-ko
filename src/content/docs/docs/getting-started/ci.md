---
title: CI 설정하기
description: Backstage 인스턴스의 지속적 통합(CI) 검사를 설정한다.
---

대상: 개발자와 관리자

## Backstage에서 CI가 중요한 이유

Backstage 인스턴스는 계속 변하는 프로젝트다. 플러그인을 추가하고, 설정을 바꾸고, 의존성을 업데이트하다 보면 미묘한 방식으로 문제가 생길 수 있다. 한 패키지의 TypeScript 오류, 백엔드가 시작되지 못하게 하는 설정 오타, 더 이상 빌드되지 않는 Docker 이미지가 그 예다. 지속적 통합(CI)은 이런 문제를 모든 풀 리퀘스트마다 운영 환경에 닿기 전에 잡아낸다.

Backstage용 CI 파이프라인은 다음을 검증하는 것이 좋다.

- 코드가 컴파일되고 린트 검사를 통과한다.
- 모노레포의 모든 패키지에서 테스트가 통과한다.
- 설정 파일이 올바르다.
- 배포 산출물(보통 Docker 이미지)이 정상적으로 빌드된다.

## 검사할 항목

어떤 CI 시스템을 쓰든 이 검사를 적용할 수 있다. 대부분 Backstage CLI가 제공하는 명령에 대응한다.

### 린트

```shell
yarn backstage-cli repo lint
```

모노레포의 모든 패키지에서 ESLint를 실행한다. 코드 품질 문제, 사용하지 않는 import, 스타일 위반을 잡아낸다. 사용할 수 있는 옵션은 [repo lint](../tooling/cli/module-lint.md#repo-lint)를 참고한다.

### 타입 검사

```shell
yarn tsc:full
```

`--skipLibCheck false`와 `--incremental false`로 TypeScript 컴파일러를 실행해 프로젝트 전체를 완전히 타입 검사한다. 기본 `yarn tsc`보다 엄격하며, 증분 빌드가 놓칠 수 있는 타입 오류를 잡아낸다.

### 테스트

```shell
yarn backstage-cli repo test
```

모든 패키지의 테스트 스위트를 실행한다. Backstage CLI는 사용할 테스트 러너를 자동으로 감지하고 모노레포 전용 설정을 처리한다. 사용할 수 있는 옵션은 [repo test](../tooling/cli/module-test.md#repo-test)를 참고한다.

### 사용 중단(deprecated)된 API 사용

```shell
yarn backstage-cli repo list-deprecations
```

코드에서 사용 중단된 Backstage API를 쓰는 곳을 찾는다. 버전 업그레이드를 준비할 때 특히 유용하지만, CI에서 실행하면 새 코드가 사용 중단된 패턴을 끌어들이지 않도록 보장할 수 있다. 사용할 수 있는 옵션은 [repo list-deprecations](../tooling/cli/module-maintenance.md#repo-list-deprecations)를 참고한다.

### 빌드

```shell
yarn build:all
```

Dockerfile에 필요한 백엔드 번들을 포함해 모노레포의 모든 패키지를 빌드한다. CI에서 빌드를 실행하면 타입 검사만으로는 드러나지 않을 수 있는 컴파일 오류, 누락된 의존성, 깨진 import를 잡아낸다. 사용할 수 있는 옵션은 [repo build](../tooling/cli/module-build.md#repo-build)를 참고한다.

### 설정 검증

```shell
yarn backstage-cli config:check --lax --strict \
  --config app-config.yaml \
  --config app-config.production.yaml
```

설정 파일을 설정 스키마에 맞춰 검증한다. `--lax` 플래그는 환경 변수가 해석되지 않은 채로 남는 것을 허용한다(운영 시크릿을 쓸 수 없는 CI에서 유용하다). `--strict`는 설정 구조가 스키마와 일치하는지 확인한다. `--config` 플래그를 여러 번 넘기면 운영 설정을 기본 설정과 함께 검증할 수 있다. 사용할 수 있는 옵션은 [config:check](../tooling/cli/module-config.md#configcheck)를 참고한다.

### Docker 빌드(선택)

```shell
yarn build-image
```

Docker 이미지가 정상적으로 빌드되는지 확인한다. 이 스크립트는 올바른 빌드 컨텍스트와 Dockerfile 경로로 `docker build`를 실행한다. 패키징 단계에서야 드러나는 호환되지 않는 의존성 같은 문제를 잡아낸다. 이 단계는 `yarn build:all`로 미리 빌드한 백엔드 번들이 있다고 가정한다.

이 단계는 선택 사항이다. Docker 빌드는 느릴 수 있어서, 모든 풀 리퀘스트마다 실행하지 않고 기본 브랜치로 머지할 때나 정해진 일정에 따라서만 실행하는 팀도 있다.

## GitHub Actions

`create-app`으로 Backstage 인스턴스를 만들었다면 `.github/workflows/ci.yml`에 GitHub Actions 워크플로가 들어 있다. 이 워크플로는 모든 풀 리퀘스트에서 위의 검사를 전부 실행한다.

워크플로가 하는 일을 단계별로 보면 다음과 같다.

### Node.js와 Yarn 설정

워크플로는 Node.js 24.x를 설치하고 `node_modules`와 전역 Yarn 캐시를 모두 캐시한다. 이후 실행에서는 락 파일이 바뀌지 않았다면 `yarn install --immutable`이 몇 초 만에 끝난다.

### CI 단계

파이프라인은 다음 단계를 순서대로 실행한다.

1. **린트** -- 모든 패키지의 코드 품질을 검사한다.
2. **타입 검사** -- TypeScript를 전체 컴파일한다.
3. **사용 중단 검사** -- 사용 중단된 API 사용을 표시한다.
4. **테스트** -- 전체 테스트 스위트를 실행한다.
5. **빌드** -- 모든 패키지를 빌드한다(`yarn build:all`).
6. **설정 검사** -- 기본 설정과 운영 설정을 함께 검증한다.
7. **Docker 빌드** -- 컨테이너 이미지가 빌드되는지 확인한다.

가장 흔한 실패 유형을 더 빨리 알려 주려고 테스트를 전체 빌드보다 먼저 실행한다. Dockerfile이 미리 빌드된 백엔드 번들을 전제하므로 빌드는 Docker 빌드보다 먼저 실행한다.

### 워크플로 사용자 정의

자주 하는 수정은 다음과 같다.

- **매트릭스 전략을 추가**해 여러 Node.js 버전에서 테스트한다(템플릿은 Node.js 24와 26을 지원한다).
- **배포 단계를 추가**해 기본 브랜치로 머지할 때 Docker 이미지를 레지스트리에 푸시한다.
- 포함된 Playwright 설정으로 **엔드투엔드 테스트를 추가**한다(`yarn test:e2e`).

## 다른 CI 시스템

같은 검사는 어떤 CI 시스템에서도 동작하며, 파이프라인 문법만 달라진다.

### GitLab CI

```yaml
stages:
  - validate
  - build
  - test

default:
  cache:
    key:
      files:
        - yarn.lock
    paths:
      - node_modules/
      - .yarn/cache/

variables:
  CI: 'true'
  NODE_OPTIONS: '--max-old-space-size=8192'

lint:
  stage: validate
  script:
    - yarn install --immutable
    - yarn backstage-cli repo lint

type-check:
  stage: validate
  script:
    - yarn install --immutable
    - yarn tsc:full

build:
  stage: build
  script:
    - yarn install --immutable
    - yarn build:all

test:
  stage: test
  script:
    - yarn install --immutable
    - yarn backstage-cli repo test
```

### Jenkins

```groovy
pipeline {
  agent {
    docker {
      image 'node:24-slim'
    }
  }
  environment {
    CI = 'true'
    NODE_OPTIONS = '--max-old-space-size=8192'
  }
  stages {
    stage('Install') {
      steps {
        sh 'yarn install --immutable'
      }
    }
    stage('Lint') {
      steps {
        sh 'yarn backstage-cli repo lint'
      }
    }
    stage('Type check') {
      steps {
        sh 'yarn tsc:full'
      }
    }
    stage('Build') {
      steps {
        sh 'yarn build:all'
      }
    }
    stage('Test') {
      steps {
        sh 'yarn backstage-cli repo test'
      }
    }
    stage('Config check') {
      steps {
        sh 'yarn backstage-cli config:check --lax --strict --config app-config.yaml --config app-config.production.yaml'
      }
    }
  }
}
```

### Azure DevOps

> **참고:** YAML `pr:` 트리거는 리포지터리가 GitHub나 Bitbucket Cloud에 호스팅될 때만 동작한다. Azure Repos Git을 쓴다면 풀 리퀘스트에서 이 파이프라인을 실행하도록 [빌드 검증용 브랜치 정책](https://learn.microsoft.com/en-us/azure/devops/repos/git/branch-policies#build-validation)을 설정한다.

```yaml
trigger:
  - main

pool:
  vmImage: 'ubuntu-latest'

variables:
  CI: 'true'
  NODE_OPTIONS: '--max-old-space-size=8192'

steps:
  - task: NodeTool@0
    inputs:
      versionSpec: '24.x'
    displayName: use node.js

  - script: yarn install --immutable
    displayName: yarn install

  - script: yarn backstage-cli repo lint
    displayName: lint

  - script: yarn tsc:full
    displayName: type checking

  - script: yarn backstage-cli repo list-deprecations
    displayName: deprecations

  - script: yarn build:all
    displayName: build

  - script: yarn backstage-cli repo test
    displayName: tests

  - script: yarn backstage-cli config:check --lax --strict --config app-config.yaml --config app-config.production.yaml
    displayName: config check
```

### GitHub Actions와의 주요 차이

- **캐싱**: GitHub Actions에는 내장 캐시 액션이 있다. 다른 시스템에서는 캐시 경로와 키를 직접 설정해야 한다.
- **Docker-in-Docker**: 일부 CI 시스템은 파이프라인 안에서 `docker build`를 실행하려면 추가 설정이 필요하다. Docker 지원 여부는 플랫폼 문서를 확인한다.
- **환경 변수**: 파이프라인 환경에 `CI=true`와 `NODE_OPTIONS=--max-old-space-size=8192`를 설정한다. `CI` 변수는 Jest 같은 도구가 결정적으로 동작하게 하고, 메모리 한도는 아래에서 설명한다.

## 환경 변수

생성된 워크플로에는 환경 변수 두 개가 설정되어 있다.

- **`CI=true`** -- Jest 같은 도구에서 CI 전용 동작을 켜고(예: 변경된 테스트만이 아니라 모든 테스트를 실행) 대화형 프롬프트를 막는다.
- **`NODE_OPTIONS=--max-old-space-size=8192`** -- Node.js 힙 메모리 한도를 8GB로 늘린다. 모노레포 전체의 TypeScript 컴파일과 번들링은, 특히 플러그인을 추가할수록 기본 메모리 한도를 넘을 수 있다. 이 설정은 `yarn tsc:full`과 `yarn build:all` 중 메모리 부족으로 인한 충돌을 막는다.
