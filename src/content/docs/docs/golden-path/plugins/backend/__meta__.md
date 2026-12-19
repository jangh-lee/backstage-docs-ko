---
title: 메타
---

<!-- THIS FILE IS NOT INTENDED TO BE DISPLAYED ON THE DOCSITE -->

# 섹션

## 첫 플러그인 만들기

이 섹션은 Backstage 모범 사례에 따라 플러그인을 만드는 모든 단계를 매우 신중하게 하나하나 보여 줘야 한다. 이 섹션을 마친 독자는 JS/TS와 Backstage 경험에 상관없이 새 플러그인을 만드는 일과 플러그인을 설치하고 사용하는 방법에 아주 익숙해져야 한다.

### 환경 설정

모든 설정은 시작하기 섹션을 가리켜도 된다. 사용자는 NodeJS와 yarn을 설치해 두어야 한다. 스캐폴딩된 앱도 이미 있어야 한다.

### 새 플러그인 스캐폴딩

`backstage-cli create` 명령을 실행하는 방법과 그 명령이 만드는 결과물을 설명한다. 왜 `packages/backend`에 설치하는지도 다룬다.

### 디버깅

다음과 같은 흔한 오류를 처리하는 방법.

- 선언 오류, `export default` 누락
- 시작 오류, `httpRouter` 시작 실패

## 새 플러그인으로 첫걸음 떼기

### 할 일 플러그인 만들기

할 일 목록 플러그인의 백엔드를 만든다. 사용자가 자기 할 일을 만들고, 현재 할 일 목록을 볼 수 있게 하려 한다.

먼저 배열에 단순하게 쓰는 인메모리 방식을 사용한다.

```ts
const todos = [];
todos.push({ id: 1, text: 'Write some code.' });
console.log(todos);
```

### HTTP API

할 일 플러그인을 외부에서 접근할 수 있게 하려 한다. Backstage에서는 HTTP API로 이를 구현한다.

```ts
app.post('/create', async (req, res) => {
  todos.push(req.body);
});

app.get('/list', async (req, res) => {
  res.json(todos);
});
```

### 영속성

데이터베이스에 값을 저장한다. 마이그레이션 파일을 작성한다. 데이터베이스 서비스를 연결한다.

## SCM 통합

사용자들이 새 플러그인을 아주 좋아하고, 이제 소스 코드에서 할 일을 자동으로 가져오길 원한다.

### 테스트

`supertest`로 단위 테스트를 작성해 모든 것이 예상대로 동작하는지 확인하자.
