---
title: 플러그인에 검색 통합하기
description: Backstage 플러그인에 검색을 통합하는 방법
---

:::caution[레거시 문서]

이 절은 레거시 플러그인 문서에 속한다. 여기서 설명하는 백엔드 검색 콜레이터 패턴은 새 백엔드 시스템을 사용하며 지금도 유효하다. 프론트엔드 검색 경험 예시는 기존 프론트엔드 시스템 API를 사용한다.

:::

Backstage 검색 플랫폼은 플러그인 개발자가 플러그인 안에서 검색 경험을 제공하는 데 필요한 API와 인터페이스를 주도록 설계되었다. 기반이 되는 구체적인 검색 기술은 추상화하고, 선택은 애플리케이션 통합 담당자에게 맡긴다.

이 페이지에서는 플러그인에서 Backstage 검색 플랫폼을 활용하는 개념과 튜토리얼을 소개한다.

## 검색 플랫폼에 데이터 제공하기

### 콜레이터 만들기

> [콜레이터(collator)](../features/search/concepts.md#collators)가 무엇인지 알면 만드는 데 도움이 된다.

데이터베이스에 FAQ 스니펫을 저장하는 플러그인이 있다고 하자. 다른 엔지니어가 질문과 답변을 쉽게 찾을 수 있게 하려면 검색 플랫폼이 이를 인덱싱해야 한다. FAQ 스니펫은 `backstage.example.biz/faq-snippets` 같은 URL에서 볼 수 있다고 하자.

검색 플랫폼은 바로 이 일을 하는 인터페이스(`@backstage/plugin-search-common` 패키지의 `DocumentCollatorFactory`)를 제공한다. 각 항목을 "문서"로 등록하는 방식으로 동작하며, 문서 하나가 나중에 검색 결과 하나가 된다.

> 확신이 서지 않거나 모범 사례를 따르고 싶다면 동작하는 예시를 참고할 수 있다. 예를 들어 [StackOverflowQuestionsCollatorFactory](https://github.com/backstage/backstage/blob/master/plugins/search-backend-module-stack-overflow-collator/src/collators/StackOverflowQuestionsCollatorFactory.ts)가 있다.

#### 1. 콜레이터 모듈 패키지 만들기

Backstage 인덱스 레지스트리에 FAQ 콜레이터를 추가하려면 [플러그인 모듈](https://backstage.io/docs/backend-system/building-plugins-and-modules/index#modules)을 만들어야 한다. 가장 좋은 방법은 `yarn new` 명령으로 별도 패키지(예: `plugins/search-backend-module-faq-snippets-collator`)에 만드는 것이다.

1. Backstage 프로젝트 루트 디렉터리로 이동해 `yarn new`를 실행한다.
2. 무엇을 만들지 물으면 `backend-module`을 선택하고 엔터를 누른다.
3. 플러그인 ID로 `search`를, 모듈 ID로 `faq-snippets-collator`를 입력한다.
4. 프로젝트의 "plugins" 디렉터리에 `search-backend-module-faq-snippets-collator` 폴더가 만들어진다.

#### 2. 콜레이터 의존성 설치하기

모듈에서 몇 가지 라이브러리를 사용하므로 플러그인 모듈의 의존성에 추가한다.

```sh
# Git 명령줄로 새 브랜치를 만든다
git checkout -b tutorials/new-faq-snippets-collator

# 인터페이스가 들어 있는 패키지를 설치한다
yarn workspace @internal/backstage-plugin-search-backend-module-faq-snippets-collator add @backstage/plugin-search-common @backstage/plugin-search-backend-node
```

#### 3. Backstage 앱 설정 사용하기

새 콜레이터는 프로젝트 루트 폴더에 있는 Backstage `app-config.yaml` 파일의 설정을 직접 사용하면 편리하다.

```yaml
faq:
  baseUrl: https://backstage.example.biz/faq-snippets
```

콜레이터를 실행할 스케줄은 선택 사항이다. 정의하지 않으면 콜레이터 팩토리 코드의 값이 기본으로 쓰인다([5. 콜레이터 팩토리 구현하기](#5-콜레이터-팩토리-구현하기) 참고).

```yaml
faq:
  baseUrl: https://backstage.example.biz/faq-snippets
  /* highlight-add-start */
  schedule:
    # cron, ISO 기간, 코드에서 쓰는 "사람이 읽는 기간"을 지원한다
    frequency: { minutes: 30 }
    # ISO 기간, 코드에서 쓰는 "사람이 읽는 기간"을 지원한다
    timeout: { minutes: 3 }
  /* highlight-add-end */
```

#### 4. 콜레이터 문서 타입 정의하기

FAQ 항목에서 문서를 생성하려면 먼저, 항목을 검색 결과로 표시하는 데 필요한 모든 정보를 담은 문서 타입을 정의해야 한다. 앞에서 설치한 `@backstage/plugin-search-common` 패키지에는 확장해서 쓸 수 있는 `IndexableDocument` 타입이 있다.

`plugins/search-backend-module-faq-snippets-collator/src/types.ts` 파일을 새로 만들고 다음 내용을 붙여 넣는다.

```ts
import { IndexableDocument } from '@backstage/plugin-search-common';

export interface FaqSnippetDocument extends IndexableDocument {
  answered_by: string;
}
```

#### 5. 콜레이터 팩토리 구현하기

FAQ를 `https://backstage.example.biz/faq-snippets` URL에서 가져올 수 있고, JSON 응답 형식이 다음과 같다고 하자.

```json
{
  "items": [
    {
      "id": 42,
      "question": "What is The Answer to the Ultimate Question of Life, the Universe, and Everything?",
      "answer": "Forty-two",
      "user": "Deep Thought"
    }
  ]
}
```

새 문서 타입을 사용하는 FAQ 콜레이터 팩토리의 구현 예시는 다음과 같으며, `plugins/search-backend-module-faq-snippets-collator/src/factory.ts` 파일에 둔다.

```ts
import { Readable } from 'stream';
import {
  LoggerService,
  RootConfigService,
} from '@backstage/backend-plugin-api';
import { DocumentCollatorFactory } from '@backstage/plugin-search-common';
import { FaqSnippetDocument } from './types';

const DEFAULT_BASE_URL = 'https://backstage.example.biz/faq-snippets';

export class FaqSnippetsCollatorFactory implements DocumentCollatorFactory {
  public readonly type: string = 'faq-snippets';
  private readonly baseUrl: string;
  private readonly logger: LoggerService;

  private constructor(options: { logger: LoggerService; baseUrl: string }) {
    this.baseUrl = options.baseUrl;
    this.logger = options.logger;
  }

  static fromConfig(
    config: RootConfigService,
    options: {
      logger: LoggerService;
    },
  ) {
    const baseUrl = config.getOptionalString('faq.baseUrl') ?? DEFAULT_BASE_URL;
    return new FaqSnippetsCollatorFactory({ ...options, baseUrl });
  }

  async getCollator() {
    return Readable.from(this.execute());
  }

  async *execute(): AsyncGenerator<FaqSnippetDocument> {
    this.logger.info(`Fetching faq snippets from ${this.baseUrl}`);
    const response = await fetch(this.baseUrl);
    const data = await response.json();
    for (const faq of data.items) {
      yield {
        title: faq.question,
        location: `/faq-snippets/${faq.id}`,
        text: faq.answer,
        answered_by: faq.user,
      };
    }
  }
}
```

#### 6. 콜레이터 플러그인 모듈 구현하기

이제 검색 백엔드 플러그인을 FAQ 스니펫 콜레이터 팩토리에 연결해야 한다. `module.ts` 파일을 아래 내용으로 바꾼다.

```ts title='plugins/search-backend-module-faq-snippets-collator/src/module.ts'
import {
  coreServices,
  createBackendModule,
  readSchedulerServiceTaskScheduleDefinitionFromConfig,
} from '@backstage/backend-plugin-api';
import { searchIndexRegistryExtensionPoint } from '@backstage/plugin-search-backend-node/alpha';
import { FaqSnippetsCollatorFactory } from './factory';

export const searchFaqSnippetsCollatorModule = createBackendModule({
  pluginId: 'search',
  moduleId: 'faq-snippets-collator',
  register(env) {
    env.registerInit({
      deps: {
        config: coreServices.rootConfig,
        logger: coreServices.logger,
        scheduler: coreServices.scheduler,
        indexRegistry: searchIndexRegistryExtensionPoint,
      },
      async init({ config, logger, scheduler, indexRegistry }) {
        const defaultSchedule = {
          frequency: { minutes: 10 },
          timeout: { minutes: 15 },
          initialDelay: { seconds: 3 },
        };

        const schedule = config.has('faq.schedule')
          ? readSchedulerServiceTaskScheduleDefinitionFromConfig(
              config.getConfig('faq.schedule'),
            )
          : defaultSchedule;

        indexRegistry.addCollator({
          schedule: scheduler.createScheduledTaskRunner(schedule),
          factory: FaqSnippetsCollatorFactory.fromConfig(config, { logger }),
        });
      },
    });
  },
});
```

위 코드는 모듈을 등록한다. Backstage 백엔드가 이 모듈을 초기화하면 FAQ 스니펫 콜레이터를 검색 인덱스 레지스트리에 추가한다. 이제 `index.ts` 파일에서 모듈을 기본 내보내기로 내보낸다.

```ts title='plugins/search-backend-module-faq-snippets-collator/src/index.ts'
export { searchFaqSnippetsCollatorModule as default } from './module';
```

#### 7. 콜레이터 모듈 설치하기

새로 만든 모듈을 다음과 같이 백엔드 패키지 의존성에 추가한다.

```sh
yarn --cwd packages/backend add @internal/backstage-plugin-search-backend-module-faq-snippets-collator
```

그다음 Backstage 백엔드 인스턴스에 모듈을 설치한다.

```ts title='packages/backend/src/index.ts'
import { createBackend } from '@backstage/backend-defaults';
//...
const backend = createBackend();
// 검색 백엔드 플러그인 설치
backend.add(import('@backstage/plugin-search-backend'));
// 새로 만든 FAQ 스니펫 콜레이터 모듈 설치
backend.add(
  import(
    '@internal/backstage-plugin-search-backend-module-faq-snippets-collator'
  ),
);
//...
backend.start();
```

#### 8. 콜레이터 코드 테스트하기

구현이 기대한 대로 동작하는지 확인하려면 테스트를 추가한다. 편의를 위해 [`TestPipeline`](https://backstage.io/api/stable/classes/_backstage_plugin-search-backend-node.index.TestPipeline.html) 유틸리티가 있다. 사용자 정의 콜레이터를 끼워 넣을 수 있는 파이프라인을 에뮬레이션한다.

예시는 [DefaultTechDocsCollatorFactory 테스트](https://github.com/backstage/backstage/blob/de294ce5c410c9eb56da6870a1fab795268f60e3/plugins/techdocs-backend/src/search/DefaultTechDocsCollatorFactory.test.ts)를 참고한다.

[Backstage 플러그인 모듈 테스트하는 방법](../backend-system/building-plugins-and-modules/02-testing.md) 문서도 볼 수 있다.

#### 9. 로컬에서 콜레이터 실행하기

Backstage 프로젝트의 루트 폴더에서 `yarn start`를 실행하고 다음과 같은 로그를 찾는다.

```sh
[backend]: YYYY-MM-DDTHH:MM:SS.000Z search info Registered scheduled task: search_index_faq_snippets, {"version":2,"cadence":"PT10M","initialDelayDuration":"PT3S","timeoutAfterDuration":"PT15M"} task=search_index_faq_snippets
[backend]: YYYY-MM-DDTHH:MM:SS.000Z search info Collating documents for faq-snippets via FaqSnippetsCollatorFactory documentType=faq-snippets
[backend]: YYYY-MM-DDTHH:MM:SS.000Z search info Fetching faq snippets from https://backstage.example.biz/faq-snippets
[backend]: YYYY-MM-DDTHH:MM:SS.000Z search info Collating documents for faq-snippets succeeded documentType=faq-snippets
```

콜레이터 태스크가 시작되어 성공적으로 완료되었다는 뜻이다. <http://localhost:3000>에 접속해 로그인하고 'All' 탭을 선택한 뒤, 검색창에 스니펫 제목 중 하나를 입력한다.

스니펫 결과가 나타나야 한다.

#### 10. 다른 사람이 플러그인의 콜레이터를 찾을 수 있게 하기

다른 도입 조직이 콜레이터를 찾을 수 있게 하려면, [검색에 통합된 플러그인](https://backstage.io/docs/features/search/#plugins-integrated-with-backstage-search) 목록에 추가한다.

## 플러그인에 검색 경험 만들기

코어 검색 플러그인은 앱 통합 담당자가 전역 검색 경험을 구성할 수 있게 하는 컴포넌트와 익스텐션을 제공한다. 그래도 플러그인 안에서만 쓰는 더 좁은 검색 경험이 필요할 수 있다. 플러그인이 제공하는 문서에 초점을 맞춘 자동 완성 방식의 검색창이 그 예다([TechDocsSearch](https://github.com/backstage/backstage/blob/master/plugins/techdocs/src/search/components/TechDocsSearch.tsx) 컴포넌트가 이에 해당한다). 페이지의 다른 요소와 맥락상 관련된 링크 목록을 보여 주는 위젯처럼 더 추상적일 수도 있다.

### 검색 경험 개념

다음 상위 수준 개념을 알면 플러그인 안의 검색 경험을 만드는 데 도움이 된다.

- 모든 검색 경험은 `@backstage/plugin-search-react`가 제공하는 `<SearchContextProvider>`로 감싸야 한다. 이 컨텍스트는 검색 쿼리를 수행하고 결과를 표시하는 데 필요한 상태를 추적한다. 쿼리 입력(예: `term`이나 `filter` 값)이 갱신되면 갱신된 쿼리가 실행되고 `results`가 새로 고쳐진다. 자세한 내용은 [SearchContextValue](https://backstage.io/api/stable/types/_backstage_plugin-search-react.index.SearchContextValue.html)를 참고한다.
- 이 상태는 `@backstage/plugin-search-react`가 함께 내보내는 `useSearch()` 훅으로 수정하거나 사용할 수 있다.
- 더 직접적인 검색 경험을 위해 재사용 가능한 컴포넌트를 가져와 플러그인 안에서 하나의 경험으로 조합할 수 있다(예: `<SearchBar />`, `<SearchFilter.Checkbox />`). 이런 컴포넌트는 [Backstage의 스토리북](https://backstage.io/storybook/?path=/story/plugins-search-searchbar--default)에서 모두 볼 수 있다.

### 검색 경험 튜토리얼

다음 튜토리얼은 플러그인의 의존성에 아직 없을 수 있는 패키지와 플러그인을 사용한다. 사용하기 전에 먼저 추가해야 한다.

- [`@backstage/plugin-search-react`](https://www.npmjs.com/package/@backstage/plugin-search-react) - 여러분의 플러그인을 포함한 모든 프론트엔드 플러그인이 공유하는 컴포넌트, 훅, 타입이 들어 있는 패키지다.
- [`@backstage/plugin-search`](https://www.npmjs.com/package/@backstage/plugin-search) - 앱 통합 담당자가 전역 검색 경험을 구성하는 데 쓰는 메인 검색 플러그인이다. <!-- todo(@backstage/techdocs-core): remove all references to @backstage/plugin-search once #11676 is resolved -->
- [`@backstage/core-components`](https://www.npmjs.com/package/@backstage/core-components) - Backstage에서 만드는 다양한 경험에 유용한 범용 컴포넌트가 들어 있는 패키지다.

#### 개선된 "404" 페이지 경험

사용자가 _위젯_을 관리하는 플러그인이 있다고 하자. 위젯은 `backstage.example.biz/widgets/{widgetName}` 같은 URL에서 볼 수 있다. 어느 시점에 위젯 이름이 바뀌면 채팅 시스템, 위키, 브라우저 북마크에서 그 위젯 페이지로 가는 링크가 오래되어 오류나 404가 발생한다.

깨진 페이지나 일반적인 "누군가 마이크를 떨어뜨린 것 같네요" 404 페이지 대신, 관련 있을 만한 위젯 목록을 보여 주면 어떨까?

```javascript
import { Link } from '@backstage/core-components';
import { SearchResult } from '@backstage/plugin-search';
import { SearchContextProvider } from '@backstage/plugin-search-react';

export const Widget404Page = ({ widgetName }) => {
  // 이 값을 <SearchContextProvider>에 전달하면, 주어진 widgetName을 검색어로
  // 사용해 미리 필터링한 검색을 실행한다. "widget" 유형의 검색 결과에만
  // 초점을 맞추고 다른 필터는 없다.
  const preFiltered = {
    term: widgetName,
    types: ['widget'],
    filters: {},
  };

  return (
    <SearchContextProvider initialState={preFiltered}>
      {/* <SearchResult> 컴포넌트로 결과를 순회하며
          가장 적합한 방식으로 표시할 수 있다! */}
      <SearchResult>
        {({ results }) => (
          {results.map(({ document }) => (
            <Link to={document.location} key={document.location}>
              {document.title}
            </Link>
          ))}
        )}
      <SearchResult>
    </SearchContextProvider>
  );
);
```

모든 검색 경험에 사용자 입력이 필요한 것은 아니다. 이처럼 사용자에게 입력 컨트롤을 주지 않고도 Backstage 검색 플랫폼의 프론트엔드 프레임워크를 활용할 수 있다.

#### 간단한 검색 페이지

물론 플러그인에서 기능을 더 갖춘 검색 경험을 제공할 수도 있다. 가장 간단한 방법은 다음과 같이 `@backstage/plugin-search` 패키지가 제공하는 재사용 가능한 컴포넌트를 활용하는 것이다.

```javascript
import { useProfile } from '@internal/api';
import {
  Content,
  ContentHeader,
  PageWithHeader,
} from '@backstage/core-components';
import { SearchBar, SearchResult } from '@backstage/plugin-search';
import { SearchContextProvider } from '@backstage/plugin-search-react';

export const ManageMyWidgets = () => {
  const { primaryTeam } = useProfile();
  // 이 예시에서는 결과를 특정 owner 필드 값(현재 로그인한 사용자의 팀)으로
  // 미리 필터링하면서, 검색어는 <SearchBar /> 컴포넌트로
  // 사용자가 직접 제어하게 한다.
  const preFiltered = {
    types: ['widget'],
    term: '',
    filters: {
      owner: primaryTeam,
    },
  };

  return (
    <PageWithHeader title="Widgets Home">
      <Content>
        <ContentHeader title="All your Widgets and More" />
        <SearchContextProvider initialState={preFiltered}>
          <SearchBar />
          <SearchResult>
            {/* Render results here, just like above */}
          </SearchResult>
        </SearchContextProvider>
      </Content>
    </PageWithHeader>
  );
};
```

#### 사용자 정의 검색 컨트롤

`@backstage/plugin-search`가 제공하는 재사용 가능한 검색 컴포넌트로 충분하지 않아도 괜찮다. 검색 컨텍스트의 여러 부분을 제어하는 컴포넌트를 직접 만들 수 있는 API가 있다.

```javascript
import { useSearch } from '@backstage/plugin-search-react';
import ChipInput from 'material-ui-chip-input';

export const CustomChipFilter = ({ name }) => {
  const { filters, setFilters } = useSearch();
  const chipValues = filters[name] || [];

  // 칩 값이 바뀌면 검색 컨텍스트의 setFilters 함수를 호출해
  // 필터 값을 갱신한다.
  const handleChipChange = (chip, index) => {
    // 다른 필드에 설정된 필터가 있을 수 있다. 반드시 유지한다.
    setFilters(prevState => {
      const { [name]: filter = [], ...others } = prevState;

      if (index === undefined) {
        filter.push(chip);
      } else {
        filter.splice(index, 1);
      }

      return { ...others, [name]: filter };
    });
  };

  return (
    <ChipInput
      value={chipValues}
      onAdd={handleChipChange}
      onDelete={handleChipChange}
    />
  );
};
```

검색 컨텍스트를 조작하고 읽는 데 쓸 수 있는 메서드와 값은 [SearchContextValue 타입](https://github.com/backstage/backstage/blob/master/plugins/search-react/src/context/SearchContext.tsx)에서 더 자세히 볼 수 있다.

범용적이고 재사용할 수 있는 컴포넌트를 만들었다면, Backstage 검색 플랫폼의 모든 사용자가 쓸 수 있도록 업스트림에 기여하는 것을 고려한다. 이슈와 풀 리퀘스트를 환영한다.

#### 사용자 정의 검색 결과

Backstage 전반의 검색 결과는 목록으로 렌더링되므로 목록 항목을 쉽게 사용자 정의할 수 있다. [기본 결과 목록 항목](https://backstage.io/storybook/?path=/story/plugins-search-defaultresultlistitem--default)이 있지만, 그 플러그인만 아는 관련 정보를 드러내는 사용자 정의 결과 목록 항목은 플러그인이 제공하는 것이 가장 적합하다.

아래 예시는 `YourCustomSearchResult`를 제목·텍스트 아래에 칩으로 렌더링할 수 있는 `tags`가 연결된 검색 결과 유형이라고 가정한다.

```tsx
import { Link } from '@backstage/core-components';
import { useAnalytics } from '@backstage/core-plugin-api';
import { ResultHighlight } from '@backstage/plugin-search-common';
import { HighlightedSearchResultText } from '@backstage/plugin-search-react';

type CustomSearchResultListItemProps = {
  result: YourCustomSearchResult;
  rank?: number;
  highlight?: ResultHighlight;
};

export const CustomSearchResultListItem = (
  props: CustomSearchResultListItemProps,
) => {
  const { title, text, location, tags } = props.result;

  const analytics = useAnalytics();
  const handleClick = () => {
    analytics.captureEvent('discover', title, {
      attributes: { to: location },
      value: props.rank,
    });
  };

  return (
    <Link noTrack to={location} onClick={handleClick}>
      <ListItem alignItems="center">
        <Box flexWrap="wrap">
          <ListItemText
            primaryTypographyProps={{ variant: 'h6' }}
            primary={
              highlight?.fields?.title ? (
                <HighlightedSearchResultText
                  text={highlight.fields.title}
                  preTag={highlight.preTag}
                  postTag={highlight.postTag}
                />
              ) : (
                title
              )
            }
            secondary={
              highlight?.fields?.text ? (
                <HighlightedSearchResultText
                  text={highlight.fields.text}
                  preTag={highlight.preTag}
                  postTag={highlight.postTag}
                />
              ) : (
                text
              )
            }
          />
          {tags &&
            tags.map((tag: string) => (
              <Chip key={tag} label={`Tag: ${tag}`} size="small" />
            ))}
        </Box>
      </ListItem>
      <Divider />
    </Link>
  );
};
```

`<HighlightedSearchResultText>` 컴포넌트는 선택 사항이며, 이를 쓰면 사용자의 검색 쿼리에 맞는 결과의 관련 부분을 강조할 수 있다.

**분석 관련 참고**: 앱 통합 담당자가 Backstage 전반의 검색 경험을 추적하고 개선하려면, 사용자가 언제 무엇을 검색하는지와 검색 후 무엇을 클릭하는지를 이해하는 것이 중요하다. 사용자 정의 결과 컴포넌트를 제공할 때는 플러그인 개발자가 검색 분석 규약에 맞게 계측할 책임이 있다. 특히 다음을 지켜야 한다.

- `useAnalytics()` 훅의 `analytics.captureEvent` 메서드를 반드시 사용해야 한다([플러그인 분석 문서는 여기](./analytics.md)).
- 검색 결과 항목 클릭을 나타내는 이벤트의 액션은 반드시 `discover`여야 하고, 대상(subject)은 클릭한 결과의 `title`이어야 한다. 또한 `to` 속성은 결과의 `location`으로 설정하고, 이벤트의 `value`는 (프로퍼티로 전달되는) `rank`로 설정해야 한다.
- 사용자가 링크를 클릭할 때 위의 `captureEvent` 메서드가 반드시 호출되게 해야 한다. 또한 링크에 `noTrack` 프로퍼티를 추가해야 한다(기본 링크 클릭 추적을 끄고 이 사용자 정의 계측을 쓰게 하는 프로퍼티다).

사용자 정의 결과 목록 항목의 다른 예시와 영감은 [`<StackOverflowSearchResultListItem>`](https://github.com/backstage/backstage/blob/c981e83/plugins/stack-overflow/src/search/StackOverflowSearchResultListItem/StackOverflowSearchResultListItem.tsx)이나 [`<CatalogSearchResultListItem>`](https://github.com/backstage/backstage/blob/c981e83/plugins/catalog/src/components/CatalogSearchResultListItem/CatalogSearchResultListItem.tsx) 컴포넌트를 참고한다.
