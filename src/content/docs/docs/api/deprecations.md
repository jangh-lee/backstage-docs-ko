---
title: 사용 중단 목록
description: 현재와 과거의 사용 중단(deprecated) 항목 목록
---

## 소개

이 페이지에는 Backstage 곳곳의 사용 중단(deprecated) 항목 중 일부에 대한
확장 문서가 담겨 있다. 사용 중단은 대부분 변경 로그 공지와 콘솔 경고로만
알리므로 전체 목록은 아니다. 여기 나열한 항목은 콘솔 메시지에 담을 수 있는
것보다 조금 더 안내가 필요한 것들이다.

### 앱 테마

`Released 2021-11-12 in @backstage/core-plugin-api v0.1.13`

사용할 수 있는 테마 종류와 테마 적용 방식에 유연성을 더하기 위해
`AppTheme` 타입의 `theme` 속성을 사용 중단하고 `Provider` 속성으로
대체한다. `Provider` 속성은 해당 테마가 활성화될 때마다 앱의 루트에
마운트되는 React 컴포넌트다. 이로써 Material UI와의 강한 결합이 사라져
다른 종류의 테마를 쓸 수 있게 되고, 하드코딩된 `<CssBaseline>` 사용도
없어진다.

기존 테마를 마이그레이션하려면 `theme` 속성을 제거하고 새 `Provider`
컴포넌트로 옮긴다. 이때 Material UI의 `ThemeProvider`로 새 테마를 제공하고
`<CssBaseline>`도 함께 사용한다. 예를 들어 현재 다음과 같은 테마는

```tsx
const darkTheme = {
  id: 'dark',
  title: 'Dark Theme',
  variant: 'dark',
  icon: <DarkIcon />,
  theme: darkTheme,
};
```

다음과 같이 마이그레이션한다.

```tsx
const darkTheme = {
  id: 'dark',
  title: 'Dark Theme',
  variant: 'dark',
  icon: <DarkIcon />,
  Provider: ({ children }) => (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline>{children}</CssBaseline>
    </ThemeProvider>
  ),
};
```

기존 `AppTheme` 타입은 여전히 `theme` 속성을 설정해야 한다는 점에
유의한다. 이 타입은 `AppThemeApi`에서 사용하는 타입이라 `theme`을 선택
속성으로 바꾸면 호환성을 깨는 변경이 되기 때문이다. 따라서 현재
`AppTheme`을 중간 타입으로 써서 `createApp`에 넘길 테마를 구성하고 있다면,
테마를 `createApp`에 더 직접적으로 넘기는 등의 방법으로 이 문제를 피해야 한다.

### 범용 인증 API 참조

`Released 2021-12-16 in @backstage/core-plugin-api v0.3.1`

`@backstage/core-plugin-api`에는 너무 범용적이어서 쓸모가 없는 인증 유틸리티
API 참조가 네 개 있었다. 해당 API는 `auth0AuthApiRef`, `oauth2ApiRef`,
`oidcAuthApiRef`, `samlAuthApiRef`다. 이 API의 문제는 뒤에 있는 인증
프로바이더가 무엇인지에 대한 실제 계약이 없다는 점이었다. 그래서 오픈 소스
플러그인에서 이 프로바이더를 의미 있게 사용하기가 사실상 불가능했다. 이
유틸리티 API 참조를 헬퍼로만 남겨 두고 싶지도 않았기에, 제거하고 통합하는
쪽에서 자기 인증 프로바이더에 더 특화된 API를 직접 정의하게 했다.
이는 모든 인증 프로바이더를 통합해 프론트엔드 구현을 따로 두지 않겠다는
장기 목표와도 맞닿아 있다.

현재 앱에서 로그인이나 접근 위임에 이 API 참조 중 하나를 쓰고 있다면,
자체 사용자 정의 API로 마이그레이션하기 위해 몇 단계를 거쳐야 한다.

먼저 새 유틸리티 API 참조를 정의한다. API를 로그인에만 쓴다면 정의를
`packages/app/src/apis.ts`에 두면 된다. 하지만 플러그인 안에서 인증 API에
접근해야 한다면 공통 패키지에서 내보내야 한다. 아직 공통 패키지가 없다면
`@internal/apis`를 만들어 거기서 API 참조를 내보내기를 권장한다.

```ts
// 로그인에는 `ProfileInfoApi & BackstageIdentityApi & SessionApi`가 필요하다
// `OAuthApi & OpenIdConnectApi`는 해당하는 경우에만 포함한다
export const acmeAuthApiRef: ApiRef<
  OAuthApi &
    OpenIdConnectApi &
    ProfileInfoApi &
    BackstageIdentityApi &
    SessionApi
> = createApiRef({
  id: 'internal.auth.acme',
});
```

다음으로 `packages/app/src/apis.ts` 안에서 API를 연결한다. 방법은 어떤
API를 대체하느냐에 따라 다르다. 예를 들어 `oauth2ApiRef`를 대체한다면
팩토리는 다음과 같은 모습이 된다.

```ts
// oauth2
createApiFactory({
  api: acmeAuthApiRef,
  deps: {
    discoveryApi: discoveryApiRef,
    oauthRequestApi: oauthRequestApiRef,
    configApi: configApiRef,
  },
  factory: ({ discoveryApi, oauthRequestApi, configApi }) =>
    OAuth2.create({
      discoveryApi,
      oauthRequestApi,
      environment: configApi.getOptionalString('auth.environment'),
    }),
});
```

아래는 프로바이더별 팩토리 구현이다. 이전에 쓰던 API 참조에 따라 필요한
코드를 팩토리 메서드에 복사한다.

```ts
// samlAuthApiRef
SamlAuth.create({
  discoveryApi,
  environment: configApi.getOptionalString('auth.environment'),
});

// oidcAuthApiRef
OAuth2.create({
  discoveryApi,
  oauthRequestApi,
  provider: {
    id: 'oidc',
    title: 'Your Identity Provider',
    icon: () => null,
  },
  environment: configApi.getOptionalString('auth.environment'),
});

// auth0AuthApiRef
OAuth2.create({
  discoveryApi,
  oauthRequestApi,
  provider: {
    id: 'auth0',
    title: 'Auth0',
    icon: () => null,
  },
  defaultScopes: ['openid', 'email', 'profile'],
  environment: configApi.getOptionalString('auth.environment'),
});
```

마지막으로 프로바이더가 설정 메뉴에 나타나게 하려면
`packages/app/src/App.tsx`의 설정 라우트를 수정해 `acmeAuthApiRef`를
`UserSettingsPage`에 넘겨야 한다. 이렇게 하면 기존 프로바이더 항목이 모두
대체되므로, 사용하던 기본 항목이 있다면
[DefaultProviderSettings](https://github.com/backstage/backstage/blob/a3ec122170e0205fd3f9c307b98b1c5e4f55bf5f/plugins/user-settings/src/components/AuthProviders/DefaultProviderSettings.tsx#L35)에서
가져와 다시 추가하는 것이 좋다.

```tsx
<Route
  path="/settings"
  element={
    <UserSettingsPage
      providerSettings={
        <ProviderSettingsItem
          title="ACME"
          description="Provides sign-in via ACME"
          apiRef={acmeAuthApiRef}
          icon={Star}
        />
      }
    />
  }
/>
```
