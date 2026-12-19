---
title: "ADR011: 플러그인 패키지 구조"
slug: docs/architecture-decisions/adrs-adr011
description: 플러그인 패키지 구조에 관한 아키텍처 결정 기록(ADR)
---

## 배경

Backstage의 핵심 특징은 플러그인을 통한 확장성이다. 핵심 기능 대부분도
플러그인으로 구현되어 있다. 플러그인은 `plugins/` 디렉터리에 있는 하나 이상의
패키지로 이루어진다. 지금까지 플러그인 패키지 이름에는 단순한 규칙만 있었다.
플러그인 이름은 `x`이고, 관련 백엔드 플러그인을 두려면 `x-backend`라고
부른다(`x`는 `catalog`나 `techdocs` 같은 플러그인 이름이다). 그런데 플러그인의
프론트엔드와 백엔드 사이, 백엔드 플러그인 사이에서 코드를 공유하거나, 여러
프론트엔드 플러그인 사이에서 컴포넌트와 훅을 공유해야 할
필요가 생겼다([몇 가지 예](https://github.com/backstage/backstage/issues/3655#issuecomment-758166746)).
그래서 `packages/catalog-client`나 `packages/techdocs-common`처럼 공유 코드를 담은
플러그인 패키지가 생겨나고 있다.

> 소프트웨어 개발에는 이런 말이 있다.
> [이름 짓기는 어렵다](https://martinfowler.com/bliki/TwoHardThings.html)

기여받은 플러그인을 일관되게 유지하기 위해, 이 아키텍처 결정 기록은 플러그인
패키지의 이름 규칙을 정한다.

## 결정

플러그인 관련 코드는 모두 `plugins/` 디렉터리에 둔다. `packages/` 디렉터리는
Backstage 코어 패키지 전용이다.

플러그인 패키지는 다음 구조를 따른다(`x`는 `catalog`나 `techdocs` 같은 플러그인
이름이다).

- `x`: 플러그인의 주요 프론트엔드 코드를 담는다.
- `x-module-<name>`: 프론트엔드 플러그인 패키지와 관련된 선택적 모듈을
  담는다.
- `x-backend`: 플러그인의 주요 백엔드 코드를 담는다.
- `x-backend-module-<name>`: 백엔드 플러그인 패키지와 관련된 선택적 모듈을
  담는다.
- `x-react`: 플러그인 자체(`x`)와 서드파티 프론트엔드 플러그인이 모두 의존할 수
  있는 공유 위젯, 훅 등을 담는다.
- `x-node`: 플러그인 백엔드 자체(`x-backend`)와 서드파티 백엔드 플러그인이 모두
  의존할 수 있는 백엔드용 유틸리티를 담는다.
- `x-common`: 플랫폼에 의존하지 않는 모델, 클라이언트, 유틸리티를 담은
  아이소모픽(isomorphic) 패키지다. 위의 모든 패키지와 서드파티 플러그인 패키지가
  의존할 수 있다.

패키지 이름 앞에는 `@backstage/plugin-` 접두사를 붙인다.

이 구조는
[이슈 #3655의 제안](https://github.com/backstage/backstage/issues/3655#issuecomment-758166746)을
바탕으로 한다.

## 결과

플러그인에 속한 기존 패키지를 적극적으로 `plugins/` 폴더로 마이그레이션한다.
영향을 받는 패키지는 다음과 같다.

- `packages/techdocs-common`은 `plugins/techdocs-node`로 옮기고
  `@backstage/plugin-techdocs-node`로 이름을 바꿔야 한다.
- `packages/catalog-client`는 앞으로 생길 `plugins/catalog-common`의 일부가 되고
  `@backstage/plugin-catalog-common`이라는 이름을 갖는다.
- `packages/catalog-model`의 새 위치는 `plugins/catalog-common`이어야 하지만,
  매우 핵심적인 패키지이므로 예외로 둘 수도 있다.

백엔드 플러그인의 선택적 기능은 별도의 `x-backend-module-<name>` 패키지로
적극적으로 마이그레이션한다. 카탈로그 백엔드의 특화된 프로세서가 그 예다.

이 제한된 규칙만으로는 앞으로 충분하지 않을 수 있다. 추가 패키지가 필요해지면
이 결정을 다시 검토하고 패턴을 확장한다.

가능하다면 패키지 이름과 패키지 사이의 의존성을 강제하는 린트 규칙 같은 도구나,
이런 패키지를 생성하는 CLI 명령을 추가한다.

코어 패키지와 플러그인을 구분해 두면 리포지터리에
[CODEOWNERS](https://docs.github.com/en/github/creating-cloning-and-archiving-repositories/about-code-owners)를
설정하기 쉽다. `packages/` 폴더의 코드 소유자는 코어 팀으로 지정하고, 플러그인
메인테이너를 위한 규칙(`plugins/x*` 등)을 추가로 만들 수 있다.
