---
title: 사용자 정의 필드 익스텐션 작성
description: 직접 필드 익스텐션을 작성하는 방법
---

::::note
이 문서는 새 Backstage 앱의 기본값인 새 프론트엔드 시스템을 기준으로 작성했다.
Backstage 앱이 아직 기존 프론트엔드 시스템을 쓴다면
[이 가이드의 기존 프론트엔드 시스템 버전](./writing-custom-field-extensions--old.md)을
읽는다.
::::

사용자에게서 입력을 받는 일은 스캐폴딩 과정과 소프트웨어 템플릿 전체에서
아주 큰 부분을 차지한다. 내장 컴포넌트와 필드만으로는 부족할 때가 있고,
사용자가 보는 폼을 상황에 더 잘 맞는 입력으로 풍부하게 만들고 싶을 때도 있다.

이럴 때 `Custom Field Extensions`를 쓴다.

사용자 정의 필드 익스텐션을 쓰면 직접 만든 `React` 컴포넌트를 보여 주고 이를 이용해
JSON 스키마의 상태를 제어할 수 있으며, 데이터를 검증하는 검증 함수도 직접 제공할 수 있다.

## 필드 익스텐션 만들기

필드 익스텐션은 ID, `React` 컴포넌트, `validation` 함수를 모듈 방식으로
하나로 묶는 수단이며, 이렇게 묶은 것을 Backstage 앱에 익스텐션으로
등록할 수 있다.

`@backstage/plugin-scaffolder-react/alpha`의 `FormFieldBlueprint`와
`createFormField`를 함께 써서 필드 익스텐션을 직접 만들 수 있다. `createFormField`는
컴포넌트, 검증, 선택적 스키마의 타입을 지정한다.

예시로 문자열이 `Kebab-case` 패턴인지 검증하는 컴포넌트를 만들어 보자.

먼저 컴포넌트와 검증 함수를 만든다.

```tsx
// packages/app/src/scaffolder/ValidateKebabCase/ValidateKebabCaseExtension.tsx
import { FieldExtensionComponentProps } from '@backstage/plugin-scaffolder-react';
import type { FieldValidation } from '@rjsf/utils';
import FormControl from '@material-ui/core/FormControl';
import FormHelperText from '@material-ui/core/FormHelperText';
import Input from '@material-ui/core/Input';
import InputLabel from '@material-ui/core/InputLabel';

export const ValidateKebabCase = ({
  onChange,
  rawErrors,
  required,
  formData,
}: FieldExtensionComponentProps<string>) => {
  return (
    <FormControl
      margin="normal"
      required={required}
      error={rawErrors?.length > 0 && !formData}
    >
      <InputLabel htmlFor="validateName">Name</InputLabel>
      <Input
        id="validateName"
        aria-describedby="entityName"
        onChange={e => onChange(e.target?.value)}
      />
      <FormHelperText id="entityName">
        Use only letters, numbers, hyphens and underscores
      </FormHelperText>
    </FormControl>
  );
};

export const validateKebabCaseValidation = (
  value: string,
  validation: FieldValidation,
) => {
  const kebabCase = /^[a-z0-9-_]+$/g.test(value);

  if (kebabCase === false) {
    validation.addError(
      `Only use letters, numbers, hyphen ("-") and underscore ("_").`,
    );
  }
};
```

그다음 `FormFieldBlueprint`와 `createFormField`로 익스텐션을 만든다.

```tsx
// packages/app/src/scaffolder/ValidateKebabCase/extensions.ts
import {
  FormFieldBlueprint,
  createFormField,
} from '@backstage/plugin-scaffolder-react/alpha';
import {
  ValidateKebabCase,
  validateKebabCaseValidation,
} from './ValidateKebabCaseExtension';

export const ValidateKebabCaseFieldExtension = FormFieldBlueprint.make({
  name: 'validate-kebab-case',
  params: {
    field: async () =>
      createFormField({
        name: 'ValidateKebabCase',
        component: ValidateKebabCase,
        validation: validateKebabCaseValidation,
      }),
  },
});
```

```tsx
// packages/app/src/scaffolder/ValidateKebabCase/index.ts
export { ValidateKebabCaseFieldExtension } from './extensions';
```

익스텐션을 만들었으면 프론트엔드 모듈로 감싸 `createApp`에 전달해 앱에 설치한다.

```tsx title="packages/app/src/scaffolder/scaffolderModule.ts"
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { ValidateKebabCaseFieldExtension } from './ValidateKebabCase';

export const scaffolderCustomizations = createFrontendModule({
  pluginId: 'scaffolder',
  extensions: [ValidateKebabCaseFieldExtension],
});
```

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import { scaffolderCustomizations } from './scaffolder/scaffolderModule';

const app = createApp({
  features: [scaffolderCustomizations],
});

export default app.createRoot();
```

### 비동기 검증 함수

검증 함수는 비동기일 수 있으며, [필드 검증 컨텍스트](https://backstage.io/api/stable/types/_backstage_plugin-scaffolder-react.index.CustomFieldValidator.html)의 `ApiHolder`로 [유틸리티 API](https://backstage.io/docs/api/utility-apis/)를 쓸 수 있다. 다음 예시는 `catalogApiRef`로 제출된 값(이 시나리오에서는 엔티티 참조)이 카탈로그에 있는지 확인한다.

```tsx
import { FieldValidation } from '@rjsf/utils';
import { ApiHolder } from '@backstage/core-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';

