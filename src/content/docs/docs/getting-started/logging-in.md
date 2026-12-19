---
title: Backstage에 로그인하기
description: Backstage와 아이덴티티 프로바이더를 연결해 실행한다
---

대상: 모두

## 요약

이 가이드는 Backstage 인스턴스에 로그인하는 방법을 간단히 안내한다. Backstage 인증 시스템의 입문 자료이자, 로그인 중 문제가 생겼을 때 참고할 디버깅 가이드로 쓸 수 있다.

## 사전 요구 사항

[독립 실행형 앱](./index.md)을 이미 만들어 두고, [인증 튜토리얼](./config/authentication.md)에 나온 GitHub OAuth 앱 설정을 마쳐야 한다.

## 1. Backstage에 로그인하기

`yarn start`로 Backstage 앱을 실행한다. `http://localhost:3000`으로 이동한다.

아직 로그인하지 않았다면 다음과 같은 로그인 화면이 나온다.

![로그인 화면 스크린샷](../assets/getting-started/login-screen.png)

로그인하려면 "GitHub" 프로바이더를 선택하고 "Sign in" 버튼을 누른다. GitHub OAuth 페이지로 이동한다. 이 페이지에 표시된 스코프가 [인증 튜토리얼](./config/authentication.md)에서 설정한 내용과 일치하는지 확인한다. "Confirm"을 누르면 Backstage 화면으로 돌아오며 로그인이 완료된다.

이미 로그인한 상태라면 Backstage 인스턴스로 자동 이동한다.

## 2. 로그인 확인하기

로그인했다면 왼쪽 내비게이션 바에서 "Settings" 항목을 찾아 누른다. 프로필이 나온다. GitHub의 프로필 사진과 이름이 보이면 GitHub 인증 통합을 제대로 설정한 것이다.

<!-- Would like to have more FAQs here for help instead of funneling to Discord -->

프로필 사진과 이름이 보이지 않으면 [인증 튜토리얼](./config/authentication.md)의 모든 단계를 따랐는지 확인한다. 모두 따랐다면 [Discord 서버](https://discord.gg/backstage-687207715902193673)에서 비슷한 문제를 검색한다.
