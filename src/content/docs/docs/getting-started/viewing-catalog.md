---
title: 카탈로그 보기
description: 카탈로그를 본다
---

대상: 모두

## 개요

독립 실행형 Backstage 앱에 처음 로그인하면 사이드바에서 `Home`이 선택되어 있고, 메인 패널에 카탈로그가 표시된다.

익혀 두어야 할 주요 엔티티는 네 가지다.

- `Components` - 소스 관리로 추적할 수 있는 개별 소프트웨어. 다른 컴포넌트가 사용할 API를 구현할 수 있다.
- `Resources` - 컴포넌트를 운영하는 데 필요한 물리적 또는 가상 인프라.
- `Systems` - 하나 이상의 공개 API를 노출해 어떤 기능을 함께 수행하는 리소스와 컴포넌트의 모음. 컴포넌트 사이의 리소스와 비공개 API는 사용하는 쪽에 드러나지 않는다.
- `Domains` - 용어, 도메인 모델, 메트릭, KPI, 비즈니스 목적, 문서를 공유하는 시스템의 모음.

카탈로그에 표시되는 모든 엔티티 유형은 [기술 개요](../overview/technical-overview.md#software-catalog-system-model)에서 설명한다.

조직에서 모델링해야 할 대상이 기존 엔티티 유형에 맞지 않는다면 [직접 엔티티 `kind`를 만들](../features/software-catalog/extending-the-model.md#adding-a-new-kind) 수도 있다.

처음에는 카탈로그에 다음 필터 설정과 일치하는 등록된 엔티티가 표시된다.

- `Kind` - Component
- `Type` - all
- `Owner` - Owned
- `Lifecycle` - 카탈로그에 있는 엔티티의 [라이프사이클](../features/software-catalog/descriptor-format.md#speclifecycle-required) 값 목록
- `Processing Status` - normal
- `Namespace` - 엔티티가 속한 [네임스페이스](../features/software-catalog/descriptor-format.md#namespace-optional)의 ID

[Owner](../features/software-catalog/catalog-customization.md#catalog-filters)와 [Kind](../features/software-catalog/catalog-customization.md#catalog-filters) 필터의 초기 설정은 바꿀 수 있다.

## 엔티티별 정보 열

엔티티 `kind`마다 해당 엔티티의 정보를 보여 주는 열이 있다. 예를 들어 `Component`의 기본 정보는 다음과 같다.

- `Name` - 컴포넌트 이름
- `System` - 컴포넌트가 속한 시스템을 참조하는 선택 필드
- `Owner` - 컴포넌트의 소유자
- `Type` - 흔한 유형은 아래와 같다. 조직에 필요하면 [새 유형을 만들](../features/software-catalog/extending-the-model.md#adding-a-new-type-of-an-existing-kind) 수 있다.
  - `service` - 백엔드 서비스. 보통 API를 노출한다.
  - `website` - 웹사이트
  - `library` - npm 모듈이나 Java 라이브러리 같은 소프트웨어 라이브러리
- `Lifecycle`
  - `experimental` - 실험적이거나 초기 단계의 비프로덕션 컴포넌트. 사용자가 더 안정적인 다른 컴포넌트를 선호할 수 있거나, 신뢰성 보장이 낮거나 없다는 신호다.
  - `production` - 자리 잡았고 소유자가 있으며 유지보수되는 컴포넌트
  - `deprecated` - 라이프사이클의 끝에 이른 컴포넌트. 나중에 사라질 수 있다.
- `Description` - 컴포넌트를 설명하는 선택 필드
- `Tags` - 검색에 쓸 수 있는 선택 필드
- `Actions` - [카탈로그 액션](#catalog-actions) 참고

[열, 액션, 테이블 옵션 사용자 정의](../features/software-catalog/catalog-customization.md#customizing-columns-actions-and-table-options)의 안내에 따라 엔티티 `kind`별 열을 바꿀 수 있다.

<a id="catalog-actions"></a>

## 카탈로그 액션

엔티티마다 사용할 수 있는 액션이 있다.

![엔티티 액션을 설명하는 스크린샷](../assets/uiguide/entity-actions.png)

왼쪽부터 순서대로 다음과 같다.

- View - 엔티티를 정의하는 `catalog-info.yaml` 파일을 본다.
- Edit - 엔티티를 정의하는 `catalog-info.yaml` 파일을 편집한다. [컴포넌트 수정하기](../getting-started/update-a-component.md)를 참고한다.
- Star - 엔티티를 즐겨찾기로 지정한다. 카탈로그에서 즐겨찾기한 엔티티만 [필터링](../getting-started/filter-catalog.md)할 수 있다.

표시되는 액션을 바꾸는 방법은 [열, 액션, 테이블 옵션 사용자 정의](../features/software-catalog/catalog-customization.md#customizing-columns-actions-and-table-options)에서 설명한다.

## 엔티티 상세 정보 보기

메인 패널에서 엔티티를 선택하면 엔티티의 상세 정보가 표시된다. 상세 정보의 종류는 엔티티 유형에 따라 다르다. 예를 들어 `example-website` 같은 Component를 선택하면 다음 정보가 표시된다.

- `About` - 설명, 소유자, 태그, 도메인 같은 엔티티의 메타데이터
- `Relations` - [엔티티 관계 보기](../getting-started/viewing-entity-relationships.md) 참고
- `Links` - 엔티티에 연결된 링크
- `Has subcomponents` - 해당 컴포넌트가 일부를 이루는 다른 컴포넌트를 가리키는 엔티티 참조

`examples` 같은 System을 선택하면 Component와 비슷하게 `About`, `Relations`, `Links`가 표시되며, `Has components`, `APIs`, `Has Resources`도 함께 표시된다.

![시스템 엔티티의 상세 정보](../assets/uiguide/details-system-entity.png)
