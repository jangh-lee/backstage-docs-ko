---
title: Backstage 접근성
description: Backstage 접근성 문서
---

Backstage 기능을 만드는 과정에 접근성 관행을 더 깊이 녹여 내기 위해, OSS 프로젝트의 일부 핵심 기능인 소프트웨어 카탈로그, 소프트웨어 템플릿, 검색, TechDocs에 자동화된 CI 테스트를 지원한다. 이는 수많은 플러그인 중 일부일 뿐이므로, 모두에게 좋은 경험을 제공할 수 있도록 Backstage에서 작업할 때 접근성에 미치는 영향을 함께 고려하기를 권한다.

## 기여하는 방법

Backstage의 접근성을 높이는 데 기여하는 방법은 여러 가지다. 시작하는 데 도움이 될 예시를 아래에 정리했다.

### 플러그인의 CI에서 Lighthouse 실행하기

플러그인이 [Backstage 메인 리포지터리](https://github.com/backstage/backstage/)에 있다면 [Lighthouse 설정의 url 목록](https://github.com/backstage/backstage/blob/39ba2284d73885b7ca8290cb38e2b1e4d983c8d6/lighthouserc.js#L19-L34)을 수정해 플러그인이 있는 url에서도 Lighthouse 검사를 실행할 수 있다. 예:

```diff
  ci: {
     collect: {
       url: [
         /** Software Catalog */
         'http://localhost:3000/catalog',
         'http://localhost:3000/catalog-import',
         'http://localhost:3000/catalog/default/component/backstage',
         ...
+        /** Your plugin paths */
+        'http://localhost:3000/your-plugin-path,
       ],
       settings: {
        ...
       },
      ...
     },
     assert: {
       ...
     },
   },
```

플러그인 폴더가 변경될 때 [접근성 GitHub 워크플로](https://github.com/backstage/backstage/blob/master/.github/workflows/verify_accessibility.yml)가 실행되게 하려면 [경로 목록](https://github.com/backstage/backstage/blob/10759b6ad2561bd86183ad940256f9a309c7a6b0/.github/workflows/verify_accessibility.yml#L7-L16)을 수정한다.

### 새 기능을 개발할 때 로컬에서 Lighthouse CLI 실행하기

Lighthouse CLI를 사용해 설정에 따라 검사를 실행하려면 다음 명령을 사용한다.

```shell
yarn dlx @lhci/cli@0.11.x autorun
```

:::note
이 명령은 [Lighthouse 설정](https://github.com/backstage/backstage/blob/39ba2284d73885b7ca8290cb38e2b1e4d983c8d6/lighthouserc.js#L19-L34)을 사용하므로 필요하면 상황에 맞게 조정한다.

:::

### 자체 리포지터리에서 Lighthouse GitHub Action 사용하기

Backstage 플러그인이 [Backstage 메인 리포지터리](https://github.com/backstage/backstage/) 밖에 있고 지속적 통합에 GitHub Actions를 사용한다면, [접근성 GitHub 워크플로](https://github.com/backstage/backstage/blob/master/.github/workflows/verify_accessibility.yml)를 추가해 필요에 맞게 수정하기를 권한다.

### 발견한 문제 보고하기

자동 검사로 잡아낼 수 있는 접근성 문제는 일부뿐이라는 점을 기억해야 한다. 그러므로 보조 기술(스크린 리더, 대체 내비게이션, 화면 돋보기 등)을 사용해 플러그인을 직접 테스트하기를 권한다.

접근성 문제를 발견했지만 수정에 기여할 시간이 없다면 [Backstage Issues](https://github.com/backstage/backstage/issues)에 이슈를 열어 알려 주기 바란다.
