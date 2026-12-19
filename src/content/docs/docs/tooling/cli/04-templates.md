---
title: CLI 템플릿
slug: docs/tooling/cli/templates
description: 새 CLI 선언형 템플릿 개요
---

`backstage-cli new` 명령(Backstage 워크스페이스에서는 보통 `yarn new`로 실행한다)은 새 플러그인, 모듈, 라이브러리 패키지를 스캐폴딩한다. 사용할 수 있는 템플릿 목록을 보여 주고 간단한 프롬프트를 거친 뒤, 패키지를 생성하고 의존성을 연결해 워크스페이스에 등록한다.

## 내장 템플릿

다음 템플릿이 기본으로 포함되어 있다.

| 템플릿                              | 설명                                                                                        |
| :---------------------------------- | :------------------------------------------------------------------------------------------ |
| `frontend-plugin` | 새 프론트엔드 플러그인 |
| `frontend-plugin-module` | 기존 프론트엔드 플러그인을 확장하는 새 프론트엔드 모듈 |
| `legacy-frontend-plugin` | 새 프론트엔드 플러그인(레거시 시스템) |
| `backend-plugin` | 새 백엔드 플러그인 |
| `backend-plugin-module` | 기존 백엔드 플러그인을 확장하는 새 백엔드 모듈 |
| `plugin-web-library` | 새 웹 라이브러리 플러그인 패키지 |
| `plugin-node-library` | 새 Node.js 라이브러리 플러그인 패키지 |
| `plugin-common-library` | 새 아이소모픽 공통 플러그인 패키지 |
| `web-library` | 웹 환경용 공유 기능을 내보내는 라이브러리 패키지 |
| `node-library` | Node.js 환경용 공유 기능을 내보내는 라이브러리 패키지 |
| `cli-module` | Backstage CLI에 명령을 추가하는 CLI 모듈 |
| `catalog-processor-module` | 소프트웨어 카탈로그용 프로세서 모듈 |
| `catalog-provider-module` | 소프트웨어 카탈로그용 엔티티 프로바이더 모듈 |
| `scaffolder-backend-module` | @backstage/plugin-scaffolder-backend용 사용자 정의 액션을 내보내는 모듈 |
| `scaffolder-field-extension-module` | Backstage 스캐폴더용 사용자 정의 필드 익스텐션 |
| `permission-policy-module` | permission-backend 플러그인에 사용자 정의 권한 정책을 제공하는 백엔드 모듈 |
| `search-collator-module` | Backstage 검색용 콜레이터 모듈 |

## 설정

`yarn new`의 동작은 루트 `package.json`에서 설정할 수 있다.

```json
{
  "name": "root",
  "backstage": {
    "cli": {
      "new": {
        "globals": {
          "license": "MIT",
          "namePrefix": "@my-org/"
        }
      }
    }
  }
}
```

- `globals` - 생성되는 모든 패키지와 플러그인의 입력을 설정한다.
  - `version` - 생성되는 모든 패키지의 `package.json`에서 `version` 필드 값을 지정한다. 기본값은 `0.1.0`이다.
  - `license` - 생성되는 모든 패키지의 `package.json`에서 `license` 필드 값을 지정한다. 기본값은 `Apache-2.0`이다.
  - `private` - 생성되는 모든 패키지의 `package.json`에서 `private` 필드 값을 지정한다. 기본값은 `true`다.
  - `publishRegistry` - 생성되는 모든 패키지의 `package.json`에서 `publishConfig.registry` 필드 값을 지정한다.
  - `namePrefix` - 전체 패키지 이름을 만들 때 쓰는 접두사다. 기본값은 `@internal/`이다.
  - `namePluginInfix` - 플러그인 패키지의 전체 이름을 만들 때 쓰는 중간 문자열이다. 기본값은 `plugin-`이다.