export const customFieldExtensionValidator = async (
  value: string,
  validation: FieldValidation,
  context: { apiHolder: ApiHolder },
) => {
  const catalogApi = context.apiHolder.get(catalogApiRef);

  if ((await catalogApi?.getEntityByRef(value)) === undefined) {
    validation.addError('Entity not found');
  }
};
```

## 사용자 정의 필드 익스텐션 사용하기

등록하고 나면 템플릿에서 `ui:field` 속성으로 사용자 정의 필드 익스텐션의
이름을 참조할 수 있다.

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: Test template
  title: Test template with custom extension
  description: Test template
spec:
  parameters:
    - title: Fill in some steps
      required:
        - name
      properties:
        name:
          title: Name
          type: string
          description: My custom name for the component
          ui:field: ValidateKebabCase
  steps:
  [...]
```

## 다른 필드의 데이터에 접근하기

사용자 정의 필드 익스텐션은 폼 컨텍스트로 폼의 다른 필드 데이터를 읽을 수 있다. 결합도가
높아지므로 권장하지 않지만, 그래도 가장 합리적인 해결책일 때가
있다.

```tsx
import {
  FormFieldBlueprint,
  createFormField,
} from '@backstage/plugin-scaffolder-react/alpha';
import { FieldExtensionComponentProps } from '@backstage/plugin-scaffolder-react';

const CustomFieldExtensionComponent = (props: FieldExtensionComponentProps<string[]>) => {
  const { formData } = props.formContext;
  ...
};

const CustomFieldExtension = FormFieldBlueprint.make({
  name: 'custom-field',
  params: {
    field: async () =>
      createFormField({
        name: 'custom-field',
        component: CustomFieldExtensionComponent,
        validation: ...,
      }),
  },
});
```

## 사용자 정의 필드 익스텐션 미리 보기

작성한 사용자 정의 필드 익스텐션은 Backstage UI의 Custom Field Explorer에서 미리 볼 수 있다
(기본적으로 `/create/edit` 라우트로 접근한다).

![Custom Field Explorer 화면](../../assets/software-templates/custom-field-explorer.png)

새 사용자 정의 필드 익스텐션을 탐색기에서 쓸 수 있게 하려면 다음 예시처럼 필드의 입력/출력 타입을
설명하는 JSON 스키마를 정의해야 한다.

```tsx
// packages/app/src/scaffolder/MyCustomExtensionWithOptions/MyCustomExtensionWithOptions.tsx
import { TextField } from '@backstage/ui';
import { FieldExtensionComponentProps } from '@backstage/plugin-scaffolder-react';

export const MyCustomExtensionWithOptionsSchema = {
  uiOptions: {
    type: 'object',
    properties: {
      focused: {
        description: 'Whether to focus this field',
        type: 'boolean',
      },
    },
  },
  returnValue: { type: 'string' },
};

export const MyCustomExtensionWithOptions = ({
  onChange,
  rawErrors,
  required,
  formData,
  uiSchema,
}: FieldExtensionComponentProps<string, { focused?: boolean }>) => {
  const focused = uiSchema['ui:options']?.focused;

  return (
    <TextField
      label="My custom field"
      isRequired={required}
      isInvalid={rawErrors?.length > 0 && !formData}
      autoFocus={focused}
      value={formData ?? ''}
      onChange={onChange}
    />
  );
};
```

```tsx
// packages/app/src/scaffolder/MyCustomExtensionWithOptions/extensions.ts
import {
  FormFieldBlueprint,
  createFormField,
} from '@backstage/plugin-scaffolder-react/alpha';
import {
  MyCustomExtensionWithOptions,
  MyCustomExtensionWithOptionsSchema,
} from './MyCustomExtensionWithOptions';

export const MyCustomFieldWithOptionsExtension = FormFieldBlueprint.make({
  name: 'MyCustomExtensionWithOptions',
  params: {
    field: async () =>
      createFormField({
        name: 'MyCustomExtensionWithOptions',
        component: MyCustomExtensionWithOptions,
        schema: MyCustomExtensionWithOptionsSchema,
      }),
  },
});
```

스키마는 [zod](https://github.com/colinhacks/zod) 같은 라이브러리로 정의하고, 제공되는
`makeFieldSchemaFromZod` 헬퍼 함수로 JSON 스키마와 필드 props 타입을 함께 생성하기를
권장한다. 그러면 정의를 중복해서 쓰지 않아도 된다.

```tsx
// packages/app/src/scaffolder/MyCustomExtensionWithOptions/MyCustomExtensionWithOptions.tsx
import { TextField } from '@backstage/ui';
import { z } from 'zod/v3';
import { makeFieldSchemaFromZod } from '@backstage/plugin-scaffolder';

const MyCustomExtensionWithOptionsFieldSchema = makeFieldSchemaFromZod(
  z.string(),
  z.object({
    focused: z.boolean().optional().describe('Whether to focus this field'),
  }),
);

export const MyCustomExtensionWithOptionsSchema =
  MyCustomExtensionWithOptionsFieldSchema.schema;

type MyCustomExtensionWithOptionsProps =
  typeof MyCustomExtensionWithOptionsFieldSchema.type;

export const MyCustomExtensionWithOptions = ({
  onChange,
  rawErrors,
  required,
  formData,
  uiSchema,
}: MyCustomExtensionWithOptionsProps) => {
  const focused = uiSchema['ui:options']?.focused;

  return (
    <TextField
      label="My custom field"
      isRequired={required}
      isInvalid={rawErrors?.length > 0 && !formData}
      autoFocus={focused}
      value={formData ?? ''}
      onChange={onChange}
    />
  );
};
```
