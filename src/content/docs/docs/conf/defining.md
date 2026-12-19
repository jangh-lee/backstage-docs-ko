---
title: 플러그인 설정 정의하기
description: 플러그인 설정을 정의하는 방법 문서
---

Backstage의 설정은 설정 스키마로 관리된다. 설정 스키마는
[JSON Schema Draft-07](https://json-schema.org/specification-links.html#draft-7)의
상위 집합으로 정의한다. Backstage 앱 안의 플러그인과 패키지는 각각 스키마에 기여할 수
있으며, 이 스키마들은 검증할 때 하나의 스키마로 합쳐진다.

## 스키마 수집과 정의

스키마는 각 리포지터리에서 Backstage 생태계에 속한 모든 패키지와 의존성에서
수집한다. 루트 패키지와 전이 의존성도 포함된다. 현재 "생태계에 속한다"의 정의는
패키지에 `@backstage` 네임스페이스 의존성이 하나 이상 있거나 `package.json`에
`"configSchema"` 필드가 있는 것이지만, 이 정의는 바뀔 수 있다.

각 패키지에서 스키마를 찾는 진입점은 하나뿐이다. `package.json`의 최상위
`"configSchema"` 필드다. 이 필드에는 인라인 JSON 스키마나 스키마 파일의 상대 경로를
넣을 수 있다. 지원하는 스키마 파일 형식은 `.json`과 `.d.ts`다.

```json title="package.json"
{
  // ...
  "files": [
    // ...
    "config.d.ts"
  ],
  "configSchema": "config.d.ts"
}
```

> 스키마 파일을 정의할 때는 그 파일을 `package.json` > `"files"` 필드에도
> 반드시 넣는다!

TypeScript 설정 스키마 파일은 `Config` 타입 하나를 내보내는 것이 좋다.
예를 들면 다음과 같다.

```ts
export interface Config {
  app: {
    /**
     * Frontend root URL
     * @visibility frontend
     */
    baseUrl: string;

    // 원시값 배열 항목에 어노테이션을 붙이려면 @items.<name>을 쓴다
    /** @items.visibility frontend */
    myItems: string[];
  };
}
```

별도의 `.json` 스키마 파일은 최상위에
`"$schema": "https://backstage.io/schema/config-v1"` 선언을 두어
스키마 검증과 자동 완성을 받을 수 있다. 예를 들면 다음과 같다.

```json
{
  "$schema": "https://backstage.io/schema/config-v1",
  "type": "object",
  "properties": {
    "app": {
      "type": "object",
      "properties": {
        "baseUrl": {
          "type": "string",
          "description": "Frontend root URL",
          "visibility": "frontend"
        }
      },
      "required": ["baseUrl"]
    },
    "required": ["app"]
  }
}
```

<a id="visibility"></a>

## 가시성

`https://backstage.io/schema/config-v1` 메타 스키마는 JSON Schema Draft 07의
상위 집합이다. 추가된 것은 사용자 정의 `visibility`와 `deepVisibility` 키워드뿐이며,
주어진 설정 값을 프론트엔드에서 볼 수 있어야 하는지를 나타낸다. `visibility`
표시는 그 표시가 붙은 필드에만 적용되고, `deepVisibility` 표시는 그 필드와 계층
구조상 그 아래 전체에 적용된다. 가능한 값은 `frontend`, `backend`, `secret`이며
기본값은 `backend`다. `secret` 가시성은 런타임에서는 같은 범위를 갖지만, 일부
맥락에서 더 조심스럽게 다룬다. 두 스키마에서 같은 값에 `frontend`와 `secret`을
각각 정의하면 스키마를 병합할 때 오류가 발생한다.

가시성은 스키마에서 키워드가 놓인 위치의 직속 부모에만 적용된다. 예를 들어
`type: "object"`인 스키마 일부에 가시성을 `frontend`로 설정하고 그 하위 항목에는
설정하지 않으면, 프론트엔드에서는 빈 객체만 쓸 수 있다. 다만 조상 전체에 가시성을
올바르게 정의할 필요는 없다. 예를 들어 `type: "string"`인 리프 노드에만 가시성을
선언해도 충분하다.

| `visibility` | |
| --- | --- |
| `frontend` | 프론트엔드와 백엔드에서 보인다 |
| `backend` | (기본값) 백엔드에서만 보인다 |
| `secret` | 백엔드에서만 보이며, 보안상 로그에서 제외될 수 있다 |

`Config` TypeScript 인터페이스에서 `@visibility`나 `@deepVisibility` 주석으로
가시성을 설정할 수 있다.

```ts
export interface Config {
  app: {
    /**
     * Frontend root URL
     * 참고: 가시성은 이 필드에만 적용된다
     * @visibility frontend
     */
    baseUrl: string;

    /**
     * 사용자 정의 복합 타입
     * 참고: 가시성은 아래로 재귀 적용된다
     * 기간 같은 복합 타입에 특히 유용하다
     * @deepVisibility frontend
     */
    customSchedule: HumanDuration;
  };

  backend: {
    /**
     * 사용자 정의 자격 증명 타입
     * 참고: 가시성은 아래로 재귀 적용된다. 일반 visibility 키워드를 썼다면
     * 안전하지 않았을 것이다
     * @deepVisibility secret
     */
    customCredentials: {
      password: string;
    };
  };
}
```

## 검증

스키마는 `backstage-cli config:check` 명령으로 검증할 수 있다. 기본
`app-config.yaml` 말고 다른 파일도 검증하려면 모든 설정 파일을
`--config <path>` 옵션으로 함께 넘겨야 한다.

프론트엔드 설정을 검증하고 살펴보려면 `backstage-cli config:print --frontend`
명령을 쓴다. 검증할 때와 마찬가지로 하나 이상의 `--config <path>` 옵션으로 모든
파일을 넘겨야 할 수 있다.

## 지침

> 정적 설정은 제한적으로 쓴다. 먼저 특정 옵션이 정말 정적 설정이어야 하는지,
> 아니면 TypeScript API로 해도 되는지 따져 본다. 일반적으로 배포 환경마다 바꿀 수
> 있어야 하는 옵션은 정적 설정으로 두고, 그 밖에는 정적 설정을 피하는 것이 좋다.

플러그인 설정을 정의할 때는 키를 `camelCase` 형태로 유지하고, `baseURL`이 아닌
`baseUrl`처럼 기존 대소문자 관례를 따른다.

또한 보통은 배열보다 객체를 쓰는 편이 낫다. 그래야 별도 파일이나 환경 변수로 개별
값을 재정의할 수 있다.

새 최상위 필드는 가능한 한 만들지 않는다. 이미 알려진 기존 최상위 블록 안에 설정을
두거나, 플러그인이 통합하는 제품 이름 등을 써서 새 블록을 하나만 만든다.
