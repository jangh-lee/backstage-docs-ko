---
title: 잘 알려진 공개 스킬
description: Backstage 프로젝트가 공개하는 AI 스킬 목록.
---

이 절에서는 Backstage 프로젝트가 [`backstage.io`의 잘 알려진 엔드포인트](https://backstage.io/.well-known/skills/)에 공개한 [AI 스킬](./skills.md)을 나열한다. 다음 명령으로 이 스킬을 리포지터리에 설치할 수 있다.

```bash
npx skills add https://backstage.io
```

## 스킬

### 플러그인 개발

- `frontend-plugin-development`: 새 프론트엔드 시스템에서 프론트엔드 플러그인을 빌드하고, 연결하고, 실행하고, 테스트하기 위한 참고 자료. 플러그인 패키징, 앱 통합, 엔티티 페이지 콘텐츠, 개발용 앱, 테스트, 그리고 나타나지 않거나 시작할 때 실패하는 플러그인의 문제 해결을 다룬다.
- `backend-plugin-development`: 새 백엔드 시스템에서 백엔드 플러그인과 모듈을 개발하기 위한 참고 자료. 현재는 `@backstage/backend-test-utils`를 사용한 테스트를 다루며, 코어 서비스와 자격 증명의 목(mock) 만들기, 실제 데이터베이스·캐시·파일 시스템·원격 서비스를 대상으로 한 테스트를 포함한다.

### 프론트엔드 시스템 마이그레이션

- `new-frontend-system-migration`: Backstage 앱이나 프론트엔드 플러그인, 또는 둘 다를 기존 프론트엔드 시스템에서 새 시스템으로 마이그레이션한다. 하이브리드 앱 마이그레이션과 전체 앱 마이그레이션, 기존 시스템 지원을 유지하는 플러그인과 지원을 없애는 플러그인, 그리고 리포지터리에 앱과 플러그인이 모두 있을 때 따라야 할 순서를 다룬다.

### UI 마이그레이션

- `mui-to-bui-migration`: Backstage 플러그인을 Material UI(MUI)에서 Backstage UI(BUI)로 마이그레이션한다. `@backstage/mui4-to-bui-migration-recipe` codemod를 실행한 뒤 남은 부분을 마무리하거나, 단독 안내를 따라 진행한다. 컴포넌트 매핑, import 갱신, 스타일링 패턴 교체를 다룬다.

### 계측

- `plugin-analytics-instrumentation`: Backstage Analytics API로 Backstage 프론트엔드 플러그인에 분석 이벤트를 계측한다. 이벤트 수집의 추가·검토·확장, 어떤 상호작용에 이벤트가 필요한지 판단하기, 분석 동작 테스트 작성을 다룬다.

### 백엔드 도구

- `onboard-to-openapi-server`: 기존 Backstage 백엔드 플러그인에서 직접 작성한 Express 라우터를 타입이 지정된 OpenAPI 도구로 마이그레이션한다. 선택적으로 타입이 지정된 클라이언트 생성과 라우터 테스트를 OpenAPI 테스트 래퍼로 마이그레이션하는 방법도 다룬다.
