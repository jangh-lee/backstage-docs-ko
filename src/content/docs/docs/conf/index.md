---
title: Backstage의 정적 설정
description: Backstage 정적 설정 문서
---

## 요약

Backstage에는 유연한 설정 시스템이 들어 있다. 이 시스템으로 로컬 개발과 프로덕션
배포 모두에서 Backstage 앱과 플러그인을 간단하게 설정할 수 있다. 빠르게 시작할 수
있게 도와주면서도 Backstage를 각자의 환경에 맞출 수 있다. 플러그인 작성자에게는
사용자 정의를 허용하면서도 플러그인을 쉽게 가져와 설치할 수 있게 해 주는 도구이기도
하다.

## 설정 제공하기

설정은 YAML 파일에 저장한다. 기본 파일은 `app-config.yaml`이고, 로컬 오버라이드용으로
`app-config.local.yaml`이 있다. 또한 `BACKSTAGE_ENV` 환경 변수로 환경별 설정 파일을
정의할 수 있다.

`BACKSTAGE_ENV`는 값 하나를 받거나, 여러 환경을 겹쳐 쓰도록 쉼표로 구분한 값을
받는다. 예를 들어 `BACKSTAGE_ENV=e2e-test,production`은 다음 파일을 불러온다.

1. `app-config.yaml`
2. `app-config.e2e-test.yaml`
3. `app-config.production.yaml`
4. `app-config.local.yaml`
5. `app-config.e2e-test.local.yaml`
6. `app-config.production.local.yaml`

로컬이 아닌 환경 파일을 모두 불러온 뒤에 로컬 파일을 불러오므로, 로컬 오버라이드가
항상 우선한다. 각 그룹 안에서는 지정한 순서대로 왼쪽에서 오른쪽으로 환경을 적용한다. 기본 `app-config.yaml`은 기본적으로 필수이고, 나머지 파일은 선택이며 있을 때만 불러온다.

`--config <path>` 플래그를 넘겨 다른 파일 묶음을 불러올 수도 있다.
설정을 불러오는 순서는 [설정 파일](./writing.md#configuration-files) 절에서
더 자세히 볼 수 있다.

설정 파일 자체는 일반 YAML이지만, `$env`나 `$file` 같은 키로 여러 출처에서 데이터와
비밀값을 불러올 수 있다.

환경 변수로 설정을 제공할 수도 있다. 예를 들면
`APP_CONFIG_app_baseUrl=https://staging.example.com`이다. 다만 환경 변수는 아껴 쓰는
것이 좋다. 보통은 개발 중 임시로 재정의하거나, 배포 결과물을 여러 환경에서 재사용하려고
조금 조정할 때만 쓴다.

설정은 프론트엔드와 백엔드가 함께 쓴다. 그래서 `backend.baseUrl`처럼 둘에 공통인 값은
한 번만 정의하면 된다.

자세한 내용은 [설정 작성하기](./writing.md)를 본다.

## 설정 스키마

설정은 JSON Schema 정의로 검증한다. 각 플러그인과 패키지는 설정 스키마의 일부를
제공할 수 있으며, 검증할 때 이를 합쳐 완전한 스키마를 만든다. 설정은 기본적으로
백엔드에서만 쓸 수 있으므로, 설정 스키마는 사용자 정의 `visibility` 키워드로
프론트엔드에서 쓸 수 있는 설정을 고르는 데도 쓰인다.

`backstage-cli config:check`로 설정을 스키마에 맞춰 검증할 수 있고, JSON Schema나
TypeScript로 직접 만든 플러그인의 스키마를 정의할 수 있다. 자세한 내용은
[설정 정의하기](./defining.md)를 본다.

## 설정 읽기

플러그인 개발자라면 플러그인 사용자가 제공할 설정을 정의하고, 프론트엔드와 백엔드
플러그인에서 그 설정을 읽고 싶어질 것이다. 자세한 내용은
[설정 읽기](./reading.md)와
[설정 정의하기](./defining.md)를 본다.

## 더 읽어 보기

문서의 각 전용 절에서 더 자세히 다룬다.

- [설정 읽기](./reading.md): 플러그인에서 설정을 읽는 방법.
- [설정 작성하기](./writing.md): Backstage 배포에 쓸 설정을 작성하는 방법.
- [설정 정의하기](./defining.md): 플러그인이나 패키지 사용자를 위한 설정 스키마를
  정의하는 방법.
