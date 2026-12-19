---
title: 카탈로그 필터링
description: 카탈로그 필터링.
---

대상: 모두

## 개요

카탈로그는 소유자, `kind`, 유형, 라이프사이클, 처리 상태, 네임스페이스, 이름을 원하는 대로 조합해 필터링할 수 있다. 사용할 수 있는 필터 기준을 바꾸는 방법은 [카탈로그 필터](../features/software-catalog/catalog-customization.md#catalog-filters)를 참고한다.

![카탈로그 필터 옵션](../assets/uiguide/catalog-filter-options.png)

카탈로그에 표시되는 엔티티 유형은 [기술 개요](../overview/technical-overview.md#software-catalog-system-model)에서 설명한다.

## 카탈로그 필터링하기

다음 항목을 조합해 카탈로그를 필터링할 수 있다.

- **이름으로 필터링**

  `Filter` 필드에 연속된 글자를 하나 이상 입력한다. 글자를 입력하는 동안 이름에 그 문자열이 들어 있지 않은 엔티티는 표시 목록에서 걸러진다.

  ![이름으로 카탈로그 필터링](../assets/uiguide/filter-by-name.png)

- **`kind`로 필터링**

  `Kind` 드롭다운 목록에서 목록에 표시할 엔티티 `kind`를 선택한다.

  - API
  - Component
  - Group
  - Location
  - System
  - Template
  - User

- **유형으로 필터링**

  `Type` 드롭다운 목록에서 목록에 표시할 엔티티 유형을 선택한다. 드롭다운 목록에 나오는 선택지는 `Kind` 목록에서 고른 엔티티 `kind`와, 그 `kind`로 등록한 엔티티 유형에 따라 달라진다.

- **소유자로 필터링**

  `Owner` 드롭다운으로 엔티티 소유자를 기준으로 카탈로그 목록을 필터링한다.

- **라이프사이클로 필터링**

  `Lifecycle` 드롭다운으로 라이프사이클을 기준으로 카탈로그 목록을 필터링한다.

- **처리 상태로 필터링**

  `Processing Status` 드롭다운으로 표시 목록을 [고아](../features/software-catalog/life-of-an-entity.md#orphaning) 엔티티나 [오류가 있는](../features/software-catalog/life-of-an-entity.md#errors) 엔티티로만 제한한다.

- **네임스페이스로 필터링**

  `Namespace` 드롭다운으로 엔티티에 연결된 네임스페이스를 기준으로 카탈로그 목록을 필터링한다.
