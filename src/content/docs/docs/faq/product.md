---
title: 비기술 FAQ
description: 제품과 디자인에 관한 질문.
---

### Backstage를 다른 이름으로 불러도 되나? 회사에 더 잘 맞도록?

된다. Backstage는 자체 개발자 포털을 만들기 위한 프레임워크일 뿐이다. 우리는 음악에
뿌리를 둔 회사라는 점을 살려 사내 버전도 Backstage라고 부를 뿐이다. 여러분의 버전은
팀, 회사, 브랜드에 맞는 어떤 이름으로든 부르면 된다.

### Backstage는 모니터링 플랫폼인가?

아니다. 하지만 그렇게 만들 수는 있다! Backstage는 모든 인프라 도구, 서비스, 문서를 위한
개발자 포털로 설계되었다. 그러니 모니터링 플랫폼은 아니지만,
[플러그인](technical.md#what-is-a-plugin-in-backstage)을 작성해 모니터링 도구를
Backstage에 통합할 수 없다는 뜻은 아니다.

### Backstage의 라이선스는 무엇인가?

Backstage는 Spotify가 오픈 소스 소프트웨어로 공개했으며
[Apache License, Version 2.0](http://www.apache.org/licenses/LICENSE-2.0)으로 라이선스된다.

### Backstage를 왜 오픈 소스로 공개했나?

우리는 Backstage가 어디서나 쓰이는 인프라 표준이 되기를 바란다. 사내에서 Backstage가
개발자 경험과 생산성을 얼마나 높였는지 보고 나서, 그 성과를 나누고 싶었다. 결국
Backstage가 우리처럼 개방적이고 다양한 엔지니어링 환경에 질서를 잡아 줄 수 있다면,
어디서든 질서를 만들 수 있고(생산성도 높일 수 있고) 그렇게 되리라고 꽤 확신한다. 더 알고 싶다면
블로그 글
"[What the heck is Backstage anyway?](https://backstage.io/blog/2020/03/18/what-is-backstage)"를
읽어 보자.

<a id="will-spotifys-internal-plugins-be-open-sourced-too"></a>

### Spotify의 사내 플러그인도 오픈 소스로 공개되나?

그렇다. 우리가 사용하는 플러그인 일부의 오픈 소스 버전을 이미 공개하기 시작했고, 앞으로도
계속 공개할 것이다. [플러그인](technical.md#what-is-a-plugin-in-backstage)은 Backstage
기능의 구성 요소다. Spotify 안에는 120개가 넘는 플러그인이 있는데, 그중 다수는 우리
용도에 특화되어 있어 내부 전용 독점 플러그인으로 남는다. 하지만 기존 플러그인의 약
3분의 1은 오픈 소스로 공개하기에 적합하다고 본다. (아마 완전히 새로운 플러그인도 몇 개
만들게 될 것이다.)

### Backstage의 로드맵은 어떻게 되나?

우리는 세 단계를 구상하고 있으며, 자세한 내용은
[프로젝트 로드맵](../overview/roadmap.md)에서 볼 수 있다. 오픈 소스 버전의 Backstage는
사내 버전에 비해 비교적 새롭지만, 세 단계 모두의 여러 측면에서 이미 작업을 시작했다.
[활성 이슈의 마일스톤](https://github.com/backstage/backstage/milestones)을 보면
진행 상황도 가늠할 수 있다.

### 우리 회사에는 개발자나 서비스가 수천 개씩 있지 않다. Backstage를 쓰는 건 과한가?

전혀 그렇지 않다! Backstage를 도입하는 핵심 이유 중 하나는 회사에서 소프트웨어를 만드는
방식을 표준화하는 것이다. 이런 표준은 회사가 작을 때 정하기가 더 쉽고, 회사가 커질수록
더 중요해진다. Backstage는 기반을 마련해 주며, 인프라에 일찍 투자할수록 성장하면서 그
가치가 더 커진다.

### 우리 회사에는 반영하고 싶은 확고한 디자인 언어 시스템/브랜드가 있다. Backstage가 이를 지원하나?

지원한다! Backstage UI는 Material UI로 만들어졌다. Material UI의 테마 기능을 이용하면
인터페이스를 브랜드 가이드라인에 맞게 바꿀 수 있다.
