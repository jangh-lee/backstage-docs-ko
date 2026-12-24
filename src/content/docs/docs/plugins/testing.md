---
title: Jest로 테스트하기
description: Jest로 단위 테스트를 하는 방법
---

:::caution[레거시 문서]

이 절은 레거시 플러그인 문서에 속한다. 여기서 설명하는 일반적인 테스트 원칙은 지금도 유효하다. 시스템별 테스트 가이드는 [프론트엔드 플러그인 테스트하기](../frontend-system/building-plugins/02-testing.md)와 [백엔드 플러그인과 모듈 테스트하기](../backend-system/building-plugins-and-modules/02-testing.md)를 참고한다.

:::

:::note

Jest 30으로 마이그레이션하는 것을 고려해 볼 수 있다. [Jest 30으로 마이그레이션하기](../tutorials/jest30-migration.md) 가이드를 따르면 된다.

:::

Backstage는 모든 단위 테스트에 [Jest](https://jestjs.io/)를 쓴다.

Jest는 Facebook이 만든 단위 테스트 프레임워크로, 특히 React용으로 만들어졌다. [Mocha](https://mochajs.org/), [Jasmine](https://jasmine.github.io/), [Chai](http://www.chaijs.com/) 같은 기존 Node.js 단위 테스트 프레임워크와 라이브러리의 뒤를 잇는다.

## 테스트 실행하기

전체 테스트를 실행한다.

```shell
yarn test
```

개별 테스트(예: `MyComponent.test.tsx`)를 실행한다.

```shell
yarn test MyComponent
```

`MyComponent.test.tsx`와 `MyControl.test.tsx` 테스트 모음을 둘 다 실행한다.

```shell
yarn test MyComponent MyControl
```

:::note

`console.log`가 나타나지 않으면 작업 중인 개별 테스트만 실행한다. [Jest의 버그](https://github.com/facebook/jest/issues/2441)다.

:::

## 테스트 파일 이름 짓기

테스트 파일은 `[filename].test.ts`로 이름을 짓고, JSX가 들어 있으면(많은 React 테스트, 예를 들어 컴포넌트 테스트가 그렇다) `[filename].test.tsx`로 짓는다.

예를 들어 <strong>`Link.tsx`</strong>의 테스트는 **`Link.test.tsx`** 파일에 있다.

## 서드파티 의존성

Jest에는 `expect`라는 내장 단언 라이브러리가 있어서, 일부 오래된 프레임워크처럼 서드파티 라이브러리를 `import`할 필요가 없다. 다만 단언 라이브러리는 단순히 오류를 던질 뿐이므로, 필요하면 서드파티 라이브러리(Chai나 [Sinon](http://sinonjs.org/) 등)를 가져와 써도 된다.

React 컴포넌트를 렌더링할 때는 가벼운 [react-testing-library](https://github.com/kentcdodds/react-testing-library)를 쓴다.

## 단위 테스트 작성하기

다음 원칙은 고품질 프론트엔드 단위 테스트를 작성하고 있는지 판단하는 데 좋은 지침이다.

### 나쁜 단위 테스트 원칙

> 나쁜 단위 테스트보다는 단위 테스트가 없는 편이 낫다.

부실한 단위 테스트를 작성하면 다음과 같은 문제가 생긴다.

- 코드가 실제보다 더 안전하거나 신뢰할 만하다는 착각을 준다.
- 나쁜 주석과 똑같이 작동해 다음 개발자가 잘못된 가정을 하게 만든다.
- 관련 없는 코드 변경에도 단위 테스트를 고쳐야 해서 앞으로의 작업이 늘어난다.

### 입력/출력 원칙

> 단위 테스트는 예상한 입력에 대해 출력이 일치하는지 검증한다.

백엔드에서는 설정 X를 주면 객체가 Y로 응답하는지 검증하는 것이다. 프론트엔드에서는 컴포넌트에 속성 X를 주면 시각적 기능이 Y로 반응하는지 검증하는 것이다.

### 블랙박스 원칙

> 좋은 단위 테스트는 객체에게 어떻게 일해야 하는지 알려 주지 않고, 입력과 출력만 비교한다.

폼의 단위 테스트를 생각해 보자. 좋은 단위 테스트는 폼 필드의 순서를 테스트하지 않는다. 대신 폼 필드에 입력한 값이 제출을 눌렀을 때 특정 백엔드 호출로 이어지는지 검증한다.

### 확장성 원칙

> 단위 테스트의 품질은 단위 테스트를 건드리지 않고 코드를 얼마나 바꿀 수 있는지에 정비례한다.

이 점은 자주 간과된다. 단위 테스트는 코드가 절대 바뀌지 않는다는 것을 검증하는 테스트가 아니다. 부실한 단위 테스트는 코드를 조금만 바꿔도 단위 테스트를 고쳐야 하게 작성되어 있다. 좋은 단위 테스트 모음은 코드를 _어떻게_ 작성하는지에 큰 유연성을 허용해, 이후 리팩터링을 할 때 기존 단위 테스트를 건드릴 필요가 없다.

### 복잡도 증가 원칙

> 테스트 모음 안의 단위 테스트 순서는 덜 구체적인 것에서 더 구체적인 것으로 진행해야 한다.

Jest는 `describe()` 블록의 깊이와 상관없이 모든 테스트를 제공된 순서대로 실행한다. 이를 활용해 다음 개발자가 자신이 무엇을 망가뜨렸는지 디버깅하는 데 도움이 되는 테스트를 작성할 수 있다.

단위 테스트가 깨졌을 때 다음 개발자가 테스트가 깨진 순서를 보고 무엇을 고쳐야 하는지 알 수 있어야 한다는 생각이다.

예를 들어 좋은 단위 테스트는 출력을 검증하는 테스트보다 앞서 함수의 인자를 검증하는 테스트를 둔다. 인자를 테스트하지 않고 출력이 잘못됐다는 오류만 던지면, 다음 개발자는 입력이 잘못됐다는 것을 알지 못하고 객체의 기능 전체를 망가뜨렸다고 생각하게 된다.

### 기능 파손 원칙

> 일반적으로 단위 테스트는 출력이 정확히 어떻게 보이는지를 테스트하지 않고, 입력 변화에 기능이 기대한 _일반적인_ 응답을 보이는지를 테스트해야 한다.

이 원칙은 확장성 원칙에 이어지며 주로 프론트엔드 개발에 적용된다. 일반적인 지침으로, 프론트엔드는 UX나 디자인이 바뀌어도 건드리는 코드가 최소가 되도록 충분히 유연해야 한다. 예를 들어 마우스를 올렸을 때 버튼의 색을 검증하는 단위 테스트는 부실하다. 버튼에 약간 다른 색을 시험하기로 하면 이 단위 테스트가 깨지기 때문이다. 더 나은 단위 테스트는 마우스를 올렸을 때 버튼의 CSS 클래스 이름이 제대로 지정되는지 검증하거나 전혀 다른 것을 테스트한다.

### 예시: 로딩 표시기

프론트엔드의 전형적인 단위 테스트는 백엔드 요청을 보내는 동안 로딩 표시기가 보이는지 검증하는 것이다.

**_데이터를 불러오는 동안_ 테스트할 수 있는 몇 가지는 다음과 같다.**

> 컴포넌트의 내부 `loading` 상태가 바뀌었는가? (부실)

이 테스트는 기능(사용자에게 메시지 표시)이 실제로 일어나는지는 테스트하지 않으므로 좋지 않다. 컴포넌트 내부가 특정 방식으로 동작해야 한다고 기대하기 때문에 블랙박스 원칙도 어긴다. 그 자체로는 좋은 테스트일 수 있지만, 입력(데이터 로딩)이 발생하면 출력(사용자에게 메시지 표시)이 일어났는지 검증한다는 목표를 실제로는 달성하지 못한다.

> `"Loading!"` 텍스트가 DOM에 나타났는가? (더 나음)

기능을 검증하므로 더 나은 테스트이지만 확장성 원칙을 어긴다. `'Loading...'`을 테스트하면 테스트 코드가 컴포넌트의 메시지에 묶인다. 국제화를 추가하거나 메시지를 더 구체적으로 바꾸고 싶으면 테스트가 깨져서 두 곳의 코드를 고쳐야 한다.

> `<Loading />`이 마운트되었는가? (최선)

이 예시 중에서는 이것이 최선의 테스트다(구현에 따라 더 있을 수 있다).

데이터를 불러오는 동안 `<Loading />`이 마운트되는지 검증하는 것은 위의 모든 원칙을 충족하므로 최선의 테스트다.

✓ **입력/출력 원칙 충족**: 입력이 바뀌면 출력이 바뀌는지 검증한다.

✓ **블랙박스 원칙 충족**: `<Loading />` 컴포넌트가 _어떻게_ 마운트되는지는 검증하지 않고, 입력에 반응해 마운트되는지만 검증한다.

✓ **확장성 원칙 충족**: 로딩 표시기가 표시되는 방식 전체를 리팩터링하더라도 테스트를 건드리지 않고 그대로 동작한다.

✓ **기능 파손 원칙 충족**: 이 테스트는 기능(표시기 표시)이 어떻게 동작하는지가 아니라 동작하는지를 검증한다.

복잡도 증가 원칙은 이 예시에 실제로 적용되지 않아 제외했다. 하지만 이 테스트를 다른 테스트와 같은 모음에 둔다면, 컴포넌트에 데이터를 불러오라고 지시했을 때 실제로 불러오는지를 먼저 테스트하는 것이 가장 좋다. 그러면 데이터 로딩 부분이 깨졌을 때 두 테스트가 모두 실패하고, 다음 개발자는 로딩 표시기가 아니라 데이터 로딩이 문제라는 것을 바로 알 수 있다.

## 예시

Backstage **백엔드 플러그인**, **모듈**, **프론트엔드 플러그인**을 테스트하는 구체적인 예시는 다음 가이드를 참고한다.

- [백엔드 플러그인과 모듈 테스트하기](../backend-system/building-plugins-and-modules/02-testing.md)
- [프론트엔드 플러그인 테스트하기](../frontend-system/building-plugins/02-testing.md)

### 유틸리티 함수

유틸리티 함수는 부수 효과가 없는 함수다. 인자를 받아 결과를 반환하거나 오류나 콘솔 메시지를 표시한다. 예는 다음과 같다.

**`StringUtil ellipsis`**

```ts
export function ellipsis(text, maxLength, midCharIx = 0, ellipsis = '...') {
  // 블랙박스로 처리한다. 내부는 신경 쓰지 않고
  // 입력과 출력만 본다.
  ...
  return someFinalValue;
}
```

유틸리티 함수에서 테스트할 것은 네 가지다.

1. 잘못된 입력 처리
2. 기본 입력 인자 검증
3. 예상한 입력 인자에 대한 출력 검증
4. 던져진 오류 처리

> 잘못된 입력 처리(던져진 오류 처리):

```ts
it('Throws an error on improper arguments', () => {
  expect(() => {
    ellipsis();
  }).toThrowError("Expected 'text' to be defined");
});
```

> 기본 입력 인자 검증:

```ts
it('Works with defaults', () => {
  expect(ellipsis('Hello world', 3)).toBe('Hel...');
  expect(ellipsis('', 3)).toBe('');
  expect(ellipsis('H', 3)).toBe('H');
  expect(ellipsis('Hello', 5)).toBe('Hello');
});
```

> 예상한 입력 인자에 대한 출력 검증:

특히 엣지 케이스에서 중요하다.

```ts
it('Works with midCharIx', () => {
  expect(ellipsis('Hello world', 3, 6)).toBe('...o w...');
  expect(ellipsis('', 3, 6)).toBe('');
  expect(ellipsis('Backstage is amazing', 4, 10)).toBe('...e is...');
});
```

### React가 아닌 클래스

React 컴포넌트가 _아닌_ JavaScript 객체를 테스트하는 일은 다른 언어의 객체를 테스트하는 원칙과 대부분 같다.

#### API 테스트 원칙

API를 테스트할 때는 네 가지를 검증한다.

1. 잘못된 입력은 서버로 보내기 전에 걸러진다.
2. 올바른 입력은 올바른 브라우저 요청으로 변환된다.
3. 서버 응답은 예상한 JavaScript 객체로 변환된다.
4. 서버 오류는 무리 없이 처리된다.

#### API 호출 모킹하기

[Jest의 모킹](https://jestjs.io/docs/mock-functions)은 기존 함수(예: API 호출 함수)를 다른 함수로 감싸는 것이다.

예를 들면 다음과 같다.

**`./MyApi.ts`**

```ts
export async function fetchSomethingFromServer() {
  // URI에 대한 실제 프로덕션 호출이다. 테스트 중에는 피해야 한다!
  return fetch('blah');
}
```

**`./__mocks__/MyApi.ts`**

```ts
export async function fetchSomethingFromServer() {
  // 프로덕션 호출 응답을 흉내 낸다
  return 'some result object simulating server data here';
}
```

**`./MyApi.test.ts`**

```ts
// 아래 jest.mock 줄 때문에, 이 import는 이제 실제로
// __mocks__ 폴더의 파일 내용을 반환한다
import { fetchSomethingFromServer } from './MyApi';

// './MyApi.ts'를 가져오는 모든 import를
// './__mocks__/MyApi.ts'로 바꾸도록 Jest에 지시한다.
// 이 줄은 자동으로 파일 맨 위로 끌어올려진다
jest.mock('./MyApi');

it('loads data', async () => {
  await expect(fetchSomethingFromServer()).resolves.toBe(
    'some result object simulating server data here',
  );
});
```

### React 컴포넌트

#### React 라이프사이클 다루기

[React 라이프사이클](https://reactjs.org/docs/state-and-lifecycle.html)은 비동기다.

`setState`를 호출하거나 컴포넌트의 `props`를 갱신하면, 다시 렌더링하기 전에 여러 비동기 단계를 거쳐야 한다. 다음 예시를 보자.

```tsx
class MyComponent extends Component {
  load() {
    this.setState({loading: true});
  }

  render() {
    return this.state.loading ? <Loading /> : 'Finished!';
  }
}

...

// INCORRECT
it('Test loading', () => {
  const wrapper = mount(<MyComponent />);
  wrapper.load();
  expect(wrapper.find('Loading').length).toEqual(1); // Will fail
});

// CORRECT
it('Test loading', () => {
  const wrapper = mount(<MyComponent />);
  wrapper.load();
  wrapper.update(); // 컴포넌트가 렌더링 주기를 한 번 거치게 한다
  expect(wrapper.find('Loading').length).toEqual(1);
});
```

더 자세한 내용은 다음을 참고한다.

- [React 라이프사이클](https://reactjs.org/docs/state-and-lifecycle.html)

#### `store`, `theme`, 라우팅, 브라우저 히스토리 등에 접근하기

Backstage 애플리케이션은 루트에 여러 코어 프로바이더가 있다. 테스트를 "샘플" Backstage 애플리케이션으로 감싸서 실행하려면 다음 유틸리티 함수를 쓸 수 있다.

**`wrapInTestApp`**

```tsx
import { wrapInTestApp } from '../../test-utils';
...
it('Definitely is not a coconut', () => {
  const mangoWrapper = mount(wrapInTestApp(<Mango />));

  expect(mangoWrapper.context().store).toBeDefined();
});
```

참고: 테스트 애플리케이션으로 감싸면 감싼 컴포넌트가 이제 애플리케이션이므로 `find()`나 `dive()`를 **반드시** 해야 한다.

## Jest 테스트 디버깅

[여기](https://backstage.io/docs/tooling/cli/build-system#debugging-jest-tests)에서 볼 수 있다.
