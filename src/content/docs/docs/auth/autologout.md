---
title: 자동 로그아웃
description: Backstage에서 자동 로그아웃 기능을 설정하는 방법을 설명한다
---

이 절에서는 조직에 필요한 경우 Backstage에서 자동 로그아웃(Auto Logout) 기능을 설정하는 방법을 설명한다.

## 개요

자동 로그아웃은 Backstage에 선택적으로 추가할 수 있는 보안 기능으로, 미리 설정한 시간 동안 활동이 없으면 사용자를 자동으로 로그아웃시킨다. 특히 기기를 여럿이 함께 쓰는 환경에서 방치된 세션을 통한 무단 접근 위험을 효과적으로 줄여 준다.

자동 로그아웃 기능은 마우스 이동, 클릭, 키 입력, 탭 같은 사용자 활동을 계속 추적한다. 정해진 시간(유휴 타임아웃) 동안 활동이 감지되지 않으면 사용자 세션을 무효화하고 로그인 페이지로 리디렉션한다.
*비활성 사용자*는 Backstage 앱에서 아무 동작도 하지 않거나, 로그인은 되어 있지만 브라우저에 Backstage 탭이 하나도 열려 있지 않은 사용자다.

이 기능은 일정 시간 활동이 없으면 자동 로그아웃을 요구하는 조직 내부 정책을 애플리케이션이 따라야 할 때 특히 유용하다.

실제 모습은 다음과 같다.

![자동 로그아웃 미리 보기](../assets/auth/autologout-preview.png)

## 빠른 시작

자동 로그아웃을 활성화하고 설정하려면 Backstage 인스턴스의 진입점인 `App.tsx`에 `<AutoLogout>` 컴포넌트를 추가해야 한다.

추가하는 방법은 다음과 같다.

```tsx
import { AutoLogout } from '@backstage/core-components';

// ... App.tsx 내용

export default app.createRoot(
  <>
    // ...
    <AutoLogout />
    <AppRouter>
      <Root>{routes}</Root>
    </AppRouter>
    // ...
  </>,
);
```

## 설정

`<AutoLogout>`에서 제공하는 속성을 조정해 자동 로그아웃 설정을 더 세밀하게 바꿀 수 있다.

```tsx
<AutoLogout
  idleTimeoutMinutes={30}
  useWorkerTimers={false}
  logoutIfDisconnected={false}
/>
```

인프라에 배포한 Backstage 인스턴스마다 설정을 다르게 하고 싶다면, 대신 `app-config`에 설정 속성을 넣을 수 있다.

```yaml
auth:
  autologout:
    enabled: true
```

`app-config`에 설정한 속성이 `<AutoLogout/>` React 컴포넌트에 넘긴 props보다 우선한다는 점을 기억한다.
사용할 수 있는 설정은 다음과 같다.

| 설정 키 | 컴포넌트 속성 | 설명 | 허용 값 | 기본값 |
| --- | --- | --- | --- | --- |
| `auth.autologout.enabled` | `enabled` | 자동 로그아웃 기능을 켜거나 끈다. | `true`/`false` | 기본적으로 활성화(`true`) |
| `auth.autologout.idleTimeoutMinutes` | `idleTimeoutMinutes` | 사용자를 로그아웃시키기까지의 유휴 시간(분)을 설정한다. | `>= 0.5`분 | `0.5` |
| `auth.autologout.promptBeforeIdleSeconds` | `promptBeforeIdleSeconds` | 유휴 상태가 되기 몇 초 전에 프롬프트를 표시할지 정한다. 0이면 프롬프트를 표시하지 않는다. `idleTimeoutMinutes` 값보다 작아야 한다. | `>= 0`초 | `10` |
| `auth.autologout.useWorkerTimers` | `useWorkerTimers` | 메인 스레드 타이머 대신 Node의 워커 스레드 타이머를 사용할지 정한다. 브라우저가 자동 로그아웃에 쓰이는 타이머처럼 비활성 탭의 타이머를 종료하는 경우에 도움이 된다. 브라우저 호환성 문제가 있으면 false로 설정해 본다. | `true`/`false` | `true` |
| `auth.autologout.logoutIfDisconnected` | `logoutIfDisconnected` | 연결이 끊긴 사용자의 자동 로그아웃을 켜거나 끈다. 연결이 끊긴 사용자는 로그인은 되어 있지만 브라우저에 활성 Backstage 탭이 하나도 열려 있지 않은 사용자다. 켜면 이런 사용자는 `idleTimeoutMinutes`가 지나면 자동으로 로그아웃된다. | `true`/`false` | `true` |
