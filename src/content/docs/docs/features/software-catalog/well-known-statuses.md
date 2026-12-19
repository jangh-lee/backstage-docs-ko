---
title: 카탈로그 엔티티의 잘 알려진 상태 필드
description: 의미가 정해진 잘 알려진 엔티티 상태 목록. 카탈로그 엔티티에 붙일 수 있고 플러그인이 필요에 따라 사용한다.
sidebar:
  label: 잘 알려진 상태
---

이 절에서는 의미가 정해진 잘 알려진
[엔티티 상태](descriptor-format.md#common-to-all-kinds-status)를 나열한다. 이 상태는
카탈로그 엔티티에 붙일 수 있고 플러그인이 필요에 따라 사용한다.

상태를 확장하려면 [모델 확장하기](extending-the-model.md)를 참고한다.

<a id="common-fields"></a>

## 공통 필드

현재 엔티티의 `status` 오브젝트는 `items` 필드를 빼면 제한이 없다. 구조는
[디스크립터 형식](descriptor-format.md#common-to-all-kinds-status) 절에 정의되어
있다.

앞으로 이 모델을 확장할 권리를 보유한다. 이 상태는 활발히 개발 중이며 형식이 예고 없이
바뀔 것이다. 이 문서가 업데이트되기 전까지는 직접 작성한 코드에서 사용하지 않는다.

<a id="status-item-types"></a>

## 상태 항목 유형

현재 활발히 쓰이는 것으로 알려진 `status.items.[].type` 값 목록이다(전체 목록은
아니다).

### `backstage.io/catalog-processing`

이 엔티티를 카탈로그가 수집(ingestion)하는 현재 상태의 한 측면을 나타낸다. 여기에
나타날 수 있는 오류로는 원격 SCM 프로바이더에서 읽지 못하는 경우, YAML 파일의 구문 오류
등이 있다.

오류가 있으면 엔티티 데이터 자체는 이전 버전일 수 있다. 수집 시스템은 가능하면 이전의
유효한 엔티티 데이터를 그대로 유지한다. 그래서 이 상태에 설명된 오류가 엔티티의 나머지
부분과 맞지 않아 보일 수 있다. 오류는 성공적으로 수집하지 못한 원격 원천에 관한 것이기
때문이다. 이는 정상이다.

```yaml
# 예시:
status:
  items:
    - type: backstage.io/catalog-processing
      level: error
      message: 'NotFoundError: File not found'
      error:
        name: NotFoundError
        message: File not found
        stack: ...
```
