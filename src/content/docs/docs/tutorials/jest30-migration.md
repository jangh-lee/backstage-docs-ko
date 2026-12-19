---
title: Jest 30으로 마이그레이션하기
description: 프로젝트를 Jest 30과 JSDOM 27로 마이그레이션하는 방법을 안내하는 가이드
---

`@backstage/cli`의 최근 버전부터 `jest`는 피어 의존성이다. Backstage CLI로 테스트를 실행한다면 Jest와 그 환경 의존성을 프로젝트의 `devDependencies`에 추가해야 한다.

Jest 29와 Jest 30 중 하나를 설치할 수 있다. 이 변경 이전에 내장되어 있던 버전은 Jest 29였지만, Jest 30으로 전환하기를 권장한다. 업그레이드하면 `Could not parse CSS stylesheet` 오류가 해결되고, 웹 패키지에서 MSW v2를 쓸 수 있으며, 이후 Backstage CLI 버전과도 계속 호환된다. Jest 29 지원은 원하는 시점에 업그레이드할 수 있도록 임시로 제공하는 것이며, 결국 제거될 예정이다.

- **Jest 29**:

  ```bash
  # 리포지터리 루트에서 실행한다:
  yarn add --dev jest@^29 @types/jest@^29 jest-environment-jsdom@^29
  ```

  장점: 마이그레이션이 필요 없다.

  단점: `@backstage/ui`나 CSS `@layer` 선언을 쓰는 다른 패키지의 컴포넌트를 테스트할 때 `Could not parse CSS stylesheet` 경고나 오류가 보일 수 있다.

- **Jest 30**:

  ```bash
  # 리포지터리 루트에서 실행한다:
  yarn add --dev jest@^30 @types/jest@^30 @jest/environment-jsdom-abstract@^30 jsdom@^27
  ```

  장점: 스타일시트 파싱 경고와 오류가 해결된다.

  단점: 테스트에서 마이그레이션 단계(아래 참고)를 거쳐야 한다.

## 마이그레이션 가이드

아래 예시는 Backstage 리포지터리를 마이그레이션하면서 겪은 문제들이다. 호환성을 깨는 변경의 전체 목록은 공식 문서를 참고한다.

- [Jest 30 업그레이드 가이드](https://jestjs.io/docs/upgrading-to-jest30)
- [JSDOM 변경 로그](https://github.com/jsdom/jsdom/releases)

### Jest 30

**배열과 비대칭 매처**: `expect.objectContaining()`을 더는 배열에 쓸 수 없다.

```diff
- expect(result).toEqual(expect.objectContaining([{ id: '123' }]));
+ expect(result).toEqual([{ id: '123' }]);
// or
+ expect(result).toEqual(expect.arrayContaining([{ id: '123' }]));
```

**배열 길이 검증**: `expect.objectContaining({ length: N })`을 더는 쓸 수 없다.

```diff
- expect(fn).toHaveBeenCalledWith(expect.objectContaining({ length: 2 }));
+ expect(fn).toHaveBeenCalledWith(expect.any(Array));
+ expect(fn.mock.calls[0][0]).toHaveLength(2);
```

**사용 중단된 매처 별칭 제거**: 정식 이름으로 바꾼다.

```diff
- expect(fn).toBeCalled();
+ expect(fn).toHaveBeenCalled();
```

**스냅샷**: 헤더 형식이 바뀌었으므로 스냅샷을 다시 생성한다.

```bash
yarn test --no-watch -u
```

### JSDOM 27

**window.location은 설정할 수 없다(non-configurable)**: `Object.defineProperty`로 location을 목(mock)으로 대체할 수 없다.

```diff
- Object.defineProperty(window, 'location', { value: { href: '' } });
+ // 방법 1: history API 사용
+ history.replaceState({}, '', '/new-path');
+ // 방법 2: 이동 메서드 감시(spy)
+ const spy = jest.spyOn(component, 'navigate');
```

**CSS 색상 값**: 색상이 이름 대신 RGB로 반환될 수 있다.

```diff
- expect(element.style.color).toBe('red');
+ expect(element.style.color).toBe('rgb(255, 0, 0)');
```

**오류 형식 변경**: 오류 메시지와 스택 트레이스의 형식이 달라질 수 있다.

#### `Cannot read properties of null (reading 'constructor')` 오류가 발생하는 경우

일부 Backstage UI 컴포넌트(예: Button)는 CSS 조합 때문에 테스트에서 이 오류가 발생한다. `@acemir/cssom`을 v0.9.25 이상으로 쓰면 해결된다.
