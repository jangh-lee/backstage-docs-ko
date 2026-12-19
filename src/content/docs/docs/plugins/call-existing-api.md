---
title: 기존 API 호출
description: Backstage 프론트엔드 플러그인이 이미 존재하는 서비스 API와 통신하는 여러 방법을 설명한다
---

:::caution[레거시 문서]

이 절은 레거시 플러그인 문서에 속한다. 이 페이지의 프론트엔드 코드 예시는 기존 프론트엔드 시스템 API(`@backstage/core-plugin-api`의 `discoveryApiRef`, `fetchApiRef`)를 쓴다. 같은 API를 새 프론트엔드 시스템에서는 `@backstage/frontend-plugin-api`로 사용할 수 있다. 직접 요청, 프록시, 백엔드 플러그인 중 무엇을 쓸지 정하는 일반적인 지침은 두 시스템 모두에서 유효하다.

:::

이 글은 Backstage 프론트엔드 플러그인이 이미 존재하는 서비스 API와 통신할 때 쓸 수 있는 여러 방법을 설명한다. 아래 각 절에서 선택지와 그것이 알맞은 상황을 설명한다.

이 예시에서는 가상의 FrobsCo API에서 데이터를 요청한다.

<a id="issuing-requests-directly"></a>

## 직접 요청 보내기

가장 기본적인 방법은 플러그인 프론트엔드 코드에서 `fetch`나 `axios` 같은 지원 라이브러리로 FrobsCo API에 직접 요청을 보내는 것이다.

예시:

```ts title="plugins/my-awesome-plugin/src/components/AwesomeUsersTable.tsx"
import { useAsync, useMountEffect } from '@react-hookz/web';

function AwesomeUsersTable() {
  const [{ status, result, error }, { execute }] = useAsync(async () => {
    const response = await fetch('https://api.frobsco.com/v1/list');
    return response.json();
  });

  useMountEffect(execute);


  ...
}
```

Spotify 내부에서는 이 방법을 그리 많이 쓰지 않았다. 서드파티 API는 가끔 이렇게 접근한다. 브라우저에서 바로 쓸 수 있게 공개하는 수고를 들인 내부 API는 손에 꼽을 정도이고, 그런 API도 대개 공개 인터넷이 아니라 이미 회사 VPN에 접속한 사용자만 지원한다.

다음과 같은 경우에 쓸 수 있다.

- API가 필요한 기능을 이미 그대로 제공한다.
- API의 요청/응답 패턴이 Backstage 프론트엔드 플러그인의 실제 사용 요구와 맞는다. 예를 들어 Backstage에 작은 요약만 보여 주려는데 사용할 수 있는 API 엔드포인트가 중복 정보가 가득한 30MB짜리 덩어리를 돌려준다면 최종 사용자 경험이 나빠진다. 모바일에서는 특히 그렇다. 개별 정보를 많이 보여 줘야 하는 경우도 마찬가지다. 셀마다 API 요청을 하나씩 보내야 하는 큰 표를 흔히 보여 줘야 한다면 브라우저가 금세 과부하에 걸리므로, 다른 곳에서 집계하는 방법을 고려한다.
- API가 필요한 최대 요청 빈도에서도 대화형으로 쓸 만한 요청/응답 시간을 유지할 수 있다. 데이터가 도착하기를 오래 기다리면 최종 사용자 경험이 나빠진다.
- API 엔드포인트의 가용성이 높다. 브라우저에는 로드 밸런싱, 서비스 디스커버리, 재시도, 헬스 체크, 서킷 브레이킹 같은 기능이 내장돼 있지 않다. 배포 중처럼 짧은 시간이라도 엔드포인트가 가끔 내려가면 최종 사용자가 금방 알아차린다.
- API가 HTTP뿐 아니라 HTTPS로 노출되고 [CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)를 제대로 처리한다. 사용자의 브라우저가 보안상 요구하는 조건이며, 충족하지 않으면 요청이 거부된다.
- 최종 사용자가 네트워크 조건상 API 엔드포인트에 쉽게 접근할 수 있다. 최종 사용자가 조직의 네트워크 경계 밖에 있다면 특히 중요할 수 있다.
- 요청에 시크릿을 전달할 필요가 없다. 프론트엔드가 협상해 제대로 사용할 수 있는 OAuth 토큰에는 이 제약이 적용되지 않는다.

## Backstage 프록시 사용

Backstage에는 하위 API로 가는 프록시 라우트를 쉽게 추가할 수 있는 선택형 백엔드 프록시 플러그인이 있다.

예시:

```yaml
# app-config.yaml에서
proxy:
  '/frobs': http://api.frobsco.com/v1
```

```tsx title="plugins/frobs-aggregator/src/components/FrobsAggregator.tsx"
import {
  useApi,
  discoveryApiRef,
  fetchApiRef,
} from '@backstage/core-plugin-api';
import { useAsync, useMountEffect } from '@react-hookz/web';

function FrobsAggregator() {
  const fetchApi = useApi(fetchApiRef);
  const discoveryApi = useApi(discoveryApiRef);

  const [{ status, result, error }, { execute }] = useAsync(async () => {
    const baseUrl = await discoveryApi.getBaseUrl('proxy');
    const response = await fetchApi.fetch(`${baseUrl}/frobs`);
    return response.json();
  });

  useMountEffect(execute);

  // ...
}
```

