// microsite/sidebars.ts 카테고리 라벨의 한국어 표기. 용어는 번역규칙.md 용어집을 따른다.
// 여기에 없는 라벨은 영어 그대로 사이드바에 나온다(convert.mjs가 목록을 출력한다).
export const KO_LABELS = {
  // 최상위
  Overview: '개요',
  'Getting Started': '시작하기',
  'Golden Paths (experimental)': '골든 패스(실험적)',
  'Core Features': '핵심 기능',
  Integrations: '통합',
  Configuration: '설정',
  Framework: '프레임워크',
  Tutorials: '튜토리얼',
  'Plugins (Legacy)': '플러그인(레거시)',
  FAQ: '자주 묻는 질문',
  Contribute: '기여하기',
  References: '참고 자료',

  // 시작하기
  'Configuring Backstage': 'Backstage 설정',
  'Deploying Backstage': 'Backstage 배포',
  'Using Backstage': 'Backstage 사용',
  'Managing Components': '컴포넌트 관리',

  // 골든 패스
  'Build Backstage': 'Backstage 구축',
  'Create an App': '앱 만들기',
  Plugins: '플러그인',
  'Backend Plugins': '백엔드 플러그인',
  'Frontend Plugins': '프론트엔드 플러그인',
  Deployment: '배포',
  'Adopt Backstage': 'Backstage 도입',

  // 핵심 기능
  AI: 'AI',
  'Auth and Identity': '인증과 아이덴티티',
  'Included providers': '기본 제공 프로바이더',
  Guides: '가이드',
  Kubernetes: '쿠버네티스',
  Notifications: '알림',
  Permissions: '권한',
  'Tutorial: using Permissions in your plugin': '튜토리얼: 플러그인에서 권한 사용하기',
  Search: '검색',
  API: 'API',
  Collators: '콜레이터',
  'Software Catalog': '소프트웨어 카탈로그',
  Concepts: '개념',
  'Setup & Configuration': '설치와 설정',
  Extending: '확장',
  'Extending the model': '모델 확장',
  'External integrations': '외부 통합',
  Reference: '레퍼런스',
  Help: '도움말',
  'Software Templates': '소프트웨어 템플릿',
  'Writing Templates': '템플릿 작성',
  TechDocs: 'TechDocs',
  Engines: '엔진',

  // 통합(제품 이름은 그대로)
  'AWS CodeCommit': 'AWS CodeCommit',
  'AWS S3': 'AWS S3',
  'Azure Blob Storage': 'Azure Blob Storage',
  'Azure DevOps': 'Azure DevOps',
  'Microsoft Entra ID': 'Microsoft Entra ID',
  'Bitbucket Cloud': 'Bitbucket Cloud',
  'Bitbucket Server': 'Bitbucket Server',
  Datadog: 'Datadog',
  Gerrit: 'Gerrit',
  GitHub: 'GitHub',
  GitLab: 'GitLab',
  Gitea: 'Gitea',
  Harness: 'Harness',
  'Google GCS': 'Google GCS',
  Keycloak: 'Keycloak',
  LDAP: 'LDAP',
  Okta: 'Okta',

  // 프레임워크
  'Backend System': '백엔드 시스템',
  'Frontend System': '프론트엔드 시스템',
  Architecture: '아키텍처',
  'Building Backends': '백엔드 만들기',
  'Building Plugins & Modules': '플러그인과 모듈 만들기',
  'Core Services': '코어 서비스',
  'Building Plugins': '플러그인 만들기',
  'Building Apps': '앱 만들기',
  'Utility APIs': '유틸리티 API',
  'Common Libraries': '공통 라이브러리',
  'Backstage CLI': 'Backstage CLI',
  'CLI Modules': 'CLI 모듈',
  'Local Development': '로컬 개발',
  'User Interface': '사용자 인터페이스',
  OpenAPI: 'OpenAPI',

  // 튜토리얼
  'Non-technical': '비기술',
  Technical: '기술',
  Migrations: '마이그레이션',

  // 플러그인(레거시)
  'Backends and APIs': '백엔드와 API',
  Testing: '테스트',
  Publishing: '게시',

  // 참고 자료
  'Designing for Backstage': 'Backstage 디자인',
  'Architecture Decision Records (ADRs)': '아키텍처 결정 기록(ADR)',
}
