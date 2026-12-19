---
title: 컴포넌트 수정하기
description: 기존 컴포넌트를 수정한다.
---

대상: 개발자

## 개요

소프트웨어 카탈로그의 컴포넌트는 소프트웨어 템플릿으로 만든다. 템플릿은 엔티티를 정의하는 `catalog-info.yaml` 파일을 GitHub나 GitLab에 생성한다. 컴포넌트를 수정하려면 해당 `catalog-info.yaml` 엔티티 정의 파일을 편집해야 한다.

## 컴포넌트 수정하기

Backstage UI로 컴포넌트를 수정하는 방법은 다음과 같다.

1. 컴포넌트에 연결된 "Edit" 아이콘을 선택한다. 이 예시에서는 `tutorial` 엔티티를 선택했다.

   ![컴포넌트의 편집 아이콘 선택](../assets/uiguide/select-edit-icon-for-component.png)

   연결된 `catalog-info.yaml` 파일이 나타난다.

   ![tutorial 컴포넌트의 catalog-info.yaml 파일](../assets/uiguide/tutorial-catalog-info-yaml-file.png)

2. YAML 파일을 수정한다. 이 예시에서는 컴포넌트 이름을 `mytutorial`로 바꿨다.

   ![컴포넌트 이름 변경](../assets/uiguide/component-name-updated.png)

3. `Commit changes`를 선택해 변경 사항을 적절한 브랜치에 커밋하고, 평소의 PR 리뷰 절차를 거친다.

4. 수정한 `catalog-info.yaml` 파일이 컴포넌트와 연결된 브랜치에 병합되면 소프트웨어 카탈로그에서 바뀐 정보를 볼 수 있다.

   ![UI에 반영된 컴포넌트 이름 변경](../assets/uiguide/updated-component-name-in-ui.png)
