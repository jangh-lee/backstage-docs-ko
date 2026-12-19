---
title: 프로세서
description: 알림 프로세서를 설정하는 방법
---

알림은 `NotificationProcessor`로 확장할 수 있다. 프로세서를 사용하면 알림을 보내기 전에 꾸미거나, 알림을 외부 서비스로 보낼 수 있다. 둘 다 할 수도 있다.

필요에 따라 프로세서는 알림 내용을 수정하거나 이메일, Slack 같은 다른 시스템으로 알림을 라우팅할 수 있다.

프로세서를 작성하는 좋은 예는 [이메일 프로세서](https://github.com/backstage/backstage/tree/master/plugins/notifications-backend-module-email)다.

먼저 알림 프로세서를 만든다.

```ts
import { Notification } from '@backstage/plugin-notifications-common';
import { NotificationProcessor } from '@backstage/plugin-notifications-node';

class MyNotificationProcessor implements NotificationProcessor {
  // preProcess는 알림을 데이터베이스에 저장하기 전에 호출된다.
  // 알림을 저장하고 사용자에게 보내기 전에 수정하기 좋은 위치다.
  async preProcess(notification: Notification): Promise<Notification> {
    if (notification.origin === 'plugin-my-plugin') {
      notification.payload.icon = 'my-icon';
    }
    return notification;
  }

  // postProcess는 알림을 데이터베이스에 저장하고 시그널을 내보낸 뒤에 호출된다.
  // 알림을 외부 서비스로 보내기 좋은 위치다.
  async postProcess(notification: Notification): Promise<void> {
    nodemailer.sendEmail({
      from: 'backstage',
      to: 'user',
      subject: notification.payload.title,
      text: notification.payload.description,
    });
  }
}
```

두 처리 함수는 모두 선택 사항이며 둘 중 하나만 구현해도 된다.

알림 프로세서를 알림 시스템에 추가하는 방법은 다음과 같다.

```ts
import { notificationsProcessingExtensionPoint } from '@backstage/plugin-notifications-node';
import { Notification } from '@backstage/plugin-notifications-common';

export const myPlugin = createBackendPlugin({
  pluginId: 'myPlugin',
  register(env) {
    env.registerInit({
      deps: {
        notifications: notificationsProcessingExtensionPoint,
        // ...
      },
      async init({ notifications }) {
        // ...
        notifications.addProcessor(new MyNotificationProcessor());
      },
    });
  },
});
```

## 내장 프로세서

Backstage에는 바로 사용할 수 있는 프로세서가 몇 가지 포함되어 있다.

### 이메일 프로세서

이메일 프로세서는 사용자에게 이메일로 알림을 보내는 데 쓴다. 이메일 프로세서를 설치하려면 `@backstage/plugin-notifications-backend-module-email` 패키지를 백엔드에 추가한다.

```bash
yarn workspace backend add @backstage/plugin-notifications-backend-module-email
```

백엔드에 이메일 프로세서를 추가한다.

```ts
import { createBackend } from '@backstage/plugin-notifications-backend';
const backend = createBackend();
// ...
backend.add(import('@backstage/plugin-notifications-backend-module-email'));
```

이메일 프로세서를 설정하려면 `app-config.yaml`에 다음 설정을 추가한다.

```yaml
notifications:
  email:
    smtp:
      host: smtp.example.com
      port: 587
      secure: false
      username: ${SMTP_USERNAME}
      password: ${SMTP_PASSWORD}
```

STMP 외에도 이메일 프로세서는 다음 전송 방식을 지원한다.

- SES
- sendmail
- stream(디버깅 용도로만)

자세한 내용은 다음을 참고한다. <https://github.com/backstage/backstage/blob/master/plugins/notifications-backend-module-email/README.md>

### Slack 프로세서

Slack 프로세서는 Slack의 사용자와 채널에 알림을 보내는 데 쓴다.

### Slack 설정

이를 사용하려면 Slack 앱을 만들거나 기존 앱을 사용해야 한다. 앱에는 최소한 다음 스코프가 있어야 한다.
`chat:write`, `users:read`, `im:write`(다이렉트 메시지 지원용).

또한 앱이 멤버가 아닌 공개 채널에 메시지를 보내려면 `chat:write.public` 스코프를 포함할 수 있다.

이 스코프는 OAuth & Permissions에 있다. Bot User OAuth Token도 저장해 둔다. 다음 단계에서
`app-config.yaml`을 설정할 때 필요하다.

### Backstage 설정

Slack 프로세서를 설치하려면 `@backstage/plugin-notifications-backend-module-slack` 패키지를 백엔드에 추가한다.

```bash
yarn workspace backend add @backstage/plugin-notifications-backend-module-slack
```

백엔드에 Slack 프로세서를 추가한다.

```ts
// packages/backend/src/index.ts
import { createBackend } from '@backstage/plugin-notifications-backend';
const backend = createBackend();
// ...
backend.add(import('@backstage/plugin-notifications-backend-module-slack'));
```

Slack 앱에서 얻은 토큰으로 `app-config.yaml`에서 Slack 모듈을 설정한다.

```yaml
notifications:
  processors:
    slack:
      - token: xoxb-XXXXXXXXX
        broadcastChannels: # 선택. 브로드캐스트 알림을 지원하려면 넣는다.
          - C12345678
        username: 'Backstage Bot' # 선택. 기본값은 Slack 앱 이름이다.
        concurrencyLimit: 20 # 선택. 간격마다 허용하는 메시지 수. 기본값은 10이다.
        throttleInterval: 1m # 선택. ISO-8601 기간, ms 형식("1m", "30s"), HumanDuration({ minutes: 2  })을 받는다. 기본값은 1분이다
```

`slack` 배열에 인스턴스를 여러 개 추가할 수 있으므로, 둘 이상의 Slack 워크스페이스에 메시지를 보내야 하면 설정을 여러 개 둘 수 있다. 조직 전체 앱 설치(Org-Wide App installation)는 현재 지원하지 않는다.

### Slack 메시지 구조 사용자 정의

`notificationsSlackBlockKitExtensionPoint`로 직접 만든 메시지 레이아웃을 제공하면 Slack에서 알림이 보이는 모양을 사용자 정의할 수 있다.

```ts
import { createBackendModule } from '@backstage/backend-plugin-api';
import { notificationsSlackBlockKitExtensionPoint } from '@backstage/plugin-notifications-backend-module-slack';

export const notificationsSlackFormattingModule = createBackendModule({
  pluginId: 'notifications',
  moduleId: 'slack-formatting',
  register(reg) {
    reg.registerInit({
      deps: {
        slackBlockKit: notificationsSlackBlockKitExtensionPoint,
      },
      async init({ slackBlockKit }) {
        slackBlockKit.setBlockKitRenderer(payload => [
          // 사용자 정의 블록 키트 레이아웃
        ]);
      },
    });
  },
});
```

사용자 정의 렌더러를 등록하지 않으면 기본 렌더러를 사용한다.

### 브로드캐스트 채널 라우팅

브로드캐스트 알림을 보낼 위치를 더 세밀하게 제어하려면 `broadcastRoutes`로 알림의 출처나 토픽(또는 둘 다)에 따라 알림을 서로 다른 Slack 채널로 라우팅할 수 있다. 알림 유형별로 다른 채널로 보내고 싶을 때 유용하다.

```yaml
notifications:
  processors:
    slack:
      - token: xoxb-XXXXXXXXX
        # 레거시 옵션 - 일치하는 라우트가 없을 때 대체로 사용
        broadcastChannels:
          - general-notifications
        # 출처나 토픽(또는 둘 다)에 따라 브로드캐스트를 라우팅
        broadcastRoutes:
          # 가장 구체적: 출처와 토픽이 모두 일치
          - origin: plugin:catalog
            topic: alerts
            channel: catalog-alerts
          # 출처만: 이 출처의 모든 알림
          - origin: plugin:catalog
            channel: catalog-updates
          # 토픽만: 이 토픽의 모든 알림(출처 무관)
          - topic: security
            channel: security-team
          # 여러 채널: 여러 채널에 한꺼번에 전송
          - origin: external:monitoring
            channel:
              - ops-team
              - on-call-alerts
```

#### 라우트 일치 우선순위

라우트는 다음 우선순위 순서로 평가한다.

1. **출처 + 토픽 일치**(가장 구체적) - `origin`과 `topic`을 모두 지정한 라우트가 가장 먼저 일치한다.
2. **출처만 일치** - `origin`만 지정한 라우트(`topic` 없음)
3. **토픽만 일치** - `topic`만 지정한 라우트(`origin` 없음)
4. **기본 대체** - 일치하는 라우트가 없으면 `broadcastChannels`로 대체한다.

처음으로 일치한 라우트가 적용된다. 일치하는 라우트가 없고 `broadcastChannels`도 설정되어 있지 않으면 브로드캐스트 알림은 Slack으로 전송되지 않는다.

#### 설정 옵션

| 속성  | 타입                   | 설명                                                                                |
| --------- | ---------------------- | ------------------------------------------------------------------------------------------ |
| `origin`  | `string`               | 선택 사항. 일치시킬 알림 출처(예: `plugin:catalog`, `external:my-service`) |
| `topic`   | `string`               | 선택 사항. 일치시킬 알림 토픽(예: `alerts`, `updates`, `security`)          |
| `channel` | `string` or `string[]` | 필수. 전송할 Slack 채널. 채널 ID, 채널 이름, 사용자 ID를 쓸 수 있다  |

### 엔티티 요구 사항

엔티티에는 다음 어노테이션이 있어야 한다.

- `slack.com/bot-notify`

값은 [chat.postMessage](https://api.slack.com/methods/chat.postMessage)가 지원하는 모든 Slack ID일 수 있다. 예를 들어 사용자(U12345678), 채널(C12345678), 그룹, 다이렉트 메시지 채팅이 있다.

사용자의 이메일 주소나 채널 이름도 쓸 수 있지만 Slack은 ID를 권장한다.
비공개 채널과 채팅은 ID를 써야 한다.

### 옵저버빌리티

OpenTelemetry로 메트릭을 내보내는 경우 이 프로세서는 다음 카운터 메트릭을 포함한다.

- `notifications.processors.slack.sent.count` - 전송한 메시지 수
- `notifications.processors.slack.error.count` - 전송에 실패한 메시지 수
