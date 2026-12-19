---
title: 컴포넌트 등록 해제와 삭제
description: 카탈로그에서 컴포넌트의 등록을 해제하거나 삭제한다
---

대상: 개발자

## 개요

`Create` 버튼으로 등록했든 app-config 파일에 추가했든, YAML 파일의 URL은 모두 엔티티 프로바이더가 처리한다.

엔티티 프로바이더가 엔티티 삭제를 요청하면 [암묵적 삭제](../features/software-catalog/life-of-an-entity.md#implicit-deletion)가 일어난다. 해당 엔티티와 그 엔티티에서 처리되어 나온 엔티티 트리 전체가 즉시 삭제 대상이 된다.

그 밖에 카탈로그에서 엔티티를 수동으로 등록 해제하거나, 개별 엔티티를 직접 [명시적으로 삭제](../features/software-catalog/life-of-an-entity.md#explicit-deletion)할 수도 있다.

## 엔티티 등록 해제하기

엔티티를 등록 해제하면 카탈로그에는 표시되지 않지만 `catalog-info.yaml` 파일은 리포지터리에 그대로 남는다. 나중에 그 엔티티를 카탈로그에 다시 등록할 수 있다.

엔티티를 등록 해제하는 방법은 다음과 같다.

1. 카탈로그에서 등록 해제할 엔티티를 선택한다. 이 예시에서는 `mytutorial`의 등록을 해제한다.

2. 점 세 개를 선택한다.

3. 드롭다운 메뉴에서 `Unregister entity`를 선택한다.

   ![Unregister entity 선택 스크린샷](../assets/uiguide/select-unregister-entity-from-three-dots.png)

4. `UNREGISTER LOCATION`을 선택한다. 엔티티가 카탈로그에서 제거된다.

   ![엔티티 등록 해제 확인 스크린샷](../assets/uiguide/confirm-unregister-entity.png)

## 엔티티 삭제하기

카탈로그에서 엔티티를 삭제할 수도 있다. 다만 이때는 엔티티와 연결된 `catalog-info.yaml` 엔티티 정의 파일도 함께 삭제해야 한다.

엔티티를 삭제하는 방법은 다음과 같다.

1. 리포지터리에서 해당 엔티티의 다음 정의 파일을 삭제한다.

   - catalog-info.yaml
   - index.js
   - package.json

2. Backstage 앱 카탈로그 화면에서 삭제할 엔티티를 선택한다. 이 예시에서는 `mytutorial`을 삭제한다.

   엔티티 정의 파일을 삭제했으므로 `catalog-info.yaml` 파일을 찾을 수 없다는 오류가 표시된다.

   ![catalog-info yaml 파일을 찾지 못한 오류 스크린샷](../assets/uiguide/error-message-catalog-info-file-deleted.png)

3. 점 세 개를 선택한다.
4. 드롭다운 메뉴에서 `Unregister entity`를 선택한다.

   ![Unregister entity 선택 스크린샷](../assets/uiguide/select-unregister-entity-from-three-dots.png)

5. `ADVANCED OPTIONS`를 선택한다.

   ![Advanced options 선택 스크린샷](../assets/uiguide/select-advanced-options.png)

6. `DELETE ENTITY`를 선택한다.

   ![Delete entity 선택 스크린샷](../assets/uiguide/select-delete-entity.png)

엔티티를 성공적으로 삭제했다는 확인 메시지가 잠시 표시된다. 엔티티는 더 이상 카탈로그에 표시되지 않는다.
