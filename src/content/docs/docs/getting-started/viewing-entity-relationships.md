---
title: 엔티티 관계 보기
description: 카탈로그에 있는 엔티티 사이의 관계를 확인한다
---

대상: 모두

카탈로그의 엔티티는 서로 다양한 관계로 연결되어 있다. 예를 들어 데모 데이터에는 웹사이트에 데이터를 제공하는 API가 있다. `guests`는 API와 웹사이트의 소유자이며, `guests` 그룹의 일원으로 로그인한 사용자는 누구나 이를 유지보수할 수 있다.

이 관계를 보는 방법은 다음과 같다.

1. 메인 패널에서 컴포넌트 이름을 선택한다. 이 예시에서는 `example-website`다.

   ![example-website를 선택한 Backstage 포털 스크린샷](../assets/uiguide/select-example-website.png)

   `Relations` 섹션이 있는 페이지가 나타난다. 이 섹션에는 선택한 엔티티와, 그 엔티티와 관계가 있는 다른 엔티티가 표시된다. `hasPart/partOf`, `apiProvidedBy/providesApi`처럼 각 관계의 종류도 함께 표시된다. 가장 흔한 관계는 [카탈로그 엔티티 사이의 잘 알려진 관계](../features/software-catalog/well-known-relations.md)에서 설명하며, [직접 관계를 만들](../features/software-catalog/extending-the-model.md#adding-a-new-relation-type) 수도 있다.

2. 관계가 있는 엔티티를 선택하면 시스템 모델을 따라 더 깊이 들어갈 수 있다.

   ![example-website의 Relations 패널 스크린샷](../assets/uiguide/example-website-relationships.png)

## 관계 필터링하기

[카탈로그 그래프](../features/software-catalog/creating-the-catalog-graph.md)에서도 관계를 볼 수 있다. 이 보기에서는 표시할 엔티티와 관계를 필터링할 수 있다.

카탈로그 그래프를 표시하는 방법은 다음과 같다.

1. 메인 패널에서 컴포넌트 이름을 선택한다. 이 예시에서는 `example-website`다.

   `Relations` 섹션이 있는 페이지가 나타난다.

2. `Relations` 섹션에서 `View graph`를 선택한다.

   ![View graph 선택](../assets/uiguide/select-view-graph.png)

   `Catalog Graph`가 표시된다.

   ![카탈로그 그래프 스크린샷](../assets/uiguide/catalog-graph.png)

### 필터 설정하기

`Catalog Graph`는 필터 설정을 바꾸면 자동으로 반영된다. 다음 필터를 설정할 수 있다.

- `MAX DEPTH`

  - `MAX DEPTH` = 1

    ![Max Depth가 1일 때](../assets/uiguide/max-depth-1.png)

  - `MAX DEPTH` = infinite

    ![Max Depth가 infinite일 때](../assets/uiguide/max-depth-infinite.png)

- `KINDS` - 볼 엔티티 `kind`를 선택한다. 기본값은 모든 `kind`다.
- `RELATIONS` - 볼 관계를 선택한다. 기본값은 모든 관계다.
- `Direction` - 엔티티와 연결된 노드를 표시할 방향
  - 위에서 아래
  - 아래에서 위
  - 왼쪽에서 오른쪽
  - 오른쪽에서 왼쪽
- `Curve`

  - `Curve` = Monotone

    ![Curve가 Monotone일 때](../assets/uiguide/curve-monotone.png)

  - `Curve` = Step Before

    ![Curve가 Step Before일 때](../assets/uiguide/curve-step-before.png)

다음 항목은 켜고 끌 수 있다.

- `Simplified`
  - 켜기 = 단순 보기
  - 끄기 = 상세 보기
- `Merge relations`

  - 켜기 = 선택한 엔티티에서 노드로 가는 관계와 노드에서 선택한 엔티티로 오는 관계를 모두 본다.
  - 끄기 = 선택한 엔티티에서 노드로 가는 관계만 본다.

  다음 그림은 `Simplified`와 `Merge relations` 설정 조합에 따라 노드와 관계가 어떻게 보이는지 보여 준다.

  - `Simplified` = On, `Merge Relations` = On

    ![Simplified와 Merge Relations가 모두 On일 때](../assets/uiguide/simplify-on-merge-relations-on.png)

  - `Simplified` = On, `Merge Relations` = Off

    ![Simplified는 On, Merge Relations는 Off일 때](../assets/uiguide/simplify-on-merge-relations-off.png)

  - `Simplified` = Off, `Merge Relations` = On

    ![Simplified는 Off, Merge Relations는 On일 때](../assets/uiguide/simplify-off-merge-relations-on.png)

  - `Simplified` = Off, `Merge Relations` = Off

    ![Simplified와 Merge Relations가 모두 Off일 때](../assets/uiguide/simplify-off-merge-relations-off.png)
