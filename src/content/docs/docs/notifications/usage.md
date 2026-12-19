---
title: 사용법
description: 알림과 시그널을 사용하는 방법
---

::::note
이 문서는 새 Backstage 앱의 기본값인 새 프론트엔드 시스템을 기준으로 쓰였다.
Backstage 앱이 아직 기존 프론트엔드 시스템을 사용한다면
[기존 프론트엔드 시스템용 가이드](./usage--old.md)를 대신 읽는다.
::::

## 알림 백엔드

알림 백엔드 플러그인은 알림을 만들고, 로그인한 사용자별로 알림을 나열하고, 파라미터로 검색하는 API를 제공한다.

이 플러그인은 영속성을 위해 관계형 [데이터베이스](https://backstage.io/docs/getting-started/config/database)를 사용하며, 이와 관련해 따로 도입된 사항은 없다.

선택 사항인 `processors`용 추가 모듈을 제외하면 app-config에 추가 설정이 필요 없다.

## 알림 프론트엔드

알림 수신자는 User나 Group 같은 `kind`의 카탈로그 엔티티여야 한다.

그 외에는 프론트엔드 알림 플러그인에 필요한 특별한 설정이 없다.

`NotificationsSidebarItem` 컴포넌트는 프론트엔드에서 활성 왼쪽 메뉴 항목으로 쓸 수 있다. 알림 플러그인에는 아직 내장 내비게이션 항목이 없으므로, 사용자 정의 앱 모듈의 `NavContentBlueprint`로 사이드바에 직접 추가해야 한다. 설정 방법은 [시작하기](./index.md#add-notifications-sidebar-item) 가이드를 참고한다.

![알림 페이지](notificationsPage.png)

[속성](https://backstage.io/api/stable/functions/_backstage_plugin-notifications.index.NotificationsSidebarItem.html)으로 사이드바 항목을 필요에 맞게 사용자 정의할 수 있다.

읽음 상태와 저장 상태는 브로드캐스트 알림을 포함해 사용자마다 독립적이다.
알림을 읽음이나 읽지 않음으로 표시해도 저장 상태는 유지된다.
알림의 저장 상태를 바꿔도 읽음 상태는 유지된다.

## 사용법

새 알림은 백엔드 플러그인이 보내거나, 외부 서비스가 REST API로 보낼 수 있다.

## 백엔드

기술적으로 가능하더라도 백엔드 플러그인은 알림 REST API에 직접 접근하지 않아야 한다.
대신 `@backstage/plugin-notifications-node`와 통합해 새 알림을 `send`(생성)해야 한다.

이렇게 하는 이유에는 API 요청에서 인가 정보가 전파되는 점, 앞으로 유지 보수와 하위 호환성이 개선되는 점이 있다.

```ts
import { notificationService } from '@backstage/plugin-notifications-node';

export const myPlugin = createBackendPlugin({
  pluginId: 'myPlugin',
  register(env) {
    env.registerInit({
      deps: {
        // ...
        notificationService: notificationService,
      },
      async init({
        // ...
        notificationService,
      }) {
        httpRouter.use(
          await createRouter({
            // ...
            notificationService,
          }),
        );
      },
    });
  },
});
```

새 알림을 내보내려면 다음과 같이 한다.

```ts
await notificationService.send({
  recipients /* of the broadcast or entity type */,
  payload /* actual message */,
});
```

자세한 내용은 [API 문서](https://github.com/backstage/backstage/blob/master/plugins/notifications-node/report.api.md)를 참고한다.

### 외부 서비스

알림을 내보내는 주체가 Backstage 백엔드 플러그인이면 위에서 설명한 대로 `@backstage/plugin-notifications-node`를 통한 통합을 반드시 사용해야 한다.

알림을 내보내는 주체가 Backstage 외부 서비스라면 인증이 올바르게 설정되어 있다는 전제에서 API에 HTTP POST 요청을 직접 보낼 수 있다.
자세한 내용은 [서비스 간 인증 문서](https://backstage.io/docs/auth/service-to-service-auth)를 참고한다. 가장 간단한 설정 방법은 Static Tokens 절에 있다.

브로드캐스트 알림을 만드는 요청 예시는 다음과 같다.

```bash
curl -X POST https://[BACKSTAGE_BACKEND]/api/notifications -H "Content-Type: application/json" -H "Authorization: Bearer YOUR_BASE64_SHARED_KEY_TOKEN" -d '{"recipients":{"type":"broadcast"},"payload": {"title": "Title of broadcast message","link": "http://foo.com/bar","severity": "high","topic": "The topic"}}'
```

### 스캐폴더 템플릿

`@backstage/plugin-scaffolder-backend-module-notifications`를 사용하면 스캐폴더 템플릿을 실행할 때 알림을 보낼 수 있다. 모듈을 설치하려면 백엔드 플러그인에 추가한다.

```bash
yarn workspace backend add @backstage/plugin-scaffolder-backend-module-notifications
```

그런 다음 백엔드에 모듈을 추가한다.

```ts
const backend = createBackend();
// ...
backend.add(
  import('@backstage/plugin-scaffolder-backend-module-notifications'),
);
```

이제 템플릿의 단계에서 `notification:send` 액션을 사용할 수 있다.

```yaml
steps:
  - id: notify
    name: Notify
    action: notification:send
    input:
      recipients: entity
      entityRefs:
        - component:default/backstage
      title: 'Template executed'
      info: 'Your template has been executed'
      severity: 'info'
      link: https://backstage.io
```

## 시그널

알림과 함께 시그널을 사용하는 것은 선택 사항이지만, 일반적으로 사용자 경험과 성능을 높인다.

알림이 생성되면 범용 메시지 버스로 새 시그널이 발행되어 구독 중인 리스너에게 알린다.

프론트엔드는 알림 채널에서 이런 공지를 받으려고 지속적인 연결(WebSocket)을 유지한다.
갱신되거나 생성된 알림의 구체적인 내용은 알림 API에 요청해 가져와야 한다. 단, 새 알림은 성능상의 이유로 시그널에 페이로드가 포함된다.

프론트엔드 플러그인에서 알림 시그널을 구독하려면 다음과 같이 한다.

```ts
import { useSignal } from '@backstage/plugin-signals-react';

const { lastSignal } = useSignal<NotificationSignal>('notifications');

React.useEffect(() => {
  /* ... */
}, [lastSignal, notificationsApi]);
```

#### 자체 플러그인에서 시그널 사용

자체 플러그인에서 시그널을 사용하면 백엔드의 데이터를 프론트엔드로 거의 실시간으로 전달할 수 있다.

자체 프론트엔드 플러그인에서 시그널을 사용하려면 `@backstage/plugin-notifications-common`의 시그널 타입을 선택적 제네릭 타입으로 지정해 `@backstage/plugin-signals-react`의 `useSignal` 훅을 추가해야 한다.

```ts
// 백엔드에서도 같은 시그널 타입을 쓰려면 공유 공통 패키지에 두어야 한다
export type MySignalType = {
  user: string;
  data: string;
  // ....
};

const { lastSignal } = useSignal<MySignalType>('my-plugin');

useEffect(() => {
  if (lastSignal) {
    // 시그널로 원하는 작업을 수행
  }
}, [lastSignal]);
```

백엔드 플러그인에서 시그널을 보내려면 플러그인이나 모듈에 `signalsServiceRef`를 의존성으로 추가해야 한다.

```ts
import { signalsServiceRef } from '@backstage/plugin-signals-node';
export const myPlugin = createBackendPlugin({
  pluginId: 'my',
  register(env) {
    env.registerInit({
      deps: {
        httpRouter: coreServices.httpRouter,
        signals: signalsServiceRef,
      },
      async init({ httpRouter, signals }) {
        httpRouter.use(
          await createRouter({
            signals,
          }),
        );
      },
    });
  },
});
```

서비스로 시그널을 보내려면 `publish` 메서드를 사용한다.

```ts
signals.publish<MySignalType>({ user: 'user', data: 'test' });
```

## 알림 소비

프론트엔드 플러그인에서 알림을 조회하는 가장 간단한 방법은 ID로 조회하는 것이다.

```ts
import { useApi } from '@backstage/core-plugin-api';
import { notificationsApiRef } from '@backstage/plugin-notifications';

const notificationsApi = useApi(notificationsApiRef);

notificationsApi.getNotification(yourId);

// 또는 시그널과 연결해서:
notificationsApi.getNotification(lastSignal.notification_id);
```

## 메타데이터 필드

메타데이터 필드는 프로세서가 사용하도록 설계된 자유 형식 객체다.

### 잘 알려진 알림 메타데이터 필드

다음은 프로세서 사이에서 흔히 사용하며 스키마가 정의된 메타데이터 필드다.

#### backstage.io/body.markdown

```ts
# Example:
const payload = {
  title: 'Entities Require Attention',
  description: 'Entities: Service A, Service B',
  metadata: {
     'backstage.io/body.markdown': `
        # Entities
        - Service A
        - System B
     `
  }
}
```

이 메타데이터 필드의 값은 markdown 형식의 알림 메시지여야 한다. 이렇게 하면 markdown을 지원하는 프로세서에서 추가 서식 옵션을 쓸 수 있다.

### 사용법

다음은 사용자 정의 프로세서에서 `backstage.io/body.markdown` 메타데이터 필드를 사용하는 예시다.

알림을 보낼 때는 다음과 같이 한다.

```ts
notificationService.send({
  recipients: { type: 'entity', entityRef: 'group/default:team-a' },
  payload: {
    title: 'Notification',
    description: 'Description',
    metadata: {
      'backstage.io/body.markdown': `
        ### Notification
        Description
      `,
    },
  },
});
```

그러면 프로세서에서 메타데이터 필드를 알맞게 사용할 수 있다.

```ts
async postProcess(notification: Notification): Promise<void> {
  // Zod 같은 스키마로 메타데이터 필드를 파싱하기를 권장한다
  const parseResult = CustomProcessorMetadataSchema.safeParse(notification.payload.metadata ?? {});
  const metadata = parseResult.success ? parseResult.data : {};

  customNotificationSender.send({
    to: getUsers(notification.recipients),
    subject: notification.payload.title,
    markdownText: metadata['backstage.io/body.markdown'] ?? notification.payload.description,
  });
}
```
