---
title: 기술 FAQ
description: Backstage에 관한 일반적인 기술 질문.
---

### Backstage는 어떤 기술을 사용하나?

Backstage는 대규모 [TypeScript](https://www.typescriptlang.org/) 프레임워크다.
프론트엔드 부분은 [React](https://react.dev/)와
[Material UI](https://material-ui.com/)를 사용하고, 백엔드 부분은
[Node.js](https://nodejs.org/)와 [Express](https://expressjs.com/)
프레임워크를 사용한다.

### 왜 Material UI인가?

짧게 답하면, Backstage 사내 버전에서 써 왔기 때문이다.

처음 이렇게 결정한 이유는 Google의 Material Design이 철저하고 잘 설계된 완성도 높은
디자인 시스템이었기 때문이다. 시스템 자체와 보조 컴포넌트 양쪽에 성숙하고 강력한
라이브러리가 많이 구현되어 있었고, 우리가 쓰고 싶은 것들이었다.

Material UI는 기능, 사용자 정의 가능성, 사용 편의성 사이에서 균형이 잘 잡혀 있다.
Backstage의 핵심 목표 중 하나는 플러그인 개발자가 최소한의 장애물로 생산성을 내게 하는
것이다. Material UI를 쓰면 플러그인 제작자가 잘 알려진 기술과 풍부한 컴포넌트로 쉽게
시작할 수 있다.

### 엔드투엔드 사용자 흐름은 어떻게 되나? 이상적인 시나리오.

Backstage의 주요 사용자 유형은 통합 담당자, 기여자, 소프트웨어 엔지니어 세 가지다.

**통합 담당자**는 Backstage 앱을 호스팅하고 앱에서 사용할 수 있는 플러그인을 설정한다.

**기여자**는 플러그인을 작성해 앱에 기능을 추가한다.

**소프트웨어 엔지니어**는 앱의 기능을 사용하고 플러그인과 상호작용한다.

<a id="what-is-a-plugin-in-backstage"></a>

### Backstage에서 "플러그인"이란 무엇인가?

플러그인은 Backstage의 기능을 제공한다. 플러그인은 여러 시스템을 Backstage
프론트엔드에 통합하는 데 쓰이며, 덕분에 개발자는 반대편에서 어떤 도구나 서비스에
접근하든 일관된 UX를 얻는다.

각 플러그인은 독립된 웹 앱으로 취급되며 거의 모든 종류의 콘텐츠를 담을 수 있다.
플러그인은 모두 공통 프레임워크 API와 재사용 가능한 UI 컴포넌트를 사용한다. 플러그인은
백엔드나 프록시를 통해 노출된 API에서 데이터를 가져올 수 있다.

Backstage를 이루는 [여러 구성 요소](../overview/what-is-backstage.md)에 관해 더
알아보자.

### 앱을 수정하지 않고 플러그인을 동적으로 설치할 수 없는 이유는?

이 결정은 Backstage의 핵심 아키텍처와 개발 흐름의 일부다. 플러그인은 무엇을 제공하고
앱에 어떻게 통합될지에 자유도가 높다. 그래서 코드로 통합할 수 있는 것과 같은 방식으로
설정을 통해서도 통합할 수 있게 하면 복잡도가 크게 늘어난다.

또한 모든 플러그인과 그 의존성을 하나의 앱 번들로 묶으면, 가능한 경우 플러그인끼리
의존성을 공유하게 해서 앱 로드 시간을 크게 최적화할 수 있다. 이는 Backstage가 빠른
이유 중 하나이며, 빠른 속도는 사용자 경험과 개발자 경험에서 중요한 부분이다.

### Backstage용으로 공개된 Docker 이미지나 헬름 차트가 없는 이유는?

앞에서 말했듯이 Backstage는 바로 쓸 수 있는 패키지형 서비스가 아니다. Backstage를
시작하려면 `@backstage/create-app` 패키지로 자체 Backstage 앱을 만들고 사용자 정의해야
한다.

자체 앱으로 Docker 이미지를 빌드하려면 앱 템플릿에 기본 포함된 `yarn build-image`
명령을 사용하면 된다. 기본적으로 이 이미지는 프론트엔드와 백엔드를 하나의 이미지로
묶으며, 선호하는 도구로 배포할 수 있다.

[contrib](https://github.com/backstage/backstage/tree/master/contrib/kubernetes)
폴더에는 Backstage를 쿠버네티스에 배포하는 데 도움이 되는 예시도 있다.

앞으로 Backstage 기능 일부를 빠르게 체험해 볼 수 있는 예시 이미지가 제공될 수도
있지만, 데모 사이트에서 볼 수 있는 것 이상의 기능을 제공하지는 못할 것이다.

### 플러그인을 꼭 TypeScript로 작성해야 하나?

아니다. 원한다면 JavaScript를 써도 된다. Backstage 코어 API는 TypeScript로 유지하려
하지만 개별 플러그인에 강제하지는 않는다.

### 플러그인이 이미 있는지 어떻게 알 수 있나?

[플러그인 디렉터리](https://backstage.io/plugins)에서 사용 가능한 모든 플러그인을
둘러보고 검색할 수 있다.

디렉터리에서 찾지 못했다면 플러그인을 작성하기 전에
[커뮤니티 플러그인 리포지터리의 플러그인 이슈를 검색](https://github.com/backstage/community-plugins/issues?q=is%3Aissue+is%3Aopen+label%3Aplugin)해
이미 진행 중인지 확인한다. 아직 아무도 생각하지 못한 플러그인이라면 좋다!
[플러그인 제안](https://github.com/backstage/community-plugins/issues/new/choose)으로
새 이슈를 열고 플러그인이 무엇을 할지 설명한다. 그러면 기여자들의 노력을 조율하고 기존
기능을 중복해서 만드는 일을 피하는 데 도움이 된다.

### Spotify에서 가장 많이 쓰는 플러그인은?

단연 TechDocs 플러그인이다. 기술 문서를 만드는 데 쓴다. Spotify의 철학은 "docs like
code", 즉 코드를 작성하는 것과 같은 워크플로로 문서를 작성하는 것이다. 이렇게 하면
문서를 만들고, 찾고, 갱신하기가 쉬워진다.
[TechDocs는 이제 오픈 소스다.](https://backstage.io/docs/features/techdocs/)
(위의
"[Spotify의 사내 플러그인도 오픈 소스로 공개되나?](https://backstage.io/docs/faq/product#will-spotifys-internal-plugins-be-open-sourced-too)"도
참고한다.)

### 플러그인을 리포지터리에 내장할 계획인가? 아니면 별도 리포지터리에서 개발해야 하나?

기여자는 [이 모노레포](https://github.com/backstage/backstage)의 plugins 디렉터리에
오픈 소스 플러그인을 추가할 수 있다. 그러면 통합 담당자는 자신의 앱 인스턴스에서 사용할
수 있는 오픈 소스 플러그인을 설정할 수 있다. 오픈 소스 플러그인은 오픈 소스 리포지터리에서
공개된 npm 패키지로 내려받는다. 오픈 소스 모델을 쓰기를 권장하지만, 기여자가 사내에서
실험하거나 플러그인을 비공개 소스로 유지하고 싶은 경우가 있다는 것도 알고 있다. 비공개
소스 플러그인을 작성하는 기여자는 자체 Backstage 리포지터리의 plugins 디렉터리에서
개발해야 한다. 통합 담당자도 비공개 소스 플러그인을 모노레포에서 로컬로 설정한다.

### GitLab이나 Bitbucket 같은 다른 리포지터리 관리 도구와 통합할 계획이 있나?

GitHub을 선택한 이유는 우리에게 가장 익숙한 도구이기 때문이며, 그래서 자연스럽게
GitHub 통합이 초기에 개발된다. 이 프로젝트를 GitHub에서 호스팅한다고 해서
[GitLab](https://github.com/backstage/backstage/issues?q=is%3Aissue+is%3Aopen+GitLab)이나
Bitbucket 같은 대안과의 통합을 배제하는 것은 아니다. 언젠가는 이런 도구용 기능을
제공하는 플러그인도 생길 것이라고 믿는다. 커뮤니티가 기여해 주기를 바란다!
또한 Backstage 구현체는 필요에 가장 잘 맞는 곳 어디에서든 호스팅할 수 있다.

### Backstage는 누가 유지 관리하나?

Spotify가 오픈 소스 코어를 유지 관리하지만, 프로젝트의 여러 부분을 다양한 회사와
기여자가 유지 관리하는 모습을 그리고 있다. 또한 오픈 소스 플러그인의 크고 다양한
생태계를 그리고 있으며, 각 플러그인은 원래 작성자/기여자나 커뮤니티가 유지 관리한다.
[배포](https://backstage.io/docs/deployment)의 경우, 시스템 통합 담당자(보통 조직의
인프라 팀)가 자체 환경에서 Backstage를 유지 관리한다.

자세한 내용은
[Owners](https://github.com/backstage/backstage/blob/master/OWNERS.md)와
[Governance](https://github.com/backstage/community/blob/main/GOVERNANCE.md)를 참고한다.

### 상용 버전이나 호스팅 버전의 Backstage가 있나?

있다. 여러 [상용 파트너](https://backstage.io/community)가 Backstage의 호스팅 버전,
엔터프라이즈 지원, 컨설팅 서비스를 제공한다.

### Backstage는 얼마나 안전한가?

우리는 보안을 중요하게 여긴다. 패키지와 코드 측면에서는 리포지터리를 주기적으로
스캔하고 패키지를 최신 버전으로 갱신한다. 조직 안에서 Backstage를 배포하는 측면은
조직의 배포와 보안 설정에 달려 있다. 구체적인 질문이 있다면
[Discord](https://discord.gg/backstage-687207715902193673)로 문의하자.

민감한 보안 문제는 GitHub이 아니라 Spotify의
[버그 바운티 프로그램](https://hackerone.com/spotify)으로 제보해 주기 바란다.

### Backstage는 Spotify와 공유되는 정보를 수집하나?

아니다. Backstage는 플랫폼을 사용하는 어떤 서드파티로부터도 텔레메트리를 수집하지
않는다. Spotify와 오픈 소스 커뮤니티는
[GitHub Insights](https://github.com/features/insights)에 접근할 수 있는데, 여기에는
기여자, 커밋, 트래픽, 의존성 같은 정보가 담겨 있다. Backstage는 오픈 소스
프레임워크이지만 데이터는 여러분이 직접 통제한다. 자체 Backstage 버전에 제공하는 데이터에
누가 접근할 수 있는지, 그 데이터를 누구와 공유할지는 여러분이 정한다.

### Backstage로 개발자 포털이 아닌 다른 것을 만들 수 있나?

있다. 코어 프론트엔드 프레임워크는 (1) 여러 팀이 앱의 각기 다른 부분을 만들고
(2) 전체 경험을 일관되게 유지하고 싶은 대규모 웹 애플리케이션이라면 무엇이든 만드는 데
쓸 수 있다. 다만 프로젝트의 [2단계](../overview/roadmap.md)에서는 개발자 포털과
소프트웨어 생태계 관리 시스템에 필요한 기능을 추가할 것이다. 우리의 목표는 Backstage를
모듈식으로 유지하는 것이다.

### 어떻게 참여할 수 있나?

바로 뛰어들자!
[초기 버그와 good first issue](https://github.com/backstage/backstage/contribute)를 고치는
일을 도와주자. 또는
[커뮤니티 플러그인 리포지터리](https://github.com/backstage/community-plugins)에
Backstage용 오픈 소스 플러그인을 작성해 보자.
[여기서](https://github.com/backstage/backstage/blob/master/CONTRIBUTING.md) 기여할 수
있는 모든 방법을 확인할 수 있다. 여러분이 커뮤니티의 일원이 되기를 바란다.
