---
title: 루트 로거 서비스
description: 루트 로거(Root Logger) 서비스 문서
sidebar:
  label: 루트 로거
---

## 루트 로거

루트 로거는 다른 루트 서비스가 쓰는 로거다. Backstage 생태계 곳곳에서 쓰는 자식 로거를 만드는 구현이 여기에 있다. 올바른 메타데이터와 어노테이션을 붙인 플러그인용 자식 로거도 여기서 만든다.

백엔드 전체의 로깅 구현을 재정의하려면 이 서비스를 재정의하면 된다.

<a id="configuring-the-service"></a>

## 서비스 설정하기

### 설정 파라미터

루트 로거 서비스는 `app-config.yaml`의 `backend.logger` 섹션으로 설정할 수 있다.

사용할 수 있는 파라미터는 다음과 같다.

- `level`(문자열, 선택): 전역 로그 레벨을 설정한다. 가능한 값은 `debug`, `info`, `warn`, `error`다. 이 레벨 이상의 메시지만 기록한다. `LOG_LEVEL` 환경 변수로도 설정할 수 있으며, 환경 변수가 우선한다. 기본값은 `info`다. [로그 레벨 바꾸기](#modifying-the-log-level)를 참고한다.

- `meta`(객체, 선택): 모든 로그 항목에 포함할 추가 메타데이터.

- `overrides`(배열, 선택): 특정 플러그인이나 메시지에 적용할 로거 오버라이드를 지정한다. 각 오버라이드는 플러그인 이름, 메시지 패턴, 로그에 담긴 어떤 필드로도 매칭할 수 있으며, 매칭된 로그에 사용자 정의 로그 레벨을 설정한다.

- `redactAllowlist`(문자열 배열, 선택): 로그 출력에서 가리지 않을 값 목록. 기본적으로 민감한 설정 값은 모두 자동으로 가려진다. 로그에 남겨도 안전하다고 알려진 값을 통과시키려면 이 옵션을 쓴다.

로그 레벨 오버라이드는 Backstage에서 생성되는 로그 양을 조절하는 데 유용하다.
전역 로그 레벨은 `info` 등으로 두고, 로그가 많은 특정 플러그인에만 `warn` 같은 더 엄격한 레벨을 설정할 수 있다.

반대도 가능하다. 전역 로그 레벨을 `warn`으로 두고 특정 로그에만 `debug` 같은 더 자세한 레벨을 켤 수 있다.

예시:

```yaml
backend:
  logger:
    meta:
      env: prod # 모든 로그 메시지에 `env="prod"`가 붙는다

    level: info # 전역 로그 레벨을 info(기본값)로 설정한다

    overrides:
      # catalog 플러그인 로그의 로그 레벨을 'debug'로 설정한다
      - matchers:
          plugin: catalog
        level: debug

      # rootHttpRouter 서비스의 'info' 수신 HTTP 요청 로그를 무시한다
      - matchers:
          service: rootHttpRouter
          type: incomingRequest
        level: warn

      # "Registered scheduled task"로 시작하는 로그는 경고나 오류가 아니면 무시한다
      - matchers:
          message: ['/^Registered scheduled task/']
        level: warn

    # 특정 비밀값은 가리지 않고 로그에 나오도록 허용한다
    redactAllowlist:
      - 'backstage'
```

<a id="modifying-the-log-level"></a>

### 로그 레벨 바꾸기

사용할 수 있는 로그 레벨을 자세한 순서대로 나열하면 다음과 같다.

- `debug`: 자세한 정보. 보통 문제를 해결할 때만 유용하다.
- `info`: 애플리케이션 동작에 대한 일반 정보. 기본 레벨이다.
- `warn`: 잠재적인 문제나 주의가 필요할 수 있는 상황을 나타낸다.
- `error`: 오류가 발생했지만 애플리케이션이 계속 동작하는 것을 반드시 막지는 않는 상황을 나타낸다.

로그 레벨을 설정해 로깅의 상세 수준을 조절할 수 있다. 로그 레벨은 콘솔에 출력할 이벤트의 최소 심각도를 정한다. 예를 들어 로그 레벨이 `info`면 심각도가 `debug`인 이벤트는 무시한다.

로그 레벨을 높이려면 `LOG_LEVEL` 환경 변수를 `warn`이나 `error` 같은 더 높은 심각도로 설정하면 된다. 다만 기존 코드가 주로 낮은 심각도(예: `debug`, `info`)로 로그를 내보낸다면 로그 레벨을 높여도 출력이 늘지 않을 수 있다. 이럴 때는 더 많은 출력을 보려면 코드 안의 로깅 구문이 더 높은 심각도를 쓰도록 고쳐야 할 수 있다.

`LOG_LEVEL` 환경 변수를 설정하는 것 말고 다른 단계는 필요 없지만, 효과는 코드에 있는 로깅 구문에 달려 있다.

더 알아보려면 [Backstage 디버깅](https://backstage.io/docs/tooling/local-dev/debugging) 가이드를 본다.

### 기본 구현 재정의하기

다음 예제는 루트 로거 서비스를 재정의해 모든 로그 줄에 메타데이터를 더하는 방법이다.

```ts
import {
  coreServices,
  createServiceFactory,
} from '@backstage/backend-plugin-api';
import { createBackend } from '@backstage/backend-defaults';
import { DefaultRootLoggerService } from '@backstage/backend-defaults/rootLogger';
import { createConfigSecretEnumerator } from '@backstage/backend-defaults/rootConfig';

const backend = createBackend();

backend.add(
  createServiceFactory({
    service: coreServices.rootLogger,
    deps: {
      config: coreServices.rootConfig,
    },
    async factory({ config }) {
      const logger = DefaultRootLoggerService.create({
        meta: {
          service: 'backstage',
          // 원래 구현에는 없는 추가 정보를
          // 여기에 넣는다
          podName: 'myk8spod',
        },
      });

      const secretEnumerator = await createConfigSecretEnumerator({
        logger,
      });
      logger.addRedactions(secretEnumerator(config));
      config.subscribe?.(() => logger.addRedactions(secretEnumerator(config)));

      return logger;
    },
  }),
);
```

`NODE_ENV`가 `production`일 때 쓰는 기본 JSON 형식은 모든 로그 줄에 `timestamp` 필드를 더한다. 직접 `format`을 넘긴다면 이 필드를 유지하도록 타임스탬프를 포함한다. 요청 로그에는 더 이상 별도 `date` 필드나 메시지 앞의 날짜가 없으므로, 로그 파이프라인에서는 대신 `timestamp`를 쓴다.

### 사용자 정의 형식과 트랜스포트

기본 로거는 개발 환경에서는 색이 들어간 텍스트로, `NODE_ENV`가 `production`이면
ISO 타임스탬프가 붙은 JSON으로 표준 출력에 쓴다.
`DefaultRootLoggerService`로 만든 사용자 정의 인스턴스는
`LOG_LEVEL`을 따르고 부모 로거에서 물려받은 메타데이터를 포함한다.

`transports`와 `format` 옵션으로 Winston 3 트랜스포트 인스턴스와 Winston 또는
`logform` 형식 인스턴스를 넘길 수 있다. 사용자 정의 구현이 쓰는 의존성은 백엔드
패키지에 설치한다. 예를 들어 루트 로거 팩토리 안에서 다음과 같이 쓴다.

```ts
import { DefaultRootLoggerService } from '@backstage/backend-defaults/rootLogger';
import { format, transports } from 'winston';

const logger = DefaultRootLoggerService.create({
  meta: { service: 'backstage' },
  format: format.combine(format.timestamp(), format.json()),
  transports: [new transports.Console()],
});
```

루트 로거를 재정의할 때는 앞의 예제처럼 설정 비밀값을 가림 대상으로 등록한다.
`transports` 배열을 비우면 출력이 꺼진다.

`WinstonLogger`는 `DefaultRootLoggerService`의 사용 중단(deprecated) 별칭으로 계속
쓸 수 있다. 사용 중단된 `WinstonLoggerOptions` 타입은 트랜스포트를 검사하거나 감싸는
기존 코드를 위해 Winston 트랜스포트 멤버를 유지한다.
새 구현에는 `DefaultRootLoggerServiceOptions`를 쓴다. 이 타입의 트랜스포트
계약은 객체 모드의 쓰기 가능한 스트림만 요구한다.

`WinstonLoggerLevelOverride`와 `WinstonLoggerLevelOverrideMatchers`는
`LoggerLevelOverride`와 `LoggerLevelOverrideMatchers`의 사용 중단 별칭으로 남아 있다.
