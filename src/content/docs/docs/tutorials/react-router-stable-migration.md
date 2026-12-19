---
title: React Router 6.0 마이그레이션
description: React Router v6 베타에서 React Router v6 안정 버전으로 마이그레이션하는 방법을 안내하는 가이드
---

Backstage는 오랫동안 `react-router` 버전 `6.0.0-beta.0`을 써 왔다.
v6에 상대 라우팅을 비롯해 Backstage와 잘 맞는 새 기능이 있어서 이 불안정한
버전을 도입했다. 이른 시기의 불안정한 버전을 택했으므로, 언젠가는
`react-router` v6 안정 버전으로 호환성을 깨는 마이그레이션이 필요하다는 것을
알고 있었다. 지금이 바로 그 시점이다.

이 마이그레이션은 필수이지만 각 앱이 직접 제어한다. 마이그레이션 시점은 직접
선택한다. 다만 앞으로 어느 시점에는 `react-router` 베타 버전 지원을 중단하며,
그때는 어쩔 수 없이 마이그레이션해야 한다.

React Router v6 안정 버전에는 여러 개선과 버그 수정이 포함되어 있다. 특히 경로를
해석하는 방식이 개선되어 `/catalog`와 `/catalog-import` 같은 경로가 혼동될 수 있던
버그가 해결되었다.

## 마이그레이션

### 1단계 - Backstage 1.6으로 업그레이드

`react-router` v6을 지원하는 첫 Backstage 릴리스는 `1.6`이다. 마이그레이션을 시작하기 전에 먼저 이 버전으로 업그레이드해야 한다. 해당 릴리스 전에 마이그레이션을 미리 해 보고 싶다면 `1.6.0-next.1`에도 포함되어 있다.

### 2단계 - `react-router`를 `peerDependencies`로 옮기기

프로젝트에는 한 번에 한 가지 버전의 `react-router`만 설치되어 있어야 한다.
`react` 버전을 다루는 방식과 마찬가지로, 이제 모든 플러그인과 패키지는 React Router 의존성을
직접 의존성이 아니라 피어 의존성으로 선언한다. 유일한 예외는 앱 패키지
(`packages/app/package.json`)다. 앱 패키지의 직접 의존성이 프로젝트에서 사용하는
React Router 버전을 최종적으로 결정한다.

내부 패키지의 `package.json`에 `react-router`나 `react-router-dom` 의존성이 지정되어 있을 수 있다. 앱 `package.json`에서 `react-router` 버전을 제어할 수 있도록 이를 `peerDependencies`로 바꿔야 한다.

다음 명령을 실행하면 이 단계를 자동화할 수 있다.

```bash
yarn backstage-cli migrate react-router-deps
```

직접 하고 싶다면 `packages/app/package.json`이나 다른 앱 패키지를 제외한 모든 `package.json` 파일에 아래 변경을 적용한다. 기존에 없는 의존성은 옮기지 않으며, `dependencies`와 `devDependencies`를 모두 옮긴다.

```diff title="package.json"
 dependencies {
   ...
-  "react-router-dom": "^6.0.0-beta.0",
-  "react-router": "^6.0.0-beta.0"
 },
 peerDependencies: {
   ...
+  "react-router-dom": "6.0.0-beta.0 || ^6.3.0",
+  "react-router": "6.0.0-beta.0 || ^6.3.0"
 },
```

### 3단계 - 외부 플러그인 업데이트 확인

외부 플러그인도 최신 버전으로 업데이트해야 한다. 이 플러그인들도 같은 `peerDependencies` 업데이트를 거쳐야 하기 때문이다.

이 마이그레이션 중에 업데이트가 필요한 외부 플러그인이 있을 수 있다. `@backstage` 스코프 밖의 플러그인이 설치 환경과 호환되지 않으면, 해당 플러그인의 GitHub 리포지터리에 기존 이슈가 있는지 확인하고 없으면 새로 등록한다.

### 4단계 - 앱의 React Router 의존성 올리기

이제 최신 버전의 React Router로 실제 마이그레이션을 할 차례다. 이 글을 쓰는 시점의 최신 버전은 `6.3.0`이지만, 최신 버전은 계속 바뀐다.

먼저 `packages/app/package.json`을 수정한다.

```diff title="package.json"
-    "react-router": "6.0.0-beta.0",
-    "react-router-dom": "6.0.0-beta.0",
+    "react-router": "^6.3.0",
+    "react-router-dom": "^6.3.0",
```

프로젝트에 앱 패키지가 여러 개라면 모든 패키지에 같은 변경을 적용한다.

변경한 뒤 `yarn install`을 실행하고, `yarn why react-router`로 설치 상태를 검증한다. 로그에 다음 줄만 유일한 항목으로 나와야 한다.

```bash
=> Found "react-router@6.3.0"
```

항목이 여러 개 보이거나, 특히 `=> Found "react-router@6.0.0-beta.0"`가 보이면 의존성이 아직 React Router v6 안정 버전을 지원하도록 완전히 마이그레이션되지 않은 것이다. Yarn `why` 명령이 출력한 정보를 보고 위 단계를 다시 확인한다. `yarn why react-router-dom`에도 같은 과정을 반복한다.

