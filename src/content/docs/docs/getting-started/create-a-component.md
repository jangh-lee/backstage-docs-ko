---
title: 컴포넌트 만들기
description: 스캐폴더로 모범 사례를 적용한 컴포넌트를 만들기 시작한다.
---

대상: 개발자

## 개요

소프트웨어 템플릿으로 소프트웨어 카탈로그에 컴포넌트를 만들 수 있다. 템플릿은 코드 골격을 불러오며, 여기에는 변수가 들어갈 수 있고 회사의 모범 사례를 반영할 수 있다. 템플릿은 GitHub나 GitLab 같은 로케이션에 게시한다.

독립 실행형 Backstage 애플리케이션에는 `Example Node.js Template`이 들어 있다. 간단한 Node.js 서비스를 만들고 등록하는 스캐폴더(Scaffolder)용 예시 템플릿이다. [직접 템플릿을 만들](../features/software-templates/adding-templates.md) 수도 있다.

## 사전 요구 사항

이 예시에서는 기본 Node.js 템플릿을 쓴다. 이 템플릿은 GitHub에 리포지터리를 만들고, 컴포넌트가 소프트웨어 카탈로그에 통합되도록 필요한 파일을 추가한다. 리포지터리를 만들기 때문에 먼저 Backstage와 GitHub 사이에 통합을 만들어야 한다.

- [독립 실행형 앱을 설치](./index.md)해 두어야 한다.

- [GitHub 스캐폴더 액션 모듈](../features/software-templates/builtin-actions.md#installing-action-modules)을 등록한다.

- GitHub 개인 액세스 토큰으로 Backstage에 [GitHub 통합을 설정](../getting-started/config/authentication.md#setting-up-a-github-integration)한다.

## 컴포넌트 만들기

컴포넌트를 만드는 방법은 다음과 같다.

1. `Create`를 선택한다.

   ![새 컴포넌트를 만들려고 Create 선택](../assets/uiguide/select-create-for-new-component.png)

2. `CATEGORIES` 드롭다운 목록에서 `Service`를 선택한다.
3. `Owner`를 선택한다. 이 예시에서는 `guest`를 선택하면 된다.
4. `Example Node.js Template`에서 `Choose`를 선택한다.

   ![Node.js 템플릿의 카테고리와 소유자 설정](../assets/uiguide/setup-nodejs-cat-owner.png)

5. 이 예시에서는 서비스 `Name`에 `tutorial`을 입력하고 `NEXT`를 선택한다.

   ![새 컴포넌트 이름 입력](../assets/uiguide/enter-name-of-new-component.png)

6. `Owner`에 GitHub 사용자 이름을 입력한다.
7. `Repository`에 `tutorial`을 입력하고 `REVIEW`를 선택한다.

   ![컴포넌트 생성 전 REVIEW 선택](../assets/uiguide/select-review-create-component.png)

8. 정보를 검토하고 `CREATE`를 선택한다.

   ![컴포넌트를 만들려고 CREATE 선택](../assets/uiguide/select-create-to-make-component.png)

진행 상황을 지켜볼 수 있으며, 모든 단계가 끝나면 바로
리포지터리나 카탈로그에서 새 서비스를 확인할 수 있다.

![컴포넌트 생성 예시 실행 결과](../assets/uiguide/successful-create-new-component.png)

`REPOSITORY`를 선택하면 `tutorial` 리포지터리의 main 브랜치에 새 컴포넌트용으로 만들어진 `catalog-info.yaml` 파일과 기타 프로젝트 설정 파일이 표시된다.

`catalog-info.yaml` 파일은 소프트웨어 카탈로그의 엔티티를 기술한다. 자세한 내용은 [카탈로그 엔티티의 디스크립터 형식](../features/software-catalog/descriptor-format.md)을 참고한다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: 'tutorial'
spec:
  type: service
  owner: user:guest
  lifecycle: experimental
```

`OPEN IN CATALOG`를 선택하면 관계, 링크, 하위 컴포넌트 등 새 컴포넌트의 세부 정보가 표시된다.

![카탈로그에서 열기 선택](../assets/uiguide/tutorial-component-open-in-catalog.png)

사이드바에서 `Home`을 선택하면 카탈로그에 새 `tutorial` 컴포넌트가 표시된다.

![소프트웨어 카탈로그의 새 tutorial 컴포넌트](../assets/uiguide/new-tutorial-component-in-software-catalog.png)
