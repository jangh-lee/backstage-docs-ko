---
title: Backstage 소프트웨어 템플릿
description: Backstage의 소프트웨어 템플릿은 Backstage 안에서 컴포넌트를 만들도록 돕는 도구다
sidebar:
  label: 개요
---

Backstage의 소프트웨어 템플릿(Software Templates)은 Backstage 안에서 컴포넌트를
만들도록 돕는 도구다. 기본적으로 코드 뼈대(skeleton)를 불러오고, 일부 변수를
템플릿에 채워 넣은 뒤, GitHub나 GitLab 같은 로케이션에 템플릿 결과를 게시할 수 있다.

:::caution[중요]

사용자 정의 스캐폴더(Scaffolder) 액션을 만들 때는 액션 ID에 kebab-case 대신 **camelCase를 쓴다**. `fetch-component-id`처럼 대시가 들어간 액션 ID를 쓰면 `${{ steps.fetch-component-id.output.componentId }}` 같은 템플릿 표현식이 `NaN`을 반환한다. JavaScript 표현식에서 대시가 빼기 연산자로 평가되기 때문이다.

자세한 내용은 [사용자 정의 액션 작성 가이드](./writing-custom-actions.md#naming-conventions)를 참고한다.

:::

## 사전 요구 사항

이 문서는 [Backstage 시작하기](../../getting-started/index.md) 절을 이미 살펴봤고, Backstage를 로컬에서 실행할 수 있거나 어딘가에 배포해 두었다고 가정한다.

## 시작하기

Backstage로 가져온 소프트웨어 템플릿은 `/create`에서 찾을 수 있다.

Backstage를 로컬에서 실행 중이라면 주소는 `http://localhost:3000/create`이다.

들어가면 다음과 비슷한 화면이 보인다.

![만들기 화면](../../assets/software-templates/create.png)

## 템플릿 선택

만들려는 템플릿을 선택하면 다음 페이지로 이동한다. 이 페이지는 템플릿마다
다르게 보일 수도 있다. 템플릿마다 서로 다른 입력 변수를 요청할 수 있고, 입력한
값은 내부적으로 템플릿 처리기(templater)에 전달된다.

![변수 입력](../../assets/software-templates/template-picked.png)

템플릿은 보통 여러 단계로 이루어지고, 단계마다 필수 또는 선택 입력을 따로 둘 수 있다. 아래 그림에서는 GitHub 리포지터리 정보를 입력하라는 요청이 나온다.

![Backstage 변수 입력](../../assets/software-templates/template-picked-2.png)

## 검토 페이지

템플릿을 실행하기 전에 요약 페이지로 이동하며, 여기서 입력한 값을 확인할 수 있다.

올바른 정보를 입력했는지 다시 확인하기 좋은 시점이며, 필요하면 뒤로 돌아가 입력값을 바꿀 수 있다.

![검토](../../assets/software-templates/review.png)

## 템플릿 실행

입력값이 마음에 들면 `Create` 버튼을 눌러 템플릿을 실행한다.

![템플릿 실행 중](../../assets/software-templates/running.png)

## 성공

템플릿 실행이 끝나면 성공 페이지로 이동하며, 여기서 템플릿 실행 결과를 볼 수 있다.

![템플릿 완료](../../assets/software-templates/complete.png)

## 실패

실패하면 각 섹션을 눌러 실패한 단계의 로그를 볼 수 있다. 디버깅할 때
도움이 된다.

실행 중인 프로세스를 취소할 수도 있다. "Cancel" 버튼을 누르면 태스크에 중단 시그널이
전달되고 이후 단계는 실행되지 않는다. 현재 단계는 취소를 지원하는 경우에만
취소된다.

![템플릿 실패](../../assets/software-templates/failed.png)

## 결과 보기

위 스크린샷처럼 템플릿 실행이 성공적으로 끝나면 링크 두 개가 나온다. 링크를 누르면 템플릿으로 만든 리포지터리로 이동한다.

## 기존 컴포넌트 등록 버튼 비활성화

사용자에게 `Register Existing Component` 버튼을 숨기고 싶은 상황이
있을 수 있다.

이렇게 하려면 `app-config.yaml`에서 라우트 바인딩을 비활성화한다.

```yaml title="app-config.yaml"
app:
  routes:
    bindings:
      scaffolder.registerComponent: false
```

변경하고 나면 더 이상 버튼이 보이지 않는다.

## 템플릿 태스크 목록

템플릿을 실행할 때마다 고유 ID로 식별되는 별도의 태스크로 취급된다. 이전에 실행한 템플릿 태스크 목록을 보려면 "Create" 페이지로 가서 컨텍스트 메뉴(오른쪽 위의 세로 줄임표, 즉 '케밥 메뉴' 아이콘)에서 "Task List"를 연다.

![템플릿 태스크 목록](../../assets/software-templates/template-task-list.png)

## 다시 시작

이전에 실행한 템플릿을 다시 실행하려면 템플릿 태스크 페이지로 간다. 원하는 태스크를 찾아 컨텍스트 메뉴에서 "Start Over"를 선택한다.

![템플릿 다시 시작](../../assets/software-templates/template-start-over.png)

이 액션은 선택한 템플릿을 새로 실행한다. 이전 실행과 같은 파라미터가 미리 채워지지만, 다시 실행하기 전에 수정할 수 있다.

템플릿 실행이 실패했을 때도 "Start Over"로 템플릿을 다시 실행할 수 있다. 원래 실행의 파라미터가 미리 채워지며, 다시 시도하기 전에 필요한 대로 조정할 수 있다.

## 직접 실행해 보고 싶다면

[Backstage 데모 사이트](https://demo.backstage.io/create)에 실행해 볼 수 있는 템플릿이 있다. 이 문서의 스크린샷도 여기서 찍었다.
