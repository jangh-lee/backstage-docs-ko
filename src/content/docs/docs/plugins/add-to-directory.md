---
title: 디렉터리에 추가
description: 플러그인 디렉터리에 플러그인을 추가하는 방법
---

:::caution[레거시 문서]

이 절은 레거시 플러그인 문서에 속한다. 여기서 설명하는 디렉터리 추가 절차는 지금도 유효하다.

:::

## 디렉터리에 플러그인 추가

새 플러그인을 [플러그인 디렉터리](https://backstage.io/plugins)에 추가하려면 `<plugin-name>.yaml` 형식의 파일을 만든다. `<plugin-name>`은 플러그인 이름이다. 이 파일에 플러그인 정보를 적어 [`microsite/data/plugins`](https://github.com/backstage/backstage/tree/master/microsite/data/plugins)에 넣는다. 예시는 다음과 같다.

```yaml
---
title: Your Plugin
author: Your Name
authorUrl: # 작성자 정보 링크. 예: 회사 URL, GitHub 사용자 프로필 등
category: Monitoring # 카테고리 하나. 예: CI, Machine Learning, Services, Monitoring
description: A brief description of the plugin. # Max 170 characters
documentation: # 문서 링크. 예: GitHub README
iconUrl: # 로고의 src 속성으로 쓴다.
# 외부 URL을 쓰거나, 로고를 static/img 아래에 두고 static/ 기준 상대 경로를
# 적는다. 예: /img/my-logo.png
npmPackageName: # npm 패키지 이름. 예: '@backstage/plugin-<etc>' 따옴표 필수
addedDate: # 플러그인을 디렉터리에 추가한 날짜. 예: '2022-10-01' 따옴표 필수
```

:::tip

리포지터리 루트에서 다음을 실행해 YAML 파일이 올바른지 검증할 수 있다.

1. 먼저 `yarn install`을 실행한다.
2. 이어서 `node ./scripts/verify-plugin-directory.js`를 실행한다.

오류가 있으면 목록으로 나오며, 직접 고쳐야 한다. 같은 검사를 CI에서도 실행한다.

:::

## 제출 팁

플러그인을 제출할 때 검토를 빠르게 하는 데 도움이 되는 팁이다.

- 사용하는 아이콘은 사용 권한이 있는지 확인한다. 아이콘이 없으면 기본값 `iconUrl: '/img/logo-gradient-on-dark.svg'`가 쓰인다.
- 패키지가 NPM 레지스트리에 공개 상태로 게시돼 있는지 확인한다.
- NPM 패키지에 코드 리포지터리로 돌아가는 링크가 있는지 확인한다. 올바른 패키지라는 신뢰를 주는 데 도움이 된다.
- 가능하면 조직 이름이나 사용자 이름과 일치하는 [NPM 스코프](https://docs.npmjs.com/about-scopes)를 쓴다. 플러그인의 신뢰도를 높여 준다.
- 플러그인에 프론트엔드와 백엔드가 모두 있으면 문서 링크는 프론트엔드 패키지에 연결하되, 백엔드 패키지도 설치해야 한다는 점을 문서에 언급한다.
- 가능하면 플러그인 문서에 기능 스크린샷을 넣는다. 플러그인 사용 여부를 결정할 때 큰 도움이 된다.
