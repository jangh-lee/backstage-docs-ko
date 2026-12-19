---
title: 둘러보기
slug: docs/golden-path/plugins/backend/poking-around
description: 기본 백엔드 플러그인의 구조와 기능 둘러보기
---

## 기본 플러그인 기능

방금 만든 플러그인은 기본적으로 간단한 할 일 목록 애플리케이션을 호스팅한다.
`http://localhost:7007/api/todo/todos`에 HTTP API를 노출하며, 이 API로 TODO를 만들고,
기존 TODO를 나열하고, 특정 TODO를 가져올 수 있다. TODO는 메모리에 저장하므로
애플리케이션을 재시작하면 모든 TODO가 사라진다. TODO에 소프트웨어 카탈로그 엔티티를
태그로 달 수도 있으며, 이는 프론트엔드 연동에 유용하다.

이 플러그인을 프로덕션에 쓸 수 있게 만들려면 몇 가지를 조정해야 한다.

1. 재시작해도 사라지지 않도록 TODO를 데이터베이스에 쓴다.
2. 모든 것이 기대한 대로 동작하는지 확인하는 적절한 테스트를 작성한다.
3. 사용자 피드백을 받는다.

<a id="testing-locally"></a>

## 로컬에서 테스트

플러그인을 배포할 수 있게 만들기 전에, 로컬에서 실행하는 방법부터 살펴보자.
백엔드 플러그인의 매니페스트(`plugins/todo-backend/package.json`)를 열어
`scripts` 섹션을 보면 중요한 명령이 몇 가지 있다. 지금 필요한 것은 다음 두 가지다.

1. `yarn start` - `dev/index.ts`의 내용을 백엔드로 사용해 로컬 개발 서버를 시작한다.
2. `yarn test` - 백엔드 플러그인의 모든 테스트를 실행한다.

`plugins/todo-backend` 위치에서 `yarn start`를 실행하면 이 플러그인만을 위한
사용자 정의 백엔드가 시작된다. 이렇게 하면 플러그인만 따로 새 기능을 쉽게
시험해 볼 수 있어 나와 팀의 플러그인 개발과 반복 작업이 단순해진다. 다만 필요한
것을 전체 `packages/backend`에도 추가해야 한다. 여기서 확인할 중요한 로그는
다음과 같다.

```log
2025-06-08T16:14:53.229Z rootHttpRouter info Listening on :7007
```

이 로그는 HTTP 서버가 실행 중이며 테스트 HTTP 요청을 보낼 수 있다는 뜻이다.
좋아하는 HTTP 클라이언트를 꺼내 테스트해 보자.

먼저 깨끗한 상태에서 시작하는지 확인한다. 다음 명령으로 기존 TODO를 모두 나열할
수 있다. 빈 목록이 돌아와야 한다.

```sh
curl http://localhost:7007/api/todo/todos
```

새 TODO를 만들려면 같은 엔드포인트에 POST 요청을 보낸다.

```sh
curl -X POST http://localhost:7007/api/todo/todos \
-H 'Content-Type: application/json; charset=utf-8' \
--data-binary @- << EOF
{
    "title": "My Todo"
}
EOF
```

그다음 모든 TODO를 나열해 새 TODO를 확인한다.

```sh
curl http://localhost:7007/api/todo/todos
```