프로젝트 전체를 깔끔하게 안정 버전으로 옮기지 못해 막혔다면 루트 `package.json`에서 Yarn `"resolutions"`로 덮어쓸 수 있다. 이 방법은 런타임에 드러나지 않는 문제를 일으킬 수 있으므로 가능하면 피하고, 덮어쓰기가 필요했던 플러그인은 모두 검증한다. 플러그인이 업데이트될 때까지 마이그레이션을 잠시 미루는 편이 더 나은 선택일 가능성이 높다.

### 5단계 - 호환성을 깨는 변경

`npx @backstage/create-app`으로 만든 새 앱이라면 위 단계만 거치면 된다. 내부 플러그인이나 사용자 정의 코드가 있다면 [React Router 변경 로그](https://reactrouter.com/docs/en/v6/upgrading/reach#breaking-updates)에서 호환성을 깨는 변경을 검토하고 앱의 모든 부분을 검증해야 한다. 가장 중요한 변경은 아래에 요약했다.

## 호환성을 깨는 변경

호환성을 깨는 변경의 전체 목록은 [변경 로그](https://reactrouter.com/docs/en/v6/upgrading/reach#breaking-updates)를 참고한다. 아래에는 가장 중요한 몇 가지를 정리했다.

### 라우트 경로

`Route` 컴포넌트에는 항상 `path`나 `index` 프롭이 있어야 한다.

```tsx
<Routes>
  {/* Invalid */}
  <Route element={<Example />} />

  {/* Valid */}
  <Route path="/" element={<Example />} />

  {/* Valid but discouraged due to incompatibility with react-router beta */}
  <Route index element={<Example />} />
</Routes>
```

이제 각 `Routes` 엘리먼트 안의 절대 라우트 경로는 자기 위치와 일치해야 한다. 따라서 다음은 잘못된 코드다.

```tsx
<Routes>
  <Route path="/foo">
    <Route path="/bar" /> {/* INVALID, must be "/foo/bar" or "bar" */}
  </Route>
</Routes>
```

### Routes와 Route 컴포넌트

`Routes`와 `Route` 컴포넌트에는 서로 관련된 큰 변경이 있었다. 이제 `Routes` 엘리먼트의 자식으로는
`Route` 엘리먼트와 React 프래그먼트만 쓸 수 있다. 따라서 다음과 같은
구조는

```tsx
<Routes>
  <MyComponent path="/foo" />
  ...
</Routes>
```

다음과 같이 바꿔야 한다.

```tsx
<Routes>
  <Route path="/foo" element={<MyComponent />} />
  ...
</Routes>
```

`Routes` 변경과 다소 관련이 있는 변경으로, `Route` 엘리먼트를 `Routes` 래퍼 밖에서 단독으로
렌더링할 수 없다. 이전에는 이런 `Route` 엘리먼트를 렌더링하면 대신 `element` 프롭의 내용이
렌더링되었지만, 이제는 오류가 발생한다.

### `<Navigate />` 컴포넌트

React Router v6 안정 버전으로 마이그레이션하면 `Navigate` 컴포넌트에 관한 브라우저 콘솔 경고가 보일 수도 있다. `Navigate` 컴포넌트를 `element` 프롭에 넣은 `Route` 컴포넌트로 감싸야 한다.

```tsx
{/* prettier-ignore */ /* highlight-remove-next-line */}
<Navigate key="/" to="catalog" />;
{/* prettier-ignore */ /* highlight-add-next-line */}
<Route path="/" element={<Navigate to="catalog" />} />;
```

### `NavLink`

`NavLink` 컴포넌트에는 더는 `activeClassName`과 `activeStyle` 프롭이 없다. 대신 `className`과 `style` 프롭이 링크의 활성 여부를 나타내는 불리언을 받는 콜백을 받는다.

## 플러그인 작성자를 위한 안내

퍼블리시된 플러그인을 마이그레이션할 때 염두에 둘 점이 몇 가지 있다. 먼저 위에서 설명한 대로 React Router 의존성을 `peerDependencies`로 옮겨야 한다.
또한 플러그인이 런타임에 두 버전의 React Router와 모두 호환되는지 확인해야 한다. 다음 지침을 따르면 도움이 된다.

- 자신의 프로젝트에서 `react-router`와 `react-router-dom` 버전을 올려 안정 버전을 사용한다. 플러그인이 단일 패키지 프로젝트라면 `devDependencies`에 둔다. 안정 버전이 더 엄격하므로 이쪽을 기준으로 작업하는 편이 낫다.
- 모든 `Route` 엘리먼트에 `path` 프롭이 있는지 확인한다. 베타 버전은 새 `index` 프롭을 지원하지 않으므로 쓰지 않는다. `Routes` 안의 인덱스 라우트에는 `path="/"`를 쓴다.
- `NavLink`를 쓴다면 새 API와 기존 API를 동시에 사용하고, 발생하는 TypeScript 오류는 우회한다.

## 문제 해결

브라우저 콘솔에서 React Router 관련 오류 메시지를 확인한다.

`yarn.lock`에서 이전 버전의 `react-router`에 의존하는 패키지를 확인한다.

```bash
yarn why react-router
```
