---
title: 앱에서 익스텐션 설정하기
slug: docs/frontend-system/building-apps/configuring-extensions
description: Backstage 앱에서 익스텐션을 설정하는 방법을 다루는 문서
sidebar:
  label: 익스텐션 설정
---

Backstage 앱의 모든 익스텐션은 정적 설정으로 설정할 수 있다. 이 설정은 모두 `app.extensions` 설정 키 아래에서 한다. Backstage 설정을 작성하는 방법에 관한 더 일반적인 내용은 [설정 작성하기](../../conf/writing.md) 절을 참고한다.

## 익스텐션 설정 스키마

이 절에서는 `app.extensions` 설정의 형식과 사용할 수 있는 여러 축약 표기를 다룬다.

개별 익스텐션을 설정하는 가장 완전하고 자세한 형식은 다음과 같다.

```yaml
app:
  extensions:
    - <id>:
        attachTo:
          id: <parent-id>
          input: <input-name>
        disabled: <true/false>
        config: <extension-specific-config->
```

최상위 필드인 `attachTo`, `disabled`, `config`는 모두 선택 사항이다. 모든 익스텐션 구현은 이 필드들의 기본값을 제공해야 하며, 설정에 값이 없으면 이 기본값을 쓴다.

설정에서 환경 변수를 치환하면 실제 불리언이 아니라 항상 문자열이 나오므로, `disabled` 필드는 문자열 'true'와 'false'도 받는다.

`app.extensions`는 객체가 아니라 항상 배열이라는 점에 유의한다. 예를 들어 다음은 유효하지 않다.

```yaml title="INVALID"
app:
  extensions:
    <id>: # 유효하지 않다. 배열 항목이어야 하는데 지금은 `app.extensions`가 객체다
      config: ...
```

이 스키마 외에도 여러 축약 표기를 쓸 수 있다.

전체 객체 대신 익스텐션 ID만 문자열로 지정할 수 있다. 이는 `disabled`를 `false`로 설정한 것과 같다.

```yaml
app:
  extensions:
    - ‘<id>’
```

ID로 개별 익스텐션을 활성화하거나 비활성화할 수 있으며, 이때 값은 불리언이다.

```yaml
app:
  extensions:
    - <id>: <true/false>
```

이 형식도 문자열 'true'와 'false'를 받으므로, 값을 환경 변수에서 가져올 수 있다. 예: `- <id>: ${SOME_EXTENSION_ENABLED}`.
