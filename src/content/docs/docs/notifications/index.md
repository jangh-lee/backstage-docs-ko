---
title: 시작하기
description: 알림과 시그널을 시작하는 방법
---

::::note
이 문서는 새 Backstage 앱의 기본값인 새 프론트엔드 시스템을 기준으로 쓰였다.
Backstage 앱이 아직 기존 프론트엔드 시스템을 사용한다면
[기존 프론트엔드 시스템용 가이드](./index--old.md)를 대신 읽는다.
::::

Backstage 알림 시스템은 플러그인과 외부 서비스가 Backstage 사용자에게 알림을 보내는 방법을 제공한다.
이 알림은 Backstage 프론트엔드 UI의 전용 페이지에 표시되거나, 특정 시나리오에 따라 프론트엔드 플러그인이 표시한다.
또한 플러그인 안에 구현한 "프로세서"를 통해 이메일 같은 외부 채널로 알림을 보낼 수도 있다.

시그널 플러그인으로 알림을 선택적으로 확장할 수 있다. 시그널 플러그인은 푸시 메커니즘을 제공해 사용자가 알림을 즉시 받도록 한다.

### 최신 버전의 Backstage로 업그레이드

사용 중인 Backstage 버전에 알림과 시그널 관련 최신 기능이 모두 있도록 최신 버전으로 업그레이드하는 것이 중요하다. [Backstage 업그레이드 도우미](https://backstage.github.io/upgrade-helper/)는 업그레이드할 때 필요한 변경을 빠짐없이 했는지 확인하는 데 아주 유용한 도구다.

<a id="about-notifications"></a>

## 알림 소개

알림은 개별 사용자나 그룹에 보내는 메시지다.
어떤 형태의 프로세스 간 통신 용도로도 쓰지 않는다.

알림에는 두 가지 기본 유형이 있다.

- **브로드캐스트**: Backstage의 모든 사용자에게 보내는 메시지.
- **엔티티**: User나 Group처럼 지정한 특정 엔티티에 전달하는 메시지.

유스케이스는 다음과 같다.

- 시스템 전체 공지나 경고
- 컴포넌트 소유자에게 보내는 알림. 예: 빌드 실패, 배포 성공, 새 취약점
- 개인에게 보내는 알림. 예: 구독한 항목의 업데이트, 새로 필수가 된 교육 과정
- 카탈로그의 특정 엔티티와 관련된 알림: 알림이 엔티티와 그 소유 팀에 적용될 수 있다.

## 설치

:::note

Backstage `1.42.0` 릴리스부터 알림과 시그널은 기본 `@backstage/create-app` 인스턴스에 포함되어 설치되므로, 여기에 설명한 설치 단계를 따를 필요가 없다. 유일한 예외는 [알림 사이드바 항목](#add-notifications-sidebar-item)을 추가하는 것과, 선택 사항인 [사용자 설정의 알림 탭](#user-specific-notification-settings)이다.

:::

다음 절에서는 Backstage 알림 시스템의 각 부분을 설치하는 방법을 안내한다.

### 알림 백엔드 추가

먼저 백엔드 패키지를 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-notifications-backend
```

그런 다음 백엔드에 추가한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
// ...
backend.add(import('@backstage/plugin-notifications-backend'));
```

### 알림 프론트엔드 추가

먼저 프론트엔드 패키지를 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/app add @backstage/plugin-notifications
```

설치하면 알림 플러그인은 기본 기능 디스커버리를 통해 앱에서 자동으로 사용할 수 있다. 이 플러그인은 `/notifications`의 알림 페이지와 알림 API를 제공한다. 자세한 내용과 다른 설치 방법은 [플러그인 설치](../frontend-system/building-apps/05-installing-plugins.md)를 참고한다.

<a id="add-notifications-sidebar-item"></a>

### 알림 사이드바 항목 추가

알림 플러그인에는 아직 내장 내비게이션 항목이 없으므로 `NotificationsSidebarItem` 컴포넌트를 사이드바에 직접 추가해야 한다. `NavContentBlueprint`로 사용자 정의 사이드바를 만들었다면 그곳에 컴포넌트를 추가한다.

```tsx
import { NotificationsSidebarItem } from '@backstage/plugin-notifications';

// NavContentBlueprint 컴포넌트 안에서:
<Sidebar>
  <SidebarGroup label="Menu" icon={<MenuIcon />}>
    {/* ... other items ... */}
  </SidebarGroup>
  <SidebarGroup label="Settings" icon={<SettingsIcon />} to="/settings">
    <NotificationsSidebarItem />
  </SidebarGroup>
</Sidebar>;
```

### 선택 사항: 시그널 추가

시그널 사용은 선택 사항이지만, 실시간 푸시 업데이트를 제공해 사용자 경험을 개선한다.

#### 선택 사항: 시그널 백엔드 추가

먼저 백엔드 패키지를 추가해 백엔드에 시그널을 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-signals-backend
```

그런 다음 백엔드에 시그널 플러그인을 추가한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
// ...
backend.add(import('@backstage/plugin-signals-backend'));
```

#### 선택 사항: 시그널 프론트엔드

먼저 프론트엔드 패키지를 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/app add @backstage/plugin-signals
```

설치하면 시그널 플러그인은 기본 기능 디스커버리를 통해 앱에서 자동으로 사용할 수 있다. 추가 설정은 필요 없다. 시그널 플러그인이 올바르게 설정되어 있으면 알림 플러그인이 이를 자동으로 찾아 사용한다.

<a id="user-specific-notification-settings"></a>

### 사용자별 알림 설정

알림 플러그인은 사용자가 자신의 알림 설정을 관리하는 방법을 제공한다. 이를 활성화하려면 `SubPageBlueprint`로 user-settings 플러그인에 설정 탭을 추가하는 프론트엔드 모듈을 만든다.

```tsx title="packages/app/src/modules/NotificationSettingsPage.tsx"
import { Content } from '@backstage/core-components';
import { UserNotificationSettingsCard } from '@backstage/plugin-notifications';

export function NotificationSettingsPage() {
  return (
    <Content>
      <UserNotificationSettingsCard
        originNames={{ 'plugin:scaffolder': 'Scaffolder' }}
      />
    </Content>
  );
}
```

```tsx title="packages/app/src/modules/notificationSettings.tsx"
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { SubPageBlueprint } from '@backstage/frontend-plugin-api';

export const notificationSettingsModule = createFrontendModule({
  pluginId: 'user-settings',
  extensions: [
    SubPageBlueprint.make({
      name: 'notifications',
      params: {
        path: 'notifications',
        title: 'Notifications',
        loader: () =>
          import('./NotificationSettingsPage').then(m => (
            <m.NotificationSettingsPage />
          )),
      },
    }),
  ],
});
```

그런 다음 `createApp`의 features 배열에 추가해 앱에 모듈을 설치한다. 앱이 기본 기능 디스커버리를 쓰도록 설정되어 있다면 그 방식으로도 설치할 수 있다.

![알림 설정](notificationSettings.png)

키가 출처(origin)이고 값이 UI에 표시할 이름인 객체를 전달하면 UI에 표시되는 출처 이름을 사용자 정의할 수 있다.

각 알림 프로세서는 설정 페이지에 자신만의 행을 갖고, 사용자는 그 행에서 해당 프로세서의 알림을 켜거나 끌 수 있다.

### 기본 알림 설정

`app-config.yaml` 파일에서 모든 사용자의 기본 알림 설정을 지정할 수 있다. 이렇게 하면 특정 채널이나 출처를 기본으로 비활성화하는 등 알림 환경설정을 전역으로 지정할 수 있고, 옵트아웃 대신 옵트인 전략을 구현할 수 있다.

#### 채널 수준 기본값

채널 전체의 기본 활성화 상태를 지정할 수 있다. `false`로 지정하면 해당 채널은 옵트인 전략을 사용한다. 즉 사용자가 명시적으로 활성화하거나 특정 출처를 활성화하지 않는 한 알림이 기본으로 비활성화된다.

```yaml
notifications:
  defaultSettings:
    channels:
      - id: 'Web'
        enabled: false # 옵트인 방식: 채널이 기본으로 꺼져 있다
      - id: 'Email'
        enabled: true # 옵트아웃 방식: 채널이 기본으로 켜져 있다(기본 동작)
```

#### 출처 수준 기본값

채널 안의 특정 출처의 기본값도 지정할 수 있다.

```yaml
notifications:
  defaultSettings:
    channels:
      - id: 'Web'
        enabled: true # 채널이 기본으로 켜져 있다
        origins:
          - id: 'plugin:scaffolder'
            enabled: false # 스캐폴더 알림은 기본으로 끈다
          - id: 'plugin:catalog'
            enabled: true # 카탈로그 알림은 기본으로 켠다
```

#### 토픽 수준 기본값

더 세밀하게 제어하려면 출처 안의 특정 토픽의 기본값을 지정할 수 있다.

```yaml
notifications:
  defaultSettings:
    channels:
      - id: 'Email'
        enabled: false # 이메일은 기본으로 옵트인이다
        origins:
          - id: 'plugin:catalog'
            enabled: true # 단, 카탈로그 알림은 켠다
            topics:
              - id: 'entity:validation:error'
                enabled: false # 검증 오류는 제외한다
```

**참고:** 채널의 `enabled` 플래그를 지정하지 않으면 하위 호환성을 위해 기본값이 `true`다. 채널을 `enabled: false`로 지정하면 명시적으로 활성화하지 않는 한 그 채널 안의 모든 출처가 기본으로 비활성화된다.

### 알림 자동 정리

데이터베이스가 무한정 커지는 것을 막고 사용자 인터페이스를 깔끔하게 유지하려고, 알림은 일정 기간이 지나면 자동으로 삭제된다. 기본 보존 기간은 1년이며, 그보다 오래된 알림은 자동으로 삭제된다.

보존 기간은 `app-config.yaml` 파일의 `notifications.retention`으로 설정할 수 있다.

```yaml
notifications:
  retention: 1y
```

보존 기간을 false로 설정하면 알림이 자동으로 삭제되지 않는다.

## 감사 이벤트

서비스가 `POST /api/notifications/notifications`나 사용 중단된 별칭인
`POST /api/notifications`로 알림을 보내면 알림 백엔드는 `medium` 심각도의
`notification-create` 감사 이벤트를 발생시킨다. 이 이벤트의 메타데이터에는
`actionType: create`가 들어 있다. 알림을 보낸 서비스는 `actor.actorId`에 기록된다.

요청이 성공하면 이벤트에 다음 메타데이터 필드가 포함된다.

| 필드 | 설명 |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `recipientType` | `entity` 또는 `broadcast`. |
| `entityRefs` | 엔티티 알림용으로 요청된 엔티티 참조. 알림 프로세서가 요청을 수정한 뒤의 값이다. |
| `excludedEntityRefs` | 엔티티 알림에 제외할 엔티티 참조를 지정한 경우 그 참조. |
| `recipientCount` | 요청된 엔티티 참조를 해석한 뒤, 엔티티 알림을 받는 서로 다른 사용자의 수. |
| `notificationCount` | 생성된 Web 알림의 수. 사용자가 해당 출처나 토픽의 Web 알림을 껐다면 `recipientCount`보다 적을 수 있다. |
| `notificationId` | 브로드캐스트 알림의 ID. 브로드캐스트에만 있다. |

요청이 실패하면 이 필드 대신 `failed` 상태와 오류가 이벤트에 기록된다.

이벤트에는 사용자별 알림 ID나 해석된 사용자 참조가 포함되지 않는다.
백엔드 로그에 표시되는 감사 이벤트를 바꾸려면
[감사 서비스 문서](../backend-system/core-services/auditor.md#severity-levels-and-default-mappings)에 설명된 대로
`backend.auditor.severityLogLevelMappings`를 설정한다.

## 스캐폴더 액션

:::note

Backstage `1.42.0` 릴리스부터 알림 스캐폴더 액션은 기본 `@backstage/create-app` 인스턴스에 포함되어 설치되므로, 여기에 설명한 설치 단계를 따를 필요가 없다. [기본 예시](#basic-example)로 바로 넘어가도 된다.

:::

소프트웨어 템플릿의 일부로 알림을 보낼 때 쓸 수 있는 스캐폴더(Scaffolder) 액션도 있다.

먼저 백엔드 패키지를 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-scaffolder-backend-module-notifications
```

그런 다음 백엔드에 추가한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
// ...
backend.add(
  import('@backstage/plugin-scaffolder-backend-module-notifications'),
);
```

<a id="basic-example"></a>

### 기본 예시

소프트웨어 템플릿에서 사용하는 예시는 다음과 같다. 자세한 내용과 더 많은 예시는 Backstage 인스턴스의 "Installed actions" 화면에서 볼 수 있다.

```yaml title="template.yaml"
steps:
  - id: notify
    name: Notify
    action: notification:send
    input:
      recipients: entity
      entityRefs:
        - user:default/guest
      title: 'Template executed'
      info: 'Your template has been executed'
      severity: 'normal'
```

위 예시는 게스트 사용자(`user:default/guest`)에게 알림을 보낸다.

## 추가 정보

알림을 보내는 백엔드 플러그인의 예시는 [`@backstage/plugin-scaffolder-backend-module-notifications` 패키지](https://github.com/backstage/backstage/tree/master/plugins/scaffolder-backend-module-notifications)에서 볼 수 있다.

알림 및 시그널 플러그인의 소스는 다음과 같다.

- [notifications](https://github.com/backstage/backstage/blob/master/plugins/notifications)
- [notifications-backend](https://github.com/backstage/backstage/blob/master/plugins/notifications-backend)
- [notifications-common](https://github.com/backstage/backstage/blob/master/plugins/notifications-common)
- [notifications-node](https://github.com/backstage/backstage/blob/master/plugins/notifications-node)
- [signals-backend](https://github.com/backstage/backstage/blob/master/plugins/signals-backend)
- [signals](https://github.com/backstage/backstage/blob/master/plugins/signals)
- [signals-node](https://github.com/backstage/backstage/blob/master/plugins/signals-node)
- [signals-react](https://github.com/backstage/backstage/blob/master/plugins/signals-react)
