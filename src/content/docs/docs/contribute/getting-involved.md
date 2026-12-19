---
title: 참여하기
description: Backstage를 함께 만드는 방법. 문서부터 코드, 디자인까지 모든 종류의 기여를 환영한다.
---

문서부터 코드, 디자인까지 모든 종류의 기여를 권장한다. Backstage를 만들고 개선하는 데 도움을 줄 수 있는 방법을 몇 가지 소개한다!

### 버그 신고

버그를 좋아하는 사람은 없다. 버그는 [여기](https://github.com/backstage/backstage/issues/new?template=bug_template.md)에 이슈로 신고한다.

### 버그 수정 또는 새 기능 개발

GitHub 이슈에서 [버그](https://github.com/backstage/backstage/labels/bug), [good first issue](https://github.com/backstage/backstage/labels/good%20first%20issue), [help wanted](https://github.com/backstage/backstage/labels/help%20wanted) 레이블이 붙은 이슈를 찾아본다.

### 플러그인 만들기

Backstage의 가치는 새 플러그인이 추가될 때마다 커진다. 세상의 모든 인프라 프로젝트마다 플러그인이 있다면 멋지지 않을까? 우리는 그렇게 생각한다. 그리고 여러분의 도움을 기다린다. [커뮤니티 플러그인 리포지터리](https://github.com/backstage/community-plugins)에서 시작해 보자!

참고하기 좋은 플러그인 예시는 [Backstage 블로그](https://backstage.io/blog/2020/04/06/lighthouse-plugin)에 있다([@fastfrwrd](https://github.com/fastfrwrd)에게 감사한다!).

어떤 플러그인을 만들어야 할까, 또는 만들 수 있을까? Spotify 안에서 개발한 120개 이상의 플러그인에서 얻을 수 있는 아이디어는 [여기](https://backstage.io/demos)에서 볼 수 있다. 제안 목록은 [커뮤니티 플러그인 리포지터리](https://github.com/backstage/community-plugins)에 [[plugin]](https://github.com/backstage/community-plugins/labels/plugin) 레이블을 붙여 계속 관리한다.

### 플러그인 제안

오픈 소스로 공개할 플러그인을 개발하기 시작했다면 커뮤니티 플러그인 리포지터리에 [새 이슈](https://github.com/backstage/community-plugins/issues/new/choose)를 만들기를 권한다. 그러면 커뮤니티가 어떤 플러그인이 개발 중인지 알 수 있다.

좋은 플러그인 아이디어가 있지만 다른 누군가가 작업을 맡아 주기를 바랄 때도 이 절차를 쓸 수 있다.

### 코드가 아닌 기여 추가

개발·빌드·배포 환경은 매우 다양하므로, 이 영역의 커뮤니티 기여는 프로젝트의 [`/contrib`](https://github.com/backstage/backstage/tree/master/contrib) 폴더에서 환영한다. 커뮤니티 전반에 도움이 되지만 핵심 제품이 기본으로 지원하는 범위에는 맞지 않을 수 있는 것을 두기에 좋은 곳이다. 이곳에서 Helm 차트, 대체 Docker 이미지 등 많은 것을 찾을 수 있다.

### 문서 작성 또는 웹사이트 개선

현재 문서는 매우 부족하다. `/docs` 폴더가 살아 움직이도록 도와주기 바란다.

문서는 [backstage.io/docs](https://backstage.io/docs)에 게시된다. 문서에
기여한다면 제출하기 전에 변경 사항을 미리 보고 싶을 것이다. 웹사이트 소스는
[/microsite](https://github.com/backstage/backstage/tree/master/microsite)에 있고,
웹사이트를 빌드하고 로컬에서 띄우는 방법은
[README](https://github.com/backstage/backstage/blob/master/microsite/README.md)에 있다.

문서 기여에 관한 추가 정보와 유용한 지침은 [문서 가이드라인](https://github.com/backstage/backstage/blob/master/CONTRIBUTING.md#documentation-guidelines)을 확인한다!

### Storybook에 기여

여러 플러그인이 일관된 경험을 제공하게 하는 가장 좋은 방법은 재사용 가능한 UI/UX 컴포넌트를 탄탄하게 갖추는 것이라고 생각한다. Backstage는 [Storybook](http://backstage.io/storybook)을 쓴다.

[새 컴포넌트 만들기](https://github.com/backstage/backstage/labels/help%20wanted)를 돕거나 기존 컴포넌트의 스토리를 개선해 주면 된다(`*.stories.tsx` 파일을 찾아본다).

### 피드백 보내기

피드백을 보내는 가장 좋은 방법은 [이슈](https://github.com/backstage/backstage/issues)를 등록하는 것이다.

기능을 제안한다면 다음을 지킨다.

- 어떻게 동작할지 자세히 설명한다.
- 구현하기 쉽도록 범위를 최대한 좁힌다.
- 알맞은 레이블을 붙인다.
- 이 프로젝트는 자원봉사로 운영되며, 기여는 언제나
  환영한다는 점을 기억한다 :)

### `ADOPTERS`에 회사 추가

Backstage를 쓰기 시작했는가? [ADOPTERS](https://github.com/backstage/backstage/blob/master/ADOPTERS.md)에 회사를 추가하면 프로젝트에 큰 도움이 된다. [도입 조직 양식](https://form.typeform.com/to/zcOaKikB)을 작성하면 추가할 수 있다.
