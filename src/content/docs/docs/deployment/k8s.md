---
title: 쿠버네티스로 배포
description: Backstage를 쿠버네티스 클러스터에 배포하는 방법
sidebar:
  label: Kubernetes
---

[쿠버네티스](https://kubernetes.io/)는 컨테이너화된 애플리케이션을 배포하고, 스케일링하고,
관리하는 시스템이다. Backstage는 이 모델에 맞게 설계되었으며, 외부 PostgreSQL
데이터베이스를 사용하는 스테이트리스(stateless) 애플리케이션으로 실행된다.

쿠버네티스 클러스터에는 다양한 도구와 패턴이 있으므로, 기존 쿠버네티스 환경에 배포하는
가장 좋은 방법은 다른 모든 것을 배포하는 것과 <em>같은 방식</em>으로 배포하는 것이다.

이 가이드에서는 일반적인 클러스터에서 Backstage를 띄워 실행하는 데 필요한 기본 쿠버네티스
정의를 다룬다. Backstage 소프트웨어 카탈로그도 엔티티 정의 파일에 쿠버네티스 오브젝트
형식을 [사용하므로](../features/software-catalog/descriptor-format.md) 오브젝트 정의가
낯익어 보일 수 있다!

## 로컬에서 테스트하기

프로덕션 쿠버네티스 클러스터에 배포하기 전에 이 개념을 로컬에서 테스트하려면, 먼저
쿠버네티스 명령줄 도구인 [kubectl](https://kubernetes.io/docs/tasks/tools/)을 설치한다.

다음으로 [minikube](https://minikube.sigs.k8s.io/docs/start/)를 설치한다. minikube는 로컬
머신에 단일 노드 쿠버네티스 클러스터를 만든다.

```shell
# Mac + Homebrew 기준. 다른 설치 방법은 minikube 사이트를 참고한다
$ brew install minikube
$ minikube start

...
Done! kubectl is now configured to use "minikube" cluster and "default" namespace by default.
```

이제 `kubectl` 명령을 실행하면 변경 사항이 minikube 클러스터에 적용된다. `kube-system`
쿠버네티스 파드가 실행 중인 것을 볼 수 있어야 한다.

```shell
$ kubectl get pods -A
```

튜토리얼을 마치면 `minikube stop`으로 클러스터를 멈추고 리소스를 확보한다.

## 네임스페이스 만들기

쿠버네티스의 디플로이먼트는 멀티 테넌트 환경에서 서비스를 격리하기 위해 보통 전용
[네임스페이스](https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/)에
할당한다.

`kubectl`로 직접 만들 수 있다.

```shell
$ kubectl create namespace backstage
namespace/backstage created
```

또는 Namespace 정의를 만들어 적용한다.

```yaml
# kubernetes/namespace.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: backstage
```

```shell
$ kubectl apply -f kubernetes/namespace.yaml
namespace/backstage created
```

## PostgreSQL 데이터베이스 만들기

프로덕션 환경의 Backstage는 데이터베이스로 PostgreSQL을 사용한다. 데이터베이스를 Backstage
앱 디플로이먼트와 격리하기 위해 PostgreSQL용 쿠버네티스 디플로이먼트를 따로 만들 수 있다.

### PostgreSQL 시크릿 만들기

먼저 PostgreSQL 사용자 이름과 비밀번호를 담을 쿠버네티스 시크릿(Secret)을 만든다. 이
시크릿은 PostgreSQL 데이터베이스와 Backstage 디플로이먼트 양쪽에서 사용한다.

```yaml
# kubernetes/postgres-secrets.yaml
apiVersion: v1
kind: Secret
metadata:
  name: postgres-secrets
  namespace: backstage
type: Opaque
data:
  POSTGRES_USER: YmFja3N0YWdl
  POSTGRES_PASSWORD: aHVudGVyMg==
```

쿠버네티스 시크릿의 데이터는 base64로 인코딩된다. 값은 명령줄에서 생성할 수 있다.

```shell
$ echo -n "backstage" | base64
YmFja3N0YWdl
```

:::note

시크릿은 base64로 인코딩될 뿐 암호화되지는 않는다. 클러스터에서
[저장 데이터 암호화(Encryption at Rest)](https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/)를
반드시 활성화한다. 시크릿을 Git에 저장하려면
[SealedSecrets나 다른 솔루션](https://learnkube.com/kubernetes-secrets-in-git)을 고려한다.

:::

이제 시크릿을 쿠버네티스 클러스터에 적용할 수 있다.

```shell
$ kubectl apply -f kubernetes/postgres-secrets.yaml
secret/postgres-secrets created
```

### PostgreSQL 퍼시스턴트 볼륨 만들기

PostgreSQL은 데이터를 저장할 퍼시스턴트 볼륨이 필요하다. `PersistentVolumeClaim`과 함께
하나 만들어 보자. 여기서는 볼륨 전체를 요청하지만, 볼륨의 일부만 요청할 수도 있다.

```yaml
# kubernetes/postgres-storage.yaml
apiVersion: v1
kind: PersistentVolume
metadata:
  name: postgres-storage
  namespace: backstage
  labels:
    type: local
spec:
  storageClassName: manual
  capacity:
    storage: 2G
  accessModes:
    - ReadWriteOnce
  persistentVolumeReclaimPolicy: Retain
  hostPath:
    path: '/mnt/data'
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: postgres-storage-claim
  namespace: backstage
spec:
  storageClassName: manual
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 2G
```

이 파일에는 서로 다른 두 `kind`의 정의가 대시 세 개로 된 줄로 구분되어 들어 있다. 관련된
쿠버네티스 정의를 한 파일에 모아 한 번에 적용하고 싶을 때 유용한 문법이다.

볼륨의 `type: local`에 주목하자. 이 설정은 쿠버네티스 노드의 로컬 디스크를 사용하는
볼륨을 만든다. 프로덕션 환경에서는 가용성이 더 높은
[퍼시스턴트 볼륨 유형](https://kubernetes.io/docs/concepts/storage/persistent-volumes/#types-of-persistent-volumes)을
쓰는 것이 일반적이다.

스토리지 볼륨과 클레임을 쿠버네티스 클러스터에 적용한다.

```shell
$ kubectl apply -f kubernetes/postgres-storage.yaml
persistentvolume/postgres-storage created
persistentvolumeclaim/postgres-storage-claim created
```

### PostgreSQL 디플로이먼트 만들기

이제 PostgreSQL 데이터베이스 디플로이먼트 자체를 위한 쿠버네티스 디플로이먼트 디스크립터를
만들 수 있다.

```yaml
# kubernetes/postgres.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: postgres
  namespace: backstage
spec:
  replicas: 1
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
        - name: postgres
          image: postgres:13.2-alpine
          imagePullPolicy: 'IfNotPresent'
          ports:
            - containerPort: 5432
          envFrom:
            - secretRef:
                name: postgres-secrets
          env:
            - name: POSTGRES_HOST
              value: postgres.backstage
            - name: POSTGRES_PORT
              value: '5432'
          volumeMounts:
            - mountPath: /var/lib/postgresql/data
              name: postgresdb
              subPath: data
      volumes:
        - name: postgresdb
          persistentVolumeClaim:
            claimName: postgres-storage-claim
```

쿠버네티스에 익숙하지 않다면 한 번에 받아들이기에 내용이 많다. `metadata` 블록에서는
쿠버네티스에 알리고 싶은 디플로이먼트(애플리케이션 인스턴스 하나 이상)를 기술한다.

`spec` 블록은 의도한 상태를 기술한다. 여기서는 쿠버네티스에 레플리카(실행 중인 PostgreSQL
인스턴스) 1개를 만들되, 주어진 파드 `template`으로 만들도록 요청했다. 이 템플릿에도
쿠버네티스 메타데이터와 의도한 상태가 들어 있다. 템플릿 `spec`에는
[공개된](https://hub.docker.com/_/postgres) `postgres:13.2-alpine` Docker 이미지로 만든
컨테이너 하나가 있다.

`envFrom`과 `secretRef`에 주목하자. 이 설정은 앞에서 만든 시크릿의 값으로 컨테이너의 환경
변수를 채우라고 쿠버네티스에 알려 준다. 또한 디플로이먼트용으로 만든 볼륨을 참조하고,
PostgreSQL이 기대하는 마운트 경로를 지정했다.

PostgreSQL 디플로이먼트를 쿠버네티스 클러스터에 적용한다.

```shell
$ kubectl apply -f kubernetes/postgres.yaml
deployment.apps/postgres created

$ kubectl get pods --namespace=backstage
NAME                        READY   STATUS    RESTARTS   AGE
postgres-56c86b8bbc-66pt2   1/1     Running   0          21s
```

파드에 접속해 디플로이먼트를 확인한다.

```shell
$ kubectl exec -it --namespace=backstage postgres-56c86b8bbc-66pt2 -- /bin/bash
bash-5.1# psql -U $POSTGRES_USER
psql (13.2)
backstage=# \q
bash-5.1# exit
```

### PostgreSQL 서비스 만들기

데이터베이스 파드가 실행 중이지만, 다른 파드는 어떻게 여기에 접속할까?

쿠버네티스 파드는 일시적이다. 동적으로 멈추거나, 재시작되거나, 생성될 수 있다. 그래서 파드에
직접 접속하려 하지 않고 쿠버네티스 서비스를 만든다. 서비스는 파드를 추적하고 트래픽을 알맞은
곳으로 보낸다.

데이터베이스의 마지막 단계는 서비스 디스크립터를 만드는 것이다.

```yaml
# kubernetes/postgres-service.yaml
apiVersion: v1
kind: Service
metadata:
  name: postgres
  namespace: backstage
spec:
  selector:
    app: postgres
  ports:
    - port: 5432
```

서비스를 쿠버네티스 클러스터에 적용한다.

```shell
$ kubectl apply -f kubernetes/postgres-service.yaml
service/postgres created

$ kubectl get services --namespace=backstage
NAME       TYPE        CLUSTER-IP    EXTERNAL-IP   PORT(S)    AGE
postgres   ClusterIP   10.96.5.103   <none>        5432/TCP   29s
```

## Backstage 인스턴스 만들기

PostgreSQL이 떠서 데이터를 저장할 준비가 되었으니 이제 Backstage 인스턴스를 만들 수 있다.
PostgreSQL 디플로이먼트와 비슷한 단계를 따른다.

### Backstage 시크릿 만들기

인가 토큰 같은 Backstage 설정용 비밀 값은
[PostgreSQL 때](#postgresql-시크릿-만들기)와 비슷하게 쿠버네티스 시크릿으로 만들 수 있다.
값을 base64로 인코딩하는 것을 잊지 말자.

```yaml
# kubernetes/backstage-secrets.yaml
apiVersion: v1
kind: Secret
metadata:
  name: backstage-secrets
  namespace: backstage
type: Opaque
data:
  GITHUB_TOKEN: VG9rZW5Ub2tlblRva2VuVG9rZW5NYWxrb3ZpY2hUb2tlbg==
```

시크릿을 쿠버네티스 클러스터에 적용한다.

```shell
$ kubectl apply -f kubernetes/backstage-secrets.yaml
secret/backstage-secrets created
```

### Backstage 디플로이먼트 만들기

Backstage 디플로이먼트를 만들려면 먼저 [Docker 이미지](docker.md)를 만든다. 이 이미지로
쿠버네티스 디플로이먼트를 만든다. 이 예시에서는 프론트엔드를 번들로 묶어 백엔드에서
서빙하는 표준 호스트 빌드를 사용한다.

먼저 쿠버네티스 디플로이먼트 디스크립터를 만든다.

```yaml
# kubernetes/backstage.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: backstage
  namespace: backstage
spec:
  replicas: 1
  selector:
    matchLabels:
      app: backstage
  template:
    metadata:
      labels:
        app: backstage
    spec:
      containers:
        - name: backstage
          image: backstage:1.0.0
          imagePullPolicy: IfNotPresent
          ports:
            - name: http
              containerPort: 7007
          envFrom:
            - secretRef:
                name: postgres-secrets
            - secretRef:
                name: backstage-secrets
# 앱에서 헬스 체크를 활성화했다면 주석을 해제한다:
# https://backstage.io/docs/plugins/observability#health-checks
#          readinessProbe:
#            httpGet:
#              port: 7007
#              path: /healthcheck
#          livenessProbe:
#            httpGet:
#              port: 7007
#              path: /healthcheck
```

프로덕션 배포에서 `image` 참조는 보통 컨테이너 레지스트리(예: AWS의 ECR)에 있는
리포지터리의 전체 URL이다.

`minikube`로 로컬에서 테스트할 때는 로컬 Docker 데몬이 `minikube` 내부 Docker 레지스트리를
가리키게 한 다음 이미지를 다시 빌드해 설치하면 된다.

```shell
$ eval $(minikube docker-env)
$ yarn build-image --tag backstage:1.0.0
```

PostgreSQL 서비스에 접근하는 데 특별한 연결 작업은 필요 없다. 같은 클러스터에서 실행되므로
쿠버네티스가 Backstage 컨테이너에 `POSTGRES_HOST`와 `POSTGRES_PORT` 환경 변수를 주입한다.
이 값은 시크릿과 함께 Backstage `app-config.yaml`에서 사용할 수 있다. `app-config.production.yaml`이 있다면 거기에도 적용한다.

```yaml
backend:
  database:
    client: pg
    connection:
      host: ${POSTGRES_HOST}
      port: ${POSTGRES_PORT}
      user: ${POSTGRES_USER}
      password: ${POSTGRES_PASSWORD}
```

`app-config.yaml` 변경 사항을 적용한 뒤에는 반드시 Docker 이미지를 다시 빌드한다.

이 디플로이먼트를 쿠버네티스 클러스터에 적용한다.

```shell
$ kubectl apply -f kubernetes/backstage.yaml
deployment.apps/backstage created

$ kubectl get deployments --namespace=backstage
NAME        READY   UP-TO-DATE   AVAILABLE   AGE
backstage   1/1     1            1           1m
postgres    1/1     1            1           10m

$ kubectl get pods --namespace=backstage
NAME                                 READY   STATUS    RESTARTS   AGE
backstage-54bfcd6476-n2jkm           1/1     Running   0          58s
postgres-56c86b8bbc-66pt2            1/1     Running   0          9m
```

훌륭하다! 🎉 디플로이먼트와 파드가 클러스터에서 실행 중이다. 문제가 생기면 파드의 컨테이너
로그를 확인한다.

```shell
# -f는 tail, <pod> -c <container>
$ kubectl logs --namespace=backstage -f backstage-54bfcd6476-n2jkm -c backstage
```

### Backstage 서비스 만들기

앞의 [PostgreSQL 서비스](#postgresql-서비스-만들기)처럼, 요청을 알맞은 파드로 연결하도록
Backstage용 쿠버네티스 서비스를 만들어야 한다.

쿠버네티스 서비스 디스크립터를 만든다.

```yaml
# kubernetes/backstage-service.yaml
apiVersion: v1
kind: Service
metadata:
  name: backstage
  namespace: backstage
spec:
  selector:
    app: backstage
  ports:
    - name: http
      port: 80
      targetPort: http
```

여기서 `selector`는 서비스가 어떤 파드를 대상으로 할지 알려 주고, 포트 매핑은 일반 HTTP
포트 80을 파드의 백엔드 http 포트(7007)로 변환한다.

이 서비스를 쿠버네티스 클러스터에 적용한다.

```shell
$ kubectl apply -f kubernetes/backstage-service.yaml
service/backstage created
```

이제 완전히 동작하는 Backstage 배포가 준비되었다! 🎉 <em>**대망의 공개**</em>를 위해 로컬 포트를
서비스로 포워딩할 수 있다.

```shell
$ sudo kubectl port-forward --namespace=backstage svc/backstage 80:80
Forwarding from 127.0.0.1:80 -> 7007
```

여기에 포트 7007이 표시되는 이유는 `port-forward`가 서비스를 _실제로_ 지원하지는 않기
때문이다. 대신 서비스의 첫 번째 파드를 찾아 매핑된 파드 포트에 연결하는 꼼수를 쓴다.

`app-config.yaml`의 `app.baseUrl`과 `backend.baseUrl`은 여기서 포워딩하는 주소와 일치해야
한다(이 예시는 기본 HTTP 포트 80을 쓰므로 포트를 생략했다).

```yaml
# app-config.yaml
app:
  baseUrl: http://localhost

organization:
  name: Spotify

backend:
  baseUrl: http://localhost
  listen:
    port: 7007
  cors:
    origin: http://localhost
```

[인증 프로바이더](../auth/index.md)를 사용한다면 인증 팝업이 제대로 동작하도록
프로바이더에도 이 주소를 설정해야 한다.

이제 머신에서 브라우저로 [localhost](http://localhost)를 열어 쿠버네티스에 배포한
Backstage 인스턴스를 둘러볼 수 있다. 🚢🚢🚢

## 추가 단계

여기까지 하면 쿠버네티스에서 Backstage를 완전한 프로덕션 환경으로 배포하는 과정의 대부분을
마친 것이다. 이 문서의 범위를 넘어서는 몇 가지 단계가 더 필요할 수 있다.

### 더 안정적인 볼륨 설정하기

앞에서 설정한 `PersistentVolume`은 쿠버네티스 노드의 `local` 스토리지를 사용한다. 이를
클라우드 볼륨, 네트워크 연결 스토리지 등 쿠버네티스 노드보다 더 오래 유지되는 것으로 바꿔야
한다.

### Backstage 서비스 노출하기

쿠버네티스 서비스는 클러스터 밖에서 들어오는 외부 연결에 노출되어 있지 않다. 보통 쿠버네티스
[인그레스](https://kubernetes.io/docs/concepts/services-networking/ingress/)나
[외부 로드 밸런서](https://kubernetes.io/docs/tasks/access-application-cluster/create-external-load-balancer/)로
노출한다.

### 디플로이먼트 이미지 갱신하기

쿠버네티스 디플로이먼트를 새로 게시한 Backstage Docker 이미지 버전으로 갱신하려면
`backstage.yaml`의 이미지 태그 참조를 갱신한 다음
`kubectl apply -f kubernetes/backstage.yaml`로 변경 사항을 적용한다.

프로덕션에서는 이 이미지 태그가 보통 빌드된 Docker 이미지를 호스팅하는 컨테이너 레지스트리를
가리키는 완전한 URL이다. 레지스트리는 자체 인프라 안에서 호스팅할 수도 있고, 클라우드
프로바이더가 제공하는 관리형 레지스트리를 쓸 수도 있다.
