---
title: 인증
description: Backstage 앱에 인증을 설정하는 방법
---

:::note
이 문서는 [새 프론트엔드 시스템](../../frontend-system/index.md)을 기준으로 쓰였다. 기존 프론트엔드 시스템을 쓴다면 [해당 문서](./authentication--old.md)를 읽는 것이 좋다.
:::

대상: 관리자 또는 개발자

## 요약

GitHub로 Backstage 앱에 인증을 설정하는 방법을 안내한다. 이 가이드를 마치면 Backstage 앱에서 인증이 동작하고, 로그인하는 사용자에 대응하는 사용자도 갖추게 된다.

Backstage에서 쓸 수 있는 인증 프로바이더는 여러 가지다. [인증 추가 방법](../../auth/index.md)을 자유롭게 따라 해도 된다.

:::note

기본 Backstage 앱에는 게스트 로그인 리졸버가 들어 있다. 이 리졸버는 모든 사용자가 하나의 "guest" 아이덴티티를 공유하게 하며, 빠르게 시작하기 위한 최소 요건일 뿐이다. [로그인 리졸버](../../auth/identity-resolver.md#sign-in-resolvers)가 로그인한 사용자의 [Backstage 사용자 아이덴티티](../../auth/identity-resolver.md#backstage-user-identity)를 만드는 데 어떤 역할을 하는지는 해당 문서에서 더 읽을 수 있다.

:::

## 인증 설정하기

이 튜토리얼에서는 많은 사람에게 익숙한 무료 서비스인 GitHub와 OAuth 앱을 사용한다. 자세한 옵션은 [GitHub 인증 프로바이더 문서](../../auth/github/provider.md#create-an-oauth-app-on-github)를 참고한다.

[https://github.com/settings/applications/new](https://github.com/settings/applications/new)에서 OAuth 앱을 만든다. "Homepage URL"은 Backstage 프론트엔드를 가리켜야 하며, 이 튜토리얼에서는 `http://localhost:3000`이다. "Authorization callback URL"은 인증 백엔드를 가리키며, 대개 `http://localhost:7007/api/auth/github/handler/frame`이다.

![GitHub OAuth 앱 생성 페이지 스크린샷](../../assets/getting-started/gh-oauth.png)

`Client ID`와 `Client Secret`을 기록해 둔다("Generate a new client secret" 버튼을 누르면 이 값을 받을 수 있다). `app-config.yaml`을 열고 이 파일에 `clientId`와 `clientSecret`으로 추가한다. 결과는 다음과 같아야 한다.

```yaml title="app-config.yaml"
auth:
  # 인증 프로바이더는 https://backstage.io/docs/auth/ 를 본다
  /* highlight-add-start */
  environment: development
  /* highlight-add-end */
  providers:
    # https://backstage.io/docs/auth/guest/provider 를 본다
    guest: {}
    /* highlight-add-start */
    github:
      development:
        clientId: YOUR CLIENT ID
        clientSecret: YOUR CLIENT SECRET
    /* highlight-add-end */
```

## 프론트엔드에 로그인 옵션 추가하기

다음 단계는 로그인 페이지를 바꾸는 것이다. 이를 위해 코드를 조금 작성해야 한다.

먼저 필요한 패키지를 추가한다. 루트에서 실행한다.

```shell
yarn --cwd packages/app add @backstage/core-plugin-api @backstage/plugin-app-react
```

그런 다음 `packages/app/src/App.tsx`를 열고 마지막 `import` 줄 아래에 다음을 추가한다.

```typescript title="packages/app/src/App.tsx"
import { githubAuthApiRef } from '@backstage/core-plugin-api';
import { SignInPageBlueprint } from '@backstage/plugin-app-react';
import { SignInPage } from '@backstage/core-components';
import { createFrontendModule } from '@backstage/frontend-plugin-api';
```

이제 그 아래에서 `SignInPageBlueprint`로 익스텐션을 만든다. 다음 코드 블록을 추가한다.

```tsx
const signInPage = SignInPageBlueprint.make({
  params: {
    loader: async () => props =>
      (
        <SignInPage
          {...props}
          provider={{
            id: 'github-auth-provider',
            title: 'GitHub',
            message: 'Sign in using GitHub',
            apiRef: githubAuthApiRef,
          }}
        />
      ),
  },
});
```

이 파일에서 `createApp()` 함수 호출을 찾아 다음 코드를

```tsx title="packages/app/src/App.tsx"
export default createApp({
  features: [catalogPlugin, navModule],
});
```

다음 코드로 바꾼다.

```tsx title="packages/app/src/App.tsx"
export default createApp({
  features: [
    catalogPlugin,
    navModule,
    createFrontendModule({
      pluginId: 'app',
      extensions: [signInPage],
    }),
  ],
});
```

## 로그인 리졸버 추가하기

다음으로 설정에 로그인 리졸버를 추가한다. 방법은 다음과 같다.

```yaml title="app-config.yaml"
auth:
  # 인증 프로바이더는 https://backstage.io/docs/auth/ 를 본다
  environment: development
  providers:
    # https://backstage.io/docs/auth/guest/provider 를 본다
    guest: {}
    github:
      development:
        clientId: YOUR CLIENT ID
        clientSecret: YOUR CLIENT SECRET
        /* highlight-add-start */
        signIn:
          resolvers:
            # 변하지 않는 GitHub 사용자 ID를 Backstage 사용자 엔티티와 대응시킨다.
            # 다른 리졸버는 https://backstage.io/docs/auth/github/provider#resolvers 를 본다.
            - resolver: userIdMatchingUserEntityAnnotation
        /* highlight-add-end */
```

이 설정은 인증 프로바이더가 제공하는 변경 불가능한 GitHub 사용자 ID를 카탈로그에 있는 User의 `github.com/user-id` 어노테이션과 매칭한다. 일치하는 사용자가 없으면 "Failed to sign-in, unable to resolve user identity" 메시지가 나타난다. 이는 다음 몇 개 절에서 다룬다.

이 주제는 [로그인 리졸버](../../auth/identity-resolver.md#sign-in-resolvers) 문서에서 더 알아볼 수 있다.

## 백엔드에 인증 프로바이더 추가하기

백엔드에 인증 프로바이더를 추가하려면 먼저 다음 명령으로 패키지를 설치한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-github-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend-module-github-provider'));
/* highlight-add-end */
```

터미널에서 `Ctrl+C`로 Backstage를 중지하고 `yarn start`로 다시 시작한다. 로그인 화면이 나타나야 한다. 이 시점에 로그인하면 "Failed to sign-in, unable to resolve user identity" 메시지가 나타난다. 다음에 이를 해결하므로 계속 읽는다.

:::note

프론트엔드가 백엔드보다 먼저 시작되어 로그인 페이지에 오류가 나타날 때가 있다. 백엔드가 시작될 때까지 기다린 뒤 Backstage를 새로 고침하고 계속 진행한다.

:::

## 사용자 추가하기

카탈로그에 User와 Group을 추가할 때는 기존 조직(Org) 엔티티 프로바이더 중 하나를 쓰기를 권장한다. [GitHub용 프로바이더](https://backstage.io/docs/integrations/github/org)가 그 예다. 기존 프로바이더가 맞지 않으면 조직의 요구에 맞는 프로바이더를 [직접 만들어야](https://backstage.io/docs/features/software-catalog/external-integrations/entity-providers) 할 수 있다.

이 가이드에서는 간단하게, 새 Backstage 인스턴스를 만들 때 포함되는 `org.yaml` 파일에 User를 추가하는 과정을 안내한다. 다음과 같이 진행한다.

1. 먼저 원하는 텍스트 편집기로 `/examples/org.yaml` 파일을 연다.
2. 맨 아래에 다음 YAML을 추가한다.

   ```yaml
   ---
   apiVersion: backstage.io/v1alpha1
   kind: User
   metadata:
     name: YOUR GITHUB USERNAME
     annotations:
       github.com/user-id: YOUR GITHUB USER ID
   spec:
     memberOf: [guests]
   ```

3. `YOUR GITHUB USERNAME`을 GitHub 사용자 이름으로, `YOUR GITHUB USER ID`를 [GitHub 사용자 프로필](https://docs.github.com/en/rest/users/users#get-the-authenticated-user)의 `node_id`로 바꾼다.

터미널에서 `Ctrl+C`로 Backstage를 중지하고 `yarn start`로 한 번 더 다시 시작한다. 이제 Backstage에 로그인해서 카탈로그의 항목을 볼 수 있어야 한다.

Backstage의 인증을 더 알아보려면 다음 문서를 읽어 본다.

- [Backstage의 인증](../../auth/index.md)
- [GitHub의 조직 데이터 사용하기](../../integrations/github/org.md)

<a id="setting-up-a-github-integration"></a>

## GitHub 통합 설정하기

GitHub 통합은 GitHub나 GitHub Enterprise에서 카탈로그 엔티티를 불러오도록 지원한다. 엔티티는 정적 카탈로그 설정에 추가하거나, catalog-import 플러그인으로 등록하거나, GitHub 조직에서 디스커버리할 수 있다. 조직에서 User와 Group을 불러올 수도 있다. [GitHub 앱](../../integrations/github/github-apps.md)을 쓰는 것이 통합을 설정하는 가장 좋은 방법일 수 있지만, 이 튜토리얼에서는 개인 액세스 토큰(Personal Access Token)을 쓴다.

[GitHub 토큰 생성 페이지](https://github.com/settings/tokens/new)를 열어 개인 액세스 토큰을 만든다. 이 토큰을 구분할 수 있는 이름을 정해 노트 필드에 넣는다. 만료까지의 일수를 고른다. 정하기 어렵다면 행운의 숫자인 7일을 권한다.

![GitHub 개인 액세스 토큰 생성 페이지 스크린샷](../../assets/getting-started/gh-pat.png)

스코프는 원하는 대로 설정한다. 이 튜토리얼에서는 이 가이드의 스캐폴딩 작업이 새로 만든 프로젝트에 GitHub Actions 워크플로를 설정하므로 `repo`와 `workflow`를 반드시 선택해야 한다.

이 튜토리얼에서는 토큰을 `app-config.local.yaml`에 쓴다. 이 파일이 없을 수 있으니, 없다면 프로젝트 루트의 `app-config.yaml` 옆에 만든다. 이 파일을 실수로 커밋하지 않도록 `.gitignore`에서도 제외해야 한다. 이 파일의 자세한 내용은 [정적 설정 문서](../../conf/index.md)에서 볼 수 있다.

`app-config.local.yaml`에 다음을 추가한다.

```yaml title="app-config.local.yaml"
integrations:
  github:
    - host: github.com
      token: ghp_urtokendeinfewinfiwebfweb # GitHub에서 받은 토큰이어야 한다
```

이것으로 설정이 끝났다. 이 정보는 다른 플러그인이 활용한다.

이 시크릿을 운영 환경에 더 적합하게 관리하려면, 토큰을 `GITHUB_TOKEN`이라는 환경 변수에 저장하고 다음과 같이 설정할 수 있다.

```yaml title="app-config.local.yaml"
integrations:
  github:
    - host: github.com
      token: ${GITHUB_TOKEN} # 환경 변수 GITHUB_TOKEN을 쓴다
```

:::note

통합 설정을 업데이트했다면 변경 사항을 적용하려면 백엔드를 다시 시작해야 할 가능성이 크다. 터미널에서 `Control-C`로 실행 중인 인스턴스를 중지한 뒤 `yarn start`로 다시 시작한다. 백엔드가 다시 시작되면 작업을 다시 시도한다.

:::

더 알아보고 싶을 때 참고할 만한 링크는 다음과 같다.

- [사용할 수 있는 다른 통합](../../integrations/index.md)
- [개인 액세스 토큰 대신 GitHub 앱 사용하기](../../integrations/github/github-apps.md)