프록시는 `http-proxy-middleware` 패키지로 동작한다. 설정 옵션 전체는 [프록시](proxying.md)를 참고한다.

Spotify 내부에서는 플러그인 개발자가 압도적으로 많이 선택한 방법이 프록시다. DNS 기반 서비스 디스커버리가 갖춰져 있고, 마이크로서비스 프레임워크 덕분에 일반 HTTP로 노출하기가 쉬웠으므로, Backstage 설정 몇 줄만 추가하면 사용자의 웹 브라우저에서도 쉽고 안정적으로 접근할 수 있었다.

다음과 같은 경우에는 직접 요청 대신 프록시를 쓸 수 있다.

- API 자체가 HTTPS 종단이나 CORS 처리를 제공하지 않아 프록시에서 처리해야 한다.
- 요청 헤더에 Authorization 헤더를 추가하는 것처럼 단순한 정적 시크릿을 요청에 주입해야 한다.
- 재시도, 장애 조치(failover), 헬스 체크, 라우팅, 요청 로깅, 재작성 같은 다른 프록시 기능을 쓰고 싶다.
- Backstage 백엔드를 이미 네트워크 경계 바깥으로 노출하고 있고, Backstage 설정만으로 인그레스를 관리하며 진입점을 하나만 다루는 편이 실용적이다.

## Backstage 백엔드 플러그인 만들기

Backstage 프론트엔드처럼 Backstage 백엔드에도 플러그인 시스템이 있다. 위에서 언급한 프록시도 이런 플러그인 중 하나다. FrobsCo API에 직접 접근하는 것보다 복잡한 통합이 필요하거나 상태를 유지해야 한다면 이런 플러그인을 만드는 것이 좋다.

예를 들어 `frobs-aggregator`라는 새 백엔드 플러그인을 만들었다면 다음과 같이 새 라우트를 추가할 수 있다.

```tsx title="plugins/frobs-aggregator-backend/src/router.ts"
import Router from 'express-promise-router';

export async function createRouter() {
  const router = Router();
  router.use(express.json());

  /* highlight-add-start */
  router.get('/summary', async (req, res) => {
    const agg = await Promise.all([
      fetch('https://api.frobsco.com/v1/list'),
      fetch('http://flerps.partnercompany.com:8080/flerp-batch'),
      database.currentThunk(),
    ]).then(async ([frobs, flerps, thunk]) => {
      return computeAggregate(await frobs.json(), await flerps.json(), thunk);
    });
    res.status(200).json(agg);
  });
  /* highlight-add-end */
}
```

그러면 프론트엔드 플러그인에서 다음과 같이 데이터를 가져올 수 있다.

```tsx title="plugins/frobs-aggregator/src/components/FrobsAggregator.tsx"
import {
  useApi,
  discoveryApiRef,
  fetchApiRef,
} from '@backstage/core-plugin-api';
import { useAsync, useMountEffect } from '@react-hookz/web';

function FrobsAggregator() {
  const fetchApi = useApi(fetchApiRef);
  const discoveryApi = useApi(discoveryApiRef);

  const [{ status, result, error }, { execute }] = useAsync(async () => {
    // highlight-next-line
    const baseUrl = await discoveryApi.getBaseUrl('frobs-aggregator');
    // highlight-next-line
    const response = await fetchApi.fetch(`${baseUrl}/summary`);
    return response.json();
  });

  useMountEffect(execute);

  // ...
}
```

더 자세한 예시는 [user-settings 플러그인 백엔드](https://github.com/backstage/backstage/tree/master/plugins/user-settings-backend)를 참고한다. 이 백엔드는 데이터베이스에 일부 상태를 저장하고, 프론트엔드 플러그인이 쓸 API를 제공한다.

Spotify 내부에서는 여러 이유로 꽤 인기 있는 선택이었다. 백엔드는 대개 느린 API나, 요청/응답 형태나 속도가 프론트엔드에서 직접 쓰기에 적합하지 않은 API를 위한 캐싱 및 데이터 가공 계층으로 쓰였다. 예를 들어 하위 서비스가 제공하는 큰 목록에서 흩어진 데이터를 많이 가져와야 하는 큰 목록이나 표에서도 프론트엔드가 효율적인 일괄 쿼리를 보낼 수 있게 됐다.

다음과 같은 경우에는 위의 방법 대신 백엔드 플러그인을 쓸 수 있다.

- 프록시가 처리하는 범위를 넘어서는 복잡한 모델 변환이나 프로토콜 변환이 필요하다.
- 집계나 요약을 프론트엔드가 아니라 백엔드에서 하고 싶다.
- 느리거나 불안정한 API에 일괄 처리나 캐싱을 적용하고 싶다.
- 백엔드에 내장된 데이터베이스 지원 등으로 플러그인의 상태를 유지해야 한다.
- 시크릿을 주입하거나, 작업을 수행하려고 API의 다른 부분이나 다른 서비스와 다른 방식으로 협상해야 한다.
- API를 대신해 작업을 수행할 때 최종 사용자를 인증·인가하도록 강제하거나 세션을 처리해야 한다.

어떤 목적에 완전히 별개의 백엔드를 만들지, 이미 있는 것을 Backstage에 맞게 바꾸는 백엔드 플러그인을 만들지 사이에서는 균형을 잡아야 한다. 일반적인 조언을 주기는 쉽지 않지만, 궁금한 점이 있으면 Discord로 문의하면 안내해 줄 수 있다.
