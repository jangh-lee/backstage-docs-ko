---
title: 시작하기 (기존 프론트엔드 시스템)
description: 알림과 시그널을 시작하는 방법
---

::::note
이 문서는 아직 기존 프론트엔드 시스템을 쓰는 Backstage 앱을 위한 것이다. 앱이 새 프론트엔드 시스템을 쓴다면 [현재 가이드](./index.md)를 읽는다.
::::

Backstage 알림 시스템은 플러그인과 외부 서비스가 Backstage 사용자에게 알림을 보내는 방법을 제공한다.
이 알림은 Backstage 프론트엔드 UI의 전용 페이지에 표시되며, 특정 시나리오에서는 프론트엔드 플러그인이 표시하기도 한다.
플러그인 안에 구현한 "프로세서"를 통해 이메일 같은 외부 채널로 알림을 보낼 수도 있다.

시그널 플러그인으로 알림을 선택적으로 확장할 수 있다. 시그널 플러그인은 푸시 방식을 제공해 사용자가 알림을 즉시 받도록 한다.

### Backstage를 최신 버전으로 업그레이드하기

Backstage 버전에 알림과 시그널 관련 최신 기능이 모두 포함되도록 최신 버전으로 업그레이드하는 것이 중요하다. [Backstage upgrade helper](https://backstage.github.io/upgrade-helper/)를 쓰면 업그레이드할 때 필요한 변경을 빠뜨리지 않는 데 도움이 된다.

## 알림 소개

알림은 개별 사용자나 그룹에 보내는 메시지이다. 어떤 형태의 프로세스 간 통신에도 쓰도록 만든 것이 아니다.

알림에는 기본 유형이 두 가지 있다.

- **브로드캐스트**: Backstage의 모든 사용자에게 보내는 메시지.
- **엔티티**: User나 Group 같은, 목록으로 지정한 엔티티에 전달하는 메시지.

유스케이스 예시:

- 시스템 전체 공지 또는 경보
- 컴포넌트 소유자에게 보내는 알림. 예: 빌드 실패, 배포 성공, 새 취약점
- 개인에게 보내는 알림. 예: 구독한 항목의 업데이트, 새 필수 교육 과정
- 카탈로그의 특정 엔티티와 관련된 알림. 알림이 엔티티와 그 엔티티를 소유한 팀에 모두 적용될 수 있다.

## 설치

:::note

Backstage `1.42.0` 릴리스부터 알림과 시그널은 기본 `@backstage/create-app` 인스턴스에 포함되어 설치되므로 여기에 나온 설치 단계를 따를 필요가 없다. 다만 알림 설정을 관리할 수 있도록 [사용자 설정에 알림 탭](#user-specific-notification-settings)을 추가하는 것은 예외이다.

:::

다음 절에서 Backstage 알림 시스템의 각 부분을 설치하는 방법을 안내한다.

### 알림 백엔드 추가하기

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

### 알림 프론트엔드 추가하기

먼저 프론트엔드 패키지를 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/app add @backstage/plugin-notifications
```

알림 메인 메뉴를 추가하려면 다음을 추가한다.

```tsx title="packages/app/src/components/Root/Root.tsx"
import { NotificationsSidebarItem } from '@backstage/plugin-notifications';

<SidebarPage>
  <Sidebar>
    <SidebarGroup>
      // ...
      <NotificationsSidebarItem />
    </SidebarGroup>
  </Sidebar>
</SidebarPage>;
```

알림 라우트도 추가한다.

```tsx title="packages/app/src/App.tsx"
import { NotificationsPage } from '@backstage/plugin-notifications';

<FlatRoutes>
  // ...
  <Route path="/notifications" element={<NotificationsPage />} />
</FlatRoutes>;
```

### 선택: 시그널 추가하기

시그널은 선택 사항이지만 사용자 경험을 개선한다.

#### 선택: 시그널 백엔드 추가하기

먼저 백엔드 패키지를 추가해 백엔드에 시그널을 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-signals-backend
```

그런 다음 시그널 플러그인을 백엔드에 추가한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
// ...
backend.add(import('@backstage/plugin-signals-backend'));
```

#### 선택: 시그널 프론트엔드

먼저 프론트엔드 패키지를 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/app add @backstage/plugin-signals
```

플러그인을 설치하려면 앱 루트에 `SignalsDisplay`를 추가한다.

```tsx title="packages/app/src/App.tsx"
import { SignalsDisplay } from '@backstage/plugin-signals';

export default app.createRoot(
  <>
    <AlertDisplay transientTimeoutMs={2500} />
    <OAuthRequestDialog />
    {/* highlight-add-next-line */}
    <SignalsDisplay />
    <AppRouter>
      <VisitListener />
      <Root>{routes}</Root>
    </AppRouter>
  </>,
);
```

시그널 플러그인이 올바르게 설정되어 있으면 알림 플러그인이 이를 자동으로 찾아 사용한다.

<a id="user-specific-notification-settings"></a>

### 사용자별 알림 설정

알림 플러그인은 사용자가 알림 설정을 직접 관리하는 방법을 제공한다. 이를 사용하려면 프론트엔드에 `UserNotificationSettingsCard`를 추가해야 한다.

```tsx title="packages/app/src/App.tsx"
<Route path="/settings" element={<UserSettingsPage />}>
  <SettingsLayout.Route path="/notifications" title="Notifications">
    <UserNotificationSettingsCard
      originNames={{ 'plugin:scaffolder': 'Scaffolder' }}
    />
  </SettingsLayout.Route>
</Route>
```

![알림 설정](notificationSettings.png)

키는 origin, 값은 UI에 표시할 이름인 객체를 전달하면 UI에 표시되는 origin 이름을 바꿀 수 있다.

알림 프로세서마다 설정 페이지에 별도 행이 생기며, 사용자는 그 행에서 해당 프로세서의 알림을 켜거나 끌 수 있다.

### 기본 알림 설정

`app-config.yaml` 파일에서 모든 사용자의 기본 알림 설정을 지정할 수 있다. 이렇게 하면 특정 채널이나 origin을 기본으로 끄는 등 알림 기본 설정을 전역으로 지정해, 옵트아웃 대신 옵트인 전략을 쓸 수 있다.

#### 채널 수준 기본값

채널 전체의 기본 활성화 상태를 설정할 수 있다. `false`로 설정하면 해당 채널은 옵트인 전략을 쓴다. 사용자가 명시적으로 켜거나 특정 origin에 켜지 않는 한 알림이 기본으로 꺼진다.

```yaml
notifications:
  defaultSettings:
    channels:
      - id: 'Web'
        enabled: false # 옵트인 방식: 채널이 기본으로 꺼져 있다
      - id: 'Email'
        enabled: true # 옵트아웃 방식: 채널이 기본으로 켜져 있다(기본 동작)
```

#### Origin 수준 기본값

채널 안의 특정 origin의 기본값도 설정할 수 있다.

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

더 세밀하게 제어하려면 origin 안의 특정 토픽의 기본값을 설정할 수 있다.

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

**참고:** 채널의 `enabled` 플래그를 설정하지 않으면 하위 호환을 위해 기본값 `true`가 된다. 채널을 `enabled: false`로 설정하면, 명시적으로 켜지 않은 한 그 채널의 모든 origin이 기본으로 꺼진다.

### 알림 자동 정리

데이터베이스가 무한정 커지는 것을 막고 사용자 인터페이스를 깔끔하게 유지하기 위해 알림은 일정 기간이 지나면 자동으로 삭제된다. 기본 보존 기간은 1년이며, 그보다 오래된 알림은 자동으로 삭제된다.

보존 기간은 `app-config.yaml` 파일의 `notifications.retention`으로 설정할 수 있다.

```yaml
notifications:
  retention: 1y
```

보존 기간을 false로 설정하면 알림이 자동으로 삭제되지 않는다.

## 스캐폴더 액션

:::note

Backstage `1.42.0` 릴리스부터 알림 스캐폴더 액션은 기본 `@backstage/create-app` 인스턴스에 포함되어 설치되므로 여기에 나온 설치 단계를 따를 필요가 없다. [기본 예시](#basic-example)로 바로 넘어가도 된다.

:::

소프트웨어 템플릿의 일부로 알림을 보낼 때 쓸 수 있는 스캐폴더 액션도 있다.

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

소프트웨어 템플릿에서 사용하는 예시는 다음과 같다. 더 자세한 내용과 예시는 Backstage 인스턴스의 "Installed actions" 화면에서 확인할 수 있다.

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

알림과 시그널 플러그인의 소스:

- [notifications](https://github.com/backstage/backstage/blob/master/plugins/notifications)
- [notifications-backend](https://github.com/backstage/backstage/blob/master/plugins/notifications-backend)
- [notifications-common](https://github.com/backstage/backstage/blob/master/plugins/notifications-common)
- [notifications-node](https://github.com/backstage/backstage/blob/master/plugins/notifications-node)
- [signals-backend](https://github.com/backstage/backstage/blob/master/plugins/signals-backend)
- [signals](https://github.com/backstage/backstage/blob/master/plugins/signals)
- [signals-node](https://github.com/backstage/backstage/blob/master/plugins/signals-node)
- [signals-react](https://github.com/backstage/backstage/blob/master/plugins/signals-react)
