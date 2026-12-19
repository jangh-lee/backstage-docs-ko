---
title: 컴포넌트 등록하기
description: 내 데이터로 Backstage 앱을 채우기 시작한다.
---

대상: 개발자

:::note
엔티티 파일은 YAML 형식으로 저장한다. YAML이 낯설다면 [여기](https://yaml.org)에서 자세히 알아볼 수 있다.

YAML 엔티티 파일의 형식은 [카탈로그 엔티티의 디스크립터 형식](../features/software-catalog/descriptor-format.md)에서 더 자세히 설명한다.
:::

## 개요

이 가이드는 다른 위치에 있는 Backstage 데이터를 수동으로 가져오는 방법을 안내한다. 이 작업을 자동으로 처리해 주는 통합도 있다.

컴포넌트를 등록할 때는 다음 중 하나를 할 수 있다.

- 기존 엔티티 파일에 링크: 파일을 분석해 어떤 엔티티가 정의되어 있는지 확인하고, 그 엔티티를 스캐폴드로 만든 Backstage 앱 카탈로그에 추가한다. 예: `https://github.com/backstage/backstage/blob/master/catalog-info.yaml`.

- 리포지터리에 링크: 리포지터리에서 모든 `catalog-info.yaml` 파일을 찾아 그 안에 정의된 엔티티를 스캐폴드로 만든 Backstage 앱 카탈로그에 추가한다. 예: `https://github.com/backstage/backstage`.

  :::note
  엔티티를 찾지 못하면 예시 `catalog-info.yaml` 파일을 리포지터리에 추가하는 풀 리퀘스트가 만들어진다. 이 풀 리퀘스트가 병합되면 스캐폴드로 만든 Backstage 앱 카탈로그가 정의된 엔티티를 모두 불러온다.

  :::

## 사전 요구 사항

- [독립 실행형 앱을 설치](./index.md)해 두어야 한다.

## 컴포넌트 등록하기

소프트웨어 카탈로그에 컴포넌트를 수동으로 등록하는 방법은 다음과 같다.

1. `Create`를 선택한다.
2. `REGISTER EXISTING COMPONENT`를 선택한다.

   ![Register existing component 선택](../assets/uiguide/select-register-existing-component.png)

3. 템플릿을 작성한다.

   독립 실행형 Backstage 애플리케이션에는 템플릿이 하나 들어 있다. 이 예시에서는 엔티티 파일의 리포지터리 URL `https://github.com/backstage/backstage/blob/master/catalog-info.yaml`을 입력한다. Backstage [데모 사이트](https://demo.backstage.io)의 카탈로그에서 쓰는 URL이다.

   ![컴포넌트 엔티티 파일의 URL 입력](../assets/uiguide/enter-url-of-component.png)

4. `ANALYZE`를 선택한다.
5. `ANALYZE` 결과가 맞으면 `IMPORT`를 선택한다.

   ![검토 후 import 선택](../assets/uiguide/review-select-import.png)

   엔티티를 성공적으로 가져오면 상세 정보가 표시된다.

   ![등록한 컴포넌트의 상세 정보](../assets/uiguide/details-for-registered-backstage-website.png)

6. `Home`을 선택하면 소프트웨어 카탈로그에서 새 엔티티를 볼 수 있다.

   ![소프트웨어 카탈로그에 등록된 Backstage 웹사이트 컴포넌트](../assets/uiguide/backstage-website-registered-catalog-view.png)
