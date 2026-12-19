---
title: Datadog RUM 설치
description: 앱에 Datadog Real User Monitoring(RUM) 추가하기
sidebar:
  label: 설치
---

Datadog Real User Monitoring(RUM)은 애플리케이션 사용자 개개인의
실시간 성능과 사용 흐름을 시각화하고 분석하는 기능이다.
Backstage 설치본의 사용자 경험을 프로파일링하고 모니터링하는 데 쓸 수 있다.

Backstage에는 기본적인 [Datadog RUM](https://docs.datadoghq.com/real_user_monitoring/)
통합이 내장돼 있다. `app-config.yaml`에 다음을 추가하면 켤 수 있다.

```yaml
app:
  datadogRum:
    clientToken: '123456789'
    applicationId: qwerty
  #   site: datadoghq.eu
  #   env: 'staging'
  #   sessionSampleRate: 100
  #   sessionReplaySampleRate: 0
```

[`app-config.yaml`](https://github.com/backstage/backstage/blob/e0506af8fc54074a160fb91c83d6cae8172d3bb3/app-config.yaml#L5) 파일에 이 설정이 없다면 [`packages/app/public/index.html`](https://github.com/backstage/backstage/blob/e0506af8fc54074a160fb91c83d6cae8172d3bb3/packages/app/public/index.html#L69)을 수정해 Datadog RUM `init()` 부분을 직접 넣어야 할 수 있다.

env 값은 반드시 빌드 시점에 지정해야 한다.

:::note
설정을 제대로 했는데도 이벤트가 수집되지 않으면 다음 부분을 `packages/app/public/index.html`의 `<head>` 태그 아래에 복사해 붙여 넣는다.

```html
<% if (config.has('app.datadogRum')) { %>
<script>
  (function (h, o, u, n, d) {
    h = h[d] = h[d] || {
      q: [],
      onReady: function (c) {
        h.q.push(c);
      },
    };
    d = o.createElement(u);
    d.async = 1;
    d.src = n;
    n = o.getElementsByTagName(u)[0];
    n.parentNode.insertBefore(d, n);
  })(
    window,
    document,
    'script',
    'https://www.datadoghq-browser-agent.com/datadog-rum-v3.js',
    'DD_RUM',
  );
  DD_RUM.onReady(function () {
    DD_RUM.init({
      clientToken: '<%= config.getString("app.datadogRum.clientToken") %>',
      applicationId: '<%= config.getString("app.datadogRum.applicationId") %>',
      site: '<%= config.getOptionalString("app.datadogRum.site") || "datadoghq.com" %>',
      service: 'backstage',
      env: '<%= config.getString("app.datadogRum.env") %>',
      sampleRate:
        <%= config.getOptionalNumber("app.datadogRum.sessionSampleRate") || 100 %>,
      sessionReplaySampleRate:
        <%= config.getOptionalNumber("app.datadogRum.sessionReplaySampleRate") || 0 %>,
      trackInteractions: true,
    });
  });
</script>
<% } %>
```

:::

`clientToken`과 `applicationId`는 Datadog RUM 페이지에서
[이 안내](https://docs.datadoghq.com/real_user_monitoring/browser/)에 따라 생성한다.

선택 인자는 두 가지다.

- `site`: 조직의 Datadog 사이트. 기본값은 `datadoghq.com`
- `env`: Datadog 이벤트에 붙는 애플리케이션 환경(기본값 없음)
