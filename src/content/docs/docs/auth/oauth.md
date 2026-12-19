---
title: OAuth와 OpenID Connect
description: Backstage가 플러그인이 사용자를 대신해 OAuth 액세스 토큰과 OpenID Connect ID 토큰을 요청하고 여러 서드파티 API 인증에 쓰게 하는 방식을 설명한다
---

이 절에서는 Backstage가 플러그인이 사용자를 대신해 OAuth 액세스 토큰과
OpenID Connect ID 토큰을 요청하고, 이를 여러 서드파티 API 인증에 쓰게 하는
방식을 설명한다.

## 요약

사용자가 OAuth 인가가 필요한 서드파티 서비스에 액션을 수행하려는 경우가 있다.
Backstage는 이런 유스케이스를 위해
[GoogleAuthApi](https://github.com/backstage/backstage/blob/master/packages/core-plugin-api/src/apis/definitions/auth.ts)
같은 표준화된 [유틸리티 API](../api/utility-apis.md)를 제공한다. 또한
[auth-backend](https://github.com/backstage/backstage/tree/master/plugins/auth-backend)
플러그인과 연동해 팝업 기반 OAuth 흐름을 제공하는 이 API의 구현체도 함께 들어 있다.

## 배경

OAuth의 접근 제어는 앱에 부여된 권한 목록인 스코프(scope)로 구현된다. OAuth
서비스는 프로필 정보 조회, 서비스 안의 사용자 데이터 읽기·쓰기 같은 특정 스코프
집합에 묶인 액세스 토큰을 발급할 수 있다. 스코프 형식과 처리 방식은 OAuth
프로바이더마다 다르며, 사용할 수 있는 스코프 목록은 보통 프로바이더의 인증 방식을
설명하는 문서에서 찾을 수 있다. 예를 들면
[developers.google.com/identity/protocols/oauth2/scopes](https://developers.google.com/identity/protocols/oauth2/scopes)가
있다.

OAuth 프로바이더로 로그인할 때 사용자는 로그인 자체와 앱이 사용하려고 요청하는
스코프 집합 모두에 동의해야 한다. 이는 OAuth 프로바이더가 제공하는 페이지를 불러와서
진행하며, 사용자는 이 페이지에서 로그인할 계정을 고르고 요청을 수락하거나 거부할 수
있다. 사용자가 로그인 요청을 수락하면 토큰이 발급되고, 토큰을 가진 쪽은 누구든
그 토큰으로 서드파티 서비스에 인증된 요청을 보낼 수 있다.

## @backstage/core-app-api와 auth-backend의 OAuth

Backstage의 기본 OAuth 구현은 OAuth 서버 측 오프라인 접근 흐름을 기반으로 한다.
즉 자격 증명을 교환할 때 백엔드를 도우미로 쓴다. 이런 흐름의 장점은 서드파티
쿠키가 필요 없고, 다양한 브라우저와 개인 정보 보호 브라우징 플러그인, 엄격한
보안 설정 등에서도 안정적으로 동작한다는 것이다.

이 구현은 팝업 기반 흐름도 쓴다. 인증 요청은 앱이 여는 새 팝업 창에서 처리된다.
팝업 기반 흐름을 쓰면 리디렉션 없이 앱의 어느 시점에서든 인증을 요청할 수 있다.
그래서 모든 스코프를 처음부터 요청할 필요가 없고, 리디렉션으로 앱을 중단시키거나
플러그인 작성자가 리디렉션 뒤에 상태를 복원하느라 신경 쓸 필요도 없다. 결과적으로
플러그인 안에서 인증된 요청을 훨씬 쉽게 보낼 수 있다.

## OAuth 흐름

다음은 `@backstage/core-app-api`의
[auth-backend](https://github.com/backstage/backstage/tree/master/plugins/auth-backend)와
[DefaultAuthConnector](https://github.com/backstage/backstage/blob/master/packages/core-app-api/src/lib/AuthConnector/DefaultAuthConnector.ts)가
구현한 OAuth 흐름을 설명한다.

컴포넌트와 API는 사용할 수 있는 어떤 인증 프로바이더에든 액세스 토큰이나 ID 토큰을
요청할 수 있다. 요청한 스코프를 (최소한) 포함하는 유효한 토큰이 이미 캐시되어 있으면
바로 반환된다. OAuth 프로바이더가 토큰 갱신을 구현한다면, 세션이 없을 때 이 확인
과정에서 토큰 갱신도 시도한다.

새 스코프를 요청하거나 사용자가 아직 해당 프로바이더로 로그인하지 않았다면, 지정한
프로바이더로 로그인해야 한다고 알리는 대화 상자가 표시된다. 사용자가 계속하기로 하면
동의 흐름 전체를 처리하는 별도의 팝업 창이 열린다.

팝업 창은 `auth-backend` 플러그인에 있는 인증 프로바이더의 `/start` 엔드포인트를
가리키며, 이 엔드포인트는 프로바이더의 OAuth 동의 화면으로 리디렉션한다. 동의 화면은
OAuth 프로바이더가 관리하며, 사용자에게 계정으로 로그인하라고 요청하거나 요청된 스코프
집합을 검토하게 하는 등의 일을 한다. 로그인 요청이 수락되면 팝업 창은 인증 백엔드의
`/handler/frame` 엔드포인트로 다시 리디렉션된다. 리디렉션 URL에는 수명이 짧은 인가
코드가 들어 있다. 백엔드는 이 코드를 받아 OAuth 프로바이더를 호출해 수명이 긴 토큰으로
교환한다. 그런 다음 액세스 토큰과 (있다면) ID 토큰을 `postMessage`로 Backstage 메인
페이지에 전달한다. OAuth 프로바이더가 오프라인 갱신을 구현한다면, 갱신 토큰은
`auth-backend` 플러그인의 해당 프로바이더로 범위가 한정된 HTTP 전용(HTTP-only)
쿠키에 저장된다.

Web Locks API를 지원하는 브라우저에서는 같은 인증 프로바이더 엔드포인트로 보내는 갱신
요청이 같은 프론트엔드 오리진의 여러 탭에 걸쳐 한 번에 하나씩 실행된다. 덕분에 각
요청은 이전 응답에서 갱신된 갱신 토큰 쿠키를 쓸 수 있고, 교체되는 갱신 토큰을 동시에
교환하는 일을 막을 수 있다. Web Locks에는 HTTPS나 localhost 같은 보안 컨텍스트가
필요하다. Web Locks가 없는 브라우저에서는 여러 탭에서 갱신 요청이 여전히 동시에
실행될 수 있다.

특정 공격을 막기 위해 위 흐름에는 간단한 논스(nonce) 확인과 가벼운 CSRF 보호 헤더도
들어 있다. 논스 확인은 공격자가 데이터를 수집하려고 사용자를 속여 공격자가 고른 계정으로
로그인하게 하는 공격을 막기 위한 것이다. 팝업이 `/start` 엔드포인트로 향하는 흐름의 첫
부분에서 논스가 생성되어 쿠키와 OAuth 상태(state) 양쪽에 들어간다. 그런 다음 리디렉션
핸들러에서 쿠키와 OAuth 상태로 받은 논스를 확인하며, 유효하지 않으면 인증 시도는
실패한다. `/refresh`와 `/logout` 엔드포인트의 CSRF 보호는 `X-Requested-With` 헤더가
있는지만 확인하는 방식으로 구현되어 있다.

흐름을 안전하게 유지하려면 `postMessage`의 대상 오리진도 중요하다. 대상 오리진은 인증
프로바이더와 환경마다 하나의 값으로 설정된다. 설정된 오리진이 하나로 정해져 있지 않으면
어떤 페이지든 팝업을 열어 액세스 토큰을 요청할 수 있다.

### 시퀀스 다이어그램

다음 다이어그램은 앞 절에서 설명한 흐름을 시각화한 것이다.

![시퀀스 다이어그램](../assets/auth/oauth-popup-flow.svg)

<!--
@startuml /../assets/auth/oauth-popup-flow

skinparam monochrome true
skinparam shadowing false
skinparam backgroundColor #fefefe
skinparam defaultFontName Segoe UI, Helvetica, Arial, sans-serif

title OAuth Consent and Refresh Flow

participant Browser
participant "Popup Window" as Popup
participant "auth-backend plugin" as Backend
control "Consent Screen" as Consent
entity "OAuth Provider" as Provider

note over Browser: Components on page ask for an\naccess token with greater\nscope than the existing session.

Browser -> Popup: Open popup
Popup -> Backend: GET /auth/<provider>/start?scope=some%20scopes
Popup <- Backend: Redirect to consent screen with\nrandom nonce in OAuth state and\nshort-lived cookie with the same nonce.
Popup -> Consent: GET /consent_url?redirect_uri=<redirect_uri>?nonce=<n>\nwhere redirect_uri=<app-origin>/auth/<provider>/handler/frame

note over Consent: User consents to\naccess the new scope.

Popup <- Consent: Redirect to given redirect URL, with authorization code
Popup -> Backend: GET /auth/<provider>/handler/frame?code=<c>&nonce=<n>\nRequest includes the previously set none cookie

note over Backend: Verify that the nonce in the cookie\nmatches the nonce in the OAuth state

Backend -> Provider: Authorization Code\nClient ID\nClient Secret

note over Provider: Verify and generate tokens

Backend <- Provider: Access Token\n(ID Token)\n(Refresh Token)\nScope\nExpire Time
Popup <- Backend: Small HTML page with inlined response payload\nStore Refresh Token in HTTP-only cookie
Browser <- Popup: postMessage() with tokens and info or error
Popup -> Popup: Close self

note over Browser: A later point when a refresh\n is needed. Either because of\n a reload or an expiring session.

Browser -> Backend: GET /auth/<provider>/token\nRefresh Token cookie included
Backend -> Provider: Refresh Token\nClient ID\nClient Secret
Backend <- Provider: Access Token\n(ID Token)\nScope\nExpire Time
Browser <- Backend: Tokens and info

@enduml
-->
