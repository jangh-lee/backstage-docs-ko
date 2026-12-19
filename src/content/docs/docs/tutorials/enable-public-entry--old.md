---
title: 공개 진입점 활성화(기존 프론트엔드 시스템)
description: 공개 Backstage 앱 번들과 보호된 Backstage 앱 번들을 시험해 보는 가이드
---

::::note
이 문서는 기존 프론트엔드 시스템을 쓰는 Backstage 앱을 위한 것이다. 앱이 새 프론트엔드 시스템을 쓴다면 [현재 가이드](./enable-public-entry.md)를 읽는다.
::::

# 공개 진입점 활성화(실험적 기능)

이 튜토리얼에서는 메인 Backstage 앱 번들에 인증된 사용자만 접근하도록 제한하는 방법을 설명한다.

보호된 번들 기능은 앞으로 개발을 거치며 다듬어질 예정이다. 현재 동작 방식을 간단히 설명하면 다음과 같다.

Backstage 앱 번들은 두 개의 코드 진입점으로 나뉜다.

- 로그인 페이지를 담은 공개 진입점
- 로그인한 뒤에 보이는 화면의 코드를 담은 보호된 메인 진입점

이렇게 하면 Backstage의 CLI와 백엔드가 공개 진입점을 감지해 인증되지 않은 사용자에게 제공하고, 보호된 메인 진입점은 인증된 사용자에게만 제공한다.

## 요구 사항

- 앱을 `app-backend` 플러그인으로 서비스해야 한다. 그렇지 않으면 동작하지 않는다.
- 또한 `backstage-cli`로 Backstage 앱을 빌드하고 서비스하는 경우에만 동작한다.

## 단계별 안내

1. 앱의 `src` 폴더에 `index-public-experimental.tsx`를 만든다.
   :::note
   파일 이름은 관례이므로 현재는 설정할 수 없다.
   :::

2. 이 파일은 애플리케이션의 공개 진입점이며, 인증되지 않은 사용자에게 보여 줄 내용만 담아야 한다.

   ```tsx title="in packages/app/src/index-public-experimental.tsx"
   import ReactDOM from 'react-dom/client';
   import { createApp } from '@backstage/app-defaults';
   import { AppRouter } from '@backstage/core-app-api';
   import {
     AlertDisplay,
     OAuthRequestDialog,
     SignInPage,
   } from '@backstage/core-components';
   import {
     configApiRef,
     discoveryApiRef,
     createApiFactory,
   } from '@backstage/core-plugin-api';
   import { CookieAuthRedirect } from '@backstage/plugin-auth-react';

   // 로그인 페이지에 필요한 것만 설정한다는 점에 유의한다.
   const app = createApp({
     // 로그인 페이지가 의존하는 사용자 정의 API가 있다면 여기에 추가해야 한다.
     apis: [],
     components: {
       SignInPage: props => {
         return (
           <SignInPage
             {...props}
             providers={['guest']}
             title="Select a sign-in method"
           />
         );
       },
     },
   });

   const App = app.createRoot(
     <>
       <AlertDisplay transientTimeoutMs={2500} />
       <OAuthRequestDialog />
       <AppRouter>
         {/* 이 컴포넌트는 같은 URL을 유지한 채 인증된 상태로 메인 앱으로 리디렉션한다. */}
         <CookieAuthRedirect />
       </AppRouter>
     </>,
   );

   ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
   ```

   :::note
   프론트엔드가 쿠키 갱신을 자동으로 처리하므로 신경 쓰지 않아도 된다.
   :::

3. 로컬에서 모든 것이 동작하는지 확인한다. 프로젝트 루트 폴더에서 다음 명령을 실행해 앱을 빌드하고 백엔드를 시작한다.

   ```sh
   # 앱 패키지 빌드
   yarn workspace app start
   # 백엔드 API 시작
   yarn start-backend
   ```

4. <http://localhost:7007>에 접속해 공개 앱을 확인하고, _index.html_ 응답에 최소한의 애플리케이션만 들어 있는지 검증한다.
   :::note
   일반적인 앱 서비스에서는 인증 없이도 항상 보호된 앱을 제공한다.
   :::

5. 마지막으로 로그인하면 메인 앱 홈 페이지로 리디렉션된다. 페이지를 검사해 보면 리디렉션 후 앱 백엔드에서 보호된 번들을 제공했음을 알 수 있다.

이것으로 끝이다!

## 공개 설정 제한

인증되지 않은 사용자에게 노출되는 설정을 제한하려면 설정 가이드의 [공개 설정 제한](../conf/writing.md#restricting-public-configuration)을 참고한다. 이 설정 옵션은 기존 프론트엔드 시스템을 쓰는 앱에도 적용된다.
