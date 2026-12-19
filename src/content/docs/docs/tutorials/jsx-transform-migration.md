---
title: 새 JSX 트랜스폼으로 전환하기
description: 프로젝트를 새 JSX 트랜스폼으로 마이그레이션하는 방법을 안내하는 가이드
---

Backstage 코어 라이브러리는 현재 React 18을 지원한다. React 19로의 업그레이드를 적극적으로 검토하고 있다. React 19에는 [새 JSX 트랜스폼](https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html)을 필수로 만드는 것을 비롯해 중요한 변경이 포함되어 있다.

## 이것이 의미하는 바

- **이미 새 JSX 트랜스폼을 쓰고 있다면:** React 버전(17, 18, 또는 Backstage에서 19를 지원하게 된 이후)과 관계없이 이 변경의 영향을 받지 않는다.
- **새 JSX 트랜스폼을 쓰고 있지 않다면(`import React from 'react'`처럼 React를 가져오고 있다면 해당할 가능성이 높다):** React 19로 업그레이드하기 전에 새 JSX 트랜스폼을 도입해야 한다. 새 JSX 트랜스폼은 JSX를 쓰려고 React 네임스페이스 전체를 가져올 필요가 없으므로, 보통 import 구문을 바꾸는 작업이 필요하다. React 17에서 도입된 변경이므로 React 17이나 18에서도 도입을 권장한다. React 17 이후 모범 사례였지만, Backstage는 React를 업그레이드할 때 이 트랜스폼을 도입하지 않았다.

## 필요한 조치

Backstage에서 React 19로의 업그레이드는 아직 공식 지원하지 않는다. 그래도 아직 도입하지 않았다면 새 JSX 트랜스폼을 미리 도입하기를 권장한다. 그러면 React 19 지원이 시작될 때 더 매끄럽게 전환할 수 있고, 현재 React 생태계와의 호환성도 좋아진다.

## 일정

현재 React 19를 검토하고 있으며, 업그레이드 경로와 일정에 관한 안내는 곧 제공할 예정이다. 그때까지는 새 JSX 트랜스폼을 도입해 미리 준비할 수 있다.

## 마이그레이션 과정

### React import 업데이트

`import * as React from 'react'`와 `import React from 'react'`를 모두 찾아 다음과 같은 이름 있는 import로 바꾼다.

```tsx
import { useState, useEffect } from 'react';
```

호환성 때문에 기본 React import를 유지해야 한다면 다음과 같이 쓸 수 있다.

```tsx
import { default as React } from 'react';
```

이 과정은 [자동화된 codemod](https://app.codemod.com/registry/jsx-new-transform)를 사용하면 간단해진다.

### 설정 파일 업데이트

`@backstage/cli`를 쓸 때 호환성을 보장하려면 `tsconfig.json`이 새 JSX 트랜스폼을 사용하도록 업데이트해야 한다.

#### TypeScript 설정(TSConfig)

`tsconfig.json`의 `compilerOptions.jsx` 설정을 `react-jsx`로 바꾼다. 이 파일은 보통 루트 디렉터리에 있다.

```json title="tsconfig.json"
{
  "extends": "@backstage/cli/config/tsconfig.json",
  ...
  "compilerOptions": {
    // highlight-remove-next-line
    "jsx": "react",
    // highlight-add-next-line
    "jsx": "react-jsx"
  }
}
```

React 17이 완전히 사용 중단되면 이 설정은 앞으로 `preserve`로 바뀔 예정이다.

##### `compilerOptions.jsx` 값 설명

- `react` 모드: JSX를 `React.createElement` 호출로 변환해 React에서 바로 쓸 수 있게 한다. 코드에 별도의 JSX 변환 단계가 필요 없으며, 출력 파일은 `.js` 확장자를 쓴다.

- `react-jsx` 모드: React 17에서 도입된 모드로, JSX 변환을 자동으로 처리한다. 파일마다 `React`를 가져오지 않고도 JSX를 쓸 수 있다.

- `preserve` 모드: JSX 코드를 건드리지 않고 출력 파일에 그대로 넣는다. 나중에 Babel 같은 다른 도구로 JSX를 처리할 계획일 때 유용하다. JSX가 있다는 것을 나타내기 위해 출력 파일은 `.jsx` 확장자를 쓴다.

## 추가 자료

- [새 JSX 트랜스폼 소개](https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html)
- [React 19 업그레이드 가이드](https://react.dev/blog/2024/04/25/react-19-upgrade-guide)
