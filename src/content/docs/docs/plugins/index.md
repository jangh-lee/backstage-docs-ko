---
title: 플러그인 소개(레거시)
description: 기존 프론트엔드 시스템에서 플러그인으로 다양한 인프라와 소프트웨어 개발 도구를 Backstage에 통합하는 레거시 문서.
---

:::caution[레거시 문서]

이 절은 **기존 프론트엔드 시스템**의 플러그인 개발을 다룬다. 새로 개발할 때는 [새 프론트엔드 시스템](../frontend-system/index.md)과 [새 백엔드 시스템](../backend-system/index.md) 문서를 참고한다. 여기의 내용은 참고용이며, 아직 마이그레이션하지 않은 기존 플러그인을 유지보수하는 데 쓴다.

:::

Backstage는 다양한 플러그인을 매끄럽게 통합해 하나로 이어진 싱글 페이지 애플리케이션을 구성한다.

플러그인 생태계는 유연성을 중시한다. 다양한 인프라와 소프트웨어 개발 도구를 플러그인으로 Backstage에 넣을 수 있다. 엄격한 [디자인 가이드라인](../dls/design.md)을 따르므로 모든 플러그인에서 일관되고 직관적인 사용자 경험을 보장한다.

![플러그인 스크린샷](../assets/plugins/my-plugin_screenshot.png)

## 플러그인 생성

[플러그인 생성](create-a-plugin.md) 문서의 단계별 안내에 따라 플러그인 개발을 시작한다.

## 플러그인 제안

오픈 소스 플러그인을 개발한다면 [커뮤니티 플러그인 리포지터리에 새 이슈](https://github.com/backstage/community-plugins/issues/new/choose)를 만들기를 권장한다. 이렇게 하면 곧 나올 플러그인을 커뮤니티에 알리고 협업과 피드백을 받을 수 있다.

영향력이 클 만한 플러그인 아이디어가 있지만 다른 기여자가 개발해 주기를 바라는 경우에도 이 방법이 도움이 된다.

## 소프트웨어 카탈로그와 통합

플러그인이 독립 기능이 아니라 소프트웨어 카탈로그를 보완한다면(예: "Overview" 탭의 추가 탭이나 카드), [플러그인을 소프트웨어 카탈로그에 통합하기 가이드](integrating-plugin-into-software-catalog.md)에서 통합 방법을 자세히 안내한다.

## 기존 플러그인

커뮤니티가 만든 플러그인이 많이 있으며, [Backstage 플러그인 디렉터리](https://backstage.io/plugins)에서 찾을 수 있다.

자세한 내용은 블로그 글 [The Plugin Directory is now open](https://backstage.io/blog/2020/09/30/plugin-marketplace/)에서 읽을 수 있다.