- `templates` - 사용자 정의 템플릿을 지정한다.
  - 자세한 내용은 [사용자 정의 템플릿 설치](#installing-custom-templates)와 [나만의 CLI 템플릿 만들기](#creating-your-own-cli-templates)를 참고한다.

생성되는 패키지 이름은 `namePrefix`와 `namePluginInfix` 전역 값, 그리고 패키지 역할과 사용자 입력에서 얻는 "기본 이름"을 바탕으로 정해진다. 플러그인 패키지의 최종 이름은 `<namePrefix><namePluginInfix><baseName>`이고, 그 밖의 패키지는 `<namePrefix><baseName>`이다.

예를 들어 플러그인 프론트엔드 패키지 이름을 `@acme/backstage-plugin-<pluginId>`로 만들고 싶다면 다음과 같이 설정한다.

```json
{
  "name": "root",
  "backstage": {
    "cli": {
      "new": {
        "globals": {
          "namePrefix": "@acme/",
          "namePluginInfix": "backstage-plugin-"
        }
      }
    }
  }
}
```

<a id="installing-custom-templates"></a>

## 사용자 정의 템플릿 설치

사용자 정의 템플릿은 로컬 디렉터리에서 설치할 수 있다. 템플릿을 설치하려면 루트 `package.json`의 `backstage.cli.new.templates` 설정 배열에 추가한다.

```json
{
  "name": "root",
  "backstage": {
    "cli": {
      "new": {
        "templates": ["./templates/custom-plugin"]
      }
    }
  }
}
```

`templates` 배열의 각 항목은 `portable-template.yaml` 파일이 있는 디렉터리를 가리키는 상대 경로여야 한다. 경로가 `./`로 시작하면 그대로 사용하고, 그렇지 않으면 `node_modules` 안의 모듈로 해석한다.

`templates` 배열을 정의하면 기본 템플릿 집합을 덮어쓴다. Backstage CLI의 내장 템플릿을 계속 쓰려면 `@backstage/cli-module-new` 패키지 안의 템플릿을 직접 참조한다. 내장 템플릿 전체 목록은 다음과 같다.

```json
{
  "name": "root",
  "backstage": {
    "cli": {
      "new": {
        "templates": [
          "@backstage/cli-module-new/templates/frontend-plugin",
          "@backstage/cli-module-new/templates/frontend-plugin-module",
          "@backstage/cli-module-new/templates/legacy-frontend-plugin",
          "@backstage/cli-module-new/templates/backend-plugin",
          "@backstage/cli-module-new/templates/backend-plugin-module",
          "@backstage/cli-module-new/templates/plugin-web-library",
          "@backstage/cli-module-new/templates/plugin-node-library",
          "@backstage/cli-module-new/templates/plugin-common-library",
          "@backstage/cli-module-new/templates/web-library",
          "@backstage/cli-module-new/templates/node-library",
          "@backstage/cli-module-new/templates/cli-module",
          "@backstage/cli-module-new/templates/catalog-processor-module",
          "@backstage/cli-module-new/templates/catalog-provider-module",
          "@backstage/cli-module-new/templates/scaffolder-backend-module",
          "@backstage/cli-module-new/templates/scaffolder-field-extension-module",
          "@backstage/cli-module-new/templates/permission-policy-module",
          "@backstage/cli-module-new/templates/search-collator-module"
        ]
      }
    }
  }
}
```

:::note
이전 `@backstage/cli/templates/*` 경로는 하위 호환성을 위해 계속 지원하며, 자동으로 `@backstage/cli-module-new/templates/*`로 바뀐다.
:::

<a id="creating-your-own-cli-templates"></a>

## 나만의 CLI 템플릿 만들기

각 템플릿은 자체 디렉터리에 있고, 템플릿을 설명하는 `portable-template.yaml` 파일이 있어야 한다. 템플릿 디렉터리에는 템플릿으로 처리하거나 생성되는 패키지에 복사할 파일도 둘 수 있다.

먼저 프로젝트의 아무 곳에나 새 디렉터리를 만들고 그 안에 `portable-template.yaml`을 만든다. 이 예시에서는 `./templates/custom-plugin/portable-template.yaml`을 쓴다.

```yaml title="in templates/custom-plugin/portable-template.yaml"
name: custom-plugin
role: frontend-plugin
description: Description of my CLI template # optional
values: # optional
  pluginVar: '{{ camelCase pluginId }}Plugin'
```

다음 프로퍼티를 지원한다.

- `name` **(필수)** - 템플릿 이름이다. 사용자가 템플릿을 선택할 때 쓴다.
- `role` **(필수)** - 템플릿의 역할이다. 패키지 역할과 비슷하다. 자세한 내용은 [템플릿 역할](#template-roles)을 참고한다.
- `description` - 이 템플릿이 만드는 패키지 유형에 대한 설명이다.
- `values` - 템플릿 처리 중에 사용할 추가 값의 맵이다. 값 자체도 템플릿으로 처리되며 다른 값을 참조할 수 있다. 키가 `pluginId` 같은 사용자 프롬프트와 일치하면 사용자에게 묻지 않고 그 값을 그대로 사용한다.

다음으로 템플릿에 포함할 다른 파일을 같은 디렉터리에 추가한다. `.hbs` 확장자를 가진 파일을 제외한 모든 파일은 그대로 복사된다. `.hbs` 파일은 [Handlebars](https://handlebarsjs.com/) 템플릿으로 처리되어 `portable-template.yaml` 파일의 값과 `pluginId` 같은 추가 프롬프트 값으로 렌더링된다. 예를 들어 다음 내용으로 `src/index.ts` 파일을 만들 수 있다.

```typescript title="in templates/custom-plugin/src/index.ts.hbs"
export function getPluginId() {
  return '{{ pluginId }}';
}
```

더 많은 예시는 [여기](https://github.com/backstage/backstage/tree/master/packages/cli-module-new/templates)에서 모든 기본 템플릿과 YAML 파일을 볼 수 있다.

템플릿이 준비되면 [설정에 추가](#installing-custom-templates)한다. 이제 `yarn new`를 실행할 때 이 템플릿을 선택할 수 있다.

<a id="template-roles"></a>

### 템플릿 역할

템플릿 YAML 파일의 `role` 프로퍼티는 템플릿이 어떤 입력을 받을지, 새 패키지를 만든 뒤 어떤 작업을 수행할지 결정한다. 다음 역할을 지원한다.

| 역할                     | 프롬프트               | 출력 디렉터리    | 추가 작업                                                                         |
| :----------------------- | :--------------------- | :--------------- | :-------------------------------------------------------------------------------- |
| `frontend-plugin`        | `pluginId`             | `plugins`        | `packages/app`에 의존성을 추가하고 `packages/backend/src/App.tsx`에 항목을 추가한다 |
| `frontend-plugin-module` | `pluginId`, `moduleId` | `plugins`        | `packages/app`에 의존성을 추가한다 |
| `backend-plugin`         | `pluginId`             | `plugins`        | `packages/backend`에 의존성을 추가하고 `packages/backend/src/index.ts`에 항목을 추가한다 |
| `backend-plugin-module`  | `pluginId`, `moduleId` | `plugins`        | `packages/backend`에 의존성을 추가하고 `packages/backend/src/index.ts`에 항목을 추가한다 |
| `web-library`            | `name`                 | `packages`       | 없음 |
| `node-library`           | `name`                 | `packages`       | 없음 |
| `common-library`         | `name`                 | `packages`       | 없음 |
| `plugin-web-library`     | `pluginId`             | `plugins`        | 없음 |
| `plugin-node-library`    | `pluginId`             | `plugins`        | 없음 |
| `plugin-common-library`  | `pluginId`             | `plugins`        | 없음 |

## 의존성 버전 관리

`yarn new` 명령은 리포지터리에 [Backstage Yarn 플러그인](https://github.com/backstage/backstage/tree/master/packages/yarn-plugin)이 설치되어 있는지 자동으로 감지하고, 그에 맞게 의존성 버전을 조정한다.

Backstage Yarn 플러그인이 설치되어 있으면(`.yarnrc.yml`로 감지한다) `yarn new`는 모든 `@backstage/*` 의존성에 `backstage:^` 범위를 생성한다. 이렇게 하면 새 패키지가 `backstage.json` 파일에 정의된 것과 같은 Backstage 버전을 사용한다.

플러그인이 설치되어 있지 않으면 `yarn new`는 모든 의존성에 표준 npm 버전 범위(예: `^1.0.0`)를 사용해 하위 호환성을 유지한다.

플러그인 설치 여부와 관계없이 `yarn.lock` 파일에 있는 `workspace:` 범위는 항상 `backstage:^`와 npm 범위보다 우선한다. 그러면 모노레포 안의 패키지가 가능한 경우 계속 워크스페이스 링크를 사용한다.

그 밖의 의존성은 템플릿이 `versionQuery`에 버전 힌트를 전달할 수 있다(예: `{{versionQuery 'msw' '2.0.0'}}`). 단순 버전 힌트는 캐럿 범위 안의 최솟값으로 취급한다. 즉 메이저 버전이 같거나, `0.x` 힌트라면 마이너 버전이 같아야 한다. `yarn.lock`에 해당 패키지의 semver 범위가 이미 있고 그 범위가 힌트 또는 그보다 새로운 호환 버전으로 해석되면, 그런 범위 중 가장 높은 것을 재사용하므로 새 패키지가 중복을 추가하지 않는다. 예를 들어 힌트 `16.0.0`은 기존 `^16.3.0`을 재사용하지만, 힌트 `14.0.0`은 재사용하지 않고 `^14.0.0`이 된다. 그런 범위가 없으면 힌트를 허용하는 기존 범위를 재사용하고, 그것도 없으면 힌트가 `^14.0.0` 같은 캐럿 범위가 된다. `^16.13.1 || ^17.0.0 || ^18.0.0` 같은 범위 형태의 힌트와 프리릴리스 힌트는 최소 버전 규칙을 건너뛰고 이 대체 규칙만 사용한다.
