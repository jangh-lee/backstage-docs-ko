---
title: 로컬 패키지 연결
description: 다른 로컬 패키지를 Backstage 모노레포에 연결하는 방법
---

## 왜 필요한가?

Backstage 코어 리포지터리를 수정하고 그 변경을 내 Backstage 애플리케이션에서 시험하려면 두 리포지터리를 서로 연결해야 한다.

```text
~/backstage                // cloned from GitHub
~/my-backstage-application // generated using npx
```

예를 들어 `@backstage/core-plugin-api`를 수정하고 회사의 Backstage 인스턴스에서 시험해 보고 싶을 수 있다.

## 외부 워크스페이스 연결

:::note
워크스페이스 연결은 실험적 기능이라 모든 경우에 동작하지는 않을 수 있다.
:::

모든 패키지의 로컬 개발에 쓰는 `backstage-cli package start` 명령은 `--link` 플래그를 지원한다. 이 플래그로 외부 워크스페이스 하나를 현재 워크스페이스에 연결할 수 있다. 이 플래그는 모듈 해석에 끼어들어, 연결한 워크스페이스에 있는 패키지의 import를 모두 그쪽에서 가져오도록 바꾼다. 예외는 `react`와 `react-dom` 패키지뿐이며, 이 둘은 항상 대상 패키지에서 해석한다.

외부 워크스페이스를 연결할 때는 두 워크스페이스 모두 의존성이 설치되어 최신 상태인지, `react`와 `react-dom` 버전이 두 워크스페이스에서 같은지 확인한다.

위 예시에서 `my-backstage-application` 워크스페이스의 `packages/app` 폴더 안에 있다면 다음 명령으로 `backstage` 워크스페이스를 연결할 수 있다.

```bash
yarn start --link ../../../backstage
```

`--link` 옵션에 주는 경로는 상대 경로나 절대 경로일 수 있으며, 외부 워크스페이스의 루트를 가리켜야 한다.

`start` 명령이 실행되어 프론트엔드 앱의 개발 버전을 브라우저에 서비스하는 동안 두 워크스페이스를 모두 수정하면, 변경 사항이 브라우저에 반영된다.

백엔드 패키지도 똑같은 방식으로 연결할 수 있다. 같은 `--link <workspace-path>` 옵션으로 백엔드 패키지를 시작하면 된다.

## 자주 생기는 문제

### React 오류

React 관련 오류가 나면 두 워크스페이스의 React 버전이 다를 가능성이 높다. 두 워크스페이스에서 `react`와 `react-dom` 버전을 같게 맞춘다. 최소한 앱을 서비스하는 패키지와 외부 워크스페이스 사이에서는 맞아야 한다.

<a id="generating-temporary-patches"></a>

## 임시 패치 생성

:::note
이 기능은 실험적이며 현재는 Yarn 워크스페이스만 지원한다.
:::

외부 워크스페이스의 패키지를 로컬에서 수정한 뒤, 그 변경을 내 프로젝트에 병합하고 배포하고 싶을 때가 많다. 이럴 때 Yarn 패치를 쓸 수 있지만 패치를 손으로 만들기는 꽤 번거롭다. 이 과정을 쉽게 하려면 `@backstage/repo-tools` 패키지의 `yarn backstage-repo-tools generate-patch` 명령으로 외부 워크스페이스에 패치와 resolution 항목을 생성할 수 있다.

예를 들어 메인 `backstage` 리포지터리의 로컬 클론에서 `@backstage/backend-app-api` 패키지를 수정했다면, 내부 프로젝트용 패치를 다음과 같이 생성할 수 있다.

```bash title="Run in the cloned backstage repository"
yarn backstage-repo-tools generate-patch @backstage/backend-app-api --target ../our-developer-portal
```

이 명령은 `our-developer-portal` 워크스페이스에 패치 파일을 생성한다. 패치는 소스 패키지의 가장 최근 릴리스 버전을 기준으로 하며, 그 위에 추가한 변경을 반영한다.

소스 패키지의 다른 버전을 기준으로 패치를 만들려면 `--base-version <version>` 옵션으로 버전을 지정한다. 특정 버전 쿼리에만 패치를 적용하려면 `--query <query>` 옵션으로 지정한다.
