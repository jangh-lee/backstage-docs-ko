---
title: 번역 모듈
description: 번역 메시지를 관리하는 CLI 명령.
---

번역 모듈(`@backstage/cli-module-translations`)은 번역 메시지를 내보내고 가져오는 명령을 제공한다. Backstage 앱의 국제화 워크플로를 지원한다. 번역 워크플로의 자세한 내용은 [국제화](../../plugins/internationalization.md) 문서를 참고한다.

## translations export

앱과 앱의 모든 프론트엔드 플러그인에서 번역 메시지를 JSON 파일로 내보낸다. 이 명령은 리포지터리 루트가 아니라 패키지 디렉터리(예: `packages/app`) 안에서 실행해야 한다.

이 명령은 의존성 트리의 모든 `TranslationRef` 정의를 찾고, TypeScript 타입 시스템으로 기본 메시지를 추출해 매니페스트와 함께 JSON 파일로 쓴다.

```text
Usage: backstage-cli translations export [options]

Options:
  --output <dir>       Output directory for exported messages and manifest (default: "translations")
  --pattern <pattern>  File path pattern for message files relative to the output
                       directory, with {id} and {lang} placeholders
                       (default: "messages/{id}.{lang}.json")
  -h, --help           display help for command
```

### 예시

기본 설정으로 번역을 내보낸다.

```bash
cd packages/app
yarn backstage-cli translations export
```

언어별 디렉터리로 묶어서 내보낸다.

```bash
yarn backstage-cli translations export --pattern '{lang}/{id}.json'
```

## translations import

번역한 JSON 파일에서 번역 리소스 연결 코드를 생성한다. `translations export`가 만든 매니페스트와 번역 메시지 파일을 읽어, 번역한 참조마다 `TranslationResource` 객체를 만드는 TypeScript 모듈을 생성한다.

내보낼 때 쓴 파일 패턴은 매니페스트에 저장되며, 가져오기 명령이 자동으로 사용한다.

```text
Usage: backstage-cli translations import [options]

Options:
  --input <dir>    Input directory containing the manifest and translated message files (default: "translations")
  --output <path>  Output path for the generated wiring module (default: "src/translations/resources.ts")
  -h, --help       display help for command
```

### 예시

기본 설정으로 연결 코드를 생성한다.

```bash
cd packages/app
yarn backstage-cli translations import
```
