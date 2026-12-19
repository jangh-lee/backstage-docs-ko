---
title: React 18로 마이그레이션하기
description: 프로젝트를 React 18로 마이그레이션하는 방법을 안내하는 가이드
---

:::note

React 16이 사용 중단(deprecated)되어, 이 가이드에 React 16 지원을 제거하는 단계를 추가했다.

:::

Backstage 1.57부터 대부분의 프론트엔드 패키지에는 React 18이 필요하다. 기존 프론트엔드 시스템을 포함한 자세한 내용은 [프론트엔드 시스템 마이그레이션 노트](../frontend-system/architecture/60-migrations.md#157)를 참고한다.

## 마이그레이션

_시작하기 전에 알아 둘 점이 있다. 대규모 프로젝트에서는 이 마이그레이션이 까다로울 수 있다. 점진적인 마이그레이션으로 나누기 어렵기 때문이다. 실제로 어려운 부분은 테스트에서 `@testing-library/react` 패키지의 새 버전으로 바꾸는 일이다. React 메이저 버전에 걸쳐 함께 지원되는 구간이 없기 때문이며, 이는 뒤에서 자세히 다룬다._

### React 18로 업그레이드

#### Backstage 인스턴스

Backstage 인스턴스를 React 18로 마이그레이션하려면 다음 단계를 따른다.

1. 루트 `package.json`의 `resolutions` 섹션이 `@types/react`와 `@types/react-dom`의 최신 버전을 참조하도록 수정한다.

   ```json title="package.json"
     "resolutions": {
       // highlight-remove-start
       "@types/react": "^17",
       "@types/react-dom": "^17",
       // highlight-remove-end
       // highlight-add-start
       "@types/react": "^18",
       "@types/react-dom": "^18",
       // highlight-add-end
     },
   ```

2. `packages/app/package.json`의 `react`와 `react-dom` 의존성을 업데이트한다.

   ```json title="packages/app/package.json"
     "dependencies": {
       ...
       // highlight-remove-start
       "react": "^17.0.2",
       "react-dom": "^17.0.2",
       // highlight-remove-end
       // highlight-add-start
       "react": "^18.0.2",
       "react-dom": "^18.0.2",
       // highlight-add-end
       ...
     },
   ```

3. 렌더링에 `react-dom/client` API를 쓰도록 `packages/app/src/index.tsx`를 수정한다.

   ```tsx title="packages/app/src/index.tsx"
   import '@backstage/cli/asset-types';
   // highlight-remove-next-line
   import ReactDOM from 'react-dom';
   // highlight-add-next-line
   import ReactDOM from 'react-dom/client';
   import App from './App';

   // highlight-remove-next-line
   ReactDOM.render(<App />, document.getElementById('root'));
   // highlight-add-next-line
   ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
   ```

#### Backstage 프론트엔드 플러그인

1. 플러그인 `package.json`의 `react`, `react-dom`, `@types/react`에 대한 `devDependencies`와 `peerDependencies`를 업데이트한다.

   ```json title="plugins/<plugin-name>/package.json"
     "devDependencies": {
       ...
       // highlight-remove-start
       "@types/react": "^16.13.1 || ^17.0.0",
       "react": "^16.13.1 || ^17.0.0",
       "react-dom": "^16.13.1 || ^17.0.0",
       // highlight-remove-end
       // highlight-add-start
       "@types/react": "^17.0.0 || ^18.0.0",
       "react": "^17.0.0 || ^18.0.0",
       "react-dom": "^17.0.0 || ^18.0.0",
       // highlight-add-end
       ...
     },
   ```

   ```json title="plugins/<plugin-name>/package.json"
     "peerDependencies": {
       ...
       // highlight-remove-start
       "@types/react": "^16.13.1 || ^17.0.0",
       "react": "^16.13.1 || ^17.0.0",
       "react-dom": "^16.13.1 || ^17.0.0",
       // highlight-remove-end
       // highlight-add-start
       "@types/react": "^17.0.0 || ^18.0.0",
       "react": "^17.0.0 || ^18.0.0",
       "react-dom": "^17.0.0 || ^18.0.0",
       // highlight-add-end
       ...
     },
   ```

이 업데이트를 마치면 애플리케이션과 플러그인이 이전과 똑같이 동작하며, 이제 React 18을 사용한다.

:::note

`package.json` 파일을 수정한 뒤에는 반드시 락파일(lockfile)을 업데이트한다.

:::

### TypeScript 오류

React 18로 업그레이드하면 상당수의 TypeScript 타입 오류가 나타날 가능성이 높다. 호환성을 깨는 변경의 요약은 [해당 변경을 도입한 풀 리퀘스트](https://github.com/DefinitelyTyped/DefinitelyTyped/pull/56210)에서 볼 수 있다. 마이그레이션을 돕는 codemod도 제공된다.

`yarn tsc:full`을 실행해 피해 규모를 파악한다.

반가운 소식은 이 오류들을 React 17에 머무른 채로 고칠 수 있다는 점이다. 고칠 오류가 많다면 한 번에 원하는 만큼만 고쳐서, 1단계의 버전 변경 **없이** 메인 브랜치에 머지할 수 있다. 이렇게 하면 React 18로 완전히 넘어가지 않은 채 프로젝트의 타입을 점진적으로 마이그레이션할 수 있다. 타입이 깨진 곳을 모두 고쳤다면 테스트 마이그레이션이라는 다음 단계로 넘어간다.

### 테스트 마이그레이션

이 시점에는 앱이 동작하고 타입 오류도 없을 것이다. 하지만 테스트를 실행하면 많은 테스트가 실패할 수 있다. 현재 버전의 `@testing-library/react` 패키지가 React 18을 지원하지 않기 때문이다. 안타깝게도 새로 옮겨 갈 버전은 React 17을 지원하지 않는다. 그래서 이 작업을 한꺼번에 해야 한다.

:::note
프로젝트 전체를 한 번에 마이그레이션하기 어렵다면, 나중에 마이그레이션할 개별 플러그인에 `react`와 `react-dom` v17의 `devDependencies`를 추가해 볼 수 있다. 직접 실제로 시도해 본 방법은 아니다. 시도해 본다면 커뮤니티 Discord에 결과를 알려 달라.
:::

#### 의존성 업그레이드

테스트가 다시 동작하게 하려면 `@testing-library/react`를 최소 v13으로 업데이트해야 한다. 이왕 하는 김에 v14까지 올리는 것이 합리적이다. v14에서 추가된 호환성 변경은 영향이 작기 때문이다. v13의 변경 사항은 [릴리스 노트](https://github.com/testing-library/react-testing-library/releases/tag/v13.0.0)를 참고한다.

`@testing-library/react`를 올리는 것과 함께 `@testing-library/react-hooks` 패키지도 제거해야 한다. 이 패키지는 이제 `@testing-library/react`에 포함되어 있다. 이 변경에 관한 자세한 내용은 `@testing-library/react-hooks`의 [README.md](https://github.com/testing-library/react-hooks-testing-library?tab=readme-ov-file#a-note-about-react-18-support)에서 볼 수 있다.

다음 찾아 바꾸기 정규식은 `package.json` 파일을 업데이트할 때 도움이 된다.

찾기: `"@testing-library/react": ".*"`<br>
바꾸기: `"@testing-library/react": "^14.0.0"`

찾기: `"@testing-library/react-hooks": ".*",?`<br>
바꾸기: `<nothing>`

#### 테스트 업데이트

새 버전의 의존성을 설치하고 나면 테스트를 업데이트하는 일은 상당히 기계적인 작업이 된다. 방법은 자유롭게 정하면 된다. 모든 테스트를 한 번 실행해 깨진 곳을 찾은 다음 테스트 파일을 하나씩 처리하면 비교적 순조로웠다.

Backstage 프로젝트의 테스트를 업데이트하면서 다음 패턴이 유용하다는 것을 알게 되었다.

- 기존의 `act(...)` 호출 상당수는 제거할 수 있다. `waitFor`, `.findBy*`, `@testing-library/user-event` 같은 대부분의 테스트 유틸리티에 이미 내장되어 있다.
- 엘리먼트가 나타나기를 기다릴 때는 `.findBy*`를 쓴다.
- 그 밖의 예상되는 상태 변화나 여러 엘리먼트를 기다릴 때는 `waitFor(...)`를 쓴다.
- 사용자 상호작용에는 `@testing-library/user-event`를 쓴다.
- `renderHook` API는 여러 면에서 달라졌다.
  - 더는 `waitForValueToChange`나 `waitForNextUpdate`를 반환하지 않으므로 대신 `waitFor`를 쓰는 것이 좋다.
  - 오류를 결과의 일부로 반환하지 않고 던진다.
  - 더는 `initialProps`를 `wrapper`에 전달하지 않는다. 이를 우회하는 방법은 [문서](https://testing-library.com/docs/react-testing-library/api/#renderhook-options-initialprops)에 있다.
- 컴포넌트가 목(mock) 함수를 호출하기를 기다린 뒤 렌더링 상태가 업데이트되기를 기대하는 방식은 더는 신뢰할 수 없다.
- 렌더링된 컴포넌트는 사용자 입력에 즉시 업데이트되지 않는 경우가 많다. 예상하는 상태에 도달하기를 기다리려고 `waitFor`나 다른 유틸리티를 써야 하는 경우가 더 흔하다.

Backstage 프로젝트 자체를 React 18로 마이그레이션한 이 [PR](https://github.com/backstage/backstage/pull/20598/files?file-filters%5B%5D=.ts&file-filters%5B%5D=.tsx)의 테스트 변경도 참고할 수 있다.

행운을 빈다. 질문이 있다면 [커뮤니티 Discord](https://discord.gg/backstage-687207715902193673)에 참여한다. 이 문서를 개선할 수 있다고 생각한다면 [이슈를 열거나](https://github.com/backstage/backstage/issues/new/choose) 풀 리퀘스트를 보내 주기를 환영한다.
