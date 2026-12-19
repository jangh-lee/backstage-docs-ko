---
title: Kubernetes 문제 해결
description: Kubernetes 문제 해결
sidebar:
  label: 문제 해결
---

## 서비스 엔티티에 Kubernetes가 나타나지 않는다

쿠버네티스 클러스터가 Backstage에 연결되어 있는지 다음과 같이 확인해 디버깅할 수
있다.

```bash
curl --location --request POST '{{backstage-backend-url}}:{{backstage-backend-port}}/api/kubernetes/services/:service-entity-name' \
--header 'Content-Type: application/json' \
--data-raw '{
    "entity": {
        "metadata": {
            "name": <service-entity-name>
        }
    }
}
'
```

curl 응답에는 쿠버네티스 리소스가 들어 있어야 한다.

```json
# curl 응답
{
  "items": [
    {
      "cluster": {
        "name": <cluster-name>
      },
      "resources": [
        {
          "type": "services",
          "resources": [
            {
              "metadata": {
                "creationTimestamp": "2022-03-13T13:52:46.000Z",
                "labels": {
                  "app": <k8s-app-name>,
                  "backstage": <selector>,
                  "backstage.io/kubernetes-id": <service-entity-name>
                },
                "name": <k8s-app-name>,
                "namespace": <namespace>
              },
              ....
            }
          ]
        },
        ....
        {
          "type": "pods",
          "resources": [
            ,,,,
          ]
        }
      ],
      "errors": []
    }
  ]
}

```

카탈로그 정보의 어노테이션이 관련 쿠버네티스 리소스와 일치하지 않으면 Kubernetes
탭에는 아무것도 나오지 않는다. 리소스에 다음 레이블을 추가하고 레이블 셀렉터
어노테이션을 다음과 같이 사용하기를 권장한다.

`backstage.io/kubernetes-id: <entity-service-name>`는 k8s 서비스 관련
오브젝트를 가져오는 데 쓴다.
[플러그인 코드 보기](https://github.com/backstage/backstage/blob/a1f587c/plugins/kubernetes-backend/src/service/KubernetesFetcher.ts#L119)

```yaml
# k8s 관련 yaml (service.yaml, deployment.yaml, ingress.yaml)
metadata:
  creationTimestamp: '2022-03-13T13:52:46.000Z'
  labels:
    app: <k8s-app-name>
    env: <environment>
    backstage.io/kubernetes-id: <service-entity-name>
  name: <k8s-app-name>
  namespace: <namespace>
```

k8s-app-name과 service-entity-name은 달라도 되지만, k8s와 Backstage에서 이름을
일관되게 맞추고 싶다면 같은 이름을 쓰기를 권장한다.

그리고 카탈로그 정보 어노테이션에서는 레이블 셀렉터를 사용한다.

```yaml
# catalog-info.yaml (backstage)
annotations:
  backstage.io/kubernetes-label-selector: '<label-selector>'
```
