var e=`# 1. Docker 版本时间线

「Docker」常被混成三样东西：**Docker Engine**（守护进程 + CLI）、**Docker Desktop**（Mac/Windows 套件）、**Compose**（多容器编排文件）。下面 Engine 为主。

镜像和容器的模型从 **1.0** 就定了。这张表用来查「这个语法从哪一版才有」，不必背整张表。对象怎么用见 [概念](./02-concepts.md)，菜谱见 [Dockerfile 与 Compose](./03-dockerfile-and-compose.md)。

## Engine 大版本

| 版本 | 时间 | 一句话 |
| --- | --- | --- |
| 0.x | 2013 | dotCloud 开源；LXC → 自研 libcontainer |
| **1.0** | 2014-06 | 生产可用；镜像 + 容器模型定型 |
| 1.9–1.13 | 2015–2017 | 网络/卷插件、\`ARG\`（**≥1.9**）、\`HEALTHCHECK\`（**≥1.12**） |
| **17.03** | 2017-03 | 版本号改成 **YY.MM**；CE / EE 分叉 |
| **17.05** | 2017-05 | **多阶段构建** \`FROM … AS\` |
| **18.09** | 2018-11 | **BuildKit** 可开（\`DOCKER_BUILDKIT=1\`） |
| 19.03 | 2019 | 最后一代 19.x；rootless 实验 |
| **20.10** | 2020-12 | 很长寿的 LTS 感版本；Compose V2 插件起步 |
| **23.0** | 2023-02 | 回到 **主版本号**；**BuildKit 默认开** |
| 24–27 | 2023–2024 | containerd / BuildKit / Compose 持续跟进 |
| **28** | 2025 | 许多发行版仍停在这一代 |
| **29.0** | **2025-11** | 当前主线；静态包里的 containerd 已到 **2.x** |
| 29.7 | 2026-08 | 本稿对照的补丁线（如 29.7.2） |

OCI（Open Container Initiative，**2015**）把镜像格式和运行时（\`runc\`）标准化。所以：**Docker 打的镜像，k8s/k3s 也能跑。**

## 不要和这些版本号搞混

| 名字 | 是什么 |
| --- | --- |
| Docker Desktop | Mac/Win 上的 VM + Engine + UI；版本号独立（4.x） |
| Compose **文件** | \`compose-spec\`，和 CLI 大版本不是一一对应 |
| Compose **CLI** | V1 Python \`docker-compose\`（**2023 EOL**）；V2+ 是 Go 插件 \`docker compose\`；2026 年 CLI 已到 **v5.x** |
| BuildKit | 构建后端（moby/buildkit），Engine 打包进去 |
| containerd | 容器运行时；Engine 用它，k8s/k3s **直接**用它 |
| runc | 真正 \`clone\` 出进程的 OCI 运行时 |

## 关键行为变化（排障用）

| 变化 | 版本 |
| --- | --- |
| 多阶段构建 | **≥17.05** |
| BuildKit 可选 | **≥18.09** |
| BuildKit 默认 | **≥23.0** |
| \`RUN --mount=type=cache\` / \`secret\` / \`ssh\` | BuildKit |
| \`docker compose\` 取代 \`docker-compose\` | Compose **V2**（约 2020–2022 GA） |
| Compose V1 停止维护 | **2023-07** |
| 构建前端语法 \`syntax=docker/dockerfile:1\` | BuildKit |

Mac 上：没有 Linux 内核，Engine 跑在 **Linux VM** 里（Desktop / Colima / OrbStack / Rancher Desktop）。命令看起来一样，路径、端口、性能和真 Linux 不完全一样。

## 入门

版本号解决的是：文档和报错对得上哪一代 Engine。

### 看 Server，不看关于页

客户端和守护进程可以不是同一个补丁号，写菜谱时以 Server 为准。

\`\`\`bash
docker version --format '{{.Server.Version}}'
\`\`\`

得到 \`29.x\` 就是本稿主线；得到 \`28\` 或 \`20.10\` 也还能打镜像。Desktop 关于页上的 4.x 是套件版本。

### 1.0 已经定了模型

**1.0（2014-06）** 之后，镜像是只读层、容器是跑起来的进程，这个关系没有换过。

\`\`\`bash
docker run --rm hello-world
\`\`\`

这条能跑通，说明本机的 Engine 已经能拉镜像、起容器。后面的版本号主要是构建更好用。

### OCI 让镜像可以换运行时

**2015** 的 OCI 规定了镜像怎么打包、\`runc\` 怎么把进程拉起来。

\`\`\`bash
docker image inspect nginx:alpine --format '{{.RootFS.Type}}'
\`\`\`

类型一般是 \`layers\`。同一份层可以在 Docker Engine 里跑，也可以在 k8s/k3s 的 containerd 里跑。

### 版本号曾经按年月编号

**17.03** 起改成 YY.MM，所以 17、18、19、20 都是大版本，不是 1.17 那种补丁。

\`\`\`text
17.05  多阶段
18.09  BuildKit 可开
20.10  常见的旧机器
23.0   回到主版本号，BuildKit 默认开
\`\`\`

看到教程写「Docker 17」时，它多半在说 2017 年的 Engine，不是 1.17。

### 29 是本稿的主线

**29.0（2025-11）** 起是当前主线，静态包里的 containerd 到了 **2.x**。**29.7** 是 2026-08 这篇对照的补丁线。

\`\`\`bash
docker info --format '{{.ServerVersion}} {{.Driver}}'
\`\`\`

第二项是存储驱动，常见 overlayfs。它和「集群节点用不用 Docker」是两件事：节点可以只用 containerd。

## 初级

写 Dockerfile 时，用版本表判断三条语法能不能用。

### 多阶段从 17.05 开始

\`FROM … AS\` 再 \`COPY --from\` 把编译留在前面的阶段，最终镜像只保留最后一次 \`FROM\`。

\`\`\`dockerfile
FROM node:20-bookworm-slim AS builder
FROM nginx:alpine
COPY --from=builder /repo/dist/main /usr/share/nginx/html
\`\`\`

**≥17.05** 就能用。本仓库的根文件就是这个形状，builder 里还有 pnpm 和 Turbo。

### ARG 从 1.9 开始

构建参数只在 \`docker build\` 时传入，运行中的容器不会自动多一个同名环境变量。

\`\`\`dockerfile
ARG APP=main
\`\`\`

\`APP\` 默认 \`main\`。要在 \`docker run\` 之后还能读到，得再写 \`ENV\`。本仓库在 \`ARG\` 后面写了 \`ENV APP=$APP\`。

### 探活指令从 1.12 开始

\`HEALTHCHECK\` 让 Engine 按间隔去打容器，\`docker ps\` 的状态会变成 healthy 或 unhealthy。

\`\`\`dockerfile
HEALTHCHECK --interval=30s CMD wget -q -O- http://127.0.0.1/ || exit 1
\`\`\`

**≥1.12** 才有这条指令。集群里的存活探针是另一套字段，写在 Pod 上。

### 缓存挂载要 BuildKit

\`RUN --mount\` 是 BuildKit 的语法。可选打开是 **≥18.09**，默认打开是 **≥23.0**。

\`\`\`dockerfile
# syntax=docker/dockerfile:1
RUN --mount=type=cache,target=/root/.local/share/pnpm pnpm install --frozen-lockfile
\`\`\`

Engine 23 以上这条能过。旧 builder 会把 \`--mount\` 报成语法错。

### 第一行可以声明语法版本

\`# syntax=docker/dockerfile:1\` 让构建使用 Dockerfile 前端的新语法，它跟着 BuildKit 走。

\`\`\`dockerfile
# syntax=docker/dockerfile:1
FROM nginx:alpine
\`\`\`

这行是给构建器看的，不会出现在最终镜像的文件里。没有 BuildKit 时，先拿掉这行和 \`RUN --mount\`。

### Compose 的命令中间是空格

V2 起，插件命令是 \`docker compose\`。带连字符的 \`docker-compose\` 是 Python 写的 V1，**2023-07** 停更。

\`\`\`bash
docker compose version
\`\`\`

有输出就是 V2 插件，2026 年 CLI 可到 **v5.x**。本仓库没有 \`docker-compose.yml\`，这条只用来确认你读别人的文件时该敲哪一个命令。

## 中级

要交一份能跑的前端镜像，认准 **17.05** 之后的多阶段，再加 **23.0** 之后默认的 BuildKit。

### 23 以上可以直接写本仓库这种两阶段

旧机器停在 **20.10** 或 **28** 时，多阶段仍然能用；\`RUN --mount\` 要先确认 BuildKit 开着。

\`\`\`dockerfile
# syntax=docker/dockerfile:1
FROM node:20-bookworm-slim AS builder
ARG APP=main
WORKDIR /repo
RUN corepack enable && corepack prepare pnpm@10.13.1 --activate
RUN pnpm install --frozen-lockfile
RUN pnpm exec turbo run build --filter=\${APP}
FROM nginx:alpine
COPY --from=builder /repo/dist/\${APP} /usr/share/nginx/html
\`\`\`

这是教学缩略。仓库里的拷贝顺序和 \`envsubst\` 以根 \`Dockerfile\` 为准。开发不靠这张表，本机 Vite 照旧。

### 旧 Engine 上先关掉新语法

发行版锁在 18.09 且没开 BuildKit 时，多阶段可以留，缓存挂载先拿掉。

\`\`\`bash
DOCKER_BUILDKIT=1 docker build -t private-main:dev .
\`\`\`

**≥18.09** 可以用这个环境变量打开 BuildKit。**≥23.0** 已经默认开，不必再设。

### Compose 文件的版本头已经弱化

\`version: "3.8"\` 是旧文件顶部的声明。新的 compose-spec 可以不写这行，CLI 的大版本和文件头不是一一对应。

\`\`\`yaml
services:
  web:
    image: private-main:dev
    ports:
      - "8080:80"
\`\`\`

读文件时先找 \`services\`。V1 的 \`docker-compose\` 在 **2023-07** 之后不再维护，新环境用 \`docker compose up\`。

### Mac 上的 Engine 在 Linux 虚拟机里

没有 Linux 内核的系统，靠 Desktop、Colima、OrbStack 或 Rancher Desktop 提供一台小 Linux。

\`\`\`bash
docker info --format '{{.OperatingSystem}} {{.Architecture}}'
\`\`\`

命令和 Linux 上相同。绑定挂载的路径、端口从哪张网卡出去，手感和真 Linux 不完全一样。Apple 芯片上架构常常是 arm64。

### 20.10 仍然能打多阶段

**20.10（2020-12）** 是很多旧 CI 还停着的版本，多阶段和 \`ARG\` 都已经有了。

\`\`\`bash
docker version --format '{{.Server.Version}}' | cut -d. -f1
\`\`\`

主版本是 20 时，照常用两阶段。见到 \`RUN --mount\` 再决定要不要打开 BuildKit，或把那一行改成普通 \`RUN\`。

## 高级

镜像要进仓库、或要在权限更紧的环境里构建时，版本号还决定这三件事。

### 多架构用 buildx 一次打出

buildx 随 BuildKit 提供。一条命令可以打出 amd64 和 arm64。

\`\`\`bash
docker buildx build --platform linux/amd64,linux/arm64 -t registry.example.com/private-main:abc1234 --push .
\`\`\`

Mac（Apple 芯片）本地 \`docker build\` 默认是 arm64，云主机常常是 amd64。平台不一致时，镜像会在服务器上起不来。

### rootless 从 19.03 的实验长成可用

**19.03** 开始试验让守护进程不必以 root 跑，2026 年这条路已经能用。

\`\`\`bash
dockerd-rootless-setuptool.sh install
\`\`\`

本仓库打的是 nginx 静态镜像，普通 Engine 就能完成构建。只有公司要求构建机上没有 root 守护进程时，再走 rootless。装好之后 \`docker build\` 的写法不变。

### 29 的静态包带 containerd 2.x

**29.0（2025-11）** 的静态包把自带的 containerd 升到了 **2.x**。这是 Engine 内部的运行时版本。

\`\`\`bash
docker info --format '{{.ContainerdCommit.ID}}'
\`\`\`

集群节点用不用 Docker Engine，和这个提交号无关。k3s 自己也带 containerd，版本随 k3s 的 tag 走，见 [k3s 时间线](../k3s/01-version-timeline.md)。

### 密钥挂载不会留在层里

BuildKit 可以让某一次 \`RUN\` 临时看到密钥，这一层的历史里不保存文件内容。

\`\`\`dockerfile
# syntax=docker/dockerfile:1
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc pnpm install --frozen-lockfile
\`\`\`

构建时加 \`--secret id=npmrc,src=$HOME/.npmrc\`。本仓库按 lockfile 安装公开依赖，一般用不上；私有 npm 源才需要。节点上的 Kubernetes 版本见 [Kubernetes 时间线](../kubernetes/01-version-timeline.md)。Docker 29 和 k8s 1.36 没有绑定关系。

## 看完你应该能

- 用 \`docker version\` 读出 Engine，并和 Desktop 4.x 分开
- 指出多阶段从 **17.05**、BuildKit 默认从 **23.0**、当前主线是 **29.0（2025-11）**
- 认出 \`docker compose\` 是 V2，\`docker-compose\` 已在 **2023-07** 停更
- 在旧 Engine 上报 \`RUN --mount\` 语法错时，知道先看是不是 BuildKit
- 用 buildx 说明 amd64 和 arm64 为什么要写进同一个标签
- 知道 OCI 镜像可以交给 k8s/k3s，不必在节点上装同一版 Engine
`,t=`# 2. 镜像、容器、网络、存储

Docker 解决的是：**同一份构建产物，在任何装了兼容运行时的机器上以隔离进程跑起来。** 对写前端的人，就是把构建得到的静态文件和 nginx 封成一个包，换一台机器也能打开同一个页面。

开发仍是本机 Node + Vite。下面的命令只在你要看「生产包长什么样」时才用。Kubernetes 怎么管很多容器，见 [Kubernetes](../kubernetes/)，这篇停在单机上的镜像和容器。

## 入门

镜像是只读的分层文件，容器是它跑起来之后的那一个进程。

### 镜像带上启动说明

镜像里除了文件，还有默认用户、入口命令和环境变量，标签用来选中哪一份。

\`\`\`bash
docker image ls
\`\`\`

\`nginx:alpine\`、\`node:20-bookworm-slim\` 都是标签。冒号左边是名字，右边是版本或变体。

### 标签可以被很多容器共用

同一个标签背后的只读层只存一份，第二个容器启动时不用再下载。

\`\`\`bash
docker run --rm -d --name one nginx:alpine
docker run --rm -d --name two nginx:alpine
\`\`\`

\`-d\` 放到后台。两个容器各有各的进程，读的是同一套层。

### 容器是只读层上的可写层

进程改过的文件写在容器自己的可写层里，删容器时这一层默认一起删掉。

\`\`\`bash
docker run --rm -p 8080:80 nginx:alpine
\`\`\`

浏览器打开 \`http://localhost:8080\` 能看到欢迎页。\`--rm\` 表示这个容器一停就删掉，镜像还留在本机。

### 层是构建和拉取的单位

镜像由多层叠成，每一层记录一次文件变化，没变的层可以跳过下载。

\`\`\`bash
docker image history nginx:alpine
\`\`\`

上面的行是后加上的层。本仓库构建阶段的层来自 \`node:20-bookworm-slim\`，运行阶段的层来自 \`nginx:alpine\`。

### 删容器不会删镜像

容器清单和镜像清单分开，页面关掉只影响这一次运行。

\`\`\`bash
docker rm -f one two
docker image ls nginx
\`\`\`

\`nginx:alpine\` 还在，下次 \`docker run\` 不用重新拉。

### 容器共享宿主机的内核

隔离靠的是进程命名空间和资源限制，不是再装一台完整的虚拟机。

\`\`\`bash
docker run --rm nginx:alpine uname -a
\`\`\`

打印的内核和宿主机是同一个。Linux 宿主机上跑的是 Linux 容器；Mac 能跑，是因为 Engine 在一台 Linux 虚拟机里。

### 前台进程停了，容器就停了

容器的生命周期跟着主进程，nginx 若被配成后台脱离，容器会马上退出。

\`\`\`bash
docker run --rm nginx:alpine nginx -g 'daemon off;'
\`\`\`

\`daemon off\` 让 nginx 留在前台。本仓库的启动命令最后也是 \`nginx -g 'daemon off;'\`。

### 端口映射写成主机比容器

\`-p\` 把你电脑上的端口接到容器里正在听的端口。

\`\`\`bash
docker run --rm -p 8080:80 nginx:alpine
\`\`\`

8080 是你电脑上的，80 是容器里 nginx 的。本仓库的 nginx 听哪一个口，由环境变量 \`PORT\` 决定，映射必须对上这个口。

## 初级

每天看生产镜像，就是构建、映射端口、看日志、必要时进容器瞧一眼文件。源码仍然在本机改。

### 标签是你给这次构建起的名字

\`docker build -t\` 把当前目录的菜谱打成一个本地镜像。

\`\`\`bash
docker build -t my-app:dev .
\`\`\`

末尾的 \`.\` 是构建上下文。本仓库单应用还要带上 \`APP\`，见 [和本仓库](./04-this-repo.md)。

### 上下文是发给守护进程的目录

Dockerfile 里的 \`COPY\` 只能拿到上下文里的文件，拿不到你电脑上的任意路径。

\`\`\`bash
docker build -f Dockerfile -t my-app:dev .
\`\`\`

\`-f\` 指定菜谱文件，上下文仍然是最后那个目录。在仓库根目录执行时，上下文就是整个仓库。

### 运行时端口用 -e 送进去

\`-e\` 给这一次运行增加环境变量，镜像里的模板会在启动时读它。

\`\`\`bash
docker run --rm -e PORT=80 -p 8080:80 my-app:dev
\`\`\`

\`PORT=80\` 对应 nginx 的 \`listen\`，\`-p\` 的右边也写成 80。换一个口时两边一起换。

### 还在跑的容器看 ps

默认的 \`docker ps\` 隐藏已经退出的容器，适合确认页面进程还在不在。

\`\`\`bash
docker ps
\`\`\`

PORTS 列能看到 \`0.0.0.0:8080->80/tcp\` 这种映射。这一列是空的，浏览器就没有路进来。

### 日志是进程的标准输出

\`docker logs\` 读取这个容器写下的 stdout 和 stderr，nginx 的报错在这里。

\`\`\`bash
docker logs <id>
docker logs --tail 50 <id>
\`\`\`

\`--tail\` 只看最后几行。容器秒退、页面打不开，先看这里，再决定要不要进容器。

### 进容器只为了核对文件

\`docker exec\` 在已经跑着的容器里再开一个进程，用来看 html 目录。

\`\`\`bash
docker exec -it <id> sh
\`\`\`

进去后看 \`/usr/share/nginx/html\` 里有没有 \`index.html\`。这里是排错，改完页面要重新 \`docker build\`。

### 停、再开、删是三件不同的事

\`stop\` 给主进程发停止信号，\`start\` 用原来的可写层再跑，\`rm\` 才丢掉这次运行。

\`\`\`bash
docker run -d --name page -p 8080:80 nginx:alpine
docker stop page
docker start page
docker rm -f page
\`\`\`

带了 \`--rm\` 的容器在 stop 之后已经被删掉，不能再 start。

### 名字比容器 ID 好认

\`--name\` 让后面的 logs、exec、rm 不用抄一长串 ID。

\`\`\`bash
docker run -d --name page --rm -p 8080:80 nginx:alpine
docker logs page
\`\`\`

同一个 Engine 上名字不能重复。\`--rm\` 和 \`--name\` 可以写在一起。

### 已退出的容器还在另一张表里

\`docker ps -a\` 包含 Exited 的行，镜像是否存在要看 \`docker images\`。

\`\`\`bash
docker images
docker ps -a
\`\`\`

页面打不开时，先分清是镜像没打成，还是容器起来了但端口没映射。退出的容器不占端口。

### 端口写反时浏览器打不开

冒号左边必须是你打算在浏览器里敲的那个口。

\`\`\`bash
docker run --rm -p 8080:80 -e PORT=80 my-app:dev
\`\`\`

\`-p 80:8080\` 会把主机的 80 转到容器的 8080。本仓库 nginx 听的是 \`PORT\`，和右边不一致时，连接会被拒绝。

### 容器访问自己用 127.0.0.1

容器里的 \`localhost\` 不指向你的笔记本，它指向容器自己的网络命名空间。

\`\`\`bash
docker exec page wget -q -O- http://127.0.0.1/
\`\`\`

要在容器里访问你电脑上的服务，Linux 用宿主机 IP，Desktop、Colima、OrbStack 常用 \`host.docker.internal\`。

### 刷新 404 时看镜像里的回退

单页应用的路径在磁盘上没有文件，要靠 nginx 把请求退回 \`index.html\`。

\`\`\`nginx
try_files $uri $uri/ /index.html;
\`\`\`

本仓库模板已经这么写。开发时的 Vite 历史回退是另一套，生产镜像不读 \`vite.config\`。

## 中级

交付一个能跑的前端服务时，把构建分成可缓存的层，并分清容器怎么上网、怎么被访问。

### 一条指令通常是一层

Dockerfile 从上到下执行，某一层的输入变了，它后面的缓存整段重做。

\`\`\`dockerfile
FROM node:20-bookworm-slim
WORKDIR /repo
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && corepack prepare pnpm@10.13.1 --activate
\`\`\`

\`WORKDIR\` 也是一层。本仓库用 **pnpm@10.13.1**，和 \`packageManager\` 对齐。

### 依赖层放在源码层前面

lockfile 没变就不要重装，页面改了只重编，这是常见的缓存顺序。

\`\`\`dockerfile
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm exec turbo run build --filter=main
\`\`\`

根 \`Dockerfile\` 在安装前已经把 \`apps\`、\`packages\`、\`api\`、\`scripts\` 拷进镜像，这些目录一变，安装层会重跑。最终仍是 \`pnpm exec turbo run build --filter=\${APP}\`，\`APP\` 默认 \`main\`。

### 多阶段把编译器留在前面

最后一次 \`FROM\` 决定你推上去的那份镜像，前面阶段的文件要显式 \`COPY --from\`。

\`\`\`dockerfile
FROM node:20-bookworm-slim AS builder
FROM nginx:alpine
COPY --from=builder /repo/dist/main /usr/share/nginx/html
\`\`\`

最终镜像里没有 Node。指令细节在 [Dockerfile 与 Compose](./03-dockerfile-and-compose.md)。

### dockerignore 缩小上下文

\`.dockerignore\` 写在上下文根目录，匹配到的路径不会发给守护进程。

\`\`\`text
node_modules
.git
dist
*.md
\`\`\`

依赖在镜像里用 \`pnpm install --frozen-lockfile\` 安装。把本机 \`node_modules\` 送进去会让每一次构建变慢，平台还可能不一致。

### 默认网络是 bridge

不指定网络时，容器得到自己的 IP，通过 \`-p\` 把端口映射到主机。

\`\`\`bash
docker network ls
\`\`\`

列表里有一个名为 \`bridge\` 的网络。静态页面对外，用它加端口映射就够。

### host 和 none 是两种极端

\`host\` 让容器直接用主机的网络栈，\`none\` 则不给网卡。

\`\`\`bash
docker run --rm --network host nginx:alpine
\`\`\`

\`host\` 在 Linux 上不再需要 \`-p\`，端口就是主机端口。Desktop 的 Linux 虚拟机上，这个模式的手感有限。静态站点用不上 \`none\`。

### 自定义 bridge 让容器用名字互访

自己建的 bridge 带内置 DNS，容器名可以当主机名。

\`\`\`bash
docker network create site
docker run -d --name api --network site nginx:alpine
docker run --rm --network site curlimages/curl:8.5.0 http://api
\`\`\`

Compose 会给一个项目建这样的网络。本仓库没有 \`docker-compose.yml\`，单页用默认 bridge 即可。

### 环境变量可以烤进镜像

\`ENV\` 写在 Dockerfile 里，每次 \`docker run\` 都会带上，\`-e\` 可以在这一次覆盖它。

\`\`\`dockerfile
ENV PORT=80
\`\`\`

本仓库的 \`PORT\` 更常见的是运行时注入，用来适配 Render 或 \`docker run -e\`。构建参数 \`ARG\` 则要单独记，它不会自动变成运行时变量。

### 用 inspect 看容器 IP 和挂载

描述信息里有网络地址、环境变量和实际映射，比猜端口快。

\`\`\`bash
docker inspect page --format '{{.NetworkSettings.IPAddress}} {{.HostConfig.PortBindings}}'
\`\`\`

浏览器仍走 \`-p\` 映射到的主机端口。容器 IP 只在它所在的 Docker 网络里能直接访问。

### 从浏览器到文件是一条短路径

你打开 \`localhost:8080\`，Docker 把主机的 8080 转到容器正在听的口，nginx 再按根目录找文件。

\`\`\`text
浏览器 :8080  →  容器里的 listen  →  /usr/share/nginx/html
\`\`\`

刷新 \`/main/xxx\` 时，\`try_files … /index.html\` 让前端路由接着工作。这一步在镜像里，不在 Vite 里。

### 重启策略管的是进程退出之后

\`--restart\` 让 Engine 在容器退出或守护进程恢复时再把它拉起来。

\`\`\`bash
docker run -d --name page --restart unless-stopped -p 8080:80 nginx:alpine
\`\`\`

\`unless-stopped\` 表示你手动 stop 之后，不要在 Engine 重启时自动再开。单次看页面用 \`--rm\` 就够，这项留给要一直开着的进程。

### 只读运行能发现误写

把根文件系统设成只读，进程就只能写你明确挂进去的目录。

\`\`\`bash
docker run --rm --read-only -p 8080:80 nginx:alpine
\`\`\`

nginx 若还要写临时文件，会启动失败，这时再加一块 tmpfs。静态页面本身不需要往镜像里写。

## 高级

镜像要长期放在服务器上时，补上磁盘、探活、日志和谁有权跑进程。

### 命名卷把数据交给 Docker 保管

命名卷有自己的名字，容器删了，卷还在，适合数据库这类要留下的文件。

\`\`\`bash
docker volume create pgdata
docker run --rm -v pgdata:/var/lib/postgresql/data postgres:16
\`\`\`

\`pgdata\` 由 Docker 保管。静态站点没有要留的数据，不必加卷。

### 绑定挂载直接用主机上的目录

冒号左边写成主机路径时，容器看到的就是那份目录，改文件两边一起变。

\`\`\`bash
docker run --rm -v "$PWD/dist/main:/usr/share/nginx/html:ro" -p 8080:80 nginx:alpine
\`\`\`

\`:ro\` 表示容器里只读。这适合临时看一份已经构建好的 \`dist\`。日常改组件仍用本机 Vite，不要靠挂载源码来代替开发服务器。

### tmpfs 只活在内存里

临时目录用 tmpfs，容器停了内容就没了，也不会写进可写层。

\`\`\`bash
docker run --rm --tmpfs /tmp -p 8080:80 nginx:alpine
\`\`\`

缓存和锁文件可以放这里。用户上传不要放 tmpfs，重启即丢。

### 卷的清单和容器的清单也是分开的

匿名卷没有你起的名字，容器删了之后它可能还在，占着磁盘。

\`\`\`bash
docker volume ls
docker volume rm pgdata
\`\`\`

排障时先 \`docker volume ls\`，确认有没有忘了的卷。删卷会删掉里面的文件。

### 健康检查问的是页面还听不听

\`HEALTHCHECK\` 按间隔在容器里执行一条命令，状态会出现在 \`docker ps\` 的 STATUS 里。

\`\`\`dockerfile
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \\
  CMD wget -q -O- http://127.0.0.1/ || exit 1
\`\`\`

退出码 0 是健康。这条从 Engine **1.12** 起可用，并且要求镜像里有 \`wget\` 或 \`curl\`。本仓库根 Dockerfile 没有写它；集群里对应的是探针，见 [Kubernetes](../kubernetes/)。

### 日志默认落在本机 json 文件

不改驱动时，\`docker logs\` 读的就是这份 json 文件，可以按时间截取。

\`\`\`bash
docker logs --tail 100 --since 10m page
\`\`\`

日志驱动换成 syslog 或其他之后，\`docker logs\` 可能不再有内容。前端镜像保持默认即可，把 nginx 的错误留在标准错误输出。

### 生产进程换成非 root

\`USER\` 让后面的进程不再是 root。很多官方 nginx 镜像已经有自己的用户惯例。

\`\`\`dockerfile
USER nginx
\`\`\`

放在 \`CMD\` 之前。若进程还要绑定 80 这种低位端口，要先确认镜像允许这个用户听这个口。本仓库运行阶段使用 \`nginx:alpine\` 的默认用户设置。

### 挂上 docker.sock 等于交出控制权

把 \`/var/run/docker.sock\` 挂进容器，容器里的进程就能操纵宿主机上的 Docker。

\`\`\`bash
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock docker:cli docker ps
\`\`\`

这是高权限依赖，CI 里要单独看待。静态页面的镜像不需要这条挂载。

### 推上去的标签用不会被覆盖的名字

\`latest\` 只是一个普通标签，节点或本机可能一直用缓存里的旧层。

\`\`\`bash
docker tag my-app:dev registry.example.com/private/main:abc1234
\`\`\`

\`abc1234\` 用 git sha 这类一次性的值。本机调试可以继续用 \`:dev\`。

### 构建密钥不要写进 ENV

密码和 token 写进 \`ENV\` 或 \`COPY\` 进文件，会留在某一层里，拉到镜像的人都能看到。

\`\`\`dockerfile
# syntax=docker/dockerfile:1
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc pnpm install --frozen-lockfile
\`\`\`

这行需要 BuildKit（Engine **≥23** 默认开启）。本仓库按 lockfile 安装，公开依赖用不到密钥挂载。

### 看磁盘被谁占着

层、卷、构建缓存是三笔账，页面镜像变大时先分开看。

\`\`\`bash
docker system df
\`\`\`

构建缓存大，是因为旧的层还留着。清理用 \`docker builder prune\`，它删的是缓存，不是你打过标签的镜像。删镜像用 \`docker image rm\`，确认没有容器还在引用它。

### 一份静态镜像的最小运行

把上面收成一次运行：只映射端口、注入 \`PORT\`、不挂卷、不挂 sock。

\`\`\`bash
docker run --rm --name page -e PORT=80 -p 8080:80 my-app:dev
\`\`\`

浏览器看 \`http://localhost:8080\`，日志看 \`docker logs page\`，文件看 \`docker exec page ls /usr/share/nginx/html\`。需要副本和域名时，把同一份镜像交给 [Kubernetes](../kubernetes/) 或 [k3s](../k3s/)。

## 看完你应该能

- 用 \`docker run --rm -p 8080:80 nginx:alpine\` 在本机打开欢迎页
- 说清删容器之后镜像还在，可写层会消失
- 用 \`docker ps\`、\`docker logs\`、\`docker exec\` 判断页面为什么没出来
- 写出「先 lockfile、再 install、再源码」的层顺序，并解释缓存
- 用 bridge 映射端口，用自定义网络让容器按名字互访
- 区分命名卷、绑定挂载和 tmpfs，并判断静态前端用不上要留下的数据
- 给镜像加上健康检查，并用不会被覆盖的标签引用它
`,n='# 3. Dockerfile 与 Compose\n\nDockerfile 是生产镜像的菜谱。Compose 是本机把多个容器一起拉起来的文件。本仓库有根 `Dockerfile` 和整站用的 `Dockerfile.cvm`，**没有** `docker-compose.yml`。开发继续本机 Node + Vite。\n\n菜谱里的每一条指令做一件事。下面按「构建时」和「运行时」分开记，再学会读一份 Compose 的 `services`、`volumes`、`networks`。\n\n## 入门\n\n一条镜像菜谱从基础镜像开始，以默认启动命令结束。\n\n### 最小的静态站只有两行\n\n`FROM` 选定基础镜像，`COPY` 把已经构建好的文件放进 nginx 的网站目录。\n\n```dockerfile\nFROM nginx:alpine\nCOPY dist/main /usr/share/nginx/html\n```\n\n`docker build -t private-main:dev .` 之后，镜像里是 nginx 和拷进去的文件。浏览器能打开的是容器跑起来的结果。\n\n### 构建和运行是两次动作\n\n`docker build` 按菜谱做出镜像，`docker run` 才启动进程。\n\n```bash\ndocker build -t private-main:dev .\ndocker run --rm -p 8080:80 private-main:dev\n```\n\n本仓库真正的菜谱比这两行长：构建阶段还要 Node 和 pnpm。上面只说明「运行时是 nginx」。\n\n### FROM 决定这一阶段的起点\n\n每一次 `FROM` 开始一个新阶段，多阶段文件里可以写多次。\n\n```dockerfile\nFROM node:20-bookworm-slim AS builder\n```\n\n`AS builder` 给这个阶段起名，后面用 `COPY --from=builder` 来取文件。运行阶段再写一次 `FROM nginx:alpine`。\n\n### WORKDIR 是后面命令的当前目录\n\n相对路径的 `COPY`、`RUN` 都从 `WORKDIR` 算起，它不存在时会被创建。\n\n```dockerfile\nWORKDIR /repo\n```\n\n本仓库把仓库根放在 `/repo`。写成 `cd /repo` 的 `RUN` 只影响那一行，下一行又回到原来的目录。\n\n### CMD 是容器启动时的默认命令\n\n不在 `docker run` 后面另写命令时，就执行 `CMD`。\n\n```dockerfile\nCMD ["nginx", "-g", "daemon off;"]\n```\n\n方括号这种 exec 形式让 nginx 成为 PID 1，停止信号能直接送到进程。本仓库为了先跑 `envsubst`，实际写成了调用 `sh` 的数组，见后面的中级。\n\n### 菜谱本身不是正在跑的页面\n\n改 Dockerfile 之后要重新 build，已经在跑的容器还是旧镜像。\n\n```bash\ndocker build -t private-main:dev .\ndocker run --rm -e PORT=80 -p 8080:80 private-main:dev\n```\n\n开发时的热更新仍在本机 Vite 里完成。\n\n## 初级\n\n按执行顺序记这些指令，就能读懂一份前端镜像菜谱。\n\n### COPY 按上下文原样拷贝\n\n`COPY` 把构建上下文里的文件拷进镜像，不下载 URL，也不自动解压。\n\n```dockerfile\nCOPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./\nCOPY turbo.json ./\n```\n\n本仓库先拷这些元信息，再拷 `apps`、`packages`、`api`、`scripts`。路径相对于上下文根，也就是你执行 `docker build` 时的那个目录。\n\n### ADD 多了解压和远程 URL\n\n`ADD` 遇到压缩包会解开，遇到 URL 会去下载，结果比 `COPY` 难预测。\n\n```dockerfile\nADD dist.tar.gz /usr/share/nginx/html\n```\n\n前端菜谱用 `COPY`。只有你确实要把一个 tar 包在构建时解开，才用 `ADD`。\n\n### RUN 在构建时执行\n\n`RUN` 的结果写进新的一层，安装依赖和编译都放在这里。\n\n```dockerfile\nRUN corepack enable && corepack prepare pnpm@10.13.1 --activate\nRUN pnpm install --frozen-lockfile\n```\n\n`pnpm@10.13.1` 对齐仓库的 `packageManager`。`--frozen-lockfile` 要求锁文件和声明一致，避免构建机悄悄装上另一套版本。\n\n### ENV 会留到运行时\n\n`ENV` 写进镜像配置，容器每次启动都带上，也能在构建阶段后面的 `RUN` 里读到。\n\n```dockerfile\nENV APP=main\n```\n\n本仓库是 `ARG APP=main` 再 `ENV APP=$APP`，所以运行中的容器里有 `APP`。只写 `ARG` 时，`docker run` 之后没有这个变量。\n\n### ARG 只在构建时存在\n\n`ARG` 用 `--build-arg` 传入，改的是这一次 build，不会自动成为容器环境变量。\n\n```dockerfile\nARG APP=main\nRUN pnpm exec turbo run build --filter=${APP}\n```\n\n```bash\ndocker build --build-arg APP=main -t private-main:dev .\n```\n\n不传 `--build-arg` 时就是默认的 `main`。`ARG` 写在 `FROM` 之前时，只对那一行 `FROM` 可见。\n\n### EXPOSE 是文档里的端口\n\n`EXPOSE` 告诉读菜谱的人进程打算听哪个口，它不会把端口发布到你的电脑上。\n\n```dockerfile\nEXPOSE 80\n```\n\n真正打开主机端口的是 `docker run -p 8080:80`。本仓库根 Dockerfile 没有 `EXPOSE`，端口以运行时的 `PORT` 和 `-p` 为准。\n\n### ENTRYPOINT 是固定入口\n\n`ENTRYPOINT` 不会被 `docker run` 后面的参数整段替换，那些参数会附加在它后面。\n\n```dockerfile\nENTRYPOINT ["docker-entrypoint.sh"]\nCMD ["nginx", "-g", "daemon off;"]\n```\n\n官方 nginx 镜像用入口脚本做准备，再执行 `CMD`。你要整个换掉入口时，用 `docker run --entrypoint`。\n\n### USER 切换后面的进程身份\n\n`USER` 之后的 `RUN`、`CMD`、`ENTRYPOINT` 以这个用户执行。\n\n```dockerfile\nUSER nginx\n```\n\n放在依赖安装完成之后。前面的 `pnpm install` 若需要写系统目录，仍留在 root 阶段；运行阶段再切到 nginx 用户。\n\n### 一条指令对应一层缓存\n\n把会变的文件放在不会变的 `RUN` 后面，改页面时才不会重装依赖。\n\n```dockerfile\nCOPY package.json pnpm-lock.yaml ./\nRUN pnpm install --frozen-lockfile\nCOPY apps ./apps\n```\n\n这是常见顺序。根 `Dockerfile` 把应用目录放在 `pnpm install` 之前，那些目录变化时安装会重做，再执行 `pnpm exec turbo run build --filter=${APP}`。\n\n### shell 形式的 CMD 多包一层壳\n\n写成字符串时，实际的 PID 1 是 `/bin/sh -c`，停止容器要等 shell 转发信号。\n\n```dockerfile\nCMD nginx -g \'daemon off;\'\n```\n\n能用 exec 数组就用数组。必须先做替换、再启动 nginx 时，数组里显式写 `sh -c`，和本仓库一样。\n\n### docker run 可以盖掉 CMD\n\n`docker run` 镜像名后面的词会替换 `CMD`，用来临时执行别的命令。\n\n```bash\ndocker run --rm private-main:dev nginx -v\n```\n\n这里不再启动网站，只打印 nginx 版本。带 `ENTRYPOINT` 的镜像，这些词会变成入口的参数。\n\n## 中级\n\n要交付能跑的服务，用多阶段把编译器留在第一阶段，并把启动命令写成「先写配置，再跑 nginx」。\n\n### 多阶段从 17.05 开始\n\n第二阶段只拷贝 `dist`，pnpm 和源码留在名为 builder 的那一阶段。\n\n```dockerfile\nFROM node:20-bookworm-slim AS builder\nWORKDIR /repo\nRUN corepack enable && corepack prepare pnpm@10.13.1 --activate\nRUN pnpm install --frozen-lockfile\nRUN pnpm exec turbo run build --filter=${APP}\nFROM nginx:alpine\nCOPY --from=builder /repo/dist/${APP} /usr/share/nginx/html\n```\n\n`--from=` 可以是前面的 `AS` 名，也可以是别的镜像名。`APP` 默认 `main`。生产镜像因此没有 Node。本机调试继续用 Vite，多阶段不提供热更新。\n\n### 本仓库的启动先替换端口\n\nnginx 配置是模板，容器启动时用 `envsubst` 把 `${PORT}` 写进 `listen`，再前台运行。\n\n```dockerfile\nCOPY nginx.conf.template /etc/nginx/templates/default.conf.template\nCMD ["/bin/sh", "-c", "envsubst \'$$PORT\' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf && nginx -g \'daemon off;\'"]\n```\n\nDockerfile 里写成 `$$PORT`，是为了把 `$PORT` 交给容器里的 shell。构建时 Docker 会把 `$$` 收成 `$`。运行时用 `-e PORT=80`。\n\n### SPA 回退写在模板里\n\n找不到文件时，模板用 `try_files … /index.html` 把路径交给前端路由。\n\n```nginx\ntry_files $uri $uri/ /index.html;\n```\n\n这行在 `nginx.conf.template`，不在 Vite 配置里。刷新 `/main/xxx` 还能打开，靠的是整站镜像里的这份配置，见 [和本仓库](./04-this-repo.md)。\n\n### 过滤一个子应用用 ARG\n\nTurbo 的 `--filter` 决定编哪一个包，默认是 `main`。\n\n```dockerfile\nARG APP=main\nENV APP=$APP\nRUN pnpm exec turbo run build --filter=${APP}\n```\n\n整站不要用这个过滤。`Dockerfile.cvm` 跑的是 `pnpm run build` 再加 `postbuild`，然后拷贝整棵 `dist`。\n\n### BuildKit 才有缓存挂载\n\n把 pnpm 的缓存目录挂进某一次 `RUN`，下次构建可以复用下载，又不必把缓存提交成一层。\n\n```dockerfile\n# syntax=docker/dockerfile:1\nRUN --mount=type=cache,target=/root/.local/share/pnpm \\\n    pnpm install --frozen-lockfile\n```\n\n可选自 **≥18.09**，Engine **≥23** 默认就是 BuildKit。旧 builder 见到 `RUN --mount` 会报语法错。根 Dockerfile 目前用的是普通 `RUN`。\n\n### dockerignore 和 gitignore 各管一摊\n\n构建上下文不读 `.gitignore`，要排除的路径写在 `.dockerignore`。\n\n```text\nnode_modules\n.git\ndist\n.turbo\n```\n\n文件放在上下文根目录，和 Dockerfile 旁边。排除 `dist` 是因为产物应在镜像里重新构建，而不是把你笔记本上的旧 `dist` 拷进去。\n\n### Compose 的 services 是一组容器\n\n`services` 下面的每个键是一个服务，等价于一条带名字的 `docker run`。\n\n```yaml\nservices:\n  web:\n    build: .\n    ports:\n      - "8080:80"\n    environment:\n      PORT: "80"\n```\n\n命令是 `docker compose up -d`，中间有空格，这是 V2。带连字符的 `docker-compose` 是 V1，**2023-07** 停更。本仓库没有这份文件，示例只为了能读别人的仓库。\n\n### ports 才映射到你的电脑\n\n服务之间互访用的是容器端口，`ports` 把其中一些口送到主机。\n\n```yaml\nservices:\n  web:\n    image: private-main:dev\n    ports:\n      - "8080:80"\n  api:\n    image: ghcr.io/example/api:1.2.3\n```\n\n在这个项目的网络里，`web` 访问 API 用 `http://api:3000` 这种服务名，不走 `localhost:8080`。`localhost` 仍是各自容器自己。\n\n### volumes 在 Compose 里有两种写法\n\n短写法直接把命名卷或主机路径挂进容器，长写法放在文件底部的 `volumes` 键里声明。\n\n```yaml\nservices:\n  web:\n    image: nginx:alpine\n    volumes:\n      - site_html:/usr/share/nginx/html:ro\nvolumes:\n  site_html:\n```\n\n`site_html:` 这种只有名字的是命名卷。`./dist/main:/usr/share/nginx/html:ro` 这种带路径的是绑定挂载。静态页若已经拷进镜像，可以不写 `volumes`。\n\n### networks 让一组服务互相看见\n\n文件底部的 `networks` 声明网络，服务用 `networks` 列表加入。\n\n```yaml\nservices:\n  web:\n    image: private-main:dev\n    networks:\n      - edge\nnetworks:\n  edge:\n```\n\n同一网络里，服务名就是 DNS。不写 `networks` 时，Compose 会给这个项目建一个默认网络，服务都能互相解析。\n\n### depends_on 管的是启动顺序\n\n`depends_on` 让某个服务先启动，它不等待对方的 HTTP 已经能访问。\n\n```yaml\nservices:\n  web:\n    image: private-main:dev\n    depends_on:\n      - api\n  api:\n    image: ghcr.io/example/api:1.2.3\n```\n\nAPI 若还在做自己的启动，web 里的第一次请求仍可能失败。要等就绪，得在 Compose 里写健康检查，或在应用里重试。\n\n### 新文件可以不写 version\n\n`version: "3.8"` 是旧文件的头。现行 compose-spec 以 `services` 为起点。\n\n```bash\ndocker compose -f compose.yaml config\n```\n\n`config` 把合并后的结果打出来，用来核对端口和环境变量，不会启动容器。本仓库没有这个文件，所以这条命令在仓库根目录会提示找不到配置。\n\n## 高级\n\n镜像要交给别人拉、或要在一台机器上同时描述好几个进程时，把标签、探活和 Compose 的其余字段补完。\n\n### 推到仓库前先换上仓库名\n\n标签要包含仓库地址，`docker push` 才知道往哪送。\n\n```bash\ndocker tag private-main:dev registry.example.com/private/main:abc1234\ndocker push registry.example.com/private/main:abc1234\n```\n\n公司常用 GHCR、Harbor 或云厂商的仓库。`:latest` 会被缓存，交出去的标签用 git sha。私有仓库在集群里还要拉取凭据，那是 Kubernetes 侧的 `imagePullSecrets`。\n\n### 多架构在 buildx 里一次推完\n\n`--platform` 列出要的 CPU，`--push` 直接写入仓库。\n\n```bash\ndocker buildx build --platform linux/amd64,linux/arm64 \\\n  --build-arg APP=main \\\n  -t registry.example.com/private/main:abc1234 --push .\n```\n\nApple 芯片上的本地构建默认是 arm64。云主机若是 amd64，只推本机默认架构会在服务器上起不来。\n\n### HEALTHCHECK 让 docker ps 显示健康\n\n指令从 **≥1.12** 起可用，间隔、超时和重试写在同一条上。\n\n```dockerfile\nHEALTHCHECK --interval=30s --timeout=3s --retries=3 \\\n  CMD wget -q -O- http://127.0.0.1/ || exit 1\n```\n\n`docker ps` 的 STATUS 会出现 `healthy`。镜像里要有 `wget`。集群里更常用 Pod 的探针，前端镜像可以只在本机 `docker run` 时使用这条。\n\n### Compose 里的健康检查是同一件事\n\n服务下的 `healthcheck` 交给 Engine 执行，`depends_on` 可以等到状态变成 healthy。\n\n```yaml\nservices:\n  web:\n    image: private-main:dev\n    environment:\n      PORT: "80"\n    healthcheck:\n      test: ["CMD", "wget", "-q", "-O-", "http://127.0.0.1/"]\n      interval: 30s\n      retries: 3\n```\n\n`test` 用 exec 数组，和 Dockerfile 的 `CMD` 形式一样。本仓库没有 Compose 文件，这份片段用来读别人的 `compose.yaml`。\n\n### 密钥挂载只在一次 RUN 里可见\n\nBuildKit 的 secret 挂载不会留在最终层，适合私有源的配置文件。\n\n```dockerfile\n# syntax=docker/dockerfile:1\nRUN --mount=type=secret,id=npmrc,target=/root/.npmrc \\\n    pnpm install --frozen-lockfile\n```\n\n```bash\ndocker build --secret id=npmrc,src=$HOME/.npmrc -t private-main:dev .\n```\n\n不要把 token 写成 `ENV`。本仓库安装公开依赖时按 lockfile，没有这行。\n\n### Compose 的 env_file 相当于一串 -e\n\n`env_file` 从一个文件读环境变量，`environment` 写在 YAML 里的值更直观。\n\n```yaml\nservices:\n  web:\n    image: private-site:dev\n    env_file: [runtime.env]\n    environment:\n      PORT: "80"\n```\n\n两边都写了 `PORT` 时，以 `environment` 为准。本仓库没有 Compose 文件，这份片段用来读别人的 `compose.yaml`。\n\n### 整站菜谱换文件名\n\n根目录的默认文件名是 `Dockerfile`。整站用 `-f` 指向 `Dockerfile.cvm`。\n\n```bash\ndocker build -f Dockerfile.cvm -t private-site:dev .\n```\n\n这份文件同样是两阶段：builder 里 `pnpm run build && pnpm run postbuild`，runtime 把整棵 `/repo/dist` 拷进 html。腾讯云步骤见 [docs/tencent-cvm-docker.md](../../docs/tencent-cvm-docker.md)。\n\n### 读一份陌生 Compose 的顺序\n\n先数 `services` 有几个进程，再看谁有 `ports`，谁有 `volumes`，谁在同一张 `networks` 里。\n\n```bash\ndocker compose config --services\n```\n\n有输出就说明当前目录有 Compose 文件。本仓库这条会失败，因为没有 `docker-compose.yml`。生产集群一般也不跑 Compose，同一份镜像改用 Deployment 和 Service，见 [Kubernetes](../kubernetes/)。\n\n## 看完你应该能\n\n- 分清 `ARG`、`ENV`、`EXPOSE`、`CMD`、`ENTRYPOINT`、`USER` 谁在构建时、谁在运行时生效\n- 用 `COPY` 而不是 `ADD` 拷前端文件，并用 `RUN` 执行 `pnpm install --frozen-lockfile`\n- 写出两阶段 Dockerfile：Node 构建，nginx 只收 `dist`\n- 读懂本仓库那条 `envsubst` 启动命令里的 `$$PORT`\n- 用 `.dockerignore` 排除 `node_modules` 和 `.git`\n- 在 Compose 里指出 `services`、`volumes`、`networks` 各管什么，并知道本仓库没有这份文件\n- 给镜像打 git sha 标签再 `docker push`，避开 `:latest`\n',r="# 4. 和本仓库\n\n本仓库是前端 monorepo，**用 Docker 只做生产镜像**，开发仍是本机 Node + Vite。没有 `docker-compose.yml`，也没有 k8s 清单。\n\n根目录 `Dockerfile` 打**一个**子应用。整站用 [`Dockerfile.cvm`](../../Dockerfile.cvm)：全量构建，拷贝整棵 `dist`，路径才是 qiankun 的 `/main/`、`/login/` 等。镜像、层和 Compose 的读法在 [概念](./02-concepts.md) 与 [Dockerfile 与 Compose](./03-dockerfile-and-compose.md)。\n\n## 入门\n\nDocker 在这里只回答一件事：页面构建完以后，用什么文件对外提供。\n\n### 先打默认的 main\n\n`APP` 不传也是 `main`。得到的镜像里是 nginx 和 `dist/main`，不是 Vite 开发服务器。\n\n```bash\ndocker build --build-arg APP=main -t private-main:dev .\n```\n\n在仓库根目录执行。末尾的 `.` 把整个 monorepo 当作构建上下文。\n\n### 两阶段各用一个基础镜像\n\nbuilder 从 `node:20-bookworm-slim` 开始，runtime 从 `nginx:alpine` 重新开始。\n\n```dockerfile\nFROM node:20-bookworm-slim AS builder\nFROM nginx:alpine\n```\n\n最终镜像只有第二阶段。Node 只在构建阶段出现。\n\n### 工作目录是 /repo\n\n后面的拷贝和 `pnpm` 都相对这个目录。\n\n```dockerfile\nWORKDIR /repo\n```\n\n容器里的源码路径是 `/repo/apps` 这一类，和你笔记本上的路径不是同一套。\n\n### 本机开发不进镜像\n\n改组件、看热更新，继续本机的 Node 和 Vite。镜像里没有 `vite dev`。\n\n```bash\npnpm exec turbo run build --filter=main\n```\n\n这条和镜像里的构建走同一条 Turbo 路径。OpenAPI 生成挂在依赖任务上，所以镜像里用 Turbo，而不是绕开它只跑子应用的 `build`。\n\n### 运行时把端口送进容器\n\n模板在启动时读 `PORT`，映射的容器侧要和它相同。\n\n```bash\ndocker run --rm -e PORT=80 -p 8080:80 private-main:dev\n```\n\n浏览器打开 `http://localhost:8080`。这是该应用自己的页面，地址栏里还没有 `/main/` 前缀。\n\n### 整站换一份文件名\n\nqiankun 生产 base 是 `/main/`、`/login/` 等，发布物是整棵 `dist/`。\n\n```bash\ndocker build -f Dockerfile.cvm -t private-site:dev .\n```\n\n根 `Dockerfile` 只把 `dist/${APP}` 放到站点根，用它发整站时路径对不上。\n\n## 初级\n\n对着仓库改的时候，按 builder、runtime、启动命令三段看。\n\n### pnpm 版本用 corepack 钉死\n\nbuilder 里启用 corepack，并激活和 `packageManager` 相同的 pnpm。\n\n```dockerfile\nRUN corepack enable && corepack prepare pnpm@10.13.1 --activate\n```\n\n这里的 **pnpm@10.13.1** 不要随手改成最新版。锁文件是按这个版本算的。\n\n### 先拷工作区和清单\n\n安装前拷进的是包管理需要的文件，以及各个包的源码树。\n\n```dockerfile\nCOPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./\nCOPY turbo.json ./\nCOPY apps ./apps\nCOPY packages ./packages\nCOPY api ./api\nCOPY scripts ./scripts\n```\n\n`apps`、`packages`、`api`、`scripts` 在 `pnpm install` 之前就进了镜像。这些目录一变，安装那一层会重做。\n\n### 安装必须按锁文件\n\n`--frozen-lockfile` 在锁和声明不一致时直接失败，构建机不会自己改锁。\n\n```dockerfile\nRUN pnpm install --frozen-lockfile\n```\n\n依赖装在镜像里，不使用你笔记本上的 `node_modules`。\n\n### APP 既是构建参数也写进了环境\n\n默认值是 `main`。`ENV` 让运行中的容器也能读到这次构建选了哪个应用。\n\n```dockerfile\nARG APP=main\nENV APP=$APP\nRUN pnpm exec turbo run build --filter=${APP}\n```\n\n换子应用时只改构建参数，例如 `--build-arg APP=login`，产物就在 `dist/login`。\n\n### 静态文件放进 nginx 的网站目录\n\nruntime 阶段再次声明 `APP`，从 builder 拷出对应的 `dist`。\n\n```dockerfile\nARG APP=main\nENV APP=$APP\nCOPY --from=builder /repo/dist/${APP} /usr/share/nginx/html\n```\n\n`COPY --from` 只能在这一行使用前一阶段的文件。没有被拷出来的源码和 `node_modules` 不在最终镜像里。\n\n### 模板在启动时写成真正的配置\n\n`nginx.conf.template` 放进 nginx 镜像约定的模板目录，启动命令再用 `envsubst` 写出 `listen`。\n\n```dockerfile\nCOPY nginx.conf.template /etc/nginx/templates/default.conf.template\nCMD [\"/bin/sh\", \"-c\", \"envsubst '$$PORT' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf && nginx -g 'daemon off;'\"]\n```\n\n`$$PORT` 在构建时变成 `$PORT`，好把容器里的环境变量交给 `envsubst`。`nginx -g 'daemon off;'` 让主进程留在前台。\n\n### 刷新靠 try_files\n\n模板把不存在的路径退回首页，前端路由才能在刷新后继续。\n\n```nginx\ntry_files $uri $uri/ /index.html;\n```\n\n`listen` 的值是 `${PORT}`。所以 `-e PORT=80` 和 `-p` 的容器侧要一起是 80。\n\n### 换子应用只改 APP 和标签\n\n标签是你起的名字，Turbo 过滤哪一个包由 `APP` 决定。\n\n```bash\ndocker build --build-arg APP=login -t private-login:dev .\ndocker run --rm -e PORT=80 -p 8080:80 private-login:dev\n```\n\n拷贝的是 `dist/login`。这仍然是单应用布局，不是整站的 `/login/` 前缀。\n\n### 确认最终镜像里没有 Node\n\n运行阶段的基础镜像是 nginx，可以只问它的版本。\n\n```bash\ndocker run --rm private-main:dev nginx -v\n```\n\n打印 nginx 版本。同一镜像里没有 `pnpm` 命令，也没有仓库源码。\n\n### 看网站目录里有没有首页\n\n构建成功只说明命令退出码是 0，文件是否在 html 目录要再看一眼。\n\n```bash\ndocker run --rm private-main:dev ls /usr/share/nginx/html\n```\n\n应能看到 `index.html`。列表是空的，说明 `dist/${APP}` 没有产出，先在本机跑同一条 Turbo 构建。\n\n## 中级\n\n浏览器要的是静态文件。这一层把单应用、整站、以及本机验证对齐。\n\n### Turbo 会先做依赖包的生成\n\n注释里写了要走 Turbo，才会先跑依赖包的 `^generate`，例如 OpenAPI 生成 `gen/`。\n\n```dockerfile\nRUN pnpm exec turbo run build --filter=${APP}\n```\n\n不要改成只进入某一个 app 目录执行 `pnpm build`。本地能编过、镜像里失败，先核对是不是绕开了 Turbo。\n\n### 整站构建多一步 postbuild\n\n`Dockerfile.cvm` 的 builder 在安装之后跑全量构建，再跑 postbuild。\n\n```dockerfile\nENV NODE_ENV=production\nRUN pnpm run build && pnpm run postbuild\n```\n\n基础镜像同样是 `node:20-bookworm-slim`，pnpm 同样是 **10.13.1**，安装同样是 `pnpm install --frozen-lockfile`。\n\n### 整站拷贝的是整棵 dist\n\nruntime 不再按 `APP` 取子目录，网站根就是 monorepo 的 `dist`。\n\n```dockerfile\nCOPY --from=builder /repo/dist /usr/share/nginx/html\n```\n\n这样 html 下面有 `main/`、`login/` 等目录，和 qiankun 生产 base `/main/`、`/login/` 对得上。启动命令仍是 `envsubst` 写 `${PORT}`，模板仍是同一份 `nginx.conf.template`。\n\n### 本机用 8080 看整站\n\n映射可以放在高位端口，容器里继续听 80。\n\n```bash\ndocker build -f Dockerfile.cvm -t private-site:dev .\ndocker run --rm -e PORT=80 -p 8080:80 private-site:dev\n```\n\n浏览器看 `http://localhost:8080/main/` 这一类路径。根路径上没有单应用那种「整个站点就是 main」的布局。\n\n### 什么时候用根 Dockerfile\n\n只发布一个应用，或 Render 那种单应用、端口由平台注入的布局，用根文件。\n\n```bash\ndocker build --build-arg APP=main -t private-main:dev .\n```\n\n`APP` 默认 `main`。平台注入的 `PORT` 由同一条 `envsubst` 写进 `listen`。\n\n### 什么时候改用 Dockerfile.cvm\n\n腾讯云上要整站、浏览器路径是 `/main/` 和 `/login/` 时，用 `Dockerfile.cvm`。\n\n```bash\ndocker run --rm -e PORT=80 -p 80:80 private-site:dev\n```\n\n推 TCR、在 CVM 上这样映射的步骤见 **[docs/tencent-cvm-docker.md](../../docs/tencent-cvm-docker.md)**。\n\n### 仓库里没有 Compose\n\n多个进程一起拉起的文件没有放进仓库。单页生产镜像用一条 `docker run` 就够。\n\n```bash\nls docker-compose.yml compose.yaml\n```\n\n这两条路径都不存在。读别人的 Compose 时看 `services`、`volumes`、`networks`，写法在 [Dockerfile 与 Compose](./03-dockerfile-and-compose.md)。\n\n### 仓库里也没有集群清单\n\nDeployment、Service、Helm chart 都还没进仓库。Docker 这一步结束在镜像。\n\n```bash\ndocker images private-main\n```\n\n有 `private-main:dev` 只说明本机打成了。要跑副本和域名，清单得另写，见 [Kubernetes](../kubernetes/) 与 [k3s](../k3s/)。\n\n### 构建上下文很大时先看拷了什么\n\n根 Dockerfile 拷贝 `apps`、`packages`、`api`、`scripts`，这些目录都会进构建上下文。\n\n```text\nnode_modules\n.git\n```\n\n若旁边有 `.dockerignore`，应排除 `node_modules` 和 `.git`。没有这份文件时，上下文会把它们一起发给守护进程，构建会变慢。依赖仍以镜像内的 `pnpm install --frozen-lockfile` 为准。\n\n### 改一行页面会让安装层重跑\n\n因为源码树在 `pnpm install` 之前拷入，改 `apps` 里的组件也会使安装那条 `RUN` 失效。\n\n```dockerfile\nCOPY apps ./apps\nRUN pnpm install --frozen-lockfile\n```\n\n这是根文件的实际顺序。常见的「先安装、后拷源码」能让页面改动只重编，那是另一份写法；看本仓库时以文件里的顺序为准。\n\n## 高级\n\n镜像要离开本机时，把标签、架构和集群上的运行时接上。开发仍不放进这一步。\n\n### 交出去的标签用 git sha\n\n本机的 `:dev` 可以覆盖。推进仓库的标签用不会被下一次构建悄悄换成旧缓存的名字。\n\n```bash\ndocker tag private-site:dev registry.example.com/private/site:abc1234\ndocker push registry.example.com/private/site:abc1234\n```\n\n单应用把 `private-main` 换成同样的形式。`:latest` 不拿来当生产标签。\n\n### 云主机的 CPU 要写进构建\n\nApple 芯片上直接 `docker build` 得到的是 arm64。腾讯云 CVM 若是 amd64，要在构建时指定平台。\n\n```bash\ndocker build --platform linux/amd64 -f Dockerfile.cvm -t private-site:dev .\n```\n\n只跑在和本机相同的 CPU 上时，可以不写 `--platform`。两边都要跑时，用 buildx 的多平台参数，见 [版本时间线](./01-version-timeline.md)。\n\n### 集群里的环境变量仍然是 PORT\n\nPod 的 `env` 和 `docker run -e` 把同一个变量送进容器，启动命令不用改。\n\n```yaml\nenv:\n  - name: PORT\n    value: \"80\"\n```\n\n`value` 是字符串。nginx 模板只认这个变量，不认 Kubernetes 自己的端口名字。这份 YAML 是示例，仓库里还没有对应文件。\n\n### 节点上不装 Docker\n\n镜像是 OCI 格式，k3s 和 k8s 的节点用自带的 containerd 就能拉起来。\n\n```bash\ndocker build --build-arg APP=main -t private-main:dev .\n```\n\n构建留在装了 Engine 的本机或 CI。不要把 Docker 或 kubectl 装进前端镜像，也不要在镜像里放管理员 kubeconfig。\n\n### 入口不是 Dockerfile 的事\n\nk3s 默认入口是 Traefik。完整集群用 Ingress 或 Gateway。它们把域名转到已经在跑的容器。\n\n```text\n镜像提供文件和 listen\nService 提供稳定端口\nIngress / Traefik 提供域名\n```\n\n`try_files … /index.html` 仍然在镜像里完成。不必为每个前端路由写一条入口规则。写法见 [kubernetes](../kubernetes/) 与 [k3s](../k3s/)。\n\n### 健康检查不在根文件里\n\n根 Dockerfile 和 `Dockerfile.cvm` 都没有 `HEALTHCHECK`。本机用日志和 HTTP 看它是否活着。\n\n```bash\ndocker logs page\ndocker run --rm private-main:dev wget -q -O- http://127.0.0.1/\n```\n\n第二条要在 `PORT` 对应的端口上请求；默认示例是容器里的 80。集群里改用 liveness 和 readiness，字段在 Pod 上，不在 Dockerfile 上。\n\n### 不要把开发服务器打进去\n\n`vite` 的开发命令依赖本机文件监听和未打包的模块，和生产镜像的 nginx 不是一条路径。\n\n```bash\npnpm exec vite\n```\n\n这条在本机跑。Dockerfile 的 `RUN` 里只有 `pnpm install` 和 Turbo 的 `build`。看生产包时用已经打好的镜像。\n\n### 对照两份文件的差异\n\n两份菜谱的 runtime 都是 `nginx:alpine`，差异在构建命令和拷贝范围。\n\n```text\n根 Dockerfile     turbo --filter=${APP}    拷贝 dist/${APP}\nDockerfile.cvm    build 并且 postbuild     拷贝整棵 dist\n```\n\npnpm 版本、`frozen-lockfile`、`envsubst` 和 `try_files … /index.html` 两边相同。选错文件时，页面能开，路径会错。\n\n## 看完你应该能\n\n- 用 `docker build --build-arg APP=main -t private-main:dev .` 打出单应用镜像\n- 用 `-e PORT=80 -p 8080:80` 在本机打开，并知道刷新靠 `try_files … /index.html`\n- 说清 builder 用 `node:20-bookworm-slim`、`pnpm@10.13.1` 和 Turbo，runtime 只有 nginx\n- 读懂启动命令里的 `envsubst '$$PORT'`\n- 整站改打 `Dockerfile.cvm`，因为生产 base 是 `/main/`、`/login/`\n- 指出本仓库没有 Compose，也还没有 k8s 清单\n- 把同一份镜像交给 containerd 来跑，构建仍留在 Docker Engine\n",i=`# Docker

**定位：** 把应用打成 **镜像**、在本机/CI 里 **跑容器**。本仓库根目录有 \`Dockerfile\`：多阶段构建前端静态资源，再用 nginx 提供 SPA。集群里真正拉起容器的通常是 **containerd**（k8s / k3s），不一定再经过 Docker Engine。

官方：[docs.docker.com](https://docs.docker.com/) · Engine 发行说明 [28](https://docs.docker.com/engine/release-notes/28/) / [29](https://docs.docker.com/engine/release-notes/29/)

当前主线（2026-08）：**Docker Engine 29.x**（29.0 起于 **2025-11**）。很多 Linux 发行版包、旧文档仍写 24–28，概念通用。

开发仍是本机 Node + Vite。Docker 在这个仓库里只做生产镜像。

## 怎么读

| 顺序 | 文档 | 版本基线 |
| --- | --- | --- |
| 1 | [版本时间线](./01-version-timeline.md) | 1.0 → **29** |
| 2 | [镜像、容器、网络、存储](./02-concepts.md) | 全程；BuildKit **≥18.09**、默认 **≥23** |
| 3 | [Dockerfile 与 Compose](./03-dockerfile-and-compose.md) | 多阶段 **≥17.05**；\`docker compose\` **V2** |
| 4 | [和本仓库](./04-this-repo.md) | 根 \`Dockerfile\` + nginx；腾讯云整站用 \`Dockerfile.cvm\` |

最短路径：镜像 ≠ 容器 → \`Dockerfile\` 多阶段 → 知道本仓库没有 Compose 文件 → 知道 **k8s 不需要 Docker Engine**（**1.24** 去掉 dockershim）。

上腾讯云 CVM：**整站**用 [\`Dockerfile.cvm\`](../../Dockerfile.cvm)，步骤见 [docs/tencent-cvm-docker.md](../../docs/tencent-cvm-docker.md)。根 \`Dockerfile\` 是单应用/Render 布局，和生产 \`/main/\`、\`/login/\` 对不上。

## 和 k8s / k3s

| 步骤 | 谁来做 |
| --- | --- |
| \`Dockerfile\` / \`docker build\` | 打出 OCI 镜像 |
| Docker Engine | 本机与 CI 构建（本仓库这条） |
| containerd / CRI-O | k8s、k3s 节点上跑 Pod（**≥1.24** 默认不再走 Docker） |

继续：[Kubernetes](../kubernetes/) · [k3s](../k3s/)

Kubernetes 负责「跑几份、挂了重启」，k3s 是轻量的那一版 Kubernetes。入口、副本那些写法留在那两篇。

## 入门

这一层把 Docker 放回这条链：它把前端构建结果封成镜像。

### 镜像是打好的包

镜像是只读的文件层，加上默认命令和环境变量，用标签来引用。

\`\`\`bash
docker image ls
\`\`\`

\`nginx:alpine\` 和 \`node:20-bookworm-slim\` 都是这种标签。本仓库构建阶段用后者，跑起来的阶段用前者。

### 容器是包跑起来的进程

容器在只读镜像上加一层可写层，然后启动里面的进程；停掉容器，这层可写改动跟着消失。

\`\`\`bash
docker run --rm -p 8080:80 nginx:alpine
\`\`\`

浏览器打开 \`http://localhost:8080\` 能看到欢迎页。\`--rm\` 让容器一停就删掉，镜像还在。

### 先看 Engine 版本

文档和报错要对上 Engine，而不是套件外壳的版本号。

\`\`\`bash
docker version
\`\`\`

输出里的 Engine 落在 29.x，就和本稿主线一致；落在 24–28 也照样能读后面的概念。

### Desktop 的 4.x 是另一套编号

Mac 或 Windows 上的 Docker Desktop 是虚拟机加界面，版本号停在 4.x，和 Engine 的 29 不是同一个数。

\`\`\`bash
docker version --format 'engine={{.Server.Version}}'
\`\`\`

排错时看这一行的 Server。关于页上的 Desktop 4.x 不能用来判断多阶段或 BuildKit 能不能用。

### 开发机继续跑 Vite

改组件、看热更新，还是本机的 Node 和 Vite；镜像里没有开发服务器。

\`\`\`bash
pnpm exec turbo run build --filter=main
\`\`\`

这条和镜像里的构建是同一条路径。只有要看生产包长什么样时，才需要 \`docker build\`。

### 打出来的是 OCI 镜像

2015 年的 OCI 把镜像格式定成了公共标准，所以这份镜像可以交给别的运行时。

\`\`\`bash
docker build --build-arg APP=main -t private-main:dev .
\`\`\`

标签 \`private-main:dev\` 是你在本机起的名字。集群节点上用 containerd 拉同一份镜像即可，不必再装一套 Docker Engine。

## 初级

这一层是每天会敲的几条：打一个单应用镜像，映射端口，看它有没有活着。

### 在仓库根目录构建

当前目录是构建上下文，Dockerfile 在这个上下文里执行。

\`\`\`bash
docker build --build-arg APP=main -t private-main:dev .
\`\`\`

\`APP\` 默认就是 \`main\`，这条和默认值相同。产物镜像里是 nginx 和 \`dist/main\`。

### 把容器端口送到本机

\`-p\` 的左边是你电脑上的端口，右边是容器里进程在听的端口。

\`\`\`bash
docker run --rm -e PORT=80 -p 8080:80 private-main:dev
\`\`\`

浏览器开 \`http://localhost:8080\`。\`-e PORT=80\` 让镜像里的模板把 nginx 的 \`listen\` 写成 80，所以右边也是 80。

### 看谁还在跑

\`docker ps\` 只列还在跑的容器，名字和端口映射都在这一张表里。

\`\`\`bash
docker ps
\`\`\`

STATUS 里如果是 \`Up\`，进程还在。表格是空的，说明容器已经退出，接着去看日志。

### 退出前打了什么

容器的标准输出就是日志，nginx 报错会先出现在这里。

\`\`\`bash
docker logs <id>
\`\`\`

\`<id>\` 用 \`docker ps\` 或 \`docker ps -a\` 里的那一列。配置里的端口和 \`-e PORT\` 对不上时，日志里通常有 listen 失败。

### 镜像清单和容器清单是两份

镜像还在，只说明包没删；页面打不开，要再看容器有没有起来、端口有没有映射。

\`\`\`bash
docker images
docker ps -a
\`\`\`

\`docker ps -a\` 连已经退出的容器一起列出来。退出的容器不占端口，可写层还在，直到 \`docker rm\`。

### 容器里的 localhost 是它自己

你在浏览器里打开的 \`localhost\` 是你的电脑；容器里的进程访问 \`localhost\`，到达的是容器自己的网卡。

\`\`\`bash
docker run --rm private-main:dev wget -q -O- http://127.0.0.1/
\`\`\`

这条在容器内部请求 nginx。容器要访问你电脑上的 Vite，Linux 用宿主机 IP，Desktop 常用 \`host.docker.internal\`。

## 中级

这一层把「编译」和「对外提供页面」拆开，并学会读一份别人写的 Compose。

### 根 Dockerfile 是两阶段

builder 用 \`node:20-bookworm-slim\` 编页面，runtime 用 \`nginx:alpine\` 只接收静态文件。

\`\`\`dockerfile
FROM node:20-bookworm-slim AS builder
WORKDIR /repo
RUN corepack enable && corepack prepare pnpm@10.13.1 --activate
RUN pnpm install --frozen-lockfile
RUN pnpm exec turbo run build --filter=\${APP}

FROM nginx:alpine
COPY --from=builder /repo/dist/\${APP} /usr/share/nginx/html
\`\`\`

这是结构缩略。锁文件拷贝、\`ENV APP\` 和 \`nginx.conf.template\` 以仓库里的文件为准，细节在[和本仓库](./04-this-repo.md)。

### 最终镜像里没有 Node

第二阶段从 nginx 重新开始，builder 里的 pnpm 和源码不会自动跟过来。

\`\`\`bash
docker run --rm private-main:dev nginx -v
\`\`\`

打印的是 nginx 版本。运行时镜像没有 \`pnpm\`，也没有仓库源码。

### 端口写在启动时

根 Dockerfile 的启动命令用 \`envsubst\` 把 \`\${PORT}\` 写进 nginx 配置，再前台跑 nginx。

\`\`\`bash
docker run --rm -e PORT=8081 -p 8081:8081 private-main:dev
\`\`\`

\`-e\` 和 \`-p\` 的容器侧要是同一个数字。本机习惯用 \`PORT=80\` 配 \`-p 8080:80\`。

### 刷新靠镜像里的回退

单页应用的路径在服务器上没有对应文件，模板用 \`try_files … /index.html\` 把请求交回前端路由。

\`\`\`nginx
try_files $uri $uri/ /index.html;
\`\`\`

这一步发生在生产镜像里，不是 Vite 开发服务器。完整模板在仓库的 \`nginx.conf.template\`。

### 本仓库没有 Compose 文件

\`docker-compose.yml\` 不在仓库里。别人的项目里如果有，先看 \`services\` 下面每个名字是一个容器。

\`\`\`yaml
services:
  web:
    image: private-main:dev
    ports:
      - "8080:80"
    environment:
      PORT: "80"
\`\`\`

\`ports\` 等价于 \`docker run -p\`，\`environment\` 等价于 \`-e\`。\`volumes\` 和 \`networks\` 的读法在[Dockerfile 与 Compose](./03-dockerfile-and-compose.md)。

### 构建上下文别把依赖再送一遍

\`.dockerignore\` 的作用和 \`.gitignore\` 类似，把 \`node_modules\`、\`.git\` 挡在发送给守护进程的目录之外。

\`\`\`text
node_modules
.git
dist
\`\`\`

依赖是在镜像里 \`pnpm install --frozen-lockfile\` 装的。本机 \`node_modules\` 送进去又大又慢，Mac 上编出来的原生模块在 Linux 容器里还对不上。

## 高级

这一层把镜像交出去：整站布局、不可变标签、以及节点上谁来跑。

### 整站用另一份菜谱

qiankun 生产 base 是 \`/main/\`、\`/login/\` 等。根 \`Dockerfile\` 只把 \`dist/\${APP}\` 放到站点根，路径对不上整站。

\`\`\`bash
docker build -f Dockerfile.cvm -t private-site:dev .
\`\`\`

\`Dockerfile.cvm\` 执行 \`pnpm run build\` 和 \`postbuild\`，把整棵 \`dist\` 拷进 html。单应用继续用根文件和 \`APP\`。

### 腾讯云单机按那份文档走

推 TCR、在 CVM 上映射 80 的步骤写在仓库文档里，这篇只保留命令的形状。

\`\`\`bash
docker run --rm -e PORT=80 -p 80:80 private-site:dev
\`\`\`

步骤见 [docs/tencent-cvm-docker.md](../../docs/tencent-cvm-docker.md)。根 \`Dockerfile\` 是单应用或 Render 那种布局。

### 生产标签用不可变的名字

\`:latest\` 会被机器缓存，看起来像更新了，跑的仍是旧层。交出去的标签用 git sha 或明确的版本号。

\`\`\`bash
docker tag private-site:dev registry.example.com/private/site:abc1234
docker push registry.example.com/private/site:abc1234
\`\`\`

本机的 \`:dev\` 可以天天覆盖。推进仓库、交给集群的那一个不要覆盖。

### 集群节点跑的是 containerd

**1.24** 去掉的是 kubelet 里的 dockershim。节点上拉起容器的是 containerd 或 CRI-O。

\`\`\`bash
docker build --build-arg APP=main -t private-main:dev .
\`\`\`

构建留在装了 Docker Engine 的本机或 CI。节点不必为了跑这个 nginx 镜像再装 Docker。副本和入口见 [Kubernetes](../kubernetes/) 与 [k3s](../k3s/)。

## 看完你应该能

- 说出 Docker 只负责镜像，集群上跑容器的是 containerd
- 用 \`docker version\` 分清 Engine 29.x 和 Desktop 4.x
- 用根 \`Dockerfile\` 打出 \`private-main:dev\` 并在 8080 打开
- 指出整站要换 \`Dockerfile.cvm\`，因为生产路径是 \`/main/\`、\`/login/\`
- 读一份只有 \`services\` 的 Compose，并知道本仓库没有这份文件
- 按上面的表决定下一篇读概念、Dockerfile 还是本仓库
`,a="# 1. ESLint 版本时间线\n\n| 版本 | 时间 | 一句话 |\n| --- | --- | --- |\n| 1–3 | 2013–2016 | 取代 JSHint；可插拔规则 |\n| 4–6 | 2017–2019 | 范围收紧、`eslint:recommended` 进化 |\n| **7** | 2020 | 可选链等语法、报告格式 |\n| **8** | 2021 | `eslintrc` 成熟期；**2024-10 EOL** |\n| **9.0** | 2024-04 | **默认 Flat Config**（`eslint.config.js`）；eslintrc 要兼容包才读 |\n\n| 包 | 对齐 |\n| --- | --- |\n| `eslint` 8 | `.eslintrc.*`；`eslint-plugin-react` 老文档 |\n| `eslint` 9 | `eslint.config.js`；**typescript-eslint v8** |\n| `eslint-plugin-react-hooks` | 跟 React 版本；19.2 要新到认识 `useEffectEvent` |\n| `@eslint/js` | 9 的官方推荐集 |\n| `eslint-config-prettier` | 关掉和 Prettier 冲突的格式规则 |\n\nOxlint 的规则 id 大量沿用 ESLint 社区的名字（`no-unused-vars`）。先把上面两张表对上，再读 Oxlint 文档会快很多。检查管对错，格式化管排版。\n\n## 入门\n\n### 表的最后一行是现在的默认\n\n从 2024-04 的 9.0 起，ESLint 默认读 `eslint.config.js`，更早的 `.eslintrc.*` 要装兼容包才会被 9 读取。\n\n```js\nexport default [];\n```\n\n### 先看本机打出来的主版本\n\n`npx eslint --version` 的主版本号去对表：9 按平面配置写，8 继续用 `.eslintrc.*`。\n\n```bash\nnpx eslint --version\n```\n\n### 1 到 3 把规则做成可插拔\n\n2013–2016 的 1–3 用可插拔规则取代 JSHint，后来的规则名就是从这里长出来的。\n\n```js\nrules: { eqeqeq: 'error' }\n```\n\n### 4 到 6 把推荐集收紧\n\n2017–2019 的 4–6 让 `eslint:recommended` 成为一组会随版本进化的基础规则。\n\n```js\nextends: ['eslint:recommended']\n```\n\n### 7 跟上可选链\n\n2020 的 7 能解析可选链这类语法，报告格式也在这一代定型。\n\n```js\nconst city = user?.address?.city;\n```\n\n## 初级\n\n### 8 的文件名就是 .eslintrc\n\n2021 的 8 是 `eslintrc` 的成熟期，打开旧仓库先看有没有 `.eslintrc.cjs` 这类文件。\n\n```js\n// 文件名是 .eslintrc.cjs\nmodule.exports = {\n  root: true,\n  extends: ['eslint:recommended'],\n  rules: { 'no-console': 'warn' },\n};\n```\n\n### 8 已在 2024-10 停止维护\n\n表里的 **2024-10 EOL** 表示 8 不再收安全修复，新项目按 9 的 `eslint.config.js` 写。\n\n```bash\nnpx eslint --version\n```\n\n### extends 是 8 的文档用语\n\n`eslint:recommended`、`plugin:react/recommended` 出现在 `extends` 数组里时，你在看 8 的文档。\n\n```js\nextends: ['eslint:recommended', 'plugin:react/recommended']\n```\n\n### 9 默认不读那份旧文件\n\n人在 9 上改 `.eslintrc.cjs`，命令却在读 `eslint.config.js`，改动不会进这次检查。\n\n```bash\nnpx eslint src\n```\n\n### 包表的第一行对的是 8\n\n`eslint` 8 搭配 `.eslintrc.*`，React 插件要去看标着 8 的老文档。\n\n```js\nplugins: ['react']\n```\n\n## 中级\n\n### 9 和 typescript-eslint v8 放在一起\n\n包表第二行：`eslint` 9 用 `eslint.config.js`，TypeScript 规则用 **typescript-eslint v8**。\n\n```js\nimport tseslint from 'typescript-eslint';\n\nexport default [...tseslint.configs.recommended];\n```\n\n### @eslint/js 提供 9 的推荐集\n\n`js.configs.recommended` 就是包表里 `@eslint/js` 那一行，用来代替 8 的 `eslint:recommended`。\n\n```js\nimport js from '@eslint/js';\n\nexport default [js.configs.recommended];\n```\n\n### hooks 插件跟着 React 版本\n\n`eslint-plugin-react-hooks` 要新到认识 React 19.2 的 `useEffectEvent`，插件版本跟 React 走。\n\n```js\nconst onSave = useEffectEvent(() => {\n  save(id);\n});\n```\n\n### 格式规则用最后一行那个包关掉\n\n`eslint-config-prettier` 关掉和 Prettier 冲突的格式规则，所以它在配置数组的最后。\n\n```js\nimport prettier from 'eslint-config-prettier';\n\nexport default [js.configs.recommended, prettier];\n```\n\n### 引号和分号只留格式化\n\nESLint 和 Prettier 同时管引号、分号时，保存会把同一行改两次；保存时只跑一个格式化器。\n\n```js\nconst user = { name: 'Ada' };\n```\n\n### 本仓库根上没有 eslint.config.js\n\n应用检查是 `pnpm lint`（Oxlint），规则名和表里这些 ESLint 名字相通，级别写在各 app 的 `.oxlintrc.json`。\n\n```bash\npnpm lint\n```\n\n### 同一主版本只留一份会被读到的配置\n\n8 的 `.eslintrc.*` 和 9 的 `eslint.config.js` 不要各写一份又同时生效，先用 `--version` 决定留哪一个。\n\n```bash\nnpx eslint --version\n```\n\n## 高级\n\n### 留着旧文件时有两条路\n\n8 已经 EOL 的仓库，要么整份迁到 `eslint.config.js`，要么显式装 9 的兼容包去读 `.eslintrc.*`。\n\n```bash\nnpx eslint src\n```\n\n### 兼容包只用于过渡\n\n装上兼容包之后，9 才会读取 `.eslintrc.*`；新项目直接写 `eslint.config.js`。\n\n```js\nexport default [\n  { rules: { eqeqeq: 'error' } },\n];\n```\n\n### 版本对齐之后再写自定义规则\n\n自定义规则依赖「命令读到的就是你改的那份配置」，主版本和文件名对上再写 `context.report`。\n\n```js\ncreate(context) {\n  return {\n    DebuggerStatement(node) {\n      context.report({ node, message: '不要提交 debugger' });\n    },\n  };\n}\n```\n\n### 警告也可以变成失败\n\n`npx eslint . --max-warnings 0` 在已对齐的配置上检查，还有 warn 时退出码不是 0。\n\n```bash\nnpx eslint . --max-warnings 0\n```\n\n### 本仓库不跑这行 ESLint\n\n根脚本是 `pnpm lint`，它经由 turbo 跑各 app 的 Oxlint，不会去执行上面的 `npx eslint`。\n\n```json\n\"lint\": \"turbo run lint --filter=./apps/*\"\n```\n\n### 升级 9 时连同解析器一起换\n\n8 的 `parser: '@typescript-eslint/parser'` 在 9 里放到 `languageOptions.parser`，并改用 typescript-eslint v8 的推荐配置。\n\n```js\n{\n  languageOptions: {\n    parser: tseslint.parser,\n  },\n}\n```\n\n## 看完你应该能\n\n- 用 `npx eslint --version` 对上表里的 8 还是 9\n- 说出 9.0（2024-04）默认读 `eslint.config.js`，8 在 2024-10 EOL\n- 把 `@eslint/js`、typescript-eslint v8、`eslint-config-prettier` 和 ESLint 9 放在一起\n- 确认 hooks 插件认得当前 React，包括 19.2 的 `useEffectEvent`\n- 看见 `.eslintrc.*` 就去查 8 的文档，看见 `eslint.config.js` 就按 9 改\n- 知道本仓库日常是 `pnpm lint`，格式规则不交给 ESLint\n",o=`# 2. 规则、插件、平面配置

ESLint 在运行前读语法树，把会出问题的写法报出来。分号、引号、换行、一行多长，交给 Prettier 或本仓库的 Oxfmt。两边的分工用 \`eslint-config-prettier\`：它关掉 ESLint 里的格式规则，避免同一处被改两次。保存时只跑一个格式化器。

## 入门

### 它管对错

变量写了没人读、\`==\` 做了意料之外的类型转换、React hooks 漏了依赖、源码里留着 \`debugger\`，都归检查。

\`\`\`js
if (count == 1) {
  start();
}
\`\`\`

### 排版交给格式化工具

单引号还是双引号、句末有没有分号、对象最后一项的逗号、\`printWidth\`，由格式化工具统一改。

\`\`\`js
const user = { name: 'Ada', role: 'dev' };
\`\`\`

### 最小命令扫一个目录

\`npx eslint src\` 按配置检查 \`src\`，终端按文件列出规则名和行号。

\`\`\`bash
npx eslint src
\`\`\`

### error 让进程以 1 退出

有 \`error\` 时命令失败，脚本和流水线可以把这个退出码当成「检查没过」。

\`\`\`bash
npx eslint src
\`\`\`

### 只有 warn 时退出码是 0

\`warn\` 会打印出来，默认不失败；想让警告也失败，要另外加 \`--max-warnings\`。

\`\`\`js
console.log(user);
\`\`\`

### 配置文件坏了是退出码 2

规则问题是 1，配置解析失败或插件找不到是 2，先修配置再看业务代码。

\`\`\`bash
npx eslint src
\`\`\`

### 每条规则三档

\`off\` 不查，\`warn\` 只提示，\`error\` 让命令以 1 退出。

\`\`\`js
rules: {
  'no-console': 'warn',
  eqeqeq: 'error',
}
\`\`\`

### 带选项时第一项是级别

方括号第一项是 \`off\` / \`warn\` / \`error\`，第二项是这条规则自己的选项。

\`\`\`js
rules: {
  'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
}
\`\`\`

## 初级

### no-unused-vars 抓声明了没人读的名字

\`name\` 声明之后没有任何读取，这条规则就会报。

\`\`\`js
const name = 'Ada';
\`\`\`

### 下划线开头的参数可以放过

\`argsIgnorePattern: '^_'\` 表示参数名以下划线开头就放过，用来接住接口里必须有、函数里确实不用的参数。

\`\`\`js
function onClick(_event) {
  close();
}
\`\`\`

### 下划线开头的局部变量同样可以放过

\`varsIgnorePattern: '^_'\` 作用于局部变量，故意留着的 \`_draft\` 不会再报未使用。

\`\`\`js
rules: {
  'no-unused-vars': ['warn', { varsIgnorePattern: '^_', argsIgnorePattern: '^_' }],
}
\`\`\`

### eqeqeq 要求 ===

\`==\` 会把字符串 \`"1"\` 也放进这个分支，比较写成 \`===\`。

\`\`\`js
if (count == 1) {
  start();
}
\`\`\`

### no-console 常设成警告

这条日志能跑，但会留在要提交的源码里，所以级别多用 \`warn\`。

\`\`\`js
console.log(user);
\`\`\`

### no-debugger 抓调试语句

\`debugger\` 留在源码里会在打开开发者工具时把页面停住。

\`\`\`js
function save() {
  debugger;
}
\`\`\`

### exhaustive-deps 看 effect 的依赖

effect 读了 \`name\`，依赖数组却是空的，\`name\` 更新后标题不会变。

\`\`\`js
useEffect(() => {
  document.title = name;
}, []);
\`\`\`

### --fix 只改标明能安全改的地方

\`npx eslint src --fix\` 可以把一部分 \`==\` 换成 \`===\`，改完再跑一次，同一条消失就说明这一处过了。

\`\`\`bash
npx eslint src --fix
\`\`\`

### 下一行可以单独放过

\`eslint-disable-next-line\` 后面写规则名，只影响紧接着的那一行。

\`\`\`js
// eslint-disable-next-line no-console
console.log(user);
\`\`\`

### 整个文件可以在顶部关掉一条

文件第一行的 \`eslint-disable\` 对全文件生效，范围比单行大，用的时候写上具体规则名。

\`\`\`js
/* eslint-disable no-console */
console.log(user);
\`\`\`

### 本仓库的同名规则写在 Oxlint 里

各 app 的 \`.oxlintrc.json\` 把 \`eslint/no-unused-vars\` 设成 \`warn\`，\`no-console\` 也是 \`warn\`，名字和这里相通。

\`\`\`json
{
  "rules": {
    "no-console": "warn",
    "eslint/no-unused-vars": "warn"
  }
}
\`\`\`

## 中级

### 9 默认读 eslint.config.js

项目根这份文件导出一个数组，这就是平面配置；本仓库根 \`package.json\` 是 \`"type": "module"\`，所以用 ESM 的 \`export default\`。

\`\`\`js
export default [];
\`\`\`

### 后面的项覆盖前面的项

同一条规则出现两次时，数组里更靠后的级别生效。

\`\`\`js
export default [
  { rules: { eqeqeq: 'warn' } },
  { rules: { eqeqeq: 'error' } },
];
\`\`\`

### 官方推荐集来自 @eslint/js

\`js.configs.recommended\` 是 9 的那组基础规则，放在数组靠前的位置。

\`\`\`js
import js from '@eslint/js';

export default [js.configs.recommended];
\`\`\`

### files 限制这一项作用在哪些路径

没有 \`files\` 的规则项会尽量作用到所有被检查的文件，写上 glob 就收窄。

\`\`\`js
{
  files: ['**/*.{js,jsx,ts,tsx}'],
  rules: {
    eqeqeq: 'error',
    'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
  },
}
\`\`\`

### 只有 ignores 的对象是全局忽略

这一项别的键都没有，\`dist/**\` 整段跳过，相当于以前的忽略文件。

\`\`\`js
{ ignores: ['dist/**', '**/gen/**'] }
\`\`\`

### 和 rules 写在一起的 ignores 只影响该项

同一个对象里既有 \`rules\` 又有 \`ignores\` 时，这些忽略只让这一项的规则不作用于那些路径。

\`\`\`js
{
  files: ['**/*.js'],
  ignores: ['**/*.test.js'],
  rules: { 'no-console': 'error' },
}
\`\`\`

### 插件先登记再打开规则

\`plugins\` 的键是规则名前缀，\`react-hooks/exhaustive-deps\` 里的 \`react-hooks\` 就是这个键。

\`\`\`js
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  {
    plugins: { 'react-hooks': reactHooks },
    rules: { 'react-hooks/exhaustive-deps': 'error' },
  },
];
\`\`\`

### 语言选项写在 languageOptions

\`ecmaVersion\`、\`sourceType\` 和全局变量放在这里；8 的 \`env\` 在 9 里改成显式的 \`globals\`。

\`\`\`js
import globals from 'globals';

export default [
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: globals.browser,
    },
  },
];
\`\`\`

### TypeScript 用 v8 的推荐配置展开

\`typescript-eslint\` v8 自带解析器，把 \`tseslint.configs.recommended\` 展开进数组，和 ESLint 9 对齐。

\`\`\`js
import tseslint from 'typescript-eslint';

export default [...tseslint.configs.recommended];
\`\`\`

### eslint-config-prettier 必须靠后

它关掉 \`indent\`、\`quotes\`、\`semi\` 以及和 Prettier 冲突的格式规则；放在推荐集前面会被后面的配置重新打开。

\`\`\`js
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';

export default [js.configs.recommended, prettier];
\`\`\`

### 旧的 eslintrc 只作对照

8 的 \`extends\`、\`parser\`、\`overrides\`、\`env\`，在 9 里分别变成数组里的推荐配置、\`languageOptions.parser\`、再加一个带 \`files\` 的对象、以及 \`languageOptions.globals\`。

\`\`\`js
module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  extends: ['eslint:recommended'],
  env: { browser: true },
  overrides: [{ files: ['**/*.test.js'], rules: { 'no-console': 'off' } }],
};
\`\`\`

### overrides 的思路是再推一个带 files 的对象

测试文件把 \`no-console\` 关掉，就在数组后面加一项，用 \`files\` 圈住 \`**/*.test.js\`。

\`\`\`js
export default [
  { rules: { 'no-console': 'warn' } },
  { files: ['**/*.test.js'], rules: { 'no-console': 'off' } },
];
\`\`\`

### 一份日常会用到的数组长这样

推荐集、全局忽略、脚本上的规则、最后的 prettier，按这个顺序放，引号和分号不会再被 ESLint 改。

\`\`\`js
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';

export default [
  js.configs.recommended,
  { ignores: ['dist/**'] },
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    rules: {
      eqeqeq: 'error',
      'no-console': 'warn',
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  },
  prettier,
];
\`\`\`

### 本仓库根上没有这份文件

\`pnpm lint\` 是 \`turbo run lint --filter=./apps/*\`，各 app 的 \`lint\` 调用 Oxlint；同一批 \`no-unused-vars\` 在 \`.oxlintrc.json\` 里看名字。

\`\`\`bash
pnpm lint
\`\`\`

### 保存时只跑一个格式化器

Prettier 和 Oxfmt 都在保存时写文件的话，引号和分号会被来回改；编辑器只留一个 defaultFormatter。

\`\`\`json
{
  "editor.formatOnSave": true
}
\`\`\`

## 高级

### 自定义规则的形状是 meta 加 create

\`meta.type\` 用 \`problem\` 表示这是对错问题，\`create\` 返回的对象按语法树节点名挂回调。

\`\`\`js
export default {
  meta: { type: 'problem' },
  create(context) {
    return {
      DebuggerStatement(node) {
        context.report({ node, message: '不要提交 debugger' });
      },
    };
  },
};
\`\`\`

### 自己的规则挂到插件键下面

\`plugins.local.rules\` 里的键拼上前缀，变成 \`local/no-debugger\`，再在 \`rules\` 里设成 \`error\`。

\`\`\`js
const noDebugger = {
  meta: { type: 'problem' },
  create(context) {
    return {
      DebuggerStatement(node) {
        context.report({ node, message: '不要提交 debugger' });
      },
    };
  },
};

export default [
  {
    plugins: { local: { rules: { 'no-debugger': noDebugger } } },
    rules: { 'local/no-debugger': 'error' },
  },
];
\`\`\`

### 生成代码放进全局忽略

OpenAPI 的 \`gen/\` 和构建目录一起写进只含 \`ignores\` 的那一项，手写源码继续检查。

\`\`\`js
export default [{ ignores: ['dist/**', '**/gen/**'] }];
\`\`\`

### --max-warnings 0 连一条警告也不放过

还有 warn 时退出码不是 0，流水线用它把「只是警告」也变成失败。

\`\`\`bash
npx eslint . --max-warnings 0
\`\`\`

### 本仓库的 pnpm lint 没加这个参数

根脚本只是 \`turbo run lint --filter=./apps/*\`，没有 eslint，也没有 \`--max-warnings 0\`。

\`\`\`json
"lint": "turbo run lint --filter=./apps/*"
\`\`\`

### 没用到的关闭注释也可以报

\`reportUnusedDisableDirectives\` 设成 \`error\` 时，已经不会触发的 \`eslint-disable\` 注释自己变成一条错误。

\`\`\`js
{
  linterOptions: {
    reportUnusedDisableDirectives: 'error',
  },
}
\`\`\`

### 按类型信息检查会多跑一遍 TypeScript

typed lint 需要 \`parserOptions.project\` 指向 \`tsconfig\`，报得更准，也更慢；本仓库日常检查用 Oxlint，没有这份 ESLint 工程。

\`\`\`js
languageOptions: {
  parserOptions: {
    project: './tsconfig.json',
  },
}
\`\`\`

### 常见插件各自补一块

\`eslint-plugin-react\` 管 JSX 实践，\`eslint-plugin-react-hooks\` 管 hooks，\`eslint-plugin-import\` 管 import 顺序和循环，\`eslint-plugin-jsx-a11y\` 管无障碍，\`eslint-plugin-vue\` 管 Vue 单文件。

\`\`\`js
rules: {
  'react-hooks/exhaustive-deps': 'error',
  'import/no-cycle': 'error',
}
\`\`\`

## 看完你应该能

- 跑 \`npx eslint src\`，分清 error 退出码 1、只有 warn 时是 0、配置坏了是 2
- 改掉未使用变量，或给 \`_\` 开头的参数和变量加上忽略正则
- 写出一份数组配置：\`files\`、全局 \`ignores\`、插件、末尾的 \`eslint-config-prettier\`
- 把 8 的 \`extends\` / \`overrides\` 对上 9 里的推荐配置和带 \`files\` 的对象
- 用 \`--fix\` 修规则允许的代码，用 \`--max-warnings 0\` 让警告也失败
- 写出一条会 \`report\` 的自定义规则，并挂进 \`plugins\`
- 说明本仓库日常是 \`pnpm lint\`（Oxlint），引号和分号不交给 ESLint，保存时只有一个格式化器
`,s=`# ESLint

**定位：** JS/TS 的代码质量。它抓 bug，以及风格里能分对错的部分，例如 React hooks。本仓库各应用的检查已经换成 **Oxlint**。学 ESLint，是为了读得懂规则名和插件，也知道哪些场景 Oxlint 还覆盖不了。

官方：[eslint.org](https://eslint.org/) · 现默认大版本 **9（平面配置，文件名 \`eslint.config.js\`）**

**怎么读**

| | 文档 |
| --- | --- |
| 1 | [版本时间线](./01-version-timeline.md) |
| 2 | [规则、插件、平面配置](./02-concepts.md) |

检查管对错。格式化管排版。引号和分号只交给一个格式化器。保存时只跑这一个。

## 入门

### 它看的是会不会写错

ESLint 把源码解析成语法树，把没人读的变量、容易转错类型的比较、不该提交的 \`debugger\` 报出来。

\`\`\`js
const name = 'Ada';
debugger;
\`\`\`

### 引号和分号交给格式化

分号、引号、缩进、一行多长由 Prettier 或本仓库的 Oxfmt 统一改，ESLint 这边保持关闭。

\`\`\`js
const user = { name: 'Ada' };
\`\`\`

### 对一个目录跑一遍

\`npx eslint src\` 按当前配置检查 \`src\`，终端按文件打出规则名和行号。

\`\`\`bash
npx eslint src
\`\`\`

### 有 error 时命令失败

级别是 \`error\` 的规则被触发时，这条命令以退出码 1 结束。

\`\`\`bash
npx eslint src
echo $?
\`\`\`

### 只有警告时命令仍然成功

级别是 \`warn\` 时终端会打印提示，默认退出码仍是 0。

\`\`\`js
console.log(user);
\`\`\`

## 初级

### 先对主版本

\`npx eslint --version\` 打出的主版本号决定你该改哪一个配置文件。

\`\`\`bash
npx eslint --version
\`\`\`

### 9 默认读平面配置

从 9 起，被读取的文件是项目里的 \`eslint.config.js\`，它导出一个数组。

\`\`\`js
export default [
  { rules: { eqeqeq: 'error' } },
];
\`\`\`

### 8 读的是另一套文件名

8 读 \`.eslintrc.*\`，这一代在 2024-10 结束维护；9 要装兼容包才会去读它。

\`\`\`js
module.exports = {
  rules: { 'no-console': 'warn' },
};
\`\`\`

### 最常见的是没用到的变量

\`no-unused-vars\` 会指出 \`name\` 声明了之后没有任何读取。

\`\`\`js
const name = 'Ada';
\`\`\`

### 相等比较用三条等号

\`eqeqeq\` 要求把 \`==\` 写成 \`===\`，避免 \`"1"\` 被算进数字分支。

\`\`\`js
if (count == 1) {
  start();
}
\`\`\`

### 控制台输出通常只警告

\`no-console\` 常设成 \`warn\`：程序能跑，但这条日志会留在要提交的源码里。

\`\`\`js
rules: { 'no-console': 'warn' }
\`\`\`

## 中级

### 配置是一份数组

写在后面的配置对象覆盖前面的对象，子目录里不会再悄悄合并另一份 \`.eslintrc\`。

\`\`\`js
export default [
  { rules: { eqeqeq: 'warn' } },
  { rules: { eqeqeq: 'error' } },
];
\`\`\`

### files 把规则收在脚本上

\`files\` 让这一项里的 \`rules\` 只作用在匹配的路径上。

\`\`\`js
{
  files: ['**/*.{js,jsx,ts,tsx}'],
  rules: { eqeqeq: 'error' },
}
\`\`\`

### ignores 跳过构建目录

只含 \`ignores\` 的那一项是全局忽略，\`dist\` 不会进入检查。

\`\`\`js
{ ignores: ['dist/**'] }
\`\`\`

### 插件写成对象挂上去

平面配置里用 \`plugins\` 登记插件，再用 \`规则前缀/规则名\` 打开某一条。

\`\`\`js
{
  plugins: { 'react-hooks': reactHooks },
  rules: { 'react-hooks/exhaustive-deps': 'error' },
}
\`\`\`

### 格式规则用 prettier 配置关掉

\`eslint-config-prettier\` 放在数组最后，把 \`quotes\`、\`semi\`、\`indent\` 这类格式规则关掉。

\`\`\`js
import prettier from 'eslint-config-prettier';

export default [js.configs.recommended, prettier];
\`\`\`

### 本仓库日常检查不是 ESLint

根上没有 \`eslint.config.js\`，\`pnpm lint\` 是 \`turbo run lint --filter=./apps/*\`，各 app 跑的是 Oxlint。

\`\`\`bash
pnpm lint
\`\`\`

### --fix 只改规则允许的那一点

\`npx eslint src --fix\` 能把一部分 \`==\` 换成 \`===\`，不会按行宽把整份文件重排。

\`\`\`bash
npx eslint src --fix
\`\`\`

### 保存时只绑定一个格式化器

编辑器里的 format on save 只指向 Prettier 或只指向 Oxfmt，引号和分号只被改一次。

\`\`\`json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode"
}
\`\`\`

## 高级

### 警告条数也可以让命令失败

\`--max-warnings 0\` 表示还剩一条警告，退出码也不是 0。

\`\`\`bash
npx eslint . --max-warnings 0
\`\`\`

### 本仓库没有这条 ESLint 脚本

应用检查失败看的是 \`pnpm lint\`，根 \`package.json\` 里没有名为 eslint 的脚本，也没有把 \`--max-warnings 0\` 加进去。

\`\`\`json
"lint": "turbo run lint --filter=./apps/*"
\`\`\`

### 某一行可以单独关掉

\`eslint-disable-next-line\` 只放过紧挨着的下一行，其余行照常检查。

\`\`\`js
// eslint-disable-next-line no-console
console.log(user);
\`\`\`

### 自定义规则碰到节点就 report

内置的 \`no-debugger\` 已经会抓 \`debugger\`；自己的规则同样是在 \`create\` 里对某类节点调用 \`context.report\`。

\`\`\`js
export default {
  meta: { type: 'problem' },
  create(context) {
    return {
      DebuggerStatement(node) {
        context.report({ node, message: '不要提交 debugger' });
      },
    };
  },
};
\`\`\`

### 旧的 overrides 变成数组里的又一项

8 的 \`overrides\` 按 \`files\` 换一组规则；9 直接再放一个带 \`files\` 的对象，写在后面的生效。

\`\`\`js
export default [
  { rules: { 'no-console': 'warn' } },
  { files: ['**/*.test.js'], rules: { 'no-console': 'off' } },
];
\`\`\`

### 配置本身坏了是退出码 2

规则违规是退出码 1；配置文件语法错、插件没装上，是退出码 2。

\`\`\`bash
npx eslint src
\`\`\`

### 流水线只检查、不改文件

CI 跑 \`npx eslint .\`，本地才加 \`--fix\`；流水线机器上改过的内容不会自己变成一次提交。

\`\`\`bash
npx eslint . --max-warnings 0
\`\`\`

## 看完你应该能

- 说出检查管对错，引号和分号交给 Prettier 或 Oxfmt，保存时只有一个格式化器
- 跑 \`npx eslint src\`，凭退出码区分 error、warn 和配置错误
- 对照时间线，区分 \`eslint.config.js\` 和 \`.eslintrc.*\`
- 写一份数组配置，用 \`files\`、\`ignores\`、插件，并把 \`eslint-config-prettier\` 放在最后
- 用 \`--fix\` 修规则允许的代码，用 \`--max-warnings 0\` 让警告也失败
- 指出本仓库日常检查是 \`pnpm lint\`，根上没有 \`eslint.config.js\`
`,ee=`# 1. k3s 版本时间线

k3s **不维护一套独立的编排 API**。每个 k3s 发行版绑定一个 **上游 Kubernetes patch**，再打自有补丁（containerd、Traefik、etcd 等）。

## 项目节点

| 时间 | 事件 |
| --- | --- |
| **2019-02** | Rancher 发布 k3s：单二进制、ARM 友好、边缘场景 |
| 之后 | 每个上游 minor 对应 k3s 的 \`release-1.xx\` 分支 |
| 2020+ | Rancher 并入 SUSE；k3s 仍开源（Apache 2.0） |
| 并行产品 | **RKE2**：同门、更偏合规/加固，组件比 k3s 重 |

## 版本号怎么读

\`v1.34.10+k3s1\` 从左到右是：固定前缀 \`v\`，上游 minor（与 kubernetes 1.34 同源），上游 patch，最后是 k3s 自己的发行序号。同一个 k8s patch 可以再出 \`+k3s1\`、\`+k3s2\`。

升级 k3s ≈ 升级 **绑定的那一版 kube-apiserver**。跳 minor 的规则与上游一样：**一次一个 minor**（1.34 → 1.35 → 1.36）。

## 2026-08 附近的发行线（会变，以 GitHub Releases 为准）

| k3s tag 例 | 上游 | 备注 |
| --- | --- | --- |
| \`v1.36.x+k3s1\` | 1.36 | 最新 minor |
| \`v1.35.x+k3s1\` | 1.35 | 维护中 |
| \`v1.34.10+k3s1\` | 1.34 | 仍常见；注意 Traefik chart 大版本可能破坏 Ingress 注解 |
| \`v1.33.13+k3s2\` | 1.33 | 上游已 **EOL（2026-06）**，不要新开集群 |

当前（2026-08）发行为例：\`v1.36.3+k3s1\`、\`v1.35.7+k3s1\`、\`v1.34.10+k3s1\`。嵌入组件随 tag 变。\`v1.34.10+k3s1\` 当时大致是：containerd **2.2.x**、etcd **3.6.x**、Traefik **3.7.x**、Flannel、CoreDNS、metrics-server、Kine。以该 tag 的 *Embedded Component Versions* 表为准。

## 和「装 Docker Desktop 自带 k8s」的差别

| | k3s | Desktop / kind |
| --- | --- | --- |
| 目标 | 真服务器、边缘、CI 里的小集群 | 笔记本点一下 |
| 运行时 | 自带 containerd | 各不相同 |
| 默认 Ingress | **Traefik** | 经常要自己装 |
| 默认存储 | local-path | kind 有 hostpath；Desktop 看发行 |

k3d 是「用 Docker 容器跑 k3s 节点」，方便在 Mac 上练，生产仍建议 Linux 主机上的 k3s。

表用来选 minor、读 \`+k3sN\`。下面说这些版本号怎么用。Kubernetes 对象本身见 [上游时间线](../kubernetes/01-version-timeline.md)。

## 入门

版本号解决的是：这台 k3s 和哪一版 Kubernetes 是同一套 API。它从 **2019-02** 就是单二进制的轻量发行版，不是另一套编排语法。

看已经装上的版本：

\`\`\`bash
k3s --version
\`\`\`

输出里带着 \`v1.36.3+k3s1\` 这种字符串时，\`1.36.3\` 去对 [k8s 支持窗口](../kubernetes/01-version-timeline.md)，\`+k3s1\` 只表示 k3s 在这个补丁上的第 1 次发行。

## 初级

选通道和核对节点，是装完之后每天会看的两件事。

指定和上游 1.36 对齐的安装通道：

\`\`\`bash
curl -sfL https://get.k3s.io | INSTALL_K3S_CHANNEL=v1.36 sh -
\`\`\`

装好的是该通道上的当前 k3s 发行，版本号仍是 \`v1.36.*+k3sN\`。

看节点是否 Ready：

\`\`\`bash
k3s kubectl get nodes
\`\`\`

Ready 之后，Deployment 的写法和上游 1.36 相同。

看发行版自己带的运行时，而不是再装 Docker：

\`\`\`bash
k3s kubectl get nodes -o wide
\`\`\`

CONTAINER-RUNTIME 一列是 containerd。\`v1.34.10+k3s1\` 那条线里，嵌入的 containerd 大约是 2.2.x。

最常见的一个错：把 \`+k3s1\` 当成必须改 YAML 的标志，或拿 \`v1.33.13+k3s2\` 新开集群。1.33 上游已在 **2026-06** EOL。

## 中级

要交付一个能跑的小集群，选定还在维护的 minor，一次只升一个。

\`\`\`bash
curl -sfL https://get.k3s.io | INSTALL_K3S_CHANNEL=v1.35 sh -
k3s kubectl get nodes
\`\`\`

什么时候用 \`v1.36\`：要最新 minor，并接受配套的 Traefik 版本。什么时候用 \`v1.35\` 或 \`v1.34.10+k3s1\`：现有集群停在那条线，或你依赖的 Ingress 注解还没跟着 Traefik 3.7.x 改。什么时候别用：\`v1.33.13+k3s2\` 做新环境。从 1.34 到 1.36 要经过 1.35。Mac 上不要跑这段安装脚本，改用 k3d；k3d 生产仍换 Linux 上的 k3s。

## 高级

升级之后若 Ingress 注解失效，再查该 tag 的 Breaking。现在还没写 Ingress 的话，用不上也没关系。

先看清自己停在哪个 tag：

\`\`\`bash
k3s --version
\`\`\`

\`v1.34.10+k3s1\` 附近，Traefik chart 大版本可能改 Ingress provider 的名字，例如某次把 \`kubernetesIngressNginx\` 改成 \`kubernetesIngressNGINX\`。升级前读 **该 k3s tag 的 Breaking**，不要只看上游 Kubernetes 的 changelog。嵌入的 etcd 大版本（如 3.5 → 3.6）也以那次 release note 为准。默认单节点用的是 SQLite，这项多半还碰不到。

RKE2 是同门、更偏加固的另一条产品。本仓库这种静态页，先停在 k3s 即可。

## 看完你应该能

- 把 \`v1.36.3+k3s1\`、\`v1.35.7+k3s1\`、\`v1.34.10+k3s1\` 读成上游版本加发行序号
- 用 \`k3s --version\` 和 \`kubectl get nodes\` 核对当前集群
- 避开已 EOL 的 \`v1.33.13+k3s2\` 来新开集群
- 升级时一次只走一个 minor，并知道要看该 tag 的 Breaking
- 说明 k3d 是在 Docker 里练 k3s，和生产 Linux 上的 k3s 不是同一步
`,te=`# 2. 相对上游精简了什么

k3s 通过 **CNCF 认证**，\`kubectl\`、Deployment、Service、CRD 与上游一致。精简的是 **发行方式** 和 **默认插件**，不是删掉 Pod 模型。

写前端时可以把它当成：一台 Linux 上已经装好的 Kubernetes。镜像仍由 Docker 打。对象怎么写见 [Kubernetes](../kubernetes/)，这里只对照「默认替你选了什么」。

## 入门

上游用 kubeadm 时，apiserver、scheduler、controller-manager、etcd、kubelet、kube-proxy 是多个进程，再加上一串静态 Pod。k3s 把控制面捆进一个 server 进程；agent 跑 kubelet 和容器运行时。安装脚本再拉镜像，跑 Flannel、CoreDNS、Traefik、metrics-server、local-path-provisioner。

所以最小的「它是不是活着」，就是看节点：

\`\`\`bash
k3s kubectl get nodes
\`\`\`

一个 \`Ready\` 节点表示控制面和 kubelet 已经在本机。你没有单独安装 etcd，也没有单独安装 Docker Engine。默认容器运行时是 k3s 自带的 containerd。

一台机器跑完安装脚本，角色是 **server**：API 在这台机器上，Pod 也可以调度到这台机器。再加机器时用 **agent**，agent 只有 kubelet 和运行时，不复制一份控制面。前端页面的 Pod 放在哪一台都可以，只要镜像拉得到。

## 初级

每天会确认的是：默认插件在不在、入口是谁、数据存在哪。先看整张对照，再敲下面几条。

| 能力 | 上游常见做法 | k3s 默认 |
| --- | --- | --- |
| 数据存储 | etcd 集群 | **SQLite**（经 **Kine**）；\`--cluster-init\` 多节点才用嵌入 etcd |
| 容器运行时 | 自装 containerd / CRI-O | **自带 containerd**（不是 Docker Engine） |
| CNI | 自选 Calico/Cilium… | **Flannel** |
| 集群 DNS | 自装 CoreDNS | 自带 CoreDNS |
| Ingress | 自装 | **Traefik** |
| 动态存储 | 云 CSI | **local-path-provisioner**（节点本地目录） |
| Helm | 集群外 \`helm\` CLI | **helm-controller**：可 apply \`HelmChart\` CRD |
| 云控制器 | CCM | 默认无云厂商 CCM |

这些名字对写页面的人可以收成四句。Flannel 给 Pod 分网段，你不用选网卡。CoreDNS 让 Service 的名字能被解析，所以集群里访问 \`http://web\` 不用写 IP。Traefik 读 Ingress，把域名转到 Service；k3s 默认入口就是它。local-path 在节点磁盘上建目录，静态页先别用。metrics-server 只是给 \`kubectl top\` 看用量，没有它页面照样能开。

单节点的数据在 k3s 自己的目录里，Kine 把它翻译成上游那套 API。你写的 YAML 和写给 etcd 集群的一样，只是没有 etcd 要管。\`--cluster-init\` 才会换成嵌入的 etcd，那是多 server 的事。

\`kubectl get pods -A\` 里，名字大致会落在 \`kube-system\`。coredns 是集群 DNS，traefik 是入口，local-path-provisioner 是本地磁盘，metrics-server 是用量。看到它们是 \`Running\`，默认插件就齐了。你自己的前端 Pod 以后会出现在 \`default\`，不要在系统命名空间里找页面。

看这些插件有没有起来：

\`\`\`bash
k3s kubectl get pods -n kube-system
\`\`\`

CoreDNS 负责集群内域名。Traefik 负责进站 HTTP。local-path 负责以后真的要磁盘时，在节点本地建目录。

确认运行时不是 Docker Engine：

\`\`\`bash
k3s kubectl get nodes -o wide
\`\`\`

CONTAINER-RUNTIME 为 containerd，就和 **k8s ≥1.24** 去掉 dockershim 的方向一致。本仓库 \`docker build\` 的 nginx 镜像可以直接给这个运行时用。

不要默认入口时，安装时关掉它：

\`\`\`bash
curl -sfL https://get.k3s.io | INSTALL_K3S_EXEC="--disable traefik" sh -
\`\`\`

关掉之后要自己装 ingress-nginx 或其他控制器。ServiceLB 可以用 \`--disable servicelb\` 拆掉。

最常见的一个错：装了两台 k3s，就以为控制面已经高可用。SQLite **不是** 高可用控制面。多 server 要嵌入 etcd（\`--cluster-init\`）或外置数据库。Kine 也可以对着 MySQL / Postgres。生产多节点先读官方 HA 文档。

和上游比，你少装的是这些进程的安装步骤，不是少了对象。Deployment 仍然是 \`apps/v1\`，Ingress 仍然是 \`networking.k8s.io/v1\`。k3s 自带的 \`k3s kubectl\` 只是包装，系统里的 \`kubectl\` 连上同一份 kubeconfig 也能用。CNCF 认证的意思是：这套 API 和上游同一张考卷，不是 Rancher 另写的一种 YAML。

节点上的 containerd 直接拉 OCI 镜像。本仓库在开发机上用 Docker 构建，推到仓库后，k3s 不用安装 Docker Engine 也能运行。镜像里的 nginx 听 \`PORT\`，和这份发行版无关，那是镜像启动脚本的事。

## 中级

交付静态页时，用默认的 Traefik 和 containerd，不要先换 CNI、也不要先上 PVC。Deployment 的写法与上游相同，入口标明 class。

\`\`\`yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata: { name: web }
spec:
  ingressClassName: traefik
  rules:
    - host: app.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: web
                port: { number: 80 }
\`\`\`

\`kubectl apply\` 之后，Traefik 会看到这份 Ingress。Host 要解析到节点 IP；在 k3d 里则要额外把 80/443 映射出来。什么时候用这份默认组合：单机或边缘，一个 nginx 镜像，HTTP 进 Traefik。什么时候别用：你已经 \`--disable traefik\`，class 仍写 \`traefik\` 不会有人接流量；或者页面要持久化上传文件，local-path 只是节点本地目录，换机器数据不跟着走。静态站点通常不要 PVC。

k3s 还有一个 ServiceLB：Service 写成 \`LoadBalancer\` 时，它在节点上开口，笔记本和单机不用先买云负载均衡。真上了云、已经有负载均衡，就用 \`--disable servicelb\`，避免两层抢同一件事。私有镜像不要去改 Docker 的配置，k3s 读的是 containerd 的 \`registries.yaml\`。

YAML 可以搬走。在 k3s 上 apply 通过的 Deployment，换到 EKS 时通常改三样：IngressClass、StorageClass、镜像仓库地址。Pod、副本、Service 的 selector 不用因为换了发行版而重写。

刻意没带上的，还有上游一部分 in-tree 云存储和云负载均衡（改走 CSI 和外部 CCM），以及完整发行版里很少用的 addon。默认没有 dockershim。这些都不影响「把 OCI 镜像跑成 Pod」。

## 高级

多节点、换入口、用 HelmChart 装集群组件，都是单机页面跑通之后的事。现在用不上也没关系。

多 server 时先显式要嵌入 etcd，而不是再装一台就指望主备：

\`\`\`bash
curl -sfL https://get.k3s.io | INSTALL_K3S_EXEC="--cluster-init" sh -
\`\`\`

这条让第一台 server 使用嵌入 etcd。其余机器怎么加入，以官方 HA 文档为准。单节点开发、边缘盒子继续默认 SQLite，重启也简单。嵌入组件的版本随 tag 变。\`v1.34.10+k3s1\` 当时大致是 containerd **2.2.x**、etcd **3.6.x**、Traefik **3.7.x**，外加 Flannel、CoreDNS、metrics-server、Kine。以该 tag 的 *Embedded Component Versions* 为准，不要凭印象升 Traefik。

确认默认入口还在不在：

\`\`\`bash
kubectl get ingressclass
\`\`\`

默认安装能看到名为 \`traefik\` 的 class。列表是空的，说明装的时候加过 \`--disable traefik\`，Ingress 要改 class，或改回带 Traefik 的安装。

k3s 能 apply \`HelmChart\` 这种 CRD，由 helm-controller 去装。适合 Traefik 这类集群组件。应用本身用普通 YAML 或集群外的 Helm CLI 即可，不必强行走 helm-controller。现在只有一个静态页时，HelmChart 用不上也没关系。

和旁边几种发行版怎么选：

| 发行版 | 一句话 |
| --- | --- |
| **k3s** | 轻、单二进制、边缘/单机首选 |
| **RKE2** | 同门，默认更偏 CIS/加固 |
| kubeadm / 云托管 | 标准上游或厂商控制面；插件自己选 |
| microk8s | Canonical，snap 包 |
| minikube / kind | 本机学习；kind 用 Docker 套上游节点 |

本仓库的静态镜像先放 k3s。要合规加固再看 RKE2。只在笔记本里点一下，用 k3d、kind 或 Desktop，那是练习，不是这张默认组件表。

## 看完你应该能

- 说出 k3s 的 API 和上游相同，省掉的是安装和默认插件
- 用 \`kubectl get pods -n kube-system\` 指出 Traefik、CoreDNS、local-path
- 解释单节点默认是 Kine + SQLite，两台机器不会自动变成高可用
- 写一份 \`ingressClassName: traefik\` 的 Ingress，并知道 class 必须和有没有 \`--disable traefik\` 一致
- 判断静态前端用不上 local-path PVC，也用不着在节点上再装 Docker
`,ne=`# 3. 安装与日常

k3s **只支持 Linux**。本机是 macOS 时：开 Linux 虚机、云主机，或用 **k3d**（Docker 里套 k3s）。装好之后，工作负载的 YAML 与 [Kubernetes](../kubernetes/) 相同。默认入口是 Traefik，运行时是 containerd。

## 入门

安装解决的是：一台 Linux 上要有 kube-apiserver，而不必自己摆一串上游进程。

单节点：

\`\`\`bash
curl -sfL https://get.k3s.io | sh -
\`\`\`

脚本结束并出现节点 \`Ready\` 后，集群 API 已经在本机的 6443。默认通道会装当前推荐的发行；要跟上游 1.36，把通道写成 \`INSTALL_K3S_CHANNEL=v1.36\`。

## 初级

每天会用的是 kubeconfig、看 Pod、加一台工作节点。先让本机 kubectl 能对话。

kubeconfig 在 \`/etc/rancher/k3s/k3s.yaml\`，默认 root 可读。复制到自己的家目录或导出变量：

\`\`\`bash
sudo cp /etc/rancher/k3s/k3s.yaml ~/.kube/config
sudo chown "$USER" ~/.kube/config
\`\`\`

也可以不复制，直接 \`k3s kubectl get nodes\`。系统里若已有 \`kubectl\`，配好 \`KUBECONFIG\` 后同样能用。

看默认插件：

\`\`\`bash
sudo k3s kubectl get pods -A
\`\`\`

能看到 CoreDNS、Traefik、local-path 等。页面的 Deployment 还没有，这是正常的。

工作节点加入（token 在 server 的 \`/var/lib/rancher/k3s/server/node-token\`）：

\`\`\`bash
curl -sfL https://get.k3s.io | K3S_URL=https://<server-ip>:6443 K3S_TOKEN=<token> sh -
\`\`\`

这条装的是 agent：kubelet + 容器运行时，不复制一份控制面。

最常见的一个错：在 macOS 上直接跑 \`get.k3s.io\`。脚本只支持 Linux。Mac 用下一节的 k3d，或找一台 Linux 虚机。

常用安装参数先认这几行，用到再加：

| 需求 | 做法 |
| --- | --- |
| 不要默认 Traefik | \`INSTALL_K3S_EXEC="--disable traefik"\` |
| 不要 ServiceLB | \`--disable servicelb\` |
| 多网卡指定 IP | \`--node-ip\` / \`--advertise-address\` |
| 私有镜像仓库 | \`registries.yaml\`（k3s 文档 mirrors / configs） |
| 写 kubeconfig 给非 root | 改文件权限或复制后 \`chown\` |

升级：再跑一次安装脚本（同一 channel）或用包管理器。不要跳 minor。etcd 大版本（如 3.5 → 3.6）以该次 k3s release note 为准。

## 中级

本机是 Mac、又要练 API 时，用 k3d：Docker 里跑 k3s 节点。先有 Docker Engine（Desktop / Colima / OrbStack）。

\`\`\`bash
k3d cluster create dev --agents 1
kubectl get nodes
\`\`\`

得到的仍是 k3s API。什么时候用：笔记本上试 Deployment 和 Ingress。什么时候别用：预发或生产。生产放 Linux 主机上的 k3s。k3d 的端口映射要额外 \`--port\`，把容器里的 80/443 送到你的电脑；不映射的话，Ingress 在集群内有对象，浏览器仍然打不开。删掉练习集群：\`k3d cluster delete dev\`。

Linux 上要把本仓库这种镜像跑起来，命令和上游一样：

\`\`\`bash
kubectl create deployment web --image=registry.example.com/private-main:abc1234
kubectl expose deployment web --port=80
kubectl apply -f ingress.yaml
\`\`\`

\`ingress.yaml\` 的 IngressClass 用 \`traefik\`，除非安装时 \`--disable traefik\` 换过。Traefik 通常会 watch Ingress。Host 指向节点 IP，或 k3d 映射出来的 localhost。镜像名换成你推上去的仓库地址；本仓库没有这份 YAML，文件要自己写，写法见 [Kubernetes · 工作负载](../kubernetes/03-workloads-and-network.md)。

## 高级

拉镜像失败、Pod 一直 Pending、升级 Traefik 之后注解失效，才需要下面这些。页面已经能开的话，现在用不上也没关系。

看控制面日志，而不是到节点上找 Docker 守护进程：

\`\`\`bash
sudo journalctl -u k3s -f
\`\`\`

agent 则是 \`sudo journalctl -u k3s-agent -f\`。镜像拉不下来：看 containerd、\`registries.yaml\`、节点能不能访问仓库。Pod \`Pending\`：看 PVC（local-path 要节点磁盘）和资源 request。静态前端一般不要建 PVC。

TLS 用 cert-manager，或 Traefik 自己的证书 CRD。HelmChart CRD 适合装集群组件；应用发布用普通 YAML 或 Helm CLI，不必强行走 helm-controller。

Traefik Helm chart 大版本升级可能改 Ingress provider 的名字（例如某次 1.34 线把 \`kubernetesIngressNginx\` 改成 \`kubernetesIngressNGINX\`）。升级前读该 k3s tag 的 Breaking。

要拆掉这台机器上的 k3s，用官方脚本 \`/usr/local/bin/k3s-uninstall.sh\`（agent 有对应的 uninstall）。脚本会删数据目录，先备份。

## 看完你应该能

- 在 Linux 上用 \`get.k3s.io\` 装起单节点，并用 \`k3s kubectl get nodes\` 看到 Ready
- 把 \`/etc/rancher/k3s/k3s.yaml\` 复制成自己的 kubeconfig
- 用 node-token 把 agent 加进同一集群
- 在 Mac 上改用 \`k3d cluster create dev\`，并知道 80/443 要单独映射
- 用 \`traefik\` 这份 IngressClass 暴露一个已经推上去的前端镜像
`,re=`# 4. 和本仓库

本仓库 **没有** k3s 安装脚本或 HelmChart。关系只有一层：**Docker 打出来的静态 nginx 镜像，可以原样在 k3s 里当 Deployment。**

开发是本机 Node + Vite。k3s 只跑已经构建好的页面。YAML 写法见 [Kubernetes](../kubernetes/03-workloads-and-network.md)，默认入口是 Traefik。

## 入门

先有镜像，再谈集群。单应用用根 Dockerfile，\`APP\` 默认 \`main\`。

\`\`\`bash
docker build --build-arg APP=main -t private-main:dev .
\`\`\`

得到的是 nginx 加 \`dist/main\`，不是 Vite。k3s 节点上的 containerd 能跑这份 OCI 镜像，节点不必再装 Docker。

## 初级

按这个顺序做，每一步都能单独检查。仓库里没有现成清单，YAML 要自己写。

本机确认 Turbo 能编过：

\`\`\`bash
pnpm exec turbo run build --filter=main
\`\`\`

和镜像里的构建是同一条路径。OpenAPI 的生成也挂在 Turbo 上，不要绕开它只跑子应用的 \`build\`。

整站改用另一份文件（全量 \`dist/\`，路径才是 \`/main/\`、\`/login/\`）：

\`\`\`bash
docker build -f Dockerfile.cvm -t private-site:dev .
\`\`\`

\`Dockerfile.cvm\` 执行 \`pnpm run build\` 和 \`postbuild\`。腾讯云单机步骤见 [腾讯云 CVM 部署](../../docs/tencent-cvm-docker.md)。

在 k3s 里看有没有默认入口：

\`\`\`bash
kubectl get pods -A
\`\`\`

能看到 Traefik，才把 IngressClass 写成 \`traefik\`。

最常见的一个错：在 k3s 节点上再装 Docker Engine，或把根镜像当成整站。节点已经有 containerd。qiankun 生产 base 是 \`/main/\`、\`/login/\` 等，整站用 \`Dockerfile.cvm\`。

## 中级

镜像推进仓库之后，用一份短 Deployment 把它跑起来。\`PORT\` 与 Render 上注入端口是同一机制：容器固定听 80 时，把 \`PORT=80\` 放进环境变量。

\`\`\`yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: web }
spec:
  replicas: 1
  selector:
    matchLabels: { app: web }
  template:
    metadata:
      labels: { app: web }
    spec:
      containers:
        - name: nginx
          image: registry.example.com/private-site:abc1234
          env: [{ name: PORT, value: "80" }]
\`\`\`

\`kubectl apply -f deploy.yaml\` 之后，集群里有一份静态页。什么时候用：tag 不可变，镜像是整站或你确实只发一个子应用。什么时候别用：还在改组件（继续本机 Vite）；Ingress 还没写，就指望集群外的域名已经通。接着补 Service，以及 IngressClass 为 \`traefik\` 的 Ingress。你若安装时 \`--disable traefik\`，class 要改成实际装上的那个控制器。

## 高级

副本和「节点上有没有 Docker」是页面能打开之后的事。现在用不上也没关系。

加一份副本：

\`\`\`yaml
spec:
  replicas: 2
\`\`\`

静态页没有本地会话，可以加。不要为前端创建 local-path 的 PVC，也不要把 Vite 开发服务器放进集群。

确认节点运行时：

\`\`\`bash
kubectl get nodes -o wide
\`\`\`

CONTAINER-RUNTIME 是 containerd 即可。Mac 上预演用 k3d；预发和生产用 Linux 上的 k3s，或托管的 Kubernetes。三套笔记串起来是：源码经 Vite / Turbo 构建，Docker 打出 nginx 镜像，推进仓库，再由 k3s 或托管 k8s 用 Deployment、Service、Ingress 跑起来。

## 看完你应该能

- 用根 \`Dockerfile\` 打出 \`main\`，用 \`Dockerfile.cvm\` 打出整站
- 说清本仓库没有 k3s 脚本、没有 HelmChart、没有现成 YAML
- 把 \`PORT=80\` 写进 Deployment，让 nginx 模板和本机 \`docker run -e PORT=80\` 一致
- 在默认安装上把 IngressClass 设为 \`traefik\`
- 拒绝在 k3s 节点上再装 Docker，也不为静态页创建 PVC
`,ie=`# k3s

**定位：** Rancher/SUSE 的 **轻量 Kubernetes 发行版**——Certified Kubernetes，API 与上游 **同一套**。差别在打包：一个二进制、默认 SQLite、自带 Traefik / Flannel / containerd。适合单机、边缘、开发；不是「另一种编排语法」。

官方：[docs.k3s.io](https://docs.k3s.io/) · 版本号跟上游：\`v1.36.x+k3s1\`

当前（2026-08）k3s 发行为例：\`v1.36.3+k3s1\`、\`v1.35.7+k3s1\`、\`v1.34.10+k3s1\`。选 minor 时对齐 [k8s 支持窗口](../kubernetes/01-version-timeline.md)。

## 怎么读

| 顺序 | 文档 | 版本基线 |
| --- | --- | --- |
| 1 | [版本时间线](./01-version-timeline.md) | 2019 → 跟 k8s **1.36** |
| 2 | [相对上游精简了什么](./02-what-and-why.md) | 组件对照 |
| 3 | [安装与日常](./03-install-and-ops.md) | Linux 安装；Mac 用 k3d |
| 4 | [和本仓库](./04-this-repo.md) | 先有镜像，再 apply YAML |

最短路径：k3s **就是** k8s → 默认 SQLite + Traefik + containerd → Mac 上用 **k3d** 或 Linux 虚机 → 工作负载 YAML 与 [Kubernetes 笔记](../kubernetes/) 相同。

镜像怎么打见 Docker 笔记。Deployment 怎么写见 [Kubernetes](../kubernetes/)。这里只讲「轻量发行版多了什么、少了什么」。

## 入门

读[时间线](./01-version-timeline.md) 时只要会读版本号。\`v1.36.3+k3s1\` 的 \`1.36.3\` 是上游 Kubernetes 补丁，\`+k3s1\` 是 k3s 自己的发行序号。API 没有第二套。

装好之后看节点（Linux 上用 k3s 自带的 kubectl）：

\`\`\`bash
k3s kubectl get nodes
\`\`\`

能看到一个 \`Ready\` 的节点，就说明这条轻量发行版已经在提供和上游一样的 API。

## 初级

读[精简了什么](./02-what-and-why.md) 时，只要会认出默认组件，不要再在节点上装一套 Docker Engine。

看系统命名空间里已经在跑的插件：

\`\`\`bash
k3s kubectl get pods -A
\`\`\`

能看到 CoreDNS、Traefik、local-path 这一类名字。入口默认是 Traefik，运行时是自带的 containerd。

控制面数据在单节点上默认是 SQLite（经 Kine），不是你要自己管的 etcd 集群。

最常见的一个错：以为 k3s 的 YAML 要另学。Deployment、Service 和 [Kubernetes 笔记](../kubernetes/) 相同，IngressClass 填 \`traefik\` 即可。

## 中级

读[安装与日常](./03-install-and-ops.md) 时，只要会在 Linux 上装一个单节点，或在 Mac 上用 k3d。本机是 macOS 时，安装脚本不能直接在 Mac 上跑。

Linux：

\`\`\`bash
curl -sfL https://get.k3s.io | INSTALL_K3S_CHANNEL=v1.36 sh -
\`\`\`

装的是和上游 1.36 对齐的通道。什么时候用：一台 Linux 上要一个真集群，少装插件。什么时候别用：你要的是云厂商托管控制面，或合规加固那条产品线（同门的 RKE2）。Mac 上练手用 \`k3d cluster create dev\`，生产仍放在 Linux 的 k3s 上。

## 高级

读[本仓库](./04-this-repo.md) 时再把镜像接进去。仓库里没有 k3s 安装脚本，也没有 HelmChart。现在只是看懂发行版的话，用不上也没关系。

单应用镜像仍是：

\`\`\`bash
docker build --build-arg APP=main -t private-main:dev .
\`\`\`

推上仓库之后，再 apply Deployment、Service、Ingress。整站用 \`Dockerfile.cvm\`。节点上不必再装 Docker。

## 看完你应该能

- 把 \`v1.36.3+k3s1\` 拆成上游补丁和 k3s 发行序号
- 说出默认是 SQLite、Traefik、containerd，API 与 Kubernetes 相同
- 在 Linux 上用 \`v1.36\` 通道安装，或在 Mac 上改用 k3d
- 用 \`k3s kubectl get pods -A\` 看到 Traefik 已经在
- 按上表去读时间线、组件对照、安装，或本仓库怎么接镜像
`,c=`# 1. Kubernetes 版本时间线

项目 2014 年由 Google 开源，**1.0 在 2015-07**。之后约每四个月一个 minor。API 按 **组/版本** 独立弃用，这是踩坑第一来源。

对象怎么写见 [对象模型](./02-concepts.md)。这份表只回答「这个 \`apiVersion\` 在你的 Server 上还认不认」。

## 上游 minor（够用的节点）

| 版本 | 时间 | 一句话 |
| --- | --- | --- |
| **1.0** | 2015-07 | 生产承诺；ReplicationController + Service |
| 1.2 | 2016 | **Deployment** 进入主线（当时还在 extensions） |
| **1.9** | 2018 | \`apps/v1\` 稳定（Deployment / DaemonSet / StatefulSet / ReplicaSet） |
| **1.16** | 2019 | **去掉** \`extensions/v1beta1\` 的 Deployment 等；旧 YAML 直接废 |
| **1.19** | 2020 | Ingress \`networking.k8s.io/v1\` |
| **1.20** | 2020 | **dockershim 弃用** |
| **1.22** | 2021 | **去掉** Ingress \`v1beta1\` / \`extensions/v1beta1\` |
| **1.24** | 2022-05 | **kubelet 移除 dockershim**；必须 CRI（containerd / CRI-O 等） |
| **1.25** | 2022 | 去掉 PodSecurityPolicy；**Pod Security Admission** 稳定 |
| 1.26 | 2023 | HPA 走 \`autoscaling/v2\` |
| 1.28–1.29 | 2023–2024 | 原生 sidecar（init + \`restartPolicy: Always\`）从 alpha/beta 走起 |
| **1.33** | 2025-04 | sidecar 容器 **GA**（以发行说明为准） |
| **1.34** | 2025-08 | 本稿时仍在维护窗口内（active 于 2026-08-27 截止） |
| **1.35** | 2025-12 | 维护中 |
| **1.36** | 2026-04 | **最新 minor**（2026-08 补丁如 1.36.4） |

1.33 已于 **2026-06-28 EOL**。选发行版时看云厂商/k3s 跟到哪条线，不要只看「最新 tag」。

## 运行时：Docker 在集群里的位置

kubelet 通过 CRI 调用 containerd 或 CRI-O，再由 OCI 运行时 \`runc\` 拉起容器进程。Docker 打出来的 OCI 镜像仍然能跑。

**1.20** 弃用、**1.24** 删除的是 kubelet 里的 **dockershim**（把 Docker Engine 假装成 CRI 的那层胶水），不是「不能用 Docker 打镜像」。节点上继续装 Docker Engine 也可以，但要通过 **cri-dockerd** 或干脆改 containerd——k3s 默认就是 containerd。

## API 弃用对照（写 YAML 必看）

| 资源 | 现在写 | 不要再写 | 去掉的版本 |
| --- | --- | --- | --- |
| Deployment 等 | \`apps/v1\`（**≥1.9**） | \`extensions/v1beta1\`、\`apps/v1beta*\` | **1.16** |
| Ingress | \`networking.k8s.io/v1\`（**≥1.19**） | \`v1beta1\` | **1.22** |
| CronJob | \`batch/v1\` | \`batch/v1beta1\` | **1.25** |
| PDB | \`policy/v1\` | \`policy/v1beta1\` | **1.25** |
| HPA | \`autoscaling/v2\` | \`v2beta2\` | **1.26** |

\`kubectl api-versions\` 看当前集群还 serve 什么。新集群对旧 \`apiVersion\` 的报错是 \`no matches for kind\`，改组名而不是改镜像。

## 支持策略

最近 **3 个 minor** 收补丁。升级一次跳不超过 **1 个 minor**（1.34 → 1.35 → 1.36，不要 1.34 直接 1.36）。发行版（EKS/GKE/AKS/k3s）会再滞后或多打补丁，以发行版说明为准。大约每年 3 个 minor，每个 minor 补丁支持约 14 个月。

## 入门

版本号解决的是：这份 YAML 在你的集群上还认不认。

### 看 Server 的版本行

客户端版本只说明你电脑上的 kubectl。集群能力看 Server。

\`\`\`bash
kubectl version
\`\`\`

Server 是 1.36.4 这类补丁号时，写 \`apps/v1\` 和 \`networking.k8s.io/v1\`。当前（2026-08）同时维护 **1.36 / 1.35 / 1.34**。1.33 已在 **2026-06-28** 结束支持。

### 1.0 就已经有 Service

**1.0（2015-07）** 的承诺里有复制控制器和 Service。Deployment 是后来才稳定的。

\`\`\`yaml
apiVersion: v1
kind: Service
metadata:
  name: web
\`\`\`

Service 的组一直是 \`v1\`。Deployment 则要写 \`apps/v1\`，那是 **≥1.9** 的事。

### 镜像仍然用 Docker 打

**1.24（2022-05）** 去掉的是 dockershim。OCI 镜像的格式没变。

\`\`\`bash
docker build --build-arg APP=main -t private-main:dev .
\`\`\`

节点用 containerd 跑这份镜像。构建留在装了 Engine 的机器上，细节见 [Docker](../docker/)。k3s 的 tag 把上游补丁写在前面，读法见 [k3s 时间线](../k3s/01-version-timeline.md)。

## 初级

写一份前端 Deployment 时，对照弃用表选组名。

### 无状态页面用 apps/v1

Deployment、ReplicaSet、DaemonSet、StatefulSet 都在这个稳定组里。

\`\`\`yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
\`\`\`

\`extensions/v1beta1\` 在 **1.16（2019）** 去掉了。把旧博客里的头两行换成上面这两行，再核对 \`spec\`。

### 对外 HTTP 用 networking.k8s.io/v1

Ingress 的稳定组从 **≥1.19** 开始，**1.22（2021）** 起不再 serve \`v1beta1\`。

\`\`\`yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web
\`\`\`

旧字段 \`serviceName\` 现在写成 \`service.name\`，\`pathType\` 必填。片段见 [工作负载与流量](./03-workloads-and-network.md)。

### 集群还提供哪些组可以列出来

\`api-versions\` 打印的是这个 Server 正在 serve 的组，不是你电脑上记住的教程。

\`\`\`bash
kubectl api-versions
\`\`\`

列表里有 \`apps/v1\` 才能 \`apply\` Deployment。没有 \`networking.k8s.io/v1\` 时，先升级集群或换一份 Ingress 写法，改镜像没有用。

### 节点运行时看 wide 输出

CONTAINER-RUNTIME 写的是 kubelet 正在用的 CRI，不是你笔记本上的 Docker Desktop。

\`\`\`bash
kubectl get nodes -o wide
\`\`\`

常见值是 \`containerd\`。**1.24** 之后这是预期情况。k3s 自带 containerd，不必为了跑前端再装 Docker Engine。

### 报错先改 apiVersion

\`no matches for kind "Deployment"\` 表示这个 Server 不认识你写的组。

\`\`\`text
no matches for kind "Deployment" in version "extensions/v1beta1"
\`\`\`

把版本改成 \`apps/v1\`。镜像标签、\`PORT\`、副本数都还没轮到。

### CronJob 和 HPA 也换过组

定时任务现在写 \`batch/v1\`（**1.25** 去掉 beta）。水平扩容写 \`autoscaling/v2\`（**1.26** 去掉 \`v2beta2\`）。

\`\`\`yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: rebuild-hint
\`\`\`

静态页面用 Deployment 就够。上面只标了组名，完整的 \`jobTemplate\` 要按 \`kubectl explain cronjob.spec\` 补，不要拿半份去 apply。

## 中级

要交付能跑的服务，YAML 停在「现在写」那一列，升级路径一次只走一个 minor。

### 一份能对上 1.34 到 1.36 的 Deployment

selector 和模板标签用同一套，镜像用不可变 tag。

\`\`\`yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 1
  selector:
    matchLabels: { app: web }
  template:
    metadata:
      labels: { app: web }
    spec:
      containers:
        - name: nginx
          image: registry.example.com/private-main:abc1234
\`\`\`

集群 Server 在 1.34 到 1.36、镜像已经在仓库里时，用这一份。手头只有 \`extensions/v1beta1\` 的示例时，先改组名再 \`apply\`。

### 升级从 1.34 到 1.35 再到 1.36

一次只跨一个 minor。控制面和节点的 kubelet 跟着同一条路径走。

\`\`\`text
1.34 → 1.35 → 1.36
\`\`\`

1.34 直接到 1.36 会跳过中间的 API 迁移。发行版按钮若一次只提供下一个 minor，按那个按钮走。1.33 已于 **2026-06-28** EOL，新集群用 1.34、1.35 或 1.36。

### Pod 安全换了实现

**1.25** 去掉 PodSecurityPolicy。替代品是 Pod Security Admission，用命名空间上的标签选择受限级别。

\`\`\`yaml
apiVersion: v1
kind: Namespace
metadata:
  name: web
  labels:
    pod-security.kubernetes.io/enforce: baseline
\`\`\`

静态 nginx 用默认用户时，先用 \`baseline\` 看它能不能起来。这是准入策略，不是镜像里的 \`USER\` 指令，两边要一起看。原生 sidecar 在 **1.33（2025-04）** GA，静态页一个 nginx 容器就够。

### 解释字段以集群为准

\`kubectl explain\` 读的是当前集群的 OpenAPI，比记住某一年的博客可靠。

\`\`\`bash
kubectl explain deployment.spec.template.spec.containers
\`\`\`

输出里的版本跟你的 Server 走。字段名和本文表冲突时，以 explain 为准，再回来对弃用表看它是不是旧组。

## 高级

定时任务、自动扩容、准入和运行时胶水，是版本表后半段在教的事。静态页面的日常清单用不到每一行，但读到旧 YAML 时要能对上号。

### PDB 用 policy/v1

PodDisruptionBudget 限制自愿中断时能同时拿走几份副本。**1.25** 起只剩 \`policy/v1\`。

\`\`\`yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: web
spec:
  minAvailable: 1
  selector:
    matchLabels: { app: web }
\`\`\`

一份副本配 \`minAvailable: 1\` 时，自愿驱逐会等。静态页有两份以上再加这份预算更有意义。

### HPA 用 autoscaling/v2

水平扩容按 CPU 或其他指标改 Deployment 的副本数。**1.26** 去掉 \`v2beta2\`。

\`\`\`yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: web
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: web
  minReplicas: 1
  maxReplicas: 3
\`\`\`

还要有 metrics-server，指标才读得到。前端流量很平时，固定 \`replicas\` 更直接。

### dockershim 的替代是 CRI

**1.20** 弃用、**1.24** 删除之后，kubelet 只认 CRI。containerd 和 CRI-O 都是 CRI 实现。

\`\`\`text
kubelet → containerd → runc → 容器进程
\`\`\`

继续用 Docker Engine 当运行时时，中间要有 cri-dockerd。k3s 默认不走这条，它自带 containerd。Ingress 仍写 \`networking.k8s.io/v1\`；Gateway API 是另一套 CRD，1.0 GA 在 **2023-10**。同一条 minor 上的补丁（例如 1.36.4）不改变组名。

### 对照 k3s 的 tag 而不是只看上游

k3s 把上游补丁写进 tag。选 minor 时让它落在 1.34、1.35 或 1.36。

\`\`\`text
v1.36.3+k3s1
v1.35.7+k3s1
v1.34.10+k3s1
\`\`\`

\`v1.33.13+k3s2\` 对应的上游已经 EOL。新集群不用这一条。嵌入的 Traefik 大版本还可能改 Ingress 注解，那是 k3s 发行说明里的事。

## 看完你应该能

- 用 \`kubectl version\` 读出 Server 是 1.34、1.35 还是 1.36
- 把 Deployment 写成 \`apps/v1\`，把 Ingress 写成 \`networking.k8s.io/v1\`
- 遇到 \`no matches for kind\` 时改 API 组，而不是改镜像
- 说明 **1.24** 去掉的是 dockershim，Docker 打的镜像仍然能跑
- 升级时从 1.34 到 1.35 再到 1.36，一次一个 minor
- 认出 CronJob、PDB、HPA 现在各自的组名
`,l="# 2. 对象模型\n\nKubernetes 把集群状态存在 **etcd**（k3s 默认可换成 SQLite），你用 YAML/JSON 声明「想要什么」，控制器把现状掰成想要的样子。核心动词：`kubectl apply`。\n\n对写前端的人，可以把它想成：镜像已经打好了，这里负责「跑几份、挂了拉起来、给一个不会变的地址」。本仓库还没有这些 YAML。开发继续本机 Vite。\n\n## 入门\n\n集群要解决的是进程会挂、机器 IP 会变、你不想每次登录服务器手敲启动命令。你提交一份愿望清单，控制器盯着它。\n\n最小的调度单位是 Pod。一个前端容器可以先写成：\n\n```yaml\napiVersion: v1\nkind: Pod\nmetadata:\n  name: web\nspec:\n  containers:\n    - name: nginx\n      image: nginx:alpine\n```\n\n`kubectl apply -f web.yaml` 之后，某个节点上会有一个 nginx 进程，它和镜像共享只读层，自己有 IP。这个 IP 一重建就变。所以这份 Pod 只适合看懂「最小单位」，长期页面不要手搓 Pod。\n\n一个 Pod 里可以有多个容器，它们共享网络：同一个 `localhost`、同一个 IP。本仓库的 nginx 镜像通常是一容器一 Pod。\n\n## 初级\n\n每天看集群，就是提交清单、看 Pod、看日志、看事件。对象名字先认这几个。\n\n**Namespace** 把名字隔开。什么都不写就在 `default`。系统组件在 `kube-system`。\n\n看当前命名空间里的 Pod：\n\n```bash\nkubectl get pods\n```\n\n列出名字、状态、重启次数。`CrashLoopBackOff` 表示进程起来又退出了。\n\n看这份愿望清单和现状差在哪：\n\n```bash\nkubectl describe pod web\n```\n\n事件在最下面。镜像拉不下来、探针失败，会写在这里。\n\n只看容器打印：\n\n```bash\nkubectl logs pod/web\n```\n\nnginx 报配置错误时，日志比 `describe` 更直接。静态页的 `PORT` 若和 `listen` 不一致，启动日志里能看到。\n\n删掉这个演示用的 Pod：\n\n```bash\nkubectl delete pod web\n```\n\n手写的 Pod 删了就没了，没有人再创建。Deployment 管着的 Pod 删了会被补上。\n\n| 组件 | 干什么 |\n| --- | --- |\n| **kube-apiserver** | 唯一对外 API；认证、鉴权、准入 |\n| **etcd** | 状态存储 |\n| **scheduler** | 给 Pod 选 Node |\n| **controller-manager** | Deployment、Node、Job 等一堆控制循环 |\n| **kubelet** | 每个节点：按 PodSpec 调 CRI 跑容器 |\n| **kube-proxy** 或替代 CNI datapath | Service 的集群内转发 |\n\n托管 k8s（EKS 等）把控制面藏起来，你只管 Node 和工作负载。k3s 把上面打成一个二进制，见 [k3s](../k3s/)。Node 是机器，一般不用你创建，kubelet 注册上来。\n\n最常见的一个错：`selector` 和模板上的 label 不一致。Deployment 的 `selector` 必须匹配模板的 labels，而且 **创建后不能改**（`apps/v1` 起）。`app: web` 和 `app: frontend` 对不上时，副本数永远到不了你写的 N。\n\n## 中级\n\n交付一个能跑的前端服务，用 Deployment 管副本和滚动更新，用 Service 给一个稳定地址。Pod IP 会变，Service 用 label 把流量转到当前还活着的 Pod。DNS 形如 `my-svc.my-ns.svc.cluster.local`。\n\n```yaml\napiVersion: apps/v1\nkind: Deployment\nmetadata: { name: web }\nspec:\n  replicas: 2\n  selector:\n    matchLabels: { app: web }\n  template:\n    metadata:\n      labels: { app: web }\n    spec:\n      containers:\n        - name: nginx\n          image: registry.example.com/private-main:abc1234\n```\n\n`kubectl apply -f deploy.yaml` 之后，集群维持两份相同的 Pod。改 image 再 apply，就是滚动更新。`kubectl rollout undo deployment/web` 可以退回上一份。ReplicaSet 保证份数，几乎不直接写，由 Deployment 管着。\n\n什么时候用：无状态静态页，镜像用 git sha 这种不可变 tag。什么时候别用：本机开发；数据库要稳定网名和独立磁盘（那是 StatefulSet）；你只有一份演示 Pod 还想靠它过夜。命令式的 `kubectl run web --image=nginx` 可以临时看一眼，Git 里保存的应是 `kubectl apply -f` 的清单。\n\n清单里永远带 `apiVersion`、`kind`、`metadata.name`，工作负载再加 `spec`。容器端口写在 `ports.containerPort`，这里省略是为了把副本和标签放在同一屏里；本仓库 nginx 听的是 `PORT`，和 Service 的 `targetPort` 要对上。Service 是下一篇的最小 YAML。没有 Service 时，Pod 只有会变的 IP，浏览器进不来。\n\nlabel 是给控制器找对象用的，比如 `app: web`。注解（annotation）只是贴在对象上的说明，不参与筛选。改副本数可以再 apply；改已经创建的 Deployment 的 `selector` 会被 API 拒绝。Namespace 不写就落在 `default`。系统组件用 `kubectl get pods -n kube-system` 去看，不要和自己的页面 Pod 混在一个列表里猜。\n\n你几乎不用登录到 etcd 那台机器。`kubectl apply` 把 YAML 交给 apiserver，scheduler 挑 Node，kubelet 调 containerd 把镜像跑起来。托管集群连这些进程都不让你看见。k3s 把它们收成一个二进制，对象还是这一套。\n\n### 声明式和命令式\n\n`kubectl apply -f` 把文件当成目标状态，再执行一次会把现状掰回去。`kubectl create`、`kubectl run`、`kubectl edit` 是命令式：这次做完就结束，文件和集群容易分叉。Git 里保存的应是 apply 的清单。临时看一眼可以用 `kubectl run web --image=nginx --restart=Never`，看完删掉。\n\n### 标签选择器\n\nlabel 是键值对，选择器决定「哪些对象算这一组」。\n\n| 写法 | 选中谁 |\n| --- | --- |\n| `app: web` | 恰好有这个标签 |\n| `app in (web, api)` | `app` 是其中之一 |\n| `app notin (web)` | 有 `app` 且不是 web |\n| `!tier` | 没有 `tier` 这个键 |\n\nDeployment 的 `selector` 用的是等值匹配，创建后不能改。Service 的 `selector` 可以再 apply 改掉，改完端点会跟着变。注解不参与筛选。想给 Ingress 控制器传配置，写在注解里，不要写成 label。\n\n### Pod 的几个状态\n\n`kubectl get pods` 的 STATUS 不是容器里的业务状态。\n\n| 状态 | 含义 |\n| --- | --- |\n| `Pending` | 还没排上节点，或镜像还在拉 |\n| `Running` | 至少一个容器在跑 |\n| `Succeeded` | 所有容器正常退出。前端服务不该停在这里 |\n| `Failed` | 所有容器都退出了，且至少一个失败 |\n| `CrashLoopBackOff` | 起来又退出，kubelet 在退避重试 |\n| `ImagePullBackOff` | 镜像名、仓库权限或网络有问题 |\n\n`Pending` 先看 `describe` 里的事件：资源不够、节点污点、PVC 没绑上，都会写在那里。静态页一般没有 PVC，`ImagePullBackOff` 更常见，先对镜像 tag 和拉取密钥。\n\n### 谁拥有这个对象\n\nDeployment 创建 ReplicaSet，ReplicaSet 创建 Pod。子对象的 `ownerReferences` 指向父亲。父亲删掉时，默认把孩子一起删掉。`kubectl delete deployment web` 之后，那几个 Pod 也会消失。手写的裸 Pod 没有父亲，删了就没了，也不会被补上。\n\n`finalizers` 是删除前要先做完的钩子。对象被删之后还会停在列表里，状态是 `Terminating`，直到 finalizer 被清掉。静态页碰不到。看到 Pod 一直 Terminating，先 `describe`，不要先去强制删节点。\n\n## 高级\n\n副本能跑之后，再加探活、配置和权限。只有一份演示时，现在用不上也没关系。\n\n就绪探针把还没听端口的 Pod 从 Service 里拿掉。静态 nginx 探首页即可：\n\n```yaml\nreadinessProbe:\n  httpGet:\n    path: /\n    port: 80\nresources:\n  requests:\n    cpu: 50m\n    memory: 64Mi\n```\n\n`livenessProbe` 是进程死了就重启容器。`startupProbe`（**≥1.16** 进入主线、后来稳定）用来保护启动很慢的进程，避免 liveness 误杀。前端静态 nginx 有 readiness 就够，不必写复杂的 liveness。`resources.requests` 给调度看，`limits` 防止一个进程吃光节点。\n\n配置放 ConfigMap，敏感值放 Secret，挂成环境变量或文件。Secret 默认只是 base64，不是加密；生产要加密存储再加上 RBAC。改 ConfigMap 不会自动重启 Pod。本仓库的 `PORT` 放在 Pod 的 `env` 里，容器启动时由镜像里的 `envsubst` 写进 nginx。\n\n磁盘用 PVC 向 StorageClass 要空间。静态站点通常不要盘。k3s 自带 local-path，那是发行版的默认项。\n\n`kubectl` 读 `~/.kube/config`，多集群靠 `context` 切换。集群里的进程用 ServiceAccount，再绑 Role 或 ClusterRole。不要把管理员 kubeconfig 打进前端镜像。\n\nIngress / Gateway 把集群外的 HTTP 接到 Service。Ingress 是老接口。Gateway API 是另一条规范，1.0 GA 在 **2023-10**，和 k8s 的 minor 版本分开演进。入口的具体 YAML 在下一篇；k3s 默认的实现是 Traefik。\n\n## 看完你应该能\n\n- 用一份 Pod YAML 看懂最小调度单位，并删掉它\n- 改用 Deployment，让副本挂了还能被补上\n- 用 `kubectl get`、`describe`、`logs` 判断是镜像问题还是 label 没对上\n- 写出 `selector` 和模板 labels 相同的 `apps/v1` Deployment\n- 分清 `Pending`、`CrashLoopBackOff`、`ImagePullBackOff`\n- 知道 Service、探针、Secret 是下一步，静态页先不必要 PVC\n",u='# 3. 工作负载与流量\n\n镜像进仓库之后，集群要回答三件事：跑几份、集群里怎么找到它、集群外的 HTTP 怎么进来。本仓库还没有这些清单。Docker 只负责把镜像打出来。\n\n## 入门\n\n流量要有一个稳定的名字。Deployment 负责 Pod，Service 负责这个名字。\n\n最小的集群内地址：\n\n```yaml\napiVersion: v1\nkind: Service\nmetadata:\n  name: web\nspec:\n  selector:\n    app: web\n  ports:\n    - port: 80\n      targetPort: 80\n```\n\n`kubectl apply -f svc.yaml` 之后，同命名空间里可以用 `http://web` 访问。`port` 是 Service 的端口，`targetPort` 是容器里 nginx 在听的端口。默认类型是 ClusterIP，只有集群内能用。\n\n## 初级\n\n每天发布静态页，就是改镜像 tag、看滚动是否完成、确认 Service 选中了 Pod。\n\n提交或更新 Deployment：\n\n```bash\nkubectl apply -f deploy.yaml\n```\n\nimage 从 `abc1234` 换成新的 git sha 再执行一次，就会滚动。旧 Pod 逐渐被新 Pod 换掉。\n\n看这一次换到哪了：\n\n```bash\nkubectl rollout status deployment/web\n```\n\n输出完成之前，不要急着宣布页面已更新。\n\n退回上一份能跑的镜像：\n\n```bash\nkubectl rollout undo deployment/web\n```\n\ntag 写错、页面全白时，用这条回到 apply 之前的 ReplicaSet。\n\n看 Service 后面有没有端点：\n\n```bash\nkubectl get endpoints web\n```\n\n地址是空的，说明没有 Pod 同时满足 selector 和就绪。最常见的一个错：镜像用 `:latest`。节点缓存了旧层，你以为更新了，端点上仍是旧页面。生产 tag 用不可变的 git sha。\n\nDeployment 默认 RollingUpdate，`maxUnavailable` / `maxSurge` 在 `apps/v1` 里默认 25%。一份副本时，滚动过程中可能先多起一个新 Pod。\n\n## 中级\n\n交付时把副本、端口和 Service 想成一套。下面这份 Deployment 是页面进程；上一节的 Service 用 `app: web` 找到它。\n\n```yaml\napiVersion: apps/v1\nkind: Deployment\nmetadata: { name: web }\nspec:\n  replicas: 2\n  selector:\n    matchLabels: { app: web }\n  template:\n    metadata:\n      labels: { app: web }\n    spec:\n      containers:\n        - name: nginx\n          image: registry.example.com/private-main:abc1234\n          env: [{ name: PORT, value: "80" }]\n```\n\n什么时候用：无状态前端，两份可以随便换、没有本地磁盘。本仓库 nginx 在启动时用 `envsubst` 把 `PORT` 写进配置，所以 `env` 要和 `containerPort` 一致。什么时候别用：数据库。那要用 StatefulSet（稳定网络名、有序的盘）。每个节点都要跑一份日志或 CNI 时用 DaemonSet。跑完就停的任务用 Job；定时用 CronJob，API 组是 `batch/v1`（**≥1.21** 稳定，**1.25** 去掉 beta）。\n\n原生 sidecar（同一个 Pod 里的辅助容器）从 **1.28** 起用 initContainer 加 `restartPolicy: Always` 推进，**1.33** GA。老做法是普通的多容器 Pod，谁先退出靠约定。静态页一个 nginx 容器就够。\n\nService 还有三种以后才常见的类型。NodePort 在每台机器上开一个高位端口，适合小集群试一把。LoadBalancer 请云厂商分配负载均衡。ExternalName 是一条 DNS CNAME。Service 工作在 IP 和端口这一层。按域名、路径、TLS 分流，要走 Ingress 或 Gateway。\n\n## 高级\n\n集群外要打开页面时，再加入口和探活。只在集群内用 `kubectl port-forward` 看一眼的话，现在用不上也没关系。\n\nk3s 默认的入口是 Traefik，IngressClass 就写 `traefik`：\n\n```yaml\napiVersion: networking.k8s.io/v1\nkind: Ingress\nmetadata: { name: web }\nspec:\n  ingressClassName: traefik\n  rules:\n    - host: app.example.com\n      http:\n        paths:\n          - path: /\n            pathType: Prefix\n            backend:\n              service:\n                name: web\n                port: { number: 80 }\n```\n\n`pathType: Prefix` 在 `networking.k8s.io/v1` 里必填。`Exact` 只匹配整段路径，前端路由很多，静态站用 `Prefix` 把 `/` 交给这一个 Service 即可。浏览器里的 `/main/`、`/login/` 由镜像里的 `try_files … /index.html` 回到首页，不必为每个前端路由写一条 Ingress。相对旧的 `v1beta1`：**1.22** 起旧 API 不再提供。`spec.backend` 改成 `defaultBackend`，`serviceName` / `servicePort` 改成 `service.name` / `service.port.number`。Ingress 自己不转发流量，要有控制器。k3s 自带 Traefik；别的集群可能是 ingress-nginx 或云厂商的控制器。\n\n没就绪就别接流量：\n\n```yaml\nreadinessProbe:\n  httpGet:\n    path: /\n    port: 80\n```\n\n放在容器字段里即可。静态 nginx 探 `/` 就够。本仓库的镜像不做 TLS，证书放在 Ingress 或 Gateway 的控制器上，容器继续只听 HTTP。`PORT` 仍由 Pod 的环境变量注入，和本机 `docker run -e PORT=80` 是同一件事。\n\nIngress 表达不了的多协议、共享网关、角色分开，用 Gateway API（`GatewayClass`、`Gateway`、`HTTPRoute` 等 CRD）。它和 k8s 核心版本分开安装。新集群可以直接学 Gateway，现有集群里 Ingress 仍然到处都是。\n\n蓝绿或金丝雀是两份 Deployment 再切 Service，或用 Argo Rollouts、Gateway 的权重。Helm 是「模板化清单 + 版本仓库」，不是另一种编排 API。改 ConfigMap 不会自动重启 Pod，除非你用 checksum 注解触发滚动，或挂文件让应用自己 reload。静态站点通常不需要 PVC。用户上传和数据库才要盘。\n\n## 看完你应该能\n\n- 写出 ClusterIP Service，让集群内用名字 `web` 访问 nginx\n- 改镜像 sha 之后 `kubectl apply`，并用 `rollout status` / `rollout undo` 看结果\n- 避开 `:latest`，确认 `endpoints` 不是空的\n- 用一份 `apps/v1` Deployment 加上 `PORT=80` 跑本仓库这种镜像\n- 需要域名时写 `networking.k8s.io/v1` Ingress，k3s 上把 class 设为 `traefik`\n',d=`# 4. 和本仓库

本 monorepo **不包含** Deployment/Service YAML，也没有 Helm chart。和集群相关的只有：**能打出可调度的 OCI 镜像**。

开发仍是本机 Node + Vite。Docker 只做生产镜像。集群侧的清单还没写进仓库。

## 入门

上集群之前，本仓库已经能交出的是镜像，不是 YAML。单应用用根 [\`Dockerfile\`](../../Dockerfile)，整站用 [\`Dockerfile.cvm\`](../../Dockerfile.cvm)（全量 \`dist/\`，和生产静态资源布局一致）。

先确认打的是哪一种：

\`\`\`bash
docker build --build-arg APP=main -t private-main:dev .
\`\`\`

这是单应用。\`APP\` 默认 \`main\`。qiankun 的 \`/main/\`、\`/login/\` 整站不要用这条，改 \`-f Dockerfile.cvm\`。概念见 [Docker · 本仓库](../docker/04-this-repo.md)。

## 初级

镜像要进集群，每天就核对这几件已经存在的事实。清单可以先写在仓库外练习。

运行时端口和构建是分开的。容器启动时读 \`PORT\`：

\`\`\`bash
docker run --rm -e PORT=80 -p 8080:80 private-main:dev
\`\`\`

同一机制用在 Pod 的 \`env\` 里。nginx 模板用 \`envsubst\` 写 \`listen\`，SPA 用 \`try_files … /index.html\`。

整站镜像：

\`\`\`bash
docker build -f Dockerfile.cvm -t private-site:dev .
\`\`\`

\`Dockerfile.cvm\` 跑 \`pnpm run build\` 和 \`postbuild\`，拷贝整棵 \`dist\`。腾讯云单机步骤见 [docs/tencent-cvm-docker.md](../../docs/tencent-cvm-docker.md)。

换一个子应用仍然用根文件，只改 \`APP\`：

\`\`\`bash
docker build --build-arg APP=login -t private-login:dev .
\`\`\`

产物是 \`dist/login\`。仓库里没有 Deployment 文件，不要假设某条 \`deploy.yaml\` 已经写好。

最常见的一个错：为了在集群里看热更新，把 \`vite dev\` 写进 Pod。开发继续本机。集群只跑已经构建好的 nginx 镜像。

## 中级

真要交付到集群，在镜像仓库和一份短 Deployment 之间把链路接上。本仓库还没提交这份 YAML，下面是你以后要补的形状。

\`\`\`yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: web }
spec:
  replicas: 1
  selector:
    matchLabels: { app: web }
  template:
    metadata:
      labels: { app: web }
    spec:
      containers:
        - name: nginx
          image: registry.example.com/private-main:abc1234
          env: [{ name: PORT, value: "80" }]
\`\`\`

什么时候用：镜像已经推上去，tag 是 git sha，集群 Server 认 \`apps/v1\`。什么时候别用：还在改组件；或要发整站却推了只含 \`dist/main\` 的根镜像。整站推 \`Dockerfile.cvm\` 的产物，页面路径才是 \`/main/\`、\`/login/\`。上 k8s 时最少还有：Service（ClusterIP）、Ingress 或 Gateway（Host / TLS）、私有仓的 \`imagePullSecrets\`。写法见 [工作负载与流量](./03-workloads-and-network.md)。

## 高级

副本、入口、节点上装什么，都是清单落地之后的事。现在用不上也没关系。

两份副本只改一个字段：

\`\`\`yaml
spec:
  replicas: 2
\`\`\`

挂了会再起一份。静态页没有本地状态，可以这样加。不要给它挂 PVC。

节点运行时：

\`\`\`bash
kubectl get nodes -o wide
\`\`\`

CONTAINER-RUNTIME 是 containerd 就够。**≥1.24** 不必把 Docker Engine 或 dockershim 当前置。也不要在前端镜像里再装 Docker 或 kubectl。

本机想练这套 API：Mac 上不要直接装上游 kubeadm。

| 工具 | 特点 |
| --- | --- |
| **k3s** 在 Linux 虚机 / 云主机 | 最接近「一台服务器上的真集群」 |
| **k3d** | 在 Docker 里跑 k3s 节点 |
| **kind** | 在 Docker 里跑上游 kubeadm 风格节点 |
| Docker Desktop / Rancher Desktop | 勾选 Kubernetes，版本往往落后上游一轮 |

学习清单的 \`apiVersion\` 以你 \`kubectl version\` 的 Server 为准。下一步若只想单节点少运维：读 [k3s](../k3s/)。k3s 的 YAML 和这里完全一样，默认入口是 Traefik。

## 看完你应该能

- 分清根 \`Dockerfile\` 的单应用镜像和 \`Dockerfile.cvm\` 的整站镜像
- 用 \`-e PORT=80\` 在本机验证，再把同一个变量写进 Pod
- 指出仓库里还没有 Deployment / Service / Helm chart
- 写出带不可变 tag 和 \`PORT\` 的一份 \`apps/v1\` Deployment
- 选定练习环境（k3s、k3d 或 kind），并确认节点用 containerd
`,f=`# Kubernetes

**定位：** 在多台机器上 **声明式** 跑容器：要几个副本、怎么暴露服务、挂哪块盘、挂了谁重启。本仓库 **没有** k8s 清单；生产前端镜像见 [Docker 笔记](../docker/)。本机/边缘单节点常用发行版是 [k3s](../k3s/)（API 与这里相同）。

官方：[kubernetes.io](https://kubernetes.io/) · [发行版与支持窗口](https://kubernetes.io/releases/)

当前（2026-08）：上游同时维护 **1.36 / 1.35 / 1.34** 三条 minor。大约 **每年 3 个 minor**，每个 minor 补丁支持约 **14 个月**。不要把「教程里的 1.21 YAML」直接丢到 1.36。

镜像由 Docker 打。这篇只讲「一堆容器怎么被声明出来」。

## 怎么读

| 顺序 | 文档 | 版本基线 |
| --- | --- | --- |
| 1 | [版本时间线](./01-version-timeline.md) | 1.0 → **1.36**；dockershim 移除 **1.24** |
| 2 | [对象模型](./02-concepts.md) | Pod / 控制器 / 声明式 API |
| 3 | [工作负载与流量](./03-workloads-and-network.md) | \`apps/v1\`、\`networking.k8s.io/v1\` |
| 4 | [和本仓库](./04-this-repo.md) | 镜像已有，集群侧尚未落地 |

最短路径：Pod 是最小调度单位 → 长期运行的前端用 **Deployment** → Service 给稳定 DNS → 对外用 Ingress 或 Gateway API → 运行时是 **containerd**，不是 Docker Engine。

镜像怎么打，只看 [Docker](../docker/)。单机少运维时用 [k3s](../k3s/)，YAML 相同。k3s 默认入口是 Traefik。

## 入门

这一层确认：集群吃的是已经打好的 OCI 镜像，你提交的是一份愿望清单。

### 先看 Server 的 minor

客户端 kubectl 和集群可以不是同一个补丁号，写 YAML 以 Server 为准。

\`\`\`bash
kubectl version
\`\`\`

Server 落在 1.34、1.35 或 1.36，就在 2026-08 的维护窗口里。\`apiVersion\` 以这个 Server 为准。

### 提交的是想要的状态

\`kubectl apply\` 把 YAML 交给 API，控制器负责把现状掰过去。

\`\`\`bash
kubectl apply -f deploy.yaml
\`\`\`

再执行一次同一份文件，就是更新。本仓库还没有这份 \`deploy.yaml\`，练习时放在仓库外。

### 最小单位是 Pod

Pod 是被调度到某台机器上的一组容器，它们共享网络和存储卷。

\`\`\`yaml
apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  containers:
    - name: nginx
      image: nginx:alpine
\`\`\`

这份 Pod 用来看懂最小单位。页面要一直跑，改用 Deployment，它会在 Pod 消失后再建一份。

### 节点上的运行时是 containerd

**1.24** 起 kubelet 不再通过 dockershim 叫 Docker Engine。Docker 仍负责在本机或 CI 里 \`docker build\`。

\`\`\`bash
kubectl get nodes -o wide
\`\`\`

CONTAINER-RUNTIME 一列常见 \`containerd\`。镜像本身仍是 OCI，和用什么打出来无关。开发继续本机 Vite，镜像怎么打见 [Docker](../docker/)。

## 初级

这一层是每天会用的四件事：提交、查看、读日志、按标签过滤。

### 看页面那一组还在不在

\`-l\` 按标签筛选，比把所有 Pod 扫一遍更快。

\`\`\`bash
kubectl get pods -l app=web
\`\`\`

\`Running\` 只说明进程起来了。流量能不能进来，还要看 Service 有没有选中它。

### 愿望和现状的差别在 describe 里

事件写在描述的最下面，镜像拉不下来、探针失败都会出现在那里。

\`\`\`bash
kubectl describe pod -l app=web
\`\`\`

\`ImagePullBackOff\` 表示仓库或标签不对。\`CrashLoopBackOff\` 表示进程起来又退出了。

### 日志看这一次启动打了什么

Deployment 的日志可以按名字要，不必先查出 Pod 的随机后缀。

\`\`\`bash
kubectl logs deploy/web
\`\`\`

nginx 报配置错误、\`PORT\` 和 \`listen\` 对不上，会先出现在这里。

### 标签和选择器必须是同一套

Deployment 用 \`selector\` 找它要管的 Pod，模板上的 \`labels\` 就是打在 Pod 上的那套。

\`\`\`yaml
selector:
  matchLabels: { app: web }
template:
  metadata:
    labels: { app: web }
\`\`\`

\`app: web\` 和 \`app: frontend\` 对不上时，副本数到不了你写的 N。\`apps/v1\` 里，创建之后的 selector 不能再改。

### 删掉的是当前这份 Pod

手写的 Pod 删了就没有了。Deployment 管着的 Pod 删了会被补上一份。

\`\`\`bash
kubectl delete pod -l app=web
\`\`\`

补上来的新 Pod 会换 IP。要稳定地址，用 Service，见 [工作负载与流量](./03-workloads-and-network.md)。

### 旧的 API 组名已经不提供

2019 年示例里的 \`extensions/v1beta1\` 在 **1.16** 去掉了。现在写 \`apps/v1\`。

\`\`\`yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
\`\`\`

报错 \`no matches for kind\` 时，改的是这一行，不是镜像标签。对照表在 [版本时间线](./01-version-timeline.md)。

## 中级

这一层把一份静态镜像收成「副本 + 稳定地址」的形状。字段的其余部分在对象模型和工作负载两篇。

### Deployment 维持你写的份数

\`replicas\` 是想要的 Pod 数。控制器看着模板，少了就补，镜像改了就滚动换。

\`\`\`yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 1
  selector:
    matchLabels: { app: web }
  template:
    metadata:
      labels: { app: web }
    spec:
      containers:
        - name: nginx
          image: registry.example.com/private-main:abc1234
\`\`\`

\`kubectl apply\` 之后，集群里有一个名为 \`web\` 的 Deployment。镜像用 git sha，不用 \`:latest\`。

### Service 给一个不会随重建变化的名字

Pod IP 会变。Service 按标签把流量转到当前还活着的 Pod。

\`\`\`yaml
apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  selector:
    app: web
  ports:
    - port: 80
      targetPort: 80
\`\`\`

同命名空间里可以用 \`http://web\`。默认类型是 ClusterIP，只有集群内能用。NodePort 和 LoadBalancer 在工作负载那篇。

### 端口和镜像里的 PORT 是同一个数

本仓库 nginx 在启动时用 \`envsubst\` 把 \`PORT\` 写进 \`listen\`。

\`\`\`yaml
env:
  - name: PORT
    value: "80"
\`\`\`

\`targetPort\` 写成 80，和这个值一致。整站或单应用只影响镜像里的文件布局，不改变这个变量。

### 对外的域名是另一层

Service 工作在 IP 和端口上。按域名、路径、TLS 分流，用 Ingress 或 Gateway。

\`\`\`yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web
\`\`\`

稳定组从 **≥1.19** 开始。k3s 默认入口是 Traefik，\`ingressClassName\` 写 \`traefik\`。完整片段见 [工作负载与流量](./03-workloads-and-network.md)。

### 就绪之前不要接流量

readiness 失败的 Pod 会从 Service 的端点里拿掉，进程还在，只是先不接请求。

\`\`\`yaml
readinessProbe:
  httpGet:
    path: /
    port: 80
\`\`\`

静态 nginx 探 \`/\` 就够。liveness 是进程无响应时重启容器，和就绪是两道检查。

### 滚动是否完成要单独问

\`apply\` 返回只说明 API 收下了清单，新 Pod 可能还在拉镜像。

\`\`\`bash
kubectl rollout status deployment/web
\`\`\`

输出完成之前，页面可能仍是旧的一份。退回用 \`kubectl rollout undo deployment/web\`。

## 高级

这一层把清单交到集群之前要核对的上下文、权限和仓库事实补完。

### 先确认 kubectl 指着哪一个集群

多份 kubeconfig 时，\`current-context\` 决定这次 \`apply\` 打到哪。

\`\`\`bash
kubectl config current-context
\`\`\`

名字不是你想练的那一个时，用 \`kubectl config use-context\` 换。管理员 kubeconfig 不要打进前端镜像。

### 本仓库有镜像，没有清单

单应用看根 \`Dockerfile\`，整站看 \`Dockerfile.cvm\`。Deployment、Service、Helm chart 都还没进仓库。

\`\`\`bash
docker build -f Dockerfile.cvm -t private-site:dev .
\`\`\`

qiankun 生产 base 是 \`/main/\`、\`/login/\` 等，整站用这一份。私有仓库在 Pod 上写 \`imagePullSecrets\`。腾讯云单机步骤见 [docs/tencent-cvm-docker.md](../../docs/tencent-cvm-docker.md)。

### 资源请求告诉调度该留多少

\`requests\` 是调度时预留的 CPU 和内存，\`limits\` 是这一个容器的上限。

\`\`\`yaml
resources:
  requests:
    cpu: 50m
    memory: 64Mi
\`\`\`

这是看懂用的小数。静态 nginx 很轻，真正的数字按页面体积再定。不写 requests 时，调度可能把太多 Pod 放进同一台机器。

### Mac 上练 API 用现成的小集群

上游 kubeadm 假定你在 Linux 上自己摆控制面。笔记本上用 k3s 的 Linux 虚机、k3d 或 kind。

\`\`\`bash
kubectl config get-contexts
\`\`\`

k3s 的 YAML 和这里相同，默认入口是 Traefik，安装见 [k3s](../k3s/)。kind 跑的是上游风格的节点，Ingress 控制器要自己装。ConfigMap 和 Secret 的写法见 [对象模型](./02-concepts.md)。

## 看完你应该能

- 说出 Kubernetes 管的是一堆容器，镜像仍然用 Docker 打
- 用 \`kubectl version\` 对上 1.34 / 1.35 / 1.36
- 用 \`kubectl apply\` 提交 Deployment，并知道手写 Pod 删了不会自己回来
- 用 \`kubectl get pods\`、\`describe\` 和 \`kubectl logs\` 看静态页有没有起来
- 写出对得上的 label 和 selector，并配一个 ClusterIP Service
- 按上表决定下一篇是时间线、对象、流量，还是本仓库
`,p='# 1. Oxfmt 版本\n\nOxfmt 随 Oxc 工具链发版。0.x、0.4x 仍可能改默认值。本仓库锁 `oxfmt ^0.42.0`。\n\n它的目标：在 Prettier 3 的结果上尽量让 diff 小，从 Prettier 迁过来时主要改命令行。不能保证 100% 字节级一致。注释怎么折行、一些边角语法，仍可能不同。\n\n语言覆盖：JS、TS、JSON、Markdown 等，以当前版本为准。Svelte 等是后加的。CSS 本仓库仍用 Stylelint，不是 Oxfmt 一家包办。格式化管排版，检查管对错。保存时只跑这一个格式化器。\n\n## 入门\n\n### 先对版本号\n\n`pnpm exec oxfmt --version` 落在根依赖 `oxfmt ^0.42.0` 这一档，0.x 还可能改默认值，所以版本写进依赖，不跟着最新版漂。\n\n```bash\npnpm exec oxfmt --version\n```\n\n### 它只重印，不判对错\n\n变量有没有用、hooks 依赖对不对，看 Oxlint 的 `pnpm lint`。\n\n```bash\npnpm lint\n```\n\n### CSS 和 SCSS 走另一条命令\n\n`pnpm lint:style` 是 Stylelint，Oxfmt 不把样式规则也检查了。\n\n```bash\npnpm lint:style\n```\n\n### 和 Prettier 3 对齐的是选项名\n\n`semi`、`singleQuote`、`trailingComma`、`printWidth`、`tabWidth`、`endOfLine` 用的就是 Prettier 那套键。\n\n```json\n{ "singleQuote": true, "semi": true }\n```\n\n### 本仓库格式化不走 prettier\n\n根 `package.json` 的 `format` 是 `oxfmt`，devDependencies 里没有 prettier。\n\n```bash\npnpm format\n```\n\n## 初级\n\n### 单引号、分号、空格是每天能看见的改动\n\n`singleQuote`、`semi` 和默认的运算符两侧空格，会把双引号、缺分号的句子收成仓库的样子。\n\n```js\nconst user = { name: \'Ada\', role: \'dev\' };\n```\n\n### 多行尾逗号对应 trailingComma all\n\n这和 Prettier 3 的默认相同，本仓库文件里写的就是 `"all"`。\n\n```js\nconst user = {\n  name: \'Ada\',\n  role: \'dev\',\n};\n```\n\n### 行宽是文件里的 120\n\nPrettier 常见默认是 80，本仓库 `printWidth` 是 120，缩进 `tabWidth` 是 2。\n\n```json\n{ "printWidth": 120, "tabWidth": 2 }\n```\n\n### 换行是 lf\n\n`endOfLine: "lf"` 把 CRLF 收成 LF，第一次格式化时整文件的换行符都会进 diff。\n\n```json\n{ "endOfLine": "lf" }\n```\n\n### 第一次大 diff 多半是引号\n\n双引号整文件换成单引号时，代码行为没变，看 diff 时先确认是不是只有引号和空白。\n\n```js\nconst user = { name: \'Ada\' };\n```\n\n## 中级\n\n### 配置只在仓库根\n\n`.oxfmtrc.json` 不在各个 app 里再复制一份，`pnpm format` 在根上按这一份跑。\n\n```bash\npnpm format\n```\n\n### 核心值和 Prettier 3 那一套对齐\n\n`printWidth` 120、`tabWidth` 2、`semi` true、`singleQuote` true、`trailingComma` `"all"`、`endOfLine` `"lf"`，数字以文件为准。\n\n```json\n{\n  "printWidth": 120,\n  "tabWidth": 2,\n  "semi": true,\n  "singleQuote": true,\n  "trailingComma": "all",\n  "endOfLine": "lf"\n}\n```\n\n### proseWrap 在文件里是 never\n\nMarkdown 段落不按 120 列折开，Prettier 默认的 `preserve` 和这里不同，以本仓库这份为准。\n\n```json\n{ "proseWrap": "never" }\n```\n\n### 什么时候用它\n\n改 JS、TS、JSON、Markdown 的排版，包括保存和 `pnpm format`，都读这一份配置。\n\n```bash\npnpm exec oxfmt --write src\n```\n\n### 不要和 Prettier 同时保存\n\n两个格式化器都在保存时写文件，会把同一行的引号和分号改两次，编辑器只留 Oxfmt。\n\n```json\n{ "editor.formatOnSave": true }\n```\n\n### Vite+ 可以把 Oxc 工具收成一条命令\n\n`vp check` 是那条合并入口，本仓库是分开的：`pnpm format` 与 `pnpm lint`。\n\n```bash\npnpm format\n```\n\n### 迁完之后根上就没有 prettier\n\n把 `.prettierrc` 的键抄进 `.oxfmtrc.json` 并跑过 `pnpm format` 之后，格式化只留 oxfmt，本仓库已经是这个状态。\n\n```bash\npnpm format\n```\n\n## 高级\n\n### 锁版本是为了默认值不无声变化\n\n0.4x 若改了默认值，写着 `^0.42.0` 的仓库要等你升级依赖才会变，升级小版本后跑一次 `pnpm format`，看 git diff 是不是只剩边角。\n\n```bash\npnpm exec oxfmt --version\n```\n\n### 对不齐 Prettier 的边角以本仓库结果为准\n\n注释折行、少见语法和 Prettier 字节不同时，继续用 `.oxfmtrc.json` 打出来的样子。\n\n```bash\npnpm format\n```\n\n### --migrate prettier 从 Prettier 配置生成文件\n\n帮助里的来源还有 biome，本仓库已经手写好 `.oxfmtrc.json`，没有 prettier 可迁。\n\n```bash\noxfmt --migrate prettier\n```\n\n### --check 不写文件\n\n未格式化则退出码非 0，版本先锁住，这条检查的结果才稳定。\n\n```bash\noxfmt --check\n```\n\n### --list-different 适合在写回之前看名单\n\n它只列出将会变化的路径，本地确认后再 `pnpm format`。\n\n```bash\noxfmt --list-different\n```\n\n### --init 会写出一份默认配置\n\n本仓库根上已经有 `.oxfmtrc.json`，再跑 `--init` 会和现有文件撞在一起，日常改的是现有这一份。\n\n```bash\npnpm exec oxfmt --help\n```\n\n### 忽略构建目录写在配置里\n\n`ignorePatterns` 含 `"/dist"`，不传 `--ignore-path` 时，还会读 `.gitignore` 和 `.prettierignore`。\n\n```json\n{ "ignorePatterns": ["/dist"] }\n```\n\n## 看完你应该能\n\n- 用 `pnpm exec oxfmt --version` 对上 `^0.42.0`\n- 认出单引号、分号、多行尾逗号是 Prettier 3 那一套键\n- 说明本仓库 `pnpm format` 就是 oxfmt，根上没有 prettier\n- 把 CSS 留给 `pnpm lint:style`，保存时不再开第二个格式化器\n- 用 `oxfmt --check` 看未格式化的文件，用 `pnpm format` 在本机写回\n- 知道和 Prettier 只求 diff 小，注释折行这类边角以 `.oxfmtrc.json` 的结果为准\n',m=`# 2. 配置与本仓库

根脚本 \`pnpm format\` 就是 \`oxfmt\`。配置在仓库根的 \`.oxfmtrc.json\`。它和 Prettier 用同一套键名。Oxlint 不负责这些键。CSS 用 Stylelint，命令是 \`pnpm lint:style\`。格式化管排版，检查管对错。保存时只跑这一个格式化器。

## 入门

### 它管怎么排

空格、换行、引号、分号、尾逗号、一行大约多长，以及 Markdown 段落折不折行，都在重印时决定。

\`\`\`js
const user = { name: 'Ada' };
\`\`\`

### 它不管对不对

未使用变量、\`==\`、hooks、类型，格式化前后一样，交给 \`pnpm lint\`。

\`\`\`js
const name = 'Ada';
\`\`\`

### 默认就是写回

oxfmt 的默认模式是 \`--write\`，所以根脚本写成 \`oxfmt\` 就会改文件。

\`\`\`bash
pnpm format
\`\`\`

### 显式加上 --write 结果相同

\`pnpm exec oxfmt --write\` 和 \`pnpm format\` 都按 \`.oxfmtrc.json\` 重排当前工作区里会处理的文件。

\`\`\`bash
pnpm exec oxfmt --write
\`\`\`

### 先列差异再写也行

\`oxfmt --list-different\` 只打印将会变化的路径，不写回。

\`\`\`bash
oxfmt --list-different
\`\`\`

## 初级

### printWidth 是 120

文件里写的是 120，大约超过 120 列就换行，Prettier 的默认 80 不要再改回来，否则大量换行会进 diff。

\`\`\`js
const label =
  user.firstName + ' ' + user.lastName + ' ' + user.title + ' ' + user.team;
\`\`\`

### tabWidth 是 2

一层缩进两个空格。

\`\`\`js
function greet() {
  return 'hi';
}
\`\`\`

### semi 是 true

句末补上分号。

\`\`\`js
const ready = true;
\`\`\`

### singleQuote 是 true

\`"Ada"\` 收成 \`'Ada'\`，JSON 文件仍是双引号，因为 JSON 语法要求双引号。

\`\`\`js
const user = { name: 'Ada' };
\`\`\`

### trailingComma 是 all

多行对象、多行数组、多行参数的最后一项后面有逗号，和 Prettier 3 的默认相同。

\`\`\`js
const user = {
  name: 'Ada',
  role: 'dev',
};
\`\`\`

### endOfLine 是 lf

换行收成 LF，CRLF 的文件格式化一次，整份换行都会进 diff。

\`\`\`json
{ "endOfLine": "lf" }
\`\`\`

### proseWrap 是 never

Markdown 段落不按 \`printWidth\` 折开，Prettier 默认的 \`preserve\` 以文件里的 \`never\` 为准。

\`\`\`json
{ "proseWrap": "never" }
\`\`\`

### arrowParens 没写在文件里

没写的键走 Prettier 的默认，\`arrowParens\` 默认 \`always\`，单个参数的箭头函数也加括号。

\`\`\`js
const id = (user) => user.id;
\`\`\`

### bracketSpacing 也没写

Prettier 默认 true，花括号内侧留空格，打出来是 \`{ name: 'Ada' }\`。

\`\`\`js
const user = { name: 'Ada' };
\`\`\`

### 最常见的一次大 diff 是引号

原来的双引号会整文件换成单引号，先跑格式化，再看逻辑 diff。

\`\`\`bash
pnpm format
\`\`\`

## 中级

### 根配置把忽略、行宽和覆盖放在一起

\`ignorePatterns\` 的 \`"/dist"\` 让构建输出不参与格式化，下面是文件里的核心键，数字以文件为准。

\`\`\`json
{
  "ignorePatterns": ["/dist"],
  "tabWidth": 2,
  "endOfLine": "lf",
  "printWidth": 120,
  "proseWrap": "never",
  "semi": true,
  "singleQuote": true,
  "trailingComma": "all"
}
\`\`\`

### JSON5 用 overrides 改少数文件

\`files\` 是 \`["*.json5"]\`，\`options\` 里 \`quoteProps\` 是 \`"preserve"\`，\`singleQuote\` 是 true，键上原来的引号保持不动，字符串仍用单引号。

\`\`\`json
{
  "overrides": [
    {
      "files": ["*.json5"],
      "options": {
        "quoteProps": "preserve",
        "singleQuote": true
      }
    }
  ]
}
\`\`\`

### overrides 只改命中的文件

\`*.json5\` 以外仍用上面的 \`semi\`、\`singleQuote\`、\`printWidth\`，普通 \`.json\` 继续双引号。

\`\`\`json5
{
  name: 'blog',
}
\`\`\`

### 和另外两个工具的分工

Oxfmt 管怎么排，Oxlint 管对不对，Stylelint 管 CSS/SCSS，三条命令各跑各的。

\`\`\`bash
pnpm format
pnpm lint
pnpm lint:style
\`\`\`

### 用一个文件把分工走通

把某行写成双引号、不写分号，运行 \`pnpm format\`，这行会变成单引号和分号，换行是 LF。

\`\`\`js
const user = { name: 'Ada' };
\`\`\`

### 格式化不会修未使用变量

接着运行 \`pnpm lint\`，文件里若还有未使用变量，Oxlint 仍会警告，退出码在只有警告时是 0。

\`\`\`bash
pnpm lint
\`\`\`

### 检查也不会把引号改回去

\`.oxlintrc.json\` 里写了 \`eol-last\`，当前这版 Oxlint 不会因为文件末尾少了换行而失败，换行风格以 Oxfmt 的 \`endOfLine: "lf"\` 为准。

\`\`\`json
{ "endOfLine": "lf" }
\`\`\`

### 保存也只写一次

改一个空格再保存，只有 Oxfmt 写文件，若保存后变成单引号，紧接着又被改回双引号，说明还有第二个格式化器，或检查里仍开着引号规则。

\`\`\`json
{ "editor.formatOnSave": true }
\`\`\`

### 根上不要再装 Prettier

devDependencies 里是 \`oxfmt ^0.42.0\`，Prettier 扩展 \`esbenp.prettier-vscode\` 不要和 Oxfmt 同时 format on save。

\`\`\`bash
pnpm format
\`\`\`

### 提交钩子跑的是检查

\`.husky/pre-commit\` 执行 lint-staged，JS/TS 变更触发 \`pnpm lint\`，排版要自己 \`pnpm format\`，或靠保存时的那一个格式化器。

\`\`\`bash
pnpm format
\`\`\`

### 用 -c 可以指到这份配置

默认会找 \`.oxfmtrc.json\`，要固定文件时加 \`--config\`。

\`\`\`bash
pnpm exec oxfmt --write -c .oxfmtrc.json
\`\`\`

## 高级

### ignorePatterns 已经写了 /dist

构建产物不重排，业务源码不要写进这个数组。

\`\`\`json
{ "ignorePatterns": ["/dist"] }
\`\`\`

### 默认还会读 .gitignore 和 .prettierignore

帮助说明：没有 \`--ignore-path\` 时，使用当前目录的这两份文件，锁文件和依赖目录因此通常不会被重排。

\`\`\`bash
pnpm exec oxfmt --ignore-path .gitignore --ignore-path .prettierignore
\`\`\`

### node_modules 默认跳过

要格式化依赖里的代码才加 \`--with-node-modules\`，本仓库的 \`pnpm format\` 没有这个参数。

\`\`\`bash
pnpm exec oxfmt --help
\`\`\`

### --check 失败只说明排版没对齐

输出列出路径，退出码不是 0，并且不会把文件写回去，Oxlint 过不过要另看 \`pnpm lint\`。

\`\`\`bash
oxfmt --check
\`\`\`

### 流水线不要跑 pnpm format

\`pnpm format\` 会改工作区，CI 直接调用 \`oxfmt --check\`，根 \`package.json\` 没有名为 format 检查的脚本。

\`\`\`bash
oxfmt --check
\`\`\`

### --list-different 适合本地对一眼

名单里出现 \`src\` 下的文件，就再跑 \`pnpm format\` 写回，\`dist\` 出现在名单里，就要回头看 \`ignorePatterns\`。

\`\`\`bash
oxfmt --list-different
\`\`\`

### --migrate prettier 生成配置

它从 Prettier 配置写出 \`.oxfmtrc.json\`，本仓库文件已经手写好，含 \`proseWrap\` 和 JSON5 的 \`overrides\`，不必再跑。

\`\`\`bash
oxfmt --migrate prettier
\`\`\`

### 某一段可以不重排

Oxfmt 认 Prettier 的忽略注释，紧接着的节点保持手写排版。

\`\`\`js
// prettier-ignore
const matrix = [
  1, 0, 0,
  0, 1, 0,
];
\`\`\`

### 标准输入要带文件名

\`--stdin-filepath\` 告诉它按哪种语言解析从管道进来的内容，编辑器格式化选区时会用到。

\`\`\`bash
pnpm exec oxfmt --stdin-filepath src/main.ts
\`\`\`

### 0.x 升级后看一次 diff

默认值以后还可能变，升级 \`oxfmt\` 后跑 \`pnpm format\`，确认 diff 只剩边角，再提交。

\`\`\`bash
pnpm exec oxfmt --version
\`\`\`

### quoteProps 只在 JSON5 覆盖里改了

普通 JS 没写这个键，按 Prettier 默认 \`as-needed\`，不必加引号的键会去掉引号，JSON5 那一组是 \`preserve\`。

\`\`\`js
const user = { name: 'Ada' };
\`\`\`

### pnpm format 只读根上的 .oxfmtrc.json

同一组键写进 \`.prettierrc\` 也不会被这条脚本读取，键名和 Prettier 相同，生效的是仓库根这一份。

\`\`\`json
{
  "printWidth": 120,
  "tabWidth": 2,
  "semi": true,
  "singleQuote": true,
  "trailingComma": "all",
  "endOfLine": "lf"
}
\`\`\`

### 可以只格式化点名的文件

命令后面写路径时，oxfmt 只重排这些文件，方便对着一份 diff 看引号和分号。

\`\`\`bash
pnpm exec oxfmt --write src/main.ts
\`\`\`

## 看完你应该能

- 跑 \`pnpm format\`，看到单引号、分号、多行尾逗号、两个空格的缩进和 LF
- 按文件说出 \`printWidth\` 120、\`tabWidth\` 2、\`semi\` true、\`singleQuote\` true、\`trailingComma\` all、\`endOfLine\` lf、\`proseWrap\` never
- 指出 \`arrowParens\` 和 \`bracketSpacing\` 没写在文件里，因此沿用 Prettier 默认
- 说明 CSS 走 \`pnpm lint:style\`，检查走 \`pnpm lint\`，保存时只有 Oxfmt
- 指出 JSON5 的 \`overrides\` 只影响 \`*.json5\`，\`/dist\` 被 \`ignorePatterns\` 排除
- 用 \`oxfmt --check\` 让未格式化的文件失败，并且不同时再跑 Prettier
`,h='# Oxfmt\n\n**定位：** Oxc 家族的格式化。配置和 Prettier 高度同形，速度按原生实现来。本仓库根依赖 `oxfmt ^0.42.0`，根脚本 `pnpm format`，配置是仓库根的 `.oxfmtrc.json`。\n\n文档：[oxc.rs](https://oxc.rs/) 的 formatter 章节（随发版更新）。\n\n**怎么读**\n\n| | 文档 |\n| --- | --- |\n| 1 | [版本](./01-version-timeline.md) |\n| 2 | [配置与本仓库](./02-usage.md) |\n\n格式化管排版。Oxlint 管对错。CSS 用 Stylelint（`pnpm lint:style`）。保存时只跑这一个格式化器。\n\n## 入门\n\n### 它重印排版\n\n空格、换行、引号、分号、尾逗号按 `.oxfmtrc.json` 打成同一副样子，逻辑不变。\n\n```js\nconst user = { name: \'Ada\', role: \'dev\' };\n```\n\n### 对错仍是 Oxlint 的事\n\n没用到的变量、`==`、hooks，格式化跑完还在，接着看 `pnpm lint`。\n\n```bash\npnpm lint\n```\n\n### pnpm format 就是 oxfmt\n\n根脚本没有再加参数，oxfmt 的默认模式是 `--write`，会把文件写回去。\n\n```bash\npnpm format\n```\n\n### 版本落在 ^0.42.0\n\n`pnpm exec oxfmt --version` 对上根 devDependencies 里的 `oxfmt: ^0.42.0`。\n\n```bash\npnpm exec oxfmt --version\n```\n\n### 保存时只绑定它\n\n编辑器的 format on save 只指向 Oxfmt，Prettier 扩展不要同时在保存时写文件。\n\n```json\n{\n  "editor.formatOnSave": true\n}\n```\n\n## 初级\n\n### 双引号会收成单引号\n\n`singleQuote: true` 把 `"Ada"` 打成 `\'Ada\'`。\n\n```js\nconst user = { name: \'Ada\' };\n```\n\n### 句末会补上分号\n\n`semi: true` 给语句加上分号。\n\n```js\nconst ready = true;\n```\n\n### 多行的最后一项带着逗号\n\n`trailingComma: "all"` 作用在多行对象、多行数组、多行参数上。\n\n```js\nconst user = {\n  name: \'Ada\',\n  role: \'dev\',\n};\n```\n\n### 大约超过 120 列就换行\n\n文件里的 `printWidth` 是 120，`tabWidth` 是 2。\n\n```js\nconst label =\n  user.firstName + \' \' + user.lastName + \' \' + user.title + \' \' + user.team;\n```\n\n### 换行收成 LF\n\n`endOfLine` 是 `lf`，原来的 CRLF 会在一次格式化里整文件换成 LF。\n\n```json\n{ "endOfLine": "lf" }\n```\n\n## 中级\n\n### 核心键和 Prettier 同名\n\n数字以根上的 `.oxfmtrc.json` 为准：`printWidth` 120、`tabWidth` 2、`semi` true、`singleQuote` true、`trailingComma` all、`endOfLine` lf。\n\n```json\n{\n  "printWidth": 120,\n  "tabWidth": 2,\n  "semi": true,\n  "singleQuote": true,\n  "trailingComma": "all",\n  "endOfLine": "lf"\n}\n```\n\n### 文件里还有三处每天会碰到的设置\n\n`ignorePatterns` 是 `["/dist"]`，`proseWrap` 是 `"never"`，JSON5 有一份 `overrides`。\n\n```json\n{\n  "ignorePatterns": ["/dist"],\n  "proseWrap": "never"\n}\n```\n\n### Markdown 段落不按行宽拆开\n\n`proseWrap: "never"` 让博客和文档保持原来的段落，不折成很多短行。\n\n```md\n这一段会保持一整行，不会因为 printWidth 被拆开。\n```\n\n### 根上没有 prettier\n\ndevDependencies 里是 oxfmt，再装 Prettier 并在保存时也格式化，引号和分号会被写两遍。\n\n```bash\npnpm format\n```\n\n### 检查不改这些键\n\n各 app 的 `.oxlintrc.json` 里虽然写了 `eol-last`，当前 Oxlint 并不会因为少了末尾换行而失败；换行风格以这份 Oxfmt 的 `endOfLine` 为准。\n\n```bash\npnpm lint\n```\n\n### CSS 继续走 Stylelint\n\n`pnpm lint:style` 查 `.css` / `.scss`，Oxfmt 不代替这条命令。\n\n```bash\npnpm lint:style\n```\n\n## 高级\n\n### /dist 不参与格式化\n\n`ignorePatterns` 里的 `"/dist"` 让构建输出留在原地。\n\n```json\n{ "ignorePatterns": ["/dist"] }\n```\n\n### 没指定忽略文件时还会读两份忽略\n\n帮助写明：不传 `--ignore-path` 时，使用当前目录的 `.gitignore` 和 `.prettierignore`。\n\n```bash\npnpm exec oxfmt --ignore-path .prettierignore\n```\n\n### JSON5 单独保住键上的引号\n\n`overrides` 里 `*.json5` 使用 `quoteProps: "preserve"` 和 `singleQuote: true`。\n\n```json\n{\n  "files": ["*.json5"],\n  "options": { "quoteProps": "preserve", "singleQuote": true }\n}\n```\n\n### --check 只看不写\n\n有文件不符合配置时退出码不是 0，工作区不会被改，根 `package.json` 没有单独的 format 检查脚本。\n\n```bash\noxfmt --check\n```\n\n### --list-different 只列路径\n\n它列出将会被改写的文件，不写回，也不报告未使用变量。\n\n```bash\noxfmt --list-different\n```\n\n### 从 Prettier 配置生成这份文件\n\n`oxfmt --migrate prettier` 能迁到 `.oxfmtrc.json`，本仓库文件已经写好，根上没有 prettier 可迁。\n\n```bash\noxfmt --migrate prettier\n```\n\n## 看完你应该能\n\n- 说出 Oxfmt 管排版、Oxlint 管对错、Stylelint 管 CSS，保存时只有一个格式化器\n- 跑 `pnpm format`，看到单引号、分号、多行尾逗号和 LF\n- 对上 `^0.42.0`，并知道和 Prettier 3 只求 diff 小，不求每个字节相同\n- 按 `.oxfmtrc.json` 改 `printWidth`、`tabWidth`、`semi`、`singleQuote`、`trailingComma`、`endOfLine`\n- 用 `oxfmt --check` 让未格式化的文件失败，并且不在流水线里跑会写文件的 `pnpm format`\n',g='# 1. Oxlint 版本与边界\n\nOxlint 跟 Oxc 解析器一起发版。主版本还在 0.x / 1.x 快速迭代。本仓库根依赖锁定 `oxlint ^1.57.0`。规则集持续从 ESLint、typescript-eslint、React 往里搬。\n\n它和 Oxfmt、Rolldown 用同一套解析器：检查、格式化、打包少解析几次。Vite+ 把它们收成一条 `vp check`。本仓库仍是用 pnpm 分别调用 `oxlint` 和 `oxfmt`。检查管对错，格式化管排版。\n\n## 入门\n\n### 规则由它自己实现\n\nnpm 上的 `eslint-plugin-xxx` 不会因为装上了就自动跑起来，Oxlint 只跑写进二进制和当前配置里的规则。\n\n```bash\npnpm exec oxlint --version\n```\n\n### 名字尽量和 ESLint 相同\n\n报错前缀常是 `eslint`，查文档时用括号里的名字，例如 `no-unused-vars`。\n\n```text\neslint(no-unused-vars)\n```\n\n### 本仓库锁在 ^1.57.0\n\n根 `package.json` 的 devDependencies 是 `oxlint: ^1.57.0`，blog 的 peerDependencies 也是这一档。\n\n```json\n"oxlint": "^1.57.0"\n```\n\n### 排版不在这一支工具里\n\n引号、分号、行宽属于 Oxfmt，命令是 `pnpm format`。\n\n```bash\npnpm format\n```\n\n### 小版本会加规则\n\n锁着 `^1.57.0` 时，次版本升级仍可能让原来能过的代码出现新提示，升级说明要和 diff 一起看。\n\n```bash\npnpm exec oxlint --version\n```\n\n## 初级\n\n### 未使用变量是每天最常见的一条\n\n输出写成 `eslint(no-unused-vars)`，只有这条警告时退出码是 0。\n\n```js\nconst name = \'Ada\';\n```\n\n### no-console 在各 app 里是 warn\n\n本仓库点名设成警告，`console.log` 会打出来，命令不因此失败。\n\n```js\nconsole.log(user);\n```\n\n### 重新赋值 const 来自默认的 correctness\n\n配置文件不必再写一遍 `no-const-assign`，实测它是警告，退出码是 0。\n\n```js\nconst count = 1;\ncount = 2;\n```\n\n### correctness 是默认会带上的那一类\n\n帮助里这一类的说明是「明显写错或没用的代码」，`no-debugger` 也在这一类里。\n\n```js\ndebugger;\n```\n\n### 另外几类要显式打开才整组生效\n\nsuspicious、pedantic、perf、style、restriction、nursery 不会因为装了 oxlint 就全部按 error 打开。\n\n```bash\npnpm exec oxlint --help\n```\n\n## 中级\n\n### 什么时候仍然留着 ESLint\n\n某个插件还没有 Ox 的实现、公司要自己的规则、或要完整的按类型信息检查时，ESLint 还在。\n\n```js\ncontext.report({ node, message: \'不要提交 debugger\' });\n```\n\n### 多数 React 仓库的日常对错可以交给它\n\nhooks、未使用变量、`eqeqeq` 这类名字和 ESLint 相同；本仓库选它，是为了 monorepo 里 `pnpm lint` 的速度。\n\n```bash\npnpm lint\n```\n\n### plugins 字段会覆盖默认插件集合\n\nschema 写明：一旦设置 `plugins`，数组就应列出想用的全部内置插件。\n\n```json\n{ "plugins": ["react", "typescript"] }\n```\n\n### 本仓库写的是空数组\n\n空数组替换掉默认的 typescript、unicorn、oxc 那一套；不依赖这些插件的 correctness 规则仍然会报。\n\n```json\n{ "plugins": [] }\n```\n\n### react 插件默认关着\n\n要查 hooks，把 `"react"` 写进 `plugins`，它和 `eslint-plugin-react-hooks` 不是逐条等价，升级时看 changelog。\n\n```json\n{ "plugins": ["react"] }\n```\n\n### categories 空对象表示不在这里改整组\n\n单条 `rules` 会盖过类别，本仓库 `categories` 是 `{}`，没有把 `style` 整组打开。\n\n```json\n{ "categories": {} }\n```\n\n### style 整组和格式化容易叠在一起\n\n引号和分号只交给 Oxfmt，检查这边保持不整组打开 `style`。\n\n```json\n{ "categories": { "style": "off" } }\n```\n\n## 高级\n\n### 1.x 的配置字段还在变\n\n以当前版本的 schema 为准：`$schema` 指向 `./node_modules/oxlint/configuration_schema.json`。\n\n```json\n{ "$schema": "./node_modules/oxlint/configuration_schema.json" }\n```\n\n### jsPlugins 是实验的\n\nschema 注明 JS 插件处于 alpha，不跟 semver 承诺兼容；本仓库没有这个字段。\n\n```json\n{\n  "jsPlugins": ["./custom-plugin.js"],\n  "rules": { "custom/rule-name": "warn" }\n}\n```\n\n### 按类型信息检查要另装包\n\n`--type-aware` 对应配置里的 `options.typeAware`，需要安装 `oxlint-tsgolint`；本仓库的 `.oxlintrc.json` 没有写这项。\n\n```bash\npnpm exec oxlint --type-aware src\n```\n\n### --type-check 还会带上编译器诊断\n\n帮助里把它标成实验的类型检查，同样依赖 `oxlint-tsgolint`，本仓库脚本没有这个参数。\n\n```bash\npnpm exec oxlint --type-check src\n```\n\n### 深度类型规则仍可能弱于 typescript-eslint\n\ntype-checked 那一套 ESLint 会按 TS 工程跑一遍；本仓库日常用的是 Oxlint 这份不带类型选项的配置。\n\n```bash\npnpm lint\n```\n\n### 警告要失败时再加阈值\n\n`pnpm oxlint --max-warnings 0` 有警告也会以非 0 退出；现在的 `pnpm lint` 没加。\n\n```bash\npnpm oxlint --max-warnings 0\n```\n\n### 规则写成 error 时不必再加这个参数\n\n把 `eqeqeq` 设成 `error` 之后，出现 `==` 会让命令以 1 退出。\n\n```js\nif (count == 1) {\n  start();\n}\n```\n\n### JavaScript 配置文件也是实验的\n\n帮助写明 `.json` 在各运行时都能用，JS/TS 配置要经 Node 且标成实验；本仓库各 app 用的是 `.oxlintrc.json`。\n\n```bash\npnpm exec oxlint -c .oxlintrc.json src\n```\n\n## 看完你应该能\n\n- 用 `pnpm exec oxlint --version` 对上本仓库的 `^1.57.0`\n- 把 `eslint(no-unused-vars)` 当成 ESLint 同名规则来查\n- 列出仍然留 ESLint 的情况：没有的插件、公司自己的规则、完整的类型检查\n- 说明空的 `plugins` 会换掉默认插件，hooks 要显式写上 `react`\n- 知道 `jsPlugins`、JS 配置文件、`--type-check` 是实验能力，本仓库没用\n- 分清警告默认退出码 0，`eqeqeq: "error"` 碰上 `==` 时退出码是 1\n',_='# 2. 配置与本仓库\n\n各 app 一份 `.oxlintrc.json`，例如 `apps/main/.oxlintrc.json`。admin、agent、blog、login、main、resume、skill、utils，以及微应用模板，内容相同。根上 `pnpm lint` 经 turbo 调到各 app 的 `lint` 脚本。排版用 `pnpm format`（oxfmt）。检查管对错，引号和分号只交给格式化。保存时只跑这一个格式化器。\n\n## 入门\n\n### 它管会写错的代码\n\n没用到的变量、不该出现的 `console`、给 `const` 重新赋值，以及你在 `rules` 里点成 error 的那些名字，都在这里看。\n\n```js\nconst name = \'Ada\';\n```\n\n### 它不管怎么排版\n\n引号、分号、行宽、换行是 LF 还是 CRLF，交给根上的 `.oxfmtrc.json`。\n\n```bash\npnpm format\n```\n\n### 有 error 时退出码不是 0\n\n只有 warning 时命令成功，终端仍会把警告打出来。\n\n```bash\npnpm oxlint\n```\n\n### 警告那一行和错误那一行长相不同\n\n警告以 `!` 开头时退出码仍可以是 0；错误以 `x` 开头时退出码不是 0。\n\n```bash\npnpm oxlint src\n```\n\n### 默认这三种都是警告，退出码是 0\n\n未使用变量、`console.log`、重新赋值 `const`，在当前这份配置和默认 correctness 下都不会让命令失败。\n\n```js\nconst name = \'Ada\';\nconsole.log(user);\nconst count = 1;\ncount = 2;\n```\n\n## 初级\n\n### 级别和 ESLint 同一套词\n\n`off` 或 `allow` 关掉，`warn` 不影响退出码，`error` 或 `deny` 让命令失败；也可以写成 0、1、2。\n\n```json\n{ "rules": { "no-console": "warn" } }\n```\n\n### 带选项时用数组\n\n第一项是级别，后面是这条规则自己的选项。\n\n```json\n{ "rules": { "eslint/no-unused-vars": ["warn", { "argsIgnorePattern": "^_" }] } }\n```\n\n### eslint/no-unused-vars 就是输出里的那条\n\n配置名带插件前缀，终端写成 `eslint(no-unused-vars)`，`name` 没有任何读取。\n\n```js\nconst name = \'Ada\';\n```\n\n### no-console 在本仓库是 warn\n\n帮助文本会建议删掉这句，命令不会因此失败。\n\n```js\nconsole.log(user);\n```\n\n### 重新赋值 const 不必在 rules 里再写一遍\n\n它来自默认的 correctness，实测是警告，退出码 0。\n\n```js\nconst count = 1;\ncount = 2;\n```\n\n### debugger 同样按默认警告出现\n\n这句会留到构建结果里，默认作为警告打出来。\n\n```js\ndebugger;\n```\n\n### 参数改成下划线开头就放过\n\n输出里会写 unused variables should start with a `_`，只有警告、退出码是 0 时，检查算通过。\n\n```js\nfunction onClick(_event) {\n  close();\n}\n```\n\n### --fix 修的是规则允许的那一点\n\n各 app 里除了 resume，`lint` 都是 `oxlint --fix`；resume 是 `oxlint`。\n\n```json\n"lint": "oxlint --fix"\n```\n\n### --fix 不重排版\n\n整份文件的引号、分号、行宽用 `pnpm format`。\n\n```bash\npnpm format\n```\n\n### --quiet 只留错误\n\n警告不再打印；本仓库脚本没有加这个参数，所以警告仍然会在终端里出现。\n\n```bash\npnpm exec oxlint --quiet src\n```\n\n## 中级\n\n### 本仓库各 app 的文件就是这一份\n\n`$schema` 只给编辑器提示，`globals` 和 `ignorePatterns` 都是空的，`rules` 里点名的级别盖过类别的默认。\n\n```json\n{\n  "$schema": "./node_modules/oxlint/configuration_schema.json",\n  "plugins": [],\n  "categories": {},\n  "rules": {\n    "no-console": "warn",\n    "no-empty-sequence": "error",\n    "eol-last": "error",\n    "eslint/no-unused-vars": "warn"\n  },\n  "globals": {},\n  "ignorePatterns": []\n}\n```\n\n### plugins 一旦写出来就替换默认列表\n\nschema 的说明是：设置这个字段会覆盖基础插件集合，数组里要放上你想用的全部插件。\n\n```json\n{ "plugins": [] }\n```\n\n### 空数组表示不用那一批默认插件\n\n命令行帮助里，typescript、unicorn、oxc 默认是开的；写成 `[]` 之后按这份空列表来，核心 correctness 还在，所以仍看得到未使用变量和重新赋值 `const`。\n\n```bash\npnpm exec oxlint --help\n```\n\n### 要 hooks 就把 react 写进数组\n\nReact 插件默认关闭，打开后是 hooks 规则的一个子集，和 `eslint-plugin-react-hooks` 不是逐条相同，本仓库当前是空数组。\n\n```json\n{ "plugins": ["react"] }\n```\n\n### categories 可以整组改级别\n\n空对象表示不在这里改，`rules` 里的单条会盖过同名规则的类别级别。\n\n```json\n{\n  "categories": { "correctness": "warn" },\n  "rules": { "eslint/no-unused-vars": "error" }\n}\n```\n\n### 组名就这几个\n\ncorrectness、suspicious、pedantic、perf、style、restriction、nursery，`all` 只在命令行里表示除 nursery 以外的各类，并且不会自动打开插件。\n\n```bash\npnpm exec oxlint -D correctness src\n```\n\n### style 整组容易和 Oxfmt 抢排版\n\n本仓库没有把 `style` 打开，引号、分号、缩进交给 `pnpm format`。\n\n```json\n{ "categories": {} }\n```\n\n### 当前这版不会按 eol-last 报错\n\n`rules` 里写了 `"eol-last": "error"`，文件末尾没有换行时，命令仍是 0，不要靠这个名字做门禁。\n\n```json\n"eol-last": "error"\n```\n\n### 当前这版也不会按 no-empty-sequence 报错\n\n`foo, bar;` 报的是 `no-unused-expressions` 警告，不是 `no-empty-sequence` 错误。\n\n```js\nfoo, bar;\n```\n\n### 把 eqeqeq 设成 error 后，== 以 1 退出\n\n这是「让某一条在检查里失败」的改法，本仓库点名的 `no-console` 和未使用变量仍是 warn，只有它们时门禁通过。\n\n```js\nif (count == 1) {\n  start();\n}\n```\n\n### TypeScript 走 Oxc 的解析\n\n不必再装 `@typescript-eslint/parser`，本仓库这份文件没有开 `options.typeAware`。\n\n```bash\npnpm exec oxlint -c .oxlintrc.json src\n```\n\n### 打印生效配置时不跑检查\n\n在对应的 app 目录执行，输出很长时先找 `no-console` 和 `no-unused-vars`，打印结果里的名字可能不带 `eslint/` 前缀，和源文件里的 `eslint/no-unused-vars` 是同一条。\n\n```bash\npnpm exec oxlint --print-config -c .oxlintrc.json src\n```\n\n### 配置里有、打印结果里没有的名字就没生效\n\n`eol-last`、`no-empty-sequence` 如果打印结果里没有，就说明这条名字当前没挂上规则，门禁不要依赖它们。\n\n```bash\npnpm exec oxlint --print-config -c .oxlintrc.json src\n```\n\n### 根命令扫的是 apps\n\n`pnpm lint` 等于 `turbo run lint --filter=./apps/*`，backend 自己的 `package.json` 里有 `oxlint --fix src`，不在这条根脚本的 filter 里。\n\n```json\n"lint": "turbo run lint --filter=./apps/*"\n```\n\n### 提交前 lint-staged 丢掉文件列表\n\nturbo 的 lint 不接受文件参数，所以 `.lintstagedrc.mjs` 用函数调用 `pnpm lint`，一次把各 app 扫完。\n\n```js\n\'**/*.{js,jsx,ts,tsx,vue}\': () => \'pnpm lint\',\n```\n\n### CSS 不归 Oxlint\n\n同一份 lint-staged 里，CSS 变更还会再跑 `pnpm lint:style`，样式规则看 Stylelint。\n\n```bash\npnpm lint:style\n```\n\n## 高级\n\n### ignorePatterns 相对这份配置文件\n\n当前各 app 是 `[]`，生成目录和构建目录要跳过时写成 glob。\n\n```json\n{\n  "ignorePatterns": ["**/gen/**", "dist/**"]\n}\n```\n\n### 命令行还可以追加忽略\n\n`--ignore-pattern` 在配置之外再加一条；`--ignore-path` 指定一份忽略文件，本仓库脚本没有加这些参数。\n\n```bash\npnpm exec oxlint --ignore-pattern "**/gen/**" src\n```\n\n### 能关一条就不要关整个插件\n\n只想放过 `no-console`，把那一条改成 `off`，`plugins` 保持你本来要的名单。\n\n```json\n{ "rules": { "no-console": "off" } }\n```\n\n### overrides 按 files 换一组规则\n\n测试文件单独放宽时，`files` 是必填的，里面的 `rules` 只作用在这些 glob 上，本仓库的文件没有 `overrides`。\n\n```json\n{\n  "overrides": [\n    {\n      "files": ["**/*.test.ts"],\n      "rules": { "no-console": "off" }\n    }\n  ]\n}\n```\n\n### globals 补单个全局变量\n\n空对象表示不额外加减，`"readonly"` 不许赋值，`"writable"` 允许改，`"off"` 关掉这个名字。\n\n```json\n{ "globals": { "Promise": "off" } }\n```\n\n### env 打开一组预定义全局\n\n`browser: true` 会带上浏览器里的那些名字，本仓库的文件没有写 `env`。\n\n```json\n{ "env": { "browser": true } }\n```\n\n### --max-warnings 0 连一条警告也失败\n\n本仓库 `pnpm lint` 没加，配置里的 `options.maxWarnings` 和这个参数是同一件事。\n\n```bash\npnpm oxlint --max-warnings 0\n```\n\n### --deny-warnings 同样让警告失败\n\n它等价于配置里的 `options.denyWarnings: true`，只想先看警告、不让命令失败时，保持现在的脚本即可。\n\n```json\n{ "options": { "denyWarnings": true } }\n```\n\n### jsPlugins 是实验的\n\nschema 写明 alpha，不保证跟版本兼容，可以指向本地文件，或给 npm 上的 ESLint 插件起一个别名，本仓库没写这个字段。\n\n```json\n{\n  "jsPlugins": [{ "name": "import-js", "specifier": "eslint-plugin-import" }],\n  "rules": { "import-js/no-unresolved": "warn" }\n}\n```\n\n### 行内关掉一条用注释\n\n`// oxlint-disable-next-line` 或 `// eslint-disable-next-line` 都可以；`--report-unused-disable-directives` 会把已经不会触发的这种注释报出来。\n\n```js\n// oxlint-disable-next-line no-console\nconsole.log(user);\n```\n\n### 类型检查选项要求另一个包\n\n`options.typeAware` 对应 `--type-aware`，`options.typeCheck` 对应 `--type-check`，都要安装 `oxlint-tsgolint`，本仓库没有这项依赖，配置里也没有 `options`。\n\n```json\n{ "options": { "typeAware": true } }\n```\n\n### --fix-suggestions 可能改行为\n\n帮助写明它会套用建议，可能改变程序行为，各 app 的脚本用的是 `--fix`，resume 连 `--fix` 都没有。\n\n```bash\npnpm exec oxlint --fix src\n```\n\n### 升级次版本后先看 changelog\n\n新规则变红时，改代码或在 `rules` 里调整这一条的级别，保留 correctness 里你仍然想看的那些名字。\n\n```bash\npnpm exec oxlint --version\n```\n\n## 看完你应该能\n\n- 跑 `pnpm oxlint`，分清只有 warn 时退出码是 0，error 时不是 0\n- 改掉一个未使用变量，或把参数改成 `_` 开头\n- 读完各 app 那份配置，说清 `plugins: []` 会换掉默认的 typescript、unicorn、oxc\n- 按实测记住：文件末尾没有换行时命令仍是 0；`foo, bar;` 是 `no-unused-expressions` 警告；`eqeqeq` 设成 error 后 `==` 以 1 退出\n- 用 `pnpm format` 管排版，不在 Oxlint 里再开引号和分号\n- 写 `ignorePatterns` 或 `overrides`，需要时加上 `--max-warnings 0`\n- 知道 `jsPlugins` 是实验的，本仓库没有这个字段\n',v='# Oxlint\n\n**定位：** Oxc 家族的检查器，用 Rust 实现最常用的 ESLint 规则，大约快 10 到 100 倍。本仓库根依赖 `oxlint ^1.57.0`。各 app 有自己的 `.oxlintrc.json`，内容相同。根脚本 `pnpm lint` 通过 turbo 跑这些 app。\n\n官方：[oxc.rs/docs/guide/usage/linter](https://oxc.rs/docs/guide/usage/linter.html)\n\n**怎么读**\n\n| | 文档 |\n| --- | --- |\n| 1 | [版本与边界](./01-version-timeline.md) |\n| 2 | [配置与本仓库](./02-usage.md) |\n\n检查管对错。排版交给 Oxfmt。引号和分号只交给这一个格式化器。保存时只跑它。\n\n## 入门\n\n### 它看会不会写错\n\n没用到的变量、留在源码里的 `console.log`、给 `const` 重新赋值，都归 Oxlint。\n\n```js\nconst name = \'Ada\';\nconsole.log(user);\n```\n\n### 引号和分号不写在这份配置里\n\n排版用根上的 `pnpm format`（oxfmt），保存时只绑定这一个格式化器。\n\n```bash\npnpm format\n```\n\n### 在仓库根跑一遍\n\n`pnpm oxlint` 使用根依赖里的 oxlint；出现 error 时退出码不是 0，只有 warning 时命令仍然成功。\n\n```bash\npnpm oxlint\n```\n\n### 输出里的 eslint 前缀是规则命名空间\n\n`eslint(no-unused-vars)` 表示这条规则沿用 ESLint 的名字，不表示仓库里还要再装一份 ESLint。\n\n```text\neslint(no-unused-vars)\n```\n\n### 版本对上根依赖那一档\n\n`pnpm exec oxlint --version` 落在 `^1.57.0` 即可，小版本会继续加规则。\n\n```bash\npnpm exec oxlint --version\n```\n\n## 初级\n\n### 未使用变量默认是警告\n\n`const name = \'Ada\'` 没有任何读取时，输出是警告，退出码是 0。\n\n```js\nconst name = \'Ada\';\n```\n\n### console.log 在本仓库是警告\n\n各 app 把 `no-console` 设成 `warn`，留着这句时 `pnpm lint` 不会失败。\n\n```js\nconsole.log(user);\n```\n\n### 重新赋值 const 也是警告\n\n`const` 再被赋值属于默认 correctness 里的一条，实测退出码同样是 0。\n\n```js\nconst count = 1;\ncount = 2;\n```\n\n### 三条同时出现，命令仍然成功\n\n未使用变量、`console.log`、重新赋值 `const` 都是警告时，退出码是 0。\n\n```js\nconst name = \'Ada\';\nconsole.log(user);\nconst count = 1;\ncount = 2;\n```\n\n### 故意不用的参数用下划线开头\n\n帮助文本会建议未使用的名字以 `_` 开头，改完这条警告消失。\n\n```js\nfunction onClick(_event) {\n  close();\n}\n```\n\n## 中级\n\n### 各 app 的配置是同一份\n\n`plugins` 是空数组，`categories` 是空对象，`ignorePatterns` 是空数组，`rules` 里点了四条。\n\n```json\n{\n  "plugins": [],\n  "categories": {},\n  "rules": {\n    "no-console": "warn",\n    "no-empty-sequence": "error",\n    "eol-last": "error",\n    "eslint/no-unused-vars": "warn"\n  },\n  "ignorePatterns": []\n}\n```\n\n### 写了 plugins 就换成数组里的名单\n\n空数组覆盖默认插件集合，帮助里默认开着的 typescript、unicorn、oxc 不按那一套打开。\n\n```json\n"plugins": []\n```\n\n### 根上的全量检查走 turbo\n\n`pnpm lint` 是 `turbo run lint --filter=./apps/*`，进到各 app 再跑该 app 的 `lint` 脚本。\n\n```bash\npnpm lint\n```\n\n### 多数 app 的脚本带 --fix\n\n`oxlint --fix` 只改规则允许自动改的代码；`apps/resume` 的脚本是不带 `--fix` 的 `oxlint`。\n\n```json\n"lint": "oxlint --fix"\n```\n\n### --fix 和 format 是两件事\n\n前者改规则允许的那一点，后者按 `.oxfmtrc.json` 重排版。\n\n```bash\npnpm format\n```\n\n### 把 eqeqeq 设成 error 之后，== 会失败\n\n出现 `==` 时命令以退出码 1 结束；本仓库当前的 `rules` 里没有这条。\n\n```json\n{ "rules": { "eqeqeq": "error" } }\n```\n\n## 高级\n\n### 当前这版不会按 eol-last 这个名字报错\n\n配置里把它写成了 `error`，文件末尾没有换行时命令仍是 0，换行交给 Oxfmt 的 `endOfLine`。\n\n```json\n"eol-last": "error"\n```\n\n### foo, bar; 报的是另一条警告\n\n这句触发的是 `no-unused-expressions` 警告，当前这版不会按 `no-empty-sequence` 报错。\n\n```js\nfoo, bar;\n```\n\n### ignorePatterns 按配置文件的位置解释\n\n现在是空数组，要跳过生成目录时再写 glob，路径相对这份 `.oxlintrc.json`。\n\n```json\n{ "ignorePatterns": ["**/gen/**", "dist/**"] }\n```\n\n### --max-warnings 0 让一条警告也失败\n\n警告数量超过 0 时退出码变成非 0；本仓库的 `pnpm lint` 没有加这个参数。\n\n```bash\npnpm oxlint --max-warnings 0\n```\n\n### jsPlugins 是实验能力\n\n它可以试着加载 ESLint 插件，文档标成 alpha，不跟版本号承诺兼容；本仓库的配置没有这个字段。\n\n```json\n{ "jsPlugins": ["./custom-plugin.js"] }\n```\n\n### 提交前跑的是检查\n\n`.husky/pre-commit` 执行 `pnpm -w lint-staged`，JS/TS 变更会触发 `pnpm lint`，不会去跑 `pnpm format`。\n\n```js\n\'**/*.{js,jsx,ts,tsx,vue}\': () => \'pnpm lint\',\n```\n\n## 看完你应该能\n\n- 说出 Oxlint 管对错、Oxfmt 管排版，保存时只跑一个格式化器\n- 跑 `pnpm oxlint`，分清只有警告时退出码是 0，`eqeqeq` 设成 error 后 `==` 以 1 退出\n- 读懂各 app 的 `.oxlintrc.json`，知道 `plugins: []` 会换掉默认插件\n- 用 `pnpm lint` 检查各 app，并知道 resume 的脚本不带 `--fix`\n- 按实测记住：`eol-last`、`no-empty-sequence` 这两个名字当前不会报错，`foo, bar;` 是 `no-unused-expressions` 警告\n- 在需要时写 `ignorePatterns`，或加上 `--max-warnings 0`，并知道 `jsPlugins` 是实验的\n',y=`# 1. Prettier 版本时间线

| 版本 | 时间 | 一句话 |
| --- | --- | --- |
| 1.x | 2017 | 爆红；少配置 |
| **2.0** | 2020 | \`--end-of-line\`、更好的 TS |
| **3.0** | 2023-07 | **纯 ESM**、默认 \`trailingComma: "all"\`、插件 API 不兼容 2 |

格式化管排版，检查管对错。本仓库根脚本 \`pnpm format\` 是 oxfmt，选项按 Prettier 3 这一套锁。保存时只跑这一个格式化器。

## 入门

### 日常对的是 3.0 这一行

2023-07 的 3.0 把默认尾逗号改成 \`all\`（函数参数也算），插件接口和 2 不兼容，包本身是纯 ESM。

\`\`\`js
function greet(
  name,
  role,
) {}
\`\`\`

### 先看主版本号

\`npx prettier --version\` 打出 3，就按 ESM 和 \`trailingComma: "all"\` 来；打出 2，就还在上一代默认上。

\`\`\`bash
npx prettier --version
\`\`\`

### 1.x 靠少配置流行

2017 的 1.x 把「几乎不讨论空格对错、直接重印」做成默认，后来的选项表一直很短。

\`\`\`bash
npx prettier --write src
\`\`\`

### 2.0 补上换行符开关

2020 的 2.0 加上 \`--end-of-line\`，TypeScript 的打印也更好，仓库可以把换行锁成 \`lf\`。

\`\`\`bash
npx prettier --write src --end-of-line lf
\`\`\`

### 本仓库不走 prettier 这条命令

根 \`package.json\` 的 \`format\` 是 \`oxfmt\`，devDependencies 里的格式化包是 \`oxfmt ^0.42.0\`。

\`\`\`bash
pnpm format
\`\`\`

## 初级

### 3 的默认尾逗号写在最后一项后面

多行对象的 \`role\` 后面有逗号，这是 \`trailingComma: "all"\`，3.0 起这就是默认。

\`\`\`js
const user = {
  name: 'Ada',
  role: 'dev',
};
\`\`\`

### 多行参数同样带尾逗号

\`all\` 包含函数参数；2 里常见的默认 \`es5\` 不会给这种参数列表加最后一项逗号。

\`\`\`js
function greet(
  name,
  role,
) {
  return name;
}
\`\`\`

### 2 升到 3 时先换插件

旧插件按 2 的接口写，跑在 3 上会报插件不兼容；先对 \`--version\`，再换标明兼容 3 的插件。

\`\`\`bash
npx prettier --version
\`\`\`

### 单引号和分号跟版本无关，跟配置有关

\`singleQuote\` 和 \`semi\` 在 2 和 3 里都有，本仓库 Oxfmt 把它们锁成 true。

\`\`\`js
const user = { name: 'Ada' };
\`\`\`

### 第一次格式化可能整文件换引号

双引号换成单引号时 diff 会铺满，行为没变，看 diff 时先确认是不是只有引号和空白。

\`\`\`js
const user = { name: 'Ada' };
\`\`\`

## 中级

### 3 是纯 ESM

在 CommonJS 文件里 \`require('prettier')\` 要另想办法；配置可以写成 \`prettier.config.cjs\`。

\`\`\`js
// prettier.config.cjs
module.exports = {
  singleQuote: true,
};
\`\`\`

### package.json 标了 type module 时可以用 .js

\`"type": "module"\` 的包里，\`prettier.config.js\` 用 \`export default\` 写配置。

\`\`\`js
export default {
  semi: true,
  singleQuote: true,
};
\`\`\`

### JSON 配置仍然能用

\`.prettierrc\`、\`.prettierrc.json\` 不涉及 ESM，一个项目只留一种文件名。

\`\`\`json
{
  "printWidth": 120,
  "tabWidth": 2,
  "semi": true,
  "singleQuote": true,
  "trailingComma": "all",
  "endOfLine": "lf"
}
\`\`\`

### 这些值就是本仓库 Oxfmt 的核心选项

\`.oxfmtrc.json\` 里 \`printWidth\` 是 120，\`tabWidth\` 是 2，\`semi\` 是 true，\`singleQuote\` 是 true，\`trailingComma\` 是 \`all\`，\`endOfLine\` 是 \`lf\`。

\`\`\`bash
pnpm format
\`\`\`

### 和 ESLint 一起用时格式只留 Prettier

\`eslint-config-prettier\` 关掉检查里的引号、分号、缩进，保存时只绑定一个格式化器。

\`\`\`js
import prettier from 'eslint-config-prettier';

export default [js.configs.recommended, prettier];
\`\`\`

### 本仓库不要再装一个 Prettier 来保存

根上已经用 oxfmt 写文件，再打开 Prettier 的 format on save，同一行会被写两遍。

\`\`\`json
{
  "editor.formatOnSave": true
}
\`\`\`

### 2 和 3 不要在同一个保存动作里各跑一次

主版本只留一个，配置文件也只留一份，重排结果才稳定。

\`\`\`bash
npx prettier --version
\`\`\`

## 高级

### 换行、插件、ESM 对齐之后再跑检查

\`--check\` 用的是当前这份配置；版本和插件还对不齐时，失败原因会混在排版里。

\`\`\`bash
npx prettier --check src
\`\`\`

### 有文件不符合配置时退出码不是 0

CI 用 \`--check\` 让未格式化的文件失败，命令本身不把文件写回去。

\`\`\`bash
npx prettier --check src
\`\`\`

### 本仓库检查格式用的是 oxfmt

根 \`package.json\` 没有 prettier 脚本，未格式化要失败时直接调用 \`oxfmt --check\`。

\`\`\`bash
oxfmt --check
\`\`\`

### --write 和 --check 方向相反

\`--write\` 改文件，适合本机和保存；\`--check\` 只报告，适合流水线。

\`\`\`bash
npx prettier --write src
\`\`\`

### 忽略文件跟版本独立

\`.prettierignore\` 在 2 和 3 里都是一行一个路径，\`dist\` 不参与重排。

\`\`\`text
dist
pnpm-lock.yaml
\`\`\`

### 3 的插件要按 3 的 API 写

业务仓库多数只用内置的 JS、TS、JSON、Markdown；自定义模板语言的插件必须标明兼容 3。

\`\`\`js
export const languages = [{ name: 'example', parsers: ['example'] }];
\`\`\`

### 迁到 Oxfmt 时把键抄过去

把 \`.prettierrc\` 里的键写进 \`.oxfmtrc.json\`，跑一次 \`pnpm format\`，再去掉 Prettier 依赖；本仓库这一步已经做完。

\`\`\`bash
pnpm format
\`\`\`

## 看完你应该能

- 用 \`npx prettier --version\` 分清 2 和 3
- 认出多行结构末尾的逗号来自 3.0（2023-07）的默认 \`all\`
- 说出 2.0（2020）补上了 \`--end-of-line\`，3 是纯 ESM
- 选一种配置文件：\`.prettierrc.json\`、\`prettier.config.cjs\` 或 \`package.json\` 的 \`"prettier"\`
- 把核心选项配成和本仓库 Oxfmt 相同，保存时只留一个格式化器
- 用 \`--check\` 让未格式化的文件失败，并知道本仓库实际跑的是 \`pnpm format\` 和 \`oxfmt --check\`
`,b=`# 2. 用法与分工

Prettier 把语法树再打印成代码。能改的选项很少。争论要不要分号没有技术结论，锁死一份配置，让全仓库同一副面孔即可。本仓库的格式化是 Oxfmt，键和 Prettier 相同。检查管对错，格式化管排版。引号和分号只交给一个格式化器，保存时只跑它。

## 入门

### 它管排版

空格、换行、引号、分号、尾逗号、一行大约多长，都在重印时决定。

\`\`\`js
const user = { name: 'Ada', role: 'dev' };
\`\`\`

### 它不管对错

变量有没有用到、\`==\` 还是 \`===\`、hooks 依赖、类型里的 \`any\`，格式化前后一样，交给 ESLint 或 Oxlint。

\`\`\`js
const name = 'Ada';
if (count == 1) start();
\`\`\`

### --write 是写回

\`npx prettier --write .\` 成功后，被改写的文件按同一套规则排好，逻辑不变。

\`\`\`bash
npx prettier --write .
\`\`\`

### 先看会改什么再决定要不要写

\`npx prettier --list-different src\` 只列出还没对齐的路径，不改文件。

\`\`\`bash
npx prettier --list-different src
\`\`\`

### 本仓库写回的命令是 pnpm format

根脚本就是 \`oxfmt\`，默认行为等同 \`--write\`，读的是根上的 \`.oxfmtrc.json\`。

\`\`\`bash
pnpm format
\`\`\`

## 初级

### printWidth 大约到多少列就换行

本仓库 Oxfmt 写的是 120；Prettier 自己的默认是 80，已经按 120 排过就维持 120。

\`\`\`js
const label =
  user.firstName + ' ' + user.lastName + ' ' + user.title + ' ' + user.team;
\`\`\`

### tabWidth 是缩进几个空格

本仓库是 2，一层缩进两个空格。

\`\`\`js
function greet() {
  return 'hi';
}
\`\`\`

### semi 决定句末有没有分号

本仓库 \`semi: true\`，语句结束会补上分号。

\`\`\`js
const ready = true;
\`\`\`

### singleQuote 把字符串收成单引号

本仓库 \`singleQuote: true\`，\`"Ada"\` 会变成 \`'Ada'\`。

\`\`\`js
const user = { name: 'Ada' };
\`\`\`

### trailingComma 管多行结构的最后一项

\`"all"\` 给多行对象、多行数组、多行函数参数的最后一项加逗号，这也是 Prettier 3 的默认，本仓库同样是 \`all\`。

\`\`\`js
const user = {
  name: 'Ada',
  role: 'dev',
};
\`\`\`

### trailingComma 还有 es5 和 none

\`es5\` 只在 ES5 合法的位置加尾逗号，函数参数不加；\`none\` 一律不加；本仓库用的是 \`all\`。

\`\`\`json
{ "trailingComma": "all" }
\`\`\`

### endOfLine 把换行收成 lf

本仓库是 \`lf\`，文件原来是 CRLF 时，一次格式化会让整份文件的换行符都进 diff。

\`\`\`json
{ "endOfLine": "lf" }
\`\`\`

### arrowParens 管箭头函数的括号

不写这个键时按 Prettier 默认 \`always\`，只有一个参数也加括号；写成 \`avoid\` 才会变成 \`user => user.id\`。

\`\`\`js
const id = (user) => user.id;
\`\`\`

### bracketSpacing 管花括号内侧的空格

不写时按 Prettier 默认 true，\`{ name: 'Ada' }\` 的括号和内容之间有空格；false 会收成 \`{name: 'Ada'}\`。

\`\`\`js
const user = { name: 'Ada' };
\`\`\`

### 本仓库那份核心值可以整段照抄

数字以 \`.oxfmtrc.json\` 为准：\`printWidth\` 120、\`tabWidth\` 2、\`semi\` true、\`singleQuote\` true、\`trailingComma\` all、\`endOfLine\` lf。

\`\`\`json
{
  "printWidth": 120,
  "tabWidth": 2,
  "semi": true,
  "singleQuote": true,
  "trailingComma": "all",
  "endOfLine": "lf"
}
\`\`\`

## 中级

### 配置放在项目根，只留一种文件名

\`.prettierrc\`、\`.prettierrc.json\`、\`prettier.config.mjs\`，或 \`package.json\` 的 \`"prettier"\` 字段，查找时稳定采用一份。

\`\`\`json
{
  "printWidth": 120,
  "semi": true,
  "singleQuote": true
}
\`\`\`

### package.json 里的字段长这样

键和独立文件相同；已经有 \`.prettierrc.json\` 时，不要再在这里写第二套。

\`\`\`json
{
  "prettier": {
    "singleQuote": true,
    "semi": true
  }
}
\`\`\`

### 用 --config 指到某一份文件

默认会向上查找；要固定读哪一份时加上 \`--config\`。

\`\`\`bash
npx prettier --write src --config .prettierrc.json
\`\`\`

### 和 ESLint 的分工用 eslint-config-prettier

把它放在 ESLint 数组最后，关掉 \`indent\`、\`quotes\`、\`semi\`，检查继续管未使用变量和 \`==\`。

\`\`\`js
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';

export default [
  js.configs.recommended,
  {
    rules: {
      eqeqeq: 'error',
      'no-unused-vars': 'warn',
    },
  },
  prettier,
];
\`\`\`

### 用一个文件把分工走通

先写成双引号、句末不写分号，再 \`npx prettier --write\` 这个文件：引号和分号会被改掉，变量名不动。

\`\`\`bash
npx prettier --write src/main.js
\`\`\`

### 格式化之后检查照样报未使用变量

接着跑 ESLint 或本仓库的 \`pnpm lint\`，\`const name = 'Ada'\` 这种没人读的声明该报还报。

\`\`\`bash
pnpm lint
\`\`\`

### 编辑器只指定一个 defaultFormatter

本仓库若已经把默认格式化器指到 Oxfmt，就不要再打开 \`esbenp.prettier-vscode\` 的 format on save。

\`\`\`json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode"
}
\`\`\`

### 根上没有 prettier 依赖

\`pnpm format\` 就是 oxfmt，\`.oxfmtrc.json\` 还有 \`proseWrap: "never"\` 和 \`ignorePatterns\`，再装 Prettier，保存时就会有两个格式化器抢同一份文件。

\`\`\`bash
pnpm format
\`\`\`

### proseWrap 管 Markdown 段落折不折行

Prettier 默认是 \`preserve\`，尽量保持原文的折行；本仓库 Oxfmt 写成 \`never\`，段落不按行宽拆开。

\`\`\`json
{ "proseWrap": "never" }
\`\`\`

### quoteProps 管对象键要不要加引号

Prettier 默认 \`as-needed\`，不必加引号的键会去掉引号；本仓库只在 JSON5 的覆盖里写了 \`preserve\`。

\`\`\`js
const user = { name: 'Ada' };
\`\`\`

### jsxSingleQuote 单独管 JSX 属性

不写时 JSX 属性仍是双引号，和 JS 字符串的 \`singleQuote\` 分开。

\`\`\`jsx
const node = <Button label="Save" />;
\`\`\`

### useTabs 决定用制表符还是空格

默认 false，配合 \`tabWidth: 2\` 就是两个空格；本仓库没有把 \`useTabs\` 设成 true。

\`\`\`js
function greet() {
  return 'hi';
}
\`\`\`

## 高级

### .prettierignore 一行一个路径

构建目录和锁文件放进去，\`#\` 开头是注释；这个文件和 ESLint 的 \`ignores\` 各管各的。

\`\`\`text
# 构建产物
dist
pnpm-lock.yaml
\`\`\`

### 忽略的是重排，检查仍可扫 src

格式化跳过 \`dist\` 时，ESLint 或 Oxlint 仍然按自己的忽略列表扫源码。

\`\`\`bash
npx prettier --check src
\`\`\`

### --check 失败只说明排版没对齐

退出码不是 0，并且不写文件；未使用变量要看检查命令的退出码。

\`\`\`bash
npx prettier --check src
\`\`\`

### 本地写、流水线查

本机用 \`--write\`，CI 用 \`--check\`，本仓库没有 prettier 脚本，检查排版时调用 \`oxfmt --check\`。

\`\`\`bash
oxfmt --check
\`\`\`

### --write 放进流水线会改工作区

流水线机器上改完的内容不会自己变成一次提交，所以 CI 只跑 \`--check\`。

\`\`\`bash
npx prettier --check .
\`\`\`

### prettier-ignore 保住一小段手写排版

注释写在要保住的节点前面，矩阵这类对齐不会被收成一行。

\`\`\`js
// prettier-ignore
const matrix = [
  1, 0, 0,
  0, 1, 0,
  0, 0, 1,
];
\`\`\`

### 范围格式化只动一段

\`--range-start\` 和 \`--range-end\` 用字符偏移只重排这一段，适合编辑器对选区格式化。

\`\`\`bash
npx prettier --write src/main.js --range-start 0 --range-end 80
\`\`\`

### requirePragma 只格式化标了记号的文件

文件顶部有 \`@format\` 时才重排，用来在大仓库里逐个文件打开格式化。

\`\`\`js
/** @format */
const user = { name: 'Ada' };
\`\`\`

### 插件跟 3 的接口绑定

\`plugins\` 数组里放兼容 3 的包；2 的插件不能直接写进来。

\`\`\`json
{
  "plugins": ["prettier-plugin-example"]
}
\`\`\`

### 从 Prettier 迁到本仓库的 Oxfmt

把 \`.prettierrc\` 的键抄进 \`.oxfmtrc.json\`，跑 \`pnpm format\`，看 diff 是不是只剩注释折行之类的边角，然后去掉 Prettier 依赖。

\`\`\`bash
pnpm format
\`\`\`

### 改完忽略列表再确认 src 还在范围内

\`npx prettier --list-different src\` 仍能看见业务文件，才说明 \`.prettierignore\` 没有把源码划出去。

\`\`\`bash
npx prettier --list-different src
\`\`\`

### bracketSameLine 管标签的右括号放哪

默认 false，多行 JSX 的 \`>\` 单独成行；本仓库没有改这个键。

\`\`\`jsx
<button
  type="button"
>
  Save
</button>
\`\`\`

## 看完你应该能

- 跑 \`npx prettier --write .\`，看到引号、分号、尾逗号和大约 120 列的换行
- 说清 \`printWidth\`、\`tabWidth\`、\`semi\`、\`singleQuote\`、\`trailingComma\`、\`endOfLine\`、\`arrowParens\`、\`bracketSpacing\` 各改哪一处
- 用 \`eslint-config-prettier\` 关掉 ESLint 的格式规则，保存时只留一个格式化器
- 写 \`.prettierignore\`，把 \`dist\` 和 \`pnpm-lock.yaml\` 排除
- 分清 \`--write\` 改文件、\`--check\` 和 \`--list-different\` 只报告
- 知道本仓库实际命令是 \`pnpm format\` 和 \`oxfmt --check\`，核心数字以 \`.oxfmtrc.json\` 为准
`,x=`# Prettier

**定位：** 意见很固定的格式化工具。它把代码解析成语法树，再按同一套规则打印回来。它几乎不讨论「这种空格算不算错」，只让整个仓库长得一样。本仓库的格式化已经换成 **Oxfmt**，选项刻意和 Prettier 对齐。

官方：[prettier.io](https://prettier.io/)

**怎么读**

| | 文档 |
| --- | --- |
| 1 | [版本](./01-version-timeline.md) |
| 2 | [用法与和 ESLint 分工](./02-usage.md) |

格式化管排版。检查管对错。引号和分号只交给这一个格式化器。保存时只跑它。

## 入门

### 它重印排版，不改逻辑

Prettier 按配置把空格、换行、引号、分号、尾逗号打成同一副样子，变量名和分支保持原样。

\`\`\`js
const user = { name: 'Ada', role: 'dev' };
\`\`\`

### 对错仍交给检查

没用到的变量、\`==\` 还是 \`===\`、hooks 依赖，Prettier 跑完还在，要靠 ESLint 或本仓库的 Oxlint。

\`\`\`js
const name = 'Ada';
\`\`\`

### --write 把文件写回去

\`npx prettier --write .\` 按配置重写当前目录里会处理的文件，成功后这些文件是同一套排版。

\`\`\`bash
npx prettier --write .
\`\`\`

### 也可以只写一个文件

路径写到具体文件时，只重排这一份，方便对着 diff 看引号和分号。

\`\`\`bash
npx prettier --write src/main.js
\`\`\`

### 保存时只绑定这一个

编辑器的 format on save 只指向 Prettier 扩展，或只指向本仓库的 Oxfmt，不要两个都在保存时写文件。

\`\`\`json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode"
}
\`\`\`

## 初级

### 先分清 3 还是 2

\`npx prettier --version\` 的主版本是 3 时，按 2023-07 之后的默认来：纯 ESM，\`trailingComma\` 默认 \`all\`。

\`\`\`bash
npx prettier --version
\`\`\`

### 多行结构的最后一项带着逗号

3 的默认 \`trailingComma: "all"\` 会在多行对象、多行数组、多行参数的最后一项后面加逗号。

\`\`\`js
const user = {
  name: 'Ada',
  role: 'dev',
};
\`\`\`

### 单引号和分号是排版

\`singleQuote: true\` 把双引号收成单引号，\`semi: true\` 在句末补上分号。

\`\`\`js
const user = { name: 'Ada' };
\`\`\`

### 2 的插件不能直接用在 3 上

3 的插件接口和 2 不兼容，升级后要换成标明兼容 3 的插件版本。

\`\`\`bash
npx prettier --version
\`\`\`

### 本仓库的格式化命令是 oxfmt

根脚本 \`pnpm format\` 调用 oxfmt，键名和 Prettier 相同，根 devDependencies 里没有 prettier。

\`\`\`bash
pnpm format
\`\`\`

## 中级

### 少数几个键锁死整仓的脸

本仓库 Oxfmt 把 \`printWidth\` 锁成 120，\`tabWidth\` 2，\`semi\` true，\`singleQuote\` true，\`trailingComma\` all，\`endOfLine\` lf。

\`\`\`json
{
  "printWidth": 120,
  "tabWidth": 2,
  "semi": true,
  "singleQuote": true,
  "trailingComma": "all",
  "endOfLine": "lf"
}
\`\`\`

### 行宽 120 比 Prettier 默认的 80 宽

已经按 120 排过的仓库，再改回 80 会让大量换行进 diff，逻辑不变。

\`\`\`js
const label = user.firstName + ' ' + user.lastName;
\`\`\`

### ESLint 的格式规则关掉

\`eslint-config-prettier\` 放在 ESLint 配置数组的最后，\`quotes\`、\`semi\`、\`indent\` 不再由检查去改。

\`\`\`js
import prettier from 'eslint-config-prettier';

export default [js.configs.recommended, prettier];
\`\`\`

### 一个项目只留一种配置文件

\`.prettierrc.json\` 和 \`package.json\` 里的 \`"prettier"\` 字段各写一套时，查找顺序只会稳定采用其中一份。

\`\`\`json
{
  "singleQuote": true,
  "semi": true
}
\`\`\`

### 配置文件可以是 JSON

\`.prettierrc\`、\`.prettierrc.json\` 写这份 JSON；\`"type": "module"\` 的包也可以用 \`prettier.config.js\`。

\`\`\`json
{
  "printWidth": 120,
  "singleQuote": true
}
\`\`\`

### 换行符锁成 lf

Windows 上常见的 CRLF 在 \`endOfLine: "lf"\` 下会整文件变成 LF，之后 diff 里只剩真正的改动。

\`\`\`json
{ "endOfLine": "lf" }
\`\`\`

## 高级

### 不参与重排的路径写在 .prettierignore

一行一个路径，\`#\` 开头是注释，\`dist\` 和锁文件放进去。

\`\`\`text
dist
pnpm-lock.yaml
\`\`\`

### --check 只看不写

有文件还没格式化时，\`npx prettier --check src\` 的退出码不是 0，文件保持原样。

\`\`\`bash
npx prettier --check src
\`\`\`

### --list-different 只列路径

这条列出排版还没对齐的文件，不报告未使用变量。

\`\`\`bash
npx prettier --list-different src
\`\`\`

### 忽略写宽了，检查会变绿

该查的 \`src\` 被写进 \`.prettierignore\` 之后，\`--check\` 不再看见它；业务源码要从忽略列表里拿掉。

\`\`\`bash
npx prettier --list-different src
\`\`\`

### 本机写回，流水线只检查

本地用 \`--write\` 或保存时的那一个格式化器，CI 用 \`--check\`；本仓库没有 prettier 脚本，对应命令是 \`oxfmt --check\`。

\`\`\`bash
oxfmt --check
\`\`\`

### 某一小段可以不重排

\`prettier-ignore\` 让紧接着的那一段保持手写排版，其余文件仍按配置重排。

\`\`\`js
// prettier-ignore
const matrix = [
  1, 0, 0,
  0, 1, 0,
];
\`\`\`

### 单个参数的箭头函数默认也加括号

\`arrowParens\` 不写时是 \`always\`，一个参数也写成 \`(user) => user.id\`。

\`\`\`js
const id = (user) => user.id;
\`\`\`

## 看完你应该能

- 用一句话分清 Prettier 管排版、ESLint 或 Oxlint 管对错
- 跑 \`npx prettier --write .\`，看见图引号、分号和多行尾逗号被统一
- 对照 3.0（2023-07）记住默认尾逗号是 \`all\`，并且 3 是纯 ESM
- 把 \`printWidth\`、\`tabWidth\`、\`semi\`、\`singleQuote\`、\`trailingComma\`、\`endOfLine\` 锁成和本仓库 Oxfmt 一样
- 用 \`eslint-config-prettier\` 关掉检查里的格式规则，保存时只留一个格式化器
- 写 \`.prettierignore\`，用 \`--check\` 让未格式化的文件在 CI 里失败
`,S=`# 1. 架构时间线与仓库地图

用法 API 的时间线在 [reactjs/01](../reactjs/01-version-timeline.md)。这里只记调和器怎么演进，以及打开 [facebook/react](https://github.com/facebook/react) 时该进哪个包。理念对齐 [卡颂《React技术揭秘》理念篇](https://react.iamkasong.com/preparation/idea.html)（书中源码基线 **17.0.0-alpha**）。

先把表留在这里。表后面的四层只教你怎么读，不用一次背完。

| 瓶颈 | 用户感知 | React 的解 |
| --- | --- | --- |
| **CPU** | 大树一次递归算完，超过一帧 **16.6ms**（60Hz），JS 和 GUI 线程互斥，掉帧 | **时间切片**：每片大约 **5ms**（\`frameYieldMs\`），把长任务拆开，把主线程还给布局/绘制 |
| **IO** | 网络回来之前界面要么空白要么 loading 闪一下 | **Suspense / 过渡**：先在当前界面多停一小会儿请求数据；太久再显示 fallback。19 的 \`use\` 仍走这条 |

| 版本 | 时间 | 引擎 | 一句话 |
| --- | --- | --- | --- |
| ≤15 | 2016 前 | **Stack Reconciler** | 同步递归，调用栈就是工作栈；树一大就卡主线程 |
| **16.0** | 2017-09 | **Fiber** | 把栈帧改成堆上的链表节点；为可中断渲染铺路 |
| 16.8 | 2019-02 | 同一套 Fiber | Hooks：状态从 class 实例搬到 fiber.memoizedState |
| 17 | 2020-10 | 同一套 Fiber | 事件委托挂到根；JSX 新运行时；内部开始用 Lane 试验 |
| **18.0** | 2022-03 | Fiber + **Lane** + 默认并发入口 | \`createRoot\`；\`requestIdleCallback\` 早就不在主路径 |
| **19.0** | 2024-12 | 同一套 + **Flight / \`use\`** | RSC 稳定；Actions；ref 当普通 prop |
| **19.2** | 2025-10 | 同一套 | \`<Activity>\`、\`useEffectEvent\`、部分预渲染 resume |

| 时期 | 优先级怎么表达 | 让出主线程 |
| --- | --- | --- |
| Didact / 教学 | 无优先级 | \`requestIdleCallback\` |
| 16 早期 Fiber | \`expirationTime\`（一个数字，越早越急） | Scheduler（后来独立成包） |
| **≥18** | **Lane**：31 位掩码，多种更新可并存 | \`packages/scheduler\`，默认 **~5ms** 时间片，用 \`MessageChannel\` 续跑 |

和渲染相关的包：

- \`react/\`：对外 API，\`createElement\`、Hooks、Activity、\`use\`
- \`react-dom/\`：浏览器渲染器，\`createRoot\`、DOM 属性、事件、SSR
- \`react-reconciler/\`：Fiber、work loop、\`beginWork\` / \`completeWork\` / commit
- \`scheduler/\`：优先级队列 + 时间片
- \`react-client/\`：RSC 客户端，解 Flight 流
- \`react-server/\`：RSC 服务端，序列化组件树
- \`react-server-dom-*\`：接 webpack / turbopack 的 Flight 绑定

调和器里最常打开的文件（路径相对于 \`packages/react-reconciler/src/\`）：

| 文件 | 职责 |
| --- | --- |
| \`ReactFiber.js\` | Fiber 节点构造 |
| \`ReactFiberWorkLoop.js\` | \`performUnitOfWork\`、同步/并发 work loop、进入 commit |
| \`ReactFiberBeginWork.js\` | 向下：调组件函数、调和子节点 |
| \`ReactFiberCompleteWork.js\` | 向上：创建 host 实例、冒泡 \`subtreeFlags\` |
| \`ReactFiberCommitWork.js\` | 真正改 DOM / 跑 layout 与 passive effect |
| \`ReactFiberReconciler.js\` | 对渲染器暴露的 \`updateContainer\` 等 |
| \`ReactFiberHooks.js\` | \`useState\` / \`useEffect\` / \`use\` 的 dispatcher |
| \`ReactFiberLane.js\` | Lane 常量与 \`getNextLanes\` |
| \`ReactFiberRootScheduler.js\` | 根节点如何挂到 Scheduler |

\`react-dom\` 侧入口：**≥18** 看 \`packages/react-dom/src/client/ReactDOMRoot.js\`（\`createRoot\`）。

## 入门

### 两道瓶颈对上用户能看见的卡顿

算太久占住主线程，等太久则界面还没有内容可画。

| 你在页面上 | 去哪一行 |
| --- | --- |
| 输入、滚动、动画掉帧 | CPU：长任务超过大约 16.6ms |
| 先白屏，数据到了再闪一下 loading | IO：Suspense，19 的 \`use\` 仍走这条 |

### 一帧里 JS 和绘制互斥

浏览器要等当前这段 JS 返回，才做布局和绘制，点击也排在后面。

\`\`\`js
// 60Hz 时一帧大约 16.6ms
// 这段里若一直在递归 render，布局和点击都进不来
\`\`\`

### 时间切片切的是 CPU

长任务被拆成大约 5ms 一片，片与片之间把主线程还给浏览器。

\`\`\`js
// frameYieldMs ≈ 5
// 一片结束 → 布局 / 绘制 / 输入
// 下一片从上次停下的 Fiber 继续
\`\`\`

### Suspense 对付的是 IO

数据还在飞的时候，当前界面先留着，等太久再换上 fallback。

\`\`\`js
// 请求未完成：最近的 Suspense 显示 fallback
// 请求完成：再渲染一次真实子树
\`\`\`

### 最小三站只看引擎

版本表前几行先认「工作放在哪」，入口和优先级后面再对。

\`\`\`js
// 15：调用栈就是工作栈
// 16：工作栈换成堆上的 Fiber
// 18：createRoot 默认允许做到一个节点就让出
\`\`\`

## 初级

### 15 是调和和宿主交替

一个节点算完就改 DOM，再回来算下一个，调用栈要整段走完。

\`\`\`js
// Reconciler：找出一个 li 的变化
// Renderer：立刻把这个 li 插进 DOM
// 再调和下一个 li
\`\`\`

### 中途停下会露出半截界面

15 实际不会在递归中途把主线程让出去；若硬停，屏幕上会留下改到一半的 DOM。

| 已经做完的 | 还没做的 |
| --- | --- |
| 列表前几个 \`li\` 已 \`appendChild\` | 后面的 \`li\` 仍是旧的或还没有 |
| 用户看见 \`123\` 变成 \`223\` 这种半截 | 点击要等递归返回才有机会 |

### 16 把栈帧换成链表

Fiber 从 **16.0** 就在，节点用指针串起来，循环可以记住做到哪一个。

\`\`\`js
// child / sibling / return 代替「函数还没返回」
// 暂停时只要留下当前这个节点
\`\`\`

### 16 有 Fiber，默认仍可能同步走完

并发作为稳定默认行为，要到 **18.0** 的 \`createRoot\`。

| 入口 | 循环 |
| --- | --- |
| 16/17 的 \`ReactDOM.render\` | 底层已是 Fiber，while 仍把树走完 |
| 卡颂文里的 \`unstable_createRoot\` | 18 这条入口的实验名 |
| \`createRoot\` | 可以按时间片让出 |

### Hooks 换的是状态放哪

**16.8** 把状态从 class 实例搬到 \`fiber.memoizedState\`，调和器仍是同一套 Fiber。

\`\`\`js
// class：实例上的 this.state
// 函数组件：fiber.memoizedState 指向 hooks 链表
\`\`\`

### 17 换的是外壳

事件委托、JSX 运行时、内部试验中的 Lane，都还跑在同一套 Fiber 上。

| 变化 | 落点 |
| --- | --- |
| 事件委托挂到根容器 | \`react-dom\` |
| JSX 新运行时 \`jsx\` / \`jsxs\` | \`react\` 包 |
| Lane 开始在内部试验 | 稳定默认仍要等 18 |

### 调度表的两列要分开读

「有多急」和「怎么把主线程还回去」在不同时期不是同一个字段。

| 时期 | 优先级 | 让出 |
| --- | --- | --- |
| Didact | 没有 | \`requestIdleCallback\` |
| 16 早期 | \`expirationTime\`，一个数字，越早越急 | 后来独立的 Scheduler |
| **≥18** | Lane，31 位可以并存 | \`MessageChannel\`，大约 5ms |

### 文件表当索引

打开仓库时按职责进文件，循环、向下、向上、改 DOM 不在同一个文件。

| 想找 | 文件 |
| --- | --- |
| 循环 | \`ReactFiberWorkLoop.js\` 里的 \`performUnitOfWork\` |
| 函数组件怎么执行 | \`ReactFiberBeginWork.js\` |
| DOM 怎么创建 | \`ReactFiberCompleteWork.js\` |
| DOM 怎么改 | \`ReactFiberCommitWork.js\` |
| Hooks | \`ReactFiberHooks.js\` |
| Lane | \`ReactFiberLane.js\` |

## 中级

### 16 起改成三层，中间不再交替

Scheduler 决定何时做，Reconciler 只在内存里打标，Renderer 在 commit 里改宿主。

\`\`\`js
// Scheduler：谁先做、做多久
// Reconciler：Placement / Update / Deletion
// 整棵树的 render 结束之后
// Renderer：按标记改 DOM
\`\`\`

### 调和器不绑定浏览器

\`react-reconciler\` 通过宿主配置驱动 \`react-dom\`，同一套循环还能驱动别的渲染器。

| 包 | 这一层做什么 |
| --- | --- |
| \`scheduler\` | 任务队列和时间片 |
| \`react-reconciler\` | Fiber、\`beginWork\`、\`completeWork\`、commit 编排 |
| \`react-dom\` | \`createRoot\`、DOM、事件、SSR |
| \`react\` | \`createElement\`、Hooks、\`use\`、Activity |

### 一次点击对上三层

按钮文字变掉，发生在渲染器动手的那一段，\`setState\` 那一行只是登记。

\`\`\`jsx
function Panel() {
  const [text, setText] = useState('旧')
  return <button onClick={() => setText('新')}>{text}</button>
}
\`\`\`

| 步骤 | 层 |
| --- | --- |
| \`setText\` 把更新登记给根 | Scheduler 稍后醒来 |
| 调和器给 Fiber 打标记 | 屏幕上的 current 先不动 |
| commit 改 DOM | 这时才看见「新」 |

### 大子树对上「链表 + 时间片」

16 的指针让循环有地方记住做到哪；18 起默认大约每 5ms 看一眼要不要让出。

\`\`\`js
// 15：调用栈要等整棵树返回
// 16：可以在节点之间停下，默认入口仍常走完
// 18：createRoot 下 shouldYield 为真就停
\`\`\`

### 双缓冲的指针挂在根上

\`current\` 指针在 FiberRoot 上，它指向 \`rootFiber\`，组件 fiber 上的 \`alternate\` 是成对的另一份。

\`\`\`js
// fiberRoot.current → 屏幕上的 rootFiber
// rootFiber.alternate → 正在算的那一棵
// mount 时就有一棵空的 current
\`\`\`

### Didact 对的是 16.8 的草图

教学实现里有 Fiber、可中断循环、函数组件和一个 \`useState\`。

| Didact 里有 | 版本表后两行才有 |
| --- | --- |
| \`child\` / \`sibling\` / 工作循环 | Lane |
| 一个 \`useState\` | 独立调度器的 5ms 时间片 |
| \`requestIdleCallback\` | Suspense、RSC |

### 本仓库锁在 19.2

Lane、work loop、Hooks 链表从 18 到 19.2 仍是这套骨架，页面入口是 \`createRoot\`。

\`\`\`js
// 读循环：ReactFiberWorkLoop.js
// 读 19 加了什么：08
// RSC 的包：react-server / react-client
\`\`\`

## 高级

### \`requestIdleCallback\` 不在主路径上

浏览器空闲回调在后台标签页里会变得极慢，官方用自己的调度包。

| 方案 | 结果 |
| --- | --- |
| \`requestIdleCallback\` | Didact 用来演示「可以让出」 |
| \`packages/scheduler\` | 主路径，\`MessageChannel\` 续跑 |
| 大约 5ms 的 \`frameYieldMs\` | 一帧 16.6ms 里留出布局和绘制 |

### \`expirationTime\` 是一个到期时刻

16 早期用一个数字表示「越早越急」，同一时刻挤不下两件都还要保留的更新。

\`\`\`js
// 一个数字：点击和 transition 挤在同一个到期时刻里
// 位掩码：两种更新各占几位，可以同时挂在根上
// 算法展开见 07，这里只认版本表那一行
\`\`\`

### Lane 用 31 位是因为按位运算的宽度

JavaScript 的按位运算落在 32 位有符号整数上，可用的是 31 位。

| 操作 | 在版本表里的角色 |
| --- | --- |
| 并存 | 点击和 transition 各占几位 |
| 合并 | 根上的 \`pendingLanes\` 收齐这一轮 |
| 挑一趟 | \`getNextLanes\` 取出要算的那几位 |

### 19 的新包仍接在同一套引擎上

Flight 的编解码在另外的包里，调和器继续用 Fiber 接客户端那一段。

| 包 | 架构位置 |
| --- | --- |
| \`react-server\` | 把服务端组件树编成 Flight |
| \`react-client\` | 解开 Flight，接成客户端组件的 fiber |
| \`react-server-dom-*\` | 和打包器约定模块 id、边界 |
| \`react-reconciler\` | 浏览器里的 Fiber 主路径 |

## 看完你应该能

- 用瓶颈表解释：算太久用时间切片，等太久用 Suspense。
- 指出 16 换上了 Fiber，并发的稳定入口要到 18 的 \`createRoot\`。
- 说出三层怎么分工：调度器决定何时做，调和器在内存里打标，渲染器在 commit 里改 DOM。
- 打开官方仓库时知道：循环、Hooks、Lane 各在哪个文件，RSC 在另外的包。
- 说明本仓库的 19.2 没有换掉 18 的 Fiber 和 Lane 骨架。
- 把 \`expirationTime\`、Lane、\`requestIdleCallback\`、Scheduler 按版本表的两列对上号。
`,C=`# 2. \`createElement\` 与递归 \`render\`

对应原文 **Step Zero–II**。[Build your own React](https://pomb.us/build-your-own-react/) 把这份迷你实现叫 **Didact**。这章先丢掉框架，用原生 DOM 把同一棵树画出来，再自己写 \`createElement\` 和第一次 \`render\`。

心智对应 **React ≤15**：一次递归走完整棵树，中途不能停。真实 15 还有 class、合成事件、批量更新，这一章只讲元素长什么样，以及这次递归为什么把主线程占满。术语：element 指元素对象，node 指真实 DOM。协调时怎么认 \`key\`，见 [09](./09-diff.md)。函数组件见 [05](./05-function-components-and-hooks.md)。

## 入门

### JSX 是一次函数调用的写法

尖括号在运行前被编译掉，页面上跑的是函数调用，返回值才是元素。

\`\`\`jsx
const element = <h1 title="foo">Hello</h1>
\`\`\`

### 经典运行时叫 \`createElement\`

17 之前默认走这一个函数，配置对象在中间，子节点跟在后面。

\`\`\`js
const element = React.createElement(
  'h1',
  { title: 'foo' },
  'Hello',
)
\`\`\`

### 返回值是一张普通纸条

\`type\` 说明这是什么，\`props\` 装参数和子节点，这一步不创建 DOM。

\`\`\`js
{
  type: 'h1',
  props: { title: 'foo', children: 'Hello' },
}
\`\`\`

### \`type\` 是字符串时表示宿主标签

宿主标签交给 \`document.createElement\` 的就是这个字符串，函数类型要等执行函数才有子元素。

| \`type\` | 这一章怎么处理 |
| --- | --- |
| \`'h1'\`、\`'div'\` | 建一个 DOM 元素 |
| 函数 | 留给 [05](./05-function-components-and-hooks.md) |
| 文本 | Didact 用 \`'TEXT_ELEMENT'\` 占位 |

### \`props\` 里放的是这一次的参数

属性名和 JSX 上写的名字对应，子节点也收进 \`props.children\`。

\`\`\`js
{
  title: 'foo',
  children: 'Hello',
}
\`\`\`

### \`key\` 和 \`ref\` 写在标签上

它们和普通属性一起出现在 JSX 里，运行时会被单独拿出来，用来认身份和指实例。

\`\`\`jsx
<li key={item.id} ref={itemRef} title="foo" />
\`\`\`

### 第一次 \`render\` 按纸条递归建 DOM

顺序是建节点、抄属性、处理每一个孩子、再挂到父节点上。

\`\`\`js
function render(element, container) {
  const dom = document.createElement(element.type)
  // 抄 props，递归 children，再 container.appendChild(dom)
}
\`\`\`

### 递归和改 DOM 绑在同一次调用里

孩子的 \`render\` 还没全部返回，父节点就已经准备 \`appendChild\`，调用栈不清空，浏览器插不进点击。

\`\`\`js
// 父帧还停在「第 i 个 child」
// 子帧再进入 render
// 最外层返回之前，这一段 JS 不结束
\`\`\`

## 初级

### 先手写 DOM，确认纸条和节点是两样东西

\`createElement\` 只产生对象，页面上的节点要等 \`document.createElement\` 和 \`appendChild\`。

\`\`\`js
const node = document.createElement(element.type)
node.title = element.props.title
const text = document.createTextNode('')
text.nodeValue = element.props.children
node.appendChild(text)
container.appendChild(node)
\`\`\`

### 文本单独走 \`createTextNode\`

教学实现把文本也收成一种元素，后面才能和标签共用同一套递归。

\`\`\`js
function createTextElement(text) {
  return {
    type: 'TEXT_ELEMENT',
    props: { nodeValue: text, children: [] },
  }
}
\`\`\`

### \`createElement\` 用剩余参数收集子节点

第三个参数开始都是孩子，字符串和数字再包成文本元素。

\`\`\`js
function createElement(type, props, ...children) {
  return {
    type,
    props: {
      ...props,
      children: children.map((child) =>
        typeof child === 'object' ? child : createTextElement(child),
      ),
    },
  }
}
\`\`\`

### 官方不会预先包一层文本元素

字符串和数字留在 \`props.children\` 里，协调时再决定要不要建成文本节点，没有孩子时也不会造空数组。

| | Didact | 官方 \`createElement\` |
| --- | --- | --- |
| 文本子节点 | 提前变成 \`TEXT_ELEMENT\` | 保持 string / number |
| 没有孩子 | \`children: []\` | 可以是 \`undefined\` |
| 目的 | 少写分支 | 少分配对象 |

### 一个孩子和多个孩子形状不同

经典运行时里，只有一个孩子时 \`props.children\` 就是它本身，多个孩子才是数组。

| JSX | \`props.children\` |
| --- | --- |
| \`<div />\` | \`undefined\` |
| \`<div>Hi</div>\` | \`'Hi'\` |
| \`<div><a /><b /></div>\` | \`[a 元素, b 元素]\` |
| \`<div>{false}</div>\` | \`false\` |

### 递归四步的顺序是固定的

先按 \`type\` 建节点，再抄除了 \`children\` 以外的属性，然后对每个孩子递归，最后 \`appendChild\`。

\`\`\`js
function render(element, container) {
  const dom =
    element.type === 'TEXT_ELEMENT'
      ? document.createTextNode('')
      : document.createElement(element.type)
  Object.keys(element.props)
    .filter((key) => key !== 'children')
    .forEach((name) => {
      dom[name] = element.props[name]
    })
  element.props.children.forEach((child) => render(child, dom))
  container.appendChild(dom)
}
\`\`\`

### 整棵树自底向上出现在文档里

孩子先挂到父 DOM 上，父 DOM 最后才挂到容器上，最外层函数返回时整棵已经在文档里。

\`\`\`jsx
const element = (
  <div id="foo">
    <a>bar</a>
    <b />
  </div>
)
// div 建节点 → 递归 a → 文本挂到 a → a 挂到 div
// → 递归 b → div 挂到 container
\`\`\`

### 告诉编译器用哪一个函数

教学文件用 pragma 把 \`<div>\` 指到自己的 \`createElement\`，今天的工程一般改编译选项。

\`\`\`js
/** @jsx Didact.createElement */
// 今天的 tsconfig / vite： "jsx": "react-jsx"
// 产物里不再出现这条 pragma
\`\`\`

## 中级

### 元素上有一个 \`$$typeof\` 标记

官方元素带 \`REACT_ELEMENT_TYPE\`，用来确认这是 React 元素，普通 JSON 伪造不了这个 Symbol。

\`\`\`js
const element = {
  $$typeof: REACT_ELEMENT_TYPE,
  type,
  key,
  ref,
  props,
}
\`\`\`

### \`key\` 从配置里提出来，不留在 \`props\` 里

协调靠元素自己的 \`key\` 字段认人，组件函数读到的参数里没有这份 key。

\`\`\`js
function createElement(type, config, ...children) {
  let key = null
  const props = {}
  if (config != null && config.key !== undefined) {
    key = '' + config.key
  }
  // props 里拷贝其余字段，不拷贝 key
  return { $$typeof: REACT_ELEMENT_TYPE, type, key, props }
}
\`\`\`

### 19 之前 \`ref\` 也从配置里提出来

函数组件那时接不到 \`props.ref\`，要包一层 \`forwardRef\`，提出来的 ref 记在元素的 \`ref\` 字段上。

| 时期 | \`ref\` 放哪 | 函数组件怎么读 |
| --- | --- | --- |
| ≤18 | 元素的 \`ref\` 字段 | \`forwardRef\` 的第二个参数 |
| **≥19** | 函数组件看 \`props.ref\` | 直接当普通参数 |

### \`_owner\` 记下是谁创建了这个元素

开发构建用它指向创建者，警告里才能说出 key 该写在哪一个组件。

\`\`\`js
element._owner = ReactCurrentOwner.current
// 生产路径可以不带这份调试信息
\`\`\`

### 开发环境会冻住元素

元素创建之后被冻结，后面改 \`props\` 会在开发构建里暴露出来。

\`\`\`js
if (__DEV__) {
  Object.freeze(element)
  Object.freeze(element.props)
}
\`\`\`

### 新 JSX 运行时的函数名是 \`jsx\` 和 \`jsxs\`

子节点在编译期就能数清、并且多于一个时用 \`jsxs\`，运行时知道 \`children\` 已经是数组。

\`\`\`js
// 经典：React.createElement('h1', { title: 'foo' }, 'Hello')
// 一个子节点：jsx('h1', { title: 'foo', children: 'Hello' })
// 多个静态子节点：jsxs('div', { children: [a, b] })
\`\`\`

### \`jsxDEV\` 多带源码位置

开发构建用它把文件名和行号放进元素，key 警告才能指回 JSX。

| 函数 | 何时出现在产物里 |
| --- | --- |
| \`jsx\` | 生产，单个子节点或运行时还要整理的 children |
| \`jsxs\` | 生产，编译器已经数清的多个静态子节点 |
| \`jsxDEV\` | 开发，多 \`_owner\`、source、self |

### 空节点不会变成 Fiber

\`null\`、\`undefined\`、布尔值可以出现在 \`children\` 里，协调时跳过，不建节点。

\`\`\`jsx
<div>
  {false}
  {null}
  {count > 0 && <span>{count}</span>}
</div>
\`\`\`

### 15 的两层是交替做的

调和器找出一个节点的变化，渲染器立刻碰宿主，再回到调和器处理下一个孩子。

\`\`\`js
// ReactCompositeComponent：调用 render，再递归孩子
// ReactDOMComponent：createElement，再递归孩子，再插入
// 父组件的这次调用要等所有孩子返回
\`\`\`

### 调用栈上的局部变量就是工作现场

循环走到第几个孩子、父 DOM 是谁，都放在这一帧里，函数不返回，外面的代码读不到这些变量。

\`\`\`js
function render(element, container) {
  const dom = document.createElement(element.type)
  const children = element.props.children
  for (let i = 0; i < children.length; i++) {
    render(children[i], dom)
    // i 还停在这一帧上，点击处理函数进不了这条栈
  }
  container.appendChild(dom)
}
\`\`\`

### 主线程要等最外层返回

浏览器里 JS 和布局、绘制、输入处理共用一条主线程，这段递归不结束，点击就排不上。

| 递归进行中 | 要等返回之后 |
| --- | --- |
| 调用栈停在某一层 \`render\` | 布局和绘制 |
| 已经 \`appendChild\` 的节点留在文档里 | 点击、输入、动画帧 |

### 树一深，栈也深

每一层组件一次调用，深度跟着组件嵌套走，工作现场堆在调用栈上，而不是堆上的一个可以改指的节点。

\`\`\`js
// App → Page → List → Item → span
// 五层 return 之前，五帧都还在
\`\`\`

## 高级

### \`type\` 除了字符串和函数，还有一组内置对象

协调器靠 \`$$typeof\` 或类型本身区分片段、上下文、懒加载和传送门，这一章的 \`render\` 只认字符串。

| \`type\` | 角色 |
| --- | --- |
| 字符串 | 宿主标签 |
| 函数 / class | 组件，要再执行或再 \`render\` |
| \`Fragment\` | 不产生 DOM，只把孩子交上去 |
| Provider / Consumer | 上下文 |
| \`memo\` / \`lazy\` / \`forwardRef\` | 包在组件外的一层类型 |
| Portal | 孩子渲染到别的 DOM 父节点 |

### \`cloneElement\` 沿用原来的 \`type\`

它拷贝旧元素，盖上一层新的 props，可以另给 \`key\` 和 \`ref\`。

\`\`\`js
const next = React.cloneElement(element, { title: 'bar' })
// next.type === element.type
// next.props.title === 'bar'
// next.key 默认沿用 element.key
\`\`\`

### \`isValidElement\` 看的是 \`$$typeof\`

普通对象即使有 \`type\` 和 \`props\`，缺少这个标记也不会被当成元素。

\`\`\`js
function isValidElement(object) {
  return (
    typeof object === 'object' &&
    object !== null &&
    object.$$typeof === REACT_ELEMENT_TYPE
  )
}
\`\`\`

### Fragment 自己没有宿主节点

短语法编译成 \`Fragment\`，多个孩子需要 key 时要写 \`Fragment\` 这个类型，因为短语法写不上 key。

\`\`\`jsx
<React.Fragment key={item.id}>
  <dt>{item.term}</dt>
  <dd>{item.desc}</dd>
</React.Fragment>
\`\`\`

### 数组孩子会被打平

\`props.children\` 里再套一层数组时，官方在协调前把它们展平，Didact 的 \`forEach\` 没有做这一步。

\`\`\`jsx
<div>{[<a key="a" />, [<b key="b" />]]}</div>
// 协调看到的同级是 a 和 b
\`\`\`

### \`React.Children\` 是读元素的工具

它遍历 \`props.children\` 的各种形状，不负责建 Fiber，也不负责改 DOM。

| 方法 | 做什么 |
| --- | --- |
| \`map\` / \`forEach\` | 按孩子遍历，单个孩子和数组都走 |
| \`count\` | 数有几个孩子 |
| \`only\` | 要求正好一个元素，否则抛错 |
| \`toArray\` | 收成数组并给隐式 key |

### \`dangerouslySetInnerHTML\` 占用孩子的位置

这个属性让宿主节点直接写 \`innerHTML\`，同一节点上再写子元素会和它冲突。

\`\`\`js
{
  type: 'div',
  props: { dangerouslySetInnerHTML: { __html: '<b>hi</b>' } },
}
\`\`\`

### 教学赋值和 \`react-dom\` 的属性配置不是同一条路

Didact 把属性名直接写到 DOM 上，官方按属性配置处理 \`className\`、\`style\`、事件名。

| 属性 | Didact 这一章 | \`react-dom\` |
| --- | --- | --- |
| \`className\` | 赋到节点上 | 写成 DOM 的 \`class\` |
| \`style\` | 整个对象赋上去 | 按字段写 CSS |
| \`onClick\` | 若直接赋值，只是一个函数属性 | 走事件系统，见 [04](./04-commit-and-reconciliation.md) |

### 15 的 \`shouldComponentUpdate\` 只能少走一棵子树

返回 false 时这棵子树不再递归进去，其余兄弟和祖先的这次递归仍然要在同一次调用里走完。

\`\`\`js
if (shouldUpdate) {
  // 仍然是同步递归进孩子
  this._reconcileChildren(nextElement)
}
\`\`\`

### 同一事件里的多次更新收成一次递归

15 用事务把这一次事件里的 \`setState\` 收成一次从根开始的递归，递归开始之后仍然要走完才把主线程还回去。队列本身见 [10](./10-state-update.md)。

\`\`\`js
// 事件里 setState、setState
// 事务结束时 flush 一次
// flush 内部仍是 mount / update 的同步递归
\`\`\`

### 停不下来是因为现场在栈上，而且宿主已经被动过

要把「做到第 i 个孩子」留下来，就得把现场从调用栈搬到堆上的节点；已经 \`appendChild\` 的半截还得从这次递归里挪走。下一章做第一件事，见 [03](./03-concurrent-and-fibers.md)。

| 障碍 | 结果 |
| --- | --- |
| 局部变量在未返回的帧上 | 外面无法从「第 i 个孩子」接着做 |
| 递归过程中已经改 DOM | 即使硬停，屏幕上也是半截树 |
| 主线程被这一段占住 | 点击要等最外层 \`render\` 返回 |

## 看完你应该能

- 把一段 JSX 说成 \`createElement\` 或 \`jsx\` / \`jsxs\` 调用，并写出元素上的 \`type\`、\`props\`、\`key\`、\`ref\`。
- 用手写 DOM 的四步复述第一次渲染：建节点、抄属性、递归子节点、\`appendChild\`。
- 说明元素是普通对象，DOM 是 \`render\` 造出来的另一样东西。
- 说出同步递归为什么会占住主线程：现场在调用栈上，15 还边走边改宿主。
- 区分一个孩子、多个孩子、\`null\` / 布尔这些 \`children\` 形状，以及 \`$$typeof\` 是用来认元素的。
`,w=`# 3. 可中断循环与 Fiber

对应原文 **Step III–IV**。上一章的 \`render\` 一旦递归进去，就要走到叶子才返回。这一章把那次递归改成「每次只做一个 Fiber，做完可以把主线程还给浏览器」。

真实世界：**Fiber 数据结构和可中断循环是 16.0 引入的**。对外可用的并发 API（\`createRoot\`、\`startTransition\`）是 **18.0**。Didact 用 \`requestIdleCallback\` 演示「可以让出」。官方主路径用 \`scheduler\` 包。双缓冲和 commit 见 [04](./04-commit-and-reconciliation.md)。Lane 见 [07](./07-react-18-source.md)。

## 入门

### 递归把「下一层是谁」留在调用栈里

父函数不返回，循环变量就还停在那一帧，外面的点击进不来。

\`\`\`js
function render(element, container) {
  element.props.children.forEach((child) => render(child, dom))
}
\`\`\`

### Fiber 把这一帧搬到堆上的一个对象

节点用指针写明第一个孩子、下一个兄弟和父节点，暂停时只要记住当前指着谁。

\`\`\`js
const fiber = {
  child: null,
  sibling: null,
  return: null,
}
\`\`\`

### 循环每次只处理一个节点

\`nextUnitOfWork\` 指向当前便签，做完把它改成下一个节点，时间不够就退出循环。

\`\`\`js
function workLoop(deadline) {
  let shouldYield = false
  while (nextUnitOfWork && !shouldYield) {
    nextUnitOfWork = performUnitOfWork(nextUnitOfWork)
    shouldYield = deadline.timeRemaining() < 1
  }
  requestIdleCallback(workLoop)
}
\`\`\`

### \`requestIdleCallback\` 只负责演示「可以让出」

它表示浏览器觉得闲了再叫你，并带一个 \`deadline\`。官方用独立的 \`scheduler\` 包做同一件事。

| | Didact | 官方主路径 |
| --- | --- | --- |
| 何时再进来 | \`requestIdleCallback\` | \`scheduler\` 包 |
| 16/17 常见入口 | 教学循环会问剩余时间 | 更接近一口气做完的 \`while\` |
| 默认按时间片让出 | 演示里就有 | **18** 的并发入口 |

### 三条指针决定下一个是谁

有孩子就去孩子，没有就去兄弟，再没有就回到父节点找父节点的兄弟。

| Didact | 真实源码 | 含义 |
| --- | --- | --- |
| \`child\` | \`child\` | 第一个子 fiber |
| \`sibling\` | \`sibling\` | 下一个兄弟 |
| \`parent\` | **\`return\`** | 父节点 |

### 父指针叫 \`return\`，是在模拟调用栈返回

子树做完 \`completeWork\` 之后，下一个要回去的节点就是父节点。

\`\`\`js
// 递：进入 child
// 归：没有 child、没有 sibling，就 return 到父节点
\`\`\`

## 初级

### \`render\` 这一章只创建根上的工作单元

真正建子节点发生在后面的 \`performUnitOfWork\`，根上的 \`props.children\` 放着整棵元素。

\`\`\`js
function render(element, container) {
  nextUnitOfWork = {
    dom: container,
    props: { children: [element] },
  }
}
\`\`\`

### 每个单元做三件小事

准备这一节点的 DOM，为它的 children 创建 fiber，再返回下一个要处理的 fiber。

| 步骤 | 结果 |
| --- | --- |
| 准备 DOM | 先记在 \`fiber.dom\`，真实宿主字段叫 \`stateNode\` |
| 建子 fiber | 第一个放 \`child\`，其余用 \`sibling\` 串起来 |
| 返回下一个 | 循环把它写成新的 \`nextUnitOfWork\` |

### 深度优先的找法就这一段

走到没有孩子也没有兄弟时，沿着父指针往上，直到根也没有兄弟。

\`\`\`jsx
// div → h1 → p → a → h2
<div>
  <h1>
    <p />
    <a />
  </h1>
  <h2 />
</div>
\`\`\`

\`\`\`js
if (fiber.child) return fiber.child
let nextFiber = fiber
while (nextFiber) {
  if (nextFiber.sibling) return nextFiber.sibling
  nextFiber = nextFiber.parent
}
\`\`\`

### 子节点按顺序串成链表

下标 0 挂在 \`fiber.child\` 上，后面的挂在前一个的 \`sibling\` 上。

\`\`\`js
if (index === 0) fiber.child = newFiber
else prevSibling.sibling = newFiber
prevSibling = newFiber
\`\`\`

### Fiber 同时是三样东西

读 \`ReactFiber.js\` 时按架构、静态数据、这一次的工作来分，字段就不会堆成一团。

| 含义 | 是什么 | 典型字段 |
| --- | --- | --- |
| **架构** | 16 的调和器，相对 15 的 stack | \`return\` / \`child\` / \`sibling\` |
| **静态数据** | 这个节点对应哪个元素 | \`tag\`、\`key\`、\`type\`、\`stateNode\` |
| **动态工作** | 这一次更新要干什么 | \`memoizedState\`、\`flags\`、\`lanes\` |

### \`alternate\` 指向另一棵树上的自己

同一逻辑节点有两份对象，一份对屏幕，一份对这一轮正在算的树，交换规则见 [04](./04-commit-and-reconciliation.md)。

\`\`\`js
fiber.alternate = otherFiber
otherFiber.alternate = fiber
\`\`\`

### JavaScript 没有纤程，链表就是栈帧

官方没有用 Generator 实现 work loop，因为要暂停的是整棵树的遍历，而不是某一个函数内部的 \`yield\`。

| 做法 | 暂停时留下什么 |
| --- | --- |
| Generator | 一个函数自己的中间状态 |
| Fiber 链表 | 当前节点，外加 \`child\` / \`sibling\` / \`return\` |
| 调用栈 | 要等所有帧返回，留不下「下一个节点」 |

### 这一章若立刻 \`appendChild\`，让出就会露出半截

DOM 先放在节点上，挂到文档里要等整轮算完，否则停在 \`h1\` 和 \`h2\` 之间时用户看得到半棵树。

\`\`\`js
// performUnitOfWork 里如果 appendChild
// shouldYield 为真时，文档上已经有前半棵
\`\`\`

## 中级

### 你写的组件树就是这条深度优先路线

函数组件自己可以没有 DOM，它的 fiber 仍占一个单元，用来执行函数、再给子节点建 fiber。

\`\`\`jsx
function Page() {
  return (
    <div>
      <h1>标题</h1>
      <h2>副标题</h2>
    </div>
  )
}
\`\`\`

| 顺序 | 节点 |
| --- | --- |
| 1 | \`Page\` 的 fiber |
| 2 | \`div\` |
| 3 | \`h1\` |
| 4 | \`h2\` |
| 5 | 回到 \`div\`，再回到 \`Page\` |

### 让出点在两个单元之间

循环在进入下一个 \`performUnitOfWork\` 之前看时间，一个单元一旦开始，就要把它做完。

\`\`\`js
while (nextUnitOfWork && !shouldYield) {
  nextUnitOfWork = performUnitOfWork(nextUnitOfWork)
  shouldYield = deadline.timeRemaining() < 1
}
\`\`\`

### 很大的一个组件函数仍然会占满一片时间

\`beginWork\` 调用你的函数时不再回头看 \`shouldYield\`，函数自己跑了很久，这一片就会超过大约 5ms。

| 能切开的 | 切不开的 |
| --- | --- |
| 兄弟 fiber 之间 | 同一次函数执行的内部 |
| 父节点和子节点之间 | 一个超大 \`render\` 里的纯计算 |

### 宿主实例放在 \`stateNode\`

Didact 写 \`fiber.dom\`。官方只有宿主节点把 DOM 放在 \`stateNode\`，函数组件这份是空的。

\`\`\`js
hostFiber.stateNode = document.createElement(hostFiber.type)
functionFiber.stateNode // 函数组件没有 DOM
\`\`\`

### \`tag\` 用数字区分种类

这样循环里不用每次 \`typeof type === 'function'\`，函数组件、class、宿主、Fragment 各有一个 tag。

| tag 角色 | 这一单元做什么 |
| --- | --- |
| 函数组件 | 执行函数，孩子来自返回值 |
| class | 走实例和 \`render\` |
| 宿主 | 准备或复用 DOM |
| Fragment | 只连接孩子，自己没有 DOM |
| 根 | \`props.children\` 是整棵要渲染的元素 |

### \`pendingProps\` 是这一轮拿来算的 props

元素上的 props 先写到这里，这一轮算完再抄进 \`memoizedProps\`，上一轮已经提交的值留在 current 那份上。

\`\`\`js
workInProgress.pendingProps = nextElement.props
// 这一轮结束：
workInProgress.memoizedProps = workInProgress.pendingProps
\`\`\`

### \`memoizedState\` 和 \`updateQueue\` 只是节点上的槽

函数组件的 hooks 链表头放在 \`memoizedState\`，待处理更新放在 \`updateQueue\` 或 hook 自己的队列里，算法见 [05](./05-function-components-and-hooks.md) 和 [10](./10-state-update.md)。

| 字段 | 这一章要记住的 |
| --- | --- |
| \`memoizedState\` | 这个 fiber 记住的状态，函数组件上是 hook 链表头 |
| \`updateQueue\` | 这个 fiber 还没算完的更新 |
| \`flags\` | 这一轮打算对宿主或 effect 做什么 |
| \`lanes\` | 这个节点上还挂着哪些优先级 |

### 向下和向上在官方被拆开

\`performUnitOfWork\` 先 \`beginWork\`，没有子节点再走 \`completeWork\`。Didact 把创建 DOM 放在向下的阶段，官方多在向上时创建宿主。

\`\`\`js
function performUnitOfWork(unitOfWork) {
  const next = beginWork(current, unitOfWork, renderLanes)
  if (next === null) completeUnitOfWork(unitOfWork)
  else workInProgress = next
}
\`\`\`

## 高级

### 节点上和「这是谁」有关的字段

\`elementType\` 记下元素上写的类型，用来和下一轮元素对身份；\`type\` 是真正拿来执行或创建实例的那个。

| 字段 | 存什么 |
| --- | --- |
| \`tag\` | 种类的数字 |
| \`key\` | 同级里的身份，可以是 \`null\` |
| \`elementType\` | 元素上的 \`type\` |
| \`type\` | 解析之后用来渲染的类型 |
| \`index\` | 在兄弟里的位置，列表移动时会用到 |

### 节点上和树有关的字段

\`index\` 配合同级链表，\`ref\` 指向要在 commit 里填写的那份引用。

\`\`\`js
const fiber = {
  return: parentFiber,
  child: firstChild,
  sibling: nextSibling,
  index: 0,
  ref: null,
}
\`\`\`

### 节点上和这一轮工作有关的字段

\`flags\` 是这一节点自己的标记，\`subtreeFlags\` 是子树里有没有标记，\`deletions\` 收集要删的子 fiber。

| 字段 | 存什么 |
| --- | --- |
| \`pendingProps\` / \`memoizedProps\` | 这一轮的 props / 上一轮算完的 props |
| \`memoizedState\` | 状态或 hook 链表头 |
| \`updateQueue\` | 更新队列或 effect 队列 |
| \`dependencies\` | 这个节点依赖的 context |
| \`flags\` / \`subtreeFlags\` | 自己的标记 / 子树冒泡上来的标记 |
| \`deletions\` | 要删除的子 fiber |
| \`lanes\` / \`childLanes\` | 自己的优先级 / 子树里还挂着的优先级 |
| \`alternate\` | 另一棵树上的配对节点 |

### \`mode\` 记下这棵子树允许哪些行为

并发根上的节点会带上并发模式，Strict Mode 还会带上和 effect 有关的模式位，根的种类见 [07](./07-react-18-source.md)。

| mode | 表示 |
| --- | --- |
| 并发模式 | 这棵子树可以走可让出的循环 |
| 严格 effect | 开发环境用来把 effect 多走一遍 |
| 无模式 | 不启用这些额外行为 |

### 开发字段不参与提交

\`_debugOwner\` 一类字段只在开发构建里帮助警告和 DevTools 找到是谁渲染了这个节点。

\`\`\`js
fiber._debugOwner = currentlyRenderingFiber
// 生产构建可以没有这些字段
\`\`\`

### 官方的让出看 \`shouldYield\`

\`workLoopConcurrent\` 在每个单元之间问调度器，\`workLoopSync\` 不问，过期或必须同步的更新走 sync。

\`\`\`js
function workLoopConcurrent() {
  while (workInProgress !== null && !shouldYield()) {
    performUnitOfWork(workInProgress)
  }
}
\`\`\`

| 循环 | 何时使用 |
| --- | --- |
| \`workLoopSync\` | 同步优先级，或已经过期、必须做完的这一趟 |
| \`workLoopConcurrent\` | 并发根上还可以让出的这一趟 |

### 时间片到了就把当前 fiber 留在模块变量里

\`workInProgress\` 仍指向下一个还没做的节点，调度器以后再调用同一个回调，循环从它接着走。

\`\`\`js
// shouldYield() 为真
// workInProgress 停在 h2
// 回调返回，主线程去处理点击
// 下一次从 h2 进入 performUnitOfWork
\`\`\`

### 更高优先级到来时，这一轮草稿纸作废

当前 \`workInProgress\` 整棵丢掉，从根按新的优先级再走，屏幕上的 current 树不动。怎么挑选优先级见 [07](./07-react-18-source.md)。

| 发生的事 | 留下的 |
| --- | --- |
| 低优先级算到一半 | WIP 丢掉 |
| 点击先做完并 commit | current 换成点击的结果 |
| 低优先级的更新对象 | 还在队列里，稍后重算 |

### 调和器通过宿主配置碰 DOM

\`react-reconciler\` 不直接写 \`document\`，创建、插入、改属性都调用渲染器注入的那组函数，浏览器里由 \`react-dom\` 提供。

| 配置里的一类操作 | 浏览器渲染器 |
| --- | --- |
| 创建实例 | \`document.createElement\` / \`createTextNode\` |
| 插入、移动、删除 | DOM 的 append、insert、remove |
| 写属性 | 按 DOM 属性配置 |

### 恢复时不靠调用栈，靠根上记下的指针

中断之后栈是空的，下一片时间只读取还没做完的那个 fiber，沿着它的 \`child\` 或 \`completeWork\` 的归路继续。

\`\`\`js
// 模块级：workInProgress
// 根上：这一轮的 FiberRoot、renderLanes
// 节点上：child / sibling / return 已经在上一片写好
\`\`\`

## 看完你应该能

- 用「下一个单元在堆上」解释为什么 Fiber 能在中途停，递归调用栈不行。
- 对着一棵小 JSX 说出遍历顺序：先 child，再 sibling，最后 return 到父节点。
- 分清 Fiber 的三层：架构上的链表、元素的静态数据、这一次更新的工作。
- 指出 \`stateNode\`、\`pendingProps\`、\`memoizedProps\`、\`memoizedState\`、\`updateQueue\`、\`flags\`、\`lanes\`、\`alternate\` 各存什么。
- 说明让出发生在两个单元之间，一个特别大的组件函数仍会占满当前这片时间。
- 说明 16 带来了结构和循环，默认时间片要到 18 的并发入口。
`,T=`# 4. Render / Commit 与调和

对应原文 **Step V–VI**。三件设计从这里定型，一直用到 React 19：

1. **Render 阶段**只建 fiber 树，可被打断
2. **Commit 阶段**一次性改 DOM，不能打断
3. 下一轮 render 拿上一轮 commit 完的树做 diff（调和）

同级怎么按 \`key\` 匹配，见 [09](./09-diff.md)。更新怎么进队列，见 [10](./10-state-update.md)。调度器何时调用这三步，见 [07](./07-react-18-source.md)。

## 入门

### Render 只在草稿纸上改

\`wipRoot\` 是这一轮的根，\`nextUnitOfWork\` 变成空才说明算完，然后才 \`commitRoot()\`。

\`\`\`js
function workLoop(deadline) {
  let shouldYield = false
  while (nextUnitOfWork && !shouldYield) {
    nextUnitOfWork = performUnitOfWork(nextUnitOfWork)
    shouldYield = deadline.timeRemaining() < 1
  }
  if (!nextUnitOfWork && wipRoot) commitRoot()
  requestIdleCallback(workLoop)
}
\`\`\`

### 屏幕上那棵叫 current

\`currentRoot\` 指向已经提交过的树，算到一半停下来时，页面仍是这一棵。

\`\`\`js
// currentRoot：用户看见的
// wipRoot：这一轮正在算的
// 让出时不调用 commitRoot
\`\`\`

### 开始一轮时，新根指着旧根

\`alternate\` 把两棵树的对应节点连起来，第一次挂载时旧根还是空的。

\`\`\`js
function render(element, container) {
  wipRoot = {
    dom: container,
    props: { children: [element] },
    alternate: currentRoot,
  }
  deletions = []
  nextUnitOfWork = wipRoot
}
\`\`\`

### \`performUnitOfWork\` 里不再 \`appendChild\`

这一阶段只准备 DOM 对象并建子 fiber，文档结构要等 commit。

| 阶段 | 碰文档吗 |
| --- | --- |
| render | 不插入、不删 |
| commit | \`appendChild\`、改属性、\`removeChild\` |

### Commit 从这一轮的根走一遍

先处理删除，再从 \`wipRoot.child\` 往下把标记落到 DOM 上，最后把 current 指针换过来。

\`\`\`js
function commitRoot() {
  deletions.forEach(commitWork)
  commitWork(wipRoot.child)
  currentRoot = wipRoot
  wipRoot = null
}
\`\`\`

## 初级

### 双缓冲是两棵结构相同的 Fiber 树

每个逻辑节点最多两份对象，一份在 current，一份在 workInProgress，用 \`alternate\` 互指。

\`\`\`js
currentFiber.alternate = workInProgressFiber
workInProgressFiber.alternate = currentFiber
\`\`\`

### 提交成功才交换根指针

\`FiberRoot.current\` 从旧的 rootFiber 改指到刚算完的那一棵，下一轮再把旧的那份当成草稿纸复用。

| 时机 | \`FiberRoot.current\` |
| --- | --- |
| render 进行中 | 仍指着屏幕上那棵 |
| commit 完成 | 指着刚才的 workInProgress |
| 这一轮被打断 | 不交换，屏幕保持上一次 commit |

### Mount 时根上已经有一棵空的 current

所以第一次进入子节点也可以走「更新」那条打标逻辑，而不是给每一个新节点各插一次。

\`\`\`js
// FiberRoot 创建时：
// current = 一棵空的 HostRoot fiber
// 它的 alternate 留给第一次 render
\`\`\`

### 「递」是 \`beginWork\`

它创建或复用子 fiber，返回值是下一个要进入的 child，没有 child 就改为向上。

\`\`\`js
// beginWork（递）
//   按 tag 更新这一节点
//   reconcileChildren
//   返回 workInProgress.child
\`\`\`

### 「归」是 \`completeWork\`

宿主节点在这时创建 \`stateNode\`，把已经完成的子孙 DOM 接到自己身上，再把子树标记冒泡上去。

\`\`\`js
// 没有 child → completeWork（归）
// Host：创建 DOM，appendAllChildren
// 然后找 sibling；没有就 return 到父节点
\`\`\`

### 归到根时，内存里有一棵离屏 DOM

首屏 commit 往往只把这棵已经接好的树插进容器一次。

| 阶段 | DOM 在哪 |
| --- | --- |
| \`completeWork\` | 父子 DOM 在内存里接好，还没进容器 |
| 根上的那一次插入 | 整棵放进 \`container\` |
| 用户看见 | 这一次插入之后 |

### 同位置、同 \`type\` 就复用 DOM

Didact 的 \`reconcileChildren\` 一边走新元素，一边走旧 fiber 链表，官方的 \`key\` 匹配在 [09](./09-diff.md)。

| 条件 | 动作 | 标记 |
| --- | --- | --- |
| 两边都有，且 \`type\` 相同 | 复用 \`oldFiber.dom\`，换新 props | \`UPDATE\` |
| 有新元素，对不上 type 或没有旧节点 | 新建 fiber | \`PLACEMENT\` |
| 有旧 fiber，对不上或没有新元素 | 旧节点要删 | \`DELETION\` |

\`\`\`js
const sameType = oldFiber && element && element.type === oldFiber.type
if (sameType) {
  newFiber = {
    type: oldFiber.type,
    props: element.props,
    dom: oldFiber.dom,
    alternate: oldFiber,
    effectTag: 'UPDATE',
  }
}
\`\`\`

### 删除标记打在旧 fiber 上

新树上没有这些节点，所以另存在 \`deletions\` 里，commit 一开始就处理。

\`\`\`js
// 旧 fiber.effectTag = 'DELETION'
// deletions.push(oldFiber)
// commitRoot 里先 commitWork(deletions)
\`\`\`

## 中级

### 全局四个名字对上 16 的主路径

教学用模块级变量，真实的根对象是 \`FiberRoot\`，上面还有优先级和调度回调，那部分见 [07](./07-react-18-source.md)。

| Didact | 源码里对应的角色 |
| --- | --- |
| \`nextUnitOfWork\` | 当前这个 \`workInProgress\` |
| \`currentRoot\` | \`FiberRoot.current\` |
| \`wipRoot\` | 这一轮的 rootFiber，即 current 的 \`alternate\` |
| \`deletions\` | 父 fiber 上的 \`deletions\` |

### \`createWorkInProgress\` 优先复用 alternate 那块内存

下一轮把上一轮的 current 当成底稿，改 \`pendingProps\` 和指针，而不是每次都 \`new\` 一棵全新的树。

\`\`\`js
function createWorkInProgress(current, pendingProps) {
  let workInProgress = current.alternate
  if (workInProgress === null) {
    workInProgress = createFiber(current.tag, pendingProps, current.key)
    workInProgress.alternate = current
    current.alternate = workInProgress
  } else {
    workInProgress.pendingProps = pendingProps
    workInProgress.flags = NoFlags
  }
  return workInProgress
}
\`\`\`

### \`beginWork\` 用 current 区分第一次和更新

\`current === null\` 表示这个节点是新上来的，否则拿 \`memoizedProps\` 和 \`pendingProps\` 比较。短路复用子树见 [06](./06-map-to-real-source.md)。

\`\`\`js
function beginWork(current, workInProgress, renderLanes) {
  if (current !== null) {
    // 更新：可能复用子 fiber
  }
  // 按 workInProgress.tag 进入对应的 update
  // 最后 reconcileChildren
}
\`\`\`

### \`reconcileChildren\` 选择打不打标记

\`mountChildFibers\` 和 \`reconcileChildFibers\` 是同一套实现，差别是要不要记录副作用。

| 函数 | 何时 | \`Placement\` |
| --- | --- | --- |
| \`mountChildFibers\` | 这个节点还没有 current | 不打，避免每个节点插入一次 |
| \`reconcileChildFibers\` | 更新 | 该插入、该删除才打 |

### \`completeWork\` 对宿主调用 \`appendAllChildren\`

孩子的 DOM 接到当前宿主上，函数组件多数 tag 没有实例可建，直接返回。

\`\`\`js
// HostComponent：
//   stateNode = createInstance(...)
//   appendAllChildren(stateNode, workInProgress)
//   冒泡 subtreeFlags
\`\`\`

### Commit 拆成 mutation、layout、passive

标记在 render 里打好，commit 按这个顺序落到宿主和 effect 上，中间不让出。

| 子阶段 | 做什么 |
| --- | --- |
| before mutation | DOM 还是旧的，读快照；为 passive 登记回调 |
| **mutation** | \`Placement\` / \`Update\` / \`Deletion\`，卸旧 ref |
| **layout** | DOM 已是新的、还没绘制：\`useLayoutEffect\`、\`componentDidMount\` / \`Update\`、新 ref |
| **passive** | 绘制之后：\`useEffect\` 的销毁和创建 |

### 三个子阶段对应你写过的 API

\`useLayoutEffect\` 能读到新布局，是因为它在绘制前；\`useEffect\` 不挡这次绘制，是因为它在 passive。

\`\`\`jsx
useLayoutEffect(() => {
  // mutation 之后、浏览器绘制之前
})
useEffect(() => {
  // 绘制之后
})
\`\`\`

### 16/17 用 effect 链表走有标记的节点

归的过程中把带副作用的 fiber 串成 \`firstEffect\` 到 \`lastEffect\`，commit 只走这条链。

\`\`\`js
// completeUnitOfWork：
// fiber.nextEffect = ...
// root.firstEffect → ... → root.lastEffect
\`\`\`

### 18 起用 \`subtreeFlags\` 跳过干净子树

父节点看见子树标记是 0，就不再走进去，Didact 每次 commit 都走完整棵树。

| 时期 | commit 怎么找要改的节点 |
| --- | --- |
| 16/17 | \`effectList\`：\`firstEffect\` / \`nextEffect\` |
| **≥18** | 从根递归，\`subtreeFlags === 0\` 的枝跳过 |
| Didact | 每次都 \`commitWork(child)\` 和 \`commitWork(sibling)\` |

## 高级

### \`flags\` 是位，一个节点可以同时带着几种标记

教学代码用一个字符串 \`effectTag\`。官方把插入、更新、删除、effect 收成位运算。

| 标记 | 含义 |
| --- | --- |
| \`Placement\` | 插入，移动也走它 |
| \`Update\` | 同一个节点改 props 或文本 |
| \`ChildDeletion\` | 这个父节点的 \`deletions\` 里有东西 |
| \`Ref\` | ref 要接上或卸下 |
| \`Snapshot\` | \`getSnapshotBeforeUpdate\` |
| \`Passive\` | 有 \`useEffect\` |
| \`Layout\` 一类的位 | 有 \`useLayoutEffect\` |
| \`Hydrating\` | 这段在对接已有 DOM |

### mutation 阶段按标记改宿主

插入、更新属性、删除都在这里，做完之后 DOM 已经是新树的形状。

\`\`\`js
function commitMutationEffects(fiber) {
  if (fiber.subtreeFlags !== NoFlags || fiber.flags !== NoFlags) {
    // 先递归孩子
    // 再按 flags 处理自己的 Placement / Update
    // ChildDeletion 则走 deletions
  }
}
\`\`\`

### layout 阶段在绘制前跑

\`useLayoutEffect\` 的创建函数、class 的 \`componentDidMount\` / \`componentDidUpdate\`、把新 ref 赋上去，都发生在浏览器把这一帧画出来之前。

| 调用 | 时机 |
| --- | --- |
| \`useLayoutEffect\` 的 destroy / create | layout |
| \`useEffect\` 的 destroy / create | passive |
| ref 对象的 \`.current = dom\` | layout，旧 ref 在 mutation 里清掉 |

### passive 被排到绘制之后

before mutation 里用调度器登记 \`flushPassiveEffects\`，这一次 commit 的 layout 结束、浏览器画完，回调里才执行 \`useEffect\`。

\`\`\`js
// commitBeforeMutationEffects：scheduleCallback(flushPassiveEffects)
// commitLayoutEffects：useLayoutEffect
// 浏览器绘制
// flushPassiveEffects：useEffect
\`\`\`

### 删除要找到有 DOM 的父节点，再找到有 DOM 的子孙

函数组件自己没有 \`stateNode\`，commit 向上找到宿主父节点，向下找到真正的宿主孩子再 \`removeChild\`。

\`\`\`js
function commitDeletion(fiber, domParent) {
  if (fiber.dom) domParent.removeChild(fiber.dom)
  else commitDeletion(fiber.child, domParent)
}
\`\`\`

### \`UPDATE\` 比的是新旧 props

消失的属性清掉，变化的属性写上，事件名在教学实现里直接 \`addEventListener\`。

\`\`\`js
const isEvent = (key) => key.startsWith('on')
const isProperty = (key) => key !== 'children' && !isEvent(key)
// 旧事件 removeEventListener，新事件再 add
// 普通属性：旧的没有了就清掉，新的不同就写上
\`\`\`

### 官方事件是委托，不是每个节点一个监听

16 挂在 \`document\`，17 起挂到根容器，这样同一页可以有多个 React 根。监听在根上，标记仍在 fiber 的更新里。

| 版本 | 监听挂在哪 |
| --- | --- |
| Didact | 节点自己的 \`addEventListener\` |
| 16 | \`document\` |
| **≥17** | 根容器 |

### 被打断的 workInProgress 不进入 commit

高优先级把这一轮丢掉时，\`FiberRoot.current\` 不动，下一次从 current 再克隆一份草稿纸。

\`\`\`js
// render 让出：current 不变，WIP 留着等下一次
// render 被更高优先级打断：WIP 作废，current 仍是上一轮
// 只有 commitRoot 里才 current = finishedWork
\`\`\`

### \`pendingProps\` 在这一轮写成 \`memoizedProps\`

\`beginWork\` 读 \`pendingProps\`，完成这个节点时抄到 \`memoizedProps\`，下一轮 current 上看到的就是这次提交过的 props。

\`\`\`js
workInProgress.memoizedProps = workInProgress.pendingProps
\`\`\`

### 根上的 finishedWork 就是即将提交的那棵树

工作循环发现没有剩余的 \`workInProgress\` 时，把这棵 rootFiber 交给 \`commitRoot\`，提交过程包在同步的最高优先级里跑完。

| 变量 | 指向 |
| --- | --- |
| \`workInProgress\` | 正在处理的那一个节点，走完变为空 |
| finishedWork | 这一轮的 rootFiber |
| \`FiberRoot.current\` | commit 之后改指 finishedWork |

## 看完你应该能

- 说清 render 只在内存里打标，commit 才 \`appendChild\` / 改属性 / 删除。
- 用 \`alternate\` 说明 current 和 workInProgress 成对，以及只有 commit 才交换 \`FiberRoot.current\`。
- 用「递 / 归」描述 \`beginWork\` 向下、\`completeWork\` 向上创建 host。
- 说出 mutation、layout、passive 各在绘制的哪一侧，以及 \`useLayoutEffect\` 和 \`useEffect\` 落在哪一段。
- 说明删除标记在旧 fiber 上，\`deletions\` 要单独收集，函数组件要向上找到有 DOM 的父节点。
- 区分 effect 链表和 \`subtreeFlags\`：前者是 16/17 的走法，后者用来跳过没有标记的子树。
`,E=`# 5. 函数组件与 \`useState\`

对应原文 **Step VII–VIII**，也就是 **React 16.8** 那一层：函数也可以有状态。状态不在 class 实例上，而在 fiber 上的 hooks 链表。Update 怎么按 Lane 筛选、批处理怎么合成一次渲染，见 [10](./10-state-update.md)。

## 入门

### 函数一返回，局部变量就没了

组件函数只负责返回下一层元素，要留下来的值挂在这个函数对应的 fiber 上。

\`\`\`jsx
function App(props) {
  return <h1>Hi {props.name}</h1>
}
\`\`\`

### \`type\` 是函数本身

执行一次函数才得到子元素，这个 fiber 没有自己的 DOM。

\`\`\`js
const element = Didact.createElement(App, { name: 'foo' })
// element.type === App
// App({ name: 'foo' }) 得到 h1 那张元素
\`\`\`

### 孩子从函数的返回值来

调和步骤和宿主一样，变的是 children 从哪来。

\`\`\`js
const isFunctionComponent = fiber.type instanceof Function
if (isFunctionComponent) updateFunctionComponent(fiber)
else updateHostComponent(fiber)
\`\`\`

### 挂钩按调用顺序对上一次

第一次调用对上第一个 hook，第二次对上第二个，次数变了就会把值安错位置。

\`\`\`jsx
const [n, setN] = useState(0)
const [text, setText] = useState('')
// 下一次 render 仍要按这个顺序调用
\`\`\`

## 初级

### 函数组件和宿主分成两条更新

官方在 \`ReactFiberBeginWork.js\` 里按 \`fiber.tag\` 分支，名字和 Didact 对齐。

\`\`\`js
function updateFunctionComponent(fiber) {
  const children = [fiber.type(fiber.props)]
  reconcileChildren(fiber, children)
}

function updateHostComponent(fiber) {
  if (!fiber.dom) fiber.dom = createDom(fiber)
  reconcileChildren(fiber, fiber.props.children)
}
\`\`\`

### 调用栈里能看见你的函数

断点停在组件里时，外面是 \`renderWithHooks\`，再外面是 \`updateFunctionComponent\` 和 \`performUnitOfWork\`。

\`\`\`js
// performUnitOfWork
//   beginWork
//     updateFunctionComponent
//       renderWithHooks
//         YourComponent()
\`\`\`

### Commit 向上找有 DOM 的父节点

函数组件夹在中间时 \`parent.dom\` 是空的，插入和删除都要走到最近的宿主。

\`\`\`js
let domParentFiber = fiber.parent
while (!domParentFiber.dom) {
  domParentFiber = domParentFiber.parent
}
const domParent = domParentFiber.dom
\`\`\`

### 删除时自己没有 DOM 就继续向下

真正的 \`removeChild\` 发生在宿主子孙上。

\`\`\`js
function commitDeletion(fiber, domParent) {
  if (fiber.dom) domParent.removeChild(fiber.dom)
  else commitDeletion(fiber.child, domParent)
}
\`\`\`

### 执行函数前先记下当前 fiber 和第几个 hook

Didact 用数组和 \`hookIndex\`，官方用链表，都是按这次 render 的调用次数往下走。

\`\`\`js
function updateFunctionComponent(fiber) {
  wipFiber = fiber
  hookIndex = 0
  wipFiber.hooks = []
  const children = [fiber.type(fiber.props)]
  reconcileChildren(fiber, children)
}
\`\`\`

### 首次没有旧挂钩，状态用初始值

旧 fiber 上没有 hooks 时，队列是空的，\`state\` 就是传入的 \`initial\`。

\`\`\`js
const oldHook =
  wipFiber.alternate &&
  wipFiber.alternate.hooks &&
  wipFiber.alternate.hooks[hookIndex]
const hook = {
  state: oldHook ? oldHook.state : initial,
  queue: [],
}
\`\`\`

### 点击只把 action 放进队列

\`setState\` 不改当前这次 render 的 \`state\`，它安排一棵新的 \`wipRoot\`，下一次执行函数时才算。

\`\`\`js
const setState = (action) => {
  hook.queue.push(action)
  wipRoot = {
    dom: currentRoot.dom,
    props: currentRoot.props,
    alternate: currentRoot,
  }
  nextUnitOfWork = wipRoot
  deletions = []
}
\`\`\`

### 下一次 render 才把队列折进 state

旧 hook 上的 action 按顺序应用到 state 上，然后这个 hook 推进当前 fiber 的列表。

\`\`\`js
const actions = oldHook ? oldHook.queue : []
actions.forEach((action) => {
  hook.state = action(hook.state)
})
wipFiber.hooks.push(hook)
hookIndex++
return [hook.state, setState]
\`\`\`

## 中级

### 官方的链表头在 \`fiber.memoizedState\`

每个 hook 的 \`next\` 指向下一个，Didact 的数组下标就是这里的遍历。

\`\`\`js
fiber.memoizedState = firstHook
firstHook.next = secondHook
// 源码：ReactFiberHooks.js 的 updateWorkInProgressHook
\`\`\`

### 单个 hook 自己也有一份 \`memoizedState\`

和 fiber 上的同名字段不是一回事：fiber 那份是链表头，hook 这份是这一个挂钩的值。

| 字段在哪 | 存什么 |
| --- | --- |
| \`fiber.memoizedState\` | 第一个 hook |
| \`hook.memoizedState\` | 这一个 hook 的数据 |
| \`hook.baseState\` | 跳过低优先级更新时的基准 |
| \`hook.queue\` | 待处理的 Update |
| \`hook.next\` | 下一个 hook |

### 不同 hook 把不同的东西放进那一份 state

\`useState\` 放当前值，effect 放效果对象，\`useRef\` 放带 \`current\` 的对象。

| Hook | \`hook.memoizedState\` |
| --- | --- |
| \`useState\` / \`useReducer\` | 当前 state |
| \`useRef\` | \`{ current }\` |
| \`useMemo\` | \`[计算结果, deps]\` |
| \`useCallback\` | \`[函数, deps]\` |
| \`useEffect\` / \`useLayoutEffect\` | effect 对象：create、destroy、deps |
| \`useContext\` | 不占这个槽，走读 context |
| \`useId\` | 生成出来的 id |
| \`useSyncExternalStore\` | 快照 |

### \`useState\` 就是写死了 reducer 的 \`useReducer\`

payload 是函数就用它算下一份 state，否则就把它当作下一份 state。

\`\`\`js
function basicStateReducer(state, action) {
  return typeof action === 'function' ? action(state) : action
}
function updateState(initialState) {
  return updateReducer(basicStateReducer, initialState)
}
\`\`\`

### dispatcher 是当前这份 Hook 函数表

你写的 \`useState\` 实际调用 \`ReactCurrentDispatcher.current.useState\`，表在进入函数组件之前换好。

| 时机 | dispatcher | 实际函数 |
| --- | --- | --- |
| 还没有 hooks | \`HooksDispatcherOnMount\` | \`mountState\` / \`mountEffect\` |
| 已有 current | \`HooksDispatcherOnUpdate\` | \`updateState\` / \`updateEffect\` |
| render 过程中又 setState，重跑这一次 | \`HooksDispatcherOnRerender\` | 从这条更新重新取 hook |
| 在 effect 或事件里再调 Hook | \`ContextOnlyDispatcher\` | \`throwInvalidHookError\` |

### \`renderWithHooks\` 负责换表、调用函数、再把表收掉

当前 fiber 记在模块级变量里，函数返回之后，dispatcher 不再指向能改 state 的那一份。

\`\`\`js
function renderWithHooks(current, workInProgress, Component, props) {
  currentlyRenderingFiber = workInProgress
  workInProgress.memoizedState = null
  ReactCurrentDispatcher.current =
    current === null || current.memoizedState === null
      ? HooksDispatcherOnMount
      : HooksDispatcherOnUpdate
  const children = Component(props)
  currentlyRenderingFiber = null
  return children
}
\`\`\`

### 条件里增减调用，链表就会错位

上一次的第一个 hook 是 \`n\`，这一次第一个调用变成别的 \`useState\`，读到的仍是旧链表的第一格。

\`\`\`jsx
if (flag) useState(0)
const [n, setN] = useState(0)
// flag 变化后，n 对上的是上一次 flag 那一格
\`\`\`

### 每个组件实例是一根 fiber，队列互不影响

两个 \`Counter\` 是两根 fiber，各自有自己的 \`memoizedState\` 链表。

\`\`\`jsx
function Counter() {
  const [state, setState] = useState(1)
  return <h1 onClick={() => setState((c) => c + 1)}>Count: {state}</h1>
}
\`\`\`

| 点击左边 | 右边 |
| --- | --- |
| action 进左边这根 fiber 的 hook 队列 | 队列不动 |
| 下一次 render 只 fold 左边的 state | 仍是自己的数字 |

## 高级

### mount 和 update 建链表的方式不同

第一次 \`mountWorkInProgressHook\` 把新节点接到 \`memoizedState\` 后面，更新时 \`updateWorkInProgressHook\` 顺着 current 的 \`next\` 克隆到 workInProgress。

\`\`\`js
function mountWorkInProgressHook() {
  const hook = { memoizedState: null, baseState: null, queue: null, next: null }
  if (workInProgressHook === null) {
    currentlyRenderingFiber.memoizedState = workInProgressHook = hook
  } else {
    workInProgressHook = workInProgressHook.next = hook
  }
  return workInProgressHook
}
\`\`\`

### 更新时必须还能对上 current 上的下一个 hook

\`currentHook\` 走到空而组件还在调用 Hook，就是次数和上一次不一致。

| 指针 | 指向 |
| --- | --- |
| \`currentHook\` | 屏幕那棵树上的当前 hook |
| \`workInProgressHook\` | 这一轮正在建的 hook |
| \`currentlyRenderingFiber\` | 正在执行的函数组件 fiber |

### effect 对象另外串在 \`fiber.updateQueue\` 上

hook 链表记住「这个 effect 的 create 和 deps」，fiber 的 \`updateQueue\` 把要在 commit 里跑的 effect 再串成环，方便 passive 和 layout 各走各的。

\`\`\`js
const effect = {
  tag, // 被动、layout、插入，以及这一轮 deps 变了没有
  create,
  destroy,
  deps,
  next,
}
\`\`\`

### deps 用 \`Object.is\` 逐项比较

长度相同且每一项相等，这一轮的 effect 不带「必须执行」的标记，commit 就跳过它。

| deps | 结果 |
| --- | --- |
| 省略 | 每次 commit 都执行 |
| \`[]\` | mount 执行，更新时不执行 |
| \`[n]\` | \`Object.is\` 和上一次不同才执行 |
| 清理函数 | 下一次要执行 create 之前，或卸载时，先跑上一次的 destroy |

### 三种 effect 的时机不同，数据形状相同

差别在标记位和 commit 的哪一段来读，阶段本身见 [04](./04-commit-and-reconciliation.md)。

| Hook | commit 段 |
| --- | --- |
| \`useInsertionEffect\` | 比 layout 更早，用来插样式 |
| \`useLayoutEffect\` | layout，绘制前 |
| \`useEffect\` | passive，绘制后 |

### \`useRef\` 每次返回同一个对象

\`memoizedState\` 在 mount 时建成 \`{ current: initial }\`，更新时把这个对象原样返回，所以你改 \`.current\` 不会自己触发渲染。

\`\`\`js
function mountRef(initialValue) {
  const hook = mountWorkInProgressHook()
  const ref = { current: initialValue }
  hook.memoizedState = ref
  return ref
}
\`\`\`

### \`useMemo\` 和 \`useCallback\` 只是记住一对值

前者记住计算结果，后者记住函数，比较的都是 deps，它们不单独再挂一套调度。

\`\`\`js
// hook.memoizedState = [nextValue, deps]
// deps 没变就返回上一对里的第一个
\`\`\`

### \`useContext\` 记在 \`dependencies\` 上

读 context 时把依赖写到 fiber 的 \`dependencies\`，context 变了，下一轮 \`beginWork\` 就知道这根 fiber 不能因为 props 没变而整棵跳过。

\`\`\`js
// useContext(MyContext) → readContext
// fiber.dependencies 记下这份 context 和它的版本
\`\`\`

### 自定义 Hook 没有自己的 fiber

它只是在调用者的那一次 render 里继续往后取 hook，顺序算在调用它的组件身上。

\`\`\`jsx
function useCount() {
  const [n, setN] = useState(0)
  return [n, setN]
}
// App 里调用 useCount，再调用 useState
// 链表上是 App 的第一格、第二格
\`\`\`

### 渲染期间再 \`setState\` 会用重跑那一份 dispatcher

同一轮里发现队列还有新的更新，React 用 \`HooksDispatcherOnRerender\` 把这个函数再执行一遍，次数仍然要对上。

| 情况 | dispatcher |
| --- | --- |
| 事件里 \`setState\` | 不在渲染中，只入队 |
| 组件函数执行到一半又 \`setState\` | 改走 rerender 那一份表 |
| effect 里调用 \`useState\` | \`ContextOnlyDispatcher\`，直接抛错 |

### \`dispatch\` 的身份在 mount 时定下来

更新时返回的 \`setState\` 仍是第一次创建的那个函数，所以它不会因为父组件再渲染而换一个引用。

\`\`\`js
// mountState：
const dispatch = dispatchSetState.bind(null, currentlyRenderingFiber, queue)
// updateState：
return [hook.memoizedState, queue.dispatch]
\`\`\`

## 看完你应该能

- 说明函数组件没有 DOM，子元素是把函数执行一遍的返回值。
- 按时间讲清 \`useState\`：首次用初始值，点击只入队，下次 render 才算出新 state。
- 说出 Hook 靠调用顺序对齐，条件里增减调用会把 state 安错位置。
- 区分 \`fiber.memoizedState\` 和 \`hook.memoizedState\`，并说出常见 Hook 各自存在哪一份里。
- 说出 dispatcher 在 mount、update、rerender、非法调用时各换哪一份函数表。
- 指出 commit 插入节点时要向上找到真正有 DOM 的父 fiber，effect 的执行段不在这次函数执行里。
`,D='# 6. Didact 对照真实源码（16.8–17）\n\nPombo 写 Didact 的目的之一：变量名、函数名尽量和官方一致，方便你在真实调用栈里对上号。这一章把教学实现钉到 **facebook/react**，并写清什么时候整棵子树可以不再执行。优先级字段的算法见 [07](./07-react-18-source.md)，列表匹配见 [09](./09-diff.md)。\n\n读 tag 时：**16.8–17.x** 仍能看到 expirationTime；**18+** 同一文件里换成 Lane / `flags`。骨架没变。\n\n## 入门\n\n### 向下和向上在真实循环里是两步\n\n`beginWork` 返回 child，返回空则改为 `completeUnitOfWork`。\n\n```js\nfunction performUnitOfWork(unitOfWork) {\n  const next = beginWork(current, unitOfWork, renderLanes)\n  unitOfWork.memoizedProps = unitOfWork.pendingProps\n  if (next === null) completeUnitOfWork(unitOfWork)\n  else workInProgress = next\n}\n```\n\n### 你的函数在 `renderWithHooks` 里面\n\n开发构建里，组件外面是调和，不是浏览器直接调用。\n\n```js\n// workLoopSync / workLoopConcurrent    ReactFiberWorkLoop.js\n//   performUnitOfWork                  ReactFiberWorkLoop.js\n//     beginWork                        ReactFiberBeginWork.js\n//       updateFunctionComponent        ReactFiberBeginWork.js\n//         renderWithHooks              ReactFiberHooks.js\n//           YourComponent()\n```\n\n### 每一层只做一件事\n\n从工作循环到你的 return，DOM 还没改。\n\n| 函数 | 做的事 |\n| --- | --- |\n| `workLoopSync` / `workLoopConcurrent` | 这一趟让不让出 |\n| `performUnitOfWork` | 处理当前这一个 fiber |\n| `beginWork` | 向下，mount 或 update，再调和孩子 |\n| `updateFunctionComponent` | tag 是函数组件时进来 |\n| `renderWithHooks` | 换 dispatcher，取出上一次的 state |\n| `YourComponent` | 返回元素，这一刻还不是 DOM |\n\n### 名字按这张表换\n\n读 16.8 及以后的文件时，先对上 Didact 的变量。\n\n| Didact | 真实源码（约 16.8+） |\n| --- | --- |\n| `createElement` | `react` 包 `createElement` / 17+ `jsx` |\n| `render` | 17：`ReactDOM.render`；18+：`root.render` → `updateContainer` |\n| `nextUnitOfWork` | 模块级 `workInProgress` |\n| `performUnitOfWork` | 同名 |\n| `workLoop` | `workLoopSync` / `workLoopConcurrent` |\n| `parent` | **`return`** |\n| `dom` | host 组件的 **`stateNode`** |\n| `wipRoot` | 正在算的 rootFiber，挂在 `FiberRoot.current.alternate` |\n| `currentRoot` | `FiberRoot.current` |\n| `alternate` | 同名 |\n| `effectTag` | **`flags`** |\n| `deletions` 数组 | fiber 上的 `deletions` |\n| `wipFiber.hooks` 数组 | **`memoizedState` 链表** |\n| `hookIndex` | 顺着 `hook.next` |\n| `requestIdleCallback` | **`scheduler` 包** |\n\n## 初级\n\n### `beginWork` 的三个参数是旧节点、新节点、这一趟的优先级\n\n`current === null` 表示这个 fiber 是新建的。\n\n```js\nbeginWork(current, workInProgress, renderLanes)\n```\n\n### props 相同而且没有待处理更新，就准备跳过\n\n旧 props 和新 props 是同一引用、类型没变、这一趟的 `renderLanes` 也碰不到这个节点的更新时，不再调用组件函数。\n\n| 条件 | 结果 |\n| --- | --- |\n| `oldProps !== newProps` | 要更新，`didReceiveUpdate` |\n| context 变了 | 要更新 |\n| `lanes` 和 `renderLanes` 有交集 | 要更新 |\n| 上面都没有 | 走 bailout |\n\n### bailout 复用 current 上的子链表\n\n`bailoutOnAlreadyFinishedWork` 在子树也没有待处理优先级时直接返回，父组件函数不再执行，孩子也不会重新建。\n\n```js\nfunction bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes) {\n  if (!includesSomeLane(renderLanes, workInProgress.childLanes)) {\n    return null\n  }\n  cloneChildFibers(current, workInProgress)\n  return workInProgress.child\n}\n```\n\n### 子树还有优先级时，父函数可以不跑，孩子仍要走进去\n\n`cloneChildFibers` 把 current 的孩子复制到 workInProgress 上，返回第一个孩子，循环继续处理那些还挂着更新的子孙。\n\n| `childLanes` 与 `renderLanes` | 行为 |\n| --- | --- |\n| 没有交集 | 返回 `null`，整枝跳过 |\n| 有交集 | 克隆孩子链表，返回 `child` |\n\n### 跳过时要把没算到的优先级记下来\n\n`markSkippedUpdateLanes` 让这一趟没包含的 lane 留在根上，否则被跳过的更新会丢。\n\n```js\n// bailout 时\nmarkSkippedUpdateLanes(workInProgress.lanes)\nmarkSkippedUpdateLanes(workInProgress.childLanes)\n```\n\n### `mountChildFibers` 不打 `Placement`\n\n`current === null` 时走它，更新才走 `reconcileChildFibers`，避免首屏每个节点都标成插入。\n\n```js\nfunction reconcileChildren(current, workInProgress, nextChildren, renderLanes) {\n  if (current === null) {\n    workInProgress.child = mountChildFibers(workInProgress, null, nextChildren, renderLanes)\n  } else {\n    workInProgress.child = reconcileChildFibers(\n      workInProgress,\n      current.child,\n      nextChildren,\n      renderLanes,\n    )\n  }\n}\n```\n\n### `completeWork` 向上创建宿主并冒泡标记\n\n函数组件多数没有 DOM，`HostComponent` 创建 `stateNode` 并 `appendAllChildren`。\n\n```js\n// completeUnitOfWork\n//   completeWork\n//   把 flags 并进父节点的 subtreeFlags\n//   有 sibling 就把它设成下一个 workInProgress\n```\n\n### 16/17 的 commit 从 effect 链表走\n\n`completeUnitOfWork` 把带标记的节点接到 `firstEffect` / `lastEffect`，18 起改成看 `subtreeFlags`，两种都是「只处理有副作用的枝」。\n\n| 时期 | 结构 |\n| --- | --- |\n| 16/17 | `rootFiber.firstEffect` 走到 `lastEffect` |\n| **≥18** | `subtreeFlags` 为 0 则跳过 |\n\n## 中级\n\n### 一次点击对上这串栈\n\n`setN` 之后从 `updateContainer` 进入循环，数字要等 commit 才出现在按钮上。\n\n```jsx\nfunction Counter() {\n  const [n, setN] = useState(0)\n  return <button onClick={() => setN(n + 1)}>{n}</button>\n}\n```\n\n| 步骤 | 函数 |\n| --- | --- |\n| 入口 | `updateContainer` |\n| 走到 Counter | `performUnitOfWork` → `beginWork` |\n| 执行函数 | `renderWithHooks` |\n| 取出 `n` | 沿 `memoizedState` |\n| 比较 `<button>` | `reconcileChildFibers` |\n| 向上 | `completeWork` |\n| 改文字 | commit 里的 mutation |\n\n### `React.memo` 走的就是 props 比较加 bailout\n\n比较函数认为 props 相等，而且没有自己的更新时，子函数不再进入 `renderWithHooks`。\n\n```jsx\nconst Child = React.memo(function Child({ text }) {\n  return <span>{text}</span>\n})\n```\n\n| 写在组件上的 | 源码里的落点 |\n| --- | --- |\n| `React.memo(fn)` | 类型是 memo，更新时先比较 props |\n| `React.memo(fn, compare)` | `compare` 返回 true 表示相等，可以 bailout |\n| `PureComponent` | class 上的浅比较，同样进 bailout |\n| `shouldComponentUpdate` | 返回 false 时这棵子树按 bailout 处理 |\n\n### 默认比较是浅比较\n\n`memo` 不传第二个参数时，每个 prop 用 `Object.is` 比一次，对象字面量每次都是新引用，比较会失败。\n\n| props | 浅比较 |\n| --- | --- |\n| `text="a"` 再次传入 `"a"` | 相等 |\n| `style={{ color: \'red\' }}` 每次新建 | 不相等 |\n| `onClick={setN}`，`setN` 身份稳定 | 相等 |\n\n### context 变了不能 bailout\n\n`checkScheduledUpdateOrContext` 看到 `dependencies` 里的 context 版本变了，即使 props 是同一引用，也要重新执行函数。\n\n```js\n// fiber.dependencies 里记下读过的 context\n// provider 的 value 变了 → 消费者 didReceiveUpdate\n```\n\n### Hooks 在 bailout 时整条链表复用\n\n`bailoutHooks` 把 current 的 `memoizedState` 抄到 workInProgress 上，这一轮不再 `mountWorkInProgressHook`。\n\n```js\nfunction bailoutHooks(current, workInProgress, renderLanes) {\n  workInProgress.memoizedState = current.memoizedState\n  workInProgress.updateQueue = current.updateQueue\n}\n```\n\n### Fiber 对象也复用\n\n`createWorkInProgress` 优先拿 `current.alternate`，两套节点轮流当 current 和 WIP。\n\n| 轮次 | A 对象 | B 对象 |\n| --- | --- | --- |\n| 第一次 commit 之后 | current | alternate |\n| 下一次 render | 被读 | 被写成 workInProgress |\n| 下一次 commit | alternate | current |\n\n### 17 的默认循环多半是 sync\n\n结构从 16 就能在节点之间停下，`ReactDOM.render` 仍走 `workLoopSync`，中间不问 `shouldYield`。\n\n```js\nfunction workLoopSync() {\n  while (workInProgress !== null) {\n    performUnitOfWork(workInProgress)\n  }\n}\n```\n\n### 打开仓库时一次只搜一个名字\n\n路径都在 `packages/` 下面，Diff 和队列分别留给后面两章。\n\n| 顺序 | 去哪 |\n| --- | --- |\n| 1 | `react/src/jsx/ReactJSXElement.js` |\n| 2 | `react-reconciler/src/ReactFiber.js` |\n| 3 | `ReactFiberWorkLoop.js` 搜 `performUnitOfWork` |\n| 4 | `ReactFiberBeginWork.js` 搜 `updateFunctionComponent`、`bailoutOnAlreadyFinishedWork` |\n| 5 | `ReactFiberCompleteWork.js` 搜 `appendAllChildren` |\n| 6 | `ReactFiberHooks.js` 搜 `renderWithHooks` |\n| 7 | `ReactFiberCommitWork.js` 搜 `commitMutationEffects` |\n| 8 | `ReactChildFiber.js` 配合 [09](./09-diff.md) |\n\n## 高级\n\n### `attemptEarlyBailoutIfNoScheduledUpdate` 是更新路径上的总入口\n\nprops 相同且这次没有排到自己身上的更新时，先尝试整棵 bailout，子树有 `childLanes` 才继续往下克隆。\n\n```js\nif (oldProps === newProps && !hasContextChanged() && !hasScheduledUpdateOrContext) {\n  return attemptEarlyBailoutIfNoScheduledUpdate(current, workInProgress, renderLanes)\n}\n```\n\n### 只有孩子要更新时，函数组件可以跳过自己的 Hooks\n\n当前 fiber 的 `lanes` 不在这趟 `renderLanes` 里，就 `bailoutHooks`，然后仍根据 `childLanes` 决定要不要进入孩子。\n\n| 自己的 `lanes` | 子树的 `childLanes` | 结果 |\n| --- | --- | --- |\n| 不在这趟里 | 不在这趟里 | 返回 `null` |\n| 不在这趟里 | 在这趟里 | 不执行函数，克隆孩子后返回 child |\n| 在这趟里 | 任意 | 进入 `renderWithHooks` |\n\n### `SimpleMemoComponent` 把比较嵌进 beginWork\n\n函数组件外面包了 `memo` 且使用默认比较时，会走这条更短的类型，比较失败才把 `tag` 转去真正渲染。\n\n| 类型 | 行为 |\n| --- | --- |\n| 普通函数组件 | 父组件重新执行就一定会调用它，除非父级已经 bailout |\n| `memo` | 自己在 `beginWork` 里再比一次 props |\n| `PureComponent` | 在 class 更新里浅比较 `state` 和 `props` |\n\n### 开发环境的 Strict Mode 会多渲染一次\n\n多出来的那一次用来模拟「render 被丢掉再重做」，commit 仍是你看得见的那一轮，所以组件函数要能重复执行。\n\n```js\n// 开发构建：renderWithHooks 可能连续进入两次\n// 第一次的结果丢掉\n// 第二次的结果进入 completeWork\n```\n\n### Hydration 仍走同一套 begin / complete\n\n`hydrateRoot` 给已有 DOM 打上 `Hydrating`，`completeWork` 去对现成节点，对不上再退回客户端创建，宿主配置变了，Fiber 链表没变。\n\n| 模式 | `completeWork` 对宿主 |\n| --- | --- |\n| 普通客户端渲染 | `createInstance` |\n| hydration | 复用容器里已有的 DOM，能对上就不创建 |\n\n### 16 的 `expirationTime` 决定这一趟算不算\n\n节点上一个数字表示优先级，18 起同一位置换成 `lanes`。bailout 看的「这趟碰不碰得到我」从比较数字变成按位与。\n\n```js\n// 16：fiber.expirationTime 和当前渲染的 expirationTime 比较\n// 18：includesSomeLane(renderLanes, fiber.lanes)\n// 跳过的条件变了，cloneChildFibers 这条路还在\n```\n\n### 高优先级打断之后，bailout 的前提要重新看\n\nWIP 丢掉重来时，上一轮已经判过「可以跳过」的节点会再走一次 `beginWork`，props 和 lanes 以新的 current 为准。\n\n| 事件 | bailout |\n| --- | --- |\n| 低优先级渲染进行中 | 已经跳过的枝留在未完成的 WIP 上 |\n| 点击打断 | 那份 WIP 作废 |\n| 点击这次 render | 按点击的 `renderLanes` 重新判断 |\n\n### 错误边界接在同一条 work loop 上\n\n子树抛错时 `throwException` 向上找 `ErrorBoundary`，被接住的那一层改成渲染 fallback，不另起一套遍历。\n\n```js\n// beginWork / 子调用抛错\n// unwind 到最近的 class 边界或 Suspense\n// 该 fiber 再走一遍 beginWork，孩子换成 fallback\n```\n\n### Didact 每次从根把函数跑完\n\n教学实现没有 `childLanes`，也没有 `React.memo`，所以看不到「父组件更新了、子函数没执行」。\n\n| | Didact | 官方 |\n| --- | --- | --- |\n| 每次 `setState` | 从根执行遇到的函数组件 | 能 bailout 的枝跳过 |\n| Fiber 对象 | 常是新对象 | `alternate` 复用 |\n| 优先级 | 没有，来了就重做整棵 WIP | 16 用 expirationTime，18 用 Lane |\n\n## 看完你应该能\n\n- 在脑中放下一串调用栈：工作循环、`beginWork`、`renderWithHooks`、你的函数组件。\n- 把 Didact 的 `parent`、`dom`、`effectTag`、`hooks` 说成 `return`、`stateNode`、`flags`、`memoizedState`。\n- 说明向下是调和，向上才创建 host 实例并冒泡 `subtreeFlags`。\n- 说出 bailout 是 props 没变、这一趟也没有自己的更新时复用 `current.child`，子树还有 `childLanes` 就只克隆孩子继续向下。\n- 把 `React.memo`、`PureComponent`、`shouldComponentUpdate` 对上同一次「可以不调用渲染函数」的判断。\n- 知道 17 换了事件挂载点和 JSX 运行时，Fiber 主路径的文件还在，默认循环仍常是 `workLoopSync`。\n',O="# 7. React 18 源码：Lane、Scheduler、`createRoot`\n\n**18.0 稳定：2022-03。** Fiber 从 16 就在。可中断的并发渲染作为默认能力，是 18 通过新入口打开的。本仓库已经是 19，主路径仍是这一章的循环 + Lane。\n\n用法（`createRoot`、`startTransition`）见 [reactjs/07](../reactjs/07-react-18-concurrent.md)。Update 对象怎么进队列见 [10](./10-state-update.md)。commit 每个子阶段改什么见 [04](./04-commit-and-reconciliation.md)。\n\n## 入门\n\n### 并发的稳定入口是 `createRoot`\n\n它创建 `FiberRoot`，tag 为并发根，再 `updateContainer`。\n\n```js\ncreateRoot(container).render(<App />)\n```\n\n### 旧入口把 Fiber 同步走完\n\n`ReactDOM.render` 走 LegacyRoot：节点已经是 Fiber，工作循环不询问让出。**19 删除了这个入口。**\n\n| 入口 | 根的 tag | 循环 |\n| --- | --- | --- |\n| `ReactDOM.render` | LegacyRoot | `workLoopSync` |\n| `createRoot` | ConcurrentRoot | 可以 `workLoopConcurrent` |\n| `hydrateRoot` | 并发根，对接已有 DOM | 同一套调度 |\n\n### Scheduler 管「何时做、做多久」\n\n独立包是 `packages/scheduler`。到期回调进 `performConcurrentWorkOnRoot`。它的优先级数字和 Lane 不是同一套。\n\n```js\n// 调和器：ensureRootIsScheduled(root)\n// 调度器：scheduleCallback(priority, performConcurrentWorkOnRoot)\n```\n\n### Lane 管「这一趟算哪些更新」\n\n点击一盏灯，过渡另一盏灯，两盏可以同时亮，`getNextLanes` 只挑这一趟要算的那些位。\n\n| 套号码 | 问题 |\n| --- | --- |\n| Scheduler 的 Immediate / UserBlocking / Normal | 任务多久过期、commit 有多急 |\n| Lane 的 `SyncLane` / `TransitionLane` | render 时哪些 Update 被 fold 进去 |\n\n### 时间片大约 5ms\n\n`frameYieldMs` 留在一帧 16.6ms 里面，剩下的时间给布局和绘制。\n\n```js\nfunction workLoopConcurrent() {\n  while (workInProgress !== null && !shouldYield()) {\n    performUnitOfWork(workInProgress)\n  }\n}\n```\n\n## 初级\n\n### 调度器不用 `requestIdleCallback`\n\n兼容性差，后台标签页里回调会变得极慢。`rAF` 又卡在绘制之前。默认用 `MessageChannel.postMessage` 把回调放进宏任务。\n\n| 手段 | 位置 |\n| --- | --- |\n| `requestIdleCallback` | 不在主路径 |\n| `requestAnimationFrame` | 绘制前，不适合「画完再继续算」 |\n| `MessageChannel` | 主路径 |\n| `setTimeout` | 没有 `MessageChannel` 时退回；嵌套 `0` 有 4ms 下限 |\n\n### 任务放在两个小顶堆里\n\n`timerQueue` 放还没到开始时间的任务，`taskQueue` 放已就绪的，每次取最早过期的那个。\n\n```js\n// scheduleCallback 按优先级算出 expirationTime\n// startTime 未到 → timerQueue\n// 到了 → taskQueue\n// 循环取出 expiration 最早的任务执行\n```\n\n### 调度器优先级和过期时间是固定的数量级\n\n数字越小越急。commit 包在 Immediate 里，所以提交过程不再让出。\n\n| Scheduler 优先级 | 过期（卡颂书中数量级） |\n| --- | --- |\n| Immediate | `-1`（已经过期，立刻跑） |\n| UserBlocking | ~250ms |\n| Normal | ~5000ms |\n| Low | ~10000ms |\n| Idle | 几乎永不过期 |\n\n### `shouldYield` 看这一片已经跑了多久\n\n超过大约 5ms 就返回真。浏览器支持 `isInputPending` 时，有点击在等也会提前让出。\n\n```js\nfunction shouldYieldToHost() {\n  const elapsed = getCurrentTime() - startTime\n  if (elapsed < frameInterval) return false\n  // 有输入在等，或这一片已经够长\n  return true\n}\n```\n\n### 并发循环没做完就把回调再交回去\n\n返回值是同一个 `performConcurrentWorkOnRoot` 时，调度器把它接着排，这就是时间片后续跑。\n\n| 回调返回 | 含义 |\n| --- | --- |\n| 自身 | 这棵树还没 render 完，下一片继续 |\n| `null` | 这一趟结束，可以 commit 或没有剩余工作 |\n\n### Lane 是 31 位掩码\n\n文件是 `ReactFiberLane.js`。JavaScript 按位运算只有 31 个可用的正位。位数越小越急，相邻若干位可以组成一批。\n\n```js\nincludesSomeLane(a, b) // (a & b) !== 0\nmergeLanes(a, b)       // a | b\nremoveLanes(set, x)    // set & ~x\n```\n\n### 一个数字表达不了「两件事同时挂着」\n\n16 的 `expirationTime` 是到期时刻，取更早的那个就会把另一件挤掉。Lane 用位并存。\n\n| | `expirationTime` | Lane |\n| --- | --- | --- |\n| 形状 | 一个数字，越早越急 | 31 位里的若干位 |\n| 同时存在 | 难，两件更新合成一个时刻 | `pendingLanes` 可以同时有点击和 transition |\n| 这一趟算谁 | 比数字 | `getNextLanes` 取出子集 |\n| 没算到的 | 容易和「当前这个时刻」缠在一起 | 留在别的位上，下一趟再取 |\n\n### 常见 Lane 对上你写的 API\n\n名字在 18 和 19 里整理过，读源码以当前文件为准，角色是这些。\n\n| Lane | 典型来源 |\n| --- | --- |\n| `SyncLane` | 离散输入：click、keydown、change |\n| `InputContinuousLane` | 连续输入：drag、mousemove、scroll |\n| `DefaultLane` | 不在事件、也不在 transition 里的 `setState`，例如 timeout |\n| `TransitionLanes` | `startTransition` / `useDeferredValue` |\n| `RetryLanes` | Suspense 数据回来后的重试 |\n| `IdleLane` | 空闲时的预渲染 |\n| `OffscreenLane` | 隐藏子树，Activity 的 hidden 走这类低优先级 |\n\n## 中级\n\n### 一次点击从选 Lane 走到 commit\n\n同一事件里的多次 `setState` 进同一条 Lane，调度器只醒来一次。\n\n```jsx\nfunction Panel() {\n  const [n, setN] = useState(0)\n  return <button onClick={() => setN(n + 1)}>{n}</button>\n}\n```\n\n| 步骤 | 函数 |\n| --- | --- |\n| 1 | `requestUpdateLane`：这次点击多半是 `SyncLane` |\n| 2 | Update 挂到队列，位并进 fiber 和根的 `pendingLanes` |\n| 3 | `ensureRootIsScheduled` |\n| 4 | `performConcurrentWorkOnRoot` 或同步那条，`getNextLanes` |\n| 5 | `workLoopConcurrent` / `workLoopSync` 里 `beginWork` |\n| 6 | `commitRoot` |\n\n### 根上的几组位各管一种状态\n\n都在 FiberRoot 上，用同一套按位合并。\n\n| 字段 | 含义 |\n| --- | --- |\n| `pendingLanes` | 还没算完的更新 |\n| `suspendedLanes` | 被 Suspense 挂起、先别算 |\n| `pingedLanes` | 数据到了，挂起的那些位可以再试 |\n| `expiredLanes` | 等太久，抬到必须做完 |\n| `entangledLanes` | 必须和某一位一起算，避免同一次交互撕成两半 |\n| `finishedLanes` | 这一趟 render 已经算完、等 commit 的位 |\n\n### `getNextLanes` 挑最高的那一组\n\n同步位在时先做同步。transition 有多批时，按批取，不把所有低优先级合成一大块。\n\n```js\nconst nextLanes = getNextLanes(root, NoLanes)\nconst exitStatus = renderRootConcurrent(root, nextLanes)\n```\n\n### 饿死保护把旧的低优先级抬高\n\n一直被点击打断的 transition，到期后进入 `expiredLanes`，下一趟用同步循环做完，避免永远 commit 不了。\n\n| 情况 | 处理 |\n| --- | --- |\n| 刚来的点击 | 丢掉进行中的低优先级 WIP，先做点击 |\n| 低优先级等太久 | `markStarvedLanesAsExpired` |\n| 过期之后 | 走 `workLoopSync`，中间不让出 |\n\n### Transition 是一组可以让出的位\n\n`startTransition` 里的 `setState` 走 `TransitionLanes`，调度优先级是 Normal，点击的 `SyncLane` 可以插进来。\n\n```jsx\nstartTransition(() => {\n  setText(input)\n})\n```\n\n| | 点击里的 `setState` | `startTransition` 里的 `setState` |\n| --- | --- | --- |\n| Lane | `SyncLane` | `TransitionLanes` 里的一条 |\n| 调度 | 尽快，提交前做完 | Normal，大约数秒才过期 |\n| 被打断 | 自己通常就是高的 | 可以丢掉 WIP，更新还在队列里 |\n\n### `useTransition` 多一个 pending 标志\n\n它内部占用一个 hook 槽记住是不是还有未提交的过渡，包进去的更新仍走 transition 那组 Lane。\n\n```jsx\nconst [isPending, startTransition] = useTransition()\n```\n\n### `useDeferredValue` 先提交旧值\n\n新值走低优先级的一趟，高优先级渲染时这个 hook 仍返回上一份，等那一趟做完再变成新值。\n\n| 渲染 | 返回值 |\n| --- | --- |\n| 紧急的那一趟 | 上一次的值 |\n| 过渡那一趟 | 这一次传入的值 |\n\n### Commit 的四段和绘制的关系\n\n整段 `commitRoot` 在 Immediate 里跑完，passive 的函数体被再排一次，所以它落在绘制之后。\n\n| 子阶段 | 典型工作 | 和绘制 |\n| --- | --- | --- |\n| before mutation | `getSnapshotBeforeUpdate`；登记 flush passive | DOM 仍是旧的 |\n| mutation | Placement / Update / Deletion | 正在改宿主 |\n| layout | `useLayoutEffect`、`componentDidMount` / `Update`、新 ref | 新 DOM，还没 paint |\n| passive | `useEffect` | Normal 优先级，paint 之后 |\n\n```js\n// commitBeforeMutationEffects\n// commitMutationEffects\n// commitLayoutEffects\n// scheduleCallback(Normal, flushPassiveEffects)\n```\n\n## 高级\n\n### 自动批处理来自「同一条 Lane 只调度一次」\n\n18 起 timeout、Promise、原生事件里的多次 `setState` 也进同一批，`ensureRootIsScheduled` 发现根已经排过就不再多排一个任务。\n\n| 环境 | 多次 `setState` |\n| --- | --- |\n| 17 的合成事件 | 一批 |\n| 17 的 `setTimeout` / Promise | 各自渲染 |\n| 18 的 `createRoot` | 这些地方都一批 |\n| `flushSync` | 摘出这一次，走同步 Lane |\n\n### `flushSync` 强制同步位\n\n它把回调里的更新收成 `SyncLane` 并立刻走完 commit，用来在绘制前读到 DOM。\n\n```js\nflushSync(() => {\n  setN(1)\n})\n// 这里 DOM 已经是 1\n```\n\n### Suspense 沿 fiber 向上找边界\n\n组件或框架抛出 thenable 时，`throwException` 在 `ReactFiberThrow.js` 里找到最近的 Suspense，子树改成 fallback。\n\n| 步骤 | 结果 |\n| --- | --- |\n| 抛出 promise | 当前渲染这条枝停住 |\n| 找到 `<Suspense>` | 这一次 commit 画 fallback |\n| promise 完成 | `pingSuspendedRoot`，位从 suspended 变成 pinged |\n| 再 render | `RetryLanes` 上重试，`beginWork` 再进子树 |\n\n### 流式 SSR 是同一件事的服务端版本\n\n先吐 fallback 的 HTML，后续块再替换。客户端 `hydrateRoot` 按同一套 Fiber 对上。本仓库的 Vite 页面不走这条。\n\n| API | 位置 |\n| --- | --- |\n| `renderToPipeableStream` | Node |\n| `renderToReadableStream` | Web Streams |\n| `hydrateRoot` | 浏览器，对接这段 HTML |\n\n### 并发渲染可能把外存读成两半\n\nrender 会跑到一半被丢掉。若在渲染期间直接读一个会被别人改掉的变量，后一次重渲染可能和已提交的 UI 对不上。`useSyncExternalStore` 用 `getSnapshot` 把读取固定成一次快照，快照变了就用同步更新改正。\n\n```js\nconst snapshot = useSyncExternalStore(subscribe, getSnapshot)\n// getSnapshot 在同一次渲染里必须返回稳定结果\n```\n\n### `useId` 按树的路径生成\n\n同一棵树在服务端和客户端走出相同的兄弟顺序，id 就对得上，不依赖一份全局自增在两次环境里碰巧相同。\n\n```jsx\nconst id = useId()\n```\n\n### `useInsertionEffect` 比 layout 更早\n\nCSS-in-JS 在这里把样式插进文档，之后 layout 才能量到新样式。它不适合发起 `setState`。\n\n| Hook | 相对绘制 |\n| --- | --- |\n| `useInsertionEffect` | layout 之前 |\n| `useLayoutEffect` | 绘制前 |\n| `useEffect` | 绘制后 |\n\n### 根上记住调度器的回调身份\n\n`callbackNode` 和 `callbackPriority` 用来判断「已经为这组 Lane 排过队没有」，避免同一批更新排两个任务。\n\n```js\nfunction ensureRootIsScheduled(root) {\n  const nextLanes = getNextLanes(root, NoLanes)\n  const schedulerPriority = lanesToSchedulerPriority(nextLanes)\n  if (root.callbackPriority === schedulerPriority) return\n  scheduleCallback(schedulerPriority, performConcurrentWorkOnRoot.bind(null, root))\n}\n```\n\n### 同步位不进时间片\n\n`includesSyncLane` 时走 `scheduleSyncCallback(performSyncWorkOnRoot)`，在当前这一轮事件末尾把 `workLoopSync` 跑完再绘制。\n\n| 下一组 Lane | 怎么跑 |\n| --- | --- |\n| 含 `SyncLane` | `performSyncWorkOnRoot`，`workLoopSync` |\n| 其余 | `scheduleCallback`，`workLoopConcurrent` |\n| commit | 无论哪一种，`commitRoot` 都是 Immediate |\n\n### 开发环境故意渲染两次，用来模拟丢掉重做\n\nStrict Mode 下 render 可以跑很多次，commit 才是你看得见的那一次，组件函数和 reducer 都要能重入。\n\n```js\n// 并发：低优先级 WIP 可能整棵作废\n// Strict Mode：提前把「跑两次」做给你看\n```\n\n## 看完你应该能\n\n- 说明 `createRoot` 才打开默认的可中断循环，旧的 `ReactDOM.render` 会把 Fiber 同步跑完。\n- 说出调度器用大约 5ms 的时间片和 `MessageChannel`，任务放在 `timerQueue` 和 `taskQueue`，commit 走 Immediate。\n- 用「位可以并存」对照 `expirationTime`，并举出点击、连续输入、默认更新、transition 是不同的位。\n- 把一次 `setState` 按 `requestUpdateLane`、`pendingLanes`、`getNextLanes`、work loop、commit 的顺序讲完。\n- 说明高优先级会丢掉当前 WIP，低优先级的位还在根上，等太久会被抬到同步。\n- 说出 `startTransition` 和 `useDeferredValue` 走哪一组 Lane，以及 passive 为什么在绘制之后。\n",k="# 8. React 19 / 19.2 源码\n\n**19.0 稳定：2024-12。19.2：2025-10。** 本仓库锁 **19.2**。\n\n调和器骨架仍是第 7 章的 Fiber + Lane + Scheduler。19 是在这套机器上接了几块新能力：**Thenable（`use`）**、**Flight（RSC）**、**Actions**，以及 19.2 的 **Activity / `useEffectEvent`**。用法见 [reactjs/08](../reactjs/08-react-19.md)。\n\n[《React技术揭秘》](https://react.iamkasong.com/) 停在 **17.0.0-alpha**。读完卡颂后用这一章接上：`use` 把「等数据」从框架抛出 promise，收进了核心；Flight 是第三种线上载荷；Activity 是 Offscreen 的稳定 API。Fiber、Lane、commit 那几段没有换。\n\n## 入门\n\n19 没有翻修公路。Fiber 还是那条路，Lane 还是车道。新开的是路边的服务区：有的服务区负责「数据还没到就先歇一下」（`use`），有的负责「表单提交也走过渡车道」（Actions），有的负责「这个标签页先藏起来，但包还留着」（Activity）。\n\n服务端组件是另一趟班车：人在服务端上车，带到浏览器的是一份打包好的元素说明（Flight），不是 HTML，也不是组件源码。\n\n你在浏览器里写的按钮，仍走 `createRoot` 这条已经认识的路。`use`、表单 Action、Activity 是路边的服务区，车子还是 Fiber。只有当你打开的文件属于 `react-server` 或 `react-client`，才是在看 Flight 那趟班车。本仓库的页面进不了那两个包。\n\n```js\nconst data = use(promise)\n// promise 还在路上：抛出去，最近的 Suspense 显示 fallback\n// 已经到了：把结果交给组件，继续往下渲染\n```\n\n上面这三行就是最小的暂停。promise 还在飞，render 抛出它，最近的 Suspense 画出 fallback，屏幕上是等待界面。promise 到了，再按 Retry Lane 渲染一次，`use` 把结果交给组件，组件 return 的元素才进入 diff 和 commit。这和 `setState` 改同一个按钮的文字不是同一条现象：一个是整块换成 fallback 再换回来，一个是同一个节点更新 props。\n\n## 初级\n\n**第 1 步，先认仓库里多出来的包。** 浏览器里的页面主要仍是 `react`、`react-dom`、`react-reconciler`。\n\n| 包 | 职责 |\n| --- | --- |\n| `react` | `use`、`cache`、`Activity`、`useActionState`、`useOptimistic`、`useEffectEvent` |\n| `react-dom` | 表单 Action、`useFormStatus`、metadata、`preload`、resume 预渲染 |\n| `react-reconciler` | Thenable、Offscreen / Activity、Hooks dispatcher 的新分支 |\n| `react-server` | 服务端把组件树编成 Flight 流 |\n| `react-client` | 客户端解开 Flight，接成客户端组件的 fiber |\n| `react-server-dom-webpack` 等 | 和打包器约定模块 id、`'use client'` 边界 |\n\n**第 2 步，`use` 读的是 Thenable。** **≥19.0。** 它可以写在条件里，因为它走的是 Thenable 协议，不是 hooks 链表上的固定槽位。这和 `useState` 的顺序规则不同。\n\n源码大致在 `ReactFiberThenable.js`，以及 Hooks dispatcher 里的 `use`：\n\n1. Promise 还 pending：当前 fiber 抛出这个 thenable，和 Suspense 同一条 `ReactFiberThrow` 路径。\n2. 最近的 `<Suspense>` 显示 fallback。Promise 登记成 wakeable，resolve 后按 Retry Lane 再 render。\n3. 已经 resolve：`use` 返回结果，组件继续往下走。\n\n因此每次 render 都 `fetch()` 一个新 Promise，会反复进入 fallback。你在组件函数顶上直接写 `use(fetch(url))`，父组件再渲染一次，又是一个新的 Promise，Suspense 会再次显示 fallback。框架用 `cache()` 或模块级 Map 把同一个请求并成一份。RSC 里 `cache()` 的生命周期，19.2 可以用 `cacheSignal` 感知结束。\n\nContext 也能 `use(SomeContext)`。内部转到读 context，不抛出。所以 `use` 有两条路：读 Promise 可能暂停，读 context 只是取值。你在条件里调用 `use(promise)` 是允许的，因为它不靠 hook 链表的槽位。旁边的 `useState` 仍然要保持次数不变。\n\n**第 3 步，分清三种「页面从哪来」。** CSR、SSR、RSC 共用 Fiber，差别是在哪执行、线上传什么。\n\n| 模式 | 跑在哪 | 线上传什么 |\n| --- | --- | --- |\n| CSR | 浏览器 | 无（JS 自己建树） |\n| SSR | 服务端出 HTML，浏览器 hydrate | HTML 字符串 |\n| RSC | 服务端组件在服务端执行 | **Flight 载荷**（序列化元素树） |\n\n服务端组件不能用 `useState`、`useEffect`、浏览器 API。它可以直接 `await` 数据、碰密钥。产物默认不进客户端 JS 包。把这三条分开记：\n\n- 状态和 effect 依赖客户端 fiber 上的 hook，以及后面的 DOM。服务端组件没有这条。\n- `await` 和密钥留在服务端。浏览器包里默认看不到这段模块。\n- `'use client'` 标出边界。这边的模块才打进浏览器，成为客户端组件的 fiber。\n\n服务端传来的树里，客户端组件的位置是占位加引用。客户端再把这块接上。编码在 `packages/react-server/src/ReactFlightServer.js`，解码在 `packages/react-client/src/ReactFlightClient.js`。本仓库是 Vite + qiankun 的 SPA，没有 Flight 运行时。不要在 `apps/main` 里写 `'use server'`。\n\n把一次 `use(promise)` 按时间摊开，以后对源码就按这个顺序找：\n\n1. 组件执行到 `use`。Hooks dispatcher 里的实现看到 thenable 还没完成。\n2. 当前 fiber 抛出这个 thenable。和组件自己抛出 promise 一样，进 `ReactFiberThrow`。\n3. 最近的 `<Suspense>` 把子树换成 fallback。这次会 commit，所以你看得到等待界面。\n4. Promise 登记成 wakeable。resolve 之后用 Retry Lane 再调度一次 render。\n5. 再次执行到 `use`。这次返回结果，不再抛出。组件的 return 进入普通 diff。\n\n`use(SomeContext)` 在第 2 步就分岔：它去读 context，不抛出，所以没有 fallback。\n\n条件里可以写 `use`，是因为这条协议不占 hook 链表的固定槽位。`useState` 仍占槽位，次数变了就会对错。\n\n**最容易记混：** `use(promise)` 看起来像 Hook，却可以写在条件分支里。`useState` 仍然必须保持调用顺序。把 `use` 放进 `if` 是协议允许的；把 `useState` 放进 `if` 仍会把挂钩对错。\n\n## 中级\n\n你在客户端写的组件，19 仍然走第 7 章那条路：`setState` 入队，调度器按 Lane 挑选，`beginWork` 调和，commit 改 DOM。19 新增的是「这次更新从哪来」和「等数据时怎么暂停」。\n\n```jsx\nfunction Panel() {\n  const [n, setN] = useState(0)\n  return <button onClick={() => setN(n + 1)}>{n}</button>\n}\n```\n\n这个按钮的点击还是一次普通更新，不经过 Flight。数字变化仍发生在 commit。若你把读数据换成 `const data = use(promise)`，render 进行到这一行时，promise 未完成就会抛出，最近的 Suspense 显示出 fallback。promise 完成后按 Retry Lane 再跑一遍 render，`use` 这次返回数据，组件的 return 才进入 diff。这就是你看到的「先是等待界面，数据到了整块换成内容」，而不是按钮那种「同一个节点改文字」。\n\n表单再往前一步。`<form action={fn}>` 或 `useActionState` 把这次提交标成 transition 一类：可以打断，并带 pending。`useFormStatus` 从最近的 form fiber 读 pending。`useOptimistic` 在同一条 transition 里先改一条乐观队列，action 结束后对回真实 state。函数带 `'use server'` 时，浏览器不跑函数体，而是发请求调用服务端导出。SPA 里用不带 `'use server'` 的 async `action` 仍然合法：只走客户端 pending，不碰 RSC。`useActionState` 在 `ReactFiberHooks.js` 附近，本质是 reducer 加上挂起标记，和 `useState` 同一套 hook 链表，多了 action 队列。\n\nref 也更贴近你写的 props。19 起函数组件的 `ref` 出现在 `props.ref`，不必再包一层 `forwardRef`。调和器不再把函数组件的 ref 从 props 里剥掉。class 仍有自己的 ref 路径。你把 ref 传到函数组件上，在子组件里读 `props.ref`，这就是 19 的接法。\n\n另外两件和「页面上突然多出来的标签」有关，仍然走 host 配置，不另起调和器。客户端渲染 `<title>` / `<meta>` 时，`react-dom` 把它们提升到 `document.head`。`preload` / `prefetchDNS` 是资源提示，给框架在 render 时插入 hint。本仓库的业务组件很少直接写这些。\n\n表单那条再对一下你看到的 pending。提交瞬间按钮进入等待，是 transition 那条 Lane 还没 commit 完真实结果。`useOptimistic` 先让界面显示猜测值，action 结束再对回队列里算出来的 state。整个过程里 Fiber 的 begin / complete / commit 没有换，变的是更新被标成可打断，并且多了一条乐观队列。\n\n## 高级\n\n19.2 还有两件，现在记不住也能写页面。日常的 state、列表、请求，用 `useState` 和 Suspense 的心智就够。\n\n第一，`<Activity>`。对外叫 Activity，内部长期叫 Offscreen（`ReactFiberOffscreenComponent.js` 一类文件）。两种 mode：\n\n| mode | 行为 |\n| --- | --- |\n| `visible` | 正常显示，effect 挂载，更新按普通 Lane |\n| `hidden` | 子树隐藏，保留 state 和 DOM，effect cleanup，更新降到空闲 Lane |\n\n`{show && <A />}` 会卸掉 fiber，state 就没了。只写 CSS 隐藏时，effect 还在跑。Activity 是「节点留着，副作用拆掉」。实现上是给子树挂 Offscreen fiber：hidden 时 `childLanes` 走低优先级，commit 时对 effect 走卸载，节点不删。适合标签页、返回时还要表单和滚动位置。隐藏时界面上像 `display: none`，但定时器和订阅会停。\n\n第二，`useEffectEvent`。它把「像事件、但碰巧从 Effect 里触发」的函数从依赖数组里拆出去。每次 render 更新内部 ref 到最新闭包，函数身份保持稳定。只在定义它的组件或 Hook 的 Effect 里调用，不要当 prop 传来传去。`eslint-plugin-react-hooks` 会查。别为了消掉提示把什么都包进去。\n\n同期还有几条，写 SPA 时很少碰到：Performance Tracks 向浏览器性能面板上报调度轨道；`react-dom/server` 的 `resume` / `resumeAndPrerender` 把预渲染接着流式补完；RSC 的 `cache()` 可以用 `cacheSignal` 在作用域结束时 abort；`useId` 前缀调整为 `_r_`。React Compiler 是编译期自动插入 memo，不改 Fiber 算法，也不在 `react-reconciler` 里。本仓库没有强制开启。\n\n从 16 到 19.2，主干没有换。读新文件之前先在脑子里过一遍：\n\n```js\n// 元素 { type, props }                 一直都在\n// Fiber：child / sibling / return      ≥16.0\n// beginWork / completeWork / commit    ≥16.0\n// Hooks 链表挂在 memoizedState         ≥16.8\n// Lane + Scheduler + createRoot        ≥18.0\n// use / Flight / Actions               ≥19.0\n// Activity / useEffectEvent / resume   ≥19.2\n```\n\n19 的新文件大多是这条主干上的 tag 分支和服务端协议。现在记不住 Activity 的 mode 名字和 `useEffectEvent` 的限制，也能写页面。隐藏一块 UI 你仍可以用条件渲染，只是 state 会卸掉；要留下状态再去查 Activity。Effect 里需要最新闭包时，先把依赖写对，再考虑 `useEffectEvent`。\n\n19 拿掉的旧路径，读老文章时会对不上：`ReactDOM.render` / `hydrate`、字符串 ref、旧 Context（`childContextTypes`）、函数组件 `defaultProps` 的运行时。参数默认值代替 `defaultProps`。对照 Didact 时，`Didact.render(element, container)` 对应 18 以前的入口。用 19 的脑子翻译，写成 `createRoot(container).render(element)`。\n\n## 看完你应该能\n\n- 说明 19 仍是 Fiber + Lane，`use`、Flight、Actions、Activity 是加在这套机器上的。\n- 讲清 `use(promise)`：没完成就走 Suspense 那条抛出路径，完成后返回结果。\n- 区分 CSR、SSR、RSC 线上分别传什么，并知道本仓库的 SPA 不跑 Flight。\n- 说出 Activity 隐藏时留下 state 和 DOM，同时会卸掉 effect。\n- 指出函数组件的 ref 在 `props.ref` 上，`Didact.render` 对应到 19 要写成 `createRoot`。\n",A='# 9. Diff 算法\n\n对应 [卡颂第五章](https://react.iamkasong.com/diff/prepare.html)。Didact 只按下标比 `type`（[04](./04-commit-and-reconciliation.md)）。官方在 `ReactChildFiber.js` 的 `reconcileChildFibers`。算法从 16 到 19.2 没有换骨架。\n\n## 入门\n\n点名时老师只看同一排，不会拿前排的人和后排的人配对。React 比两棵树也是这样：只比兄弟这一排。完全比对两棵树是 O(n³)，1000 个节点就是十亿级比较。三条限制把复杂度压到 O(n)。\n\n同一时刻，一个宿主节点可能同时和四份描述有关：\n\n| 东西 | 角色 |\n| --- | --- |\n| **current Fiber** | 已经画在屏幕上的那份 |\n| **workInProgress Fiber** | 这次要生成、准备画上去的那份 |\n| **DOM 节点** | 宿主实例，`stateNode` |\n| **JSX / element** | 这次 `render()` 或函数组件的返回值 |\n\nDiff 拿 current Fiber 和这次的 JSX 比，生成 WIP Fiber，并打上 flags。真正的 `appendChild` 在 commit，不在这一步。\n\n三条限制可以各配一个你写过的情况。\n\n只比同级：把 `<div>` 里面的 `<span>` 挪到 `<div>` 外面，React 不会把原来的 span DOM 拎出来复用。旧的删掉，新的再建。跨层寻找的代价就是那个 O(n³)。\n\ntype 不同整棵拆掉：`<div><input /></div>` 换成 `<p><input /></p>`，输入框里打到一半的字会丢。因为 div 和 p 对不上，子树一起卸掉，不会单独把 input 救出来。\n\nkey 声明「还是同一个」：同一排 `li` 交换顺序时，key 相同的那一项继续用原来的 DOM。没写 key，就只能按下标比，下标 0 的人换了，就被当成另一个节点。\n\n```js\n// 1. 只比同级。跨层移动当成删掉再新建\n// 2. type 不同，整棵子树拆掉重建\n// 3. key 用来声明「还是同一个」\n```\n\n## 初级\n\n**第 1 步，先记三条限制，再看 key。** 节点跨层（`div` 里的 `span` 挪到外面）不尝试复用。`<div>` 换成 `<p>`，子孙全部卸掉重建，不递归去猜能不能挪。没有 key 时，列表换位会被当成「这个位置的 type 变了」。\n\n```jsx\n<div>\n  <p key="ka">ka</p>\n  <h3 key="song">song</h3>\n</div>\n```\n\n```jsx\n<div>\n  <h3 key="song">song</h3>\n  <p key="ka">ka</p>\n</div>\n```\n\n没有 key：第一个孩子从 `p` 变成 `h3`，第二个从 `h3` 变成 `p`，两次都拆掉重建。有 key：只交换顺序，DOM 复用。列表里用 index 当 key，一旦中间插入或删除，后面的 key 全错，等于废了第 3 条。\n\n**第 2 步，入口先看「同级有几个」。** `reconcileChildFibers(returnFiber, currentFirstChild, newChild)` 按新子节点的形状分支：\n\n| `newChild` | 走哪条 | 同级数量 |\n| --- | --- | --- |\n| 元素对象（`$$typeof === REACT_ELEMENT_TYPE`） | `reconcileSingleElement` | 单节点 |\n| `string` / `number` | `reconcileSingleTextNode` | 单节点 |\n| 数组 | `reconcileChildrenArray` | 多节点 |\n| 其它对不上 | `deleteRemainingChildren` | 全删 |\n\nFragment、Portal、Iterable 还有专门分支。心智相同：先看能不能当一个孩子，否则当列表。\n\n**第 3 步，单节点从左到右找唯一能复用的。** 从 `currentFirstChild` 顺着 `sibling` 看。`key` 相同（没写 key 则两边都是 `null`，也算相同）并且 `type` 相同，就 `useFiber` 复用 DOM，剩下的兄弟全部 `Deletion`。见 [卡颂 · 单节点](https://react.iamkasong.com/diff/one.html)。\n\n| 情况 | 删除范围 |\n| --- | --- |\n| **key 相同、type 不同** | `deleteRemainingChildren`：当前这个以及后面所有兄弟 |\n| **key 不同** | 只 `deleteChild` 当前这个，继续看下一个 sibling |\n\nkey 相同但 type 不同时，唯一候选已经废了，后面不可能再匹配这一个新节点，所以后面的兄弟一起删。页面是 `ul > li * 3`，更新成 `ul > p`，属于单节点 Diff。三个 `li` 逐个看能不能给这个 `p` 复用，对不上的打删除。\n\n| 更新前 | 更新后 | 复用？ |\n| --- | --- | --- |\n| `<div>ka</div>` | `<p>ka</p>` | 否。key 都是 `null`，type 变了 |\n| `<div key="xxx">` | `<div key="ooo">` | 否。key 已经不同 |\n| `<div key="xxx">` | `<p key="ooo">` | 否 |\n| `<div key="xxx">ka</div>` | `<div key="xxx">xiao</div>` | 是。复用 DOM，子文本走 Update |\n\n**第 4 步，多节点分两趟。** 同级是数组时，第一趟从左往右吃掉能原地复用的前缀。`key` 和 `type` 对上就复用，`lastPlacedIndex` 记下已经放到的最右旧位置。一旦对不上，跳出第一趟。第二趟把剩下的旧节点放进 Map（有 key 用 key，没 key 用下标），剩下的新节点逐个查表。\n\n查到且 type 对，就复用，并看旧下标和 `lastPlacedIndex`：旧节点要往右挪才打 `Placement`。往左移的情况靠别人插入自然挤过去，避免每个节点都移动。查不到就新建，标 `Placement`。Map 里最后还剩的旧节点标 `Deletion`。这是「尽量少动 DOM」的启发式，不是最优编辑距离。函数名随版本会变，两趟这个想法不变。\n\n用两个节点走一遍。旧列表是 `a`、`b`，新列表是 `b`、`a`，key 分别是 `"a"` 和 `"b"`。第一趟比较下标 0：旧的 `a` 和新的 `b` 对不上，前缀到此为止。第二趟 Map 里还有 `a` 和 `b`。新的第一个是 `b`，查表命中，type 也相同，复用 `b` 的 DOM。新的第二个是 `a`，同样复用。谁需要 `Placement`，看它的旧位置是不是落到了 `lastPlacedIndex` 右边。Didact 没有这第二趟，只按下标比 type，于是会把两个节点都当成变了，DOM 全部拆掉再建。\n\n官方有 key 时，这次更新主要是移动。没有 key 时，下标 0 的 type 若也不同，就更走拆建。所以 key 稳定，比「写了一个看起来唯一的字符串」更重要：中途插入或删除之后，后面的 key 不能跟着下标一起变。index 当 key 就会这样。\n\n**最容易记混：** key 相同只是「可以继续比 type」。type 不同仍然整棵拆掉。只写了 key、把 `div` 换成 `p`，DOM 不会留下来。\n\n## 中级\n\n你写的列表和条件渲染，最后都变成同级 Diff。`setState` 让函数再跑一遍，返回新的元素。调度器选中这一趟之后，`beginWork` 里调用 `reconcileChildFibers`。flags 打在 WIP 上，页面要等 commit 的 mutation 段才变，见 [07](./07-react-18-source.md)。\n\n```jsx\nfunction List({ items }) {\n  return (\n    <ul>\n      {items.map((item) => (\n        <li key={item.id}>{item.name}</li>\n      ))}\n    </ul>\n  )\n}\n```\n\n`items` 只是换了顺序时，同级是数组，走多节点。可以按这个顺序在脑子里走一遍：\n\n1. 第一趟从下标 0 比较。key 和 type 都能对上的前缀直接复用，`lastPlacedIndex` 记下已经放过的最右旧位置。\n2. 第一个对不上的地方停下来。剩下的旧 `li` 放进 Map，key 就是 `item.id`。\n3. 剩下的新项逐个查表。查到且仍是 `li`，复用原来的 DOM。需要往右挪的才标 `Placement`。\n4. Map 里最后没人认领的旧项标 `Deletion`，commit 时才从文档里拿掉。\n\n你在输入框里打字、列表没有整表闪一下，靠的就是第 3 步复用了 DOM。漏了 key，或者用了会变的 index，中间插入一项之后，后面的 `li` 会在 Map 里对错人，输入状态跟着错位。若某一项从 `<li>` 换成 `<div>`，type 不同，这一项的子树拆掉重建。\n\nFiber 上 current 是屏幕那排 `li`，WIP 是这次算出来的那排。`stateNode` 只有在复用成功时才指着原来的 DOM。flags 打在 WIP 上，页面要等 commit 的 mutation 段才变，见 [07](./07-react-18-source.md)。\n\n单节点的例子是：原来 `ul` 下面有三个 `li`，更新后 `ul` 下面只剩一个 `p`。新子节点是单个元素，走 `reconcileSingleElement`，不会进数组那两趟。三个 `li` 顺着 `sibling` 逐个看，key 和 type 都对不上这个 `p`，于是打删除。`p` 作为新节点插入。你看到整行列表换成一段文字，就是这条，而不是多节点的换序。\n\n`setState` 在这里的角色只是让函数再返回一棵新元素。调度器决定这一趟算不算。Fiber 的 current 仍是屏幕上那排 `li`，WIP 是这次要提交的 `p`。flags 打完，mutation 段才 `removeChild` 和 `appendChild`。渲染次数和 Lane 在 [10](./10-state-update.md)，这一篇只回答「哪些 DOM 可以留下来」。\n\n## 高级\n\n产出标记的两处细节，现在记不住也能写页面。你写列表时给稳定的 `key`、让同一位置的 `type` 保持稳定，行为就已经对了。\n\n第一，三种标记各写在哪。`Placement` 表示插入，移动也走它。`Update` 表示同一个节点改 props。`Deletion` 打在 current 那一侧，挂到父 fiber 的 `deletions` 上。commit 才 `appendChild` / `removeChild`。读源码时搜 `placeChild`（决定要不要 `Placement`）、`updateSlot` / `updateFromMap`（第二趟）。\n\n第二，mount 和 update 共用一套实现，差别是 `shouldTrackSideEffects`。`mountChildFibers` 在 current 为空时不打 `Placement`，避免首屏每个节点插入一次。`reconcileChildFibers` 在更新时才记录这些副作用。首屏仍能出现，是因为根上那一次插入把 complete 阶段拼好的离屏 DOM 放进容器。文件都在 `packages/react-reconciler/src/ReactChildFiber.js`。搜 `reconcileSingleElement`、`reconcileChildrenArray`、`placeChild`、`updateSlot`、`updateFromMap` 就能对上上面的两趟。\n\n现在记不住 `lastPlacedIndex` 的左右规则，也能写页面。列表给稳定 `key`，同一位置不要无故更换 `type`。移动和插入的具体标记，等页面上出现「不该卸载的状态被卸了」再回来查。\n\n首屏那一次插入发生在根上。子节点在 complete 阶段已经在内存里拼成离屏 DOM，commit 只把这棵子树挂进容器一次。所以打开页面时，不会看见每个 `li` 各自插入一次。\n\n## 看完你应该能\n\n- 用「只比同级、type 不同就拆子树、key 表示还是同一个」解释 Diff 为什么是 O(n)。\n- 说出单个元素走单节点，数组走两趟：先吃前缀，再查 Map。\n- 判断一个小例子能不能复用：先看 key，再看 type。\n- 说明没有稳定 key 时，列表中间插入会让后面的节点对错位。\n- 指出 Diff 只打标记，DOM 的插入和删除发生在 commit。\n',j="# 10. 状态更新\n\n对应 [卡颂第六章](https://react.iamkasong.com/) 实现篇「状态更新」。Didact 的 `setState` 是：把 action 推进数组，再从根排一次工作（[05](./05-function-components-and-hooks.md)）。官方把「一次更新」做成 Update 对象，接成链表或环，再按优先级决定这一轮算不算它。16 用 expirationTime，**≥18** 用 Lane。\n\n卡颂书里的入口还是 `ReactDOM.render` / `this.setState`。19 只保留 `createRoot().render`。class 的 `setState` 仍在，新代码走 Hooks。内部入队的方式还在。\n\n## 入门\n\n`setState` 像往信箱里塞一封信，不是当场把告示牌上的字刮掉重写。下一班邮差（下一次 render）才拆信，按信里的内容算出新的 state，再交给调和，最后在 commit 里改页面。\n\n你在 `setState` 下一行读到的，仍是这一次 render 的值。信还在箱子里。没有「立刻改 `this.state`」这条路。payload 要等下一轮 `processUpdateQueue` 才 fold 进 `memoizedState`。\n\n顺着箭头看，每一步对应你能观察到的一件事：\n\n1. 触发。`root.render`、`this.setState`、`useState` 的 dispatch，最后都变成「某个 fiber 上多了一条 Update」。\n2. 创建。对象上有 `payload`（新状态或函数）、`lane`（这一次有多急）、`next`（队列里的下一条）。\n3. 入队。class 接到 `fiber.updateQueue`，函数组件接到 `hook.queue`。入队本身不改屏幕。\n4. 登记根。`pendingLanes` 并上这条 lane，`ensureRootIsScheduled` 让调度器知道这棵树有活。\n5. 计算。render 里 class 走 `processUpdateQueue`，函数组件走 `updateReducer`。这时组件函数才看到新值。\n6. 提交。commit 改 DOM。你看见按钮文字变了，是这一步，不是第 1 步。\n\n```js\n// 触发（render / setState / dispatch）\n//   → 创建 Update { payload, lane, next }\n//   → 接到 fiber.updateQueue 或 hook.queue\n//   → 根 pendingLanes 并上这条 lane\n//   → ensureRootIsScheduled\n//   → render 时 processUpdateQueue / updateReducer\n//   → commit 才改 DOM\n```\n\n## 初级\n\n**第 1 步，看清 Update 上有什么。** class 组件在 `ReactFiberClassUpdateQueue.js`。概念上是：\n\n```js\nconst update = {\n  lane,\n  tag, // UpdateState / ReplaceState / ForceUpdate / CaptureUpdate\n  payload, // setState 的对象或函数；render 的元素\n  callback, // setState 的第二个参数\n  next: null,\n}\n```\n\n`fiber.updateQueue` 上是环形链表。`shared.pending` 指向最后一次入队的节点，它的 `next` 指向这一批的第一个。插到环上是 O(1)，不用走到链表尾巴。函数组件的 hook 上也有 `queue.pending`，同样是环。\n\n环在 render 时要剪开，否则会转个不停：\n\n1. 从 `pending` 找到这一批的头，把环拆成一条链。\n2. 按当前 `renderLanes` 过滤。lane 不在这趟里的 Update 留在 `baseQueue`。\n3. 命中的 payload 按顺序 fold 进 `memoizedState`。\n\n高优先级的点击可以先收完并 commit。过渡那几张单还在 `baseQueue` 里，并没有被扔掉。这就是「高优先级先生效，低优先级的 payload 稍后补算」。Didact 的数组做不到按车道跳过。\n\n`useState` 就是这样一个 `useReducer`：payload 是函数就 `payload(state)`，否则把它当作新的 state。class 的 `payload` 还可以是一部分 state。tag 用来区分 `UpdateState`、`ReplaceState`、`ForceUpdate`、`CaptureUpdate`。`callback` 是 `setState` 的第二个参数，在 commit 之后调用。\n\n**第 2 步，render 时把环剪开，再按这一趟的车道过滤。** 上面三步就是全部。Lane 不在这趟里的 Update 跳过，等这次高优先级 commit 完再算。\n\n**第 3 步，不同 API 进同一条流水线。** 差别只是入队点。\n\n| API | 入队点 | 备注 |\n| --- | --- | --- |\n| `root.render(element)` | HostRoot 的 `updateContainer` | 18+ 替代 `ReactDOM.render` |\n| `this.setState` / `this.forceUpdate` | class fiber 的 `enqueueUpdate` | payload 是部分 state 或函数 |\n| `useState` / `useReducer` 的 dispatch | `dispatchSetState` / `dispatchReducerAction` | 队列空且新值和当前值相同，可以不调度 |\n| 事件里多次 `setState` | 同一 Lane，合并成一次 render | 18 起 timeout / Promise 里也批；17 只有事件里批 |\n\n`dispatchSetState` 有一条 eager 路径：队列是空的，并且算出来的 `eagerState` 和当前 state 一样，就不再调度。`flushSync` 强制走同步 Lane，绕开批处理。\n\nrender 时的 fold 可以想成收银。这一趟 `renderLanes` 是「现在收哪些单」。单子上的 lane 不在这趟里，就留在 `baseQueue`，下次再收。在这趟里的，按队列顺序算进 `memoizedState`。高优先级的点击可以先收完并 commit，过渡那几张单还在箱子里，并没有被扔掉。\n\n**最容易记混：** 批处理合并的是「渲染次数」。同一次事件里写 `setN(n + 1)` 两次，两次闭包读到的都是这一次 render 的 `n`，不会变成加 2。要按上一张单的结果接着算，写成 `setN(c => c + 1)`，render 时才会沿队列 fold。`setState` 下一行立刻读 `n`，读到的仍是这一次渲染的值。\n\n## 中级\n\n点击按钮时，你看到的延迟和合并，都发生在入队和调度，不发生在 JSX 那一行。\n\n```jsx\nfunction Counter() {\n  const [n, setN] = useState(0)\n  return (\n    <button\n      onClick={() => {\n        setN((c) => c + 1)\n        setN((c) => c + 1)\n      }}\n    >\n      {n}\n    </button>\n  )\n}\n```\n\n两次 `setN` 都调用 `dispatchSetState`。它们带上同一条 Lane（这次点击多半是同步那一档），Update 接在 hook 的环上。`ensureRootIsScheduled` 发现根已经排过，调度器只醒来一次。render 时 `updateReducer` 把两条函数依次应用到 state 上，`n` 加 2。然后 `beginWork` 里的 `reconcileChildren` 拿新元素去做 Diff（[09](./09-diff.md)），按钮 type 没变，打更新标记。commit 才改按钮上的文字。\n\n`requestUpdateLane` 看当时的执行上下文：离散输入（click）走向高优先级或 Sync；包在 `startTransition` 里走 Transition Lane；普通 `setState` 走 Default Lane。对齐 [07](./07-react-18-source.md)。同一事件里 Lane 相同，所以只醒一次，这就是批。18 把批从「仅合成事件」扩到其它地方，内部仍是「同 Lane 的 Update 挂在同一条队列上」。\n\n若一个低优先级的渲染算到一半，用户又点击了，WIP 丢掉。点击这条先算、先 commit。低优先级那些 Update 还在 queue 里，高优先级 commit 之后再开一趟 render 把它们算完。等太久会过期，被抬到同步，防止永远轮不上。你感觉「过渡里的大更新让路给了点击，过一会儿大更新还是出现了」，就是这条。半成品 fiber 不会和点击结果拼在一起。\n\n和 Didact 比，差在队列和「算不算这一趟」：\n\n| Didact | 官方 |\n| --- | --- |\n| 模块级数组 `hook.queue` | fiber 或 hook 上的环 |\n| 每次 `setState` 从根把整棵树重做 | 有 Lane 才进这趟 `renderLanes`，bailout 可跳过子树 |\n| 中途又来更新就扔掉 WIP 从头来 | 同优先级合并；高优先级打断后，低优先级的 Update 仍在队列里 |\n| 教学里主要是函数形式的 action | class 还有 replace、以及 Error Boundary 用的捕获更新 |\n\n`root.render(element)` 走的是 HostRoot 的 `updateContainer`，payload 是那棵新元素，不是组件里的 `useState`。它和按钮的 `setN` 最后都变成「根被调度」。区别是入队点：一个在根上，一个在 hook 的 `queue.pending` 上。\n\n## 高级\n\n两件读 19 源码和查 bug 时才需要的细节。现在记不住也能写页面。函数形式的 `setState`、别在渲染期间乱改外部变量，日常就够。\n\n第一，书和现在的入口名字不一样。卡颂演示的是 `ReactDOM.render` 触发的 HostRoot 更新，以及 class `setState` 的函数。读 19 时去搜 `updateContainer`、`dispatchSetState`、`enqueueConcurrentHookUpdate`。class 的 `processUpdateQueue` 还在；函数组件的平行逻辑在 `updateReducer`。别把 `legacyRenderSubtreeIntoContainer` 当成主路径。\n\n第二，开发环境 Strict Mode 会把某些 render 跑两遍，用来模拟打断之后重做。updater 函数可能执行两次，它必须是纯的。`setCount(c => c + 1)` 可以。`setCount(c => { window.x++; return c + 1 })` 会把外部变量改乱。你在控制台看到数字加了两次、外部计数却跳了四下，先检查函数里有没有副作用，再去怀疑队列丢了更新。\n\n`flushSync` 会强制走同步 Lane，把这一次从批处理里摘出来。能不用就不用。它存在，是因为有的测量必须在浏览器绘制前看到 DOM。日常点击不需要它。\n\n现在记不住 `baseQueue` 和 `shared.pending` 的环怎么接，也能写页面。你记住三句：更新是入队；函数形式按顺序 fold；同一条 Lane 里多次 `setState` 合成一次渲染。\n\n把这一章和 Diff 接起来就是整条更新。Update 算出新的元素树，`beginWork` 里调和子节点，Diff 打 flags，commit 改 DOM。中间任何一次「屏幕还是旧的」，都说明还停在入队或 render，还没进 commit。\n\n你在组件里可以这样自查。\n\n下一行读到旧值：更新还在队列里。同一次点击写了两次函数形式的 `setState`，屏幕只跳一次、数字加二：两条 Update 进了同一条 Lane，render 时按顺序 fold。过渡里的大列表先让路给点击、过一会儿又出现：低优先级的 Update 还在队列里，高优先级 commit 之后补算。\n\n这三句对上的分别是入队、同一条 Lane 上的批处理、以及高优先级打断后的补算。\n\n写页面时先用这三句解释现象，再决定要不要打开 `ReactFiberHooks.js`。调度器和 Diff 的细节在第 7 篇和第 9 篇，这一篇只负责「更新怎么进队列、什么时候被算进去」。\n\n## 看完你应该能\n\n- 把 `setState` 说成「入队，下次 render 再算」，并解释下一行为什么还是旧值。\n- 说出 Update 上有 payload 和 lane，队列是一个环，render 时按这一趟的 Lane 过滤。\n- 区分同一批里的 `setN(n + 1)` 和 `setN(c => c + 1)`：前者读的是这一次渲染的 `n`。\n- 说明多次 `setState` 进同一条 Lane 时，调度器只渲染一次。\n- 讲清高优先级会丢掉算到一半的树，低优先级的更新还在队列里，稍后补算。\n",M=`# React 源码

这不是用法教程。用法在 [reactjs](../reactjs/README.md)。你已经会写组件。这套笔记只回答：你写下的 JSX、\`setState\`、列表，在源码里被哪一段接住。

读法是自顶向下，再落到代码：

1. **理念**（为什么要可中断）：CPU 掉帧 + IO 延迟 → 时间切片 / Suspense
2. **迷你实现**（怎么跑通）：[Didact](https://pomb.us/build-your-own-react/)
3. **真实架构**（官方怎么拆）：[《React技术揭秘》](https://react.iamkasong.com/) 的 Scheduler / Reconciler / Renderer
4. **当前主线**：facebook/react **19.2**（Lane、\`use\`、RSC、Activity）

卡颂那本书写到 **v17.0.0-alpha**（站点说明），Concurrent 后半（打断、batchedUpdates、Suspense）当时标的是未完成。理念、Fiber、「递/归」、commit 三子阶段、Diff、Update、Hooks 链表到今天仍然适用；入口 API、\`effectTag\` → \`flags\`、expirationTime → Lane、19 的 Flight 要以本笔记 6–8 章为准。

本仓库前端是 **React 19.2**。读源码以 [github.com/facebook/react](https://github.com/facebook/react) 的 \`main\` / \`19.2.x\` 为准。

建议：1（理念+地图）→ Didact 2–5 → 6 对照官方 → 9 Diff / 10 Update → 7–8。已经会 Fiber 的人可以从 [01](./01-version-timeline.md) 跳到 6，再补 9、10。

| 顺序 | 文档 | 内容 | 版本基线 |
| --- | --- | --- | --- |
| 1 | [架构时间线](./01-version-timeline.md) | 理念、15/16 分层、Stack → Fiber → Lane → RSC | 查阅 |
| 2 | [\`createElement\` 与递归 \`render\`](./02-createElement-and-render.md) | JSX、元素对象、第一次画到 DOM | 对应 **≤15** 心智 |
| 3 | [可中断循环与 Fiber](./03-concurrent-and-fibers.md) | 工作单元；Fiber 三层含义 | Fiber **≥16.0** |
| 4 | [Render / Commit 与调和](./04-commit-and-reconciliation.md) | 双缓冲、「递/归」、\`effectList\` | **≥16.0** |
| 5 | [函数组件与 \`useState\`](./05-function-components-and-hooks.md) | dispatcher、hooks 链表 | **≥16.8** |
| 6 | [Didact 对照真实源码](./06-map-to-real-source.md) | \`beginWork\` / \`completeWork\` 落点 | 16.8–17 |
| 7 | [React 18：Lane 与并发](./07-react-18-source.md) | Scheduler、Lane、commit 三子阶段 | **≥18.0** |
| 8 | [React 19 / 19.2](./08-react-19-source.md) | \`use\`、RSC、Actions、Activity | **19.0 / 19.2** |
| 9 | [Diff 算法](./09-diff.md) | 三条限制、单节点 / 多节点 | **≥16.0** |
| 10 | [状态更新](./10-state-update.md) | Update 链表、\`setState\`、优先级 | **≥16**；Lane **≥18** |

文中版本标记与用法笔记相同：

- **≥16.8**：该版本起源码里就有这条路径
- **仅 16.x / 17 书中写法**：后来被 Lane / flags 替换，读卡颂或老 tag 才看得到原字段名
- 迷你实现里的名字（\`parent\`、\`effectTag\`、\`requestIdleCallback\`）会标明真实源码里的对应物

[《React技术揭秘》](https://react.iamkasong.com/) 按理念篇 / 架构篇 / 实现篇排。本笔记不另起一套目录，把对应关系钉在这里：

| 卡颂 | 本笔记 |
| --- | --- |
| 理念：CPU / IO、时间切片 | [01](./01-version-timeline.md) |
| 老架构（15 两层）/ 新架构（16 三层） | [01](./01-version-timeline.md) |
| Fiber 心智、实现、工作原理 | [03](./03-concurrent-and-fibers.md)、[04](./04-commit-and-reconciliation.md) |
| 文件结构、JSX、调试 | [01](./01-version-timeline.md)、[02](./02-createElement-and-render.md) |
| render：\`beginWork\` / \`completeWork\` | [04](./04-commit-and-reconciliation.md)、[06](./06-map-to-real-source.md) |
| commit：before mutation / mutation / layout | [07](./07-react-18-source.md) |
| Diff：单节点 / 多节点 | [09](./09-diff.md) |
| 状态更新、Update、优先级、\`setState\` | [10](./10-state-update.md) |
| Hooks 理念、数据结构、\`useState\`/\`useEffect\` | [05](./05-function-components-and-hooks.md) |
| Concurrent：Scheduler、Lane | [07](./07-react-18-source.md) |
| （书未写完）打断、batchedUpdates、Suspense | [07](./07-react-18-source.md)、[08](./08-react-19-source.md) 的 \`use\` |

机制按章分开放，读的时候对这张索引，同一套字段只在它的主章里展开：

| 机制 | 主章 |
| --- | --- |
| JSX、\`ReactElement\` 的 \`type\` / \`props\` / \`key\` / \`ref\` | [02](./02-createElement-and-render.md) |
| 旧的递归 \`render\` 为什么停不下来 | [02](./02-createElement-and-render.md) |
| Fiber 上的常见字段 | [03](./03-concurrent-and-fibers.md) |
| 工作循环、做到一个节点可以让出 | [03](./03-concurrent-and-fibers.md) |
| \`current\` 与 \`workInProgress\` 双缓冲 | [04](./04-commit-and-reconciliation.md) |
| \`beginWork\` / \`completeWork\` | [04](./04-commit-and-reconciliation.md)、[06](./06-map-to-real-source.md) |
| commit 的 mutation、layout、passive | [04](./04-commit-and-reconciliation.md)、[07](./07-react-18-source.md) |
| 同类型复用、\`key\`、列表 diff | [09](./09-diff.md) |
| Hooks 链表、dispatcher | [05](./05-function-components-and-hooks.md) |
| \`useState\` 的 update 队列、批处理 | [10](./10-state-update.md) |
| bailout | [06](./06-map-to-real-source.md) |
| Lane、对照 \`expirationTime\` | [07](./07-react-18-source.md) |
| Scheduler 时间切片 | [07](./07-react-18-source.md) |
| 并发根、\`startTransition\` | [07](./07-react-18-source.md) |
| \`use\`、Activity、Server Components 在架构里的位置 | [08](./08-react-19-source.md) |

## 入门

### 先看两道瓶颈

大应用跟手与否，只卡在算得太久和等得太久。

| 瓶颈 | 你看见的 | 后面哪一章接 |
| --- | --- | --- |
| CPU | 大树一次算完，超过一帧大约 16.6ms，点击没机会进来 | [01](./01-version-timeline.md)、[03](./03-concurrent-and-fibers.md) |
| IO | 数据在路上，界面空白或 loading 闪一下 | [01](./01-version-timeline.md)、[08](./08-react-19-source.md) 的 \`use\` |

### 第 1 篇只记换轨

[架构时间线](./01-version-timeline.md) 用来认「这一站引擎换了没有」。

\`\`\`js
// 15：调和完一个节点就改 DOM，调用栈要一口气走完
// 16：节点改成 Fiber 链表
// 18：createRoot 把「停下、以后再续」变成默认入口
\`\`\`

### 第 2 篇只记纸条

[\`createElement\` 与递归 render](./02-createElement-and-render.md) 用来认元素和第一次画上页面。

\`\`\`jsx
const element = <h1 title="foo">Hello</h1>
\`\`\`

\`\`\`js
{ type: 'h1', props: { title: 'foo', children: 'Hello' } }
\`\`\`

### 递归不返回，点击就插不进来

树有多深，这次调用栈就有多深，浏览器要等整段递归结束才处理下一次点击。

\`\`\`js
// 建节点 → 抄属性 → 递归每一个 child → appendChild
// 最外层 render 返回之前，这一帧的 JS 不结束
\`\`\`

### 版本标记怎么认

路径从哪一版就在，和字段名后来被换掉，是两种标记。

| 标记 | 意思 |
| --- | --- |
| **≥16.8** | 该版本起源码里就有这条路径 |
| **仅 16.x / 17 书中写法** | 后来换成 Lane 或 \`flags\`，读卡颂或老 tag 才对得上原名 |

### 教学名字先别和源码名字混背

迷你实现里的 \`parent\`、\`effectTag\`、\`requestIdleCallback\`，到对应那一篇再对真实字段。

\`\`\`js
// parent        → return          见 03
// effectTag     → flags           见 04、06
// requestIdleCallback → scheduler 见 03、07
\`\`\`

## 初级

### 工作单元是堆上的一个节点

[03](./03-concurrent-and-fibers.md) 把递归拆成循环，每次处理一个 Fiber。

| 指针 | 指向 |
| --- | --- |
| \`child\` | 第一个子节点 |
| \`sibling\` | 下一个兄弟 |
| \`return\` | 父节点 |

### Render 停得下，Commit 不停

[04](./04-commit-and-reconciliation.md) 把改 DOM 从循环里挪走。

\`\`\`js
// render：在内存里建下一棵树，nextUnitOfWork 可以停
// commit：appendChild / 改属性 / 删除，一次做完
\`\`\`

### 屏幕上的树和正在算的树成对

\`current\` 是已经画出来的那棵，\`workInProgress\` 是这一轮的草稿纸，对应节点用 \`alternate\` 互指。

\`\`\`js
wipRoot.alternate = currentRoot
// commit 成功后 currentRoot = wipRoot
\`\`\`

### 函数组件的账本在 fiber 上

[05](./05-function-components-and-hooks.md) 里，函数自己没有 DOM，\`useState\` 靠调用顺序对上上一次的挂钩。

\`\`\`jsx
function Counter() {
  const [n, setN] = useState(0)
  return <button onClick={() => setN(n + 1)}>{n}</button>
}
\`\`\`

### 这三句分给三篇

按钮、数字、点击各自落在不同的章节，读的时候按这张表对。

| 现象 | 落点 |
| --- | --- |
| 按钮是 host 节点 | [03](./03-concurrent-and-fibers.md) 的 \`stateNode\` |
| \`n\` 住在 Counter 那条 fiber 上 | [05](./05-function-components-and-hooks.md) |
| 点击排一次新的 render，commit 才改文字 | [04](./04-commit-and-reconciliation.md)、[10](./10-state-update.md) |

## 中级

### 调用栈能对上官方函数名

[06](./06-map-to-real-source.md) 把 Didact 的一个函数拆成向下和向上。

\`\`\`js
// performUnitOfWork
//   beginWork → updateFunctionComponent → renderWithHooks → 你的函数
//   没有 child → completeWork
\`\`\`

### 列表只比同一排

[09](./09-diff.md) 用三条限制决定 DOM 能不能留下来。

| 限制 | 你写组件时的后果 |
| --- | --- |
| 只比同级 | 跨层挪动会删掉再新建 |
| \`type\` 不同整棵换掉 | 外层标签一换，里面没提升的输入状态会丢 |
| \`key\` 声明还是同一个 | 漏了 key，中间插入会让后面的输入错位 |

### 更新是往队列里放一封信

[10](./10-state-update.md) 里，\`setState\` 的下一行仍是这一次 render 的值。

\`\`\`js
// dispatch → Update 入队 → ensureRootIsScheduled
// 下一轮 render 才 fold 进 memoizedState
// commit 才改 DOM
\`\`\`

### 七句对上七处

每一句只在它的主章里讲完，这里用来串顺序。

| 句 | 主章 |
| --- | --- |
| 元素是 \`{ type, props }\`，上面还有 \`key\`、\`ref\` | [02](./02-createElement-and-render.md) |
| Fiber 把调用栈摊成链表 | [03](./03-concurrent-and-fibers.md) |
| Render 打标，Commit 改 DOM | [04](./04-commit-and-reconciliation.md) |
| hooks 挂在 \`memoizedState\` 链表上 | [05](./05-function-components-and-hooks.md) |
| props 没变可以 bailout | [06](./06-map-to-real-source.md) |
| Lane 和 Scheduler 决定谁先做、做多久 | [07](./07-react-18-source.md) |
| Diff 靠 \`key\` 和 \`type\` | [09](./09-diff.md) |

## 高级

### 并发入口和两套号码

[07](./07-react-18-source.md) 把「何时让出」和「这一趟算哪些更新」拆开。

| 套 | 管什么 |
| --- | --- |
| \`createRoot\` 的并发根 | 工作循环可以在时间片到了时停 |
| Scheduler | 大约 5ms 一片，用 \`MessageChannel\` 续跑 |
| Lane | 点击和 \`startTransition\` 可以同时挂在树上 |
| commit 子阶段 | mutation 改 DOM，layout 在绘制前，passive 在绘制后 |

### 19 加在同一条路上

[08](./08-react-19-source.md) 的新能力和 Fiber 主路径的关系就这几行。

\`\`\`js
// use：没准备好的 Thenable 走 Suspense 那条抛出
// Flight：服务端送来的是序列化元素树
// Actions：异步提交收成 transition
// Activity：藏起子树时留下 state 和 DOM，卸掉 effect
\`\`\`

### 本仓库走浏览器这条入口

\`apps/*\` 用 Vite，入口是 \`react-dom/client\` 的 \`createRoot\`。

\`\`\`js
// 页面走 CSR
// 搜 'use server' 不该有结果
// Flight 在官方的 react-server / react-client
\`\`\`

### 书里没写完的后半落在 7 和 8

打断、自动批处理、Suspense 分别能在这两章对上名字。

| 书里标成未完成的 | 本笔记 |
| --- | --- |
| 高优先级打断低优先级 | [07](./07-react-18-source.md) 丢掉 WIP，低优先级的 Update 还在队列 |
| batchedUpdates | [10](./10-state-update.md)，18 起扩到 timeout 和 Promise |
| Suspense | [07](./07-react-18-source.md) 的抛出路径，[08](./08-react-19-source.md) 的 \`use\` |

## 看完你应该能

- 按上面的表排出阅读顺序，并说出每一篇只要弄懂的那一句。
- 用自己的话讲清：元素带着 \`type\`、\`props\`、\`key\`、\`ref\`，Fiber 让渲染可以暂停，Commit 才改页面。
- 指出卡颂哪一块对应本笔记的哪一篇，以及书里没写完的并发后半在 7、8 章。
- 说明本仓库是 19.2 的浏览器渲染，源码主线仍是 18 的 Lane 和调度器，RSC 要另看第 8 章。
- 拿着「机制索引」知道某个字段该在哪一章追，避免在每一篇里把同一套队列再讲一遍。
`,N="# 1. React 版本时间线与特性对照\n\nReact 的大版本，不是每年换一个新框架。今天每天用的很多 API，是在 **16.x 的小版本**里加上的。Hooks 是 16.8，不是 17。\n\n下面的表留着查。先看版本号、年份和「一句话」。写到某个 API，再对那一行。补丁号（如 19.2.7）一般是安全和回归修复，不引入新写法。本仓库在用 **19.2**。\n\n### 大版本一览\n\n| 版本 | 稳定发布时间 | 一句话 |\n| --- | --- | --- |\n| 0.14 | 2015 | `react` 与 `react-dom` 拆包；函数组件出现 |\n| 15 | 2016-04 | 主要是堆栈调和器上的改进，API 变化不大 |\n| **16.0** | 2017-09 | **Fiber** 重写；Fragments、Error Boundary、Portal、自定义 DOM 属性 |\n| 16.3 | 2018-03 | 新 Context、`createRef`、`forwardRef`、新生命周期 |\n| 16.6 | 2018-10 | `memo`、`lazy`、`Suspense`（代码分割）、`contextType` |\n| **16.8** | 2019-02 | **Hooks 稳定** |\n| 16.9 | 2019-08 | `UNSAFE_` 前缀；`<Profiler>` |\n| **17.0** | 2020-10 | 「无新特性」大版本；事件委托改挂到根节点；为渐进升级铺路 |\n| 17 + 新 JSX 运行时 | 2020-10 配套 | 不必 `import React from 'react'` 才能写 JSX |\n| **18.0** | 2022-03 | **并发渲染**、`createRoot`、自动批处理、若干新 Hook |\n| 18.3 | 2024 | 为升 19 打的弃用警告 |\n| **19.0** | 2024-12 | Actions、`use`、RSC 稳定、ref 作 prop、文档 metadata |\n| 19.1 | 2025-03 | 稳定补强 |\n| **19.2** | 2025-10 | `Activity`、`useEffectEvent`、Performance Tracks；本仓库在用 |\n\n### 组件模型\n\n| 知识点 | 版本 | 说明 |\n| --- | --- | --- |\n| 函数组件（无 state） | **≥0.14** | 当时叫 stateless function |\n| 类组件 `React.Component` | **≥0.13 / 0.14** | ES6 class；15/16 仍是主流写法 |\n| 类组件 `PureComponent` | **≥15.3** | 浅比较 props/state |\n| Hooks 函数组件可以有状态 | **≥16.8** | 今日默认写法 |\n| `memo` | **≥16.6** | 函数组件浅比较，对标 PureComponent |\n\n### JSX 与渲染入口\n\n| 知识点 | 版本 | 说明 |\n| --- | --- | --- |\n| JSX | 一开始 | 需 Babel/TS 编译 |\n| `React.createElement` | 一开始 | JSX 的编译目标（经典运行时） |\n| 新 JSX 运行时 `jsx()` | **≥17** | `jsx: react-jsx`；不必为了 JSX 引入 `React` |\n| `ReactDOM.render` | 经典 | **18 弃用，19 移除** |\n| `createRoot` / `root.render` | **≥18.0** | 并发特性的入口 |\n| `hydrate` | SSR 经典 | **18 起改用 `hydrateRoot`** |\n\n### 状态与副作用\n\n| 知识点 | 版本 |\n| --- | --- |\n| `this.state` / `setState`（class） | 早期 |\n| `useState` `useEffect` `useContext` `useRef` `useReducer` `useMemo` `useCallback` `useLayoutEffect` `useImperativeHandle` `useDebugValue` | **≥16.8** |\n| `useId` `useTransition` `useDeferredValue` `useSyncExternalStore` `useInsertionEffect` | **≥18.0** |\n| `use` `useOptimistic` `useActionState` `useFormStatus` | **≥19.0** |\n| `useEffectEvent` | **≥19.2** |\n\n### 数据流与组合\n\n| 知识点 | 版本 |\n| --- | --- |\n| props / children / 单向数据流 | 一开始 |\n| 旧 Context（`getChildContext`） | 早期；**19 移除** |\n| 新 Context（`createContext`） | **≥16.3** |\n| `contextType`（class 订阅单个 context） | **≥16.6** |\n| `createRef` | **≥16.3**（取代字符串 ref、callback ref 仍可用） |\n| `forwardRef` | **≥16.3**；**19 起多数场景不必再用**（ref 是普通 prop） |\n| Portal | **≥16.0** |\n| Fragments `<>` | **16.0** 长语法；**16.2** 短语法 |\n| Error Boundary | **≥16.0**（只有 class；函数组件至今无官方等价物，常用包模拟） |\n\n### 并发、懒加载、服务端\n\n| 知识点 | 版本 |\n| --- | --- |\n| Fiber 架构 | **16.0** |\n| `React.lazy` + `Suspense` 切代码 | **≥16.6** |\n| `Suspense` 等数据（非官方框架里能力有限） | **18** 部分；**19** 与 RSC/`use` 更完整 |\n| Concurrent rendering / `startTransition` | **≥18.0** |\n| Automatic batching 在异步里也批 | **≥18.0** |\n| React Server Components | 18 实验；**19.0 稳定**（通常靠 Next 等框架，不单用 CRA） |\n| Form Actions / `<form action={fn}>` | **≥19.0** |\n| `<Activity>` | **≥19.2** |\n| React Compiler 1.0 | **2025-10**（编译器，不是 React 运行时大版本） |\n\n### 明确废弃 / 移除（读老代码时用）\n\n| API | 废弃 | 移除 | 替代 |\n| --- | --- | --- | --- |\n| `ReactDOM.render` / `unmountComponentAtNode` | 18 | **19** | `createRoot` / `root.unmount` |\n| 字符串 ref `ref=\"foo\"` | 很早 | **19** | `useRef` / `createRef` |\n| 旧 Context API | 16.3 起不推荐 | **19** | `createContext` |\n| `componentWillMount` 等未加 `UNSAFE_` 的名 | **16.9** 弃用 | 后续逐步 | `componentDidMount` 或 Hooks |\n| `UNSAFE_componentWillMount` 等 | 16.9 起带前缀 | 仍能见到 | 迁到新生命周期或函数组件 |\n| `defaultProps` 在函数组件上 | 19 更强调参数默认值 | 函数组件上弱化 | `function C({ n = 1 })` |\n| `PropTypes` 内置 | 15.5 拆到 `prop-types` | — | TypeScript |\n| `mixins` | 早期 | 实质死亡 | HOC / Hooks / 组合 |\n| `findDOMNode` | 不推荐已久 | 尽量不用 | ref |\n| `react-test-renderer` 若干旧 API | 随 19 | 看 changelog | `@testing-library/react` |\n\n表上面的版本号和年份按发布来。下面按大版本说，写页面时会用到哪一格。\n\n## 入门\n\n日常新代码落在两格：**16.8（2019-02）的 Hooks**，以及本仓库的 **19.2（2025-10）**。函数组件从 **0.14（2015）** 就有，那时还没有 state。\n\n### 0.14 会用到没有 state 的函数组件\n\n界面只跟 props 走。要自己记住数据，得等到 16.8 的 Hooks，或当时的类组件。\n\n```tsx\nfunction Hello({ name }: { name: string }) {\n  return <p>你好，{name}</p>;\n}\n```\n\n### 16.8 会用到 state 和 effect\n\n`useState`、`useEffect`、`useRef`、`useContext` 都在「状态与副作用」那一表的 **≥16.8** 行。19.2 直接用，不必先升到 17 才有 state。\n\n```tsx\nimport { useState } from 'react';\n\nfunction Counter() {\n  const [n, setN] = useState(0);\n  return (\n    <button type=\"button\" onClick={() => setN((v) => v + 1)}>\n      {n}\n    </button>\n  );\n}\n```\n\n### 19.2 会用到已经接好的入口\n\n本仓库 `apps/*` 的依赖是 `react@^19.2`。业务页写函数组件。入口是 18 就有的 `createRoot`，模板已经接上。\n\n```tsx\nimport { createRoot } from 'react-dom/client';\n\ncreateRoot(document.getElementById('root')!).render(<App />);\n```\n\n## 初级\n\n写到一个 API，就对表里的版本，确认 19.2 能不能用。下面是每天会碰到的几格。\n\n### 16.0 会用到 Fragment、Portal 和错误边界\n\n**2017-09** 的 Fiber 换了渲染架构。同一版带来 Fragment、Portal、Error Boundary。错误边界至今仍是 class，见第 5 章。\n\n```tsx\nfunction Pair() {\n  return (\n    <>\n      <span>左</span>\n      <span>右</span>\n    </>\n  );\n}\n```\n\n### 16.3 会用到新 Context 和 ref\n\n**2018-03** 的 `createContext`、`createRef`、`forwardRef`。19 起多数函数组件不必再包 `forwardRef`，ref 当普通 prop。旧 Context 在 19 移除。\n\n```tsx\nconst Theme = createContext('light');\n\nfunction App() {\n  return (\n    <Theme value=\"dark\">\n      <p>面板</p>\n    </Theme>\n  );\n}\n```\n\n### 16.6 会用到 memo、lazy 和 Suspense\n\n**2018-10**。`memo` 浅比较函数组件。`lazy` 加 `Suspense` 用来等一块代码。等数据的完整写法要到后面的 `use`。\n\n```tsx\nconst Editor = lazy(() => import('./Editor'));\n\nfunction Page() {\n  return (\n    <Suspense fallback={<p>加载中</p>}>\n      <Editor />\n    </Suspense>\n  );\n}\n```\n\n### 17 会用到新的 JSX 运行时和根上的事件\n\n**2020-10**。`\"jsx\": \"react-jsx\"` 之后，不必为了写 JSX 引入 `React`。事件委托挂在根容器上。本仓库 `packages/ts-config` 用的就是这个 JSX 设置。Hooks 不是 17 才有。\n\n```tsx\nfunction Hello() {\n  return <p>你好</p>;\n}\n```\n\n### 受控输入不单独占一格版本\n\n`value` 加 `onChange` 在 16.8 的函数组件里就能写。19.2 同样这么写。表里不用为它再找一行。\n\n```tsx\nfunction Search() {\n  const [q, setQ] = useState('');\n  return <input value={q} onChange={(e) => setQ(e.target.value)} />;\n}\n```\n\n## 中级\n\n表用来挡住过时文章。项目已经是 19.2 时，`useState`、`useEffect`、列表 `key` 不必逐行盖章。\n\n### 18.0 会用到可打断的渲染和自动批处理\n\n**2022-03**。并发是同一条 JS 线程上的优先级，不是多线程。`createRoot`、`startTransition`、`useDeferredValue` 从这里开始。定时器里的多次 `setState` 也会并成一轮。细节在第 7 章。\n\n```tsx\nfunction onChange(next: string) {\n  setQuery(next);\n  startTransition(() => setFilter(next));\n}\n```\n\n### 18 还会用到 useId 和外部 store 的订阅\n\n`useId`、`useSyncExternalStore`、`useInsertionEffect` 在 **≥18.0** 那一行。`useId` 给无障碍配对。后两个多半是库在用。\n\n```tsx\nfunction Field({ label }: { label: string }) {\n  const id = useId();\n  return (\n    <>\n      <label htmlFor={id}>{label}</label>\n      <input id={id} />\n    </>\n  );\n}\n```\n\n### 19.0 会用到 Actions、use 和文档头\n\n**2024-12**。`<form action>`、`useActionState`、`useOptimistic`、`use`、ref 作 prop、组件里的 `<title>`。服务端组件在这一版稳定，通常靠带 RSC 的框架。\n\n```tsx\nfunction Field({ ref, ...rest }: React.ComponentProps<'input'>) {\n  return <input ref={ref} {...rest} />;\n}\n```\n\n### 19 的服务端组件不是 effect 里 fetch 的简写\n\n服务端组件不能 `useState`，也不能 `useEffect`。本仓库是 Vite SPA + qiankun，**没有 RSC**。浏览器里的请求仍用 effect 或 `@packages/openapi`。\n\n```tsx\nfunction Search() {\n  const [q, setQ] = useState('');\n  return <input value={q} onChange={(e) => setQ(e.target.value)} />;\n}\n```\n\n### 卡在 16 的项目仍然可以有 Hooks\n\n16.8 不等于必须升到 17。停在 16 的 Hooks 项目能跑，只是没有 18 的并发渲染，也没有 19 的 Actions。\n\n```tsx\nfunction Counter() {\n  const [n, setN] = useState(0);\n  return <p>{n}</p>;\n}\n```\n\n## 高级\n\n日常页面可以晚一点用。废弃表给维护老代码。新页面先写函数组件。报错里出现被删的名字，再回来对「移除」那一列。\n\n### ReactDOM.render 换成 createRoot\n\n18 弃用，**19** 移除。卸掉用 `root.unmount()`。SSR 的 `hydrate` 换成 `hydrateRoot`。本仓库没有流式 SSR。\n\n```tsx\nimport { createRoot } from 'react-dom/client';\n\nconst root = createRoot(document.getElementById('root')!);\nroot.render(<App />);\n```\n\n### 字符串 ref 和旧 Context 换成现在的 API\n\n`ref=\"foo\"` 在 19 删除，改 `useRef`。`getChildContext` 在 19 删除，改 `createContext`。`mixins` 早就不该学，逻辑用 Hook 组合。\n\n```tsx\nfunction Field() {\n  const ref = useRef<HTMLInputElement>(null);\n  return <input ref={ref} />;\n}\n```\n\n### UNSAFE_ 生命周期只在老类里见\n\n**16.9** 给 `componentWillMount` 等加了 `UNSAFE_` 前缀。新文件写 `componentDidMount`，或改成第 4 章的 effect。类的整章在第 5 章。\n\n```tsx\ncomponentDidMount() {\n  this.load(this.props.id);\n}\n```\n\n### 18.3 的警告是在为 19 清路\n\n**18.3（2024）** 没有新模型。函数组件上的 `defaultProps` 改成参数默认值。看到警告就对废弃表。\n\n```tsx\nfunction Avatar({ size = 40 }: { size?: number }) {\n  return <span>{size}</span>;\n}\n```\n\n### 19.1 和 19.2 在 19.0 的模型上补\n\n**19.1（2025-03）** 是稳定补强，没有另一套页面写法。**19.2（2025-10）** 加上 `Activity`、`useEffectEvent` 和性能面板里的轨道。编译器 1.0 也在 2025-10，但是构建插件，不是换了 React 就自动开启。本仓库没有默认打开编译器。\n\n```tsx\nfunction Hello({ name }: { name: string }) {\n  return <p>{name}</p>;\n}\n```\n\n### 对错列时先看这三句\n\nHooks 从 16.8 就有。17 才不必为了 JSX 引入 React。18 的并发仍在单线程里排优先级。19 的 RSC 在本仓库用不上。\n\n```tsx\nimport { useState } from 'react';\n\nfunction Counter() {\n  const [n, setN] = useState(0);\n  return <p>{n}</p>;\n}\n```\n\n## 看完你应该能\n\n- 在大版本表里指出 Hooks（16.8 / 2019-02）、并发（18.0 / 2022-03）、Actions（19.0 / 2024-12）、本仓库（19.2 / 2025-10）\n- 看到 `ReactDOM.render` 时换成 `createRoot`，看到字符串 ref 时换成 `useRef`\n- 分清「16.8 就有 Hooks」和「17 才不必为了 JSX 引入 React」\n- 按大版本说出每天会用的入口：函数组件、Context、`createRoot`、表单 Action\n- 知道本仓库没有 RSC，废弃表里的 `UNSAFE_` 和旧 Context 留给老代码\n",P=`# 2. 核心思想与 JSX

**版本基线：** JSX、组件、props 从一开始就有。函数组件 **≥0.14**。带 state 的函数组件要 **≥16.8**。Fiber **≥16.0（2017-09）**。新 JSX 运行时 **≥17**。

React 画界面。你描述「数据是这样时，界面长那样」。数据变了，组件函数再跑一遍，React 去改 DOM。路由和请求在第 9 章。

## 入门

### 元素是描述

元素是一份「要什么节点」的描述，不是页面上已经存在的那个 DOM 节点。

\`\`\`tsx
function App() {
  const el = <p>你好</p>;
  return el;
}
\`\`\`

### 组件是函数

组件是一个函数。参数是别人传来的数据。返回值是这一小块界面的描述。

\`\`\`tsx
function Hello({ name }: { name: string }) {
  return <p>你好，{name}</p>;
}

export function App() {
  return <Hello name="Ada" />;
}
\`\`\`

### JSX 是 JavaScript 表达式

JSX 写在 JS 里，花括号里放表达式，结果会嵌进那一块界面。

\`\`\`tsx
function Price({ cents }: { cents: number }) {
  const yuan = (cents / 100).toFixed(2);
  return <p>金额 {yuan}</p>;
}
\`\`\`

### 组件名要大写开头

小写开头会被当成 HTML 标签。自己的组件用大写开头。

\`\`\`tsx
function hello() {
  return <p>你好</p>;
}

function App() {
  return <p>{hello()}</p>;
}
\`\`\`

### props 是只读参数

父组件把数据放在标签属性上，子组件从参数里读，子组件不要改这份对象。

\`\`\`tsx
function User({ user }: { user: { name: string } }) {
  return <p>{user.name}</p>;
}

function App() {
  return <User user={{ name: 'Ada' }} />;
}
\`\`\`

### children 是标签中间的内容

写在开始标签和结束标签之间的东西，会进 \`children\` 这个 prop。

\`\`\`tsx
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
\`\`\`

### 数据往下走，改动往上交

子组件要改父组件的数据时，调用父组件传来的函数。数据仍放在父组件。

\`\`\`tsx
function Child({ onAdd }: { onAdd: () => void }) {
  return (
    <button type="button" onClick={onAdd}>
      加一
    </button>
  );
}

function Parent() {
  const [n, setN] = useState(0);
  return (
    <>
      <p>{n}</p>
      <Child onAdd={() => setN((v) => v + 1)} />
    </>
  );
}
\`\`\`

### 同一份输入画出同一份界面

渲染过程只根据这次的 props 算出界面。请求、改标题、订阅，放到后面的 effect 或事件里。

\`\`\`tsx
function Price({ cents }: { cents: number }) {
  return <p>{(cents / 100).toFixed(2)}</p>;
}
\`\`\`

## 初级

### 第一次渲染就是调用组件

React 调用你的函数，拿到元素，再创建对应的 DOM。

\`\`\`tsx
function App() {
  return <h1>工具</h1>;
}
\`\`\`

### 数据变了会再调用组件

父组件重新渲染，或这个组件的 state 变了，函数会再跑一遍。你不用自己 \`querySelector\` 改文字。

\`\`\`tsx
function Counter() {
  const [n, setN] = useState(0);
  return (
    <button type="button" onClick={() => setN((v) => v + 1)}>
      {n}
    </button>
  );
}
\`\`\`

### 用三元决定画哪一块

两种样子互斥时，用三元表达式返回其中一块。

\`\`\`tsx
function Notice({ count }: { count: number }) {
  return count > 0 ? <p>{count} 条</p> : <p>没有通知</p>;
}
\`\`\`

### 提前 return 也能分岔

整块都不该出现时，在函数前部直接返回另一块界面。

\`\`\`tsx
function Home({ user }: { user: { name: string } | null }) {
  if (!user) return <p>请先登录</p>;
  return <h1>{user.name}</h1>;
}
\`\`\`

### 0 会被画出来

\`false\`、\`null\`、\`undefined\`、\`true\` 不占位置。数字 \`0\` 会画出来。

\`\`\`tsx
function List({ count }: { count: number }) {
  return <section>{count > 0 ? <p>{count} 条</p> : <p>没有通知</p>}</section>;
}
\`\`\`

### 列表用 map 逐项描述

数组里的每一项变成一个元素。过滤先做完，再 \`map\`。

\`\`\`tsx
function UserList({ users }: { users: { id: string; name: string }[] }) {
  return (
    <ul>
      {users.map((u) => (
        <li key={u.id}>{u.name}</li>
      ))}
    </ul>
  );
}
\`\`\`

### key 标记「这是同一项」

同一层兄弟之间，\`key\` 告诉 React 哪一项还是上次那一项。用这一项自己的稳定 id。

\`\`\`tsx
function Titles({ rows }: { rows: { id: string; title: string }[] }) {
  return (
    <ul>
      {rows.map((row) => (
        <li key={row.id}>{row.title}</li>
      ))}
    </ul>
  );
}
\`\`\`

### 点下去是调用父组件的函数

事件写成 \`on\` 加大写开头。子组件把事件交给父组件传来的函数，自己不藏一份数据。

\`\`\`tsx
function SaveButton({ onSave }: { onSave: () => void }) {
  return (
    <button type="button" onClick={onSave}>
      保存
    </button>
  );
}
\`\`\`

### 属性名用小驼峰

\`class\` 写成 \`className\`。\`for\` 写成 \`htmlFor\`。\`style\` 是对象，数字一般按像素。

\`\`\`tsx
function Box() {
  return (
    <label htmlFor="name" className="field" style={{ marginTop: 8 }}>
      名称
      <input id="name" />
    </label>
  );
}
\`\`\`

## 中级

### 更新时按层比较

某处数据变了之后，组件函数再跑，得到新的元素树。React 在同一层看 \`type\` 和 \`key\`，再决定改哪一个 DOM。

\`\`\`tsx
function Page({ show }: { show: boolean }) {
  return show ? <p>开</p> : <span>关</span>;
}
\`\`\`

### 位置变了，key 还认得出原来那一项

列表插入、删除、排序时，稳定 \`key\` 让每一项的输入留在自己身上。

\`\`\`tsx
function Rows({ people }: { people: { id: string; name: string }[] }) {
  return (
    <ul>
      {people.map((p) => (
        <li key={p.id}>
          {p.name}
          <input />
        </li>
      ))}
    </ul>
  );
}
\`\`\`

### 下标 key 跟着格子走

\`key\` 用数组下标时，它标记的是「第几格」，不是「哪一个人」。前面插入一行，后面格子的输入会串位。只追加、不重排的列表，下标才凑合。

\`\`\`tsx
function Rows({ people }: { people: { id: string; name: string }[] }) {
  return (
    <ul>
      {people.map((p, index) => (
        <li key={index}>
          {p.name}
          <input />
        </li>
      ))}
    </ul>
  );
}
\`\`\`

### key 写在 map 的那一层

\`key\` 放在 \`map\` 直接返回的那个元素上。放进子组件内部，这一层兄弟仍然没有身份。

\`\`\`tsx
function UserRow({ name }: { name: string }) {
  return <li>{name}</li>;
}

function UserList({ users }: { users: { id: string; name: string }[] }) {
  return (
    <ul>
      {users.map((u) => (
        <UserRow key={u.id} name={u.name} />
      ))}
    </ul>
  );
}
\`\`\`

### 父组件重渲染，子函数也会再跑

默认情况下，父组件再跑一遍，子组件函数也会再跑。props 没变，并不等于函数没被调用。

\`\`\`tsx
function Child({ name }: { name: string }) {
  return <p>{name}</p>;
}

function Parent() {
  const [n, setN] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setN((v) => v + 1)}>
        {n}
      </button>
      <Child name="Ada" />
    </>
  );
}
\`\`\`

### 短 Fragment 不额外包一层

要并排返回多块、又不想多一个 DOM 节点时，用 \`<>\`。短写法不能加 \`key\`。要 key 时用 **≥16.0** 的 \`<Fragment key={id}>\`，短语法从 **16.2** 起。

\`\`\`tsx
function Pair() {
  return (
    <>
      <span>左</span>
      <span>右</span>
    </>
  );
}
\`\`\`

### 剩下的属性可以展开

固定属性先写。\`{...rest}\` 放后面时，同名属性会盖住前面的。

\`\`\`tsx
function Button({ children, ...rest }: React.ComponentProps<'button'>) {
  return (
    <button type="button" {...rest}>
      {children}
    </button>
  );
}
\`\`\`

### 默认值写在参数上

缺省的 prop 用参数默认值。**≥19** 的函数组件用这种写法。

\`\`\`tsx
function Avatar({ size = 40 }: { size?: number }) {
  return <span style={{ fontSize: size }}>A</span>;
}
\`\`\`

### 点击会先经过子节点，再经过父节点

React 按组件树往上调用 \`onClick\`。子节点的处理函数先跑。

\`\`\`tsx
function App() {
  return (
    <div onClick={() => console.log('父')}>
      <button type="button" onClick={() => console.log('子')}>
        点我
      </button>
    </div>
  );
}
\`\`\`

### stopPropagation 停在这一层

子节点调用 \`e.stopPropagation()\` 之后，父节点的 \`onClick\` 不会再跑。

\`\`\`tsx
function App() {
  return (
    <div onClick={() => console.log('父')}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          console.log('子');
        }}
      >
        点我
      </button>
    </div>
  );
}
\`\`\`

## 高级

日常页面可以晚一点用。下面这些规则仍然要会，读到重置、开发双调用、或别人问「React 改了哪一块 DOM」时用得上。

### 换 key 会拆掉旧的，再挂一块新的

\`key\` 变了，React 认为这是另一项。里面的 state 清空，effect 重新挂上。

\`\`\`tsx
function Tabs({ tab }: { tab: string }) {
  return <Editor key={tab} />;
}

function Editor() {
  const [text, setText] = useState('');
  return <input value={text} onChange={(e) => setText(e.target.value)} />;
}
\`\`\`

### 元素上能看到 type、props 和 key

JSX 编译之后大致是 \`{ type, props, key }\`。\`type\` 是 \`'div'\` 时对应 DOM。\`type\` 是函数时，React 调用那个函数。

\`\`\`tsx
function App() {
  return <Hello name="Ada" />;
}

function Hello({ name }: { name: string }) {
  return <p>{name}</p>;
}
\`\`\`

### 同一位置的 type 变了，整棵子树换掉

上一轮这里是 \`p\`，这一轮是 \`span\`，React 卸掉 \`p\` 里面的 state，再挂 \`span\`。

\`\`\`tsx
function Status({ ok }: { ok: boolean }) {
  return ok ? <p>成功</p> : <span>失败</span>;
}
\`\`\`

### 15 必须把这次更新跑完

**15** 的堆栈调和器一次更新要从头走到尾。**16.0 Fiber** 起可以把这次渲染拆成小段。**18** 可以丢掉还没画完的渲染，先处理点击。源码在 [react-source](../react-source/README.md)。

\`\`\`tsx
function App() {
  const [n, setN] = useState(0);
  return (
    <button type="button" onClick={() => setN((v) => v + 1)}>
      {n}
    </button>
  );
}
\`\`\`

### 开发时 Strict Mode 会多走一轮

**≥16.3** 就有 \`StrictMode\`。**18** 起，开发环境会挂上、卸掉、再挂上，用来看 effect 有没有清理。生产包不会故意走两遍。

\`\`\`tsx
import { StrictMode } from 'react';

function Root() {
  return (
    <StrictMode>
      <App />
    </StrictMode>
  );
}
\`\`\`

### 本仓库的 JSX 不需要为了标签引入 React

经典 \`"jsx": "react"\` 会变成 \`React.createElement\`。**≥17** 的 \`"jsx": "react-jsx"\` 用 \`react/jsx-runtime\`。本仓库 \`packages/ts-config\` 用的是后者。Hook 仍然要自己 import。

\`\`\`tsx
import { useState } from 'react';

function Counter() {
  const [n, setN] = useState(0);
  return <p>{n}</p>;
}
\`\`\`

### 渲染过程里不要改页面

函数正在跑的时候，DOM 还不一定是这一轮的结果。要读节点，用 ref，放到 effect 里。

\`\`\`tsx
function Title() {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    document.title = ref.current?.textContent ?? '';
  }, []);
  return <h1 ref={ref}>工具</h1>;
}
\`\`\`

### 只有一个子节点时，children 不是数组

一个子节点就是那个节点。多个子节点才是数组。要遍历时先看 \`Children\` 的用法，多数页面直接写死插槽更清楚，见第 6 章。

\`\`\`tsx
function Only({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
}

function App() {
  return (
    <Only>
      <p>一段</p>
    </Only>
  );
}
\`\`\`

## 看完你应该能

- 写出大写开头的函数组件，用 props 和 \`children\` 拼一块界面
- 说出渲染就是再调用函数，React 再按 \`type\` 和 \`key\` 改 DOM
- 用三元和提前 \`return\` 做条件界面，并避开页面上多余的 \`0\`
- 给列表一个稳定 \`key\`，并说明下标 key 为什么会串输入
- 把点击交给父组件传入的函数，形成单向数据流
- 用 \`key\` 重置一块子树，并知道开发时 Strict Mode 会让 effect 多走一轮
`,F=`# 3. 交互：状态、事件、列表、表单

**版本基线：** 事件和 \`setState\` 很早就有。下面按 **≥16.8** 的函数组件来写。**17** 起，事件委托挂在根容器上，不再挂在 \`document\`。微前端里多个 React 实例因此不容易抢同一个 \`document\`。本仓库的 qiankun 会碰到这件事。

\`props\` 是父组件给的。组件自己要记住的东西放 state：输入框里的字、弹窗开没开、这一次请求的结果。

## 入门

### useState 记住这一份值

\`useState\` 返回当前值和一个更新函数。调用更新函数之后，组件会再渲染。

\`\`\`tsx
import { useState } from 'react';

function Counter() {
  const [n, setN] = useState(0);
  return (
    <button type="button" onClick={() => setN(n + 1)}>
      {n}
    </button>
  );
}
\`\`\`

### 初值只在第一次挂载时用

后面的渲染不会再把 \`useState(0)\` 里的 \`0\` 当成当前值。贵的初值放进函数，这个函数只跑一次。

\`\`\`tsx
function Editor() {
  const [text, setText] = useState(() => loadDraft());
  return <textarea value={text} onChange={(e) => setText(e.target.value)} />;
}
\`\`\`

### 连点要用更新函数

更新函数的参数是已经排队的上一次 state。同一次点击里连续加，次数不会丢。

\`\`\`tsx
function Counter() {
  const [n, setN] = useState(0);
  return (
    <button
      type="button"
      onClick={() => {
        setN((v) => v + 1);
        setN((v) => v + 1);
      }}
    >
      {n}
    </button>
  );
}
\`\`\`

### 直接改原对象，界面不会跟

\`push\`、改字段，动的是原来那份引用。React 用 \`Object.is\` 比较，引用没变就可以跳过更新。要给一份新的数组或对象。

\`\`\`tsx
function Cart() {
  const [items, setItems] = useState<string[]>([]);
  return (
    <button type="button" onClick={() => setItems((prev) => [...prev, '茶'])}>
      {items.length}
    </button>
  );
}
\`\`\`

### 改对象时复制再改字段

更新函数里展开旧对象，只替换要改的字段。

\`\`\`tsx
function Profile() {
  const [user, setUser] = useState({ name: 'Ada', city: '杭州' });
  return (
    <button type="button" onClick={() => setUser((prev) => ({ ...prev, city: '上海' }))}>
      {user.city}
    </button>
  );
}
\`\`\`

### 算得出来的值不要再存一份

全名可以由姓和名拼出来。渲染时现算，不要再 \`useState\` 一份，也不要在 effect 里写回去。

\`\`\`tsx
function Name({ first, last }: { first: string; last: string }) {
  const fullName = \`\${first} \${last}\`;
  return <p>{fullName}</p>;
}
\`\`\`

## 初级

### 事件对象里有目标和默认行为

处理函数收到 React 的事件对象。读 \`currentTarget\` 拿到绑了监听的那个节点。要取消跳转或提交，调用 \`preventDefault\`。

\`\`\`tsx
function LinkStop() {
  return (
    <a
      href="/tools"
      onClick={(e) => {
        e.preventDefault();
        console.log(e.currentTarget.href);
      }}
    >
      工具
    </a>
  );
}
\`\`\`

### 传入函数本身

\`onClick={save}\` 把函数交给 React。\`onClick={save()}\` 会在渲染时立刻调用。

\`\`\`tsx
function Save() {
  function save() {
    console.log('保存');
  }
  return (
    <button type="button" onClick={save}>
      保存
    </button>
  );
}
\`\`\`

### 17 之后可以在异步里读事件

**≥17** 不再回收事件对象。异步函数里继续读 \`e.target\` 是安全的。16 及以前才需要 \`e.persist()\`。

\`\`\`tsx
function Search() {
  return (
    <input
      onChange={async (e) => {
        const q = e.target.value;
        await delay(200);
        console.log(q);
      }}
    />
  );
}
\`\`\`

### 受控输入的值在 state 里

\`value\` 和 \`onChange\` 成对。框里显示的永远是 \`q\`。清空、校验、禁用都看这一份。

\`\`\`tsx
function Search() {
  const [q, setQ] = useState('');
  return <input value={q} onChange={(e) => setQ(e.target.value)} />;
}
\`\`\`

### 非受控输入先让 DOM 记着

只给 \`defaultValue\` 时，第一次挂载之后，字由 DOM 自己管。提交时再读。

\`\`\`tsx
function Search() {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        console.log(String(data.get('q')));
      }}
    >
      <input name="q" defaultValue="" />
      <button type="submit">搜索</button>
    </form>
  );
}
\`\`\`

### 同一个控件不要又受控又非受控

有 \`value\` 就是受控，值必须由你更新。\`defaultValue\` 只在第一次生效。两个一起写，React 会警告。

\`\`\`tsx
function Search() {
  const [q, setQ] = useState('');
  return <input value={q} onChange={(e) => setQ(e.target.value)} />;
}
\`\`\`

### 提交时先拦住浏览器

表单的默认动作是整页跳转。\`preventDefault\` 之后再读字段。

\`\`\`tsx
function Editor() {
  const [name, setName] = useState('');
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    console.log(name);
  }
  return (
    <form onSubmit={onSubmit}>
      <input value={name} onChange={(e) => setName(e.target.value)} />
      <button type="submit">保存</button>
    </form>
  );
}
\`\`\`

### 列表的 key 用这一项的 id

\`map\` 出来的每一项要有稳定 \`key\`。过滤先 \`filter\` 再 \`map\`。不要在 \`map\` 里 \`splice\` 原数组。

\`\`\`tsx
function UserList({ users }: { users: { id: string; name: string }[] }) {
  return (
    <ul>
      {users
        .filter((u) => u.name !== '')
        .map((u) => (
          <li key={u.id}>{u.name}</li>
        ))}
    </ul>
  );
}
\`\`\`

## 中级

### 稳定 key 把输入留在同一项上

排序、插入时，id 不变的那一项还是它自己。输入跟着人走，不跟着格子走。

\`\`\`tsx
function People({ rows }: { rows: { id: string; name: string }[] }) {
  return (
    <ul>
      {rows.map((row) => (
        <li key={row.id}>
          {row.name}
          <input />
        </li>
      ))}
    </ul>
  );
}
\`\`\`

### 下标 key 会把输入留在格子上

前面插入一项时，下标整体后移。原来第 0 格里的字，会出现在新的第 1 格。只往后追加、不重排时，下标才不会串。

\`\`\`tsx
function People({ rows }: { rows: { id: string; name: string }[] }) {
  return (
    <ul>
      {rows.map((row, index) => (
        <li key={index}>
          {row.name}
          <input />
        </li>
      ))}
    </ul>
  );
}
\`\`\`

### 多个输入可以分成多份 state

字段彼此无关时，各用一个 \`useState\`。更新一个，不会误改另一个。

\`\`\`tsx
function Page() {
  const [first, setFirst] = useState('Ada');
  const [last, setLast] = useState('Lovelace');
  return (
    <>
      <input value={first} onChange={(e) => setFirst(e.target.value)} />
      <input value={last} onChange={(e) => setLast(e.target.value)} />
      <p>{\`\${first} \${last}\`}</p>
    </>
  );
}
\`\`\`

### 多个输入也可以放进一个对象

字段要一起提交时，用一个对象。更新时展开旧对象，只换一个字段。

\`\`\`tsx
function Page() {
  const [form, setForm] = useState({ name: '', city: '' });
  function setField(key: 'name' | 'city', value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }
  return (
    <>
      <input value={form.name} onChange={(e) => setField('name', e.target.value)} />
      <input value={form.city} onChange={(e) => setField('city', e.target.value)} />
    </>
  );
}
\`\`\`

### textarea 也是 value 加 onChange

多行文本和单行输入同一套。不要用子节点去当当前值。

\`\`\`tsx
function Note() {
  const [text, setText] = useState('');
  return <textarea value={text} onChange={(e) => setText(e.target.value)} />;
}
\`\`\`

### 勾选看 checked

checkbox 的当前值是布尔。读 \`e.target.checked\`。

\`\`\`tsx
function Agree() {
  const [on, setOn] = useState(false);
  return (
    <label>
      <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} />
      同意
    </label>
  );
}
\`\`\`

### 单选共用一个 state

同一组 radio 的 \`name\` 相同。\`checked\` 由当前 state 决定。

\`\`\`tsx
function City() {
  const [city, setCity] = useState('hz');
  return (
    <>
      <input type="radio" name="city" checked={city === 'hz'} onChange={() => setCity('hz')} />
      <input type="radio" name="city" checked={city === 'sh'} onChange={() => setCity('sh')} />
    </>
  );
}
\`\`\`

### select 的值也放在 state 里

\`value\` 对上某个 \`option\` 的 \`value\`。没有匹配项时，框会显示成空白。

\`\`\`tsx
function City() {
  const [city, setCity] = useState('hz');
  return (
    <select value={city} onChange={(e) => setCity(e.target.value)}>
      <option value="hz">杭州</option>
      <option value="sh">上海</option>
    </select>
  );
}
\`\`\`

### 不满足条件时禁用按钮

\`disabled\` 看当前 state。空名称时按钮不可点。

\`\`\`tsx
function Save() {
  const [name, setName] = useState('');
  return (
    <>
      <input value={name} onChange={(e) => setName(e.target.value)} />
      <button type="button" disabled={name.trim() === ''}>
        保存
      </button>
    </>
  );
}
\`\`\`

### 同一轮里多次更新会并在一起

一次点击里连续 \`setState\`，通常只渲染一轮。**16** 在 React 事件里就会合并。**≥18** 在定时器和 Promise 里也会合并，见第 7 章。

\`\`\`tsx
function Pair() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  return (
    <button
      type="button"
      onClick={() => {
        setA((v) => v + 1);
        setB((v) => v + 1);
      }}
    >
      {a + b}
    </button>
  );
}
\`\`\`

## 高级

日常页面可以晚一点用。文件、过期请求、以及非要读到下一帧 DOM 的时候，再用这里的写法。

### 文件框把文件留在 DOM 里

\`type="file"\` 的内容不适合每个瞬间都写回 state。用 ref 在提交时读 \`files\`。

\`\`\`tsx
function FilePicker() {
  const ref = useRef<HTMLInputElement>(null);
  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const file = ref.current?.files?.[0];
    console.log(file?.name);
  }
  return (
    <form onSubmit={onSubmit}>
      <input ref={ref} type="file" />
      <button type="submit">上传</button>
    </form>
  );
}
\`\`\`

### 选中的文件名可以另存一份来显示

文件本体仍在 input 里。若只要在旁边显示名字，可以在 \`onChange\` 里把名字放进 state。

\`\`\`tsx
function FilePicker() {
  const [name, setName] = useState('');
  return (
    <>
      <input
        type="file"
        onChange={(e) => setName(e.target.files?.[0]?.name ?? '')}
      />
      <p>{name}</p>
    </>
  );
}
\`\`\`

### id 变了要丢掉过期的结果

先发出的请求可能后返回。清理函数里作废上一次，旧结果就不会盖住新的。

\`\`\`tsx
function User({ id }: { id: string }) {
  const [name, setName] = useState('');
  useEffect(() => {
    let cancelled = false;
    fetchUser(id).then((u) => {
      if (!cancelled) setName(u.name);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);
  return <p>{name}</p>;
}
\`\`\`

### 也可以用 AbortController 取消请求

清理时 \`abort\`。正在飞的请求会停，回来的错误按取消处理。

\`\`\`tsx
useEffect(() => {
  const ctrl = new AbortController();
  fetch(\`/api/users/\${id}\`, { signal: ctrl.signal })
    .then((res) => res.json())
    .then((user) => setName(user.name));
  return () => ctrl.abort();
}, [id]);
\`\`\`

### 下一行就要读到新 DOM 时才用 flushSync

它会把这次更新立刻画完，并打断并发。量高度的旧代码才会需要。平时让批处理自己合并。

\`\`\`tsx
import { flushSync } from 'react-dom';

function jump(setN: (v: number) => void) {
  flushSync(() => setN(1));
  console.log(document.body.textContent);
}
\`\`\`

### 19 的 form action 是另一条提交路

**≥19** 可以把异步函数交给 \`<form action={fn}>\`。本仓库的 Antd 表单继续用 \`onSubmit\`。写法在第 8 章。

\`\`\`tsx
function SaveForm() {
  const [name, setName] = useState('');
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        console.log(name);
      }}
    >
      <input value={name} onChange={(e) => setName(e.target.value)} />
      <button type="submit">保存</button>
    </form>
  );
}
\`\`\`

### 捕获阶段用 onClickCapture

名字带 \`Capture\` 的处理函数，在往下传递时就跑，早于子节点的 \`onClick\`。

\`\`\`tsx
function App() {
  return (
    <div onClickCapture={() => console.log('父捕获')}>
      <button type="button" onClick={() => console.log('子')}>
        点我
      </button>
    </div>
  );
}
\`\`\`

## 看完你应该能

- 用 \`useState\` 的更新函数连点，并复制数组或对象再改
- 分清受控输入、\`defaultValue\`，以及为什么不要两个一起写
- 在提交时 \`preventDefault\`，再读 state 或 \`FormData\`
- 用稳定 id 做列表 \`key\`，并说明下标 key 会让输入跟着格子走
- 写多个输入、禁用按钮、\`select\`、勾选和文件框
- 在 effect 里丢掉过期请求，并知道 \`flushSync\` 是少用的出口
`,I=`# 4. Hooks 详解

**版本：≥16.8.0（2019-02-06）稳定。** \`react\` 和 \`react-dom\` 都要 ≥16.8，否则运行时对不上。18 和 19 的 Hook 在各节标明。

Hooks 让函数组件拥有 state、订阅和 context。class 还在，新代码默认不写 class。本仓库用 Oxlint，能挡一部分 Hooks 规则。完整的 \`rules-of-hooks\` 和 \`exhaustive-deps\` 来自 \`eslint-plugin-react-hooks\`。

## 入门

### 只在顶层调用

Hook 按调用顺序把 state 存在这个组件上。放进 \`if\`、循环或嵌套函数，下一次渲染会对错位。

\`\`\`tsx
function Panel({ show }: { show: boolean }) {
  const [n, setN] = useState(0);
  if (!show) return null;
  return (
    <button type="button" onClick={() => setN((v) => v + 1)}>
      {n}
    </button>
  );
}
\`\`\`

### 只在组件或自定义 Hook 里调用

普通函数里不要调用 Hook。名字以 \`use\` 开头的函数，里面才能再调 Hook。

\`\`\`tsx
function useCount(start: number) {
  return useState(start);
}

function Counter() {
  const [n, setN] = useCount(0);
  return <button type="button" onClick={() => setN((v) => v + 1)}>{n}</button>;
}
\`\`\`

### useState 保存会触发渲染的值

改 state 用更新函数。初值函数只在挂载时跑一次。

\`\`\`tsx
function Counter() {
  const [n, setN] = useState(0);
  return (
    <button type="button" onClick={() => setN((v) => v + 1)}>
      {n}
    </button>
  );
}
\`\`\`

### 闭包会抓住渲染当时的值

effect 或定时器里直接读 \`n\`，拿到的是创建那个函数时的 \`n\`。要最新值，用更新函数，或把 \`n\` 写进依赖。

\`\`\`tsx
function Ticker() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN((v) => v + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return <p>{n}</p>;
}
\`\`\`

### 空依赖不等于永远看得见最新的 n

\`[]\` 里的函数只创建一次。里面写 \`setN(n + 1)\` 时，\`n\` 一直是 0。

\`\`\`tsx
function Ticker() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN(n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return <p>{n}</p>;
}
\`\`\`

## 初级

### useEffect 在画完之后跑

用它做订阅、请求、改标题。用户一点击就要请求时，把 \`fetch\` 放在 \`onClick\` 里。

\`\`\`tsx
function Title({ text }: { text: string }) {
  useEffect(() => {
    document.title = text;
  }, [text]);
  return <h1>{text}</h1>;
}
\`\`\`

### 依赖数组决定什么时候重跑

不写第二个参数，每次渲染之后都跑。\`[]\` 是挂载后一次。\`[id]\` 是 \`id\` 变了才跑，比较用 \`Object.is\`。

\`\`\`tsx
function User({ id }: { id: string }) {
  const [name, setName] = useState('');
  useEffect(() => {
    let cancelled = false;
    fetchUser(id).then((u) => {
      if (!cancelled) setName(u.name);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);
  return <p>{name}</p>;
}
\`\`\`

### 清理函数在重跑前和卸掉时执行

返回的函数用来退订、停表、取消请求。下一次 effect 开始前会先清理。

\`\`\`tsx
function Clock() {
  useEffect(() => {
    const id = setInterval(() => console.log('tick'), 1000);
    return () => clearInterval(id);
  }, []);
  return <p>时钟</p>;
}
\`\`\`

### 对象和函数每次渲染常常是新的

把它们放进依赖，effect 会每轮重跑。事件里才用到的值，不必塞进 effect。

\`\`\`tsx
function Search({ onPick }: { onPick: (id: string) => void }) {
  return (
    <button type="button" onClick={() => onPick('1')}>
      选择
    </button>
  );
}
\`\`\`

### useRef 记住一块不触发渲染的值

\`current\` 改了，界面不会因此重画。初值只记一次。你传入函数，React 不会帮你调用。

\`\`\`tsx
function Box() {
  const el = useRef<HTMLDivElement>(null);
  const clicks = useRef(0);
  return (
    <div
      ref={el}
      onClick={() => {
        clicks.current += 1;
      }}
    />
  );
}
\`\`\`

### useContext 读最近的 Provider

没有 Provider 时，用的是 \`createContext\` 的默认值。\`createContext\` 是 **≥16.3**，\`useContext\` 是 **≥16.8**。

\`\`\`tsx
const ThemeContext = createContext<'light' | 'dark'>('light');

function Title() {
  const theme = useContext(ThemeContext);
  return <h1 data-theme={theme}>标题</h1>;
}
\`\`\`

### 开发时 Strict Mode 会让 effect 走两遍

**≥18** 的开发模式会执行 effect、清理、再执行，用来看你有没有清理。生产只走一次。

\`\`\`tsx
function Room({ id }: { id: string }) {
  useEffect(() => {
    const conn = connect(id);
    return () => conn.disconnect();
  }, [id]);
  return <p>{id}</p>;
}
\`\`\`

### useLayoutEffect 在浏览器绘制前跑

量高度、改滚动，放在这里，用户不容易看见闪一下。服务端没有布局，SSR 会警告，那种情况改回 \`useEffect\`。

\`\`\`tsx
function Box() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const height = ref.current?.offsetHeight ?? 0;
    console.log(height);
  }, []);
  return <div ref={ref}>正文</div>;
}
\`\`\`

## 中级

### 同一段逻辑出现两次，抽成自定义 Hook

它复用 state 和订阅，不复用那块 JSX。只用一次的两三行，留在组件里更好读。

\`\`\`tsx
function useOnline() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const go = () => setOn(true);
    const off = () => setOn(false);
    window.addEventListener('online', go);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', go);
      window.removeEventListener('offline', off);
    };
  }, []);
  return on;
}
\`\`\`

### useReducer 把下一步收成动作

分支多、字段要一起变时，用 reducer。\`dispatch\` 的引用是稳定的。惰性初值写成 \`useReducer(reducer, arg, init)\`。

\`\`\`tsx
function reducer(n: number, action: 'inc' | 'dec') {
  return action === 'inc' ? n + 1 : n - 1;
}

function Counter() {
  const [n, dispatch] = useReducer(reducer, 0);
  return (
    <button type="button" onClick={() => dispatch('inc')}>
      {n}
    </button>
  );
}
\`\`\`

### 多个字段用多个 useState

彼此无关的输入分开存。必须一起变的快照，用一个对象，或交给 \`useReducer\`。

\`\`\`tsx
function Form() {
  const [name, setName] = useState('');
  const [city, setCity] = useState('杭州');
  return (
    <>
      <input value={name} onChange={(e) => setName(e.target.value)} />
      <input value={city} onChange={(e) => setCity(e.target.value)} />
    </>
  );
}
\`\`\`

### useMemo 记住一次计算的结果

依赖没变时，复用上次的值。没测过慢，就直接在渲染里算。

\`\`\`tsx
function List({ rows }: { rows: { id: string; name: string }[] }) {
  const names = useMemo(() => rows.map((row) => row.name).join(','), [rows]);
  return <p>{names}</p>;
}
\`\`\`

### useCallback 记住一次函数

子组件用 \`memo\`，又拿这个函数当 prop 时，引用稳定才跳得过。没有这种子组件，不必包。

\`\`\`tsx
function Page({ id }: { id: string }) {
  const save = useCallback(() => {
    console.log(id);
  }, [id]);
  return <button type="button" onClick={save}>保存</button>;
}
\`\`\`

### 不要先把每个值都包进 memo

包了 \`memo\` 的子组件，只要有一个 prop 每次都是新对象或新函数，比较就失败。先少画 DOM，再谈缓存。React Compiler（2025-10）是构建插件，本仓库没有默认打开。

\`\`\`tsx
const Row = memo(function Row({ name }: { name: string }) {
  return <li>{name}</li>;
});

function List({ name }: { name: string }) {
  return <Row name={name} />;
}
\`\`\`

### Provider 的 value 要稳定

每次渲染都写新对象，所有 \`useContext\` 的子组件都会重画。把 state 自己当 value，或把对象放进 \`useMemo\`。

\`\`\`tsx
function App() {
  const [user, setUser] = useState({ name: 'Ada' });
  return (
    <UserContext.Provider value={user}>
      <button type="button" onClick={() => setUser({ name: 'Grace' })}>
        换人
      </button>
    </UserContext.Provider>
  );
}
\`\`\`

### 和 class 生命周期只是大致对应

\`useEffect(..., [])\` 在挂载后也会跑。\`componentDidUpdate\` 第一次挂载时不跑。迁移时多看一眼。对照表的 class 写法在第 5 章。

\`\`\`tsx
function User({ id }: { id: string }) {
  useEffect(() => {
    load(id);
  }, [id]);
  return <p>{id}</p>;
}
\`\`\`

## 高级

日常页面可以晚一点用。这些 Hook 都已经稳定，写到无障碍 id、大列表、外部 store、或 19 的表单时再拿出来。

### useImperativeHandle 只露出少数方法

父组件通过 ref 调 \`focus\`，拿不到整个 DOM。**≥19** 时 ref 可以当普通 prop，见第 8 章。

\`\`\`tsx
function Field({ ref }: { ref: React.Ref<{ focus: () => void }> }) {
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => ({
    focus() {
      input.current?.focus();
    },
  }));
  return <input ref={input} />;
}
\`\`\`

### useId 生成一对稳定 id

给 \`label\` 和 input 配对。不要拿它当列表 \`key\`。**≥18**。**19.2** 的前缀是 \`_r_\`。

\`\`\`tsx
function Field({ label }: { label: string }) {
  const id = useId();
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <input id={id} />
    </>
  );
}
\`\`\`

### useTransition 把慢更新标成可以让一让

输入立刻写进紧急 state。筛选放进 \`startTransition\`，大列表可以被点击打断。需要 \`createRoot\`。**≥18**。

\`\`\`tsx
function Search() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [isPending, startTransition] = useTransition();
  return (
    <>
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          startTransition(() => setFilter(e.target.value));
        }}
      />
      {isPending ? <p>筛选中</p> : <p>{filter}</p>}
    </>
  );
}
\`\`\`

### useDeferredValue 把一份值推迟传下去

你已经有紧急的 \`query\`。列表用滞后的那一份，空闲再跟上。**≥18**。

\`\`\`tsx
function Search({ query }: { query: string }) {
  const deferred = useDeferredValue(query);
  return <HugeList query={deferred} />;
}
\`\`\`

### useSyncExternalStore 读外部存储的快照

浏览器 API 或自写 store 不在 React state 里时，用它订阅。并发渲染下能读到一致的一份。状态库作者才会常写。**≥18**。

\`\`\`tsx
function Online() {
  const on = useSyncExternalStore(
    (cb) => {
      window.addEventListener('online', cb);
      window.addEventListener('offline', cb);
      return () => {
        window.removeEventListener('online', cb);
        window.removeEventListener('offline', cb);
      };
    },
    () => navigator.onLine,
  );
  return <p>{on ? '在线' : '离线'}</p>;
}
\`\`\`

### use 可以读 Context，也可以读 Promise

**≥19**。和别的 Hook 不同，它可以写在 \`if\` 后面。Promise 还没完成时会挂起，上面要有 \`Suspense\`。每次渲染都 \`fetch()\` 出新 Promise，会反复挂起。

\`\`\`tsx
function Title({ fancy }: { fancy: boolean }) {
  if (!fancy) return <p>普通</p>;
  const theme = use(ThemeContext);
  return <p>{theme}</p>;
}
\`\`\`

### useActionState 拿上一次的结果和 pending

提交函数的参数是上一次的 state 和 \`FormData\`。返回值成为下一次的 state。**≥19**。表单场景在第 8 章。

\`\`\`tsx
function Editor() {
  const [error, submit, pending] = useActionState(async (_prev: string | null, formData: FormData) => {
    return save(String(formData.get('name')));
  }, null);
  return (
    <form action={submit}>
      <button type="submit" disabled={pending}>保存</button>
      {error ? <p>{error}</p> : null}
    </form>
  );
}
\`\`\`

### useOptimistic 先把预计的结果画出来

请求还在飞时，界面用乐观值。失败后回到原来的 state。更新要包在 transition 里。**≥19**。

\`\`\`tsx
function TodoAdd({ todos }: { todos: string[] }) {
  const [optimistic, addOptimistic] = useOptimistic(todos, (current, text: string) => [...current, text]);
  function onAdd(text: string) {
    startTransition(() => {
      addOptimistic(text);
    });
  }
  return <button type="button" onClick={() => onAdd('新事项')}>{optimistic.length}</button>;
}
\`\`\`

### useEffectEvent 让回调读到最新值，却不重新订阅

**≥19.2**。连接只跟 \`roomId\` 走。主题变了，不重新连接，回调里仍能读到新主题。不要把它写进依赖数组。

\`\`\`tsx
function Room({ roomId, theme }: { roomId: string; theme: string }) {
  const onConnected = useEffectEvent(() => {
    console.log(theme);
  });
  useEffect(() => {
    const conn = connect(roomId);
    conn.on('open', () => onConnected());
    return () => conn.disconnect();
  }, [roomId]);
  return <p>{roomId}</p>;
}
\`\`\`

## 看完你应该能

- 在组件顶层调用 Hook，并用更新函数避开陈旧的 \`n\`
- 写出带清理函数的 \`useEffect\`，依赖写成 \`[]\` 或 \`[id]\`
- 用 \`useRef\`、\`useContext\`、\`useReducer\` 和自定义 Hook 组织逻辑
- 在测过慢、或要稳住 \`memo\` 子组件时才写 \`useMemo\` / \`useCallback\`
- 说出 \`useTransition\` 和 \`useDeferredValue\` 是 18，\`use\`、\`useActionState\`、\`useOptimistic\` 是 19
- 知道开发时 Strict Mode 会让 effect 执行、清理、再执行
`,L=`# 5. 类组件与生命周期

**版本：** 类组件从 **0.13 / 0.14** 起就是当时的主流。**16.3（2018-03）** 换了一批生命周期。**16.8** 之后，新能力主要加在 Hooks 上。

新页面用函数组件。这一章用来读旧代码、旧的 Antd 示例，以及 Error Boundary。只有这一章的例子用 \`class\`。

## 入门

### 类组件继承 Component

\`render\` 返回界面。\`this.props\` 是外面传的。\`this.state\` 是自己记的。\`setState\` 之后会再 \`render\`。

\`\`\`tsx
import { Component } from 'react';

class Counter extends Component<{ title: string }, { n: number }> {
  state = { n: 0 };
  inc = () => this.setState((s) => ({ n: s.n + 1 }));
  render() {
    return (
      <button type="button" onClick={this.inc}>
        {this.props.title}: {this.state.n}
      </button>
    );
  }
}
\`\`\`

### constructor 只记一次初值

\`props\` 先交给 \`super\`。后面父组件传入新 props，不会再跑构造函数。类字段 \`state = { n: 0 }\` 是同一件事。

\`\`\`tsx
constructor(props: { title: string }) {
  super(props);
  this.state = { n: 0 };
}
\`\`\`

### render 只负责描述界面

它根据 \`this.props\` 和 \`this.state\` 返回元素。这里不要 \`setState\`，也不要发请求。一次更新里它可能跑多次。

\`\`\`tsx
render() {
  return <p>{this.props.title}</p>;
}
\`\`\`

### setState 可以传对象，也可以传函数

传函数时，参数是已经排队的上一次 state。不要给 \`this.state\` 直接赋值。

\`\`\`tsx
inc = () => {
  this.setState((s) => ({ n: s.n + 1 }));
};
\`\`\`

### 对象形式的 setState 会浅合并

你只写 \`{ city: '上海' }\` 时，\`name\` 还留着。函数组件的 \`useState\` 换对象时要自己展开，类组件这一步由 \`setState\` 做。

\`\`\`tsx
setCity = () => {
  this.setState({ city: '上海' });
};
\`\`\`

### 挂上、更新、拿掉是三条线

挂载：\`constructor\` → \`getDerivedStateFromProps\` → \`render\` → \`componentDidMount\`。更新再经过 \`shouldComponentUpdate\` 和 \`getSnapshotBeforeUpdate\`。拿掉走 \`componentWillUnmount\`。

\`\`\`tsx
componentDidMount() {
  this.load(this.props.id);
}
\`\`\`

## 初级

### componentDidMount 在第一次出现在页面上之后

请求、定时器、量 DOM，放在这里。\`render\` 可能跑很多次，不要放请求。

\`\`\`tsx
componentDidMount() {
  this.timer = window.setInterval(() => this.tick(), 1000);
}
\`\`\`

### componentDidUpdate 在之后的每次更新后

它不会在第一次挂载时跑。\`id\` 变了要重新加载时，先和 \`prevProps.id\` 比。

\`\`\`tsx
componentDidUpdate(prevProps: { id: string }) {
  if (prevProps.id !== this.props.id) {
    this.load(this.props.id);
  }
}
\`\`\`

### componentWillUnmount 在拿掉时清理

清掉定时器、退订、取消请求。不清的话，卸掉以后还会 \`setState\`。

\`\`\`tsx
componentWillUnmount() {
  if (this.timer) window.clearInterval(this.timer);
}
\`\`\`

### 交给 onClick 的方法要绑上 this

普通方法在点击时 \`this\` 可能是 \`undefined\`。用类字段箭头函数，或在构造函数里 \`bind\`。

\`\`\`tsx
inc = () => {
  this.setState((s) => ({ n: s.n + 1 }));
};
\`\`\`

### 渲染时写箭头函数也能带上 this

\`onClick={() => this.inc()}\` 能调用到实例。每次 \`render\` 都是一个新函数。

\`\`\`tsx
render() {
  return (
    <button type="button" onClick={() => this.inc()}>
      {this.state.n}
    </button>
  );
}
\`\`\`

### setState 不会立刻改好 this.state

下一行仍可能读到旧值。连点要用函数形式。同一次事件里的多次 \`setState\` 会并成一次渲染。

\`\`\`tsx
inc = () => {
  this.setState((s) => ({ n: s.n + 1 }));
  this.setState((s) => ({ n: s.n + 1 }));
};
\`\`\`

### PureComponent 浅比较 props 和 state

相等就跳过这次更新。**≥15.3**。函数组件里对应 \`memo\`。比较是浅的，内层对象换字段不算换。

\`\`\`tsx
class Row extends PureComponent<{ name: string }> {
  render() {
    return <li>{this.props.name}</li>;
  }
}
\`\`\`

### 列表的 key 在 JSX 上，不在类里面

类实例跟着那一项走，靠的是父组件 \`map\` 时给的 \`key\`。规则和第 2 章相同。

\`\`\`tsx
render() {
  return this.props.rows.map((row) => <li key={row.id}>{row.name}</li>);
}
\`\`\`

## 中级

### shouldComponentUpdate 可以跳过这次渲染

返回 \`false\` 时，这次不 \`render\`，子组件也不走。写错了，界面会停在旧数据。新代码更常把判断交给数据放哪，而不是先写这个方法。

\`\`\`tsx
shouldComponentUpdate(nextProps: { n: number }) {
  return nextProps.n !== this.props.n;
}
\`\`\`

### getDerivedStateFromProps 是静态方法

**≥16.3**。没有 \`this\`。返回对象就合并进 state，返回 \`null\` 表示不改。挂载和更新都会走。它很容易变成 props 一份、state 又一份。

\`\`\`tsx
static getDerivedStateFromProps(props: { n: number }, state: { n: number }) {
  if (props.n === state.n) return null;
  return { n: props.n };
}
\`\`\`

### props 变了要清空内部输入时，用 key

换一个 \`key\`，旧实例卸掉，新实例再走构造和挂载。这个静态方法可以不写。

\`\`\`tsx
function Page({ docId }: { docId: string }) {
  return <Editor key={docId} docId={docId} />;
}
\`\`\`

### getSnapshotBeforeUpdate 在改 DOM 之前读布局

**≥16.3**。返回值会交给 \`componentDidUpdate\` 的第三个参数。聊天记录想钉在底部时才会用。函数组件里量高度用 \`useLayoutEffect\`。

\`\`\`tsx
getSnapshotBeforeUpdate() {
  const el = this.listRef.current;
  return el ? el.scrollHeight - el.scrollTop : null;
}
\`\`\`

### componentDidUpdate 用这份快照补滚动

第三个参数就是上一方法的返回值。\`null\` 表示这次不用补。

\`\`\`tsx
componentDidUpdate(_prevProps: object, _prevState: object, snapshot: number | null) {
  if (snapshot !== null && this.listRef.current) {
    this.listRef.current.scrollTop = this.listRef.current.scrollHeight - snapshot;
  }
}
\`\`\`

### 错误边界只接得住渲染时的抛错

子组件在渲染里抛错，边界改 state，换一块备用界面。\`onClick\`、\`setTimeout\`、请求回调、服务端渲染，都在它外面。点击里的异常用 \`try/catch\`。

\`\`\`tsx
class ErrorBoundary extends Component<{ children: React.ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) {
    return { err };
  }
  render() {
    if (this.state.err) return <p>出错了</p>;
    return this.props.children;
  }
}
\`\`\`

### componentDidCatch 用来上报

渲染备用界面靠 \`getDerivedStateFromError\`。记日志、上报，放在 \`componentDidCatch\`。\`info.componentStack\` 是组件栈。

\`\`\`tsx
componentDidCatch(err: Error, info: { componentStack?: string }) {
  console.error(err, info.componentStack);
}
\`\`\`

### 边界抓不到自己的 render，也抓不到事件

边界自己的 \`render\` 抛错，要靠更外层的边界。按钮里抛错，用 \`try/catch\`。函数组件到现在没有官方的 \`componentDidCatch\`。

\`\`\`tsx
onClick = () => {
  try {
    this.save();
  } catch (err) {
    console.error(err);
  }
};
\`\`\`

## 高级

日常页面可以晚一点用。新文件不写这些旧方法。读到老代码时，要能对上它们做了什么。

### Will 系列会在 render 之前同步跑

\`componentWillMount\`、\`componentWillReceiveProps\`、\`componentWillUpdate\` 容易和后来的异步渲染冲突。**16.9** 起改名为 \`UNSAFE_*\`。19 的依赖里仍可能见到。

\`\`\`tsx
UNSAFE_componentWillReceiveProps(nextProps: { id: string }) {
  if (nextProps.id !== this.props.id) {
    this.setState({ id: nextProps.id });
  }
}
\`\`\`

### 旧的 WillMount 改放到挂载之后

原先在 \`componentWillMount\` 里发的请求，改到 \`componentDidMount\`。初值放在 \`constructor\`。不要在将要挂载时订一次、挂载后再订一次。

\`\`\`tsx
componentDidMount() {
  this.load(this.props.id);
}
\`\`\`

### 旧的 WillReceiveProps 多半不该把 props 再存进 state

props 已经在 \`this.props\` 里。再存一份，两份会短暂对不上。要重置内部草稿时，用上面的 \`key\`。

\`\`\`tsx
render() {
  return <p>{this.props.id}</p>;
}
\`\`\`

### 旧的 WillUpdate 改成快照或 DidUpdate

更新前要读滚动高度，用 \`getSnapshotBeforeUpdate\`。更新后要做事，用 \`componentDidUpdate\`。

\`\`\`tsx
componentDidUpdate(prevProps: { id: string }) {
  if (prevProps.id !== this.props.id) this.load(this.props.id);
}
\`\`\`

### 新代码不写 class，因为新能力在 Hooks 上

state、订阅、context 用第 4 章的 Hook。没有 \`this\` 要绑。新 API 加在函数组件上。还要写 class 的官方理由，是错误边界。

\`\`\`tsx
function Counter({ title }: { title: string }) {
  const [n, setN] = useState(0);
  return (
    <button type="button" onClick={() => setN((v) => v + 1)}>
      {title}: {n}
    </button>
  );
}
\`\`\`

### 字符串 ref 已经删除

\`ref="input"\` 在 **19** 移除。类组件用 \`createRef\`（**≥16.3**），或回调 ref。函数组件用 \`useRef\`。

\`\`\`tsx
inputRef = createRef<HTMLInputElement>();

focus = () => {
  this.inputRef.current?.focus();
};
\`\`\`

### 一个类只订一份 contextType

**≥16.6** 的 \`static contextType\` 只能订一个 context。多个来源用 \`Context.Consumer\`，或改成函数组件的 \`useContext\`。旧的 \`getChildContext\` 在 **19** 移除。

\`\`\`tsx
class Title extends Component {
  static contextType = ThemeContext;
  render() {
    return <h1>{this.context}</h1>;
  }
}
\`\`\`

### 维护时按三条线对，不必先把文件全部改完

先找 \`componentDidMount\` 里的请求，再找 \`componentWillUnmount\` 里的清理，再找 \`render\` 读的 props。对应的函数组件写法在第 4 章的对照。

\`\`\`tsx
componentDidMount() {
  this.load(this.props.id);
}

componentWillUnmount() {
  this.cancelled = true;
}
\`\`\`

## 看完你应该能

- 读一个带 \`render\`、\`this.props\` 和 \`setState\` 的类，并说出挂载、更新、卸载的顺序
- 把请求放在 \`componentDidMount\`，把 \`id\` 变化放在 \`componentDidUpdate\`，把清理放在 \`componentWillUnmount\`
- 用类字段箭头函数绑上 \`this\`，并用函数形式的 \`setState\` 连点
- 写出最小的错误边界，并说明它抓不住点击和定时器
- 用 \`key\` 重置子树，而不是把 props 再抄进 \`getDerivedStateFromProps\`
- 认出 \`UNSAFE_*\` 和字符串 ref，新文件改用函数组件
`,R=`# 6. 组合进阶：Context、ref、Portal、Suspense

这一章把组件拼成真正的界面。新 Context **≥16.3**。\`useContext\`、\`useRef\` **≥16.8**。Portal **≥16.0**。\`memo\`、\`lazy\`、\`Suspense\` **≥16.6**。旧 Context（\`contextTypes\` / \`getChildContext\`）在 **19** 移除。

组合的意思是：用 props 和 \`children\` 把块拼起来。新代码不靠 class 继承去扩展一个按钮。

## 入门

### children 把里面的块交给外层排版

外层决定边距和标题。里面放什么，由调用的人写。

\`\`\`tsx
function Card({ children }: { children: React.ReactNode }) {
  return <section className="card">{children}</section>;
}

function Page() {
  return (
    <Card>
      <h2>标题</h2>
      <p>正文</p>
    </Card>
  );
}
\`\`\`

### 具名属性是插槽

一块界面有固定的头、脚、操作区时，用分开的 prop，比一个大 \`children\` 更清楚。

\`\`\`tsx
function Dialog({ title, footer }: { title: React.ReactNode; footer: React.ReactNode }) {
  return (
    <section>
      <header>{title}</header>
      <footer>{footer}</footer>
    </section>
  );
}
\`\`\`

### 组件也可以当 prop 传

图标、空状态这种可替换的块，传一个组件或一个节点都行。

\`\`\`tsx
function Frame({ icon }: { icon: React.ReactNode }) {
  return (
    <p>
      {icon}
      工具
    </p>
  );
}

function Page() {
  return <Frame icon={<span>★</span>} />;
}
\`\`\`

### 两块要看同一份数据时，state 放到最近的父组件

父组件保存数据，用 props 传下去，用回调接上来。这叫提升 state。只有一处用的开关，留在那个组件里。

\`\`\`tsx
function Page() {
  const [temp, setTemp] = useState(20);
  return (
    <>
      <input value={temp} onChange={(e) => setTemp(Number(e.target.value))} />
      <p>{temp} ℃</p>
    </>
  );
}
\`\`\`

### 受控组件的值由父组件决定

父组件传入 \`value\` 和 \`onChange\`。子组件不私存一份当前字。

\`\`\`tsx
function Field({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <input value={value} onChange={(e) => onChange(e.target.value)} />;
}
\`\`\`

### 非受控组件自己记住初值之后的字

父组件只给 \`defaultValue\`。之后 DOM 或组件内部的 state 管当前值。

\`\`\`tsx
function Field({ defaultValue }: { defaultValue: string }) {
  const [value, setValue] = useState(defaultValue);
  return <input value={value} onChange={(e) => setValue(e.target.value)} />;
}
\`\`\`

## 初级

### 真正交给 DOM 的非受控，用 defaultValue

不写 \`value\` 时，输入框挂上之后不再受 React 的值控制。提交时用 \`FormData\` 或 ref 去读。

\`\`\`tsx
function Search() {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        console.log(String(new FormData(e.currentTarget).get('q')));
      }}
    >
      <input name="q" defaultValue="Ada" />
    </form>
  );
}
\`\`\`

### 中途从非受控改成受控会警告

一开始没有 \`value\`，后来又加上 \`value\`，React 认为这个控件换了模式。一开始就选定一种。

\`\`\`tsx
function Field() {
  const [value, setValue] = useState('Ada');
  return <input value={value} onChange={(e) => setValue(e.target.value)} />;
}
\`\`\`

### 兄弟要同步时，两份输入共用父组件的 state

一边改，另一边读同一份。全名在渲染时算出来。

\`\`\`tsx
function Page() {
  const [first, setFirst] = useState('Ada');
  const [last, setLast] = useState('Lovelace');
  return (
    <>
      <input value={first} onChange={(e) => setFirst(e.target.value)} />
      <input value={last} onChange={(e) => setLast(e.target.value)} />
      <p>{\`\${first} \${last}\`}</p>
    </>
  );
}
\`\`\`

### 不必为了「以后可能共享」先提升

数据只在一个输入框里用，state 就放在那里。跨很多层的主题和当前用户，再用 Context。

\`\`\`tsx
function SearchBox() {
  const [q, setQ] = useState('');
  return <input value={q} onChange={(e) => setQ(e.target.value)} />;
}
\`\`\`

### render props 把「怎么画」交给调用方

父组件传入一个函数。子组件算出位置或数据，再调用这个函数。旧代码里常见。新代码更常写成自定义 Hook，数据仍由调用方画。

\`\`\`tsx
function Mouse({ children }: { children: (pos: { x: number; y: number }) => React.ReactNode }) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  return (
    <div onMouseMove={(e) => setPos({ x: e.clientX, y: e.clientY })}>
      {children(pos)}
    </div>
  );
}
\`\`\`

### 高阶组件是包一层的函数

\`withLoading(Comp)\` 返回一个新组件。旧代码用它注入路由或权限。新代码把「是否加载中」写成 \`children\` 或一个 Hook，调用处自己分支。

\`\`\`tsx
function withLoading<P extends { loading?: boolean }>(View: (props: P) => React.ReactNode) {
  return function Loaded(props: P) {
    if (props.loading) return <p>加载中</p>;
    return View(props);
  };
}
\`\`\`

### Context 避免把当前用户逐层手传

上面提供一份值。下面谁要用，谁自己 \`useContext\`。中间的布局组件不用认识这个字段。

\`\`\`tsx
const UserContext = createContext('访客');

function Avatar() {
  const name = useContext(UserContext);
  return <p>{name}</p>;
}
\`\`\`

### ref 拿到 DOM，改它不会触发渲染

点按钮时调用 \`focus\`。\`ref.current\` 在提交之后才有节点。

\`\`\`tsx
function SearchBox() {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={ref} />
      <button type="button" onClick={() => ref.current?.focus()}>
        聚焦
      </button>
    </>
  );
}
\`\`\`

## 中级

### 插槽可以有默认内容

调用方没传 \`footer\` 时，用一块默认的按钮。传了就用调用方的。

\`\`\`tsx
function Dialog({ footer = <button type="button">关闭</button> }: { footer?: React.ReactNode }) {
  return <footer>{footer}</footer>;
}
\`\`\`

### 布局组件不要关心里面的数据

列表页、详情页都放进同一个 \`Shell\`。\`Shell\` 只排 \`children\`，不读业务字段。

\`\`\`tsx
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header>站点</header>
      <main>{children}</main>
    </>
  );
}
\`\`\`

### Provider 的 value 用稳定引用

每次渲染都写 \`{ user }\` 这种新对象，读了 Context 的组件都会重画。把 \`user\` 这份 state 直接当 value。

\`\`\`tsx
function App() {
  const [user, setUser] = useState({ name: 'Ada' });
  return (
    <UserContext.Provider value={user}>
      <Avatar />
    </UserContext.Provider>
  );
}
\`\`\`

### 类组件用 contextType 或 Consumer

\`static contextType\` 只能订一份，**≥16.6**。新代码用 \`useContext\`。旧 Context API 在 **19** 移除。

\`\`\`tsx
function Title() {
  return (
    <UserContext.Consumer>
      {(name) => <h1>{name}</h1>}
    </UserContext.Consumer>
  );
}
\`\`\`

### 19 之前函数组件用 forwardRef 转 ref

ref 曾经不是普通 prop。**≥16.3** 用 \`forwardRef\` 包一层。**≥19** 可以直接声明 \`ref\` 参数，见第 8 章。还要兼容 18 的库会继续写 \`forwardRef\`。

\`\`\`tsx
const Field = forwardRef<HTMLInputElement, { label: string }>(function Field({ label }, ref) {
  return (
    <label>
      {label}
      <input ref={ref} />
    </label>
  );
});
\`\`\`

### 回调 ref 在节点挂上和卸下时各调用一次

参数先是节点，卸下时是 \`null\`。动态列表里偶尔见到。\`createRef\` 给 class。

\`\`\`tsx
function Field() {
  return (
    <input
      ref={(node) => {
        if (node) node.focus();
      }}
    />
  );
}
\`\`\`

### Portal 把 DOM 挂到别的父节点

弹层放到 \`document.body\`，父级 \`overflow: hidden\` 裁不到它。React 树仍算原来的父组件。本仓库 Antd Modal 底层就是 Portal。

\`\`\`tsx
function Modal({ children }: { children: React.ReactNode }) {
  return createPortal(children, document.body);
}
\`\`\`

### Portal 里的点击仍按 React 树往上走

DOM 在 \`body\` 下，\`onClick\` 仍会冒泡到 React 里的父组件。Context 也按 React 树读。

\`\`\`tsx
function Page() {
  return (
    <div onClick={() => console.log('页')}>
      <Modal>
        <button type="button">关闭</button>
      </Modal>
    </div>
  );
}
\`\`\`

## 高级

日常页面可以晚一点用。弹层、拆包、以及读旧的高阶组件时再用。普通表单用上面的插槽和提升 state 就够。

### lazy 配合 Suspense 先显示一块备用界面

\`lazy\` 只支持默认导出。代码还在来的时候，最近的 \`Suspense\` 显示 \`fallback\`。没有 fallback 会往上找。

\`\`\`tsx
const Editor = lazy(() => import('./Editor'));

function Page() {
  return (
    <Suspense fallback={<p>加载中</p>}>
      <Editor />
    </Suspense>
  );
}
\`\`\`

### 16.6 的 Suspense 用来等代码

自己在渲染里抛一个 Promise 去等数据，客户端缺少缓存时会反复挂起。**19** 的 \`use(promise)\` 要配稳定的 Promise，见第 8 章。本仓库页面更常见的是路由级的 \`lazy\`。

\`\`\`tsx
function Page() {
  return (
    <Suspense fallback={<p>加载中</p>}>
      <Editor />
    </Suspense>
  );
}
\`\`\`

### 图表库留一块 DOM，在 effect 里创建

React 不再改这块子树。卸掉组件时销毁实例。这是接非 React 库的办法。

\`\`\`tsx
function ChartBox() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chart = new Chart(ref.current!);
    return () => chart.dispose();
  }, []);
  return <div ref={ref} />;
}
\`\`\`

### cloneElement 会改子元素的 props

旧代码用它给唯一的子节点塞 \`className\`。新代码把要加的东西做成插槽，或让子组件自己接收 prop。

\`\`\`tsx
function Box({ children }: { children: React.ReactElement<{ className?: string }> }) {
  return cloneElement(children, { className: 'box' });
}
\`\`\`

### 高阶组件会多一层，类型和 ref 都更绕

包一层之后，外面要 \`forwardRef\` 才能把 ref 传进去。静态方法也不会自动跟过去。新代码用 Hook 取出数据，JSX 留在调用处。

\`\`\`tsx
function useLoading(loading: boolean) {
  return loading ? '加载中' : '就绪';
}

function Save({ loading }: { loading: boolean }) {
  return <button type="button">{useLoading(loading)}</button>;
}
\`\`\`

### 一个巨大的 Context 不适合高频输入

value 一变，所有消费者都渲染。输入框的每个字留在局部 state。主题、当前用户、语言才放进 Context。本仓库语言在 \`@packages/i18n\` 的 \`I18nProvider\`。

\`\`\`tsx
function SearchBox() {
  const [q, setQ] = useState('');
  return <input value={q} onChange={(e) => setQ(e.target.value)} />;
}
\`\`\`

### memo 跳过的是渲染，不是组合方式

\`memo\`（**≥16.6**）浅比较 props。父组件每次传入新函数时，比较失败。组合解决的是块怎么拼，不是怎么少渲染。

\`\`\`tsx
const Row = memo(function Row({ name }: { name: string }) {
  return <li>{name}</li>;
});
\`\`\`

### Profiler 看这一块提交花了多久

**≥16.9**。\`onRender\` 会在提交后被调用。平时不要包在业务 JSX 上。错误边界的写法在第 5 章。

\`\`\`tsx
function Home() {
  return (
    <Profiler id="Home" onRender={() => console.log('提交')}>
      <h1>首页</h1>
    </Profiler>
  );
}
\`\`\`

## 看完你应该能

- 用 \`children\` 和具名插槽拼布局，而不是继承一个组件
- 把两份要同步的 state 提升到最近的父组件
- 分清受控的 \`value\` / \`onChange\` 和非受控的 \`defaultValue\`
- 读懂 render props 和高阶组件，新代码改成 Hook 或组合
- 用 Context 传当前用户，并用稳定的 value
- 用 ref 聚焦，用 Portal 挂弹层，用 \`lazy\` 和 \`Suspense\` 显示加载中
`,z=`# 7. React 18：并发渲染

**版本：≥18.0.0（2022-03-29）。** 本仓库已经是 19。18 的入口、自动批处理，以及「更新可以让一让」，仍然是基础。

JS 还是单线程。并发的意思是：React 可以暂停、丢掉一次没画完的渲染，先处理点击和输入，再回来画重的结果。

紧急更新要马上看见，例如输入框里的字。过渡更新用 \`startTransition\` 包起来，可以被打断。

## 入门

### 应用从 createRoot 挂上去

**≥18** 用 \`createRoot\`。不换入口，\`useTransition\` 和自动批处理都不完整。**19** 已经删掉 \`ReactDOM.render\`。卸掉调用 \`root.unmount()\`。

\`\`\`tsx
import { createRoot } from 'react-dom/client';

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
\`\`\`

### 同一次事件里的多次 setState 只画一轮

点一次，A 和 B 一起变。17 只在 React 的事件函数里合并。

\`\`\`tsx
function onClick(setA: (fn: (v: number) => number) => void, setB: (fn: (v: number) => number) => void) {
  setA((x) => x + 1);
  setB((x) => x + 1);
}
\`\`\`

### 18 起，定时器和 Promise 里也会合并

\`setTimeout\`、Promise、原生 \`addEventListener\` 里连续 \`setState\`，也是一轮。旧代码若靠「下一行 DOM 已经变了」来量高度，会量不到中间那一帧。

\`\`\`tsx
function later(setA: (fn: (v: number) => number) => void, setB: (fn: (v: number) => number) => void) {
  setTimeout(() => {
    setA((x) => x + 1);
    setB((x) => x + 1);
  }, 0);
}
\`\`\`

### 紧急更新和过渡更新分开

输入框马上写成 \`next\`。列表用的筛选可以慢一点，打字不会被大列表堵住。

\`\`\`tsx
function onChange(e: React.ChangeEvent<HTMLInputElement>) {
  const next = e.target.value;
  setQuery(next);
  startTransition(() => setFilter(next));
}
\`\`\`

### startTransition 可以写在组件外面

它不需要组件实例。包进去的 \`setState\` 是过渡更新。组件里要显示「还在算」，用 \`useTransition\`。

\`\`\`tsx
import { startTransition } from 'react';

function applyFilter(next: string, setFilter: (value: string) => void) {
  startTransition(() => setFilter(next));
}
\`\`\`

## 初级

### useTransition 给出 isPending

\`isPending\` 为真时，过渡更新还没画完。输入用的另一次 \`setState\` 不放进 transition，所以框仍然跟手。

\`\`\`tsx
function Search() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [isPending, startTransition] = useTransition();
  return (
    <>
      <input
        value={query}
        onChange={(e) => {
          const next = e.target.value;
          setQuery(next);
          startTransition(() => setFilter(next));
        }}
      />
      {isPending ? <p>筛选中</p> : <p>{filter}</p>}
    </>
  );
}
\`\`\`

### useDeferredValue 滞后一份已经有的值

框用最新的 \`query\`。列表先用上一次的 \`deferred\`，空闲再跟上。你不用自己包那一次 \`setState\`。

\`\`\`tsx
function Search({ query }: { query: string }) {
  const deferred = useDeferredValue(query);
  return <HugeList query={deferred} />;
}
\`\`\`

### 两者不相等时，就是还在跟上

\`query !== deferred\` 可以当「筛选中」。等滞后值追上，提示消失。

\`\`\`tsx
function SearchPage() {
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const pending = query !== deferred;
  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      {pending ? <p>筛选中</p> : null}
      <HugeList query={deferred} />
    </>
  );
}
\`\`\`

### 你清楚哪一次 setState 可以慢，用 transition

筛选、切 Tab 之后的大树，放进 \`startTransition\`。输入本身留在外面。

\`\`\`tsx
function onPick(id: string) {
  startTransition(() => setTab(id));
}
\`\`\`

### 你已经有紧急 state，只想延迟传下去，用 deferred

父组件已经 \`setQuery\`。子树只接收 \`useDeferredValue\` 的结果。

\`\`\`tsx
function Panel({ query }: { query: string }) {
  const deferred = useDeferredValue(query);
  return <HugeList query={deferred} />;
}
\`\`\`

### Suspense 先显示 fallback，再换成真正的子树

\`lazy\` 的代码还在加载时，最近的边界显示「加载中」。**16.6** 就能等代码。18 把它接进了并发渲染。

\`\`\`tsx
const Editor = lazy(() => import('./Editor'));

function Page() {
  return (
    <Suspense fallback={<p>加载中</p>}>
      <Editor />
    </Suspense>
  );
}
\`\`\`

### 开发时 Strict Mode 会双调用渲染和 effect

**18** 起，开发环境会把组件函数再跑一遍，用来看渲染是不是纯的。effect 会执行、清理、再执行。生产不会故意这样。

\`\`\`tsx
function Room({ id }: { id: string }) {
  useEffect(() => {
    const conn = connect(id);
    return () => conn.disconnect();
  }, [id]);
  return <p>{id}</p>;
}
\`\`\`

### 渲染函数有副作用时，双调用会暴露它

往组件外的变量 \`push\`，开发时可能推进去两次。渲染只应该算出界面。

\`\`\`tsx
function Item({ name }: { name: string }) {
  return <li>{name}</li>;
}
\`\`\`

## 中级

### 普通表单不要包 transition

几十个节点、一次点击改两三个 state，批处理已经并成一轮。什么都包上，看不出差别。

\`\`\`tsx
function Save() {
  const [name, setName] = useState('');
  return <input value={name} onChange={(e) => setName(e.target.value)} />;
}
\`\`\`

### 一万行 DOM 不会因为并发就变轻

并发能让输入先画。行数本身还在。那种列表要分页、虚拟列表，或第 6 章的 \`memo\`。

\`\`\`tsx
function Page({ rows }: { rows: { id: string; name: string }[] }) {
  const deferred = useDeferredValue(rows);
  return (
    <ul>
      {deferred.map((row) => (
        <li key={row.id}>{row.name}</li>
      ))}
    </ul>
  );
}
\`\`\`

### 过渡更新可以被新的输入丢掉

用户继续打字时，上一轮还没画完的筛选可以作废。最后留在屏幕上的是最新一次。

\`\`\`tsx
function onChange(value: string) {
  setQuery(value);
  startTransition(() => setFilter(value));
}
\`\`\`

### useDeferredValue 的初值可以单独给

**≥18** 的后面版本允许第二参数当第一次的值。不传时，第一次就是当前的 \`query\`。

\`\`\`tsx
function Search({ query }: { query: string }) {
  const deferred = useDeferredValue(query, '');
  return <HugeList query={deferred} />;
}
\`\`\`

### 流式 SSR 是把 HTML 分成多段推出去

服务器先推外壳和 \`Suspense\` 的 fallback，数据好了再推后面的 HTML。这是 React 的 \`renderToPipeableStream\`，不是某个服务器框架的页面写法。本仓库是 Vite SPA，没有这条链路。

\`\`\`tsx
import { renderToPipeableStream } from 'react-dom/server';

renderToPipeableStream(<App />, {
  onShellReady() {
    console.log('外壳可以先发出去');
  },
});
\`\`\`

### 浏览器接上已有 HTML 时用 hydrateRoot

节点已经在页面上，React 给它们补事件，而不是再 \`createRoot\` 画一遍。纯客户端入口不要换这个。**18** 起用 \`hydrateRoot\`，不要用 \`ReactDOM.hydrate\`。

\`\`\`tsx
import { hydrateRoot } from 'react-dom/client';

hydrateRoot(document.getElementById('root')!, <App />);
\`\`\`

### 客户端自己抛 Promise 等数据，缺少缓存会反复挂起

18 可以在渲染时挂起。每次渲染都创建新 Promise，边界会一直停在 fallback。等数据的稳定写法在第 8 章的 \`use\`。

\`\`\`tsx
function Page() {
  return (
    <Suspense fallback={<p>加载中</p>}>
      <Profile />
    </Suspense>
  );
}
\`\`\`

### useId 让服务端和浏览器对上同一个 id

无障碍要一对稳定 id 时用它。不要拿它当列表 \`key\`。**19.2** 起默认前缀是 \`_r_\`。

\`\`\`tsx
function Field({ label }: { label: string }) {
  const id = useId();
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <input id={id} />
    </>
  );
}
\`\`\`

## 高级

日常页面可以晚一点用。下面是出口和给库用的 Hook。业务表单保持普通 \`setState\`。

### 非要在下一行读到新 DOM，才用 flushSync

它立刻画出这次更新，并打断并发。量高度的旧代码才会碰到。平时让自动批处理合并。

\`\`\`tsx
import { flushSync } from 'react-dom';

function commit(setN: (value: number) => void) {
  flushSync(() => setN(1));
  console.log(document.getElementById('n')?.textContent);
}
\`\`\`

### useSyncExternalStore 避免读到撕开的两半

外部 store 在并发渲染里可能被读两次。这个 Hook 保证一次渲染看到同一份快照。Redux 这类库在用。业务页面通常直接 \`useState\`。**≥18**。

\`\`\`tsx
function Online() {
  const on = useSyncExternalStore(
    (cb) => {
      window.addEventListener('online', cb);
      return () => window.removeEventListener('online', cb);
    },
    () => navigator.onLine,
  );
  return <p>{on ? '在线' : '离线'}</p>;
}
\`\`\`

### useInsertionEffect 在 DOM 变更前插入样式

CSS-in-JS 库用它，避免用户看见没样式的一帧。本仓库没有这种库，页面写 scss 和 antd。业务组件不要调用它。

\`\`\`tsx
function Styled() {
  useInsertionEffect(() => {
    document.querySelector('#css')?.append('p{color:inherit}');
  }, []);
  return <p>正文</p>;
}
\`\`\`

### 18.3 没有新的页面模型

**18.3（2024）** 主要是升 19 之前的弃用警告，例如函数组件上的 \`defaultProps\`。看到警告，去对 [版本时间线](./01-version-timeline.md) 的移除表。

\`\`\`tsx
function Avatar({ size = 40 }: { size?: number }) {
  return <span>{size}</span>;
}
\`\`\`

### 选择可以按这四档记

普通表单什么都不包。你知道这次 \`setState\` 可以慢，用 \`startTransition\`。已有紧急 state，用 \`useDeferredValue\`。行数多到并发也忙不过来，就少画 DOM。

\`\`\`tsx
function onSearch(next: string) {
  setQuery(next);
  startTransition(() => setFilter(next));
}
\`\`\`

### 本仓库的入口已经是 createRoot

子应用在 \`main.tsx\` 里 \`createRoot\`，qiankun 卸载时 \`root.unmount()\`。业务页不用再写一遍，也不要换回 \`ReactDOM.render\`。

\`\`\`tsx
const root = createRoot(document.getElementById('root')!);
root.render(<App />);
\`\`\`

### Strict Mode 包在入口，不包在每一个按钮上

本仓库登录等入口的 \`render\` 里有 \`StrictMode\`。开发时 effect 走两遍是预期。生产构建不会故意双调用。

\`\`\`tsx
root.render(
  <StrictMode>
    <App />
  </StrictMode>,
);
\`\`\`

### 并发没有改单向数据流

过渡更新只是优先级低。数据仍然是 props 往下、回调往上。不要在渲染里改 DOM 来「抢先画完」。

\`\`\`tsx
function Child({ query }: { query: string }) {
  return <p>{query}</p>;
}
\`\`\`

## 看完你应该能

- 用 \`createRoot\` 挂上应用，并知道 19 不能再用 \`ReactDOM.render\`
- 在事件、定时器和 Promise 里连续 \`setState\`，预期只渲染一轮
- 用 \`useTransition\` 或 \`useDeferredValue\` 让输入先更新、大列表后跟上
- 说出普通表单不必包 \`startTransition\`
- 用一句话说明流式 SSR 是分段推出 HTML，本仓库的 Vite SPA 不走这条链路
- 知道开发时 Strict Mode 会双调用渲染和 effect，生产不会
`,B=`# 8. React 19 与 19.2

**19.0 稳定：2024-12。19.2：2025-10-01。** 本仓库 \`apps/*\` 依赖 \`react@^19.2\`。

19 接在 18 的并发上面，把表单提交、乐观更新、资源加载收进核心。服务端组件在带 RSC 的框架里才完整。本仓库是 Vite SPA + qiankun，只用浏览器里的那一部分。

下面写的都是已经稳定的 API。实验 API 不要当成页面必须使用的写法。React Compiler 是构建插件，本仓库没有默认打开。

## 入门

### ref 是函数组件的普通 prop

为了转给内部的 input，多数情况不必再包 \`forwardRef\`。\`forwardRef\` 还能用，主要给还要兼容 18 的库。类型用 \`@types/react\` 19。

\`\`\`tsx
function Input({ ref, ...rest }: React.ComponentProps<'input'>) {
  return <input ref={ref} {...rest} />;
}

function Page() {
  const elRef = useRef<HTMLInputElement>(null);
  return <Input ref={elRef} />;
}
\`\`\`

### Context 可以直接当 Provider

**≥19** 写成 \`<Theme value="dark">\`。\`<Theme.Provider>\` 仍然能用。旧的 \`getChildContext\` 不要写。

\`\`\`tsx
const Theme = createContext('light');

function App() {
  return (
    <Theme value="dark">
      <Panel />
    </Theme>
  );
}
\`\`\`

### 文档的 title 和 meta 可以写在组件里

React 会把 \`title\`、\`meta\`、\`link\` 提升到 \`document.head\`。本仓库的 SEO 更多走 \`@packages/seo\` 的 \`applyDocumentSeo\`，解决的是同一件事。

\`\`\`tsx
function Head({ title }: { title: string }) {
  return (
    <>
      <title>{title}</title>
      <meta name="description" content="工具列表" />
    </>
  );
}
\`\`\`

### 客户端表单可以把异步函数交给 action

提交后，React 知道这个函数还在跑。带 \`name\` 的字段会进 \`FormData\`。这是 **≥19.0** 的 Form Actions。不要加 \`'use server'\`。

\`\`\`tsx
function SaveForm() {
  return (
    <form
      action={async (formData) => {
        await api.save(String(formData.get('name')));
      }}
    >
      <input name="name" />
      <button type="submit">保存</button>
    </form>
  );
}
\`\`\`

### useFormStatus 读所在表单的提交状态

这个 Hook 来自 \`react-dom\`。调用它的组件必须渲染在那个 \`<form>\` 里面。表单自己那一层读不到 \`pending\`。

\`\`\`tsx
import { useFormStatus } from 'react-dom';

function SaveButton() {
  const { pending } = useFormStatus();
  return <button type="submit">{pending ? '保存中' : '保存'}</button>;
}
\`\`\`

### 本仓库的 Antd 表单继续用 onSubmit

Antd \`Form\` 的 \`onFinish\` / \`onSubmit\` 已经在用。不必为了新 API 改掉。原生 \`<form>\` 才考虑 \`action\`。

\`\`\`tsx
function Save() {
  const [name, setName] = useState('');
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        console.log(name);
      }}
    >
      <input value={name} onChange={(e) => setName(e.target.value)} />
      <button type="submit">保存</button>
    </form>
  );
}
\`\`\`

## 初级

### useActionState 同时给你结果、提交函数和 pending

实验期叫过 \`useFormState\`。函数的参数是上一次的 state 和 \`FormData\`。返回值变成下一次显示的 state。

\`\`\`tsx
function Editor() {
  const [error, submit, pending] = useActionState(
    async (_prev: string | null, formData: FormData) => {
      return save(String(formData.get('name')));
    },
    null,
  );
  return (
    <form action={submit}>
      <input name="name" />
      <button type="submit" disabled={pending}>
        保存
      </button>
      {error ? <p>{error}</p> : null}
    </form>
  );
}
\`\`\`

### 成功之后，未受控字段会被重置

Action 顺利结束时，React 清掉没写 \`value\` 的输入。受控输入仍由你的 state 决定。

\`\`\`tsx
function SaveForm() {
  return (
    <form action={async () => save()}>
      <input name="name" defaultValue="" />
      <button type="submit">保存</button>
    </form>
  );
}
\`\`\`

### use 可以读 Context

**≥19**。它可以写在 \`if\` 后面。别的 Hook 仍然要在顶层调用。

\`\`\`tsx
function Title({ fancy }: { fancy: boolean }) {
  if (!fancy) return <p>普通</p>;
  const theme = use(Theme);
  return <p>{theme}</p>;
}
\`\`\`

### use 也可以读一个稳定的 Promise

Promise 还没完成时，组件挂起，上面要有 \`Suspense\`。把同一次请求的 Promise 传进来。不要在渲染函数里每次 \`fetch()\` 出一个新的。

\`\`\`tsx
function UserName({ userPromise }: { userPromise: Promise<{ name: string }> }) {
  const user = use(userPromise);
  return <p>{user.name}</p>;
}
\`\`\`

### 页面外面用 Suspense 接住挂起

fallback 先显示。Promise 完成后再画 \`UserName\`。客户端列表页更常见的仍是 \`useEffect\` 或 \`@packages/openapi\`。

\`\`\`tsx
function Page({ userPromise }: { userPromise: Promise<{ name: string }> }) {
  return (
    <Suspense fallback={<p>加载中</p>}>
      <UserName userPromise={userPromise} />
    </Suspense>
  );
}
\`\`\`

### 函数组件的默认值写在参数上

**19** 弱化了函数组件上的 \`defaultProps\`。缺省用参数默认值。

\`\`\`tsx
function Avatar({ size = 40 }: { size?: number }) {
  return <span style={{ width: size }} />;
}
\`\`\`

### 从 18 升到 19，这些名字会直接失败

\`ReactDOM.render\`、字符串 ref、旧 Context 在 19 移除。\`propTypes\` 改用 TypeScript。入口用 \`createRoot\`。

\`\`\`tsx
import { createRoot } from 'react-dom/client';

createRoot(document.getElementById('root')!).render(<App />);
\`\`\`

## 中级

### useOptimistic 先画预计的结果

第一个参数是当前 state。第二个参数用「当前列表」和「这次要加的值」算出乐观列表。失败时画面回到原来的 state。

\`\`\`tsx
function Todos({ todos }: { todos: string[] }) {
  const [optimistic, addOptimistic] = useOptimistic(
    todos,
    (current, text: string) => [...current, text],
  );
  return <p>{optimistic.length}</p>;
}
\`\`\`

### 乐观更新要放进 transition

在 \`startTransition\` 里调用 \`addOptimistic\`，并开始真正的保存。保存抛错时，React 丢掉乐观值。

\`\`\`tsx
function onAdd(text: string) {
  startTransition(async () => {
    addOptimistic(text);
    await save(text);
  });
}
\`\`\`

### Action 会把这次提交当成一次更新

异步函数进行时，按钮可以用 \`pending\` 禁用。不要再并行维护一个容易对不上的 \`loading\` state，除非你还要覆盖 Antd 已经管好的按钮。

\`\`\`tsx
function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      保存
    </button>
  );
}
\`\`\`

### 纯客户端的 action 不要写 use server

\`'use server'\` 表示函数在服务端跑。本仓库是 Vite + qiankun 的浏览器应用，没有这套运行时。不要在 \`apps/main\` 里加那一行。

\`\`\`tsx
function SaveForm() {
  return (
    <form action={async (formData) => save(String(formData.get('name')))}>
      <input name="name" />
      <button type="submit">保存</button>
    </form>
  );
}
\`\`\`

### 服务端组件不能当 useEffect 的简写

**18 实验，19.0 稳定。** 服务端组件在服务器上跑完，把结果发到浏览器。它不能 \`useState\`、\`useEffect\`，也不能碰浏览器 API。要交互的那一块才是客户端组件。

\`\`\`tsx
function StaticPrice({ cents }: { cents: number }) {
  return <p>{(cents / 100).toFixed(2)}</p>;
}
\`\`\`

### 本仓库没有 RSC

浏览器里的 Vite + qiankun 不跑服务端组件。不要把 \`'use client'\` 抄进 \`apps/*\`。请求继续用 \`@packages/openapi\` 或第 3 章的 effect。

\`\`\`tsx
function Tools() {
  const [name, setName] = useState('');
  return <input value={name} onChange={(e) => setName(e.target.value)} />;
}
\`\`\`

### 回调 ref 可以返回清理函数

**≥19**。节点卸下时，React 调用你返回的函数。日常聚焦用 \`useRef\` 即可。

\`\`\`tsx
function Field() {
  return (
    <input
      ref={(node) => {
        if (!node) return;
        node.focus();
        return () => node.blur();
      }}
    />
  );
}
\`\`\`

### 19.1 没有另一套页面写法

**19.1（2025-03）** 是稳定补强。每天的组件仍然是函数、props 和 Hooks。

\`\`\`tsx
function Hello({ name }: { name: string }) {
  return <p>{name}</p>;
}
\`\`\`

## 高级

日常页面可以晚一点用。这些是 19.2 已经稳定的能力，普通表单可以先用上面的 \`onSubmit\` 或 \`action\`。

### Activity 在隐藏时留下 state，并停掉 effect

**≥19.2**。\`hidden\` 时界面不显示，DOM 和 state 还在，effect 会清理。\`visible\` 时再显示，effect 重新挂上。条件卸载会丢掉输入。一直挂着又会让定时器在后台跑。

\`\`\`tsx
import { Activity } from 'react';

function Tabs({ tab }: { tab: string }) {
  return (
    <Activity mode={tab === 'a' ? 'visible' : 'hidden'}>
      <PanelA />
    </Activity>
  );
}
\`\`\`

### useEffectEvent 读最新的 props，却不重新订阅

**≥19.2**。\`theme\` 变了不重新连接。\`roomId\` 变了会。不要把 \`onConnected\` 写进依赖，也不要拿它去关掉依赖检查。

\`\`\`tsx
function Room({ roomId, theme }: { roomId: string; theme: string }) {
  const onConnected = useEffectEvent(() => {
    console.log(theme);
  });
  useEffect(() => {
    const conn = connect(roomId);
    conn.on('open', () => onConnected());
    return () => conn.disconnect();
  }, [roomId]);
  return <p>{roomId}</p>;
}
\`\`\`

### 预加载字体和样式是给框架用的

\`preload\`、\`prefetchDNS\`、\`preinit\` 来自 \`react-dom\`。单页先让浏览器和打包结果自己加载。业务组件不必手写。

\`\`\`tsx
import { prefetchDNS } from 'react-dom';

function prepare() {
  prefetchDNS('https://example.com');
}
\`\`\`

### useId 的前缀在 19.2 变成 _r_

同一对 label 和 input 仍用 \`useId\`。这个前缀方便拿去当 \`view-transition-name\`。不要拿它当列表 \`key\`。

\`\`\`tsx
function Field({ label }: { label: string }) {
  const id = useId();
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <input id={id} />
    </>
  );
}
\`\`\`

### React Compiler 不会因为升到 19.2 就自动打开

编译器 1.0 在 **2025-10**，和 19.2 同一时期，但是构建插件。它帮你少写一部分 \`useMemo\` / \`useCallback\`。本仓库还没有把它当成默认必开项。

\`\`\`tsx
function Price({ cents }: { cents: number }) {
  const yuan = (cents / 100).toFixed(2);
  return <p>{yuan}</p>;
}
\`\`\`

### 资源提示和文档元数据可以一起出现在组件里

样式表、脚本的提升留给框架。页面标题用组件里的 \`title\`，或本仓库的 \`applyDocumentSeo\`。两套不要互相覆盖同一条标题。

\`\`\`tsx
function Page() {
  return (
    <>
      <title>工具</title>
      <h1>工具</h1>
    </>
  );
}
\`\`\`

### 写页面时的顺序

函数组件和 16.8 的 Hooks 先写。入口用已经接好的 \`createRoot\`。需要把 ref 交给输入框时，把它当 prop。大表格再加第 7 章的 transition。原生表单需要 pending 时再用 \`useActionState\`。

\`\`\`tsx
function Field({ ref, ...rest }: React.ComponentProps<'input'>) {
  return <input ref={ref} {...rest} />;
}
\`\`\`

### 19.2 的性能轨道在开发工具里看

Performance Tracks 用来在浏览器性能面板里看 React 的提交。它不改变组件怎么写。预渲染的 resume API 留给框架，业务页不调用。

\`\`\`tsx
function App() {
  return <h1>工具</h1>;
}
\`\`\`

## 看完你应该能

- 在函数组件参数里接收 \`ref\`，并转到内部 input
- 用 \`<Theme value="dark">\` 提供 Context
- 写一个不带 \`'use server'\` 的客户端 \`<form action>\`，并用 \`useFormStatus\` 或 \`useActionState\` 显示提交中
- 用 \`useOptimistic\` 先画一条新数据，失败再回到原 state
- 用 \`use\` 读 Context 或一个传进来的 Promise，并配上 \`Suspense\`
- 说出 Antd 表单继续 \`onSubmit\`，本仓库没有 RSC，\`Activity\` 是 19.2 的隐藏保留
`,V=`# 9. 生态与本仓库对照

React 本身不管路由、请求和打包。下面是写页面时要认识的周围工具，以及这个 monorepo 已经选好的答案。

本仓库是 **React 19.2**、**react-router-dom 7**、**antd 6**、根上的 **Vite 8**。JSX 配置是 \`packages/ts-config\` 里的 **\`react-jsx\`（≥17）**，组件文件可以不写 \`import React from 'react'\`。

## 入门

### 你写的是组件，Vite 负责送进浏览器

开发时按文件提供 ESM。生产时再打包。应用用 \`@vitejs/plugin-react\`。子应用再加 \`vite-plugin-qiankun\`。打包代码不要写进组件函数里。

\`\`\`tsx
export function ToolsPage() {
  return <h1>工具</h1>;
}
\`\`\`

### 一条路由对应一块界面

本仓库用 \`createBrowserRouter\` 和 \`RouterProvider\`。打开哪个 path，就渲染那一项的 \`element\`。

\`\`\`tsx
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

const router = createBrowserRouter([
  { path: '/tools', element: <ToolsPage /> },
]);

export function App() {
  return <RouterProvider router={router} />;
}
\`\`\`

### 地址里的参数用 useParams

路径写成 \`/tools/:id\`。组件里读 \`id\`。不要背 v5 的 \`<Switch>\` 和 \`<Route exact>\`。

\`\`\`tsx
import { useParams } from 'react-router-dom';

function ToolDetail() {
  const { id } = useParams();
  return <p>当前编号 {id}</p>;
}
\`\`\`

### 跳转用 useNavigate 或 Link

点击后改地址，用 v6/v7 的 \`useNavigate\`。声明式的跳转用 \`<Link to>\`。不要再找 \`withRouter\` 或 \`history.push\`。

\`\`\`tsx
import { Link, useNavigate } from 'react-router-dom';

function Go() {
  const nav = useNavigate();
  return (
    <>
      <Link to="/tools">工具</Link>
      <button type="button" onClick={() => nav('/tools')}>
        去工具
      </button>
    </>
  );
}
\`\`\`

### 按钮和表单优先用 antd

本仓库各应用依赖 **antd 6**，peer 是 React 19。它仍是 props 和 state，不是另一套框架。能用组件库的控件，不要再手写一套。

\`\`\`tsx
import { Button } from 'antd';

function Save() {
  return <Button type="primary">保存</Button>;
}
\`\`\`

### 输入框的字先放在组件自己的 state

请求结果也先放在这一页的 state。本仓库业务页没有装 Redux、Zustand 或 TanStack Query。

\`\`\`tsx
function ToolsPage() {
  const [q, setQ] = useState('');
  return <input value={q} onChange={(e) => setQ(e.target.value)} />;
}
\`\`\`

## 初级

### 嵌套路由画在 Outlet 里

父路由的 \`element\` 留一个 \`<Outlet />\`。子路由匹配到谁，谁就出现在那个位置。本仓库 \`apps/blog\` 的 \`/blog\` 就是这样套 \`list\` 和详情。

\`\`\`tsx
import { Outlet } from 'react-router-dom';

function BlogLayout() {
  return (
    <section>
      <Outlet />
    </section>
  );
}
\`\`\`

### 路由表用对象写在 router 文件里

\`path\`、\`element\`、\`children\` 放在一起。页面组件用 \`lazy\` 拆包时，外面要有 \`Suspense\`。本仓库博客列表就是 \`lazy(() => import(...))\`。

\`\`\`tsx
const List = lazy(() => import('@/pages/list'));

const router = createBrowserRouter([
  {
    path: '/blog',
    element: <Outlet />,
    children: [{ path: 'list', element: <List /> }],
  },
]);
\`\`\`

### 换一整屏才用路由

弹层、Tab、向导的下一步，用 state。不要为了打开一个对话框去改 URL，除非你确实要让别人能打开那个地址。

\`\`\`tsx
function Page() {
  const [open, setOpen] = useState(false);
  return (
    <button type="button" onClick={() => setOpen(true)}>
      {open ? '已打开' : '编辑'}
    </button>
  );
}
\`\`\`

### 接口走生成出来的 SDK

\`@packages/openapi\` 提供 \`OpenApiApiServer\` 这类工厂。契约在 \`api/*.yaml\`。调用生成的方法，不要在页面里另写一套 \`fetch\` 和平行类型。

\`\`\`tsx
import { OpenApiApiServer } from '@packages/openapi';

const api = OpenApiApiServer({ BASE: 'https://api-server.example' });

export function loadList() {
  return api.getStockList({ query: { page: 1 } });
}
\`\`\`

### 离开页面或关键字变了，取消上一次请求

在 \`useEffect\` 里请求时带上 \`AbortController\`，清理函数里 \`abort\`。过期响应不要 \`setState\` 盖住新结果。细节在第 3 章。

\`\`\`tsx
useEffect(() => {
  const ctrl = new AbortController();
  loadList(ctrl.signal);
  return () => ctrl.abort();
}, [q]);
\`\`\`

### 样式是 antd 加上同目录的 scss

各应用有 \`app.scss\` 和页面旁的 \`index.scss\`。没有安装 styled-components、Emotion 或 Tailwind，也没有把样式写成 \`*.module.css\`。少量间距可以用 \`style\`。

\`\`\`tsx
import { Button } from 'antd';
import './index.scss';

function Save() {
  return <Button type="primary">保存</Button>;
}
\`\`\`

### 弹层用 Antd Modal

它内部是 Portal，父级 \`overflow\` 裁不到。不要自己 \`appendChild\` 做对话框。图表那种非 React 库，才在 effect 里自己创建实例，见第 6 章。

\`\`\`tsx
import { Modal } from 'antd';

function Edit({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onCancel={onClose} title="编辑">
      <p>正文</p>
    </Modal>
  );
}
\`\`\`

### 语言放在 I18nProvider

\`I18nProvider\` 和 \`useT\` 来自 \`@packages/i18n\`。各子应用在 \`App\` 里包一层，并带上自己的 \`namespaces\`。文案不要散落成只写死在某一个按钮里的另一套字典。

\`\`\`tsx
import { I18nProvider } from '@packages/i18n';

function App() {
  return (
    <I18nProvider namespaces={['blog']}>
      <Page />
    </I18nProvider>
  );
}
\`\`\`

## 中级

### React Router 7 可以带 loader，本仓库没有用

库本身能在进页面之前读数据。这里的页面在组件里请求。不要为了文章里的 \`loader\` 去改现有路由表。

\`\`\`tsx
const router = createBrowserRouter([
  { path: '/tools', element: <ToolsPage /> },
]);
\`\`\`

### 全局 store 留给真有几十个无关页面一起改的数据

输入、弹窗、这一页的列表，留在局部 state。登录态和语言已经有 Context。列表卡了先分页。本仓库没有 Redux Toolkit，也没有 Zustand、Jotai。

\`\`\`tsx
function ToolsPage() {
  const [q, setQ] = useState('');
  return <input value={q} onChange={(e) => setQ(e.target.value)} />;
}
\`\`\`

### 类型直接写在参数上

用 \`Props\` 对象或内联类型。常用的是 \`ReactNode\`、\`ComponentProps<'button'>\`。不必强求 \`React.FC\`。\`@types/react\` 跟 19 走，\`ref\` 可以当 prop。

\`\`\`tsx
function Save({ children }: { children: React.ReactNode }) {
  return <button type="button">{children}</button>;
}
\`\`\`

### 测试的常见入口是按屏幕上的字来点

业界用 React Testing Library：按按钮文字找到节点，再点击，再看字变了没有。本仓库没有安装这个库，也没有 Jest 或 Vitest。提交前的检查是 **Oxlint**。

\`\`\`tsx
function Save() {
  const [n, setN] = useState(0);
  return (
    <button type="button" onClick={() => setN((v) => v + 1)}>
      已点 {n}
    </button>
  );
}
\`\`\`

### 和本仓库的关系：qiankun 子应用里写 React，控件用 antd

主应用用 \`registerMicroApps\` 和 \`start\` 按 URL 挂载子应用。\`activeRule\` 与路径前缀对齐，例如 \`/blog\`、\`/utils\`。子应用内部再用自己的 \`createBrowserRouter\`，path 带上同一前缀。挂载点在主应用布局里的容器。子应用 \`main.tsx\` 用 \`createRoot\` 渲染，里面是 antd 和这一章的函数组件。qiankun 卸载时调用 \`root.unmount()\`。样式以 antd 和各应用的 scss 为主，沙箱没有打开实验性样式隔离。

\`\`\`tsx
import { Button } from 'antd';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

const router = createBrowserRouter([
  { path: '/blog/list', element: <Button type="primary">教程</Button> },
]);

export function App() {
  return <RouterProvider router={router} />;
}
\`\`\`

### 子应用单独打开和被主应用挂上，走同一份 render

\`vite-plugin-qiankun\` 能看出来是不是在 qiankun 里。不在里面时，自己 \`createRoot\` 到 \`#root\`。在里面时，挂到主应用传进来的容器。业务组件不用判断这件事。

\`\`\`tsx
import { createRoot } from 'react-dom/client';

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
\`\`\`

### 生产前缀和开发端口在注册表里

\`packages/micro-app-cli/micro-apps.registry.json\` 写着名字和端口。主应用 \`apps/main/src/utils/micro_apps_dev.ts\` 写着 \`activeRule\` 和 \`prodBase\`，例如博客是 \`/blog\` 和 \`/blog/\`。路由 path 和这里不一致时，页面会空白。

\`\`\`tsx
const router = createBrowserRouter([
  { path: '/blog/list', element: <ToolsPage /> },
]);
\`\`\`

### Next.js 把路由、SSR 和 RSC 绑在一起

那是另一个框架，并绑死 React 版本。本仓库不是 Next。第 8 章的服务端组件不要抄进 \`apps/*\`。旧文章里的 \`react-scripts\` 已经冻结，这里不用 CRA。

\`\`\`tsx
export function ToolsPage() {
  return <h1>工具</h1>;
}
\`\`\`

## 高级

日常页面可以晚一点用。加一页时用上面的路由、局部 state、openapi 和 antd。下面是周围名字，以及本仓库明确没选的方案。

### 数据请求库管的是缓存，不是输入框

TanStack Query 这类库缓存服务端结果、做重试。本仓库没有安装。输入框的字仍然是 \`useState\`。接口方法仍来自 \`@packages/openapi\`。

\`\`\`tsx
function Search() {
  const [q, setQ] = useState('');
  return <input value={q} onChange={(e) => setQ(e.target.value)} />;
}
\`\`\`

### CSS-in-JS 和原子化 CSS 是别的项目的选择

那些方案用运行时插样式，或用类名工具生成 CSS。本仓库页面是 scss 文件加 antd 的 \`className\` / token。不要再加一套。

\`\`\`tsx
import { Button } from 'antd';

function Save() {
  return <Button className="save">保存</Button>;
}
\`\`\`

### enzyme 停在 class 和 16 那一代

新的测试按用户看得见的结果写。即便以后补测试运行器，也不要新开 enzyme。现在仓库里没有测试脚本。

\`\`\`tsx
function Hello({ name }: { name: string }) {
  return <p>你好，{name}</p>;
}
\`\`\`

### apps/agent 另有 Markdown 组件

\`@ant-design/x-markdown\` 只在 \`apps/agent\` 的依赖里，用来渲染对话。其他子应用没有这个包，不要在博客或工具页直接 import。

\`\`\`tsx
import { Button } from 'antd';

function Save() {
  return <Button type="primary">保存</Button>;
}
\`\`\`

### 表单能用 antd 的 Form 就用它

校验、布局、提交回调整套都有。字段值由 Form 管时，按 antd 的受控方式写。第 8 章的原生 \`action\` 留给你自己写的 \`<form>\`。

\`\`\`tsx
import { Button, Form, Input } from 'antd';

function Save() {
  return (
    <Form onFinish={(values) => console.log(values.name)}>
      <Form.Item name="name">
        <Input />
      </Form.Item>
      <Button htmlType="submit">保存</Button>
    </Form>
  );
}
\`\`\`

### 标题走 seo 包或 React 19 的 title

\`@packages/seo\` 的 \`applyDocumentSeo\` 直接改文档头。组件里的 \`<title>\` 是第 8 章的写法。同一页不要两套各写一个不同的标题。

\`\`\`tsx
function Page() {
  return (
    <>
      <title>工具</title>
      <h1>工具</h1>
    </>
  );
}
\`\`\`

### 官方文档按 19 来读

教程在 [react.dev/learn](https://react.dev/learn)。API 在 [react.dev/reference/react](https://react.dev/reference/react)。升级 18 和 19 的说明在官方博客：[18](https://react.dev/blog/2022/03/08/react-18-upgrade-guide)、[19](https://react.dev/blog/2024/04/25/react-19-upgrade-guide)。回到本目录的顺序看 [README](./README.md)。

\`\`\`tsx
import { useState } from 'react';

function Counter() {
  const [n, setN] = useState(0);
  return <button type="button" onClick={() => setN((v) => v + 1)}>{n}</button>;
}
\`\`\`

### 加一页时按这个放

在子应用写函数组件，用 \`useState\` 管输入。需要接口时调 \`@packages/openapi\`。在该应用的 \`router\` 里加一条 \`createBrowserRouter\` 的 path。弹层用 Antd Modal。文案进 \`@packages/i18n\`。

\`\`\`tsx
function ToolsPage() {
  const [q, setQ] = useState('');
  return <input value={q} onChange={(e) => setQ(e.target.value)} />;
}
\`\`\`

## 看完你应该能

- 用 \`createBrowserRouter\`、\`useParams\`、\`useNavigate\` 加一条带参数的路径
- 把输入留在 \`useState\`，把接口交给 \`OpenApiApiServer\`
- 说出样式是 antd 加 scss，测试运行器还没装，检查用 Oxlint
- 用一小节说清：qiankun 按 \`activeRule\` 挂载子应用，子应用内部是 React Router 和 antd
- 列出这里没有的东西：Redux、TanStack Query、Next、RSC、enzyme、CSS-in-JS
`,H=`# React

会一点 JavaScript、还没怎么写过 React 的话，按下面的顺序读。本仓库当前是 **React 19.2 + React Router 7 + Vite**。

调和器、Fiber、Lane、RSC 的源码在另一套笔记：[react-source](../react-source/README.md)。那套对照 [pomb.us](https://pomb.us/build-your-own-react/) 的迷你实现，以及 [卡颂《React技术揭秘》](https://react.iamkasong.com/) 的架构篇，接到 19.2。

用法以官方文档为准：[react.dev](https://react.dev)（跟 19.x）。旧大版归档在 \`18.react.dev\` 和 \`16.react.dev\`。

已经会 Hooks 的人，可以先看 [版本时间线](./01-version-timeline.md)，再跳到 [React 18](./07-react-18-concurrent.md) 和 [React 19](./08-react-19.md)。

| 顺序 | 文档 | 内容 | 建议版本基线 |
| --- | --- | --- | --- |
| 1 | [版本时间线](./01-version-timeline.md) | 0.14 → 19.2 特性对照、废弃清单 | 全程查阅 |
| 2 | [核心思想与 JSX](./02-core-ideas.md) | 组件、JSX、props、渲染、key | 任意；Fiber 起于 **16.0** |
| 3 | [交互：状态、事件、列表、表单](./03-state-events-lists-forms.md) | 单向数据流、受控组件、状态提升 | 函数组件写法按 **16.8+** |
| 4 | [Hooks 详解](./04-hooks.md) | 规则、内置 Hook、依赖数组、常见坑 | **16.8** 起；18/19 新 Hook 单独标注 |
| 5 | [类组件与生命周期](./05-class-lifecycle.md) | 对照表、何时还会碰到 class | **0.14–16** 遗产；新项目可略读 |
| 6 | [组合进阶](./06-composition-advanced.md) | Context、ref、Portal、Error Boundary、Suspense | **16.0–16.6** |
| 7 | [React 18：并发渲染](./07-react-18-concurrent.md) | \`createRoot\`、自动批处理、Transition | **18.0** |
| 8 | [React 19](./08-react-19.md) | Actions、\`use\`、RSC、ref 作 prop、Activity | **19.0 / 19.2** |
| 9 | [生态与本仓库](./09-ecosystem.md) | Router、状态库、构建、和本 monorepo 的对应关系 | 实践 |

文中版本标记：

- **≥16.8**：这一版起就能用，后面的大版本也行
- **仅 16.x**：只在那一代有意义，或后来被换掉
- **已废弃 / 已移除**：文中会写明从哪一版开始弃用、哪一版删掉

下面四层是读完对应章节后要会的清单。每一层都要能写出来，再进下一层。

## 入门

这一层对应 [核心思想与 JSX](./02-core-ideas.md)。会写函数组件、JSX、props 和 \`children\`。

### 会写一个返回 JSX 的函数组件

组件名大写。参数上的字段来自标签属性。返回值是这一小块界面。

\`\`\`tsx
function Hello({ name }: { name: string }) {
  return <p>你好，{name}</p>;
}

export function App() {
  return <Hello name="Ada" />;
}
\`\`\`

### 会在 JSX 里写表达式

花括号里放变量和运算。属性用 \`className\`，不用 \`class\`。

\`\`\`tsx
function Price({ cents }: { cents: number }) {
  return <p className="price">{(cents / 100).toFixed(2)}</p>;
}
\`\`\`

### 会用 children 把内容塞进外壳

标签中间的节点进 \`children\`。外壳负责标题和边距。

\`\`\`tsx
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
\`\`\`

### 会按条件返回不同界面

没登录就提前 \`return\`。两种互斥的样子用三元。数字 \`0\` 会画出来，空列表用三元。

\`\`\`tsx
function Notice({ count }: { count: number }) {
  return count > 0 ? <p>{count} 条</p> : <p>没有通知</p>;
}
\`\`\`

### 会说出数据往下、改动往上

子组件不改 props。它调用父组件传来的函数。单向数据流的细节在第 2 章和第 3 章。

\`\`\`tsx
function Child({ onAdd }: { onAdd: () => void }) {
  return (
    <button type="button" onClick={onAdd}>
      加一
    </button>
  );
}
\`\`\`

## 初级

这一层对应 [状态、事件、列表、表单](./03-state-events-lists-forms.md)，以及 [Hooks 详解](./04-hooks.md) 里的 \`useState\`、\`useEffect\`、\`useRef\`。

### 会用 useState 和更新函数

\`useState\` 从 **16.8** 就有。连点时用函数拿到上一次的值。不要 \`push\` 原数组。

\`\`\`tsx
import { useState } from 'react';

function Counter() {
  const [n, setN] = useState(0);
  return (
    <button type="button" onClick={() => setN((v) => v + 1)}>
      {n}
    </button>
  );
}
\`\`\`

### 会写受控输入

\`value\` 和 \`onChange\` 成对。框里的字就是 state。提交时先 \`preventDefault\`。

\`\`\`tsx
function Search() {
  const [q, setQ] = useState('');
  return <input value={q} onChange={(e) => setQ(e.target.value)} />;
}
\`\`\`

### 会给列表稳定的 key

\`key\` 用每一项自己的 id。下标会让输入跟着格子走。\`key\` 写在 \`map\` 的那一层。

\`\`\`tsx
function Names({ users }: { users: { id: string; name: string }[] }) {
  return (
    <ul>
      {users.map((u) => (
        <li key={u.id}>{u.name}</li>
      ))}
    </ul>
  );
}
\`\`\`

### 会传函数而不是调用结果

\`onClick={save}\` 把函数交给点击。\`onClick={save()}\` 会在渲染时立刻执行。

\`\`\`tsx
function Save({ onSave }: { onSave: () => void }) {
  return (
    <button type="button" onClick={onSave}>
      保存
    </button>
  );
}
\`\`\`

### 会写带清理的 effect

依赖写 \`[]\` 或 \`[id]\`。返回的函数在重跑前和卸掉时执行。点击才发生的请求放在事件里。

\`\`\`tsx
useEffect(() => {
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
}, []);
\`\`\`

### 会用 ref 记住节点或不触发渲染的数

\`current\` 改了，界面不重画。文件框和聚焦都走 ref。

\`\`\`tsx
function Box() {
  const el = useRef<HTMLDivElement>(null);
  return <div ref={el} />;
}
\`\`\`

## 中级

这一层对应 [Hooks 详解](./04-hooks.md) 后半和 [组合进阶](./06-composition-advanced.md)。路由进哪一页，看 [生态与本仓库](./09-ecosystem.md)。

### 会把共享 state 提升到最近的父组件

两个输入要同步时，state 放在父组件。渲染时算出派生值，不要再存一份。

\`\`\`tsx
function Page() {
  const [temp, setTemp] = useState(20);
  return (
    <>
      <input value={temp} onChange={(e) => setTemp(Number(e.target.value))} />
      <p>{temp}</p>
    </>
  );
}
\`\`\`

### 会用 Context 传当前用户或主题

\`createContext\` 加 \`useContext\`。value 用稳定引用。高频输入留在局部 state。语言在 \`@packages/i18n\`。

\`\`\`tsx
function Title() {
  const theme = useContext(ThemeContext);
  return <h1 data-theme={theme}>标题</h1>;
}
\`\`\`

### 会抽自定义 Hook

同一段订阅和清理出现两次，抽成 \`use\` 开头的函数。它复用逻辑，不复用 JSX。

\`\`\`tsx
function useOnline() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const go = () => setOn(navigator.onLine);
    window.addEventListener('online', go);
    return () => window.removeEventListener('online', go);
  }, []);
  return on;
}
\`\`\`

### 会用插槽和 children 拼页面

外壳收 \`children\` 或 \`footer\`。新代码不用高阶组件包一层，也不用 class 继承一个按钮。

\`\`\`tsx
function Card({ children }: { children: React.ReactNode }) {
  return <section>{children}</section>;
}
\`\`\`

### 会加一条本仓库风格的路由

\`createBrowserRouter\` 加 \`RouterProvider\`。参数用 \`useParams\`。子应用的 path 带上和 qiankun \`activeRule\` 一样的前缀。

\`\`\`tsx
const router = createBrowserRouter([
  { path: '/blog/list', element: <ToolsPage /> },
]);
\`\`\`

### 会分清受控组件和非受控组件

父组件拿着 \`value\` 就是受控。只有 \`defaultValue\` 就是非受控。不要两个一起写。

\`\`\`tsx
function Field({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <input value={value} onChange={(e) => onChange(e.target.value)} />;
}
\`\`\`

## 高级

日常页面可以晚一点用这一层。读旧代码、做大列表、或碰到 19 的表单时要会。章节分别是 [类组件](./05-class-lifecycle.md)、[React 18](./07-react-18-concurrent.md)、[React 19](./08-react-19.md)。

### 会读 class 的三条生命周期

请求在 \`componentDidMount\`。\`id\` 变了在 \`componentDidUpdate\`。清理在 \`componentWillUnmount\`。新文件写函数组件。

\`\`\`tsx
componentDidMount() {
  this.load(this.props.id);
}
\`\`\`

### 会写一个错误边界

渲染抛错时换成备用界面。点击和定时器里的异常用 \`try/catch\`。函数组件没有官方的等价 Hook。

\`\`\`tsx
static getDerivedStateFromError(err: Error) {
  return { err };
}
\`\`\`

### 会用 createRoot，并知道自动批处理

19 只认这个入口。一次点击里多次 \`setState\` 通常一轮。定时器里也一样。本仓库的 \`main.tsx\` 已经接好。

\`\`\`tsx
import { createRoot } from 'react-dom/client';

createRoot(document.getElementById('root')!).render(<App />);
\`\`\`

### 会把慢的列表标成过渡更新

输入立刻 \`setQuery\`。筛选放进 \`startTransition\` 或 \`useDeferredValue\`。普通表单不必包。

\`\`\`tsx
function onChange(next: string) {
  setQuery(next);
  startTransition(() => setFilter(next));
}
\`\`\`

### 会把 ref 当 prop，并会写客户端 form action

19 的函数组件直接收 \`ref\`。原生表单可以用 \`action\`。不要写 \`'use server'\`。Antd 表单继续 \`onSubmit\`。本仓库没有 RSC。

\`\`\`tsx
function Field({ ref, ...rest }: React.ComponentProps<'input'>) {
  return <input ref={ref} {...rest} />;
}
\`\`\`

### 会查版本表，而不是把每个 API 都当成 19 才有

Hooks 是 **16.8（2019-02）**。\`createRoot\` 是 **18.0（2022-03）**。Actions 是 **19.0（2024-12）**。废弃名字去看第 1 章的表。

\`\`\`tsx
import { useState } from 'react';

function Counter() {
  const [n, setN] = useState(0);
  return <p>{n}</p>;
}
\`\`\`

## 看完你应该能

- 按上表从第 2 章读到第 4 章，写出带 props、state、列表和输入框的函数组件
- 说出 \`useState\` 从 16.8 就有，\`createRoot\` 从 18 开始，\`ref\` 当 prop 从 19 开始
- 把共享数据提升到父组件，把主题和当前用户放进 Context
- 在子应用里加一条 React Router 7 的路由，控件用 antd，接口用 \`@packages/openapi\`
- 打开老代码时，到第 5 章对生命周期，而不是在新文件里写 class
- 知道本仓库是 Vite SPA + qiankun，第 8 章的 RSC 不抄进业务代码
`,U="# 1. Rolldown 版本与工具链位置\n\nRolldown 用 Rust 实现 Rollup 那套打包模型。你在本仓库里碰到它，是因为 Vite 8 把生产和依赖预构建都交给了它。先看时间，再决定配置写哪。\n\n| 时间 | 事件 |\n| --- | --- |\n| 2023–2024 | 公开开发，目标「Rust 实现的 Rollup」 |\n| Vite 7 | 可选 `rolldown-vite` 预演 |\n| **Vite 8（2026）** | **默认引擎**，不再默认调用 Rollup/esbuild |\n| Rolldown **1.0** | 稳定期；独立 CLI 也能打库 |\n\n同家族（Oxc 解析器）：\n\n| 工具 | 角色 |\n| --- | --- |\n| Oxc | AST/解析/转译 |\n| **Rolldown** | 打包 |\n| Oxlint | lint |\n| Oxfmt | format |\n| Vite | 开发服务器 + 调用 Rolldown |\n| tsdown | 库打包（生态方向，对标 tsup） |\n\n两张表的文字保持原样。本仓库根依赖是 `vite: ^8.0.1`，落在 **Vite 8（2026）** 那一行。`package.json` 里有 `oxlint` 和 `oxfmt`（根脚本 `format` 执行 `oxfmt`），没有 `tsdown`，也没有 `rolldown-vite`。\n\n## 入门\n\n### 停在 Vite 8 那一行\n\n看表先停在 **Vite 8（2026）**。默认引擎不再默认调用 Rollup 做生产打包，也不再默认用 esbuild 做依赖预构建和转译。\n\n```bash\nvite --version\n```\n\n打印 8.x 就对上表。2023–2024 那一行只说明它从哪来，不必按当年的实验配置写项目。\n\n### 为什么要有它\n\nRollup 产物干净，但是 JS 实现，大项目慢。esbuild 快，插件模型不同，应用拆包没有 Rollup 熟。\n\n```bash\nvite build\n```\n\nRolldown 尽量保住 Rollup 插件生态，同时把速度做到 esbuild 这一量级，让 Vite 的开发和生产共用一套打包语义。本仓库的 `vite build` 就是在用这个默认引擎。\n\n### Oxc 负责转换\n\n同家族表的第一行是解析和转译。\n\n```ts\nexport default { oxc: {} };\n```\n\nVite 8 转换走 Oxc。本仓库配置没有手写这个对象，默认就在用。打包不要写到 `oxc` 里。\n\n### 1.0 的独立 CLI\n\n表的最后一行说稳定期的独立 CLI 也能打库。\n\n```bash\nrolldown -c rolldown.config.js\n```\n\n本仓库应用不需要为了这一行去加配置文件。应用继续走 `vite build`。\n\n## 初级\n\n### 每天改的是 Vite 字段\n\nVite 8 的生产文件名交给默认引擎。\n\n```ts\nexport default {\n  build: {\n    rolldownOptions: {\n      output: { chunkFileNames: 'js/[name]-[hash].js' },\n    },\n  },\n};\n```\n\n本仓库还写了 `entryFileNames: 'jse/index-[name]-[hash].js'` 和 `assetFileNames: '[ext]/[name]-[hash].[ext]'`。\n\n### 不要再装预演包\n\nVite 7 若要同样的行为，得另装表里的 `rolldown-vite`。\n\n```bash\nvite --version\n```\n\n已经是 8，就用正式的 `vite`。根 `package.json` 只有这一项，版本 `^8.0.1`。两个包一起装会让你不知道 `vite` 命令跑的是哪一个。\n\n### 预构建也走 Rolldown\n\n缓存正常时，预构建选项留空。\n\n```ts\nexport default {\n  optimizeDeps: { rolldownOptions: {} },\n};\n```\n\nlogin 的配置写了 `optimizeDeps.include`，列出 `react`、`react-dom`、`react-router-dom`、`antd`。那是「提前纳入预构建」的名单，不是 `rolldownOptions` 的内部参数。\n\n### 旧键映射\n\n看着 2023 年的文章，在 Vite 8 项目里写 `build.rollupOptions`，会落到映射上。\n\n```ts\nbuild: { rolldownOptions: { output: { manualChunks: appManualChunks } } }\n```\n\n新代码写 `rolldownOptions`。转换侧同样从 `esbuild` 迁到 `oxc`。八个应用配置都已经是新键。\n\n**最常见的错：** 新代码仍写 `build.rollupOptions` 或 `optimizeDeps.esbuildOptions`。映射期能跑，不代表你该继续写旧键。\n\n## 中级\n\n### 用家族表分清步骤\n\n做应用时，避免装重复的工具。\n\n```bash\npnpm format\n```\n\n根脚本 `format` 执行的是 `oxfmt`。`lint` 在应用里执行 `oxlint`。它们不负责打页面。\n\n- Oxc：解析和转译。Vite 8 转换走它。\n- Rolldown：打包。`vite build` 和依赖预构建都调用它。\n- Oxlint / Oxfmt：lint 和 format。\n- Vite：开发服务器，再去调用 Rolldown。\n- tsdown：库打包方向，对标 tsup。本仓库没有把应用改成 tsdown。\n\n### 从 7 升到 8 时卸预演包\n\n什么时候按表改依赖：从 Vite 7 升到 8，要卸掉单独的 `rolldown-vite`，改用正式 `vite`。\n\n```bash\nvite --version\n```\n\n应用已经是 Vite 8，lint 也正常时，不要为了「全家桶」把业务构建改成直接调用 Oxlint 或 tsdown。\n\n### 预构建没有报错就不要填\n\n这是依赖预构建的出口。\n\n```ts\nexport default {\n  optimizeDeps: {\n    rolldownOptions: {},\n  },\n};\n```\n\nRollup 4 的生产配置留在还没升级的旧项目里，不要和这段同时生效。升级依赖后页面仍旧，用 `vite --force` 清 `node_modules/.vite`。\n\n### 本仓库真实挂上的 output\n\n每个应用的 `build.rolldownOptions.output` 是同一组键。\n\n```ts\noutput: {\n  assetFileNames: '[ext]/[name]-[hash].[ext]',\n  chunkFileNames: 'js/[name]-[hash].js',\n  entryFileNames: 'jse/index-[name]-[hash].js',\n  manualChunks: appManualChunks,\n}\n```\n\n`manualChunks` 的函数来自 `@packages/vite-build-utils`。要改分组时改 `packages/vite-build-utils/manual_chunks.mjs`。\n\n### Node 前提跟着 Vite\n\nRolldown 作为 Vite 8 的默认引擎，Node 要求沿用 Vite 5 以来的 18+。\n\n```bash\nnode -v\n```\n\n低于 18 时先升级 Node。不要用降 `build.target` 的办法绕过 Node 版本。本仓库的 `build.target` 是 `es2015`，那是产物语法，不是你本机的 Node。\n\n## 高级\n\n### 实验能力和库打包 CLI\n\n应用侧等 Vite 文档把能力标成稳定再开。表里没有把它们写成已经默认开启。\n\n```js\nexport default {\n  input: 'src/index.ts',\n  output: { file: 'dist/index.js', format: 'esm' },\n  external: ['react'],\n};\n```\n\n这是独立 `rolldown.config.js` 的形状，字段是 Rollup 的 `input`、`output`、`external`、`plugins`。原文提到的方向还有更灵活的 chunk、模块级持久缓存、Module Federation、full bundle mode（实验）。这里不给它们编配置键。应用继续把文件名和 `manualChunks` 写进 `build.rolldownOptions`。\n\n### 独立 CLI 替代不了的部分\n\n一份 `rolldown.config.js` 打得出 JS 包，打不出本仓库的开发体验。\n\n```ts\nexport default defineConfig({\n  base: '/blog/',\n  server: { port: 9002, cors: true, host: true },\n  define: deployTagDefine(),\n});\n```\n\nHTML 入口、HMR、端口、跨域头、`base`、`import.meta.env`、`define`、主应用的 `server.proxy`，都是 Vite 在调度。qiankun 的 `useDevMode` 也挂在 Vite 插件上。把这些挪进 Rolldown 配置，开发服务器不会出现。\n\n### 插件兼容的边界\n\n`resolveId`、`load`、`transform` 这些公开钩子按 Rollup 的方式写。\n\n```ts\n{\n  name: 'demo',\n  resolveId(id) { return null; },\n  load(id) { return null; },\n  transform(code, id) { return null; },\n}\n```\n\n依赖 Rollup JS 内部结构的插件会失败。`configureServer` 只存在于 Vite 插件，用来挂开发中间件。Rolldown 的 `plugins` 数组不提供这个钩子。本仓库子应用的插件是 `vite-plugin-qiankun`，主应用是 `@vitejs/plugin-react`。\n\n### 压缩和 minify\n\nVite 8 的压缩落在 Rolldown 这条链上。\n\n```ts\nbuild: { rolldownOptions: { output: { manualChunks: appManualChunks } } }\n```\n\n不要再按 Vite 7 的习惯指定 esbuild 压缩。本仓库没有 `esbuild` 字段，也没有 `build.minify` 的手写覆盖。产物体积不合适时，先看 `appManualChunks` 和动态 `import()`。\n\n### tsdown 不是 8 的别名\n\n家族表最后一行是库打包方向，API 类似下一代 tsup。\n\n```bash\nvite build\n```\n\n本仓库没有改用 tsdown，也没有 tsup。应用构建保持 `vite build`。workspace 里的 `packages/*` 由 Vite 直接解析源码。\n\n## 看完你应该能\n\n- 把本仓库 Vite 8 对上表里「默认引擎」那一行。\n- 说出 Oxc 转译、Rolldown 打包、Vite 提供开发服务器，Oxlint 和 Oxfmt 不打页面。\n- 在 Vite 8 里写 `rolldownOptions`，不再新装 `rolldown-vite`。\n- 分清 tsdown 是库打包方向，本仓库应用没有改用它。\n- 用 `input`、`output`、`external`、`plugins` 描述独立配置，并说明代理、`base`、HMR 仍在 Vite。\n- 知道实验中的联邦和 full bundle mode 没有在本仓库的配置里打开，也不要编造它们的键。\n",W="# 2. 概念、配置、和 Vite 8\n\nRolldown 是 Rust 写的 Rollup 后继：插件钩子对齐 Rollup，速度接近 esbuild。在本仓库里，你通过 Vite 8 用到它。生产打包和 `node_modules` 的预构建都是这条链。转换是 Oxc，不是再默认走 esbuild。\n\n根依赖 `vite: ^8.0.1`。没有单独的 rolldown 脚本。改配置只改 `apps/*/vite.config.ts` 的 `build.rolldownOptions`，以及已经接好的 `appManualChunks`。\n\n## 入门\n\n### 日常不必执行 rolldown\n\n做 Vite 应用时用它，打开 `vite.config.ts`，只写打包器那一段。\n\n```ts\nexport default {\n  build: {\n    rolldownOptions: {\n      output: {\n        manualChunks: appManualChunks,\n      },\n    },\n  },\n};\n```\n\n`vite build` 之后，React 进 `react-vendor`，其余依赖进 `vendor`。这是本仓库函数的结果，不是再手写一个对象。\n\n### 对着 dist 核对\n\n产物在 `build.outDir`。本仓库是 `../../dist/<应用名>`。\n\n```text\ndist/blog/jse/index-....js\ndist/blog/js/react-vendor-....js\ndist/blog/js/vendor-....js\n```\n\n入口在 `jse/`，异步块和拆出来的块在 `js/`。hash 来自内容。只改业务组件时，vendor 文件名可以不变。\n\n### 开发期不要去 dist 找\n\n`vite` 仍按模块把源码交给浏览器。Rolldown 在开发期只做依赖预构建。\n\n```bash\nvite\n```\n\n结果在 `node_modules/.vite`。没换依赖就会复用。升级了 `react` 却还看到旧接口，清这个目录，不要先改 `manualChunks`。\n\n### 页面用动态 import 自己拆\n\n`manualChunks` 写依赖的归属，不写每个页面的路径。\n\n```ts\nconst Page = () => import('./pages/list');\n```\n\n把所有页面都写进 `manualChunks`，缓存会碎。`appManualChunks` 对不含 `node_modules` 的 id 直接返回，页面块留给动态导入。\n\n### 和旧配置的分界\n\n看到旧配置里的 `rollupOptions`，先确认 Vite 是不是 8。\n\n```bash\nvite --version\n```\n\n8.x 用 `rolldownOptions`。Vite 2 到 7 的预构建是 esbuild，生产是 Rollup。\n\n## 初级\n\n### 依赖拆块的对象写法\n\n对象的键是块名，值是包名数组。这是教学形状。\n\n```ts\noutput: {\n  manualChunks: { 'react-vendor': ['react', 'react-dom'] },\n}\n```\n\n本仓库用函数，不用这个对象。两套一起写时，后写的会盖掉 `appManualChunks`。\n\n### 本仓库的函数\n\n`packages/vite-build-utils/manual_chunks.mjs` 按 id 归类。\n\n```js\nexport function appManualChunks(id) {\n  if (!id.includes('node_modules')) return;\n  if (/\\/node_modules\\/react-dom\\//.test(id)) return 'react-vendor';\n  if (/\\/node_modules\\/react\\//.test(id)) return 'react-vendor';\n  if (/\\/node_modules\\/scheduler\\//.test(id)) return 'react-vendor';\n  return 'vendor';\n}\n```\n\n真实文件里 `react`、`react-dom`、`scheduler` 写在同一个判断里。其余依赖返回 `vendor`。文件里还有几段注释掉的分组（路由、qiankun、antd），现在没有生效。\n\n### 产物文件名\n\nchunk 落在 `js/` 下，文件名带 hash。\n\n```ts\noutput: {\n  chunkFileNames: 'js/[name]-[hash].js',\n}\n```\n\n入口文件用 `entryFileNames`，静态资源用 `assetFileNames`。本仓库三行都写了。没有需求就不要再改模板。\n\n### 预构建过期\n\n升级依赖后页面还是旧模块时，丢掉缓存再启动。\n\n```bash\nvite --force\n```\n\n这是 Vite 的参数，会忽略 `node_modules/.vite`。业务源码的 HMR 不需要它。\n\n### login 的 include\n\n某个依赖要提前打进预构建时，写 `optimizeDeps.include`。\n\n```ts\noptimizeDeps: {\n  include: ['react', 'react-dom', 'react-router-dom', 'antd'],\n}\n```\n\n只有 `apps/login/vite.config.ts` 有这段。其它应用预构建正常时不要复制。\n\n**最常见的错：** 新代码仍写 `build.rollupOptions` 或 `optimizeDeps.esbuildOptions`。Vite 8 写 `build.rolldownOptions` 和 `optimizeDeps.rolldownOptions`。\n\n### 插件先对钩子\n\n多数 Rollup 插件的 `resolveId`、`load`、`transform` 还能用。\n\n```ts\nexport default {\n  plugins: [react()],\n};\n```\n\n插件如果依赖 Rollup 的内部对象，会在 8 上失败。主应用的插件数组是 `@vitejs/plugin-react`。子应用开发期是 `vite-plugin-qiankun`，生产构建才把 `react()` 加回去。\n\n## 中级\n\n### 文件名和拆包写在一处\n\n真正上线的应用，覆盖打包器选项，开发服务器仍写在 `server`。\n\n```ts\nimport { defineConfig } from 'vite';\nimport { appManualChunks } from '@packages/vite-build-utils';\n\nexport default defineConfig({\n  build: {\n    outDir: '../../dist/blog',\n    target: 'es2015',\n    rolldownOptions: {\n      output: {\n        manualChunks: appManualChunks,\n        chunkFileNames: 'js/[name]-[hash].js',\n        entryFileNames: 'jse/index-[name]-[hash].js',\n        assetFileNames: '[ext]/[name]-[hash].[ext]',\n      },\n    },\n  },\n});\n```\n\n`outDir` 和 `target` 是 Vite 的 `build` 字段，不是 Rolldown 专有的。八个应用的 `target` 都是 `es2015`。`chunkSizeWarningLimit` 只提高警告线，多数应用是 900，login 和 utils 是 1600。\n\n### 和 Rollup、esbuild 的位置\n\n同一张表用来读旧文章。\n\n| | Rollup 4 | esbuild | Rolldown |\n| --- | --- | --- | --- |\n| 语言 | JS | Go | Rust |\n| 插件生态 | 最成熟（库） | 自己一套 | 走 Rollup 模型 |\n| Vite 里 | 7 及以前生产 | 7 及以前预构建+minify | **8 默认全程** |\n| 拆 chunk | 强 | 弱一些 | 对齐 Rollup 并增强 |\n\n「8 默认全程」指的是生产和依赖预构建，以及压缩落在这条链上。源码转换是 Oxc，开发服务器是 Vite。\n\n### 相同的配置名字\n\n这些键和 Rollup 相同，写在 Vite 里时套一层 `rolldownOptions`。\n\n```ts\nbuild: {\n  rolldownOptions: {\n    external: ['react'],\n    output: { format: 'es', manualChunks: appManualChunks },\n  },\n}\n```\n\n应用站点不要写 `external: ['react']`，否则页面会缺 React。`external` 留给库。本仓库应用只在 `output` 里写了文件名和 `manualChunks`，没有写 `external`。独立配置里的 `format: 'esm'` 是库的输出格式；站点的格式由 Vite 按浏览器包来定。\n\n### 什么时候改、什么时候留着\n\n生产包太大、你要指定 React 单独成块时，改 `manual_chunks.mjs`。\n\n```js\nreturn 'vendor';\n```\n\n`apps/main/vite.config.ts` 已经通过 `appManualChunks` 拆过。再写一个 `manualChunks` 对象会盖掉工具函数。应用还小、网络里也没有一份特别大的 vendor 时，保持现在的函数。打库不要为了这份应用配置去跑 Rolldown。\n\n### 预构建和压缩不要退回 esbuild\n\n预构建没有报错时，不要写 `optimizeDeps.rolldownOptions`。\n\n```ts\noptimizeDeps: { include: ['react'] }\n```\n\nminify 在 Vite 8 也落在这条链上，不要再按 Vite 7 的习惯指定 esbuild 压缩。本仓库没有 `esbuild` 配置块。\n\n### 开发服务器的字段不要塞进来\n\n端口、代理、前缀、环境变量仍是 Vite 的。\n\n```ts\nexport default {\n  base: '/blog/',\n  server: { port: 9002, host: true, cors: true },\n  define: deployTagDefine(),\n};\n```\n\n主应用 `base` 在开发是 `/`、生产是 `/main/`，`server.proxy` 来自 `microAppsDev`。子应用没有 `proxy`。这些写进 `rolldownOptions` 不会生效。\n\n### 日志\n\n打包或插件报错时，先看 Vite 打出来的插件名。\n\n```bash\nvite --debug\n```\n\n这是 Vite 的参数，不是新的 npm 脚本。确认是某个第三方插件碰了 Rollup 内部之后，再决定换插件。不要为了这条日志去改 `manualChunks`。\n\n## 高级\n\n### 独立 CLI 的配置\n\n脱离 Vite、单独打一个库时，才用 CLI。字段大体抄 Rollup。\n\n```js\nexport default {\n  input: 'src/index.ts',\n  output: { file: 'dist/index.js', format: 'esm' },\n  external: ['react'],\n  plugins: [],\n};\n```\n\n保存为 `rolldown.config.js` 后执行：\n\n```bash\nrolldown -c rolldown.config.js\n```\n\n`external` 让 React 留在包外面。这不是本仓库应用的构建命令。仓库里的 `packages/*` 也没有这份文件，它们由 Vite 在 workspace 里解析源码。双格式、声明文件若要一条命令做完，看 tsup 那篇；本仓库同样没有 tsup。\n\n### output 还可以是数组\n\n库要同时出 ESM 和 CJS 时，`output` 用数组，和 Rollup 一样。\n\n```js\noutput: [\n  { file: 'dist/index.js', format: 'esm' },\n  { file: 'dist/index.cjs', format: 'cjs' },\n]\n```\n\n站点构建不要写成数组去模仿库。本仓库站点只有一个 `output` 对象，里面是文件名和 `manualChunks`。UMD 的 `name`、`globals` 也是库要进 `<script>` 时才写，应用配置里没有。\n\n### 插件钩子\n\n自己写打包插件时，按 Rollup 的顺序理解：`resolveId`，然后 `load`，然后 `transform`。\n\n```js\nfunction banner() {\n  return {\n    name: 'banner',\n    resolveId() { return null; },\n    load() { return null; },\n    transform(code, id) {\n      if (!id.endsWith('index.ts')) return null;\n      return code;\n    },\n  };\n}\n```\n\n返回 `null` 表示交给下一个插件。这段不是本仓库的文件。Vite 独有的开发服务器中间件仍然放在 Vite 插件的 `configureServer`，不要指望 Rolldown 配置去挂端口。\n\n### 还不能当独立打包器替掉的部分\n\n用人话讲，独立的 Rolldown 现在能按 Rollup 的 `input`、`output`、`external`、`plugins` 打出一个库。它还不能换掉本仓库这一整条应用链路：\n\n```ts\nexport default defineConfig((config) => {\n  return {\n    base: '/main/',\n    plugins: [react()],\n    server: { port: 9000 },\n  };\n});\n```\n\n- 浏览器开发时的原生 ESM、HMR、报错浮层，是 Vite 开发服务器。\n- `index.html` 作为入口、按 `base` 改写资源地址，是 Vite。\n- `.env` 里的 `VITE_`、`loadEnv`、`define` 注入 `VITE_DEPLOY_TAG`，是 Vite。\n- 主应用把 `/blog` 转到 9002，并在整页刷新时 `bypass` 回自己的 HTML，是 `server.proxy`。\n- 子应用作为 qiankun 微应用，靠 `vite-plugin-qiankun` 的 `useDevMode`。\n- `configureServer` 这种中间件钩子不在 Rolldown 的配置里。\n- 依赖 Rollup 内部实现的插件不能假设已经能跑。\n- 原文里的 Module Federation、full bundle mode、模块级持久缓存、更灵活的 chunk，还没有写成要在本仓库打开的默认项。不要编一个不存在的键去打开它们。\n\n打库也可以仍用 Rollup 或 tsup。本仓库哪条都还没用在 `packages/*` 上。\n\n### 和 webpack 的 splitChunks\n\nwebpack 的 `splitChunks` 在这里对应 `output.manualChunks`。\n\n```js\nsplitChunks: { chunks: 'all' }\n```\n\n本仓库没有 webpack。已经用函数拆过 React 和 vendor 时，不要再引入一份 webpack 配置去「对齐概念」。\n\n### sourcemap 仍是 Vite 的 build 字段\n\n产物要带映射时，写在 `build.sourcemap`。\n\n```ts\nbuild: { sourcemap: true }\n```\n\n本仓库八份配置都没写。打开后映射会进 `dist/<应用名>/`。排完关掉。这不是 `rolldownOptions` 里才能写的键。库的 Rollup 配置则把 `sourcemap: true` 放在 `output` 上。\n\n### SSR 不归这个对象\n\n`build.ssr` 指向 Node 入口，是 Vite 的构建模式。\n\n```ts\nbuild: { ssr: 'src/entry-server.ts' }\n```\n\n本仓库没有这个字段。不要把它塞进 `rolldownOptions`。服务器中间件若要嵌 Vite，用 `server.middlewareMode`，那也是 Vite 的开发服务器选项。现有应用使用 `server.port`。\n\n## 看完你应该能\n\n- 在 Vite 配置里说明 `manualChunks` 为什么必须继续用 `appManualChunks`。\n- 用三个文件名模板对上 `dist/<应用名>/` 里的 `jse/`、`js/` 和按扩展名分的资源。\n- 依赖更新后执行 `vite --force`，清掉 `node_modules/.vite`。\n- 列出和 Rollup 相同的 `input`、`output`、`external`、`plugins`、`manualChunks`。\n- 用人话说明开发服务器、HMR、`base`、代理、环境变量和 qiankun 仍是 Vite 的事。\n- 独立 `rolldown -c` 只作为库的形状来认识，并且不为实验功能编造配置键。\n",G="# Rolldown\n\n**定位：** 用 Rust 写的打包器，插件 API 对齐 Rollup，速度接近 esbuild。VoidZero / Vite 团队主导。Vite 8 默认的生产打包和依赖预构建都是它。本仓库的 `build.rolldownOptions` 就是在配它。\n\nRolldown 是 Rollup 的后继。Vite 管应用开发服务器，并在 8 里调用 Rolldown。Webpack 是更早的应用打包器。Rollup 仍然用来打库。tsup 是包在 esbuild 和 Rollup 插件之上的库打包命令，不是 Rolldown 的外壳。\n\n官方：[rolldown.rs](https://rolldown.rs/)\n\n| | 文档 |\n| --- | --- |\n| 1 | [版本与关系](./01-version-timeline.md) |\n| 2 | [概念、配置、和 Rollup/Vite](./02-concepts.md) |\n\n根 `package.json` 的 `vite` 是 `^8.0.1`。应用目录的脚本仍是 `dev`（`vite`）、`build`（先 `emit_deploy_tag_env.mjs`，再 `tsc -b`，再 `vite build`）、`preview`（`vite preview`）。仓库没有单独的 `rolldown` 脚本。日常改 `apps/*/vite.config.ts` 里的 `build.rolldownOptions`。\n\n## 入门\n\n### 把 Vite 8 和默认引擎对上\n\n先读版本那篇。Vite 8 的生产和依赖预构建是 Rolldown，不必再装 `rolldown-vite`。\n\n```bash\nvite --version\n```\n\n看到 8.x，转换走同家族的 Oxc。开发服务器仍是 Vite。\n\n### 配置写在 Vite 里\n\n生产 chunk 的名字交给 `build.rolldownOptions`。\n\n```ts\nbuild: {\n  rolldownOptions: {\n    output: { chunkFileNames: 'js/[name]-[hash].js' },\n  },\n}\n```\n\n本仓库八个应用都写了这层，另外还有 `entryFileNames`、`assetFileNames` 和 `manualChunks`。\n\n### 和 Rollup 相同的那几个字段\n\n库配置里常见的 `input`、`output`、`external`、`plugins`，Rolldown 按同一套名字收。\n\n```js\nexport default {\n  input: 'src/index.ts',\n  output: { file: 'dist/index.js', format: 'esm' },\n  external: ['react'],\n};\n```\n\n应用不要另存一份 `rolldown.config.js`。同样的意图写进 `build.rolldownOptions`。这段是教学形状，本仓库没有这个文件。\n\n### 预构建缓存\n\n依赖升级后页面仍是旧模块时，丢掉预构建结果再启动。\n\n```bash\nvite --force\n```\n\n缓存目录是 `node_modules/.vite`。Rolldown 在开发期做的是这件事，源码仍由浏览器按 ESM 来要。\n\n## 初级\n\n### 新代码写 rolldownOptions\n\n再读概念篇的前半。Vite 7 及以前的生产字段叫 `build.rollupOptions`。\n\n```ts\nbuild: { rolldownOptions: { output: {} } }\n```\n\n旧键还会映射一阵，随后弃用。本仓库的配置已经是新键。\n\n### manualChunks\n\n把稳定的大依赖拆出去，业务变了用户可以继续用缓存里的那一块。\n\n```ts\nmanualChunks: { 'react-vendor': ['react', 'react-dom'] }\n```\n\n本仓库没有写这个对象。每个应用写的是 `manualChunks: appManualChunks`。函数在 `packages/vite-build-utils/manual_chunks.mjs`。\n\n### 文件名模板\n\n内容变了，地址才变。\n\n```ts\noutput: {\n  entryFileNames: 'jse/index-[name]-[hash].js',\n  chunkFileNames: 'js/[name]-[hash].js',\n  assetFileNames: '[ext]/[name]-[hash].[ext]',\n}\n```\n\n这三行是本仓库真实在用的模板。入口进 `jse/`，异步块进 `js/`。\n\n### 预构建选项的新字段\n\n`optimizeDeps.esbuildOptions` 在 8 里改成 `optimizeDeps.rolldownOptions`。\n\n```ts\noptimizeDeps: { rolldownOptions: {} }\n```\n\n没有预构建报错就留空。本仓库只有 login 写了 `optimizeDeps.include`，没有填 `rolldownOptions`。\n\n**最常见的错：** 在 Vite 8 里继续写 `build.rollupOptions`。新代码写 `rolldownOptions`。\n\n## 中级\n\n### 拆包改函数，不改每个应用\n\n概念篇的项目配置那一层，要会判断拆包该写在应用里，还是已经交给 `appManualChunks`。\n\n```ts\nimport { appManualChunks } from '@packages/vite-build-utils';\n\nmanualChunks: appManualChunks\n```\n\n`apps/main/vite.config.ts` 和其余七个应用都是这一行。React、`react-dom`、`scheduler` 进 `react-vendor`，其余 `node_modules` 进 `vendor`。再写一个对象会盖掉函数。\n\n### 开发和生产各用它做什么\n\n开发时浏览器按模块要 `/src/...`。Rolldown 把依赖预构建成少量 ESM。\n\n```bash\nvite build\n```\n\n生产才把应用打进 `build.outDir`。本仓库是仓库根的 `dist/<应用名>/`。Vite 2 到 7 这两件事分别是 esbuild 和 Rollup。\n\n### 插件钩子沿用 Rollup 的名字\n\n多数 Rollup 插件的 `resolveId`、`load`、`transform` 还能用。\n\n```ts\n{\n  name: 'demo',\n  transform(code, id) {\n    return null;\n  },\n}\n```\n\n插件如果依赖 Rollup 的内部对象，会在 8 上失败。先对官方迁移说明，不要先把 Vite 降回 7。\n\n### 转换不是 Rolldown 的活\n\n源码里的 TypeScript 和 JSX 由 Oxc 转。打包才是 Rolldown。\n\n```ts\nexport default { oxc: {} };\n```\n\n本仓库没有手写 `oxc`。旧的 `esbuild: { jsxInject }` 对不上现在这条链。\n\n## 高级\n\n### 独立配置长什么样\n\n脱离 Vite、单独打一个库时，字段仍是 Rollup 那几个。\n\n```js\nexport default {\n  input: 'src/index.ts',\n  output: { file: 'dist/index.js', format: 'esm' },\n  external: ['react'],\n  plugins: [],\n};\n```\n\n```bash\nrolldown -c rolldown.config.js\n```\n\n本仓库应用不走这条命令，也没有要求你新增这个文件。打库仍可以用 Rollup 或 tsup。\n\n### 开发服务器替代不了\n\nRolldown 不负责本仓库这些事：`index.html` 入口、HMR、`server.port`、`server.proxy`、`base`、`import.meta.env`、`define`。\n\n```ts\nserver: { port: 9000, proxy: { '/blog': 'http://127.0.0.1:9002' } }\n```\n\n这些留在 Vite。`configureServer` 也是 Vite 插件的钩子，写进 `rolldownOptions` 不会挂上端口。主应用的代理还有 `bypass` 和 `ws`，那是 Vite 的 `server.proxy`。\n\n### 还没当成默认的能力\n\n原文把更灵活的 chunk、模块级持久缓存、Module Federation、full bundle mode 标成还没默认开启。\n\n```ts\nbuild: {\n  rolldownOptions: {\n    output: { manualChunks: appManualChunks },\n  },\n}\n```\n\n本仓库已经在用的是文件名模板和 `manualChunks`。不要在配置里编一个实验开关的名字去打开联邦或 full bundle mode。等 Vite 文档把它们写成稳定字段再加。\n\n### 依赖 Rollup 内部的插件\n\n公开钩子还能接。碰了 Rollup 私有对象的插件会在 8 上失败。\n\n```bash\nvite --debug\n```\n\n先看是哪个插件在 `resolveId` 或 `transform` 里抛错。本仓库正在用的是 `@vitejs/plugin-react` 和子应用的 `vite-plugin-qiankun`，保持现有注册方式。\n\n## 看完你应该能\n\n- 说明 Vite 8 的生产打包和依赖预构建是 Rolldown，转换是 Oxc。\n- 在 `vite.config.ts` 里写出 `build.rolldownOptions`，而不是新代码继续用 `rollupOptions`。\n- 指出本仓库的 `manualChunks` 是 `appManualChunks`，并读得懂三个文件名模板。\n- 清掉 `node_modules/.vite` 里过期的预构建缓存。\n- 说出独立 CLI 与 Vite 字段哪些同名，以及开发服务器、代理、`base`、HMR 仍留在 Vite。\n- 知道联邦和 full bundle mode 还不是本仓库要打开的默认项，也不要编造它们的配置键。\n",K=`# 1. Rollup 版本时间线

Rollup 是打 ESM 库的打包器。Vite 5 起到 7，生产打包绑的是 Rollup 4。Vite 8 不再默认调用它，改走兼容这套 API 的 Rolldown。读配置先对版本。

| 版本 | 时间 | 一句话 |
| --- | --- | --- |
| 0.x | 2015 起 | Rich Harris（后来 Svelte） |
| **1.0** | 2018 | 稳定插件钩子 |
| **2.0** | 2020 | 破坏性：更严格的 treeshake、部分钩子调整 |
| **3.0** | 2022 | 打包器本体与 CLI 现代化 |
| **4.0** | 2023-10 | Node 18+、默认更好的 ESM、部分官方插件合并进核心 |

表里的版本和时间保持原样。本仓库根依赖是 \`vite: ^8.0.1\`，应用配置写 \`build.rolldownOptions\`。这张表用来读还在发 npm 的库，以及 Vite 7 以前的 \`build.rollupOptions\`。

## 入门

### 先看 4.0

新的库配置按 **4.0 / 2023-10** 写：Node 18 以上，ESM 是默认方向。

\`\`\`bash
node -v
\`\`\`

版本号大于等于 18，才能跑 Rollup 4，也才能跑绑了 Rollup 4 的 Vite 5。低于 18 时先升级 Node，而不是改 \`treeshake\`。

### 0.x 和 1.0

0.x 是起源。1.0 才把插件钩子稳定下来。

\`\`\`js
function demo() {
  return { name: 'demo', transform(code) { return code; } };
}
\`\`\`

你写插件或读 Vite 插件时，钩子模型从 1.0 这条线延续到现在。Vite 8 的插件仍用这些名字。

### 一条 ESM 产物

4.x 下最常见的输出是一份 ESM。

\`\`\`js
export default {
  input: 'src/index.ts',
  output: { file: 'dist/index.js', format: 'esm' },
};
\`\`\`

Vite 5 到 7 的 \`vite build\` 内部就是在跑这一代 Rollup。本仓库是 Vite 8，不要再加这份文件来打页面。

### 在库项目里看版本

还维持 Rollup 的仓库里，先印出版本再改钩子。

\`\`\`bash
npx rollup --version
\`\`\`

这不是本仓库的脚本。本仓库用 \`vite --version\` 核对 8.x。

## 初级

### external 没有被 4.0 改掉

宿主依赖留在包外。升级版本也不要把 React 打进去。

\`\`\`js
external: ['react', 'react-dom']
\`\`\`

写在 \`peerDependencies\` 里的包，放进这个数组。本仓库应用把 React 打进 \`react-vendor\` 那个 chunk，那是站点的 \`appManualChunks\`，不是库的 \`external\`。

### 2.0 收紧了 treeshake

2.0 的破坏性是更严格的 tree shaking，以及部分钩子调整。

\`\`\`js
export default {
  treeshake: { moduleSideEffects: true },
};
\`\`\`

插件行为怪时，先看 \`rollup\` 版本是不是 4，再查 2.0 那一行的说明。不要先关掉 tree shaking 当永久开关。确认完删掉这行。

### 3.0 是 CLI 和本体的现代化

**3.0 / 2022** 把打包器本体和命令行整理过一轮。配置字段仍是 \`input\`、\`output\`、\`external\`、\`plugins\`。

\`\`\`bash
npx rollup -c rollup.config.mjs
\`\`\`

读 2022 年前后的文章时，命令行差异看这一行，钩子是否更严看 2.0，Node 要求看 4.0。

### 双格式是库的常见输出

应用不需要同时出 CJS。库在 4.x 上经常要两份。

\`\`\`js
export default {
  external: ['react', 'react-dom'],
  output: [
    { file: 'dist/index.js', format: 'esm' },
    { file: 'dist/index.cjs', format: 'cjs' },
  ],
};
\`\`\`

\`package.json\` 的 \`module\` 指向 js，\`main\` 指向 cjs。本仓库应用的产物是带 hash 的浏览器包，文件名模板在 \`rolldownOptions.output\`。

**最常见的错：** 用 Rollup 2 的文章改 Rollup 4 的钩子。先看版本是不是 4，再查 2.0 的破坏性说明。

## 中级

### 你还能在哪些地方见到它

维护一个还在用 Rollup 的组件库时，把表和现场对上。

- \`rollup.config.mjs\`：很多组件库用它打 \`dist/index.js\`，再配声明文件。
- tsup 内部：JS 转译用 esbuild，\`.d.ts\` 常用 rollup-plugin-dts。所以你没写 Rollup 配置，声明文件阶段仍可能经过它。
- 官方插件：\`@rollup/plugin-node-resolve\`、\`commonjs\`、\`terser\`、\`replace\`。

4.0 把一部分官方插件合并进了核心。升级后如果某个包提示已内置，就不要重复注册。

### Vite 5 到 7

Vite **5** 起生产打包绑 Rollup 4。配置透传的键是 \`build.rollupOptions\`。

\`\`\`ts
build: {
  rollupOptions: {
    output: { chunkFileNames: 'js/[name]-[hash].js' },
  },
}
\`\`\`

这是旧项目的键。本仓库 Vite 8 写成 \`build.rolldownOptions\`，八个应用都已经是新键。

### Vite 8 不再默认调 Rollup

Rolldown 尽量兼容这些插件的 \`resolveId\`、\`load\`、\`transform\`。

\`\`\`bash
vite --version
\`\`\`

打印 8.x 时，生产引擎是 Rolldown，转换是 Oxc。不要为了表里的 4.0 把应用改回 Rollup。

### 什么时候按表改

库还在发 npm，或者你在读 Vite 7 的 \`build.rollupOptions\` 时，按 Rollup 4 改。

\`\`\`js
plugins: [resolve(), commonjs()]
\`\`\`

本仓库 \`apps/*/vite.config.ts\` 别动。依赖已经全是 ESM、打包也不报错时，不要额外登记一长串插件。

### Node 和 Vite 5 是同一条线

Rollup 4 和 Vite 5 都要求 Node 18+。

\`\`\`bash
node -v
\`\`\`

本仓库跑 Vite 8 时同样要满足这条。时间线不要和 webpack 的表混用：webpack 5 是 2020-10，Rollup 4 是 2023-10。

## 高级

### 插件合并进核心之后

4.0 若提示某个官方插件已内置，配置里删掉重复的那一次 \`plugins\` 登记。

\`\`\`js
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';

export default { plugins: [resolve(), commonjs()] };
\`\`\`

\`node-resolve\` 和 \`commonjs\` 在库项目里仍然常写。提示「已内置」的那个才去掉。两个都留着时，同一钩子会跑两遍。

### treeshake 的几个开关

\`moduleSideEffects\` 管「导入这个模块会不会产生副作用」。\`propertyReadSideEffects\` 管读属性算不算副作用。

\`\`\`js
treeshake: {
  moduleSideEffects: true,
  propertyReadSideEffects: false,
}
\`\`\`

样式被摇掉时，先改 \`package.json\` 的 \`sideEffects\`，让 CSS 保留。上面的对象只用于一次排查，不要留在生产配置里。

### 钩子从 1.0 稳定到现在

手写插件仍按这些名字：\`resolveId\`、\`load\`、\`transform\`。

\`\`\`js
export default function mark() {
  return {
    name: 'mark',
    resolveId(source) {
      return null;
    },
    load(id) {
      return null;
    },
    transform(code, id) {
      return null;
    },
  };
}
\`\`\`

Vite 8 上社区插件失败，多半是碰了 Rollup 的 JS 内部对象，而不是这些公开钩子被删了。返回 \`null\` 把模块交给下一个插件。

### manualChunks 在 2 以后可以是函数

Rollup 2 起，\`output.manualChunks\` 可以按模块 id 返回块名。

\`\`\`js
output: {
  dir: 'dist',
  format: 'esm',
  manualChunks(id) {
    if (id.includes('node_modules')) return 'vendor';
  },
}
\`\`\`

本仓库的 \`packages/vite-build-utils/manual_chunks.mjs\` 导出的就是函数：React 相关返回 \`react-vendor\`，其它依赖返回 \`vendor\`。它挂在 Vite 8 的 \`rolldownOptions.output.manualChunks\` 上，不挂在一份 \`rollup.config.mjs\` 上。

### 打本仓库的页面不要回到 4.0

应用的文件名、\`target\`、\`outDir\` 已经在 Vite 配置里。

\`\`\`ts
build: {
  outDir: '../../dist/blog',
  target: 'es2015',
  rolldownOptions: { output: { manualChunks: appManualChunks } },
}
\`\`\`

库若仍要 Rollup 4，单独放在那个库的目录。不要把 \`rollup.config.mjs\` 加进 \`apps/*\`。tsup 生成 \`.d.ts\` 时用到的 rollup-plugin-dts 也只出现在发 npm 的库里，本仓库没有这条流程。

## 看完你应该能

- 把库项目对上 Rollup **4.0 / 2023-10**，并确认 Node 是 18+。
- 说明 Vite 5 到 7 的生产打包是 Rollup 4，Vite 8 已换成 Rolldown。
- 认出 \`rollup.config.mjs\` 和 tsup 生成 \`.d.ts\` 时用到的 Rollup 插件。
- 写出 ESM 和 CJS 两个 \`output\`，而不是用这份配置去打本仓库的应用。
- 知道 treeshake 变严是 2.0 的事，临时开关用完要拿掉。
- 把 \`manualChunks\` 函数对上本仓库的 \`appManualChunks\`。
`,q="# 2. 概念、配置、插件\n\nRollup 按 ES 模块的静态结构把文件收成少数几个 chunk，并删掉没用到的 `export`。它不自带一套 CSS loader、开发服务器和 HMR。那些交给 Vite。本仓库应用是 Vite 8，生产打包已经是 Rolldown；你仍要懂 Rollup，是因为库、tsup 的声明文件、以及 Vite 插件钩子都沿这套模型。\n\n本仓库 `package.json` 没有 `rollup` 依赖，也没有 `rollup.config.mjs`。下面的命令是库项目的写法，不是本仓库脚本。打页面用应用目录里的 `vite build`。\n\n## 入门\n\n### 什么时候用它\n\n发一个 npm 包、要干净的 ESM 时用它。随便 `require` 图片和 HTML 的老应用，插件会堆很多，那种项目用 webpack 或 Vite。\n\n```js\nexport default {\n  input: 'src/index.ts',\n  output: { file: 'dist/index.js', format: 'esm' },\n};\n```\n\n最小配置写在 `rollup.config.mjs`。`input` 是公开入口。\n\n### 双格式\n\n一次构建写出 ESM 和 CJS。\n\n```js\nexport default {\n  input: 'src/index.ts',\n  output: [\n    { file: 'dist/index.js', format: 'esm', sourcemap: true },\n    { file: 'dist/index.cjs', format: 'cjs' },\n  ],\n  external: ['react', 'react-dom'],\n  plugins: [],\n};\n```\n\n得到 `dist` 里的两份产物。React 不在包里。ESM 那份带 sourcemap。\n\n### format 的四个名字\n\n库用 `esm` 和 `cjs`。要直接放进 `<script>` 再用 `iife` 或 `umd`。\n\n```js\noutput: { file: 'dist/index.iife.js', format: 'iife', name: 'MyLib' }\n```\n\n`name` 是挂到全局的变量。现代库只发 ESM 时不要加这份产物。\n\n### 执行\n\n用 `-c` 读取配置文件。\n\n```bash\nnpx rollup -c rollup.config.mjs\n```\n\n终端结束后看 `dist/index.js` 和 `dist/index.cjs`。没有 `node_modules` 里的包被打进来时，说明 `external` 生效了。若这两个文件根本没生成，先看 `input` 路径，不要先加插件。\n\n### 它不做什么\n\nRollup 不管开发服务器、HTML 入口和 CSS 热更新。\n\n```bash\nvite\n```\n\n本仓库的页面走这行。端口、`base`、代理在 `vite.config.ts`。Rollup 配置解决的是「别人 import 你的包时，包里有什么」。\n\n## 初级\n\n### 不把 React 打进去\n\n使用方自己安装 React。写在 `peerDependencies` 里的包，就放进 `external`。\n\n```js\nexternal: ['react', 'react-dom']\n```\n\n数组里写包名，不写路径。`external: ['react']` 也会挡住 `react/jsx-runtime` 需要你再写一条，或写成函数按前缀判断。\n\n### external 写成函数\n\n包名有子路径时，用函数按前缀排除。\n\n```js\nexternal: (id) => id === 'react' || id.startsWith('react/')\n```\n\n`react-dom` 同样处理。漏掉 `react/jsx-runtime` 时，JSX 运行时会被打进库。\n\n### 找到依赖\n\n`@rollup/plugin-node-resolve` 解析 `lodash` 这类包的路径。\n\n```js\nimport resolve from '@rollup/plugin-node-resolve';\n\nexport default { plugins: [resolve()] };\n```\n\n没有它时，源码里 `import 'lodash'` 会报找不到模块。已经放进 `external` 的包不会被这个插件打进来。\n\n### 把 CJS 转成 ESM\n\n`@rollup/plugin-commonjs` 把 CJS 依赖转成 ESM，后面的 tree shaking 才有静态 `export` 可以摇。\n\n```js\nimport commonjs from '@rollup/plugin-commonjs';\n\nexport default { plugins: [resolve(), commonjs()] };\n```\n\n漏了它时，CJS 依赖打出来变成空对象，运行时没有函数。顺序是先 `resolve` 再 `commonjs`。\n\n### TypeScript\n\n只做转译时，可以用 `@rollup/plugin-typescript`，也可以先用别的工具把 TS 转成 JS，再交给 Rollup。\n\n```js\nimport typescript from '@rollup/plugin-typescript';\n\nexport default { plugins: [resolve(), commonjs(), typescript()] };\n```\n\n这个插件负责擦掉类型，不代替 `tsc --noEmit` 的全量检查。声明文件要另出。本仓库应用的 TS 转换是 Vite 8 的 Oxc。\n\n### 确认是不是摇没了\n\nCSS 或「只导入就执行」的代码消失时，用临时开关看是不是副作用推断。\n\n```js\ntreeshake: { moduleSideEffects: true }\n```\n\n确认是 `package.json` 的 `sideEffects` 标错之后，改标记，再删掉这行。\n\n### 替换常量\n\n`@rollup/plugin-replace` 在构建期改写标识符。\n\n```js\nimport replace from '@rollup/plugin-replace';\n\nplugins: [replace({ preventAssignment: true, __VERSION__: JSON.stringify('1.0.0') })]\n```\n\n`preventAssignment: true` 避免把赋值语句里的名字也换掉。值会进产物，密钥不要放这里。Vite 里对应 `define`，本仓库用 `deployTagDefine()`。\n\n**最常见的错：** 漏了 `@rollup/plugin-node-resolve`。漏 `commonjs` 则是另一种现象：CJS 依赖变成空对象。两条都要有；新手先撞上的是找不到包。\n\n## 中级\n\n### 真正要发出去的库\n\n把双格式、外部依赖和两个插件放进一份配置。\n\n```js\nimport resolve from '@rollup/plugin-node-resolve';\nimport commonjs from '@rollup/plugin-commonjs';\n\nexport default {\n  input: 'src/index.ts',\n  external: ['react', 'react-dom'],\n  output: [\n    { file: 'dist/index.js', format: 'esm', sourcemap: true },\n    { file: 'dist/index.cjs', format: 'cjs' },\n  ],\n  plugins: [resolve(), commonjs()],\n};\n```\n\n`input` 先保持一个公开入口。`output` 两条对上 `package.json` 的 `module` 和 `main`。\n\n### exports 字段\n\n现代的 `package.json` 用 `exports` 同时声明 import、require 和类型。\n\n```json\n{\n  \"exports\": {\n    \".\": {\n      \"types\": \"./dist/index.d.ts\",\n      \"import\": \"./dist/index.js\",\n      \"require\": \"./dist/index.cjs\"\n    }\n  }\n}\n```\n\n`types` 条件放在 `import` 前面，编辑器才能稳定找到声明。Rollup 默认不生成这份 `.d.ts`。\n\n### 多入口\n\n库有第二个公开文件时，`input` 写成对象，`output` 改用 `dir`。\n\n```js\nexport default {\n  input: { index: 'src/index.ts', cli: 'src/cli.ts' },\n  output: { dir: 'dist', format: 'esm' },\n};\n```\n\n单个 `file` 装不下两个入口。`cli` 若要带 shebang，放在后面的 banner 插件里。\n\n### 插件顺序\n\n先 resolve 找到文件，再 commonjs 转换，再做 TypeScript 或替换。\n\n```js\nplugins: [resolve(), commonjs(), typescript()]\n```\n\n反了的话，CJS 包可能还没被认出来。同一个钩子按数组顺序执行。\n\n### treeshake 与 sideEffects\n\n包声明自己有没有副作用，Rollup 才敢删掉未使用的导入。\n\n```json\n{ \"sideEffects\": false }\n```\n\nCSS 或 polyfill 这种「导入就生效」的文件不要标成 `false`。可以写成数组，只保留那些文件：`{ \"sideEffects\": [\"**/*.css\"] }`。\n\n### 拆 chunk\n\n代码要拆成多个 chunk 时，把 `file` 换成 `output.dir`，源码里使用动态 `import()`。\n\n```js\noutput: {\n  dir: 'dist',\n  format: 'esm',\n  chunkFileNames: 'chunks/[name]-[hash].js',\n}\n```\n\n单文件库不要改成 `dir`。`chunkFileNames` 是异步块的模板。Vite 8 本仓库写的是 `js/[name]-[hash].js`，入口另有 `entryFileNames`。\n\n### manualChunks\n\n`manualChunks` 从 Rollup 2 起可以写成函数，放在 `output` 里。\n\n```js\noutput: {\n  dir: 'dist',\n  format: 'esm',\n  manualChunks(id) {\n    if (id.includes('node_modules/react')) return 'react-vendor';\n    if (id.includes('node_modules')) return 'vendor';\n  },\n}\n```\n\n对象写法 `manualChunks: { vendor: ['react'] }` 按包名归类。函数写法按 id 归类。本仓库 `appManualChunks` 是函数，挂在 `build.rolldownOptions.output.manualChunks`。每个应用都引用它，不要在应用里再写一个对象盖掉。\n\n### 和 Vite 的关系\n\nVite 2 到 7 的 `build.rollupOptions` 就是在透传这份模型。Vite 8 透传到 Rolldown。\n\n```ts\nbuild: {\n  rolldownOptions: {\n    output: {\n      manualChunks: appManualChunks,\n      chunkFileNames: 'js/[name]-[hash].js',\n    },\n  },\n}\n```\n\n开发服务器、`server.proxy`、`base`、HMR 仍是 Vite 的字段，不写进 Rollup 配置。本仓库主应用端口 9000，`base` 在开发是 `/`、生产是 `/main/`。\n\n### 什么时候别加这份文件\n\n依赖已经全是 ESM、打包也不报错时，不要额外登记一长串插件。\n\n```bash\nvite build\n```\n\n本仓库的应用用这行。tsup 能生成同样的双格式时，小库可以不手写 Rollup。你需要完整的 Rollup 插件、或很特别的输出，再回到 `rollup.config.mjs`。\n\n### 压缩\n\n生产库要用压缩时，加上 `@rollup/plugin-terser`。\n\n```js\nimport terser from '@rollup/plugin-terser';\n\nplugins: [resolve(), commonjs(), terser()]\n```\n\n放在插件数组的后面，让它压缩已经转换完的代码。调试库时拿掉，sourcemap 才好读。Vite 8 应用的压缩在 Rolldown 那条链上，本仓库没有单独加 terser。\n\n## 高级\n\n### 钩子按这个顺序理解\n\n`options`、`buildStart`，然后每个模块的 `resolveId`、`load`、`transform`，最后 `generateBundle`、`writeBundle`。\n\n```js\nfunction banner() {\n  return {\n    name: 'banner',\n    transform(code, id) {\n      if (!id.endsWith('index.ts')) return null;\n      return `/* lib */\\n${code}`;\n    },\n    generateBundle() {},\n    writeBundle() {},\n  };\n}\n```\n\n`transform` 改的是模块源码。`generateBundle` 能看到即将写出的 chunk。`writeBundle` 在文件落盘之后。返回 `null` 表示这一钩子不处理。这段不是本仓库的文件。\n\n### resolveId 和 load\n\n`resolveId` 把 import 的字符串收成 id。`load` 为这个 id 提供源码。\n\n```js\n{\n  name: 'virtual',\n  resolveId(source) {\n    if (source === 'virtual:lib') return '\\0virtual:lib';\n    return null;\n  },\n  load(id) {\n    if (id === '\\0virtual:lib') return 'export const version = \"1\"';\n    return null;\n  },\n}\n```\n\n真实文件返回 `null`，让后面的 `node-resolve` 去磁盘上找。Vite 的 `@` 别名在本仓库用 `resolve.alias` 完成，没有这份虚拟模块插件。\n\n### UMD 的 globals\n\n要打 UMD 时，外部依赖还要一个全局名。\n\n```js\noutput: {\n  file: 'dist/index.umd.js',\n  format: 'umd',\n  name: 'MyLib',\n  globals: { react: 'React', 'react-dom': 'ReactDOM' },\n}\n```\n\n页面上先有 `<script>` 提供的 `React`，再加载你的 UMD。`globals` 的键是 `external` 里的包名。没有 `<script>` 场景就不要加 `globals`。ESM 输出忽略 `name` 和 `globals`。\n\n### preserveModules\n\n希望输出仍保持源码目录、而不是合成少数 chunk 时，打开它。\n\n```js\noutput: { dir: 'dist', format: 'esm', preserveModules: true }\n```\n\n这样使用方的打包器还能按文件做自己的 tree shaking。和 `manualChunks` 一起用会互相抢模块归属，库只选一种。本仓库应用要的是带 hash 的站点 chunk，没有开这个选项。\n\n### onwarn\n\n某些循环依赖或 `this` 重写的警告需要留下来看，某些可以按代码忽略。\n\n```js\nexport default {\n  onwarn(warning, warn) {\n    if (warning.code === 'CIRCULAR_DEPENDENCY') return;\n    warn(warning);\n  },\n};\n```\n\n直接空的 `onwarn` 会把所有警告吞掉，包括真正找不到的模块。只忽略你核对过的 `warning.code`。\n\n### watch\n\n本地改库时加上监听。发布前再跑一次不带监听的构建。\n\n```bash\nnpx rollup -c rollup.config.mjs --watch\n```\n\n```js\nwatch: { include: 'src/**', clearScreen: false }\n```\n\n`clearScreen: false` 让终端留下上一次的报错。本仓库改页面时用 Vite 的 HMR，保存 `src` 里的文件即可，不必跑这条。\n\n### 声明文件\n\nRollup 核心打的是 JS。`.d.ts` 常用 `rollup-plugin-dts` 把 TypeScript 发出的声明搓成一份。\n\n```js\nimport dts from 'rollup-plugin-dts';\n\nexport default {\n  input: 'src/index.ts',\n  plugins: [dts()],\n  output: { file: 'dist/index.d.ts', format: 'esm' },\n};\n```\n\ntsup 的 `dts: true` 内部多半就是这个插件。复杂的 re-export 合并失败时，改走 `tsc --emitDeclarationOnly`。本仓库的 workspace 包由 Vite 直接解析源码，没有这一步。\n\n### 和本仓库应用的边界\n\n站点配置里已经有的打包字段，留在 Vite 里。\n\n```ts\nbuild: {\n  outDir: '../../dist/main',\n  target: 'es2015',\n  rolldownOptions: {\n    output: {\n      entryFileNames: 'jse/index-[name]-[hash].js',\n      chunkFileNames: 'js/[name]-[hash].js',\n      assetFileNames: '[ext]/[name]-[hash].[ext]',\n      manualChunks: appManualChunks,\n    },\n  },\n}\n```\n\n`external`、双格式、`rollup-plugin-dts` 属于要发 npm 的库。八个应用都没有这些。插件钩子若要挂开发服务器中间件，用 Vite 的 `configureServer`，Rollup 的 `transform` 碰不到端口。\n\n## 看完你应该能\n\n- 写一份输出 ESM 和 CJS 的 `rollup.config.mjs`，并对上 `package.json` 的 `exports`。\n- 把 React 放进 `external`，必要时用函数排除 `react/` 子路径。\n- 配上 `node-resolve` 和 `commonjs`，让依赖找得到、CJS 不是空对象。\n- 用 `sideEffects` 和临时的 `moduleSideEffects` 判断样式为什么被删掉。\n- 用 `output.dir`、动态 `import()` 和 `manualChunks` 函数拆块，并指到本仓库的 `appManualChunks`。\n- 按 `resolveId`、`load`、`transform`、`generateBundle` 的顺序读一个插件，并写出 UMD 的 `globals`。\n",J="# Rollup\n\n**定位：** 以 ESM 库见长的打包器。输出干净，tree-shaking 好。应用侧历史上被 webpack 和 Vite 接走。Vite 2 到 7 的生产打包就是 Rollup。Vite 8 改用 Rolldown，API 刻意兼容 Rollup。\n\nRollup 用来打库。Vite 管应用的开发服务器。Webpack 是更早的应用打包器。Rolldown 是 Rust 写的 Rollup 后继。tsup 把双格式、声明文件这些步骤包成一条库打包命令，类型声明里仍常会用到 Rollup 插件。\n\n官方：[rollupjs.org](https://rollupjs.org/)\n\n| | 文档 |\n| --- | --- |\n| 1 | [版本时间线](./01-version-timeline.md) |\n| 2 | [概念、配置、插件](./02-concepts.md) |\n\n本仓库的 `package.json` 没有把 `rollup` 列成依赖。应用生产打包走 Vite 8 的 Rolldown，字段是 `build.rolldownOptions`。下面的 `npx rollup` 和 `rollup.config.mjs` 是库项目的写法，不是本仓库已有的脚本。本仓库打应用用 `vite build`。\n\n## 入门\n\n### 先认 Rollup 4\n\n先读时间线。Vite 5 到 7 的生产打包绑的是 Rollup 4。本仓库 Vite 8 已经不默认调用 Rollup。\n\n```bash\nnpx rollup --version\n```\n\n在还维持 `rollup.config.mjs` 的库项目里看版本。4.x 就按 Node 18+ 和现在的插件写法读配置。\n\n### 入口\n\n打包从 `input` 指向的文件开始，顺着静态 `import` 收模块。\n\n```js\nexport default { input: 'src/index.ts' };\n```\n\n库通常一个公开入口。多入口再写成对象。\n\n### 两种格式\n\n`output` 可以是数组，一次写出 ESM 和 CJS。\n\n```js\noutput: [\n  { file: 'dist/index.js', format: 'esm' },\n  { file: 'dist/index.cjs', format: 'cjs' },\n]\n```\n\n`esm` 给 `import`，`cjs` 给 `require`。应用站点不需要同时出这两份。\n\n### 外部依赖\n\n宿主自己安装的包留在库外面。\n\n```js\nexternal: ['react', 'react-dom']\n```\n\n漏了会把 React 打进 `dist`，使用方页面上就有两份。\n\n## 初级\n\n### 执行配置\n\n再读概念篇。配置文件用 `-c` 指明。\n\n```bash\nnpx rollup -c rollup.config.mjs\n```\n\n终端结束后看 `dist/index.js` 和 `dist/index.cjs`。文件没生成时先看 `input` 路径。\n\n### 解析 node_modules\n\nRollup 默认不进 `node_modules`。要找 `lodash` 这类包，加上官方插件。\n\n```js\nplugins: [resolve(), commonjs()]\n```\n\n`resolve` 是 `@rollup/plugin-node-resolve`，`commonjs` 是 `@rollup/plugin-commonjs`。顺序是先找到文件，再把 CJS 转成 ESM。\n\n### 源码映射\n\n库的 ESM 产物可以带映射，方便使用方对上源码。\n\n```js\noutput: { file: 'dist/index.js', format: 'esm', sourcemap: true }\n```\n\n映射文件和 JS 一起发布时，等于把源码结构也发出去。只在需要排错的预发布包里开。\n\n### treeshake\n\n没用到的 `export` 会被删掉。只导入就执行的代码被摇掉时，先查 `sideEffects`。\n\n```js\ntreeshake: { moduleSideEffects: true }\n```\n\n这行用来临时确认是不是摇过头。确认完删掉，让默认的 tree shaking 继续生效。\n\n**最常见的错：** 漏了 `@rollup/plugin-node-resolve`，一打包就找不到 `lodash`。漏了 `commonjs` 时，CJS 依赖会变成空对象。\n\n## 中级\n\n### 发库时的一份配置\n\n概念篇里那份带 `node-resolve` 和 `commonjs` 的配置，是真正发库时要会的。\n\n```js\nexport default {\n  input: 'src/index.ts',\n  external: ['react', 'react-dom'],\n  plugins: [resolve(), commonjs()],\n};\n```\n\n依赖都是 ESM，而且打包没有报找不到模块时，不要额外登记一长串插件。本仓库应用不要加这份 `rollup.config.mjs` 来打页面。\n\n### 和 package.json 对上\n\n`module` 指向 ESM，`main` 指向 CJS，`types` 指向声明文件。\n\n```json\n{\n  \"main\": \"./dist/index.cjs\",\n  \"module\": \"./dist/index.js\",\n  \"types\": \"./dist/index.d.ts\"\n}\n```\n\n文件名对不上，打包成功也引用不到。声明文件不是 Rollup 核心的默认产物，要另加插件或 `tsc`。\n\n### manualChunks 的概念\n\n代码要拆成多个 chunk 时，把单个 `file` 换成 `output.dir`，源码里使用动态 `import()`。\n\n```js\noutput: {\n  dir: 'dist',\n  format: 'esm',\n  manualChunks: { vendor: ['react'] },\n}\n```\n\n`manualChunks` 从 Rollup 2 起可以写成函数，放在 `output` 里。单文件库不要改成 `dir`。Vite 8 把同样的字段放在 `build.rolldownOptions.output`。本仓库用的是函数 `appManualChunks`。\n\n### Vite 生产构建曾经就是它\n\nVite 2 到 7 的 `vite build` 把 `build.rollupOptions` 交给 Rollup。\n\n```ts\nbuild: { rolldownOptions: { output: { manualChunks: appManualChunks } } }\n```\n\nVite 8 改走 Rolldown，新代码写 `rolldownOptions`。插件钩子 `resolveId`、`load`、`transform` 仍是这一套模型。\n\n## 高级\n\n### UMD 和全局名\n\n要直接放进 `<script>` 时用 `umd` 或 `iife`，并给库一个全局变量名。\n\n```js\noutput: {\n  format: 'umd',\n  name: 'MyLib',\n  globals: { react: 'React' },\n}\n```\n\n`globals` 把包名 `react` 对应到页面上的 `React`。只发 ESM 和 CJS 的库不要加这行。`external` 里有的依赖，UMD 都要有对应的全局名，否则浏览器里会找不到 `React`。\n\n### 插件钩子顺序\n\n每个模块先 `resolveId`，再 `load`，再 `transform`。全部模块收完后才 `generateBundle`、`writeBundle`。\n\n```js\nfunction banner() {\n  return {\n    name: 'banner',\n    transform(code, id) {\n      if (!id.endsWith('index.ts')) return null;\n      return `/* lib */\\n${code}`;\n    },\n  };\n}\n```\n\n同一个钩子按 `plugins` 数组的顺序执行。返回 `null` 表示不处理。Vite 的 `enforce: 'pre'` 把同一个钩子排到更前面。这段不是本仓库的文件。\n\n### 动态 import 拆块\n\n`import()` 在 ESM 输出里会变成单独的 chunk，前提是 `output` 用 `dir` 而不是单个 `file`。\n\n```js\noutput: { dir: 'dist', format: 'esm' }\n```\n\n```js\nconst part = import('./part.js');\n```\n\n`manualChunks` 函数接收模块 id，返回块名，用来把某几份依赖归到一起。返回 `undefined` 则留给 Rollup 自己分。本仓库的 `appManualChunks` 就是这种函数：非 `node_modules` 直接返回，React 返回 `react-vendor`，其余依赖返回 `vendor`。\n\n### 监听模式\n\n库在本地改入口时，可以让 Rollup 看着文件重打。\n\n```bash\nnpx rollup -c rollup.config.mjs --watch\n```\n\n发布用一次不带 `--watch` 的构建。本仓库应用的热更新是 Vite 的 HMR，不是这条命令。\n\n## 看完你应该能\n\n- 说明 Rollup 用来打库，本仓库应用的生产打包已经是 Rolldown。\n- 写一份 ESM + CJS 的 `rollup.config.mjs`，并把 React 放进 `external`。\n- 加上 `@rollup/plugin-node-resolve` 和 `@rollup/plugin-commonjs`，解决找不到包或 CJS 变成空对象。\n- 指出 `manualChunks` 和 Vite 插件上的 `resolveId` / `load` / `transform` 来自这套模型。\n- 写出 UMD 的 `name` 和 `globals`，并知道本仓库站点配置没有 `rollup.config.mjs`。\n",Y=`# 1. tsup 版本与定位

tsup 没有一套独立的大版本故事，它跟着 esbuild 转译。用它以前先看引擎，再看本仓库到底有没有这条命令。

| 线 | 说明 |
| --- | --- |
| tsup 6/7 | 常用；Node 16+ |
| tsup 8 | 依赖更新、dts 仍多靠 Rollup 插件 |
| esbuild 0.19–0.25 | 真正转译/压缩的引擎 |
| **tsdown** | VoidZero 侧、给 Vite+ 的库打包；API 类似「下一代 tsup」，本仓库未用 |

表里的版本范围保持原样。搜过仓库的 \`package.json\`：没有 \`tsup\`，没有 \`tsdown\`，也没有把 \`esbuild\` 写成直接依赖。应用依赖的是根上的 \`vite: ^8.0.1\`。Vite 8 的转换是 Oxc，生产和预构建是 Rolldown。

## 入门

### 先分两列

看表先分两列：tsup 自己的 6、7、8 是命令行的迭代；真正把 TS 转成 JS 的是 esbuild 0.19–0.25。

\`\`\`bash
npx tsup src/index.ts --format esm
\`\`\`

在库项目里执行后，得到一份 ESM。tsdown 是旁边的新工具，不是 tsup 8 的别名。本仓库没有用 tsup，也没有用 tsdown。

### 它把默认值收成一条命令

手写 Rollup 时要自己排 resolve、commonjs、typescript、dts、双格式和 external。

\`\`\`bash
npx tsup src/index.ts --format esm,cjs --dts --clean
\`\`\`

tsup 把这些收成默认值和几个开关。这是教学命令，不是本仓库 \`package.json\` 里的脚本。

### Node 16 对上 6/7 那一行

表里 tsup 6/7 写的是 Node 16+。

\`\`\`bash
node -v
\`\`\`

更老的 Node 先升级，而不是把 \`target\` 降到特别老。本仓库跑 Vite 8 时，Node 还要满足 Vite 5 以来的 18+。两条线都要满足时，按更高的那条。

### 本仓库的包怎么被用到

\`packages/*\` 现在是源码直接交给 Vite 解析（workspace）。

\`\`\`bash
vite
\`\`\`

没有 tsup 发 npm 的流程。应用目录的 \`dev\` 脚本就是 \`vite\`。

## 初级

### 格式和声明

每天改的是命令行上的格式和声明文件，不是去锁 esbuild 的小版本。

\`\`\`bash
npx tsup src/index.ts --format esm,cjs --dts --clean
\`\`\`

\`--format\` 出 ESM 和 CJS，\`--dts\` 出声明，\`--clean\` 先清 \`dist\`。适合 cli、工具包、简单组件库。

### 写进配置是同一组开关

命令行参数多了，就放进 \`tsup.config.ts\`。

\`\`\`ts
export default { format: ['esm', 'cjs'], dts: true };
\`\`\`

CSS 和 Vue SFC 要额外插件，复杂 UI 库常常不够。那种库手写 Rollup，或继续用 Vite 做应用。

### dts 不是类型检查

表里写了 tsup 8 的 dts 仍多靠 Rollup 插件。那是在合并 \`.d.ts\`。

\`\`\`bash
npx tsc --noEmit
\`\`\`

这行只报类型错误，不改 \`dist\`。esbuild 一行版本号变了，只说明转译引擎变了，不会让 tsup 突然变成类型检查器。

### target 跟引擎走

语法目标写给 esbuild。

\`\`\`ts
export default { format: ['esm', 'cjs'], dts: true, target: 'es2022' };
\`\`\`

没有要兼容的旧运行时，就不要把它降到特别老。本仓库浏览器产物的目标在 Vite 配置里，是 \`build.target: 'es2015'\`，不要抄到 tsup 上互相覆盖。

**最常见的错：** 把 tsup 8 当成「会做全量类型检查的 tsc」。类型错误要另查。

## 中级

### 用最后一行做边界

选工具时用表的 **tsdown** 那一行做边界。本仓库未用。

| 你要做的事 | 用谁 |
| --- | --- |
| 应用开发服务器、HMR | Vite |
| 已经是 Vite 8 的应用再打一份库命令 | 先别套 tsup |
| 小库，要 ESM/CJS/d.ts | tsup 6/7/8 |
| 新的 VoidZero 库打包 | 看 tsdown，本仓库未用 |
| 要很多 Rollup 插件 | 手写 Rollup |

什么时候按表加 tsup：以后把某个包抽出去单独发 npm，而且入口简单。什么时候别动：现有的 \`apps/*/vite.config.ts\` 和 workspace 源码。

### 一份库配置

\`defineConfig\` 来自 \`tsup\` 这个包。本仓库还没装它，所以这段只存在于将来要发的库里。

\`\`\`ts
import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  target: 'es2022',
  clean: true,
});
\`\`\`

\`entry\` 先保持一个。\`clean\` 每次先清 \`dist\`。

### 和 Vite 8 的引擎不要混

Vite 8 生产打包和依赖预构建是 Rolldown，转换是 Oxc。

\`\`\`bash
vite --version
\`\`\`

tsup 的转译引擎仍是表里的 esbuild 0.19–0.25。不要在应用的 \`build\` 脚本里再接一条 tsup。现有脚本是 \`node ../../scripts/deploy/emit_deploy_tag_env.mjs && tsc -b && vite build\`。

### 声明文件阶段认 Rollup

你没写 \`rollup.config.mjs\`，\`--dts\` 仍可能拉起 rollup-plugin-dts。

\`\`\`bash
npx tsup src/index.ts --dts
\`\`\`

所以 Rollup 那篇仍然要会读 \`resolveId\` 一类钩子。失败时看声明合并，不要先去改 esbuild 的小版本。

### 外部依赖从 6/7 到 8 都要写

版本迭代没有取消 \`external\`。React 组件库每一代都要把 React 留在包外。

\`\`\`ts
export default { external: ['react', 'react-dom'] };
\`\`\`

写在 \`peerDependencies\` 里的包同样加进来。本仓库应用把 React 打进 \`react-vendor\` chunk，那是站点的 \`appManualChunks\`，不是 tsup 的 \`external\`。

## 高级

### 声明合并失败

只有在声明文件阶段失败、或要对照 esbuild 版本排错时，才动下面两处。

\`\`\`ts
export default {
  dts: { compilerOptions: { skipLibCheck: true } },
};
\`\`\`

\`skipLibCheck\` 跳过依赖库的类型检查，用来让声明步骤先通过。能用 \`dts: true\` 就不要抄这段。这不代替 \`tsc --noEmit\`。

### 改走 tsc 出声明

复杂的 re-export 合并失败，不是 esbuild 0.19–0.25 的转译坏了。

\`\`\`bash
npx tsc --emitDeclarationOnly
\`\`\`

这行不经过 tsup 的 dts 打包，直接按 TypeScript 出声明。转译仍可以继续用 tsup。两条命令同时写进仓库之前，先确认真的有一个要发的包。本仓库还没有。

### banner 是产物文本

要在文件头加注释时，写在 tsup 这一层。

\`\`\`ts
export default { banner: { js: '/* my-lib */' } };
\`\`\`

\`esbuildOptions\` 里再写一遍 \`banner\` 会重复。只留一处。没有许可证或文件头需求就不要写。

### esbuildOptions 碰到底层

tsup 没暴露的 esbuild 选项，从回调里改。

\`\`\`ts
export default {
  esbuildOptions(options) {
    options.legalComments = 'none';
  },
};
\`\`\`

能用 tsup 自己的 \`target\`、\`sourcemap\`、\`external\` 表达的，不要绕进回调。回调和顶层写同一件事时，只留顶层。

### 本仓库不因为 tsdown 改脚本

表的最后一行是生态方向。仓库没有这条命令。

\`\`\`bash
vite build
\`\`\`

应用保持 Vite。\`packages/*\` 继续由 workspace 解析。等真的有一个要发出去的入口简单的包，再在那个包里选择 tsup 或 tsdown，不要先改八个应用的 \`package.json\`。

## 看完你应该能

- 把 tsup 6/7/8 和 esbuild 0.19–0.25 分成「命令」和「转译引擎」。
- 用一条命令打出 ESM、CJS 和 d.ts，并先清掉旧的 \`dist\`。
- 说明 dts 合并常用 Rollup 插件，类型检查不是 tsup 的默认步骤。
- 说出本仓库未用 tsup，也未用 tsdown，包仍由 Vite 解析源码。
- 知道声明文件失败时可以改 \`dts.compilerOptions\` 或改走 \`tsc --emitDeclarationOnly\`。
- 把 Vite 8 的 Oxc、Rolldown 和 tsup 的 esbuild 分成三条链。
`,ae="# 2. 用法与边界\n\ntsup 把「打一个 TypeScript 库」收成一条命令：JS 用 esbuild 转译和压缩，声明文件多数时候用 rollup-plugin-dts 搓到一起。它不负责应用的 HTML 和 HMR。本仓库 `packages/*` 是 workspace 源码，由 Vite 直接解析，没有 tsup 发 npm 的流程。下面的命令和 `tsup.config.ts` 是库项目的写法，不是本仓库已有的脚本。\n\n本仓库应用脚本保持原样：`dev` 是 `vite`，`build` 是 `node ../../scripts/deploy/emit_deploy_tag_env.mjs && tsc -b && vite build`，`preview` 是 `vite preview`。不要把 `tsup` 加进这些脚本。\n\n## 入门\n\n### 什么时候用这条命令\n\n要发一个入口简单的 cli、工具函数或薄组件库时用它。应用开发用 Vite。已经有很多 Rollup 插件要编排时，手写 Rollup。\n\n```bash\nnpx tsup src/index.ts --format esm,cjs --dts --clean\n```\n\n`dist` 里得到 ESM、CJS 和一份 `.d.ts`，并且先清掉上一次的产物。\n\n### 它替你排好的默认步骤\n\n手写 Rollup 时，resolve、commonjs、typescript、dts、双格式、external 要十几行。\n\n```bash\nnpx tsup src/index.ts --format esm\n```\n\n这条命令用默认值把转译和打包做完。CSS 和 Vue / SFC 还要额外插件，复杂界面库常常到不了「一条命令够用」。\n\n### 跑完先点三个文件\n\n少了声明文件，多半是没加 `--dts`。少了 CJS，多半是 `--format` 里没有 `cjs`。\n\n```text\ndist/index.js\ndist/index.cjs\ndist/index.d.ts\n```\n\n三个都在，再改 `package.json` 的指向。入口路径写错时，三个都不会出现。\n\n### 它不启动页面\n\n本仓库看页面仍用 Vite。\n\n```bash\nvite\n```\n\ntsup 没有端口、没有 `index.html`、没有 HMR。主应用的 9000 和子应用的 9001–9007 都在 `vite.config.ts` 的 `server.port`。\n\n## 初级\n\n### 两种格式\n\n同一份源码出两份。\n\n```ts\nexport default { format: ['esm', 'cjs'] };\n```\n\n`import` 用 ESM，`require` 用 CJS。只给现代打包器使用的库可以只留 `esm`，但要同时改 `package.json`。\n\n### 声明文件\n\n多出 `.d.ts`，编辑器才能跳到类型。\n\n```ts\nexport default { dts: true };\n```\n\n这一步通常用 rollup-plugin-dts 把声明合并起来，不是在做全量类型检查。\n\n### React 留在外面\n\n库不自带 React，安装这个包的项目自己提供。\n\n```ts\nexport default { external: ['react', 'react-dom'] };\n```\n\n其它 `peerDependencies` 同样加进来。漏了会把一整份 React 打进 `dist`。\n\n### 边改边打\n\n保存入口就重新打包，用来核对 `dist`。\n\n```bash\nnpx tsup src/index.ts --watch\n```\n\n发布前再跑一次不带 `--watch` 的干净构建，并带上 `--clean`。\n\n### 类型检查另跑\n\nJS 转译是 esbuild，快，但不跑 `tsc` 的全量检查。\n\n```bash\nnpx tsc --noEmit\n```\n\n这行只报类型错误，不改 `dist`。跳过它，就可能把类型错误的包发出去。本仓库应用的 `build` 里已经有 `tsc -b`，那是应用自己的类型构建，不是 tsup。\n\n**最常见的错：** 以为 tsup 跑过就等于类型检查通过。发版前还要 `npx tsc --noEmit`。\n\n### package.json 对上产物\n\n`type` 为 `module` 时，`main` 仍指向 CJS，`module` 指向 ESM。\n\n```json\n{\n  \"type\": \"module\",\n  \"main\": \"./dist/index.cjs\",\n  \"module\": \"./dist/index.js\",\n  \"types\": \"./dist/index.d.ts\",\n  \"exports\": {\n    \".\": {\n      \"types\": \"./dist/index.d.ts\",\n      \"import\": \"./dist/index.js\",\n      \"require\": \"./dist/index.cjs\"\n    }\n  }\n}\n```\n\n`exports` 里 `types` 放在 `import` 前面。文件名对不上，打包成功也引用不到。本仓库根 `package.json` 的 `\"type\": \"module\"` 是给仓库脚本用的，不是一份库的 exports。\n\n### 本地拿到旧的 dist\n\n使用方还是旧文件时，先看 watch 有没有在跑，以及 `clean` 是不是把声明清掉后命令没跑完。\n\n```bash\nnpx tsup src/index.ts --format esm,cjs --dts --clean\n```\n\n发布目录只保留一次不带 watch 的构建结果。\n\n### 声明失败先不要关 dts\n\n复杂 re-export 让 `dts: true` 失败时，再细化，不要先把类型从包里拿掉。\n\n```ts\nexport default { dts: { compilerOptions: { skipLibCheck: true } } };\n```\n\n仍失败再单独执行 `npx tsc --emitDeclarationOnly`。\n\n## 中级\n\n### 放进仓库的配置\n\n要反复打的库，用 `tsup.config.ts`。\n\n```ts\nimport { defineConfig } from 'tsup';\n\nexport default defineConfig({\n  entry: ['src/index.ts'],\n  format: ['esm', 'cjs'],\n  dts: true,\n  splitting: true,\n  sourcemap: true,\n  clean: true,\n  treeshake: true,\n  external: ['react', 'react-dom'],\n  target: 'es2022',\n});\n```\n\n本仓库现在的 `packages/*` 不要加这个文件。它们是源码，Vite 在 workspace 里直接解析。加上这份文件不会让应用的 `vite build` 变快。\n\n### 每个字段做什么\n\n- `entry`：公开入口。先保持一个，多文件再加。\n- `format`：ESM 和 CJS。\n- `dts`：合并声明。失败再细化，不要在这里塞一整份 tsconfig。\n- `splitting`：配合动态 `import()` 拆块。单文件工具库没有动态导入时，可以关掉。\n- `clean`：每次先清 `dist`。\n- `external`：React 不打进去。\n- `target`：esbuild 的语法目标。没有旧环境需求就保持 `es2022`。\n- `treeshake`：删掉没用到的导出。入口如果有「只导入就执行」的代码，先确认不会被摇掉再开。\n- `sourcemap`：产物旁生成映射。公开发布时想清楚映射里能看到源码结构。\n\n### 多入口\n\n第二个公开文件写进 `entry` 数组，或写成对象。\n\n```ts\nexport default {\n  entry: { index: 'src/index.ts', cli: 'src/cli.ts' },\n  format: ['esm', 'cjs'],\n  dts: true,\n};\n```\n\n`package.json` 的 `exports` 要为 `./cli` 再加一条。单入口库不要先拆。\n\n### 输出目录\n\n默认就是 `dist`。要换目录时写 `outDir`。\n\n```ts\nexport default { outDir: 'dist', clean: true };\n```\n\n`clean` 清的是这个目录。不要指到仓库根，也不要指到本仓库应用用的 `dist/blog` 那种站点目录。\n\n### 压缩\n\n发布用的 JS 可以压缩。调试映射时先关掉。\n\n```ts\nexport default { minify: true, sourcemap: true };\n```\n\nesbuild 做压缩。体积不对时先看是不是把 React 打进去了，再开 `minify`。类型错误不会因为压缩而消失。\n\n### 平台\n\n给 Node 跑的 cli 和给浏览器打包器消费的库，目标平台不一样。\n\n```ts\nexport default { platform: 'node', format: ['esm', 'cjs'] };\n```\n\n浏览器里的组件库用 `platform: 'browser'` 或保持默认，并把 `react` 放进 `external`。这和 Vite 的 `build.target: 'es2015'` 不是同一个字段。本仓库应用没有 tsup 的 `platform`。\n\n### 把依赖打进包\n\n默认留在外面的依赖，若这个 cli 希望用户不用再装，用 `noExternal`。\n\n```ts\nexport default { noExternal: ['some-small-lib'] };\n```\n\nReact 不要放进 `noExternal`。`external` 和 `noExternal` 列了同一个包时，以你明确想留在外面的那份为准，只留一处。\n\n### 这些场合不用 tsup\n\n- 要开发服务器、HTML、HMR：用 Vite。本仓库就是这样。\n- 要完整的 Rollup 插件、输出很特别：手写 Rollup。\n- 已经是 Vite 8 的应用：不必再套一层 tsup。生产和预构建是 Rolldown，转换是 Oxc。\n- 文档在讲 VoidZero 的新库工具：看 tsdown。本仓库还没有改用它们。\n\n```bash\nvite build\n```\n\n`banner` 和 `esbuildOptions` 能碰到 esbuild 的底层，但那是下一层的事。这份配置能打出双格式就先把 `exports` 对上。\n\n### splitting 和动态导入\n\n源码里有 `import()` 而且 `splitting: true` 时，会多出 chunk。\n\n```ts\nexport default { splitting: true, format: ['esm'] };\n```\n\n```ts\nconst part = import('./part');\n```\n\nCJS 对拆块的支持比 ESM 差。只发 CJS 的 cli 若没有动态导入，把 `splitting` 关掉。单文件工具库同样关掉。\n\n## 高级\n\n### banner 只写一处\n\n声明合并失败，或要在产物里塞一段固定文本时，再动底层。\n\n```ts\nimport { defineConfig } from 'tsup';\n\nexport default defineConfig({\n  banner: { js: '/* my-lib */' },\n  dts: { compilerOptions: { skipLibCheck: true } },\n});\n```\n\n`banner` 写在 tsup 这一层，会加到产物开头。`dts.compilerOptions` 在声明阶段出问题时再填，例如跳过依赖库的类型检查。能用 `dts: true` 就不要抄 `compilerOptions`。\n\n### esbuildOptions 不要和 banner 重复\n\n回调把选项直接交给 esbuild。\n\n```ts\nexport default defineConfig({\n  esbuildOptions(options) {\n    options.banner = { js: '/* via esbuild */' };\n  },\n});\n```\n\n顶层 `banner` 和这里的 `options.banner` 两处都写会重复，只留一处。`target`、`sourcemap` 已经有顶层字段时，不要在回调里再设一遍。\n\n### 声明改走 tsc\n\n仍然失败时，声明由 TypeScript 按工程配置发出，转译继续用 tsup。\n\n```bash\nnpx tsc --emitDeclarationOnly\n```\n\n入口文件的 re-export 特别绕时才值得拆开。`.d.ts` 不再经 rollup-plugin-dts 合并。JS 仍由 tsup / esbuild 产出。没有这个症状，就保持中级那份配置。\n\n### watch 和正式构建分开\n\nwatch 只用于本地看 `dist`。\n\n```bash\nnpx tsup src/index.ts --watch\n```\n\n发布用一次 `clean` 过的正式构建，再加上 `tsc --noEmit`。不要把 watch 进程的产物直接当发布包。本仓库改应用源码时保存文件即可，Vite 会 HMR，不必开 tsup 的 watch。\n\n### target 和体积\n\n`target` 决定 esbuild 把语法降到哪一档。\n\n```ts\nexport default { target: 'es2022' };\n```\n\n`es2022` 适合现在的 Node 和现代浏览器。没有人在旧浏览器里直接跑这个库时，不要把它改成 `es5`。体积会上去，也解决不了类型问题。本仓库要兼容的浏览器语法写在 Vite 的 `build.target`，八个应用都是 `es2015`，那是站点产物，不是库的 tsup 配置。\n\n### treeshake 和副作用\n\n`treeshake: true` 会删掉没用到的导出。\n\n```ts\nexport default { treeshake: true };\n```\n\n库的入口若只为了副作用而 `import './polyfill'`，先确认这段还在产物里，再保持开启。样式被摇掉时，回到 Rollup 那篇的 `sideEffects`，不要只在 tsup 里反复开关。\n\n### sourcemap 发布与否\n\n映射让使用方的栈对回 TypeScript。\n\n```ts\nexport default { sourcemap: true };\n```\n\n映射和 JS 一起发到 npm 时，源码结构也会被看到。内部预发布可以开着。本仓库 Vite 配置目前没有 `build.sourcemap`。两套映射不要当成同一个开关。\n\n### 和本仓库字段的边界\n\n将来某个包真要发 npm，配置留在那个包里。应用配置继续管站点。\n\n```ts\nbuild: {\n  outDir: '../../dist/blog',\n  target: 'es2015',\n  rolldownOptions: { output: { manualChunks: appManualChunks } },\n}\n```\n\n`appManualChunks` 把 React 打进站点的 `react-vendor`。库的 `external` 则是不把 React 打进库。方向相反，不要互相复制。`define: deployTagDefine()` 注入的是站点的 `VITE_DEPLOY_TAG`，不是 tsup 的 `banner`。\n\n### 复杂 UI 换回 Rollup\n\nSFC、大量 CSS、或必须编排 `resolveId` / `load` / `transform` 时，用 `rollup.config.mjs`。\n\n```js\nimport resolve from '@rollup/plugin-node-resolve';\nimport commonjs from '@rollup/plugin-commonjs';\n\nexport default {\n  input: 'src/index.ts',\n  external: ['react', 'react-dom'],\n  plugins: [resolve(), commonjs()],\n};\n```\n\n不要把 tsup 撑成第二套构建系统，再去模拟 Vite 的开发服务器。本仓库的开发服务器已经是 Vite 8。\n\n## 看完你应该能\n\n- 用一条命令打出 ESM、CJS、d.ts，并清掉旧的 `dist`。\n- 在 `tsup.config.ts` 里打开双格式、sourcemap、`splitting`，并把 React 放进 `external`。\n- 让 `package.json` 的 `main`、`module`、`types`、`exports` 指向这三份产物。\n- 发版前跑 `tsc --noEmit`，不把 tsup 当成类型检查。\n- 说明声明失败时怎么写 `dts.compilerOptions`，以及何时改走 `tsc --emitDeclarationOnly`。\n- 说明本仓库的 workspace 包还不用加 tsup，复杂库再回到 Rollup，应用继续 `vite build`。\n",oe=`# tsup

**定位：** 基于 esbuild 的库打包命令，配置很少，作者是 egoist。一条命令把 TypeScript 打成 ESM、CJS 和 d.ts。本仓库没有用 tsup：应用用 Vite；VoidZero 新栈里的库打包更常提到 tsdown。

tsup 是包在打包器上面的一层：JS 转译走 esbuild，声明文件常用 Rollup 的 rollup-plugin-dts。应用开发服务器是 Vite。Webpack 是更早的应用打包器。Rolldown 是 Rust 写的 Rollup 后继，Vite 8 用它打应用，不是 tsup 的引擎。

仓库：[github.com/egoist/tsup](https://github.com/egoist/tsup)

| | 文档 |
| --- | --- |
| 1 | [版本](./01-version-timeline.md) |
| 2 | [用法与边界](./02-usage.md) |

搜过本仓库的 \`package.json\`：没有 \`tsup\`，也没有 \`tsdown\`。\`packages/*\` 是 workspace 源码，由 Vite 直接解析。下面的 \`npx tsup\` 是库项目里的教学命令，不是本仓库的脚本。本仓库打应用用 \`vite\` 和 \`vite build\`。

## 入门

### 对上 esbuild

先读版本那篇。tsup 没有一套独立的「语言版本」，跟着转译引擎走。

\`\`\`bash
npx tsup src/index.ts --format esm,cjs --dts --clean
\`\`\`

在一个库目录里执行后，\`dist\` 里会有 ESM、CJS 和声明文件。本仓库 \`packages/*\` 没有这条命令。

### 它打包的是库

入口是一个 TypeScript 文件，产物给别人 \`import\` 或 \`require\`。

\`\`\`bash
npx tsup src/index.ts --format esm
\`\`\`

应用的 HTML、端口和 HMR 不在这条命令里。那些用 Vite。

### 声明文件是另一步

\`--dts\` 多出 \`.d.ts\`。这一步常用 rollup-plugin-dts 把声明合并起来。

\`\`\`bash
npx tsup src/index.ts --dts
\`\`\`

它不是 \`tsc\` 的全量类型检查。类型错误要另跑 \`npx tsc --noEmit\`。

### 本仓库为什么没有它

应用用 Vite 8。库若只在这个 monorepo 里被别的包引用，Vite 会解析源码。

\`\`\`bash
vite
\`\`\`

加上 \`tsup.config.ts\` 不会让 \`vite build\` 变快。真要单独发 npm、入口又简单时，再在那个包里引入 tsup。现在仓库没有这个流程。

## 初级

### 边改边看

再读用法篇的前半。保存入口会重新打包。

\`\`\`bash
npx tsup src/index.ts --watch
\`\`\`

用来看 \`dist\` 是否跟着变。发布前再跑一次不带 \`--watch\` 的构建。

### 外部依赖

React 留在库外面，使用方自己安装。

\`\`\`ts
export default { external: ['react', 'react-dom'] };
\`\`\`

漏了会把 React 打进 \`dist\`，页面上就有两份。

### 双格式写进配置

和命令行的 \`--format esm,cjs\` 是同一组开关。

\`\`\`ts
export default { format: ['esm', 'cjs'], dts: true };
\`\`\`

\`import\` 用 ESM，\`require\` 用 CJS，编辑器看 \`.d.ts\`。

### 清掉上一次的产物

\`--clean\` 在开打之前删掉 \`dist\`，避免旧的 cjs 残留。

\`\`\`bash
npx tsup src/index.ts --format esm,cjs --dts --clean
\`\`\`

watch 进程的产物不要直接当发布包。

**最常见的错：** 以为 tsup 跑完就做完了类型检查。发版前还要 \`tsc --noEmit\`。

## 中级

### 要放进仓库的配置

用法篇里的 \`tsup.config.ts\` 是要发 npm 时才提交的那份。

\`\`\`ts
export default {
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  external: ['react', 'react-dom'],
};
\`\`\`

本仓库的 workspace 包由 Vite 直接解析源码，不要为了「统一工具」加上这份配置。

### package.json 要指向 dist

\`main\`、\`module\`、\`types\` 和 \`exports\` 跟产物文件名一致。

\`\`\`json
{
  "main": "./dist/index.cjs",
  "module": "./dist/index.js",
  "types": "./dist/index.d.ts"
}
\`\`\`

文件名对不上，打包成功也引用不到。本仓库的应用包是 \`"private": true\`，不按这个方式发 npm。

### 和 Vite 8 的边界

已经是 Vite 8 的应用，不必再套一层 tsup。

\`\`\`bash
vite build
\`\`\`

Vite 8 的生产和预构建是 Rolldown，转换是 Oxc。tsup 的 JS 转译仍是 esbuild。两套引擎不要叠在同一个应用的 \`build\` 脚本上。本仓库应用的 \`build\` 是 \`emit_deploy_tag_env.mjs\`、\`tsc -b\`、\`vite build\`。

### 复杂库回到 Rollup

要很多 Rollup 插件、或输出很特别时，手写 \`rollup.config.mjs\`。

\`\`\`js
plugins: [resolve(), commonjs()]
\`\`\`

CSS 和 Vue SFC 要额外插件，复杂界面库常常不是一条 tsup 命令能收完的。

## 高级

### banner 和 esbuildOptions

产物开头要加一段固定文本时，只留一处。

\`\`\`ts
export default { banner: { js: '/* my-lib */' } };
\`\`\`

\`esbuildOptions\` 把同样的能力直接交给 esbuild。两处都写会重复。本仓库没有这个需求。

### 声明文件失败时

复杂 re-export 让 \`dts: true\` 失败，再改 \`dts.compilerOptions\`，或单独出声明。

\`\`\`bash
npx tsc --emitDeclarationOnly
\`\`\`

转译继续用 tsup。两条命令同时写进仓库之前，先确认真的有一个要发的包。本仓库还没有。

### target

语法降到哪一档，跟 esbuild 的 target 走。

\`\`\`ts
export default { target: 'es2022' };
\`\`\`

没有人在旧浏览器里直接跑这个库时，不要把它改成 \`es5\`。这解决不了类型问题。本仓库应用的语法目标是 Vite 的 \`build.target: 'es2015'\`，那是另一条链。

### tsdown

家族里对标 tsup 的新库工具叫 tsdown。本仓库未用。

\`\`\`bash
vite build
\`\`\`

不要为了文档里的 tsdown 先把 \`packages/*\` 改一遍。应用继续用 Vite。

## 看完你应该能

- 用一条命令把 \`src/index.ts\` 打成 ESM、CJS 和 d.ts，并说明这不是本仓库的脚本。
- 说明 tsup 用 esbuild 转译，类型检查仍要另跑 \`tsc --noEmit\`，声明合并常用 Rollup 插件。
- 在配置里把 React 放进 \`external\`，并让 \`package.json\` 的 exports 指向 \`dist\`。
- 说出本仓库为什么还没有 tsup 发 npm 的流程。
- 知道该换手写 Rollup 或去看 tsdown 的场合，而不是把 tsup 加进 \`apps/*/package.json\`。
`,se='# 1. TypeScript 版本时间线\n\n这张表回答一件事：某个写法从哪一版开始有。版本号和年份以这张表为准。本仓库锁的是表里 **6.0** 那一行，`typescript: ~6.0.3`。\n\n| 版本 | 时间 | 一句话 |\n| --- | --- | --- |\n| 1.0 | 2014 | 标注 JS 的超集 |\n| **2.0** | 2016 | `null` 检查（`--strictNullChecks`） |\n| 2.1 | 2016 | `keyof` / mapped types |\n| 2.8 | 2018 | 条件类型 `T extends U ? X : Y` |\n| **3.0** | 2018 | Project References、`unknown`、剩余元组 |\n| 3.7 | 2019 | 可选链 `?.`、空值合并 `??`、assertion functions |\n| 3.8 | 2020 | `import type` / `export type` |\n| **4.0** | 2020 | 可变元组、class 属性推断 |\n| 4.1 | 2020 | 模板字面量类型、key remapping |\n| 4.5 | 2021 | `Awaited<T>`、`.mts/.cts` |\n| **4.9** | 2022-11 | **`satisfies` 操作符** |\n| **5.0** | 2023-03 | 标准装饰器、`const` 类型参数、**`moduleResolution: "bundler"`**、`verbatimModuleSyntax` |\n| 5.4 | 2024 | `NoInfer<T>` |\n| 5.5 | 2024 | 推断类型谓词、`isolatedDeclarations` 起步 |\n| 5.8 | 2025 | **`erasableSyntaxOnly`**（禁 enum/namespace 等擦不掉的语法） |\n| 5.9 | 2025 | 5.x 收官 |\n| **6.0** | 2026-03 | **过渡大版本**：改默认值、弃用旧 flag；类型系统与 5.9 仍同源（JS `tsc`）。本仓库锁 `~6.0.3` |\n| **7.0** | 2026-07 | **Go 原生移植**；检查结果对齐 6.0；全量检查大约快 8–12 倍；**7.0 无稳定编译器 API**（计划 7.1） |\n\n## 入门\n\n### 先看 6.0 那一行\n\n查「我们这版有没有」时，从 **6.0（2026-03）** 往上读，确认锁的是 `~6.0.3`。\n\n```json\n{\n  "devDependencies": {\n    "typescript": "~6.0.3"\n  }\n}\n```\n\n`~6.0.3` 停在 6.0 的补丁号上。类型语法和 5.9 同源，细节在 [类型系统](./02-type-system.md)。为什么不升 7，见 [6.0 与 7.0](./05-ts-6-and-7.md)。\n\n### 1.0：给 JavaScript 加标注\n\n1.0（2014）把类型写在 JavaScript 旁边。检查完之后类型会被擦掉。\n\n```ts\nfunction add(a: number, b: number) {\n  return a + b;\n}\n```\n\n参数上的 `: number` 就是从这一版开始的标注。写法见 [类型系统](./02-type-system.md) 的入门。\n\n### 2.0：null 要单独写进类型\n\n2.0（2016）加上 `--strictNullChecks`。`null` 不能再赋给 `string`。6/7 里 `strict` 默认把这项打开。\n\n```ts\nfunction len(text: string) {\n  return text.length;\n}\n```\n\n`len(null)` 会在检查期报错。允许空时写成 `string | null`。开关本身见 [编译选项与工程](./03-compiler-and-project.md)。\n\n## 初级\n\n### 2.1：keyof 和映射类型\n\n2.1（2016）可以用 `keyof` 取出全部键，再用映射把每个字段重写一遍。\n\n```ts\ntype User = { id: string; name: string };\ntype Keys = keyof User;\ntype Nullable = { [Key in Keys]: User[Key] | null };\n```\n\n`Keys` 是 `\'id\' | \'name\'`。展开写在 [类型系统](./02-type-system.md) 的中级。\n\n### 2.8：条件类型\n\n2.8（2018）可以用 `T extends U ? X : Y` 按「能不能赋给」选结果，并用 `infer` 抽出一部分。\n\n```ts\ntype Unpack<T> = T extends Promise<infer R> ? R : T;\n```\n\n页面上的异步函数直接写 `Promise<User>` 即可。`infer` 的分配规则在 [类型系统](./02-type-system.md) 的高级，日常页面先用不上。\n\n### 3.0：unknown、剩余元组、Project References\n\n3.0（2018）同时带来三件：`unknown`、元组末尾的剩余元素、以及把多个 `tsconfig` 串起来的 Project References。\n\n```ts\nfunction show(value: unknown) {\n  if (typeof value === \'string\') return value.toUpperCase();\n  return \'\';\n}\n```\n\n`unknown` 先收窄再用，见 [类型系统](./02-type-system.md)。Project References 和 `composite` 见 [编译选项与工程](./03-compiler-and-project.md) 的高级。本仓库的 json 里没有 `references`。\n\n### 3.7：可选链、空值合并、断言函数\n\n3.7（2019）的 `?.` 和 `??` 已经是 JavaScript 里的普通写法。同一版还可以写 `asserts value is string`。\n\n```ts\nfunction upper(name?: string) {\n  return name?.toUpperCase() ?? \'\';\n}\n```\n\n断言函数的例子在 [类型系统](./02-type-system.md)。`?.` 不用为了 6 重新学。\n\n### 3.8：import type\n\n3.8（2020）把类型导入和运行时导入分开。`verbatimModuleSyntax`（5.0）会强制使用这种写法。\n\n```ts\nimport type { User } from \'./user\';\n```\n\n本仓库打开了 `verbatimModuleSyntax`，类型要用 `import type`。见 [类型系统](./02-type-system.md) 和 [和本仓库](./04-this-repo.md)。\n\n### 4.0：可变元组和类字段推断\n\n4.0（2020）允许剩余元素出现在元组中间或开头，类的字段也可以从初值推断类型。\n\n```ts\ntype Row = [string, ...number[], boolean];\n```\n\n末尾的剩余元组从 3.0 就会写。中间也能展开，是 4.0 加上的。元组写法见 [类型系统](./02-type-system.md)。\n\n## 中级\n\n### 4.1：模板字面量、key remapping、react-jsx\n\n4.1（2020）能把字符串类型拼起来，映射时用 `as` 改键名。JSX 的 `react-jsx` 也从这一支配合 React 17 使用。\n\n```ts\ntype Click = `on${Capitalize<\'click\'>}`;\n```\n\n`Click` 是 `\'onClick\'`。键名重写和 JSX 选项分别在 [类型系统](./02-type-system.md) 与 [编译选项与工程](./03-compiler-and-project.md)。\n\n### 4.5：Awaited\n\n4.5（2021）的 `Awaited<T>` 把 Promise 剥掉。同一时期有了 `.mts` / `.cts` 这两种扩展名，用来标明模块格式。\n\n```ts\ntype User = { id: string };\ntype Loaded = Awaited<Promise<User>>;\n```\n\n`Loaded` 是 `User`。工具类型表在 [类型系统](./02-type-system.md)。\n\n### 4.9：satisfies\n\n4.9（2022-11）的 `satisfies` 检查形状，同时把更具体的字面量留下来。\n\n```ts\nconst cfg = { port: 80 } as const satisfies { port: number };\n```\n\n`port` 仍是字面量 `80`。和 `as`、`as const` 的差别见 [类型系统](./02-type-system.md)。\n\n### 5.0：const 类型参数、bundler、verbatimModuleSyntax\n\n5.0（2023-03）带来 `const` 类型参数、`moduleResolution: "bundler"`、`verbatimModuleSyntax`，以及标准装饰器。\n\n```ts\nfunction keep<const T extends readonly string[]>(list: T) {\n  return list;\n}\n```\n\nVite 应用把 `moduleResolution` 设成 `bundler`。本仓库就是这样，见 [编译选项与工程](./03-compiler-and-project.md) 和 [和本仓库](./04-this-repo.md)。\n\n### 5.4：NoInfer\n\n5.4（2024）的 `NoInfer<T>` 让某个参数不参与推断，避免它把类型带宽。\n\n```ts\nfunction pad<T>(value: T, extra: NoInfer<T>[]) {\n  return extra[0] ?? value;\n}\n```\n\n`extra` 跟着 `value` 走，不会反过来把 `T` 推断成更宽的联合。它是泛型上的一个约束，泛型本身见 [类型系统](./02-type-system.md)。\n\n### 5.5：推断类型谓词，isolatedDeclarations 起步\n\n5.5（2024）能在一些简单函数上自己推断出 `value is Cat`。`isolatedDeclarations` 要求导出的类型写明确，方便单独生成声明文件。\n\n```ts\nfunction isString(value: unknown) {\n  return typeof value === \'string\';\n}\n```\n\n在 5.5 之后，这个函数可以被推断成类型谓词。手写谓词的形式见 [类型系统](./02-type-system.md)。本仓库 `noEmit`，不靠 `tsc` 写 `.d.ts`，见 [编译选项与工程](./03-compiler-and-project.md)。\n\n### 5.8：erasableSyntaxOnly\n\n5.8（2025）的 `erasableSyntaxOnly` 只允许能被抹掉的语法。`enum`、`namespace`、构造函数参数属性会被拒绝。\n\n```ts\ntype Status = \'on\' | \'off\';\n```\n\n本仓库在 `tsconfig.base.json` 里打开了它。状态用字面量联合。见 [和本仓库](./04-this-repo.md)。\n\n### 5.9：5.x 收官\n\n5.9（2025）是 5.x 的最后一档。类型系统接到 6.0 时仍是同源的，没有另起一套语法。\n\n```json\n{\n  "compilerOptions": {\n    "strict": true,\n    "moduleResolution": "bundler"\n  }\n}\n```\n\n从 5.9 往 6 走，要准备的是默认值和弃用项，不是重学联合和泛型。对照表在下面，说明在 [6.0 与 7.0](./05-ts-6-and-7.md)。\n\n### 6.0 改了哪些默认值\n\n6.0（2026-03）仍是 JavaScript 写的 `tsc`。json 里没写这些选项时，行为会换成新默认。7 继承同一套。\n\n| 选项 | 5.x 缺省 | **≥6.0（7 继承）** |\n| --- | --- | --- |\n| `strict` | `false` | **`true`** |\n| `module` | 常被推断成 `commonjs` 一类 | **`esnext`** |\n| `target` | 偏老 | 当前稳定 ES（紧挨着 `esnext` 的那一档，如 ES2025） |\n| `noUncheckedSideEffectImports` | 关 | **开** |\n| `libReplacement` | 开 | **关** |\n| `stableTypeOrdering` | 可关 | **开且 7 不能关** |\n| `rootDir` | 推断公共根 | **默认为 `./`（tsconfig 所在目录）** |\n| `types` | 自动收 `node_modules/@types` | **默认 `[]`，要全局类型必须显式列出**（旧行为 `"types": ["*"]`） |\n\n```json\n{\n  "compilerOptions": {\n    "strict": true,\n    "module": "ESNext",\n    "types": ["vite/client"]\n  }\n}\n```\n\n每一项在检查里做什么，见 [编译选项与工程](./03-compiler-and-project.md)。本仓库实际写上的值，见 [和本仓库](./04-this-repo.md)。\n\n## 高级\n\n日常页面先用不上这一层。它只说明 7.0 换了什么，以及升上去之前表里的 6.0 要先过一遍。\n\n### 6.0 弃用 baseUrl\n\n6.0 把 `baseUrl` 标成弃用。`paths` 的目标以 `./` 开头。7.0 会删掉 `baseUrl`。\n\n```json\n{\n  "compilerOptions": {\n    "paths": { "@/*": ["./src/*"] }\n  }\n}\n```\n\n`"ignoreDeprecations": "6.0"` 可以暂时压住这类警告。被压住的选项到 7.0 会变成硬错误。本仓库的 json 里已经没有 `baseUrl`。清理顺序见 [6.0 与 7.0](./05-ts-6-and-7.md)。\n\n### 7.0：同一套检查，换成 Go\n\n7.0（2026-07）是 Go 原生编译器。检查结果对齐 6.0。全量检查大约快 8–12 倍。稳定版还没有 `import \'typescript\'` 这套接口，计划在 7.1 另给一套 API。\n\n```json\n{\n  "devDependencies": {\n    "typescript": "~6.0.3"\n  }\n}\n```\n\n本仓库停在这一行。`@hey-api/openapi-ts` 要用现在这份编译器接口。并行旗标 `--checkers`、`--builders` 只在 7 的原生 `tsc` 上，见 [6.0 与 7.0](./05-ts-6-and-7.md)。\n\n## 看完你应该能\n\n- 在文首的表里指出本仓库的版本：6.0，2026-03，锁 `~6.0.3`。\n- 说出 `satisfies` 从 4.9、`bundler` 从 5.0、`erasableSyntaxOnly` 从 5.8，并打开对应的章。\n- 用 6.0 的默认值表解释「没写某个选项时，6 会假定什么」。\n- 说明不能把依赖改成 `typescript@^7`：稳定版还没有 `import \'typescript\'`。\n- 要查某个写法的起始版本时，回到文首那张表，读对应的一行。\n',ce="# 2. 类型系统\n\nTypeScript 在 JavaScript 上加了一层类型。类型在检查时起作用。检查通过之后，类型会被擦掉，浏览器里跑的仍是 JavaScript。\n\n本仓库的 `tsc` 是 `typescript: ~6.0.3`。`strict` 在 6/7 默认是 `true`。下面的例子都按这个前提来写。\n\n## 入门\n\n### 类型标在名字旁边\n\n类型写在变量、参数、返回值旁边，用来在运行之前拦住写错的调用。\n\n```ts\nfunction add(a: number, b: number) {\n  return a + b;\n}\nadd(1, 2);\n```\n### 原始类型\n\n`string`、`number`、`boolean`、`bigint`、`symbol`、`null`、`undefined` 是原始类型；`strict` 打开时 `null` 不能赋给单独的 `string`。\n\n```ts\nlet count: number = 1;\nlet title: string = 'hi';\nlet ok: boolean = true;\nlet big: bigint = 10n;\nlet empty: null = null;\n```\n### 字面量类型\n\n一个具体的值也可以当类型。变量只能是那一个值，或者那几个值里的一个。\n\n```ts\nlet mode: 'on' | 'off' = 'on';\nlet port: 80 | 443 = 80;\nmode = 'off';\n```\n### 类型会被擦掉\n\n你写的 `interface` 和 `: number` 不会出现在打包产物里。用户提交的 JSON 要在运行时拦截，那是校验库的事。\n\n```ts\ninterface User {\n  id: string;\n}\nfunction nameOf(user: User) {\n  return user.id;\n}\n```\n## 初级\n\n### 数组和只读数组\n\n`string[]` 是一串字符串，`readonly string[]` 不能再 `push`；默认下标仍是元素类型，要带上 `undefined` 见 [编译选项](./03-compiler-and-project.md) 的 `noUncheckedIndexedAccess`。\n\n```ts\nconst names: string[] = ['Ada', 'Grace'];\nnames.push('Lin');\nconst frozen: readonly string[] = ['Ada'];\nconst first = frozen[0];\n```\n### 元组\n\n元组把每一位的类型和长度写死。\n\n```ts\nconst pair: [string, number] = ['age', 1];\nconst label = pair[0];\n```\n### 可选元组和剩余元组\n\n某一位可以缺，就在那一位后面加 `?`。后面位数不固定，就写成 `...类型[]`。\n\n```ts\ntype Point = [number, number, number?];\ntype Tags = [string, ...string[]];\nconst a: Point = [1, 2];\nconst b: Tags = ['js', 'ts', 'vite'];\n```\n### 联合类型\n\n`A | B` 表示这个值是 A 或 B。用之前先收窄，才能调用某一种才有的方法。\n\n```ts\ntype Id = string | number;\nfunction label(id: Id) {\n  if (typeof id === 'string') return id.toUpperCase();\n  return String(id);\n}\n```\n### 交叉类型\n\n`A & B` 表示这个值同时满足 A 和 B。字段会叠在一起。\n\n```ts\ntype WithId = { id: string };\ntype WithName = { name: string };\ntype User = WithId & WithName;\nconst user: User = { id: '1', name: 'Ada' };\n```\n### any、unknown、never、void、object\n\n这五个是顶层类型，用途差很远。\n\n| 类型 | 它是什么 |\n| --- | --- |\n| `any` | 关掉检查。赋给谁都行，也能当任何方法来调 |\n| `unknown` | 还不知道是什么。先收窄，再使用。**≥3.0** |\n| `never` | 不会有值。用来表示走不到的分支 |\n| `void` | 函数没有要交给调用方的返回值 |\n| `object` | 非原始值。范围很宽，字段都读不出来 |\n\n```ts\nfunction show(value: unknown) {\n  if (typeof value === 'string') return value.toUpperCase();\n  return '';\n}\n```\n### never 用来确认分支写全了\n\n每种输入都已经返回时，剩下的类型是 `never`。再给它赋值会报错，用来抓住漏掉的分支。\n\n```ts\ntype Status = 'on' | 'off';\nfunction text(status: Status): string {\n  if (status === 'on') return '开';\n  if (status === 'off') return '关';\n  return status satisfies never;\n}\n```\n### 用 typeof、相等和真值收窄\n\n`typeof` 看原始类型。和具体值比较，会把联合收成那一个字面量。`if (value)` 会排除 `null`、`undefined`、`0`、`''` 这些真值为假的值。\n\n```ts\nfunction read(value: string | number | null) {\n  if (value === null) return '';\n  if (value === 0) return '0';\n  if (typeof value === 'string') return value.trim();\n  return String(value);\n}\n```\n### 用 in 和 instanceof 收窄\n\n`in` 看对象上有没有某个键。`instanceof` 看值是不是某个构造函数 `new` 出来的。\n\n```ts\ntype Cat = { meow: () => string };\ntype Dog = { bark: () => string };\nfunction speak(pet: Cat | Dog) {\n  if ('meow' in pet) return pet.meow();\n  return pet.bark();\n}\nfunction tag(node: EventTarget) {\n  return node instanceof HTMLElement ? node.tagName : '';\n}\n```\n### 可辨识联合\n\n几种对象共用一个字段，字段的值各不相同。先比这个字段，再读只有这一种才有的属性。\n\n```ts\ntype Event =\n  | { type: 'click'; x: number }\n  | { type: 'key'; code: string };\nfunction readX(event: Event) {\n  if (event.type === 'click') return event.x;\n  return 0;\n}\n```\n### 类型谓词\n\n函数返回 `value is Cat` 时，调用方在 `if` 里会把参数收成 `Cat`。\n\n```ts\ntype Cat = { kind: 'cat'; meow: () => string };\ntype Dog = { kind: 'dog' };\ntype Animal = Cat | Dog;\nfunction isCat(value: Animal): value is Cat {\n  return value.kind === 'cat';\n}\n```\n### 断言函数\n\n`asserts value is string` 表示函数正常返回之后，参数就是 `string`。对不上时函数自己抛错。断言函数从 **3.7** 开始有。\n\n```ts\nfunction assertString(value: unknown): asserts value is string {\n  if (typeof value !== 'string') throw new Error('not string');\n}\nfunction upper(value: unknown) {\n  assertString(value);\n  return value.toUpperCase();\n}\n```\n### 可选字段和 readonly\n\n`name?` 表示这个字段可以不写。`readonly` 表示这个字段不要再赋值。\n\n```ts\ninterface User {\n  readonly id: string;\n  name?: string;\n}\nfunction hello(user: User) {\n  return user.name ?? user.id;\n}\n```\n### 索引签名\n\n键的名字不固定、值的类型固定时，用索引签名。键是有限的几个名字时，把每个字段写出来。\n\n```ts\ninterface Scores {\n  [name: string]: number;\n}\nconst scores: Scores = { ada: 1, grace: 2 };\nconst ada = scores.ada;\n```\n### 多余属性检查\n\n把对象字面量直接传给函数时，多出来的字段会报错。先放进变量再传，这项检查就不再挡这个变量。\n\n```ts\nfunction take(user: { id: string }) {\n  return user.id;\n}\ntake({ id: 'a' });\nconst box = { id: 'a', extra: 1 };\ntake(box);\n```\n### interface、type 和 extends\n\n`interface` 描述对象，可以 `extends`。`type` 可以给联合、元组、原始类型起名字。\n\n```ts\ninterface Named {\n  name: string;\n}\ninterface User extends Named {\n  id: string;\n}\ntype Id = string | number;\n```\n### 声明合并\n\n同名的 `interface` 会合并成一个。给已经存在的类型补字段时用这个。`type` 同名不能再声明一次来合并。\n\n```ts\ninterface Box {\n  id: string;\n}\ninterface Box {\n  name: string;\n}\nconst box: Box = { id: '1', name: 'ada' };\n```\n### 可选参数、默认值和剩余参数\n\n`b?: number` 表示可以不传，函数里看到的值可能是 `undefined`。`b = 0` 表示不传就用 `0`。个数不固定时写成 `...args`。\n\n```ts\nfunction sum(a: number, b = 0, ...rest: number[]) {\n  return rest.reduce((total, item) => total + item, a + b);\n}\nsum(1);\nsum(1, 2, 3, 4);\n```\n### this 参数\n\n参数列表的第一位可以写成 `this: 某类型`。它不占调用时的实参，只约束函数被调用时的 `this`。\n\n```ts\nfunction label(this: { name: string }) {\n  return this.name;\n}\nconst user = { name: 'Ada', label };\nuser.label();\n```\n### 函数重载\n\n重载是好几条调用声明，加上一个实现。调用方按声明来检查。实现里用更宽的参数把这些声明都接住。\n\n```ts\nfunction len(value: string): number;\nfunction len(value: string[]): number;\nfunction len(value: string | string[]) {\n  return value.length;\n}\n```\n### void 返回和回调推断\n\n返回类型写成 `void`，表示调用方不要使用返回值。回调写成 `() => void` 时，传进去的函数可以有返回值，这个返回值会被忽略。\n\n```ts\nfunction run(task: () => void) {\n  task();\n}\nconst nums = [1, 2, 3];\nconst doubled = nums.map((item) => item * 2);\nrun(() => doubled.length);\n```\n## 中级\n\n### 泛型\n\n泛型是先留一个类型空位。调用时由参数把这个空位填上，返回值再带出去。\n\n```ts\nfunction first<T>(items: readonly T[]) {\n  return items[0];\n}\nconst name = first(['Ada', 'Grace']);\n```\n### 约束和默认类型参数\n\n`T extends { id: string }` 表示这个空位至少要有 `id`。`T = { id: string }` 表示调用方不写时用这个默认。\n\n```ts\nfunction idOf<T extends { id: string } = { id: string }>(value: T) {\n  return value.id;\n}\nidOf({ id: '1', name: 'Ada' });\n```\n### const 类型参数\n\n在类型参数前写 `const`，传入的字面量会保持窄类型。这是 **≥5.0** 的写法。\n\n```ts\nfunction keep<const T extends readonly string[]>(list: T) {\n  return list;\n}\nconst names = keep(['home', 'blog']);\n```\n### keyof、typeof 和索引访问\n\n`typeof` 从值反推类型。`keyof` 拿出类型上的键。`T[K]` 按键取出对应的值类型。`keyof` 从 **2.1** 开始有。\n\n```ts\nconst user = { id: '1', name: 'Ada' };\ntype User = typeof user;\ntype UserKey = keyof User;\ntype UserName = User['name'];\n```\n### 映射类型和修饰符\n\n映射类型按一组键把字段重新写一遍。`readonly` 和 `?` 前面加 `-`，用来去掉这些修饰。映射类型从 **2.1** 开始有。\n\n```ts\ntype Nullable<T> = { [Key in keyof T]: T[Key] | null };\ntype Frozen<T> = { readonly [Key in keyof T]: T[Key] };\ntype RequiredFields<T> = { [Key in keyof T]-?: T[Key] };\n```\n### key remapping\n\n映射时可以用 `as` 把键换成另一个名字。新名字是 `never` 的键会被丢掉。这是 **≥4.1** 的写法。\n\n```ts\ntype Getters<T> = {\n  [Key in keyof T as `get${Capitalize<string & Key>}`]: () => T[Key];\n};\ntype UserGetters = Getters<{ name: string }>;\n```\n### 工具类型\n\n标准库已经准备了一批从旧类型裁新类型的工具。业务代码先用这些名字。\n\n| 工具 | 得到什么 |\n| --- | --- |\n| `Partial<T>` | 每个字段都变成可选 |\n| `Required<T>` | 每个字段都变成必填 |\n| `Readonly<T>` | 每个字段都变成只读 |\n| `Pick<T, K>` | 只留下选出的键 |\n| `Omit<T, K>` | 去掉选出的键 |\n| `Record<K, V>` | 一组键，值都是 V |\n| `Exclude<T, U>` | 从联合里去掉能赋给 U 的成员 |\n| `Extract<T, U>` | 从联合里留下能赋给 U 的成员 |\n| `NonNullable<T>` | 去掉 `null` 和 `undefined` |\n| `ReturnType<T>` | 函数的返回类型 |\n| `Parameters<T>` | 函数参数组成的元组 |\n| `ConstructorParameters<T>` | 构造函数参数组成的元组 |\n| `InstanceType<T>` | 构造函数 `new` 出来的实例类型 |\n| `Awaited<T>` | 剥掉 Promise 之后的类型。**≥4.5** |\n\n大小写工具是 `Uppercase`、`Lowercase`、`Capitalize`、`Uncapitalize`。`Awaited<ReturnType<typeof load>>` 用来剥掉一个返回 `Promise` 的函数。\n\n### satisfies、as、非空断言和 as const\n\n`satisfies` 检查形状，同时把更具体的字面量留下来。这是 **≥4.9**。`as` 是你指定按哪个类型看。`!` 表示这里不是 `null` 或 `undefined`。`as const` 把值收成只读字面量。\n\n```ts\nconst routes = [\n  { path: '/', name: 'home' },\n  { path: '/blog', name: 'blog' },\n] as const satisfies readonly { path: string; name: string }[];\ntype RouteName = (typeof routes)[number]['name'];\n```\n### 类的字段和 implements\n\n类的字段可以写类型，`implements` 表示这个类满足某个 `interface`；本仓库用 `type` 描述数据，并且 `erasableSyntaxOnly` 会拒绝构造函数参数属性。\n\n```ts\ninterface Printable {\n  print(): string;\n}\nclass Note implements Printable {\n  text = '';\n  print() {\n    return this.text;\n  }\n}\n```\n### import type\n\n只在类型位置出现的名字用 `import type`，同一行混写时给类型加上 `type`；这和 [编译选项](./03-compiler-and-project.md) 里的 `verbatimModuleSyntax` 是一套。\n\n```ts\nimport type { User } from './user';\nimport { getUser, type User as UserAgain } from './user';\n```\n## 高级\n\n这一层的写法在读库类型、或写很通用的函数时出现。日常页面先用不上。页面上的异步函数，返回值写成 `Promise<User>` 即可。\n\n### 条件类型\n\n`T extends U ? X : Y` 按「能不能赋给 U」选一个结果。条件类型从 **2.8** 开始有。\n\n```ts\ntype IsString<T> = T extends string ? true : false;\ntype A = IsString<'hi'>;\ntype B = IsString<number>;\n```\n### infer\n\n`infer` 在条件类型里声明一个待推断的空位，用来把类型的一部分抽出来。\n\n```ts\ntype Unpack<T> = T extends Promise<infer R> ? R : T;\ntype UserPromise = Unpack<Promise<{ id: string }>>;\n```\n### 分配条件类型\n\n裸的类型参数写在 `extends` 左边时，联合会拆开逐个判断，再把结果联回去。包进元组可以不拆。\n\n```ts\ntype ToArray<T> = T extends unknown ? T[] : never;\ntype Together<T> = [T] extends [unknown] ? T[] : never;\ntype Split = ToArray<string | number>;\ntype Whole = Together<string | number>;\n```\n### 模板字面量类型\n\n模板字面量类型把字符串类型拼起来，也能按模式拆开。从 **4.1** 开始有。\n\n```ts\ntype Handler<K extends string> = `on${Capitalize<K>}`;\ntype Click = Handler<'click'>;\ntype SplitPath<T extends string> = T extends `/${infer Name}` ? Name : never;\ntype Blog = SplitPath<'/blog'>;\n```\n### enum 和字面量联合\n\n`enum` 会生成一个运行时对象。本仓库的 `erasableSyntaxOnly`（**≥5.8**）拒绝它，`namespace` 同样会被拒绝。状态用字面量联合。\n\n```ts\ntype Status = 'on' | 'off';\nfunction isOn(status: Status) {\n  return status === 'on';\n}\n```\n### .d.ts\n\n`.d.ts` 只放声明，用来给没有类型的 JavaScript 补上类型。它不会变成你的业务函数。\n\n```ts\ndeclare function padLeft(value: string, count: number): string;\nconst text = padLeft('hi', 2);\n```\n### declare module\n\n完全没有类型的包，可以用 `declare module` 补一个模块名。补过之后，`import` 这个名字才有类型。\n\n```ts\ndeclare module 'left-pad' {\n  export default function pad(value: string, count: number): string;\n}\n```\n### 模块增补\n\n已经有类型的模块，可以在 `declare module` 里把 `interface` 再合并一次；文件里要有 `import` 或 `export`。本仓库的全局补充见 [和本仓库](./04-this-repo.md) 的 `common.d.ts`。\n\n```ts\nexport {};\ndeclare module './user' {\n  interface User {\n    role: string;\n  }\n}\n```\n## 看完你应该能\n\n- 写一个参数为 `number` 的函数，并说明传入字符串会在检查期报错。\n- 写出 `string | number`，用 `typeof` 分成两支再调用方法。\n- 写一个带 `name?` 的 `interface`，并说明这个字段可以缺。\n- 用可辨识联合区分两种事件，判断过 `type` 再读对应字段。\n- 用 `as const satisfies` 写一张路由表，让 `name` 停留在具体字符串上。\n- 用 `Partial`、`Pick`、`ReturnType`、`Awaited` 从已有类型裁出新类型。\n- 用 `'on' | 'off'` 表示状态。`enum` 在本仓库过不了 `erasableSyntaxOnly`。\n",le='# 3. 编译选项与工程\n\n`tsc` 读 `tsconfig.json`，按里面的选项检查文件。Vite 做的是另一件事：它把代码交给浏览器。两边的选项不要抄混。\n\n本仓库用 `typescript: ~6.0.3`。下面凡是写「6/7 的默认」，都是没在 json 里写该项时编译器自己采用的值。本仓库实际写了哪些，见 [和本仓库](./04-this-repo.md)。\n\n## 入门\n\n### tsc 检查，打包器产出\n\n应用里常见的安排是：`tsc` 只检查类型，Vite 负责产出 JavaScript。对应的选项是 `noEmit: true`。\n\n```json\n{\n  "compilerOptions": {\n    "strict": true,\n    "noEmit": true\n  }\n}\n```\n\n运行 `tsc` 时，类型不对就报错，目录里不会多出一份 `.js`。页面仍由 Vite 打包。\n\n### strict 在 6/7 默认打开\n\n`strict` 在 **6/7 默认 true**。5.x 里没写这项时，相当于 `false`，`null` 那类检查是关的。现在写出来，是为了读配置的人一眼能看见。\n\n```ts\nfunction len(text: string) {\n  return text.length;\n}\n```\n\n`len(null)` 在 `strict` 打开时会报错。参数如果允许空，写成 `string | null`，再在函数里判断。\n\n### 一份配置只管它 include 的文件\n\n`include` 决定哪些文件进入这个工程。`exclude` 从里面拿掉一些路径。没写 `include` 时，编译器会收配置旁边的 TypeScript 文件，并跳过默认排除的目录。\n\n```json\n{\n  "compilerOptions": { "noEmit": true, "strict": true },\n  "include": ["src"],\n  "exclude": ["src/**/*.test.ts"]\n}\n```\n\n这里只检查 `src`，并且不把测试文件算进去。`exclude` 挡不住被别的文件 `import` 进来的模块。\n\n## 初级\n\n### target\n\n`target` 决定 `tsc` 自己产出 JavaScript 时，语法降到哪一版。6/7 的默认已经靠近当前稳定的 ES，也就是紧挨着 `esnext` 的那一档，例如 ES2025。\n\n```json\n{\n  "compilerOptions": {\n    "target": "ESNext"\n  }\n}\n```\n\nVite 应用还会再转一层，所以这里写成 `ESNext` 即可。`target` 不决定内置对象上有哪些方法，那是 `lib` 的事。\n\n### lib\n\n`lib` 决定类型声明里有哪些内置 API。浏览器应用需要 `DOM`。纯 Node 脚本改用 `@types/node`，并让 `lib` 停在语言和 ES 的那一组。\n\n```json\n{\n  "compilerOptions": {\n    "lib": ["ESNext", "DOM"]\n  }\n}\n```\n\n有了 `DOM`，`document` 和 `HTMLElement` 才有类型。一个不跑在浏览器里的包，加上 `DOM` 之后，会允许写出浏览器里才存在的调用。\n\n### module\n\n`module` 决定产物的模块格式，也影响默认的解析方式。**≥6 默认 `esnext`**。5.x 里缺省时常被推断成 `commonjs` 一类。\n\n```json\n{\n  "compilerOptions": {\n    "module": "ESNext"\n  }\n}\n```\n\n`"type": "module"` 的包按 ESM 来写 `import` / `export`。`require()` 属于 CJS。新代码把两种写法放在同一个文件里，解析规则会对不上。\n\n### moduleResolution：node 和 bundler\n\n`moduleResolution` 决定 `import` 怎么找文件。`bundler` 从 **5.0** 开始有，给 Vite、webpack 用：允许扩展名，按打包器的方式看 `exports`。`nodenext` 按 Node 的 ESM/CJS 规则，适合发到 npm、让 Node 直接加载的库。\n\n```json\n{\n  "compilerOptions": {\n    "module": "ESNext",\n    "moduleResolution": "bundler"\n  }\n}\n```\n\n老的 `node`（也叫 node10）不看 `package.json` 的 `exports`。Vite 应用用 `bundler`。发 npm 的库用 `nodenext`，并且把 `module` 也设成 `NodeNext`。\n\n### jsx\n\n`jsx` 决定 JSX 怎么交给运行时。React 17 之后用 `react-jsx`（**≥4.1**）。组件文件就不必再写 `import React`。\n\n```tsx\nfunction Card(props: { title: string }) {\n  return <h1>{props.title}</h1>;\n}\n```\n\n```json\n{\n  "compilerOptions": {\n    "jsx": "react-jsx"\n  }\n}\n```\n\n`react-jsx` 会在产物里调用 `react/jsx-runtime`。检查期能认出 `<h1>`，打包仍由 Vite 完成。\n\n### jsxImportSource\n\nJSX 的运行时不来自 `react` 时，用 `jsxImportSource` 指向那个包。日常页面先用 React 的默认值即可，这一项留到你换运行时时再写。\n\n```json\n{\n  "compilerOptions": {\n    "jsx": "react-jsx",\n    "jsxImportSource": "react"\n  }\n}\n```\n\n写上 `"react"` 和默认相同。换成别的包名时，那个包要提供对应的 `jsx-runtime`。\n\n### strict 的子开关\n\n`strict: true` 会一次打开下面这些子开关。可以单独改某一项，日常保持整组打开。\n\n| 子开关 | 打开之后 |\n| --- | --- |\n| `strictNullChecks` | `null` 和 `undefined` 要写进类型。**≥2.0** |\n| `noImplicitAny` | 推断不出类型的参数和变量要你写上类型 |\n| `strictFunctionTypes` | 函数参数按更严的方式比较 |\n| `strictBindCallApply` | `bind`、`call`、`apply` 的参数要和原函数对上 |\n| `strictPropertyInitialization` | 类字段要在构造里赋初值，或标成可选 |\n| `noImplicitThis` | `this` 推断成 `any` 时报错 |\n| `useUnknownInCatchVariables` | `catch` 的变量是 `unknown` |\n| `alwaysStrict` | 每个文件按严格模式解析 |\n\n```ts\ntry {\n  JSON.parse(\'{\');\n} catch (error: unknown) {\n  const message = error instanceof Error ? error.message : \'bad json\';\n  console.log(message);\n}\n```\n\n`useUnknownInCatchVariables` 打开时，`error` 是 `unknown`。先用 `instanceof Error` 收窄，再读 `message`。\n\n### types\n\n`types` 列出要放进全局作用域的 `@types` 包。**≥6 默认 `[]`**，不再自动收 `node_modules/@types` 里的全部包。旧行为写成 `"types": ["*"]`。\n\n```json\n{\n  "compilerOptions": {\n    "types": ["vite/client"]\n  }\n}\n```\n\n前端写 `vite/client` 之后，`import.meta.env` 才有 Vite 那套类型。Node 脚本写成 `["node"]`。这里列出来的是全局类型；普通的 `import` 仍然可以引进别的包。\n\n### skipLibCheck\n\n`skipLibCheck: true` 时，不深究依赖里 `.d.ts` 的内部错误。你自己的源码照常检查。\n\n```json\n{\n  "compilerOptions": {\n    "skipLibCheck": true\n  }\n}\n```\n\n依赖之间的声明偶尔互相不兼容。关掉这项，那些错误会堆在你的检查结果里，而你改不了那些文件。\n\n## 中级\n\n### verbatimModuleSyntax\n\n`verbatimModuleSyntax`（**≥5.0**）要求类型导入写成 `import type`。类型擦掉之后，不该留下一句运行时的 import。\n\n```ts\nimport type { User } from \'./user\';\nimport { getUser } from \'./user\';\n```\n\n`User` 只在类型里出现。`getUser` 运行时要调用。如果 `User` 只是类型，却写成 `import { User }`，擦除之后会留下一个 JavaScript 里不存在的导入。同一行可以写成 `import { type User, getUser } from \'./user\'`。\n\n### erasableSyntaxOnly\n\n`erasableSyntaxOnly`（**≥5.8**）只允许能被抹掉的语法。`enum`、`namespace`、构造函数参数属性会报错。\n\n```ts\ntype Status = \'on\' | \'off\';\n\nfunction isOn(status: Status) {\n  return status === \'on\';\n}\n```\n\nesbuild、Oxc、swc 也会转同一份 TypeScript。它们不负责把 `enum` 编成 `tsc` 那种运行时对象。只留下能擦掉的语法，检查才和产物一致。\n\n### isolatedModules\n\n`isolatedModules` 按「每个文件单独转译」来约束写法。Vite 就是这样转的。一个类型不能只靠跨文件的 `namespace` 合并才成立。\n\n```ts\nexport type Id = string;\n\nexport function idOf(value: Id) {\n  return value;\n}\n```\n\n每个文件自己要能被单独转译。`const enum` 这种要在编译期跨文件替换的写法，在这个开关下也会被拒绝。\n\n### noUncheckedIndexedAccess\n\n打开之后，用下标或一般字符串键去读，结果会带上 `undefined`。本仓库的共享配置里没有写这项。你在确认「这一位一定有值」之前，要先判断。\n\n```json\n{\n  "compilerOptions": {\n    "noUncheckedIndexedAccess": true\n  }\n}\n```\n\n```ts\nfunction first(names: string[]) {\n  const name = names[0];\n  if (name === undefined) return \'\';\n  return name.toUpperCase();\n}\n```\n\n`names[0]` 的类型是 `string | undefined`。判断过之后才调用 `toUpperCase`。\n\n### exactOptionalPropertyTypes\n\n打开之后，可选字段表示「可以不写」。写了就必须是声明的那个类型，不能再塞 `undefined`，除非类型里本来就写了 `undefined`。本仓库的共享配置里没有写这项。\n\n```json\n{\n  "compilerOptions": {\n    "exactOptionalPropertyTypes": true\n  }\n}\n```\n\n```ts\ninterface User {\n  name?: string;\n}\n\nconst a: User = {};\nconst b: User = { name: \'Ada\' };\n```\n\n`a` 不写 `name` 可以通过。`{ name: undefined }` 在这个开关下会对不上，因为 `name` 的类型是 `string`，缺席和 `undefined` 被分成两件事。\n\n### paths 与 baseUrl\n\n`paths` 把一个前缀映射到相对配置文件的路径。值以 `./` 开头。`baseUrl` 在 6 里是弃用项，7 会删掉，配置里不再写它。\n\n```json\n{\n  "compilerOptions": {\n    "paths": {\n      "@/*": ["./src/*"]\n    }\n  }\n}\n```\n\n`paths` 只影响 `tsc` 和编辑器怎么找文件。Vite 还要在 `resolve.alias` 里配同一组别名，否则编辑器能跳转，页面打包时找不到模块。两边一起改，见 [和本仓库](./04-this-repo.md)。\n\n### allowImportingTsExtensions\n\n`allowImportingTsExtensions`（**≥5.0**）允许 `import \'./a.ts\'`。它要和 `noEmit` 一起用，或者改成只生成声明（`emitDeclarationOnly`）。\n\n```ts\nimport { hello } from \'./hello.ts\';\n\nexport function greet() {\n  return hello();\n}\n```\n\n打包器认得 `./hello.ts`。`tsc` 如果还负责把文件写成 `.js`，这个扩展名会和输出文件对不上，所以必须把产出交给打包器。\n\n### rootDir\n\n`rootDir` 声明源码根目录。**≥6 默认是 tsconfig 所在目录 `./`**。5.x 会去推断所有输入文件的公共根。\n\n```json\n{\n  "compilerOptions": {\n    "rootDir": "./src"\n  }\n}\n```\n\n源码都在 `src/` 时写成 `"./src"`，配置旁边的脚本才不会被算进同一棵源码树。`noEmit` 打开时它不决定输出目录，只划定这棵树的边界。\n\n### 6.0 改过的默认值\n\n升到 **≥6.0** 时，json 里没写的选项会换成新默认。7 继承同一套。完整对照在 [版本时间线](./01-version-timeline.md)。这里列出和日常配置直接相关的几项。\n\n| 选项 | 5.x 缺省 | **≥6.0（7 继承）** |\n| --- | --- | --- |\n| `strict` | `false` | `true` |\n| `module` | 常被推断成 `commonjs` 一类 | `esnext` |\n| `target` | 偏老 | 当前稳定 ES（紧挨着 `esnext` 的那一档，如 ES2025） |\n| `types` | 自动收全部 `@types` | `[]` |\n| `rootDir` | 推断公共根 | `./` |\n| `noUncheckedSideEffectImports` | 关 | 开 |\n\n```ts\nimport \'./setup\';\n```\n\n`noUncheckedSideEffectImports` 打开时，`import \'./setup\'` 必须真能解析到一个模块。解析失败会报错，而不是被当成一句可以忽略的副作用导入。\n\n## 高级\n\n下面几项在仓库变大、或要发布 npm 包时才用到。日常页面先用不上。你只改一个应用里的函数时，不必自己加。\n\n### Project References 和 composite\n\nProject References（**≥3.0**）把每个包分成自己的 `tsconfig`，再用 `references` 串起来。被引用的项目要打开 `composite`。\n\n```json\n{\n  "compilerOptions": {\n    "composite": true,\n    "noEmit": true\n  },\n  "references": [{ "path": "./packages/foo" }]\n}\n```\n\n`tsc` 会先看 `./packages/foo` 那一份配置，再检查当前工程。`composite` 要求这个项目的输入文件和产出边界是明确的，这样别的项目才能引用它的检查结果。\n\n### incremental\n\n`incremental` 把上一次检查的信息写进 `.tsbuildinfo`。下一次只重查有变化的部分。`tsBuildInfoFile` 用来指定这个文件放在哪。\n\n```json\n{\n  "compilerOptions": {\n    "incremental": true,\n    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.tsbuildinfo"\n  }\n}\n```\n\n缓存和源码对得上时，重复检查会少做工作。删掉缓存文件之后，下一次会做全量检查。`composite` 打开时，增量信息也会按项目保存。\n\n### tsc -b 和打包器各做各的\n\n`tsc -b` 是 build mode，按 `references` 的顺序检查多个项目。打包器负责把 JavaScript 交出去。两条命令回答两个问题。\n\n```bash\ntsc --noEmit\ntsc -b --noEmit\n```\n\n第一行检查当前这份配置，不写 JavaScript。第二行按引用关系做检查。**≥7.0** 的原生 `tsc` 还可以加 `--checkers` 和 `--builders`，那是并行旗标，见 [6.0 与 7.0](./05-ts-6-and-7.md)。\n\nVite、esbuild、Oxc、swc 默认不做这份完整检查。打包通过，只说明产物能生成。类型对不对，看 `tsc`。\n\n### 发给 Node 的库用 nodenext\n\n要发布到 npm、让 Node 按 `package.json` 的 `exports` 加载时，用 `NodeNext`。Vite 应用的 `bundler` 和 `types: ["vite/client"]` 不要抄进这种包。\n\n```json\n{\n  "compilerOptions": {\n    "module": "NodeNext",\n    "moduleResolution": "NodeNext",\n    "lib": ["ESNext"],\n    "types": ["node"],\n    "strict": true,\n    "noEmit": true\n  }\n}\n```\n\n`module: nodenext` 从 **4.7** 起按 Node 的 ESM/CJS 规则解析。纯 Node 包的 `lib` 里不放 `DOM`。\n\n### 旧的 export = 导入\n\n老的 CJS 声明有时写成 `export =`。在 `nodenext` 或 `bundler` 下，Node 内置模块直接用现在的 ESM 写法。`esModuleInterop` 是给旧声明准备的互操作开关。\n\n```ts\nimport fs from \'node:fs\';\n\nexport function read(path: string) {\n  return fs.readFileSync(path, \'utf8\');\n}\n```\n\n`node:fs` 按 ESM 导入。你会在旧教程里看见 `import fs = require(\'fs\')`，那是上一套模块格式的写法。\n\n## 看完你应该能\n\n- 写一份带 `strict` 和 `noEmit` 的 `tsconfig`，并说明 `tsc` 不会因此生成 `.js`。\n- 把 `moduleResolution` 设为 `bundler`，把 React 的 `jsx` 设为 `react-jsx`。\n- 说出 `strict` 会打开 `strictNullChecks`、`noImplicitAny`、`useUnknownInCatchVariables`。\n- 把只作类型用的名字改成 `import type`。\n- 给 `@/*` 写一条以 `./src/*` 开头的 `paths`，并记得 Vite 的 `resolve.alias` 也要改。\n- 说明 `erasableSyntaxOnly` 打开时，`enum` 会被拒绝。\n- 说明 `tsc -b` 负责按工程检查，Vite 负责把页面交出去。\n',ue='# 4. 本仓库的 TypeScript\n\n根 `package.json` 把 TypeScript 锁在 **`typescript: ~6.0.3`**，并用 `pnpm.overrides` 把整份工作区也锁在这一支。`@packages/openapi` 的 `devDependencies` 同样是 `~6.0.3`。这仍是 JavaScript 版的 `tsc`，带 `import \'typescript\'`。7.x 是 Go 原生编译器，稳定版还没有这套接口，`@hey-api/openapi-ts` 用不上，所以不升。\n\n共享配置在 `packages/ts-config/`。下面按文件里真实写着的项来说。含义见 [编译选项与工程](./03-compiler-and-project.md)。6 和 7 的差别见 [6.0 与 7.0](./05-ts-6-and-7.md)。\n\n## 入门\n\n### 版本写在两处，覆盖写在根上\n\n安装之后得到的是 6.0.3 这一支，不是 7 的原生二进制。\n\n```json\n{\n  "devDependencies": {\n    "typescript": "~6.0.3"\n  },\n  "pnpm": {\n    "overrides": {\n      "typescript": "~6.0.3"\n    }\n  }\n}\n```\n\n`~6.0.3` 只允许 6.0 的补丁号往上走。`overrides` 让工作区里别的包也用这一支。\n\n### 共享包按场景拆成四份 json\n\n`@packages/ts-config` 的 `exports` 把入口指到不同文件。应用用 `extends` 接上，再补自己的 `paths` 和 `include`。\n\n| 入口 | 文件 | 给谁用 |\n| --- | --- | --- |\n| `@packages/ts-config` 和 `@packages/ts-config/frontend` | `tsconfig.frontend.json` | Vite / React 应用 |\n| `@packages/ts-config/base` | `tsconfig.base.json` | 只作另外三份的父配置 |\n| `@packages/ts-config/backend` | `tsconfig.backend.json` | Deno / Fetch 后端 |\n| `@packages/ts-config/backend-node` | `tsconfig.backend-node.json` | 纯 Node |\n| `@packages/ts-config/common` | `common.d.ts` | 全局类型，不是编译选项 |\n\n`tsconfig.base.json` 不含 `lib`、`types`、`jsx`。应用不要直接 `extends` 这一份。包说明写在 `packages/ts-config/README.md`。\n\n### 前端应用这样接上\n\nblog、login、admin、agent、skill、resume、utils 的 `tsconfig.json` 都继承前端这份，并写上自己的 `@/*`。\n\n```json\n{\n  "extends": "@packages/ts-config",\n  "compilerOptions": {\n    "paths": {\n      "@/*": ["./src/*"]\n    }\n  },\n  "include": ["src", "vite.config.ts", "types.d.ts"]\n}\n```\n\n检查规则用仓库统一的那份。`@/*` 只在这个应用里指向它自己的 `src`。`vite.config.ts` 和 `types.d.ts` 也纳入检查。\n\n## 初级\n\n`tsconfig.base.json` 里每一项都是显式写上的。你写页面时按这些值来。\n\n### target 和 module 都是 ESNext\n\n源码按当前的 ESM 写 `import` / `export`。Vite 打包时还会再降一层，blog 的 `build.target` 是 `es2015`，那是打包器的事。\n\n```json\n{\n  "compilerOptions": {\n    "target": "ESNext",\n    "module": "ESNext"\n  }\n}\n```\n\n`module` 和 `target` 都写在 base 里。前端、Deno 后端跟着这份走。纯 Node 那一份会把 `module` 改成 `NodeNext`。\n\n### moduleResolution 是 bundler\n\n`import` 按打包器的方式找文件。这是 **≥5.0** 的选项。\n\n```json\n{\n  "compilerOptions": {\n    "moduleResolution": "bundler"\n  }\n}\n```\n\n`tsconfig.backend-node.json` 把它改成 `NodeNext`，和那里的 `module` 成对。Vite 应用保持 `bundler`。\n\n### allowImportingTsExtensions 打开\n\n源码里可以写 `import \'./a.ts\'`。base 同时开着 `noEmit`，所以这项成立。\n\n```ts\nimport { hello } from \'./hello.ts\';\n```\n\n后端的 Deno 文件用这种带扩展名的导入。前端组件多用无扩展名的路径，两种在 `bundler` 下都可以检查。\n\n### verbatimModuleSyntax 打开\n\n类型必须 `import type`。只在类型位置出现的名字，擦掉之后不会留下运行时导入。\n\n```ts\nimport type { Props } from \'./card\';\n\nfunction show(props: Props) {\n  return props.title;\n}\n```\n\n生成出来的 SDK 类型也按这个写。从 `@packages/openapi` 拿类型时，类型专用入口用 `import type`。\n\n### erasableSyntaxOnly 打开\n\n不要写 `enum`、`namespace`、构造函数参数属性。这项从 **≥5.8** 开始有。状态用字面量联合。\n\n```ts\ntype Status = \'on\' | \'off\';\n```\n\n类的字段写在类体里。`constructor(public name: string)` 这种参数属性过不了检查。\n\n### noEmit 打开\n\n`tsc` 只检查，不写 JavaScript。页面由 Vite 交出去。\n\n```json\n{\n  "compilerOptions": {\n    "noEmit": true\n  }\n}\n```\n\n应用的 `typecheck` 脚本是 `tsc -b --noEmit`。`noEmit` 已经在配置里，脚本上再写一次 `--noEmit`，是把「不要产出」写在命令上。\n\n### strict 打开\n\n`null`、漏写的类型、对不上的函数参数都会报错。6/7 的默认也是 `true`，这里仍然写出来。\n\n```ts\ntype Props = { title: string };\n\nfunction Card(props: Props) {\n  return props.title;\n}\n```\n\n调用 `Card` 时少了 `title` 就会报错。组件的 props 用 `type` 或 `interface` 写在参数上，不必包一层 `React.FC`。\n\n### noUncheckedSideEffectImports 打开\n\n只有副作用的导入必须真能解析到一个模块。\n\n```ts\nimport \'./setup\';\n```\n\n路径写错会在检查期报错。6 的默认也是开，base 里仍然写了 `true`。\n\n### skipLibCheck 打开\n\n不深挖依赖声明文件内部的错误。你自己的 `src` 照常检查。\n\n```json\n{\n  "compilerOptions": {\n    "skipLibCheck": true\n  }\n}\n```\n\n依赖之间的 `.d.ts` 偶尔互相不兼容。这项让那些错误留在依赖里。\n\n### useDefineForClassFields 和 moduleDetection\n\n`useDefineForClassFields: true` 时，类字段用「定义字段」的语义，和现代 JavaScript 一致。`moduleDetection: "force"` 时，每个文件都当成模块，哪怕它还没有 `import` 或 `export`。\n\n```json\n{\n  "compilerOptions": {\n    "useDefineForClassFields": true,\n    "moduleDetection": "force"\n  }\n}\n```\n\n文件被当成模块之后，顶层的 `var` 不会泄漏成全局变量。\n\n### 未使用的局部变量不是错误\n\n`noUnusedLocals` 和 `noUnusedParameters` 都写成 `false`。没用到的参数和局部变量，检查不会因此失败。\n\n```json\n{\n  "compilerOptions": {\n    "noUnusedLocals": false,\n    "noUnusedParameters": false\n  }\n}\n```\n\n这两项是显式关掉的。想靠检查清掉未使用的名字时，再改成 `true`，然后跑 `pnpm typecheck` 看哪些文件要补。\n\n### switch 不允许漏掉 break\n\n`noFallthroughCasesInSwitch: true`。一个 `case` 如果还会落到下一个 `case`，必须写明。\n\n```ts\nfunction text(status: \'on\' | \'off\') {\n  switch (status) {\n    case \'on\':\n      return \'开\';\n    case \'off\':\n      return \'关\';\n  }\n}\n```\n\n每个分支都 `return`，不会落到下一个。中间故意继续执行时，要在那个 `case` 末尾加上注释 `// falls through`，检查才放行。\n\n### 增量信息的路径写了，incremental 没写\n\nbase 把缓存文件的位置定在 `./node_modules/.tmp/tsconfig.app.tsbuildinfo`。json 里没有 `"incremental"`，也没有 `"composite"`。\n\n```json\n{\n  "compilerOptions": {\n    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo"\n  }\n}\n```\n\n这是缓存文件该放的路径。日常改类型时，你仍然跑 `pnpm typecheck`，不必自己去碰这个文件。\n\n## 中级\n\n### 前端再加 lib、types 和 jsx\n\n`tsconfig.frontend.json` 继承 base，补上浏览器需要的三项。\n\n```json\n{\n  "extends": "./tsconfig.base.json",\n  "compilerOptions": {\n    "lib": ["ESNext", "DOM"],\n    "types": ["vite/client"],\n    "jsx": "react-jsx"\n  }\n}\n```\n\n`lib` 里有 `DOM`，`document` 才有类型。`types` 只有 `vite/client`，`import.meta.env` 用 Vite 那套全局类型。`jsx` 是 `react-jsx`，组件文件不必 `import React`。\n\n### Deno 后端把全局类型清空\n\n`backend/api-server` 和 `backend/bot-server` 继承 `@packages/ts-config/backend`。\n\n```json\n{\n  "extends": "./tsconfig.base.json",\n  "compilerOptions": {\n    "lib": ["ESNext", "DOM"],\n    "types": []\n  }\n}\n```\n\n`types: []` 避免把 Node 的全局类型灌进来。`Request` 和 `Response` 来自 `DOM` 这套 lib。这两个包的 `include` 是 `src/**/*.ts` 和 `src/**/*.d.ts`。\n\n### 纯 Node 改用 NodeNext\n\n`packages/micro-app-cli` 继承 `@packages/ts-config/backend-node`，并允许检查 `.mjs`。\n\n```json\n{\n  "extends": "./tsconfig.base.json",\n  "compilerOptions": {\n    "lib": ["ESNext"],\n    "types": ["node"],\n    "module": "NodeNext",\n    "moduleResolution": "NodeNext"\n  }\n}\n```\n\n`lib` 里没有 `DOM`。`types` 是 `node`。这个包自己的 `tsconfig` 又写了 `allowJs: true`、`checkJs: false`，`include` 是 `src/**/*.mjs` 和 `bin/**/*.mjs`。\n\n### 仓库根的 tsconfig 只覆盖 scripts\n\n根上的 `tsconfig.json` 也 `extends` 前端这份，然后把模块和类型改成 Node，用来看 `scripts/**/*.js`。\n\n```json\n{\n  "extends": "@packages/ts-config",\n  "compilerOptions": {\n    "allowJs": true,\n    "checkJs": false,\n    "lib": ["ESNext"],\n    "types": ["node"],\n    "module": "NodeNext",\n    "moduleResolution": "NodeNext",\n    "noEmit": true\n  },\n  "include": ["scripts/**/*.js"],\n  "exclude": ["node_modules", "dist"]\n}\n```\n\n`checkJs` 是 `false`，这些脚本不会按 TypeScript 的严格程度逐行报错。`allowJs` 让它们能被放进工程。`main` 应用同样开了 `allowJs: true` 和 `checkJs: false`，并多收了 `public/**/*.js`。\n\n### 别名要改 tsconfig，也要改 Vite\n\n`paths` 的值以 `./` 开头。这些 json 里都没有 `baseUrl`。\n\n```json\n{\n  "compilerOptions": {\n    "paths": { "@/*": ["./src/*"] }\n  }\n}\n```\n\nVite 不读 `paths`。blog 的 `vite.config.ts` 里，`resolve.alias` 是这样两行：\n\n```ts\nalias: {\n  \'@\': path.resolve(__dirname, \'src\'),\n  \'@style-config\': path.resolve(__dirname, \'../../packages/style-config/scss\'),\n}\n```\n\n`@` 和 `paths` 的 `@/*` 指向同一个 `src`。`@style-config` 只在 Vite 里，因为那是 scss 目录，`tsc` 不检查样式路径，所以 `tsconfig` 的 `paths` 里没有它。你新增一个给 TypeScript 用的前缀时，两处都要加，目标都落到同一目录。\n\n### 全局变量在 common.d.ts\n\n各前端应用的 `types.d.ts` 只有一行：`import \'@packages/ts-config/common\'`。`common.d.ts` 用声明合并补上这些名字：\n\n```ts\ninterface ImportMetaEnv {\n  readonly VITE_DEPLOY_TAG?: string;\n  readonly VITE_API_SERVER_BASE?: string;\n}\n```\n\n同一文件里还有 `Window` 上的 `VITE_ARK_API_KEY?`，以及一个全局的 `VITE_ARK_API_KEY: string | undefined`。`ImportMeta.env` 指向 `ImportMetaEnv`。要加一个新的 `VITE_` 变量，改这个 `common.d.ts`，应用的 `types.d.ts` 不用每个都再写一遍。\n\n### 能收窄就收窄\n\n查询结果可能是 `null` 时，先用 `if` 把空值排除。`as` 留在你确实比编译器知道得更多的那一行。\n\n```ts\nfunction textOf(el: HTMLElement | null) {\n  if (!el) return \'\';\n  return el.innerText;\n}\n```\n\n判断过不是 `null` 之后再读 `innerText`。\n\n### 生成的 SDK 用自己的 tsconfig\n\n`@packages/openapi` 不继承 `@packages/ts-config`。它的 `tsconfig.json` 自己写了 `target: ES2022`、`module: ESNext`、`moduleResolution: bundler`、`strict`、`skipLibCheck`、`noEmit`、`lib: ["ES2022", "DOM"]`、`types: ["node"]`。`include` 是 `openapi.config.ts` 和 `gen/**/*.ts`。\n\n```json\n{\n  "compilerOptions": {\n    "target": "ES2022",\n    "moduleResolution": "bundler",\n    "strict": true,\n    "noEmit": true,\n    "types": ["node"]\n  }\n}\n```\n\n这份配置没有 `verbatimModuleSyntax`，也没有 `erasableSyntaxOnly`。生成命令是包里的 `openapi-gen -c ./openapi.config.ts`。仓库根的 `pnpm generate` 会通过 turbo 跑到这个包。调用生成结果时沿着生成的类型写。字段对不上时，回到 `api/*.yaml` 重新生成。\n\n### 检查命令是 pnpm typecheck\n\n在仓库根执行 `pnpm typecheck`。根脚本是：\n\n```json\n{\n  "scripts": {\n    "typecheck": "turbo run typecheck --filter=./apps/* --filter=@packages/openapi"\n  }\n}\n```\n\n它会跑各应用的 `tsc -b --noEmit`，以及 `@packages/openapi` 的 `tsc -p tsconfig.json --noEmit`。过滤条件是 `apps/*` 和这个包。`backend/api-server`、`backend/bot-server` 不在这条命令里。\n\n打包成功只说明 Vite 把 JavaScript 交出去了。类型对不对，看这条命令。blog 的 `build` 会在 `vite build` 之前再跑一次 `tsc -b`。\n\n## 高级\n\n日常页面先用不上这一层。你先不要改版本号，也不要给共享配置加 `baseUrl`。\n\n### 停在 6.0.3 是因为编译器接口\n\n7.0 没有稳定的 `import \'typescript\'`。`@hey-api/openapi-ts` 还要这套接口。7.1 才计划另一套新的 API。官方那种「`typescript` 指向 6、另装一个 7 的 `tsc`」的并存方式，这里不采用。细节见 [6.0 与 7.0](./05-ts-6-and-7.md)。\n\n```json\n{\n  "devDependencies": {\n    "typescript": "~6.0.3"\n  }\n}\n```\n\n根上的 `overrides` 也是 `~6.0.3`。改一行版本号，工作区仍会被覆盖回 6.0 这一支，除非连 `overrides` 一起改。现在不要改。\n\n### paths 已经按「不写 baseUrl」写好\n\n6 把 `baseUrl` 标成弃用，7 会删掉。本仓库的 `paths` 以 `./` 开头，json 里搜不到 `baseUrl`。\n\n```json\n{\n  "compilerOptions": {\n    "paths": { "@/*": ["./src/*"] }\n  }\n}\n```\n\n把 `baseUrl` 加回去，6 里是弃用警告。新别名继续写 `./` 开头的目标。\n\n### 这些 tsconfig 没有 references\n\n各应用的 `typecheck` 写的是 `tsc -b --noEmit`。当前这些 json 里没有 `references`，也没有 `composite`。`-b` 在这里就是各应用自己的检查命令，没有串起一份项目引用图。\n\n```bash\npnpm typecheck\n```\n\n要加 Project References 时，先读 [编译选项与工程](./03-compiler-and-project.md) 里 `composite` 那一节，再改对应的 json。现在的页面开发不用加。\n\n### Deno.serve 的声明在后端的 .d.ts\n\n`backend/api-server/src/deno-globals.d.ts` 和 `backend/bot-server/src/deno-globals.d.ts` 用 `declare namespace Deno` 补了最小运行时。`serve` 有两重载：只传处理函数，或先传 `{ port?, hostname? }` 再传处理函数。\n\n```ts\nDeno.serve(handler);\nDeno.serve({ port }, handler);\n```\n\n`bot-server` 的入口用的是第二种。`api-server` 的入口用的是第一种。`bot-server` 的声明里还有 `Deno.cron` 和 `Deno.env.get`。前端应用的 `lib` 里没有这些名字，在 `apps/` 里写组件时碰不到这份声明。\n\n### 共享配置里没有的开关\n\nbase 和三份场景文件都没有写 `noUncheckedIndexedAccess`、`exactOptionalPropertyTypes`、`jsxImportSource`、`rootDir`、`incremental`。下标读出来的类型按默认，不自动带 `undefined`。可选字段仍按 `strict` 那套，允许用 `undefined` 去赋。JSX 运行时就是 `react-jsx` 的 React。\n\n```json\n{\n  "compilerOptions": {\n    "jsx": "react-jsx",\n    "strict": true\n  }\n}\n```\n\n要打开下标的 `undefined` 检查，在应用自己的 `compilerOptions` 里加 `noUncheckedIndexedAccess`，然后跑 `pnpm typecheck` 看影响面。共享的 base 先保持现在这样。\n\n## 看完你应该能\n\n- 在根 `package.json` 里找到 `typescript: ~6.0.3` 和同样的 `pnpm.overrides`。\n- 指出前端 `extends` 的是 `@packages/ts-config`，它指向 `tsconfig.frontend.json`。\n- 用 `type` 写一个组件的 props，参数上直接读字段。\n- 给 `@/*` 配好以 `./src/*` 开头的 `paths`，并在 Vite 的 `resolve.alias` 里把 `@` 指到同一个 `src`。\n- 在仓库根跑 `pnpm typecheck`，知道它会走到各应用的 `tsc -b --noEmit` 和 openapi 的 `tsc -p`。\n- 说出 `enum` 会被 `erasableSyntaxOnly` 拒绝，配置里不写 `baseUrl`。\n',de='# 5. TypeScript 6.0 与 7.0\n\n**6.0（2026-03）** 仍是 JavaScript 实现的编译器。这一版用来改默认值、扔掉旧选项。类型系统和 5.9 仍是同源的。\n\n**7.0（2026-07）** 是同一套类型逻辑的 Go 原生移植。预览包曾经叫 `@typescript/native-preview`。7 不是一套新的类型语法。能干净通过 6.0、并且打开 `stableTypeOrdering`、又不设置 `ignoreDeprecations` 的代码，到 7.0 里应按同样的结果通过。\n\n本仓库停在 `~6.0.3`。根 `package.json` 的 `devDependencies` 和 `pnpm.overrides` 都是这一支，`@packages/openapi` 也是。原因见 [和本仓库](./04-this-repo.md)：稳定版还没有 `import \'typescript\'`，`@hey-api/openapi-ts` 用不上。\n\n## 入门\n\n### 6 改假定，7 改谁来跑\n\n6 改的是「没写某个选项时，编译器替你假定什么」。7 改的是「谁来跑这个检查」：从 Node 里的 JavaScript，换成 Go 写的原生程序。\n\n```json\n{\n  "devDependencies": {\n    "typescript": "~6.0.3"\n  }\n}\n```\n\n工作区里的 `tsc` 还是 `node` 跑的 JavaScript 编译器，带编译器接口。联合、泛型、`satisfies` 在 6 和 7 是同一套，见 [类型系统](./02-type-system.md)。\n\n### 类型写法不用为 7 重学\n\n能在 6.0.3 上通过的类型，按 7 的目标也应该通过。你要改的是配置和依赖，不是把 `string | number` 换成别的语法。\n\n```ts\ntype Id = string | number;\n\nfunction label(id: Id) {\n  if (typeof id === \'string\') return id.toUpperCase();\n  return String(id);\n}\n```\n\n这段在 6 和 7 里表示同一件事。版本差在默认值和编译器程序，不在 `typeof` 收窄。\n\n### 默认值对照表在时间线里\n\n6/7 没写在 json 里的选项，按 [版本时间线](./01-version-timeline.md) 那张默认值表。下面几节把日常会撞上的几项拆开。\n\n```json\n{\n  "compilerOptions": {\n    "strict": true,\n    "module": "ESNext",\n    "moduleResolution": "bundler"\n  }\n}\n```\n\n写出来是为了读配置的人能看见。6 的默认已经是 `strict: true` 和 `module: esnext`。本仓库的共享配置把它们又写了一遍，见 [和本仓库](./04-this-repo.md)。\n\n## 初级\n\n### strict 默认打开\n\n`strict` 在 6/7 默认 `true`。5.x 里靠「没写就等于 false」放过的 `null`，现在会报错。子开关见 [编译选项与工程](./03-compiler-and-project.md)。\n\n```ts\nfunction len(text: string) {\n  return text.length;\n}\n```\n\n`len(null)` 在 6 的默认检查里会失败。允许空就写成 `string | null`，再在函数里判断。\n\n### types 默认是空数组\n\n全局类型不再从 `node_modules/@types` 自动灌进来。旧行为要写 `"types": ["*"]`。本仓库的前端写的是 Vite 那一个。\n\n```json\n{\n  "compilerOptions": {\n    "types": ["vite/client"]\n  }\n}\n```\n\n这行在 `packages/ts-config/tsconfig.frontend.json`。不写的话，6 不会替你把 `@types` 全收进来，`import.meta.env` 上 Vite 的名字会缺类型。\n\n### rootDir 默认是配置所在目录\n\n`rootDir` 默认变成 tsconfig 所在的目录 `./`。5.x 会去推断所有输入文件的公共根。\n\n```json\n{\n  "compilerOptions": {\n    "rootDir": "./src"\n  }\n}\n```\n\n源码都在 `src/`、旁边还有脚本时，写成 `"./src"`，那些脚本才不会被算进同一棵源码树。本仓库的共享 json 没有写 `rootDir`，各应用用 `include` 圈文件。\n\n### module 和 target 的默认变新了\n\n`module` 的默认成了 `esnext`，不再经常被推断成 `commonjs`。`target` 默认是当前稳定的 ES，也就是紧挨着 `esnext` 的那一档，例如 ES2025。\n\n```json\n{\n  "compilerOptions": {\n    "module": "ESNext",\n    "target": "ESNext"\n  }\n}\n```\n\n本仓库的 base 把两项都写成 `ESNext`。Vite 打包时还会再降一层，那是 `vite.config.ts` 里的 `build.target`，和 `tsc` 的 `target` 各管各的。\n\n### 副作用导入默认要能解析\n\n`noUncheckedSideEffectImports` 在 6/7 默认打开。`import \'./setup\'` 必须真能解析到一个模块。\n\n```ts\nimport \'./setup\';\n```\n\n路径写错会报错。本仓库的 base 里写了 `true`，和 6 的默认一致。\n\n### baseUrl 被弃用\n\n6 弃用 `baseUrl`，7 删除它。`paths` 的目标以 `./` 开头，相对这份 tsconfig 所在的目录。\n\n```json\n{\n  "compilerOptions": {\n    "paths": { "@/*": ["./src/*"] }\n  }\n}\n```\n\n本仓库的应用 tsconfig 已经是这种写法，json 里没有 `baseUrl`。把 `baseUrl` 加回去，6 里是弃用警告。\n\n### libReplacement 默认关掉\n\n`libReplacement` 在 6 起默认关，7 继承。它管的是「用另一份声明换掉内置 lib」。关掉之后，用的就是 `lib` 指定的那一套。\n\n```json\n{\n  "compilerOptions": {\n    "lib": ["ESNext", "DOM"],\n    "libReplacement": false\n  }\n}\n```\n\n本仓库没写 `libReplacement`，所以跟着默认：关。前端的 `lib` 仍是 `ESNext` 和 `DOM`。\n\n### stableTypeOrdering 默认打开\n\n`stableTypeOrdering` 让同一处类型打印出来的成员顺序保持稳定。6 默认打开。7 不能关掉它。\n\n```json\n{\n  "compilerOptions": {\n    "stableTypeOrdering": true\n  }\n}\n```\n\n普通业务代码不用为它改写法。有脚本在比较错误信息里的类型文本时，先在 6 里打开它看一遍，再考虑 7。\n\n### ignoreDeprecations 只是把警告藏起来\n\n`"ignoreDeprecations": "6.0"` 会压住 6 里的弃用警告。这些选项在 **7.0 会变成硬错误**。\n\n```json\n{\n  "compilerOptions": {\n    "ignoreDeprecations": "6.0"\n  }\n}\n```\n\n警告消失，不表示已经可以升 7。要删掉这行，让警告重新出现，再逐条改掉对应选项。本仓库的 tsconfig 里没有这一项。\n\n## 中级\n\n### 升 7 之前先在 6 里清完\n\n顺序是固定的：先到 6，把警告清完，确认没设 `ignoreDeprecations`，并让 `stableTypeOrdering` 保持打开。7 会把 6 弃用的 compiler flag 变成错误。\n\n```json\n{\n  "compilerOptions": {\n    "strict": true,\n    "types": ["vite/client"],\n    "paths": { "@/*": ["./src/*"] }\n  }\n}\n```\n\n语言知识点不用重学。要改的是配置：显式写出 `strict`，把用到的全局 `@types` 列进 `types`，删掉 `baseUrl`，让 `paths` 以 `./` 开头。源码在子目录、又会被旁边的文件带进来时，再写 `"rootDir": "./src"`。\n\n### 打开旧配置时按这个顺序看\n\n每一条都对应 6 的一个默认或一项弃用。改完再跑检查。\n\n- 有 `"ignoreDeprecations": "6.0"` 就先删掉，让警告重新出现，再逐条改掉对应选项。\n- 有 `baseUrl` 就删掉，把 `paths` 改成以 `./` 开头。本仓库已经是这样。\n- `types` 没写时，6 会当成 `[]`。前端写上 `vite/client`。Node 脚本写上 `node`。\n- `strict` 没写时，6 会当成 `true`。新的红线在 6 里改完，再考虑 7。\n- `module` 没写时，6 会当成 `esnext`。还在用 `require()` 的文件要单独配，不能靠旧的推断。\n\n`"types": ["*"]` 能恢复「收全部 `@types`」的旧行为。只在你确定需要全部全局类型时再写。本仓库的前端只列 `vite/client`，Node 那一份只列 `node`，Deno 后端写的是 `[]`。\n\n### 编译器接口是不升 7 的原因\n\n`import \'typescript\'` 能拿到程序接口：读配置、建程序、拿诊断。6.0.3 有这套接口。7.0 的稳定版还没有。7.1 才计划另一套新 API，和现在不是同一个。\n\n```ts\nimport ts from \'typescript\';\n\nconst source = ts.createSourceFile(\'a.ts\', \'export const n = 1;\', ts.ScriptTarget.Latest, true);\n```\n\n这段依赖 JavaScript 版的 `typescript` 包。`@hey-api/openapi-ts` 用的就是这种接口，所以本仓库不把 `typescript` 换成 7。生成命令本身在 `@packages/openapi` 里是 `openapi-gen`，类型检查仍吃这份 `~6.0.3`。\n\n### 官方的两份并存，本仓库不用\n\n有的仓库升 7 是为了速度，可是工具还要 6 的 JavaScript API。官方的过渡是把两份装在一起。\n\n```json\n{\n  "devDependencies": {\n    "@typescript/native": "npm:typescript@^7.0.2",\n    "typescript": "npm:@typescript/typescript6@^6.0.2"\n  }\n}\n```\n\n`@typescript/native` 提供 7 的原生 `tsc`。名为 `typescript` 的包实际装的是 6，让 `import \'typescript\'` 和 `tsc6` 仍指向 JavaScript 编译器。\n\n本仓库不这么装。`typescript` 这个名字就指向 `~6.0.3`，根上的 `pnpm.overrides` 也锁着同一支。Oxlint 负责 JS/TS 的 lint，这里不跑 typescript-eslint 的 type-aware 规则。即便如此，生成 SDK 的工具仍要编译器接口，版本就停在 6。\n\n### 不要执行升到 7 的安装\n\n装 7 的命令是 `pnpm add -D typescript@^7`。那样做之后，工作区里的 `tsc` 会变成原生可执行文件，不再是 `node tsc.js`。\n\n```json\n{\n  "pnpm": {\n    "overrides": {\n      "typescript": "~6.0.3"\n    }\n  }\n}\n```\n\n只改 `devDependencies` 的一行，还会被 `overrides` 拉回 6.0 这一支。两处一起改，才会真的升到 7。现在不要改。编辑器方面，VS Code 有 TS 7 专用扩展，以各编辑器自己的文档为准。\n\n### 和模块相关、6 之前就已经有的选项\n\n这些不是 6 新造的语法，但升到 6 时容易和默认的 `module: esnext` 抄混。版本起点记在 [版本时间线](./01-version-timeline.md)。\n\n| 选项 | 版本 | 在 6/7 里意味着 |\n| --- | --- | --- |\n| `moduleResolution: bundler` | **≥5.0** | Vite 应用用这个。本仓库的 base 就是它 |\n| `verbatimModuleSyntax` | **≥5.0** | 类型导入必须 `import type`。base 已打开 |\n| `erasableSyntaxOnly` | **≥5.8** | 拒绝 `enum`。base 已打开 |\n| `module: nodenext` | 4.7+ | 纯 Node 包用。`tsconfig.backend-node.json` 写成了 `NodeNext` |\n\nVite 应用继续用 `bundler`。发给 Node 的库用 `NodeNext`。两套不要抄混。\n\n## 高级\n\n日常页面先用不上。7 快在实现，不在语法。你写组件时不用记这些旗标，也不用在依赖里装两份 TypeScript。\n\n### 速度大约是 8 到 12 倍\n\n官方在 vscode、sentry 那类仓库上，全量 `tsc` 大约是 **8–12 倍**。内存往往略降。编辑器从打开文件到第一条红线，也会快一个数量级。\n\n```bash\ntsc --noEmit\n```\n\n这条命令在 7 里仍是只检查、不写 JavaScript。变的是完成它所花的时间。解析、检查、产出可以并行。`--watch` 换了文件监视（Parcel watcher 的 Go 移植），大的 `node_modules` 上更省。\n\n### 三个并行旗标\n\n默认已经有并行。`--checkers` 的默认是 **4**。不必第一天就改。\n\n| 旗标 | 作用 | 注意 |\n| --- | --- | --- |\n| `--checkers N` | 类型检查 worker，默认 **4** | 加大会变快，也更吃内存 |\n| `--builders N` | `tsc --build` 同时建几个 project | 会被工程依赖卡住；和 checkers **相乘** |\n| `--singleThreaded` | 全部改成单线程 | 用来对比 6、调试，或在小机器的 CI 上限制核数 |\n\n```bash\ntsc --checkers 4 --builders 4\n```\n\n4 个检查 worker，再乘上 4 路项目构建，笔记本和小的 CI 不要这样开。本仓库还在 6，这些旗标现在用不上。\n\n### tsc -b 和打包仍然是两条线\n\n速度变了，命令的分工没变。`tsc --noEmit` 仍然只检查。`tsc -b` 仍然按 build mode 走。7 多了上面的并行旗标，名字本身还在。\n\n```bash\npnpm typecheck\n```\n\n仓库根的这条命令会跑各应用的 `tsc -b --noEmit`，以及 `@packages/openapi` 的 `tsc -p tsconfig.json --noEmit`。应用的 tsconfig 里没有 `references`。换成 7 的 `tsc` 之后，这条脚本的分工不变：它仍不代替 Vite。\n\n### 打包器不做这份检查\n\nesbuild、Oxc、swc 做的是转译和打包，默认不做完整的类型检查。7 仍然是会完整检查的 `tsc`，只是实现从 JavaScript 换成了 Go。\n\n```json\n{\n  "scripts": {\n    "typecheck": "turbo run typecheck --filter=./apps/* --filter=@packages/openapi"\n  }\n}\n```\n\nVite 8 的生产构建照样用 Oxc/Rolldown 产出 JavaScript。`pnpm typecheck` 仍应跑 `tsc`，不论那份 `tsc` 是 5、6 还是 7。打包通过，不能代替类型检查。\n\n### 编辑器走 LSP\n\n7 的编辑器集成走语言服务器，而不是在编辑器进程里跑一份 JavaScript 编译器。检查结果要对齐 6.0，并且遵守 `stableTypeOrdering`。\n\n```json\n{\n  "compilerOptions": {\n    "stableTypeOrdering": true\n  }\n}\n```\n\n同一段错误里，类型成员的打印顺序在 7 里是稳定的，而且不能关。你对照 6 和 7 的诊断文本时，先在 6 里打开这项。\n\n## 看完你应该能\n\n- 用一句话说清：6 改默认值，7 把同一套检查换成 Go 实现。\n- 列出升到 6 时要核对的几件：`strict`、`types`、`module`、`baseUrl`、`ignoreDeprecations`。\n- 说明 `"ignoreDeprecations": "6.0"` 只是暂时压警告，这些选项在 7 里会变成错误。\n- 读懂「`typescript` 指向 6、另装 7」那段依赖，并说明本仓库为什么保持 `~6.0.3` 单份安装。\n- 说出页面打包和 `pnpm typecheck` 是两条线，打包器不代替 `tsc`。\n',fe="# TypeScript\n\n给会一点 JavaScript 的人补类型和编译选项。本仓库的 `tsc` 是 **`typescript: ~6.0.3`**（JavaScript 编译器，带编译器接口）。7.x 是 Go 原生编译器，稳定版还没有 `import 'typescript'` 这套接口，`@hey-api/openapi-ts` 用不上，所以先不升。\n\n官方：[typescriptlang.org](https://www.typescriptlang.org/) · [7.0 公告](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) · [6.0 公告](https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/)\n\n## 怎么读\n\n| 顺序 | 文档 | 这一章真正要会的 |\n| --- | --- | --- |\n| 1 | [版本时间线](./01-version-timeline.md) | 某个写法从哪一版开始，而不是背完整张表 |\n| 2 | [类型系统](./02-type-system.md) | 从参数类型写到 `satisfies`、映射类型和工具类型 |\n| 3 | [编译选项与工程](./03-compiler-and-project.md) | `strict`、`bundler`、`verbatimModuleSyntax`、工程怎么拆 |\n| 4 | [和本仓库](./04-this-repo.md) | 这份仓库已经打开了哪些开关 |\n| 5 | [6.0 与 7.0](./05-ts-6-and-7.md) | 6 改默认值，7 换编译器实现 |\n\n下面四层按「先能写、再能配、最后才谈升级」排。每一层都列出要会的点，并指到对应的章。\n\n## 入门\n\n这一层结束时，你能给函数加上类型，并说清类型不会出现在浏览器里。\n\n类型在检查的时候起作用。打包进浏览器的仍是 JavaScript。`interface` 不会变成运行时的校验。用户提交的 JSON 要拦截，那是校验库的事，不是 `tsc` 的事。\n\n```ts\nfunction hi(name: string) {\n  return 'hi ' + name;\n}\n\nhi('Ada');\n```\n\n`hi('Ada')` 得到 `hi Ada`。`name` 换成数字，编辑器标红，这行到不了浏览器。\n\n先记住这几件，细节都在 [类型系统](./02-type-system.md) 的入门和初级：\n\n- 参数和返回值可以写上 `string`、`number`、`boolean`。\n- `string | null` 表示「字符串或者空」。`strict` 打开之后，单独的 `string` 不能放 `null`。6 和 7 里 `strict` 默认就是 true。\n- `any` 会把检查关掉。一时不知道类型，先写 `unknown`，确认过再用。\n- 数组写成 `number[]`。固定两位写成元组 `[string, number]`。\n\n本仓库锁的是 `~6.0.3`。看 [版本时间线](./01-version-timeline.md) 时，先找到 **6.0** 那一行，确认我们用的是仍带编译器接口的 JavaScript 版 `tsc`。表里 1.0 到 5.9 的每一行，是查「这个写法从哪一版才有」，不是现在要背的清单。\n\n## 初级\n\n这一层结束时，你能写每天都会碰到的类型，并知道两个会改变报错的开关。\n\n去 [类型系统](./02-type-system.md) 的初级和中级，按这个顺序看：\n\n1. 联合类型 `string | number`，用 `typeof`、`in`、相等比较把范围变小。\n2. 可辨识联合：几种形状共用一个 `type` 字段，判断过 `'click'` 之后才能读 `x`。\n3. 可选字段 `name?`。字段可以不写，读出来仍可能是 `undefined`。\n4. `interface` 适合描述对象，也可以分几次声明再合并。联合和元组更适合写成 `type`。\n5. 函数的可选参数、默认值、剩余参数。可选参数是「可以不传」，默认值是「不传就用这个数」，两件不是同一件事。\n6. 泛型是先留一个空位。`function first<T>(xs: T[]): T | undefined` 让调用处决定 `T`。\n7. `keyof`、`typeof`、索引访问，用来从已有的值反推类型，不必再手写一遍。\n\n去 [编译选项与工程](./03-compiler-and-project.md) 的初级，记住两个开关：\n\n- `strict` 在 **6/7 默认 true**。它打开 `strictNullChecks`、`noImplicitAny` 这一组。\n- Vite 应用把 `moduleResolution` 设成 `bundler`（**≥5.0**）。它按打包器的方式解析 `import`。\n\n最短路径就这四步：打开 `strict` → 会写联合和收窄 → 知道泛型是空位 → 配置里用 `bundler`，并且不要写 `enum`。\n\n最常见的一个错：一报错就标成 `any`。红线没了，这段代码的补全也没了。\n\n## 中级\n\n这一层结束时，你能把类型和本仓库的配置接上：改别名、改 `tsconfig`、读生成出来的 SDK。\n\n去 [和本仓库](./04-this-repo.md)。共享配置在 `packages/ts-config/`。根 `package.json` 和 `@packages/openapi` 都锁着 `typescript: ~6.0.3`。\n\n改路径别名时要改两处，只改一处会在编辑器或打包里对不上：\n\n- `tsconfig` 的 `paths`，值以 `./` 开头。\n- `vite.config.ts` 的 `resolve.alias`。\n\n不再写 `baseUrl`。6 把它标成弃用，7 会直接删掉。\n\n去 [编译选项与工程](./03-compiler-and-project.md) 的中级，对着真实配置认这些项：\n\n| 选项 | 本仓库里它在干什么 |\n| --- | --- |\n| `verbatimModuleSyntax`（**≥5.0**） | 类型要用 `import type`，避免被当成运行时导入 |\n| `erasableSyntaxOnly`（**≥5.8**） | 禁止 `enum`、`namespace`、参数属性。这些会在运行时留下代码 |\n| `noEmit` | `tsc` 只检查，不生成 JavaScript。产物交给 Vite |\n| `jsx: react-jsx` | React 17 之后的新运行时，不必再手写 `import React` |\n| `skipLibCheck` | 不深究依赖里 `.d.ts` 的内部错误，检查更快 |\n| `isolatedModules` | 每个文件能单独编译，和 Vite 这种按文件转换的工具一致 |\n\n检查命令是仓库根的 `pnpm typecheck`。它会跑各应用的 `tsc -b --noEmit`。\n\n类型写到配置表、路由名这种「写代码时就定死」的值时，用 `as const satisfies`。`satisfies`（**≥4.9**）负责检查形状，`as const` 负责把 `'home'` 这种具体字符串留下来。不要写成 `as SomeType`，那会把窄类型拓宽，写错字段名也可能被按过去。\n\n从已有函数反推类型，先用标准库：`Partial`、`Required`、`Pick`、`Omit`、`Record`、`ReturnType`、`Parameters`、`Awaited`（**≥4.5**）。自己写 `infer` 之前，先看这些有没有同名的。\n\n什么时候沿这层往下读：改配置、加路径别名、升级依赖之前。什么时候不必：给一个已经写好的函数补一个 `number` 参数。那种改动读完类型系统的初级就可以动手。\n\n## 高级\n\n这一层结束时，你能判断要不要升 7，并认得读库类型时才会出现的写法。日常页面可以晚一点用，但这些点在 [6.0 与 7.0](./05-ts-6-and-7.md) 和 [类型系统](./02-type-system.md) 的高级里是讲完的，不是省略。\n\n6（2026-03）仍是 JavaScript 编译器，改的是默认值和弃用项。7（2026-07）是 Go 原生编译器，检查结果对齐 6，速度大约是全量 `tsc` 的数倍。7.0 没有稳定的 `import 'typescript'`。需要编译器接口的工具（例如 `@hey-api/openapi-ts`）还要和 6 并存。本仓库用 Oxlint 做检查，并且生成 SDK 要直接使用 6.0.3，所以不升。\n\n升 7 之前要先在 6 里清掉弃用选项。`ignoreDeprecations` 压住的警告，到 7 会变成硬错误。`baseUrl` 就是其中一件。\n\n读库类型或写很通用的函数时，才会碰到这些，都在类型系统那一章：\n\n- 条件类型 `T extends U ? A : B`，以及 `infer` 把一块类型抽出来。\n- 映射类型 `{ [K in keyof T]: ... }`，以及用 `as` 做 key remapping。\n- 模板字面量类型，把 `'click'` 变成 `'onClick'`。\n- `const` 类型参数（**≥5.0**），让传入的字面量保持窄类型。\n- `.d.ts`、`declare module`、给已有模块增补字段。\n- 非空断言 `!`。它是在向编译器保证「这里不是空」。真是空的时候，运行时会抛。能用 `if` 判断掉，就不要写。\n\n写页面不用记 `--checkers`，也不用在依赖里装两份 TypeScript。要查某个写法从哪一版开始，打开时间线，不要靠猜。\n\n## 看完你应该能\n\n- 指出本仓库的 `tsc` 是 `typescript: ~6.0.3`，并说出先不升 7 的原因。\n- 给函数参数加上类型，并说明传入错误类型会在检查期报错。\n- 写出 `string | number`，用 `typeof` 分成两支再调用方法。\n- 用 `as const satisfies` 保住具体字符串，而不是用 `as` 把类型拓宽。\n- 加路径别名时，同时改 `tsconfig` 的 `paths` 和 Vite 的 `resolve.alias`。\n- 认出 `enum` 会被 `erasableSyntaxOnly` 禁止，改用 `'on' | 'off'`。\n",pe=`# 1. Vite 版本时间线

Vite 自己不实现一套打包算法，它调度别的工具。8 之前是 esbuild（依赖优化、转译）加 Rollup（生产打包）。8 起默认换成 Rolldown + Oxc。查配置以前，先用这张表对上版本。

| 版本 | 时间 | 一句话 |
| --- | --- | --- |
| 1.x | 2020 | 早期，绑定 Vue |
| **2.0** | 2021-02 | 框架无关、插件 API 定型 |
| 3 | 2022 | 相对 2 的小破坏（Polyfill 等） |
| 4 | 2023 | CJS Node API 弃用路径、SWC 可选 |
| **5.0** | 2023-11 | Rollup 4、Node 18+ |
| 6 | 2024-11 | Environment API（多环境：client/ssr/自定义） |
| 7 | 2025 | 过渡；可用 \`rolldown-vite\` 预演 |
| **8.0** | 2026 | **默认 Rolldown + Oxc**，取代 esbuild（依赖优化/转译）和 Rollup（生产打包） |

表里的数字和时间保持原样。本仓库根依赖是 \`vite: ^8.0.1\`，落在最后一行。读别的年份的文章时，先找到对应行，再决定字段能不能抄。

## 入门

### 先认粗体的 8.0

看表先找粗体的 **8.0 / 2026**。1.x 还绑着 Vue，2.0 之后才框架无关。

\`\`\`bash
vite --version
\`\`\`

打印出 8.x，就按最后一行读文档：生产打包和依赖预构建都是 Rolldown，转译是 Oxc。

### 1.x 只说明起源

2020 那一行的 Vite 还和 Vue 绑在一起。

\`\`\`bash
vite --version
\`\`\`

你写 React 应用，对上 2.0 以后即可。本仓库的插件是 \`@vitejs/plugin-react\`，不是 Vue 那套。

### 2.0 把插件 API 定下来

2021-02 之后，插件钩子的形状稳定下来，后来的版本接着用。

\`\`\`ts
{
  name: 'demo',
  transform(code) {
    return code;
  },
}
\`\`\`

\`transform\` 从这一行开始就能在社区插件里见到。Vite 8 仍接收这套钩子。

### Node 版本跟 5.0 那一行走

**5.0** 写明 Node 18+。后面的 6、7、8 沿用这条线。

\`\`\`bash
node -v
\`\`\`

版本号大于等于 18，才和表里 5.0 之后的行匹配。低于 18 时先升级 Node。

## 初级

### 用改名表写新字段

每天改配置时，用 8 相对 7 的改名表，不要混用旧键。

| 7 及以前 | 8 |
| --- | --- |
| \`build.rollupOptions\` | \`build.rolldownOptions\`（旧键会兼容一阵） |
| \`optimizeDeps.esbuildOptions\` | \`optimizeDeps.rolldownOptions\` |
| \`esbuild: { jsxInject }\` | \`oxc: { ... }\` |
| \`transformWithEsbuild\` | \`transformWithOxc\` |

新代码写成右边那一列。

### 生产文件名交给 Rolldown

\`build.rolldownOptions\` 对应改名表第一行的新键。

\`\`\`ts
export default {
  build: {
    rolldownOptions: {
      output: { chunkFileNames: 'js/[name]-[hash].js' },
    },
  },
};
\`\`\`

本仓库每个应用都写了这层，并且还写了 \`entryFileNames\` 和 \`assetFileNames\`。

### 预构建的新字段

依赖预构建的选项走 \`optimizeDeps.rolldownOptions\`。

\`\`\`ts
export default {
  optimizeDeps: { rolldownOptions: {} },
};
\`\`\`

本仓库只有 \`apps/login/vite.config.ts\` 写了 \`optimizeDeps\`，内容是 \`include\` 数组，没有填 \`rolldownOptions\`。没有报错就不要往对象里填。

### 转换从 esbuild 换到 Oxc

JSX 和 TypeScript 的转换在 8 里走 Oxc。

\`\`\`ts
export default {
  oxc: {},
};
\`\`\`

本仓库配置没有手写 \`oxc\`。默认转换已经够用。旧文章里的 \`esbuild: { jsxInject }\` 对不上现在这条链。

### 旧键还会映射一阵

\`build.rollupOptions\` 在 8 里仍可能被映射到新字段，并提示弃用。

\`\`\`ts
build: {
  rolldownOptions: {
    output: { chunkFileNames: 'js/[name]-[hash].js' },
  },
}
\`\`\`

映射期能编过，新代码仍写 \`rolldownOptions\`。本仓库的八份应用配置都已经是新键。

**最常见的错：** 升级到 8 以后，还按博客改 \`build.rollupOptions\` 或 \`esbuild\`。页面也许还能编过，但你改的不是现在这条链。新字段用改名表右边那一列。

## 中级

### 5.0 是 Rollup 4

读老项目时，用表把「那一年的 Vite」翻译成「底下是谁在打包」。

| 你在表里看到 | 配置上意味着 |
| --- | --- |
| **5.0**（2023-11） | 生产打包是 Rollup 4，Node 要 18+ |
| 6（2024-11） | 有 Environment API，能区分 client、ssr、自定义环境 |
| 7（2025） | 仍是过渡版，要用 Rolldown 得另装 \`rolldown-vite\` |
| **8.0**（2026） | 默认就是 Rolldown，不必再装预览包 |

本仓库各应用按 8 写。6 的多环境、7 的 \`rolldown-vite\` 都不要搬进现有配置。

### 3 和 4 是中间的小步

表里 \`3 | 2022\` 是相对 2 的小破坏，Polyfill 相关。\`4 | 2023\` 开始走 CJS Node API 的弃用路径，SWC 变成可选项。

\`\`\`bash
vite --version
\`\`\`

这两行用来读旧文章。本仓库不是 3，也不是 4，不要按那两年的默认值改 \`apps/*/vite.config.ts\`。

### 6 的多环境

2024-11 的 Environment API 能把 client、ssr、自定义环境拆开配。

\`\`\`ts
export default {
  build: { ssr: 'src/entry-server.ts' },
};
\`\`\`

这只说明 6 以后「可以」区分环境。本仓库没有 \`environments\` 字段，也没有 \`build.ssr\`。浏览器应用继续用一份配置。

### 7 的预演包

Vite 7 那一行的 \`rolldown-vite\` 是预演包，用来在正式 8 之前试用 Rolldown。

\`\`\`bash
vite --version
\`\`\`

已经打印 8.x 时，继续用正式的 \`vite\`。根 \`package.json\` 只有 \`vite\`，没有 \`rolldown-vite\`。

### 配套包按 8 来用

插件和测试可以跟 Vite 配置放在一起理解。

| 包 | 说明 |
| --- | --- |
| \`@vitejs/plugin-react\` | Babel 或 oxc/swc 做 Fast Refresh；本仓库在用 |
| \`@vitejs/plugin-vue\` | Vue 3 SFC |
| \`vite-plugin-qiankun\` | 本仓库子应用 |
| Vitest | 测试，配置可与 Vite 共享 |

根依赖里有 \`@vitejs/plugin-react\`。子应用的 \`dependencies\` 里有 \`vite-plugin-qiankun\`。本仓库应用不是 Vue，没有装 \`@vitejs/plugin-vue\`。

### 什么时候才改插件列表

从 7 或更早的示例迁到本仓库，或依赖声明不是 \`^8\` 时，才对照上表改字段。

\`\`\`ts
plugins: [react()]
\`\`\`

应用已经是 Vite 8，热更新也正常时，保持现有 \`plugins\`。主应用是 \`react()\`。子应用开发期是 qiankun，生产再加 \`react()\`。

## 高级

### 插件钩子在 8 上仍按 Rollup 形状写

社区插件多数还能用，因为钩子名字没换。

\`\`\`ts
export function stripDebugger() {
  return {
    name: 'strip-debugger',
    enforce: 'pre' as const,
    transform(code: string, id: string) {
      if (!id.includes('/src/')) return null;
      return code.replaceAll('debugger;', '');
    },
  };
}
\`\`\`

\`resolveId\`、\`load\`、\`transform\` 仍是解析、读取、改写。插件若依赖 Rollup 的 JS 内部对象，会在 8 上失败。先看它是不是碰了内部实现，再决定要不要换插件。这段函数是教学形状，仓库里没有这个文件。

### configureServer 仍是 Vite 的钩子

Rolldown 负责打包，开发服务器中间件仍写在 Vite 插件上。

\`\`\`ts
{
  name: 'demo-mw',
  configureServer(server) {
    server.middlewares.use((req, res, next) => next());
  },
}
\`\`\`

本仓库主应用把微应用转发写在 \`server.proxy\`，没有另写这个钩子。要挂中间件时用 \`configureServer\`，不要写进 \`rolldownOptions\`。

### 依赖预构建的出口留在 optimizeDeps

\`optimizeDeps.include\` 强制把某些包提前打进预构建。

\`\`\`ts
optimizeDeps: {
  include: ['react', 'react-dom', 'react-router-dom', 'antd'],
}
\`\`\`

这是 \`apps/login/vite.config.ts\` 里真实的数组。其它应用没有这段。预构建报「某依赖被排除」时再给那个应用加，不要八份配置一起抄。

### 转换 API 的函数名也换了

命令式转换从 \`transformWithEsbuild\` 换成 \`transformWithOxc\`。

\`\`\`ts
import { transformWithOxc } from 'vite';
\`\`\`

业务配置用不到这行。自己写在 Node 里转换一段代码时，按改名表用 Oxc 那个函数。本仓库的应用脚本没有调用它。

### 持久能力和实验能力分开看

Vite 8 默认开启的是 Rolldown 打包和 Oxc 转换。更灵活的 chunk、模块级持久缓存、Module Federation、full bundle mode 在 Rolldown 那篇里标成还没当作默认。

\`\`\`ts
build: {
  rolldownOptions: {
    output: { manualChunks: appManualChunks },
  },
}
\`\`\`

本仓库已经在用的，是 \`manualChunks\`、文件名模板、\`target\`、\`outDir\`。没有在配置里打开联邦或 full bundle mode。

## 看完你应该能

- 把本仓库的 Vite 8 指到表里 **8.0 / 2026** 那一行，并保持 \`3 | 2022\` 这种旧行只用于读历史。
- 说出 8 之前生产打包是 Rollup、依赖预构建和转译是 esbuild，8 起换成 Rolldown 和 Oxc。
- 把旧字段 \`rollupOptions\`、\`esbuildOptions\`、\`esbuild\`、\`transformWithEsbuild\` 换成表里的新字段。
- 看到 Vite 5、6、7 的旧配置时，知道 5 是 Rollup 4，6 有多环境，7 才需要 \`rolldown-vite\`。
- 用 \`vite --version\` 和 \`node -v\` 核对表上的版本前提。
- 指出 login 的 \`optimizeDeps.include\` 是本仓库唯一写了预构建入口的应用配置。
`,me="# 2. 开发与生产\n\nVite 是本仓库前端应用的开发服务器，也负责打出上线包。开发时浏览器按 ESM 来要文件，源码几乎不合成一个大包；生产才打包。打给别人 `import` 的库用 Rollup 或 tsup，不从这里开始。\n\n应用脚本：`dev` 执行 `vite`，`build` 先执行 `node ../../scripts/deploy/emit_deploy_tag_env.mjs`，再 `tsc -b`，再 `vite build`，`preview` 执行 `vite preview`。仓库根的 `pnpm dev` 只是让你选应用，然后 turbo 去跑对应的 `dev`。\n\n## 入门\n\n### 启动\n\n本地做页面、要热更新时，在应用目录启动。\n\n```bash\nvite\n```\n\n终端给出本地地址。主应用是 9000。保存 `src` 里的文件，通常只更新改过的模块。\n\n### 浏览器先要入口模块\n\n一次打开页面，浏览器请求 `/src/main.tsx`。Vite 把 TypeScript、JSX 转成浏览器能执行的模块。\n\n```html\n<script type=\"module\" src=\"/src/main.tsx\"><\/script>\n```\n\nVite 8 的转换走 Oxc。这一步不把整个应用打成一个文件。\n\n### 依赖先预构建\n\n`import` 到的 `react` 来自 `node_modules`。成百上千个小文件会先预构建成少量 ESM，避免瀑布式请求。\n\n```bash\nvite\n```\n\nVite 2 到 7 用 esbuild 做这件事，Vite 8 用 Rolldown。结果在 `node_modules/.vite`。第一次启动会扫依赖，之后会快一截。\n\n### 热更新只失效改过的模块\n\n你再改业务文件，只让这个模块失效，走 HMR，整站不用重打。\n\n```bash\nvite\n```\n\n入口文件有语法错误时，才会整页刷新。预构建缓存和这次热更新不是同一层。\n\n### 用网络面板认开发链\n\n打开开发者工具的网络面板，能看到对 `/src/...` 的多次请求。\n\n```text\n/src/main.tsx\n/src/App.tsx\n```\n\n这就是「开发几乎不打包源码」。若只看到一个 `bundle.js`，那是别的工具。\n\n## 初级\n\n### 端口\n\n主应用听 9000，方便和子应用、本地反代对上。\n\n```ts\nexport default {\n  server: { port: 9000, host: true },\n};\n```\n\n`host: true` 让局域网也能访问。本仓库每个应用都写了 `host: true`。端口对照：main 9000，agent 9001，blog 9002，admin 9003，skill 9004，resume 9005，utils 9006，login 9007。\n\n### 跨域头\n\n子应用要被主应用的页面拉进来，开发服务器要允许跨域。\n\n```ts\nserver: {\n  cors: true,\n  headers: { 'Access-Control-Allow-Origin': '*' },\n}\n```\n\n八个应用都写了 `cors` 和这一条响应头。这是给开发服务器的，不写进生产产物。\n\n### 接口代理的形状\n\n页面向同源的 `/api` 发请求，由开发服务器转到别的端口，浏览器不再为这个接口跨域。\n\n```ts\nexport default {\n  server: {\n    proxy: { '/api': 'http://127.0.0.1:3000' },\n  },\n};\n```\n\n这是代理字段的形状。本仓库主应用的 `proxy` 不是 `/api`，而是 `microAppsDev` 里每个子应用的 `activeRule`，目标是 `http://127.0.0.1:` 加那个应用的端口。子应用配置里没有 `proxy`。\n\n### 主应用刷新子路径仍回主页面\n\n浏览器在 `/blog` 这类地址整页刷新时，主应用要拿到自己的 `index.html`，qiankun 才会挂上。\n\n```ts\nproxy: {\n  '/blog': {\n    target: 'http://127.0.0.1:9002',\n    changeOrigin: true,\n    ws: true,\n  },\n}\n```\n\n`apps/main/vite.config.ts` 在此之上还有 `bypass`：HTML 导航返回 `/index.html`，子应用自己的模块请求仍转到子端口。热更新的 websocket 也要跟着走，所以有 `ws: true`。\n\n### 环境变量\n\n只有 `VITE_` 开头的变量会写进客户端代码，其余留在 Node 侧。\n\n```ts\nconst api = import.meta.env.VITE_API_SERVER_BASE;\n```\n\nlogin、admin、main、utils 的请求基址读的就是 `VITE_API_SERVER_BASE`。`apps/blog/.env.example` 和 `apps/utils/.env.example` 里有这个名字的说明。密钥不要用 `VITE_` 前缀。\n\n### 内置的模式标记\n\n代码里用 Vite 注入的布尔值和模式名区分环境。\n\n```ts\nif (import.meta.env.DEV) {\n  console.log(import.meta.env.MODE);\n}\n```\n\n`DEV`、`PROD`、`MODE` 不用自己在 `.env` 里声明。`import.meta.env.BASE_URL` 等于配置里的 `base`。resume 下载公开文件时读了 `BASE_URL`。\n\n### 配置文件里读 env\n\n配置文件执行在 Node 里，读同一套变量用 `loadEnv`。\n\n```ts\nexport default defineConfig((config) => {\n  const env = loadEnv(config.mode, process.cwd(), '');\n  const isDev = env.NODE_ENV === 'development';\n  return { base: isDev ? '/' : '/main/' };\n});\n```\n\n第三个参数 `''` 表示不按 `VITE_` 过滤。本仓库用它读 `NODE_ENV`，好决定主应用的 `base`，以及子应用开发时要不要注册 `react()`。改了 `.env` 却没生效，先看名字有没有 `VITE_`，再重启一次 `vite`。\n\n### 部署标签\n\n构建期要写进前端的公开标记，用 `define` 注入，不走「再声明一个密钥变量」。\n\n```ts\ndefine: deployTagDefine()\n```\n\n`deployTagDefine()` 把 `import.meta.env.VITE_DEPLOY_TAG` 设成字符串。`loadDeployEnv` 会在配置加载前读仓库根的 `.env.deploy.local` 里以 `VITE_` 开头的行。应用 `build` 脚本会先跑 `emit_deploy_tag_env.mjs`。`define` 的值会出现在浏览器能下载的包里，密钥不要放这里。\n\n**最常见的错：** 把密钥写成 `VITE_TOKEN`。它会进浏览器能下载的包。密钥留在服务端。\n\n### 资源前缀\n\n生产包里的 JS、CSS 都会从 `base` 加载。\n\n```ts\nexport default {\n  base: '/main/',\n};\n```\n\n子应用的 `base` 固定为 `/agent/`、`/blog/`、`/admin/`、`/skill/`、`/resume/`、`/utils/`、`/login/`。主应用用上面的回调：开发 `/`，生产 `/main/`。\n\n### 清预构建缓存\n\n依赖升级后页面还是旧包，是预构建缓存还在。\n\n```bash\nvite --force\n```\n\n这会丢掉 `node_modules/.vite` 再启动。业务源码的 HMR 不需要每次都加它。\n\n## 中级\n\n### 为什么生产要打包\n\n开发快，是因为源码还是散模块。上线不能把几千个源文件直接交给用户。\n\n```bash\nvite build\n```\n\n`vite build` 生成带内容 hash 的 JS 和 CSS。文件内容变了，hash 就变，长缓存才不会串。本仓库输出不在应用目录的 `dist/`，而在仓库根的 `dist/<应用名>/`。\n\n### 8 的生产链\n\nVite 8 的生产链是 Rolldown，和开发期的预构建是同一套打包语义。\n\n```ts\nbuild: { rolldownOptions: { output: {} } }\n```\n\nVite 2 到 7 是 Rollup 打包、esbuild 压缩。看旧文章时先对版本，再抄字段。本仓库没有 `build.rollupOptions`。\n\n### base 写错时长什么样\n\n`base` 写错时，HTML 能打开，网络里脚本却是 404。\n\n```text\n请求 /assets/index-xxxx.js\n实际文件在 /blog/ 下面\n```\n\n先改 `base`，不要先改业务组件。子应用开发和生产都用子路径，本地经主应用 9000 访问时，地址也带 `/blog/` 这类前缀。\n\n### 输出目录\n\n`outDir` 决定产物放哪。\n\n```ts\nbuild: { outDir: '../../dist/blog' }\n```\n\nblog 写成 `../../dist/blog`，main 写成 `../../dist/main`，其余应用同样落到 `dist/<应用名>`。默认的 `dist` 会被这行盖掉。\n\n### 语法目标\n\n`build.target` 决定产物语法降到哪一档。\n\n```ts\nbuild: { target: 'es2015' }\n```\n\n八个应用都写了 `es2015`。要兼容的浏览器更老时再改这一行。默认能跑时，新项目可以不写；本仓库已经写了，改它会影响所有产物的语法。\n\n### 源码映射\n\n排生产构建的栈时打开映射。\n\n```ts\nbuild: { sourcemap: true }\n```\n\n本仓库的应用配置没有 `sourcemap`。临时打开后，产物旁边会有 `.map`。排完关掉。\n\n### 文件名模板\n\nRolldown 的 `output` 决定入口、异步块、静态资源的路径。\n\n```ts\nrolldownOptions: {\n  output: {\n    assetFileNames: '[ext]/[name]-[hash].[ext]',\n    chunkFileNames: 'js/[name]-[hash].js',\n    entryFileNames: 'jse/index-[name]-[hash].js',\n    manualChunks: appManualChunks,\n  },\n}\n```\n\n这四行在每个 `apps/*/vite.config.ts` 里都有。入口进 `jse/`，异步块进 `js/`，css 和图片按扩展名分目录。hash 来自内容。\n\n### 拆包函数\n\n包大了以后才拆块。本仓库已经拆过。\n\n```js\nexport function appManualChunks(id) {\n  if (!id.includes('node_modules')) return;\n  if (/\\/node_modules\\/react\\//.test(id)) return 'react-vendor';\n  return 'vendor';\n}\n```\n\n真实函数在 `packages/vite-build-utils/manual_chunks.mjs`：`react`、`react-dom`、`scheduler` 进 `react-vendor`，其余依赖进 `vendor`。业务源码返回 `undefined`，留给动态 `import()` 自己拆。不要在应用里再写一个对象盖掉这个函数。\n\n### 体积警告只是警告\n\n`chunkSizeWarningLimit` 提高的是警告阈值，不改变打出来的文件。\n\n```ts\nbuild: { chunkSizeWarningLimit: 900 }\n```\n\n多数应用是 900。login 和 utils 是 1600。包仍然大时，去改 `appManualChunks` 或路由上的动态 `import()`，不要只把数字调高。\n\n### 旧键 rollupOptions 的概念\n\nVite 7 及以前，生产打包选项写在 `build.rollupOptions`，原样交给 Rollup。\n\n```ts\nbuild: { rolldownOptions: { output: { chunkFileNames: 'js/[name]-[hash].js' } } }\n```\n\n8 起同一类选项写 `rolldownOptions`。字段名字仍接近 Rollup：`output`、`manualChunks`、`external`。本仓库用的是新键。\n\n### 本地核对产物\n\n开发服务器看起来正常，不能代替看一次生产文件名。\n\n```bash\nvite build\nvite preview\n```\n\n看 `dist/<应用名>` 里入口是否在 `jse/`，HTML 里的地址是否带上该应用的 `base`。`preview` 是应用里已有的脚本。\n\n## 高级\n\n### CSS 和 SCSS\n\n组件里直接 `import` 样式，Vite 会编译并在生产抽出 CSS 文件。\n\n```ts\nimport './index.scss';\n```\n\n本仓库样式是 scss，`package.json` 的 peer 里有 `sass`。`@use '@style-config/variables'` 能解析，是因为别名指到 `packages/style-config/scss`。配置里没有 `css` 字段，用的是 Vite 对 scss 的默认处理。\n\n### PostCSS\n\nVite 发现项目里有 `postcss.config.js` 时，会在 CSS 管线里跑里面的插件。\n\n```js\nexport default {\n  plugins: {\n    autoprefixer: {},\n  },\n};\n```\n\n本仓库没有 `postcss.config.js`，也没有在 `css.postcss` 里写插件。要加前缀或别的 CSS 变换时，再加这个文件。没有这份文件时，scss 仍然会编译。\n\n### CSS Modules 和预处理器选项\n\n文件名写成 `*.module.scss` 时，导入得到类名对象。全局变量可以在预处理器选项里注入。\n\n```ts\ncss: {\n  devSourcemap: true,\n  preprocessorOptions: {\n    scss: { additionalData: '' },\n  },\n}\n```\n\n本仓库没有这段。类名靠 scss 自己的 `@use`。开发期要对上样式行号时，再打开 `css.devSourcemap`。\n\n### 静态资源\n\n`public/` 里的文件按原路径拷贝，不经过 `import`，文件名不加 hash。\n\n```text\napps/blog/public/favicon.ico\napps/resume/public/xx.pdf\n```\n\n组件里的图片用 `import`，构建会给 URL 加 hash。`import img from './a.png'` 得到处理后的地址。同一份文件不要既放 `public/` 又在源码里 `import`。\n\n### 资源查询\n\n在 import 后面加查询，可以只要 URL、只要字符串，或当成静态资源 URL。\n\n```ts\nimport raw from './note.txt?raw';\nimport href from './a.png?url';\n```\n\n本仓库页面主要走 scss 和 `public/`。需要把一段文本打进 JS 时再用 `?raw`。查询写在源码里，不写进 `vite.config.ts`。\n\n### 库模式\n\n`build.lib` 打的是单入口库，HTML 应用的多 chunk 规则不再按站点来。\n\n```ts\nexport default {\n  build: {\n    lib: {\n      entry: 'src/index.ts',\n      formats: ['es'],\n    },\n    rolldownOptions: {\n      external: ['react', 'react-dom'],\n    },\n  },\n};\n```\n\nReact 留在包外面。本仓库业务站点没有开 `build.lib`。很多库会改用 tsup 或手写 Rollup。\n\n### 插件顺序\n\n同一钩子按 `plugins` 数组顺序执行。`enforce` 把插件插到官方插件之前或之后。\n\n```ts\nplugins: [\n  { name: 'pre', enforce: 'pre', transform(code) { return code; } },\n  react(),\n]\n```\n\n主应用的数组是 `[react()]`。子应用开发时是 `[qiankun('blog', { useDevMode: true })]` 这种，生产构建才把 `react()` 放在 qiankun 前面。名字以各应用配置里的 qiankun 第一个参数为准。\n\n### 钩子各做一步\n\n`resolveId` 把 `import` 的字符串收成文件 id，`load` 读出源码，`transform` 改代码，`configureServer` 在开发服务器上挂中间件。\n\n```ts\nexport function demoPlugin() {\n  return {\n    name: 'demo',\n    resolveId(id: string) {\n      if (id === 'virtual:demo') return '\\0virtual:demo';\n      return null;\n    },\n    load(id: string) {\n      if (id === '\\0virtual:demo') return 'export const n = 1';\n      return null;\n    },\n    transform(code: string, id: string) {\n      if (!id.includes('/src/')) return null;\n      return code;\n    },\n    configureServer() {},\n  };\n}\n```\n\n返回 `null` 表示这一钩子不处理，交给后面的插件。这段不是本仓库的文件。业务功能先用 `@vitejs/plugin-react` 和 `vite-plugin-qiankun`。\n\n### SSR 接到服务器入口\n\n`build.ssr` 指向 Node 入口，产物给服务器执行，用来做服务端渲染或预渲染。\n\n```ts\nexport default {\n  build: { ssr: 'src/entry-server.ts' },\n};\n```\n\n客户端仍用原来的 `vite build`。两套产物不要混进同一个 `outDir` 还当成浏览器包去部署。本仓库日常没有 `entry-server`，配置里也没有 `ssr`。Vite 6 的 Environment API 能把 client 和 ssr 分成两个环境，本仓库没有使用那个字段。\n\n### 同一份配置区分 serve 和 build\n\n开发和生产可以是同一份 `vite.config.ts`。`command` 是 `serve` 或 `build`，`mode` 决定读哪一份 `.env`。\n\n```ts\nexport default defineConfig(({ command, mode }) => {\n  return { base: command === 'serve' ? '/' : '/main/' };\n});\n```\n\n本仓库回调解构的是 `mode`，再用 `loadEnv` 看 `NODE_ENV`。主应用的 `base` 因此在开发是 `/`、生产是 `/main/`。子应用的 `base` 不随 `command` 变化。\n\n## 看完你应该能\n\n- 执行 `vite`，在网络面板里指出源码模块和 `node_modules/.vite` 里的预构建不是同一种缓存。\n- 把主应用端口对上 9000，并说明 `server.proxy` 只写在主应用，用来把子路径转到 9001–9007。\n- 用 `VITE_API_SERVER_BASE` 把地址传给页面，并用 `deployTagDefine()` 注入部署标签，确认密钥没有进客户端。\n- 执行 `vite build`，在 `dist/<应用名>/` 里核对 `jse/`、`js/`、hash 和 `base`。\n- 说明 `target: 'es2015'`、`outDir`、文件名模板、`appManualChunks` 是配置里真有的，`sourcemap` 和 `postcss.config.js` 目前没有。\n- 写得出库模式、四个插件钩子，以及 `build.ssr` 指向服务器入口这一件事。\n",he="# 3. 配置、插件、本仓库\n\n应用怎么被编译，上一篇已经走过。这篇只解决一件事：打开 `apps/*/vite.config.ts` 时改哪几行。本仓库根上是 `vite: ^8.0.1`，每个应用一份配置。\n\n八份文件的共同字段：`defineConfig` 回调、`loadEnv`、`loadDeployEnv`、`define: deployTagDefine()`、`resolve.alias`、`build.outDir`、`build.target`、`build.chunkSizeWarningLimit`、`build.rolldownOptions.output` 里的三个文件名加 `manualChunks: appManualChunks`、`server.host`、`server.port`、`server.cors`、`server.headers`。主应用另有按环境切换的 `base` 和 `server.proxy`。子应用另有固定 `base` 和 `vite-plugin-qiankun`。login 另有 `optimizeDeps.include` 和 `resolve.dedupe`。\n\n## 入门\n\n### defineConfig\n\n配置用 `defineConfig`，类型提示会跟着 Vite 8 的字段走。\n\n```ts\nimport { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\n\nexport default defineConfig({\n  plugins: [react()],\n});\n```\n\n加上 `@vitejs/plugin-react` 之后，JSX 能转换，组件修改走 Fast Refresh。本仓库主应用就是这个插件常开。Vue 应用才换 `@vitejs/plugin-vue`，这里没有。\n\n### 回调比对象更接近仓库\n\n仓库的配置是函数，好按模式读环境变量。\n\n```ts\nexport default defineConfig((config) => {\n  const { mode } = config;\n  const env = loadEnv(mode, process.cwd(), '');\n  return { plugins: [react()] };\n});\n```\n\n`mode` 决定 `.env.[mode]`。`command` 才区分 `serve` 和 `build`。本仓库用 `env.NODE_ENV === 'development'` 判断是不是开发。\n\n### 没有配置文件时缺什么\n\n没有 `vite.config.ts` 时，`vite` 仍会按默认规则起服务。\n\n```bash\nvite\n```\n\n别名、端口、生产子路径都会对不上本仓库。新应用直接建 `vite.config.ts`。根上的 `pnpm micro-app:create` 会按现有模板生成子应用，那是仓库里已有的脚本。\n\n### 类型提示\n\n配置文件顶部可以标上 Vite 的配置类型。\n\n```ts\n/** @type {import('vite').UserConfig} */\nexport default defineConfig((config) => {\n  return {};\n});\n```\n\n`apps/main/vite.config.ts` 写了这行注释。其它应用靠 `defineConfig` 的返回值推断。\n\n## 初级\n\n### React 插件何时注册\n\n官方插件负责 JSX 和 Fast Refresh。\n\n```ts\nplugins: [react()]\n```\n\n主应用的 `plugins` 始终是 `[react()]`。子应用写成 `...(isDev ? [] : [react()])`，再接上 qiankun。开发期的 JSX 转换交给 qiankun 的 `useDevMode`，生产构建才把 `react()` 加回来。\n\n### qiankun 插件\n\n子应用要作为微应用被主应用拉起来。\n\n```ts\nimport qiankun from 'vite-plugin-qiankun';\n\nplugins: [\n  qiankun('blog', { useDevMode: true }),\n]\n```\n\n第一个参数是应用名，和 `microAppsDev` 里的 `name` 一致。主应用不要注册这个插件。主应用用 `qiankun` 这个运行时库去 `registerMicroApps`，那是 `apps/main/src/utils/qiankun.ts`，不是 Vite 插件。\n\n### 路径别名\n\n`import '@/x'` 会落到该应用的 `src/x`。\n\n```ts\nresolve: {\n  alias: {\n    '@': path.resolve(__dirname, 'src'),\n    '@style-config': path.resolve(__dirname, '../../packages/style-config/scss'),\n  },\n}\n```\n\n八个应用都是这两条。`tsconfig.json` 的 `paths` 只有 `\"@/*\": [\"./src/*\"]`。`@style-config` 只给 scss 的 `@use` 用，不在 tsconfig 里。只改一边时，要么编辑器报红，要么页面找不到样式。\n\n### login 的 dedupe\n\n同一份 React 被解析到两份时，钩子会报错。\n\n```ts\nresolve: {\n  dedupe: ['react', 'react-dom'],\n}\n```\n\n只有 `apps/login/vite.config.ts` 写了 `dedupe`。其它应用没有两份 React 的症状时，不要把这行复制过去。\n\n### 出错时对上源码\n\n生产构建会多出 map，浏览器栈能对回 TypeScript。\n\n```ts\nexport default {\n  build: { sourcemap: true },\n};\n```\n\n本仓库现有配置没有这行。排完错删掉，避免把源码公开出去。\n\n### 依赖还是旧的\n\n这会忽略 `node_modules/.vite` 里的预构建缓存。\n\n```bash\nvite --force\n```\n\n只改了业务组件时不必加，保存文件就会 HMR。login 另外用 `optimizeDeps.include` 把 `react`、`react-dom`、`react-router-dom`、`antd` 提前放进预构建。\n\n### 日志\n\n转换和插件的日志用 Vite 自带的调试开关。\n\n```bash\nvite --debug\n```\n\n先看这条输出，再决定要不要改 `manualChunks`。这是 Vite 的参数，不是 `package.json` 里的新脚本。\n\n**最常见的错：** 在 Vite 8 里继续写 `build.rollupOptions`。新代码写 `build.rolldownOptions`。旧键还会兼容一阵，然后弃用。同样，`esbuild: { jsxInject }` 改到 `oxc`，`optimizeDeps.esbuildOptions` 改到 `optimizeDeps.rolldownOptions`。\n\n### 和 webpack 名词对一下\n\n从 webpack 迁过来，配置名词可以这样对。\n\n| webpack | Vite |\n| --- | --- |\n| 开发也打包 | 开发按 ESM 按需编译 |\n| `file-loader` | 源码里 `import` 资源 URL，或把文件放进 `public/` |\n| `DefinePlugin` | `define` / `import.meta.env` |\n| `devServer.proxy` | `server.proxy` |\n| `splitChunks` | `manualChunks`（交给 Rolldown） |\n\n本仓库没有 webpack 配置。对照表用来读老项目，不要在 `apps/` 里再放一份 `webpack.config.js`。\n\n### public 目录\n\n`public/` 里的文件会按原路径拷贝，不经过 `import`。\n\n```text\napps/main/public/favicon.ico\napps/resume/public/xx.pdf\n```\n\n组件里的图片用 `import`，让构建管 hash。不要两套都写同一份文件。resume 的公开 pdf 放在 `public/`，页面用 `import.meta.env.BASE_URL` 拼地址。\n\n## 中级\n\n### 主应用的 base 和端口\n\n一份能工作的主应用形状，把开发前缀和生产前缀分开。\n\n```ts\nexport default defineConfig((config) => {\n  const env = loadEnv(config.mode, process.cwd(), '');\n  const isDev = env.NODE_ENV === 'development';\n  return {\n    plugins: [react()],\n    base: isDev ? '/' : '/main/',\n    server: { port: 9000, host: true, cors: true },\n  };\n});\n```\n\n`base` 写反了，部署后资源 404。子应用不要抄「开发用 `/`」：它们的 `base` 一直是自己的子路径，开发时经 main:9000 的代理访问。\n\n### 子应用的 base\n\nblog 的前缀开发和生产相同。\n\n```ts\nbase: '/blog/'\nserver: { port: 9002, host: true, cors: true }\n```\n\nagent `/agent/` 9001，admin `/admin/` 9003，skill `/skill/` 9004，resume `/resume/` 9005，utils `/utils/` 9006，login `/login/` 9007。这些字符串和 `microAppsDev` 的 `prodBase`、`port` 一致。\n\n### 别名要和 tsconfig 一起看\n\n改 `@` 时两处一起改。\n\n```json\n{ \"compilerOptions\": { \"paths\": { \"@/*\": [\"./src/*\"] } } }\n```\n\nVite 里是绝对路径 `path.resolve(__dirname, 'src')`，tsconfig 里是相对 `./src/*`。`@style-config` 只维护 Vite 那条，指向 `../../packages/style-config/scss`。\n\n### 生产文件名和分包\n\n拆包已经放在工具函数里。\n\n```ts\nimport { appManualChunks } from '@packages/vite-build-utils';\n\nbuild: {\n  outDir: '../../dist/main',\n  chunkSizeWarningLimit: 900,\n  target: 'es2015',\n  rolldownOptions: {\n    output: {\n      assetFileNames: '[ext]/[name]-[hash].[ext]',\n      chunkFileNames: 'js/[name]-[hash].js',\n      entryFileNames: 'jse/index-[name]-[hash].js',\n      manualChunks: appManualChunks,\n    },\n  },\n}\n```\n\n要改分包规则时，改 `packages/vite-build-utils/manual_chunks.mjs`，不要在每个应用再手写一套对象。`optimizeDeps` 只在 login 出现过，没有报错不要加到别的应用。\n\n### define 注入部署标签\n\n每个应用在读配置前调用 `loadDeployEnv(monorepoRoot)`。\n\n```ts\nimport { deployTagDefine, loadDeployEnv } from '@packages/vite-build-utils/load_deploy_env';\n\nloadDeployEnv(path.resolve(__dirname, '../..'));\n\ndefine: deployTagDefine()\n```\n\n它只把 `import.meta.env.VITE_DEPLOY_TAG` 写进 `define`。页面入口用 `@packages/vite-build-utils/logDeployTag` 打印这个标签。密钥不要放进 `define`。\n\n### 改完怎么验\n\n先开开发服务器，确认别名和页面。再跑一次该应用已有的 `build`。\n\n```bash\nvite\nvite build\n```\n\n看 HTML 里的脚本地址是否带该应用的 `base`，入口文件是否在 `jse/`。只看开发服务器，发现不了 `base` 写反。根上的 `pnpm build` 会清掉整个 `dist` 再 turbo 跑全部应用的 `build`，改一个应用时在那个目录跑即可。\n\n### 样式管线\n\nscss 由 Vite 调用 `sass` 编译，别名在 `resolve.alias`。\n\n```scss\n@use '@style-config/variables' as *;\n```\n\n本仓库没有 `css.modules`、没有 `css.preprocessorOptions`、没有 `postcss.config.js`。要给所有 scss 注入一行变量时，再写 `css.preprocessorOptions.scss.additionalData`。要跑 Autoprefixer 时，再加 PostCSS 配置文件。\n\n### 静态资源和产物目录\n\n`build.assetsDir` 可以改默认的 `assets` 目录名。本仓库改的是 Rolldown 的三个文件名模板，所以 css 会按 `assetFileNames` 进以扩展名命名的目录。\n\n```ts\nassetFileNames: '[ext]/[name]-[hash].[ext]'\n```\n\n`public/` 的文件不走这个模板，拷贝后仍叫原来的名字。favicon 因此还是 `favicon.ico`。\n\n## 高级\n\n### enforce 和数组顺序\n\n自定义插件是 Rollup 那套钩子，外加 Vite 自己的 `configureServer`。\n\n```ts\nexport function stripDebugger() {\n  return {\n    name: 'strip-debugger',\n    enforce: 'pre' as const,\n    transform(code: string, id: string) {\n      if (!id.includes('/src/')) return null;\n      return code.replaceAll('debugger;', '');\n    },\n  };\n}\n```\n\n`enforce: 'pre'` 在普通插件之前，`post` 在之后。不写 `enforce` 时，按 `plugins` 数组里的位置执行。子应用生产构建把 `react()` 放在 qiankun 前面，就是在用数组顺序。这段 `stripDebugger` 不是仓库里的文件。\n\n### resolveId\n\n`resolveId` 决定裸导入或虚拟模块指向哪个 id。返回 `null` 表示留给后面的插件和默认解析。\n\n```ts\nresolveId(source: string) {\n  if (source === 'virtual:demo') return '\\0virtual:demo';\n  return null;\n}\n```\n\n本仓库的 `@` 和 `@style-config` 用 `resolve.alias` 完成，没有手写 `resolveId`。别名能表达的路径，不必再写插件。\n\n### load\n\n`load` 按 id 返回模块源码。虚拟模块通常在这里给出一段 JS。\n\n```ts\nload(id: string) {\n  if (id === '\\0virtual:demo') return 'export const ready = true';\n  return null;\n}\n```\n\n读磁盘上的真实文件时返回 `null`，让 Vite 自己读。不要在 `load` 里重读所有 `src` 文件。\n\n### transform\n\n`transform` 拿到已经加载的代码，可以改写再返回字符串。\n\n```ts\ntransform(code: string, id: string) {\n  if (!id.endsWith('.ts')) return null;\n  return code;\n}\n```\n\nJSX 的转换已经由 Oxc 和 `@vitejs/plugin-react` 做完。自己的 `transform` 只处理它们不管的文本。返回 `null` 表示不改。\n\n### configureServer\n\n要在开发服务器上挂中间件，用 `configureServer`。这是 Vite 相对 Rollup 多出来的钩子。\n\n```ts\nconfigureServer(server) {\n  server.middlewares.use((req, res, next) => {\n    next();\n  });\n}\n```\n\n主应用的子路径转发写在 `server.proxy`，包括 `changeOrigin`、`ws` 和 `bypass`。能用 `proxy` 写完的规则，不必再挂中间件。`configureServer` 只在 `vite` 开发时运行，`vite build` 不会走到这里。\n\n### 库模式不要开在站点上\n\n应用要的是 HTML 和 HMR。`build.lib` 会按库的入口输出，不再是「一个应用 + 一个 index.html」。\n\n```ts\nbuild: {\n  lib: { entry: 'src/index.ts', formats: ['es', 'cjs'] },\n  rolldownOptions: { external: ['react', 'react-dom'] },\n}\n```\n\n本仓库八份配置都没有 `lib`。外部依赖和声明文件交给 Rollup 或 tsup 那两篇。若将来某个 `packages/*` 要发 npm，再单开库配置，不要改 `apps/*/vite.config.ts` 的 `build`。\n\n### SSR 的配置点\n\n`build.ssr` 是一个入口路径，Vite 为它打一份在 Node 里执行的包。\n\n```ts\nbuild: {\n  ssr: 'src/entry-server.ts',\n  outDir: 'dist/server',\n}\n```\n\n浏览器包和服务器包的 `outDir` 要分开。本仓库没有服务器入口，也没有这个字段。开发时如果真要跑 SSR，开发服务器还有 `server.middlewareMode`，那是把 Vite 嵌进自己的 HTTP 服务。现有应用把端口开在 `server.port`，用的是 Vite 自己的服务器。\n\n### 插件坏了先对钩子\n\n8 上插件失败，常见原因是它依赖 Rollup 的内部对象，或仍在调用 `transformWithEsbuild`。\n\n```ts\noptimizeDeps: { rolldownOptions: {} }\n```\n\n先对时间线那篇的改名表，再看插件的 `resolveId`、`load`、`transform` 是否只使用公开参数。本仓库正在用的 `@vitejs/plugin-react` 和 `vite-plugin-qiankun` 保持现有版本即可。不要为了试插件把 `vite` 降到 7。\n\n## 看完你应该能\n\n- 新建一份带 `@vitejs/plugin-react` 的 `defineConfig`，并说出主应用和子应用注册它的时机不一样。\n- 把 `@` 配成 `src`，把 `@style-config` 配成 `packages/style-config/scss`，并对照 tsconfig 里只有 `@/*`。\n- 按应用说出端口和 `base`，并指出 `server.proxy` 只在主应用。\n- 在 `build.rolldownOptions.output` 里找到三个文件名模板和 `appManualChunks`。\n- 分清该改 `manual_chunks.mjs`，还是别动已有的调用。\n- 写出 `resolveId`、`load`、`transform`、`configureServer` 的返回值约定，并确认仓库没有 `build.lib` 和 `build.ssr`。\n",ge="# Vite\n\n**定位：** 前端开发服务器 + 生产打包的胶水层。开发时用原生 ESM，几乎不打包源码；生产再打包。本仓库是 **Vite ^8**：生产和依赖预构建走 **Rolldown**，转换走 **Oxc**，不再默认 esbuild + Rollup。\n\n五个工具各管一截：Vite 管应用的开发服务器（本仓库也用它做生产打包）。Webpack 是更早的应用打包器。Rollup 打库。Rolldown 是 Rust 写的 Rollup 后继。tsup 是包在打包器上面的库打包命令。细节以这篇和另外四篇开头的定位为准。\n\n官方：[vite.dev](https://vite.dev/)\n\n| | 文档 |\n| --- | --- |\n| 1 | [版本时间线](./01-version-timeline.md) |\n| 2 | [开发与生产](./02-dev-and-build.md) |\n| 3 | [配置、插件、本仓库](./03-config-and-repo.md) |\n\n根 `package.json` 里的依赖是 `vite: ^8.0.1`。每个应用一份 `apps/*/vite.config.ts`。应用自己的脚本是 `dev`（执行 `vite`）、`build`（先跑 `scripts/deploy/emit_deploy_tag_env.mjs`，再 `tsc -b`，再 `vite build`）、`preview`（`vite preview`）。仓库根的 `pnpm dev` 会先让你选应用，再交给 turbo 跑这些 `dev`。下面的命令都是这几条里已有的，或是 Vite 自己的参数。\n\n## 入门\n\n### 对上版本再改配置\n\n先读时间线。根上的 `vite: ^8.0.1` 对上表里的 **8.0**，新代码写 `rolldownOptions`。\n\n```bash\nvite --version\n```\n\n打印出 8.x，生产打包和依赖预构建都是 Rolldown，源码转换是 Oxc。\n\n### 启动开发服务器\n\n在应用目录执行已有的 `dev` 脚本，实际就是启动 Vite。\n\n```bash\nvite\n```\n\n终端给出本地地址。浏览器按模块要源码，页面能打开。\n\n### 入口是 HTML\n\nVite 从应用目录的 `index.html` 找到 `<script type=\"module\">`，再去加载 `src` 里的入口。\n\n```html\n<script type=\"module\" src=\"/src/main.tsx\"><\/script>\n```\n\n开发时这个地址仍是源码路径，浏览器再继续请求它 `import` 的文件。\n\n### 看网络面板确认没打成一个包\n\n打开开发者工具的网络面板，刷新页面。\n\n你会看到多次对 `/src/...` 的请求。这就是开发期的原生 ESM。若只出现一个 `bundle.js`，那是别的工具。\n\n## 初级\n\n### 生产构建\n\n再读[开发与生产](./02-dev-and-build.md)。`vite build` 才把应用打进输出目录。\n\n```bash\nvite build\n```\n\n本仓库各应用的 `build.outDir` 指向仓库根的 `dist/<应用名>/`，里面是带 hash 的 JS 和 CSS。\n\n### 本地预览产物\n\n应用 `package.json` 里有 `preview`。\n\n```bash\nvite preview\n```\n\n它用一个静态服务器打开刚才的产物，用来核对 `base` 和文件名，不提供开发期的热更新。\n\n### 环境变量进浏览器\n\n只有 `VITE_` 开头的变量会写进客户端代码。\n\n```ts\nconst api = import.meta.env.VITE_API_URL;\n```\n\n本仓库页面里实际读的是 `import.meta.env.VITE_API_SERVER_BASE`。密钥不要用这个前缀。\n\n### 部署标签走 define\n\n构建期要写进前端的公开标记，用 `define` 注入。\n\n```ts\ndefine: {\n  'import.meta.env.VITE_DEPLOY_TAG': JSON.stringify(''),\n}\n```\n\n本仓库各应用调用 `@packages/vite-build-utils/load_deploy_env` 的 `deployTagDefine()`，把 `VITE_DEPLOY_TAG` 放进去。\n\n### 资源前缀\n\n`base` 决定产物里 JS、CSS 的 URL 前缀。\n\n```ts\nexport default {\n  base: '/blog/',\n};\n```\n\n子应用的 `base` 开发和生产都是 `/blog/`、`/admin/` 这类子路径。主应用开发是 `/`，生产是 `/main/`。\n\n**最常见的错：** 还按 Vite 7 改 `build.rollupOptions`。本仓库是 8，新代码写 `rolldownOptions`。旧键还会映射一阵，随后弃用。\n\n## 中级\n\n### 打开本仓库的配置\n\n最后读[配置、插件、本仓库](./03-config-and-repo.md)。每个应用都有 `plugins`、`base`、`resolve.alias`、`server`。\n\n```ts\nexport default {\n  base: '/',\n  server: { port: 9000 },\n};\n```\n\n主应用听 9000。子应用端口从 9001 到 9007，和 `apps/main/src/utils/micro_apps_dev.ts` 里的表一致。\n\n### 别名\n\n`import '@/x'` 要能解析到 `src/x`。\n\n```ts\nresolve: {\n  alias: { '@': path.resolve(__dirname, 'src') },\n}\n```\n\n本仓库还把 `@style-config` 指到 `packages/style-config/scss`。`tsconfig.json` 的 `paths` 只有 `@/*`，样式别名只写在 Vite 里。\n\n### 代理只在主应用\n\n页面向同源地址发请求，由开发服务器转发。\n\n```ts\nserver: {\n  proxy: { '/api': 'http://127.0.0.1:3000' },\n}\n```\n\n主应用真正的 `proxy` 来自 `microAppsDev`：把 `/blog`、`/admin` 等前缀转到对应子应用端口。子应用的配置里没有 `proxy`。\n\n### 拆包已经有一份函数\n\n生产拆包写在 `build.rolldownOptions.output.manualChunks`。\n\n```ts\nmanualChunks: appManualChunks\n```\n\n`appManualChunks` 来自 `@packages/vite-build-utils`。React 相关进 `react-vendor`，其余 `node_modules` 进 `vendor`。每个应用都在用，不要再写一份对象盖掉它。\n\n### 依赖预构建缓存\n\n`node_modules` 里的包会先预构建成少量 ESM，缓存在 `node_modules/.vite`。\n\n```bash\nvite --force\n```\n\n升级了依赖、页面还是旧模块时加这个参数。只改业务组件时保存文件就会热更新，不必每次都加。\n\n## 高级\n\n### 插件顺序\n\n`plugins` 数组从左到右执行。`enforce: 'pre'` 排到更前，`enforce: 'post'` 排到更后。\n\n```ts\nplugins: [react()]\n```\n\n主应用始终注册 `@vitejs/plugin-react`。子应用在开发时不放 `react()`，只放 `vite-plugin-qiankun`，并且 `useDevMode: true`；生产构建才把 `react()` 加回去。\n\n### 四个常用钩子\n\n自定义插件沿用 Rollup 的钩子，再加上 Vite 的开发服务器钩子。\n\n```ts\n{\n  name: 'demo',\n  resolveId(id) { return null; },\n  load(id) { return null; },\n  transform(code, id) { return null; },\n  configureServer(server) {},\n}\n```\n\n`resolveId` 决定 `import` 指向哪，`load` 读内容，`transform` 改代码，`configureServer` 往开发服务器挂中间件。这段是教学形状，本仓库没有这份插件文件。\n\n### 库模式\n\n`build.lib` 打的是供别人 `import` 的包，同时用 `external` 把 React 留在包外。\n\n```ts\nbuild: {\n  lib: { entry: 'src/index.ts', formats: ['es'] },\n  rolldownOptions: { external: ['react'] },\n}\n```\n\n本仓库的 `apps/*/vite.config.ts` 都没有 `build.lib`。站点要的是 HTML。打库用 Rollup 或 tsup 那两篇。\n\n### SSR 只接到入口\n\n`build.ssr` 指向给 Node 执行的入口，产物给服务器跑。\n\n```ts\nbuild: { ssr: 'src/entry-server.ts' }\n```\n\n本仓库没有这个字段。日常就是浏览器这条 `vite` 和 `vite build`。多环境的细节在时间线里 Vite 6 的 Environment API 那一行，现有配置没有去开它。\n\n### 出错时对上源码\n\n生产构建默认可以不带映射文件。\n\n```ts\nbuild: { sourcemap: true }\n```\n\n打开后 `dist` 里多出 `.map`，浏览器栈能对回 TypeScript。本仓库现有配置没有写 `sourcemap`。排完错关掉，避免把源码公开出去。\n\n## 看完你应该能\n\n- 按上表顺序读完三篇，并说清本仓库是 Vite 8，打包引擎是 Rolldown，转换是 Oxc。\n- 在应用目录执行 `vite`，在网络面板里指出 `/src` 的多次请求。\n- 执行 `vite build`，在 `dist/<应用名>/` 里找到带 hash 的产物，并用已有的 `vite preview` 打开。\n- 指出 `vite.config.ts` 里端口、`base`、别名、主应用的 `proxy`、`define` 各写在哪。\n- 说出 `manualChunks` 已经是 `appManualChunks`，子应用开发期的插件是 qiankun。\n- 写得出 `resolveId`、`load`、`transform`、`configureServer` 各做哪一步，并知道本仓库没开 `build.lib` 和 `build.ssr`。\n",_e=`# 1. Vue 2 版本时间线

查「这行语法我们项目能不能用」时看这页。先对版本号，再写代码。年份和版本保持原样，后面四层讲怎么用这些表。

**大版本**

| 版本 | 时间 | 一句话 |
| --- | --- | --- |
| 1.x | 2015 | 早期；和 2 不兼容，可忽略 |
| **2.0** | 2016-09 | Virtual DOM、组件系统定型，今日「Vue 2」的起点 |
| 2.1 | 2016 | scoped slot 初版（\`slot-scope\`） |
| 2.2 | 2017 | \`provide\` / \`inject\`（默认非响应） |
| 2.5 | 2017-10 | TS 改善、\`errorCaptured\` |
| **2.6** | 2019-02 | 槽统一为 \`v-slot\`、\`Vue.observable\`、性能 |
| **2.7** | 2022-07 | 从 3 回移植 Composition API、\`<script setup>\`、CSS \`v-bind\` |
| EOL | **2023-12-31** | 官方不再发功能/常规修复；安全补丁视情况 |

2.x 最后一条维护线是 **2.7**。新特性不会再加。

**API 从哪一版开始**

| 知识点 | 版本 | 说明 |
| --- | --- | --- |
| Options API（data/computed/watch/methods） | **≥2.0** | 2 的默认写法 |
| 单文件组件 \`.vue\` | **≥2.0** + vue-loader | template + script + style |
| \`v-model\` 组件默认 \`value\` + \`input\` | **2.x** | 3 改成 \`modelValue\` + \`update:modelValue\` |
| \`.sync\` | **≥2.3** | 3 删除，改用 \`v-model:xxx\` |
| 过滤器 \`filters\` | **2.x** | 3 删除 |
| \`$on\` / \`$off\` / \`$once\`（实例事件） | **2.x** | 3 删除（不能当事件总线） |
| \`$listeners\` | **2.x** | 3 并进 \`$attrs\` |
| \`slot-scope\` | **≥2.1** | **2.6** 起用 \`v-slot\`，旧语法仍能跑 |
| \`v-slot\` / \`#default\` | **≥2.6** | 模板上写 \`<template #default>\` |
| \`provide\` / \`inject\` | **≥2.2** | 2.x 默认不响应；要响应需传 \`Vue.observable\` 或 \`data\` 里的对象 |
| \`Vue.set\` / \`this.$set\` | **2.x** | 3 不需要（Proxy） |
| \`Vue.observable\` | **≥2.6** | 3 用 \`reactive\` |
| \`errorCaptured\` | **≥2.5** | 子孙组件出错时，父组件可以接住 |
| Composition API / \`<script setup>\` | **≥2.7** 内置；更早用 \`@vue/composition-api\` 插件 | 无 \`createApp\`、无顶层 await |
| CSS \`v-bind()\` | **≥2.7** | 样式里直接用组件里的数据 |

**读迁移时，2 里有、3 里会消失的写法**

| 2.x | 3.x |
| --- | --- |
| \`new Vue()\` | \`createApp()\` |
| \`Vue.component\` 全局注册 | \`app.component\`，只在当前应用里 |
| \`filters\` | 用方法 / computed |
| \`$on\` / \`$off\` 事件总线 | 外部库（mitt）或 provide |
| \`.native\` 修饰符 | 监听原生事件直接写在组件上 |
| \`.sync\` | \`v-model:foo\` |
| \`$listeners\` | 并入 \`$attrs\` |
| 函数式组件的对象写法 | 普通函数组件 |
| 模板必须单根节点 | 可以多根 |

完整迁移笔记见 [Vue 3：从 2 迁移](../vue3/09-migration-from-v2.md)。

## 入门

### 打印版本字符串

控制台出现 \`2.6.14\` 这种字符串时，对照第一张表：2.6 能用 \`v-slot\`，还没有 2.7 的组合式 API。

\`\`\`js
import Vue from 'vue';
console.log(Vue.version);
\`\`\`

### 插入符不会升到下一条小版本

\`"vue": "^2.6.14"\` 只会升到 2.6 的补丁，锁文件里仍是 2.6 时，不要写 2.7 才有的语法。

\`\`\`js
import Vue from 'vue';

if (Vue.version.indexOf('2.6.') === 0) {
  console.log('停在 2.6');
}
\`\`\`

### 入口对上 2.x

2.x 的页面用 \`new Vue\` 挂到 \`#app\`，第三张表里它对应 Vue 3 的 \`createApp\`。

\`\`\`js
import Vue from 'vue';
import App from './App.vue';

new Vue({
  render: (h) => h(App),
}).$mount('#app');
\`\`\`

### 维护停在 2.7

版本号已经是 \`2.7.16\` 时，功能表就到第二张表的最后几行，2023-12-31 之后官方不再发常规修复。

\`\`\`js
import Vue from 'vue';
console.log(Vue.version);
\`\`\`

## 初级

### 过滤器只存在于 2.x

\`price\` 为 12、过滤器返回 \`'¥' + v\` 时，页面显示「¥12」；这行不要抄进已经没有 \`filters\` 的文件。

\`\`\`vue
<template>
  <p>{{ price | currency }}</p>
</template>
<script>
export default {
  data() { return { price: 12 }; },
  filters: { currency(v) { return '¥' + v; } },
};
<\/script>
\`\`\`

### 具名插槽从 2.6 起写 v-slot

2.6 及以上这是头部插槽；项目若锁在 2.5，改回 \`slot="header"\`。

\`\`\`vue
<template>
  <panel>
    <template v-slot:header>标题</template>
  </panel>
</template>
\`\`\`

### .sync 从 2.3 开始

子组件 \`$emit('update:title', v)\` 时，父组件的 \`title\` 变成 \`v\`；Vue 3 里这行写成 \`v-model:title\`。

\`\`\`vue
<template>
  <editor :title.sync="title" />
</template>
<script>
export default {
  data() { return { title: '周报' }; },
};
<\/script>
\`\`\`

### 补字段用 $set

模板里的 \`{{ user.age }}\` 会变成 18，这是 2.x 的写法，响应式那一章讲为什么直接赋值不行。

\`\`\`js
data() {
  return { user: { name: 'Ada' } };
},
created() {
  this.$set(this.user, 'age', 18);
},
\`\`\`

### 旧插槽认 slot-scope

2.1 起能跑，2.6 起新文件改成 \`v-slot\`，旧文件里的 \`slot-scope\` 仍会显示 Ada。

\`\`\`vue
<template>
  <base-list :rows="rows">
    <template slot="item" slot-scope="{ row }">{{ row.name }}</template>
  </base-list>
</template>
<script>
export default {
  data() { return { rows: [{ name: 'Ada' }] }; },
};
<\/script>
\`\`\`

## 中级

### 2.6 的列表插槽用 v-slot

仓库是 2.6 或更高时，默认插槽拿到 \`row\`，页面显示 Ada。

\`\`\`vue
<template>
  <base-list :rows="rows">
    <template v-slot:default="{ row }">{{ row.name }}</template>
  </base-list>
</template>
<script>
export default {
  data() { return { rows: [{ name: 'Ada' }] }; },
};
<\/script>
\`\`\`

### provide 从 2.2 开始

子孙 \`inject: ['theme']\` 后能读到颜色；传下去的是 \`data\` 里的对象时，改 \`color\` 子孙会更新。

\`\`\`js
provide() {
  return { theme: this.theme };
},
data() {
  return { theme: { color: 'red' } };
},
\`\`\`

### errorCaptured 从 2.5 开始

子组件 \`created\` 里抛错时，父组件这只钩子能接到，返回 \`false\` 就不再往上抛。

\`\`\`js
errorCaptured(err) {
  console.log(err.message);
  return false;
},
\`\`\`

### Vue.observable 从 2.6 开始

任何一个在计算属性里读了 \`store.n\` 的组件，都会在 \`add\` 之后更新；更早的版本没有这个 API。

\`\`\`js
import Vue from 'vue';
export const store = Vue.observable({ n: 0 });
export function add() { store.n += 1; }
\`\`\`

### 全局注册对所有实例可见

\`Vue.component\` 注册一次，后面每个 \`new Vue\` 都能用这个标签；第三张表里它对应 Vue 3 的 \`app.component\`。

\`\`\`js
import Vue from 'vue';
Vue.component('greeting', {
  props: ['title'],
  render(h) {
    return h('p', this.title);
  },
});
\`\`\`

## 高级

### 事件总线靠 $on

\`this.$bus.$emit('refresh')\` 时，登记过的 \`load\` 会跑；组件销毁时要 \`$off\`，否则会反复触发。

\`\`\`js
import Vue from 'vue';
Vue.prototype.$bus = new Vue();

export default {
  mounted() {
    this.$bus.$on('refresh', this.load);
  },
  beforeDestroy() {
    this.$bus.$off('refresh', this.load);
  },
};
\`\`\`

### .native 听根元素上的原生事件

组件标签上的 \`@click\` 听的是子组件 \`$emit('click')\`，加上 \`.native\` 才听根节点的点击，这是 2.x 才有的修饰符。

\`\`\`vue
<template>
  <panel @click.native="onRoot" />
</template>
<script>
export default {
  methods: { onRoot() { console.log('根被点了'); } },
};
<\/script>
\`\`\`

### $listeners 收的是父组件写来的事件

子组件把 \`$listeners\` 绑到内部按钮上，父组件的 \`@save\` 才会落到这个按钮，而不是子组件的根节点。

\`\`\`vue
<template>
  <button v-on="$listeners">保存</button>
</template>
\`\`\`

### 函数式组件是对象加 functional

页面上是一行「公告」；升到 Vue 3 时这套对象写法要换成普通函数，模板单根那条限制也会放开。

\`\`\`js
export default {
  functional: true,
  props: ['title'],
  render(h, ctx) {
    return h('p', ctx.props.title);
  },
};
\`\`\`

### 看一行语法前先对表

仓库打印出 \`2.6.14\` 时，\`v-slot\` 和 \`Vue.observable\` 能用，\`<script setup>\` 和 CSS \`v-bind\` 要等 2.7。

\`\`\`js
import Vue from 'vue';
const parts = Vue.version.split('.').map(Number);
console.log(parts[0] === 2 && parts[1] >= 6);
\`\`\`

## 看完你应该能

- 打印 \`Vue.version\`，说出这个仓库能不能用 \`v-slot\`、\`.sync\` 和 \`Vue.observable\`。
- 在模板里看到 \`price | currency\`，知道这是 2.x 过滤器。
- 把一段 \`slot-scope\` 认成旧插槽，并知道 2.6 起的写法是 \`v-slot\`。
- 看到 \`$set\`、\`$bus\`、\`.native\` 或 \`$listeners\`，到表里确认它留在 2、升 3 时会换掉。
- 用版本号决定新文件写 \`v-slot\` 还是先留着旧的 \`slot\`。
`,ve=`# 2. 核心思想与模板

**版本：≥2.0（2016-09）。** 这一章讲 Vue 2 怎么把数据和页面绑在一起：实例、单文件组件、模板里能写什么。计算、侦听在 [Options API](./03-options-api.md)，指令在 [指令与列表表单](./04-directives.md)。

## 入门

### 改数据，页面跟着变

把 \`title\` 改成「晚安」后，段落文字会换成「晚安」，不用自己找节点改字。

\`\`\`vue
<template>
  <p>{{ title }}</p>
</template>
<script>
export default {
  data() {
    return { title: '你好' };
  },
  methods: {
    rename() { this.title = '晚安'; },
  },
};
<\/script>
\`\`\`

### 一块界面是一份选项

\`export default\` 里的对象就是这个组件的选项，模板读得到其中的字段。

\`\`\`vue
<template>
  <p>{{ title }}</p>
</template>
<script>
export default {
  data() {
    return { title: '公告' };
  },
};
<\/script>
\`\`\`

### data 返回页面要用的字段

\`data\` 写成函数并返回新对象，页面上的「公告」来自返回值里的 \`title\`。

\`\`\`vue
<template>
  <p>{{ title }}</p>
</template>
<script>
export default {
  data() {
    return { title: '公告', note: '今晚维护' };
  },
};
<\/script>
\`\`\`

### 插值不会变成标签

\`title\` 里虽然有 \`<b>\`，页面上仍是纯文本，不会变成粗体。

\`\`\`vue
<template>
  <p>{{ title }}</p>
</template>
<script>
export default {
  data() {
    return { title: '<b>你好</b>' };
  },
};
<\/script>
\`\`\`

### 模板里只能写表达式

\`ok\` 为 true 时段落是「开」，这里用三元表达式，不能写 \`if\` 语句。

\`\`\`vue
<template>
  <p>{{ ok ? '开' : '关' }}</p>
</template>
<script>
export default {
  data() { return { ok: true }; },
};
<\/script>
\`\`\`

### 入口用 new Vue 挂到节点

\`#app\` 那个空节点会被根组件换掉，页面上出现根组件的模板。

\`\`\`js
import Vue from 'vue';
import App from './App.vue';

new Vue({
  render: (h) => h(App),
}).$mount('#app');
\`\`\`

### el 就是创建后马上挂载

写了 \`el: '#app'\` 就不用再调 \`$mount\`，节点上会显示出「你好」。

\`\`\`js
import Vue from 'vue';

new Vue({
  el: '#app',
  data: { title: '你好' },
  render(h) { return h('p', this.title); },
});
\`\`\`

## 初级

### 单文件组件分成三块

模板出结构，脚本出数据，样式出颜色，这段会显示红色的「公告」。

\`\`\`vue
<template>
  <p class="tip">{{ title }}</p>
</template>
<script>
export default {
  data() { return { title: '公告' }; },
};
<\/script>
<style>
.tip { color: red; }
</style>
\`\`\`

### 冒号把属性绑到字段上

图片地址是 \`/a.png\`，替代文本是「封面」，字段一变，属性跟着变。

\`\`\`vue
<template>
  <img :src="url" :alt="name">
</template>
<script>
export default {
  data() {
    return { url: '/a.png', name: '封面' };
  },
};
<\/script>
\`\`\`

### 没有冒号的属性是字面量

这张图的地址永远是 \`/a.png\`，不会去读 \`data\` 里的 \`url\`。

\`\`\`vue
<template>
  <img src="/a.png" :alt="name">
</template>
<script>
export default {
  data() { return { url: '/b.png', name: '封面' }; },
};
<\/script>
\`\`\`

### 模板要有一个根节点

标题和段落一起出现，最外层只有这一层 \`div\`，2.x 才能编译通过。

\`\`\`vue
<template>
  <div>
    <h1>{{ title }}</h1>
    <p>{{ note }}</p>
  </div>
</template>
<script>
export default {
  data() { return { title: '公告', note: '今晚维护' }; },
};
<\/script>
\`\`\`

### 模板里调用方法不用写 this

页面显示「你好，Ada」，方法体里才写 \`this.name\`。

\`\`\`vue
<template>
  <p>{{ label() }}</p>
</template>
<script>
export default {
  data() { return { name: 'Ada' }; },
  methods: {
    label() { return '你好，' + this.name; },
  },
};
<\/script>
\`\`\`

### 模板能用的全局名字很少

\`Math.round(1.6)\` 得到 2，自己挂到 \`window\` 上的函数在模板里访问不到。

\`\`\`vue
<template>
  <p>{{ Math.round(price) }}</p>
</template>
<script>
export default {
  data() { return { price: 1.6 }; },
};
<\/script>
\`\`\`

### 没加 scoped 的样式是全局的

\`.tip\` 会作用到整个页面，别的组件里同名类也会变红。

\`\`\`vue
<template>
  <p class="tip">{{ title }}</p>
</template>
<style>
.tip { color: red; }
</style>
\`\`\`

## 中级

### scoped 把样式留在本组件

编译后类名会带一段 \`data-v-\` 开头的标记，这段红色只出现在这个组件里。

\`\`\`vue
<template>
  <p class="tip">公告</p>
</template>
<style scoped>
.tip { color: red; }
</style>
\`\`\`

### 父组件的 scoped 能选中子组件的根

子组件根节点会带上父组件那份标记，所以父组件能改到子组件根上的字色，改不到更里面的节点。

\`\`\`vue
<template>
  <child class="box" />
</template>
<style scoped>
.box { color: red; }
</style>
\`\`\`

### 要穿过子组件时用深层选择器

\`.panel\` 里面插槽内容中的 \`.inner\` 会变红，普通 CSS 用 \`>>>\`，scss 里写成 \`::v-deep .inner\`。

\`\`\`vue
<template>
  <section class="panel"><slot /></section>
</template>
<style scoped>
.panel >>> .inner { color: red; }
</style>
\`\`\`

### 过滤器写在插值右边

\`price\` 为 12 时，页面显示「¥12.00」，过滤器函数拿到的是左边的值，里面没有组件的 \`this\`。

\`\`\`vue
<template>
  <p>{{ price | currency }}</p>
</template>
<script>
export default {
  data() { return { price: 12 }; },
  filters: {
    currency(v) { return '¥' + Number(v).toFixed(2); },
  },
};
<\/script>
\`\`\`

### name 给组件一个调试用的名字

开发工具的组件树里会显示 Notice，\`<keep-alive include="Notice">\` 也是认这个字符串。

\`\`\`js
export default {
  name: 'Notice',
  data() {
    return { title: '公告' };
  },
};
\`\`\`

### 更新由数据触发

点一次按钮，文字变成「新公告」，这一轮是 Vue 在改 DOM。

\`\`\`vue
<template>
  <button @click="retitle">{{ title }}</button>
</template>
<script>
export default {
  data() { return { title: '公告' }; },
  methods: { retitle() { this.title = '新公告'; } },
};
<\/script>
\`\`\`

### mounted 之后才能读到渲染结果

控制台打出「公告」，此时 \`this.$el\` 就是这个段落；在 \`created\` 里还没有这块 DOM。

\`\`\`vue
<template>
  <p>{{ title }}</p>
</template>
<script>
export default {
  data() { return { title: '公告' }; },
  mounted() { console.log(this.$el.textContent); },
};
<\/script>
\`\`\`

### $data 和模板读的是同一份

\`created\` 里把 \`$data.title\` 写成「新」后，模板和 \`this.title\` 都会变成「新」。

\`\`\`js
export default {
  data() { return { title: '旧' }; },
  created() { this.$data.title = '新'; },
};
\`\`\`

## 高级

### 没有 template 时用 render

页面上是一行「公告」，\`h\` 的第一个参数是标签，最后是文字。

\`\`\`js
export default {
  data() { return { title: '公告' }; },
  render(h) {
    return h('h1', this.title);
  },
};
\`\`\`

### render 的第二个参数放属性和事件

点一下，按钮文字变成「已点」，事件写在 \`on\` 里，不要写成模板的 \`@click\`。

\`\`\`js
export default {
  data() { return { title: '保存' }; },
  methods: { retitle() { this.title = '已点'; } },
  render(h) {
    return h('button', { on: { click: this.retitle } }, this.title);
  },
};
\`\`\`

### 两个并列根编译不过

构建会报需要单个根元素，外面包一层 \`div\` 或 \`section\` 才能通过。

\`\`\`vue
<template>
  <h1>{{ title }}</h1>
  <p>{{ note }}</p>
</template>
<script>
export default {
  data() { return { title: '公告', note: '今晚' }; },
};
<\/script>
\`\`\`

### 运行时构建不能编译模板字符串

vue-cli 引入的 \`vue\` 没有编译器，\`.vue\` 文件由 \`vue-loader\` 提前编成 \`render\`，入口就写成下面这样。

\`\`\`js
import Vue from 'vue';
import App from './App.vue';

new Vue({
  render: (h) => h(App),
}).$mount('#app');
\`\`\`

### 整页没有构建时才用完整构建

页面上出现 1，这份 \`vue.esm.js\` 自带编译器，能现场编译 \`template\` 字符串。

\`\`\`js
import Vue from 'vue/dist/vue.esm.js';

new Vue({
  el: '#app',
  data: { n: 1 },
  template: '<p>{{ n }}</p>',
});
\`\`\`

### 函数式组件没有自己的状态

父组件传入的标题会显示成一行标题，渲染函数的第二个参数是上下文，数据在 \`ctx.props\` 上，没有 \`this\`。

\`\`\`js
export default {
  functional: true,
  props: ['title'],
  render(h, ctx) {
    return h('h1', ctx.props.title);
  },
};
\`\`\`

### 插值分隔符可以换掉

页面显示「公告」，这份组件只认 \`\${ title }\`，默认的双花括号不会再被编译。

\`\`\`vue
<template>
  <p>\${ title }</p>
</template>
<script>
export default {
  delimiters: ['\${', '}'],
  data() { return { title: '公告' }; },
};
<\/script>
\`\`\`

### 注释默认不会留在 DOM 里

加上 \`comments: true\` 后，元素面板里能看到「说明」这行注释，不加就只有文字「公告」。

\`\`\`vue
<template>
  <p><!-- 说明 -->{{ title }}</p>
</template>
<script>
export default {
  comments: true,
  data() { return { title: '公告' }; },
};
<\/script>
\`\`\`

### $destroy 会拆掉实例但留下节点

调用 \`close\` 后控制台打出「拆完了」，监听已经卸掉，节点还在文档里，以后再改数据也不会更新。

\`\`\`js
export default {
  methods: { close() { this.$destroy(); } },
  destroyed() { console.log('拆完了'); },
};
\`\`\`

### extend 可以做出多个实例

\`a\` 和 \`b\` 各有一份 \`n\`，把 \`a.n\` 改成 1 时，\`b.n\` 仍是 0。

\`\`\`js
import Vue from 'vue';

const Ctor = Vue.extend({
  data() { return { n: 0 }; },
  render(h) { return h('p', this.n); },
});
const a = new Ctor();
const b = new Ctor();
\`\`\`

### 只有可信的 HTML 才用 v-html

\`raw\` 会变成真正的粗体「你好」，这段字符串若来自用户输入，就能插入脚本，日常展示仍用双花括号。

\`\`\`vue
<template>
  <p v-html="raw"></p>
</template>
<script>
export default {
  data() { return { raw: '<b>你好</b>' }; },
};
<\/script>
\`\`\`

## 看完你应该能

- 写一个单文件组件，用 \`data\` 返回标题，模板用 \`{{ }}\` 显示出来。
- 在入口用 \`new Vue\` 和 \`$mount('#app')\` 把这个组件挂上页面。
- 用 \`:src\` 这种绑定，让属性跟着数据走，并给两个并列标签包一个根元素。
- 说清 \`scoped\` 管得到哪里，以及运行时构建为什么入口要写 \`render\`。
- 看到 \`render(h)\`、\`functional\` 或 \`delimiters\`，能读懂它在生成什么节点。
`,ye=`# 3. Options API

**版本：≥2.0。** 这是 Vue 2 的主写法。一个组件就是一份选项：数据、计算、方法、侦听、生命周期，各放各的格子。组件通信的校验和插槽在 [组件通信](./05-components.md)，getter/setter 的原因在 [响应式](./06-reactivity.md)。

## 入门

### 状态放在 data 里

页面上是 0，后面在方法里写 \`this.count += 1\`，这段文字会跟着变。

\`\`\`vue
<template>
  <p>{{ count }}</p>
</template>
<script>
export default {
  data() {
    return { count: 0 };
  },
};
<\/script>
\`\`\`

### 组件的 data 必须是函数

每个实例拿到自己的 0，写成 \`data: { count: 0 }\` 时，多个实例会共用同一个数。

\`\`\`js
export default {
  data() {
    return { count: 0 };
  },
};
\`\`\`

### 根实例可以写成对象

页面上是 0，只有这一次 \`new Vue\` 能把 \`data\` 写成对象，因为根只有一个。

\`\`\`js
import Vue from 'vue';

new Vue({
  data: { count: 0 },
  render(h) { return h('p', this.count); },
}).$mount('#app');
\`\`\`

### 模板和 this 读的是同一份

\`created\` 里改 \`this.count\`，模板上的数字也会变成 1。

\`\`\`js
export default {
  data() { return { count: 0 }; },
  created() { this.count = 1; },
};
\`\`\`

### 点击放在 methods 里

每点一次，按钮上的数字加 1，方法里用 \`this\` 找到这份数据。

\`\`\`vue
<template>
  <button @click="add">{{ count }}</button>
</template>
<script>
export default {
  data() { return { count: 0 }; },
  methods: { add() { this.count += 1; } },
};
<\/script>
\`\`\`

## 初级

### 展示用的派生值放 computed

页面显示「张三」，姓或名一变，这行字跟着变。

\`\`\`vue
<template>
  <p>{{ fullName }}</p>
</template>
<script>
export default {
  data() { return { first: '张', last: '三' }; },
  computed: {
    fullName() { return this.first + this.last; },
  },
};
<\/script>
\`\`\`

### 计算属性会缓存

模板写了两次 \`full\`，控制台只打出一次「算」，\`first\` 和 \`last\` 不变就不会再算。

\`\`\`vue
<template>
  <p>{{ full }} {{ full }}</p>
</template>
<script>
export default {
  data() { return { first: '张', last: '三' }; },
  computed: {
    full() {
      console.log('算');
      return this.first + this.last;
    },
  },
};
<\/script>
\`\`\`

### 方法每次渲染都会执行

同样拼两次名字，控制台会打出两次「算」，这种展示用的字改成计算属性。

\`\`\`vue
<template>
  <p>{{ full() }} {{ full() }}</p>
</template>
<script>
export default {
  data() { return { first: '张', last: '三' }; },
  methods: {
    full() {
      console.log('算');
      return this.first + this.last;
    },
  },
};
<\/script>
\`\`\`

### 方法不要写成箭头函数

点一次数字加 1；如果写成 \`add: () => { this.count += 1; }\`，\`this\` 不是组件，数字不会变。

\`\`\`js
methods: {
  add() { this.count += 1; },
},
\`\`\`

### 带参数时把事件单独传进去

点一次数字加 1，控制台打出 \`click\`，\`$event\` 才是原生事件对象。

\`\`\`vue
<template>
  <button @click="add(1, $event)">{{ count }}</button>
</template>
<script>
export default {
  data() { return { count: 0 }; },
  methods: {
    add(step, event) {
      this.count += step;
      console.log(event.type);
    },
  },
};
<\/script>
\`\`\`

### 字段变化后做事用 watch

\`keyword\` 一变，控制台打出新词，请求放这里，不要在这里把文案再抄到另一个字段上。

\`\`\`js
export default {
  data() { return { keyword: '' }; },
  watch: {
    keyword(value) { console.log(value); },
  },
};
\`\`\`

### handler、deep、immediate 写在一个对象里

创建时就会用当前的 \`user\` 跑一次 \`handler\`，之后改 \`user.name\` 也会再跑。

\`\`\`js
watch: {
  user: {
    handler(value) { console.log(value.name); },
    deep: true,
    immediate: true,
  },
},
\`\`\`

### 只盯一个嵌套字段

\`user.name\` 改成「Bob」时日志是 Bob，改 \`user.age\` 不会进这个回调。

\`\`\`js
watch: {
  'user.name'(value) { console.log(value); },
},
\`\`\`

### immediate 发生在 created 之前

先打出当前关键字和 \`undefined\`，再打出 \`created\`，这时还没有 DOM，不要在这个回调里量高度。

\`\`\`js
export default {
  data() { return { keyword: 'vue' }; },
  watch: {
    keyword: {
      handler(value) { console.log(value, this.$el); },
      immediate: true,
    },
  },
  created() { console.log('created'); },
};
\`\`\`

### props 是父组件传进来的字段

父组件写 \`<greeting title="你好" />\` 时，这里显示「你好」，模板和 \`this.title\` 都能读。

\`\`\`js
export default {
  props: {
    title: { type: String, default: '未命名' },
  },
};
\`\`\`

### 不要在子组件里改 prop

开发模式会报警，要改就改父组件的数据，或者复制到自己的 \`data\` 里再改 \`inner\`。

\`\`\`js
export default {
  props: ['title'],
  data() { return { inner: this.title }; },
  methods: { rename() { this.inner = '新标题'; } },
};
\`\`\`

## 中级

### 少数字段需要可写的计算属性

模板写 \`v-model="n"\` 时，输入会写回 \`count\`，并且用 \`Number\` 收成数字。

\`\`\`js
computed: {
  n: {
    get() { return this.count; },
    set(v) { this.count = Number(v); },
  },
},
\`\`\`

### 回调能拿到旧值和新值

从空串改成 \`vue\` 时，日志先是空串，再是 \`vue\`。

\`\`\`js
watch: {
  keyword(value, oldValue) {
    console.log(oldValue, value);
  },
},
\`\`\`

### handler 可以写成方法名

\`keyword\` 变成 \`vue\` 时，控制台打出 vue，逻辑仍放在 \`methods\` 里。

\`\`\`js
export default {
  data() { return { keyword: '' }; },
  watch: { keyword: 'onKeyword' },
  methods: {
    onKeyword(value) { console.log(value); },
  },
};
\`\`\`

### $watch 用完可以停

\`keyword\` 变化时仍会打印，\`beforeDestroy\` 里调用停止函数之后就不再听。

\`\`\`js
created() {
  this.stop = this.$watch('keyword', (value) => {
    console.log(value);
  });
},
beforeDestroy() { this.stop(); },
\`\`\`

### 输入框的提示用计算属性

输入为空时段落是「请输入」，输入「vue」后变成「正在找 vue」，不必再写一个 \`watch\` 去同步第二份文案。

\`\`\`vue
<template>
  <div>
    <input v-model="keyword">
    <p>{{ tip }}</p>
  </div>
</template>
<script>
export default {
  data() { return { keyword: '' }; },
  computed: {
    tip() {
      return this.keyword ? '正在找 ' + this.keyword : '请输入';
    },
  },
};
<\/script>
\`\`\`

### 数组和对象的 prop 默认值用函数

每个实例拿到自己的空数组，写成 \`default: []\` 时大家会共用那一个数组。

\`\`\`js
props: {
  list: { type: Array, default: () => [] },
  user: { type: Object, default: () => ({ name: '未命名' }) },
},
\`\`\`

### 深度侦听听得到已有字段

\`user\` 一开始就有 \`name\` 时，改名字会打出新名字；后来才加上的键，即使用 \`deep\` 也听不到，要先 \`$set\`。

\`\`\`js
watch: {
  user: {
    handler(value) { console.log(value.name); },
    deep: true,
  },
},
\`\`\`

### 计算属性里不要改别的数据

\`tip\` 只返回字符串，请求和 \`this.xxx =\` 放到 \`methods\` 或 \`watch\`，否则渲染过程中会再次触发渲染。

\`\`\`js
computed: {
  tip() {
    return this.keyword ? '正在找 ' + this.keyword : '请输入';
  },
},
\`\`\`

## 高级

### beforeCreate 时还没有 data

控制台打出 \`undefined\`，事件和生命周期刚初始化，\`this.title\` 要等 \`created\`。

\`\`\`js
export default {
  beforeCreate() { console.log(this.title); },
  data() { return { title: '公告' }; },
};
\`\`\`

### created 时数据可用，DOM 还没有

日志是「公告」和 \`undefined\`，不依赖页面节点的请求放在这里。

\`\`\`js
export default {
  data() { return { title: '公告' }; },
  created() { console.log(this.title, this.$el); },
};
\`\`\`

### beforeMount 时占位节点还在

日志是 \`app\`，\`#app\` 还没被渲染出来的段落替换。

\`\`\`js
import Vue from 'vue';

new Vue({
  data: { title: '公告' },
  render(h) { return h('p', this.title); },
  beforeMount() { console.log(this.$el.id); },
}).$mount('#app');
\`\`\`

### mounted 时根元素已经换上

日志是「公告」，\`this.$el\` 就是这个段落，量尺寸、聚焦、初始化图表放在这里。

\`\`\`vue
<template>
  <p>{{ title }}</p>
</template>
<script>
export default {
  data() { return { title: '公告' }; },
  mounted() { console.log(this.$el.textContent); },
};
<\/script>
\`\`\`

### beforeUpdate 时数据是新的，DOM 还是旧的

点一次之后，日志里的数字已经是 1，\`textContent\` 仍是 0。

\`\`\`vue
<template>
  <button @click="add">{{ n }}</button>
</template>
<script>
export default {
  data() { return { n: 0 }; },
  methods: { add() { this.n += 1; } },
  beforeUpdate() {
    console.log(this.n, this.$el.textContent);
  },
};
<\/script>
\`\`\`

### updated 时 DOM 已经补完

日志是新数字，不要在这个钩子里再改 \`data\`，否则会再次更新，页面容易卡死。

\`\`\`js
updated() {
  console.log(this.$el.textContent);
},
\`\`\`

### beforeDestroy 时实例还能用

路由离开或 \`v-if\` 变成 false 时，定时器在这里停掉，此时 \`this.n\` 仍能读。

\`\`\`js
mounted() {
  this.timer = setInterval(() => { this.n += 1; }, 1000);
},
beforeDestroy() {
  clearInterval(this.timer);
},
\`\`\`

### destroyed 之后不要再碰实例

控制台打出「拆完了」，侦听、子组件和事件已经卸掉，再改 \`data\` 不会更新页面。

\`\`\`js
beforeDestroy() { console.log(this.n); },
destroyed() { console.log('拆完了'); },
\`\`\`

### 钩子不要写成箭头函数

\`created\` 里能打出「公告」；写成 \`created: () => console.log(this.title)\` 时，\`this\` 不是组件。

\`\`\`js
export default {
  data() { return { title: '公告' }; },
  created() { console.log(this.title); },
};
\`\`\`

### errorCaptured 接住子孙的错误

子组件创建时抛出「坏了」，父组件打出这句，返回 \`false\` 后错误不再交给 \`Vue.config.errorHandler\`。

\`\`\`vue
<template>
  <child />
</template>
<script>
const Child = { created() { throw new Error('坏了'); } };
export default {
  components: { Child },
  errorCaptured(err, vm, info) {
    console.log(err.message, info);
    return false;
  },
};
<\/script>
\`\`\`

### 不拦下来就会继续往上

去掉 \`return false\` 后，父组件先打出「坏了」，全局的 \`errorHandler\` 还会再收到一次，参数是错误、组件实例和出错位置。

\`\`\`js
import Vue from 'vue';

Vue.config.errorHandler = function (err, vm, info) {
  console.log(info, err.message);
};
\`\`\`

## 看完你应该能

- 用 \`data\` 函数保存 \`count\`，用方法让按钮每次加 1，并说清为什么不能写成一个对象。
- 用 \`computed\` 拼出展示文案，并说清它会缓存、方法则每次渲染都跑。
- 用 \`watch\` 的函数写法和 \`handler\` / \`deep\` / \`immediate\` 对象写法各盯一处变化。
- 把八个生命周期对上时机：没有数据、没有 DOM、DOM 已挂上、更新前后、销毁前后。
- 用 \`errorCaptured\` 接住子组件的错误，并决定要不要 \`return false\`。
`,be=`# 4. 指令、列表、表单

**版本：≥2.0**；\`v-slot\` **≥2.6**；\`.sync\` **≥2.3**。指令是模板上 \`v-\` 开头的标记，用来决定节点在不在、重复几次、属性和事件怎么绑。插槽和 \`.sync\` 的组件用法在 [组件通信](./05-components.md)。

## 入门

### v-if 按条件留下或拆掉节点

\`ok\` 为 true 时页面上有这段话，改成 false 后节点被拿掉，里面输入框的内容也没了。

\`\`\`vue
<template>
  <p v-if="ok">看得到</p>
</template>
<script>
export default {
  data() { return { ok: true }; },
};
<\/script>
\`\`\`

### v-else-if 和 v-else 必须紧跟

\`role\` 为 \`admin\` 时显示「管理」，为 \`guest\` 时显示「访客」，其他值显示「其他」，中间不能插入别的元素。

\`\`\`vue
<template>
  <div>
    <p v-if="role === 'admin'">管理</p>
    <p v-else-if="role === 'guest'">访客</p>
    <p v-else>其他</p>
  </div>
</template>
<script>
export default {
  data() { return { role: 'guest' }; },
};
<\/script>
\`\`\`

### v-show 只切换 display

\`ok\` 为 false 时段落带上 \`display: none\`，节点还在，里面的输入还在。

\`\`\`vue
<template>
  <p v-show="ok">还在文档里</p>
</template>
<script>
export default {
  data() { return { ok: false }; },
};
<\/script>
\`\`\`

### 经常开关用 v-show，很少出现用 v-if

编辑框来回打开时用 \`v-show\`，一次性的大块说明用 \`v-if\`，省得一直留在文档里。

\`\`\`vue
<template>
  <div>
    <input v-show="editing" v-model="name">
    <p v-if="showHelp">这里是说明</p>
  </div>
</template>
<script>
export default {
  data() { return { editing: true, showHelp: false, name: '' }; },
};
<\/script>
\`\`\`

### template 上的 v-if 不额外包一层

\`ok\` 为 true 时只出现标题和段落，页面上没有多出来的包裹节点。

\`\`\`vue
<template>
  <div>
    <template v-if="ok">
      <h1>公告</h1>
      <p>今晚维护</p>
    </template>
  </div>
</template>
<script>
export default {
  data() { return { ok: true }; },
};
<\/script>
\`\`\`

## 初级

### 冒号是 v-bind 的简写

图片地址来自 \`url\`，和写成 \`v-bind:src="url"\` 是同一件事。

\`\`\`vue
<template>
  <img :src="url" alt="封面">
</template>
<script>
export default {
  data() { return { url: '/a.png' }; },
};
<\/script>
\`\`\`

### 一次绑上一组属性

这个 \`div\` 会带上 \`id="box"\` 和 \`title="说明"\`，对象里的键就是属性名。

\`\`\`vue
<template>
  <div v-bind="attrs">正文</div>
</template>
<script>
export default {
  data() {
    return { attrs: { id: 'box', title: '说明' } };
  },
};
<\/script>
\`\`\`

### 类名按数据加减

\`active\` 为 true 时同时有 \`box\` 和 \`on\`，变成 false 时 \`on\` 去掉。

\`\`\`vue
<template>
  <div :class="['box', { on: active }]"></div>
</template>
<script>
export default {
  data() { return { active: true }; },
};
<\/script>
\`\`\`

### 样式对象用驼峰写属性

文字是红的，字号是 16px，\`fontSize\` 会写成 CSS 的 \`font-size\`。

\`\`\`vue
<template>
  <p :style="{ color: color, fontSize: size + 'px' }">公告</p>
</template>
<script>
export default {
  data() { return { color: 'red', size: 16 }; },
};
<\/script>
\`\`\`

### 布尔属性要用绑定

\`off\` 为 true 时按钮不可点，写成 \`disabled="false"\` 反而仍是禁用，因为那是非空字符串。

\`\`\`vue
<template>
  <button :disabled="off">保存</button>
</template>
<script>
export default {
  data() { return { off: true }; },
};
<\/script>
\`\`\`

### @ 是 v-on 的简写

点按钮后控制台打出 \`ok\`，和 \`v-on:click="save"\` 相同。

\`\`\`vue
<template>
  <button @click="save">保存</button>
</template>
<script>
export default {
  methods: { save() { console.log('ok'); } },
};
<\/script>
\`\`\`

### prevent 阻止默认行为，stop 停止冒泡

点按钮后控制台打出 \`ok\`，浏览器不会整页刷新，点击也不会再冒泡到外层。

\`\`\`vue
<template>
  <form @submit.prevent="save" @click.stop>
    <button>保存</button>
  </form>
</template>
<script>
export default {
  methods: { save() { console.log('ok'); } },
};
<\/script>
\`\`\`

### once、self、capture 控制听几次、听谁

\`once\` 只跑第一次点击，\`self\` 只有点在这个 \`div\` 自己身上才跑，\`capture\` 在捕获阶段就先听到。

\`\`\`vue
<template>
  <div @click.capture="onWrap" @click.self="onSelf">
    <button @click.once="onBtn">一次</button>
  </div>
</template>
<script>
export default {
  methods: {
    onWrap() { console.log('外层捕获'); },
    onSelf() { console.log('点到自己'); },
    onBtn() { console.log('按钮'); },
  },
};
<\/script>
\`\`\`

### 按键和系统键

只按回车时打出「提交」，按住 Ctrl 再点才打出「多选」，Ctrl 还加了 Shift 时 \`.exact\` 不会触发。

\`\`\`vue
<template>
  <div>
    <input @keyup.enter="submit">
    <button @click.ctrl.exact="pick">多选</button>
  </div>
</template>
<script>
export default {
  methods: {
    submit() { console.log('提交'); },
    pick() { console.log('多选'); },
  },
};
<\/script>
\`\`\`

### v-model 把控件和字段连起来

你打什么，\`name\` 就是什么，默认等于 \`:value\` 加上 \`@input\`。

\`\`\`vue
<template>
  <input v-model="name">
</template>
<script>
export default {
  data() { return { name: '' }; },
};
<\/script>
\`\`\`

### lazy、number、trim

名字去掉首尾空格，年龄是数字，备注要失焦或回车后才写回 \`note\`。

\`\`\`vue
<template>
  <div>
    <input v-model.trim="name">
    <input v-model.number="age" type="number">
    <input v-model.lazy="note">
  </div>
</template>
<script>
export default {
  data() { return { name: '', age: 0, note: '' }; },
};
<\/script>
\`\`\`

### 勾选、单选和下拉都用 v-model

勾上苹果后 \`picked\` 是 \`['苹果']\`，选「男」后 \`gender\` 是「男」，城市选杭州后 \`city\` 是 \`hz\`。

\`\`\`vue
<template>
  <div>
    <input type="checkbox" value="苹果" v-model="picked">
    <input type="radio" value="男" v-model="gender">
    <select v-model="city">
      <option value="hz">杭州</option>
    </select>
  </div>
</template>
<script>
export default {
  data() {
    return { picked: [], gender: '', city: '' };
  },
};
<\/script>
\`\`\`

## 中级

### 列表用 v-for，key 用稳定 id

页面上是一行「苹果」，再 \`push\` 一条新对象会多一行，\`:key\` 让 Vue 认出原来那一行。

\`\`\`vue
<template>
  <ul>
    <li v-for="item in list" :key="item.id">{{ item.name }}</li>
  </ul>
</template>
<script>
export default {
  data() {
    return { list: [{ id: 1, name: '苹果' }] };
  },
};
<\/script>
\`\`\`

### 需要序号时单独接索引

第一行显示「1. 苹果」，索引从 0 开始，不要拿它当 \`:key\`。

\`\`\`vue
<template>
  <ul>
    <li v-for="(item, index) in list" :key="item.id">
      {{ index + 1 }}. {{ item.name }}
    </li>
  </ul>
</template>
<script>
export default {
  data() {
    return { list: [{ id: 1, name: '苹果' }] };
  },
};
<\/script>
\`\`\`

### 遍历对象时带上键

会列出 \`name Ada\` 这样的行，顺序跟枚举键的顺序走，要排序就先把键放进数组。

\`\`\`vue
<template>
  <ul>
    <li v-for="(value, key) in user" :key="key">{{ key }} {{ value }}</li>
  </ul>
</template>
<script>
export default {
  data() { return { user: { name: 'Ada', city: '杭州' } }; },
};
<\/script>
\`\`\`

### 数字范围从 1 数起

三个 \`span\` 的文字是 1、2、3，不是从 0 开始。

\`\`\`vue
<template>
  <div>
    <span v-for="n in 3" :key="n">{{ n }}</span>
  </div>
</template>
\`\`\`

### 多行重复时把 v-for 放在 template 上

每个 \`item\` 产出一个 \`dt\` 和一个 \`dd\`，外面没有多余包裹，\`key\` 放在真实节点上。

\`\`\`vue
<template>
  <dl>
    <template v-for="item in list">
      <dt :key="item.id">{{ item.name }}</dt>
      <dd :key="item.id + '-d'">{{ item.note }}</dd>
    </template>
  </dl>
</template>
<script>
export default {
  data() {
    return { list: [{ id: 1, name: '苹果', note: '红的' }] };
  },
};
<\/script>
\`\`\`

### 不要把 v-if 和 v-for 写在同一个标签上

Vue 2 先循环再判断，每一项都会先生成；只渲染 \`on\` 为 true 的行时，先在计算属性里滤好。

\`\`\`js
computed: {
  visible() {
    return this.list.filter((item) => item.on);
  },
},
\`\`\`

### 用下标当 key 会串状态

插入或删除之后，输入框里的字会跟错行，\`:key\` 改成每行自己的 \`id\`。

\`\`\`vue
<template>
  <input
    v-for="item in list"
    :key="item.id"
    v-model="item.name"
  >
</template>
<script>
export default {
  data() {
    return { list: [{ id: 1, name: '苹果' }] };
  },
};
<\/script>
\`\`\`

### v-text 替换整个文本

段落里只有「公告」，和 \`{{ title }}\` 效果一样，标签内部原来的字会被盖掉。

\`\`\`vue
<template>
  <p v-text="title"></p>
</template>
<script>
export default {
  data() { return { title: '公告' }; },
};
<\/script>
\`\`\`

### v-html 插入 HTML

页面上是粗体的「你好」，字符串里的 \`v-if\` 不会变成指令，只放你信任的内容。

\`\`\`vue
<template>
  <p v-html="raw"></p>
</template>
<script>
export default {
  data() { return { raw: '<b>你好</b>' }; },
};
<\/script>
\`\`\`

### v-once 只渲染第一次

第一次显示出「公告」之后，再把 \`title\` 改成别的，这段也不动。

\`\`\`vue
<template>
  <p v-once>{{ title }}</p>
</template>
<script>
export default {
  data() { return { title: '公告' }; },
};
<\/script>
\`\`\`

### v-pre 跳过编译

页面上原样显示 \`{{ title }}\`，这个节点和它里面的内容都不会被当成模板。

\`\`\`vue
<template>
  <p v-pre>{{ title }}</p>
</template>
\`\`\`

### v-cloak 挡住未编译的插值

编译完成前这段是隐藏的，避免先闪出双花括号，样式要写在组件外面或没加 \`scoped\` 的样式里，选择器才碰得到。

\`\`\`vue
<template>
  <p v-cloak>{{ title }}</p>
</template>
<style>
[v-cloak] { display: none; }
</style>
\`\`\`

## 高级

### bind 在指令绑上时执行一次

元素一绑上就有 \`data-mark="开"\`，这时节点可能还没插入文档。

\`\`\`js
directives: {
  mark: {
    bind(el, binding) {
      el.setAttribute('data-mark', binding.value);
    },
  },
},
\`\`\`

### inserted 在插入父节点后执行

这个输入框一出现就会聚焦，聚焦要等节点进了文档，所以放 \`inserted\` 而不是 \`bind\`。

\`\`\`vue
<template>
  <input v-focus>
</template>
<script>
export default {
  directives: {
    focus: {
      inserted(el) { el.focus(); },
    },
  },
};
<\/script>
\`\`\`

### update 在组件更新时执行

绑定值从 1 改成 2 时，文字变成 2，此时子组件未必已经更新完。

\`\`\`js
directives: {
  showNum: {
    update(el, binding) {
      el.textContent = binding.value;
    },
  },
},
\`\`\`

### componentUpdated 等子节点也更新完

子组件渲染完才打印文字，要读子组件画出来的内容时用这个钩子，而不是 \`update\`。

\`\`\`js
directives: {
  afterKids: {
    componentUpdated(el) {
      console.log(el.textContent);
    },
  },
},
\`\`\`

### unbind 在指令拆除时执行

元素上的指令拿掉或元素销毁时，把 \`bind\` 里加上的点击监听拆掉。

\`\`\`js
directives: {
  tap: {
    bind(el) {
      el._onTap = () => console.log('点了');
      el.addEventListener('click', el._onTap);
    },
    unbind(el) {
      el.removeEventListener('click', el._onTap);
    },
  },
},
\`\`\`

### 参数和修饰符在 binding 上

\`v-pin:top.right="12"\` 会打出 \`top\`、\`true\` 和 \`12\`，分别是参数、修饰符和值。

\`\`\`vue
<template>
  <p v-pin:top.right="12"></p>
</template>
<script>
export default {
  directives: {
    pin: {
      bind(el, binding) {
        console.log(binding.arg, binding.modifiers.right, binding.value);
      },
    },
  },
};
<\/script>
\`\`\`

### 全局指令所有组件都能用

任何模板里的 \`<input v-focus>\` 都会在插入后聚焦，注册要放在 \`new Vue\` 之前。

\`\`\`js
import Vue from 'vue';

Vue.directive('focus', {
  inserted(el) { el.focus(); },
});
\`\`\`

### 组件上的 .native 听根元素

\`@click\` 听的是子组件 \`$emit('click')\`，加上 \`.native\` 才听子组件根节点的原生点击，并打出「根被点了」。

\`\`\`vue
<template>
  <panel @click.native="onRoot" />
</template>
<script>
export default {
  methods: { onRoot() { console.log('根被点了'); } },
};
<\/script>
\`\`\`

### 可以给按键起别名

注册之后 \`@keyup.f1\` 会在按下 F1 时调用 \`help\`，这套 \`keyCodes\` 只在 Vue 2 里有。

\`\`\`js
import Vue from 'vue';
Vue.config.keyCodes.f1 = 112;
\`\`\`

### passive 告诉浏览器不会阻止默认行为

滚动监听加上 \`.passive\`，浏览器可以不等回调就滚动；它不能和 \`.prevent\` 一起用。

\`\`\`vue
<template>
  <div @touchmove.passive="onMove"></div>
</template>
<script>
export default {
  methods: { onMove() { console.log('移动'); } },
};
<\/script>
\`\`\`

### 多选下拉对应一个数组

按住系统多选键选中两项后，\`cities\` 是 \`['hz', 'sh']\`。

\`\`\`vue
<template>
  <select v-model="cities" multiple>
    <option value="hz">杭州</option>
    <option value="sh">上海</option>
  </select>
</template>
<script>
export default {
  data() { return { cities: [] }; },
};
<\/script>
\`\`\`

## 看完你应该能

- 用 \`v-if\` / \`v-else-if\` / \`v-else\` 和 \`v-show\` 各写一处显隐，并说清谁会拆掉 DOM。
- 用 \`v-for\` 和稳定的 \`:key\` 渲染列表、对象和数字范围，不把 \`v-if\` 写在同一个标签上。
- 写一个带 \`.prevent\`、\`.trim\`、\`.number\`、\`.lazy\` 的表单，并覆盖勾选、单选和下拉。
- 说清 \`v-text\`、\`v-html\`、\`v-once\`、\`v-pre\`、\`v-cloak\` 各自留下什么。
- 给一个自定义指令写上 \`bind\`、\`inserted\`、\`update\`、\`componentUpdated\` 和 \`unbind\`。
`,xe=`# 5. 组件通信

**版本：≥2.0。** \`provide\` / \`inject\` **≥2.2**，\`.sync\` **≥2.3**，\`v-slot\` **≥2.6**（旧的 \`slot-scope\` **≥2.1**）。父传子用 props，子通知父用 \`$emit\`，父往坑位里填内容用插槽。

## 入门

### 局部登记后就能当标签用

父组件写出 \`<greeting />\` 时，页面上是子组件那一行字，登记写在使用它的父组件上。

\`\`\`vue
<template>
  <greeting />
</template>
<script>
import Greeting from './Greeting.vue';
export default {
  components: { Greeting },
};
<\/script>
\`\`\`

### 全局登记对所有实例可见

\`Vue.component\` 之后，任何模板都能写 \`<greeting />\`，名字容易撞车，日常用局部登记。

\`\`\`js
import Vue from 'vue';

Vue.component('greeting', {
  render(h) { return h('p', '你好'); },
});
\`\`\`

### props 把父组件的数据传下来

父组件写 \`<greeting title="你好" />\` 时，这里显示「你好」。

\`\`\`vue
<template>
  <p>{{ title }}</p>
</template>
<script>
export default {
  props: ['title'],
};
<\/script>
\`\`\`

### 模板里的属性名用连字符

脚本里叫 \`fullName\`，模板里写 \`full-name\`，父组件传入「张三」时段落显示张三。

\`\`\`vue
<template>
  <p>{{ fullName }}</p>
</template>
<script>
export default {
  props: ['fullName'],
};
<\/script>
\`\`\`

### 数据从父流到子

子组件显示的是父组件当前的 \`title\`，父组件把 \`title\` 改成「新周报」后，子组件这行字跟着变。

\`\`\`vue
<template>
  <task-item :title="title" />
</template>
<script>
import TaskItem from './TaskItem.vue';
export default {
  components: { TaskItem },
  data() { return { title: '周报' }; },
};
<\/script>
\`\`\`

## 初级

### props 写上类型和是否必填

没传 \`size\` 时按 16，没传 \`title\` 时开发模式会报警。

\`\`\`js
props: {
  title: { type: String, required: true },
  size: { type: Number, default: 16 },
},
\`\`\`

### 多种类型和自定义校验

\`level\` 只能是 1、2、3，传 4 时开发模式会报警，\`id\` 允许数字或字符串。

\`\`\`js
props: {
  id: { type: [Number, String], required: true },
  level: {
    type: Number,
    validator(v) { return v >= 1 && v <= 3; },
  },
},
\`\`\`

### 数组和对象的默认值必须是函数

每个实例拿到自己的空数组，写成 \`default: []\` 时，一个子组件 \`push\` 会影响到别的实例。

\`\`\`js
props: {
  list: { type: Array, default: () => [] },
},
\`\`\`

### 子组件用 $emit 把结果交回去

父组件写 \`@save="onSave"\` 时，\`onSave\` 会收到这份标题。

\`\`\`vue
<template>
  <button @click="save">保存</button>
</template>
<script>
export default {
  props: ['title'],
  methods: {
    save() { this.$emit('save', this.title); },
  },
};
<\/script>
\`\`\`

### 事件名用小写加连字符

父组件听 \`@name-change\`，子组件抛出的字符串要和它一致，全写成驼峰时在页面模板里可能对不上。

\`\`\`js
methods: {
  rename(v) { this.$emit('name-change', v); },
},
\`\`\`

### 要改显示就复制一份 prop

输入框改的是 \`inner\`，开发模式不会因为改 prop 报警，父组件的 \`title\` 仍保持原值，直到你再 \`$emit\`。

\`\`\`js
export default {
  props: ['title'],
  data() { return { inner: this.title }; },
  watch: {
    title(v) { this.inner = v; },
  },
};
\`\`\`

### 默认插槽留下一块空位

父组件写成 \`<card title="公告">今晚维护</card>\` 时，标题下是「今晚维护」，什么都不写就显示「暂无内容」。

\`\`\`vue
<template>
  <section>
    <h1>{{ title }}</h1>
    <slot>暂无内容</slot>
  </section>
</template>
<script>
export default {
  props: ['title'],
};
<\/script>
\`\`\`

### 具名插槽把坑位分开

页脚那一块只进 \`name="footer"\` 的槽，2.6 之前父组件写成 \`<template slot="footer">页脚</template>\`。

\`\`\`vue
<template>
  <section>
    <slot name="header">标题</slot>
    <slot />
    <slot name="footer" />
  </section>
</template>
\`\`\`

### 2.6 起用具名的 v-slot

\`#footer\` 是 \`v-slot:footer\` 的简写，页脚位置显示「页脚」。

\`\`\`vue
<template>
  <card>
    <template v-slot:header>标题</template>
    <template #footer>页脚</template>
  </card>
</template>
\`\`\`

## 中级

### slot-scope 把子组件的一行交回父组件

每一行用父组件自己的写法显示名字，这是 2.1 的作用域插槽。

\`\`\`vue
<template>
  <base-list :rows="rows">
    <template slot="item" slot-scope="{ row }">{{ row.name }}</template>
  </base-list>
</template>
<script>
export default {
  data() { return { rows: [{ name: 'Ada' }] }; },
};
<\/script>
\`\`\`

### v-slot 解构出同一份数据

2.6 及以上会显示 Ada，子组件在槽上写的是 \`<slot name="item" :row="item" />\`。

\`\`\`vue
<template>
  <base-list :rows="rows">
    <template #item="{ row }">{{ row.name }}</template>
  </base-list>
</template>
<script>
export default {
  data() { return { rows: [{ name: 'Ada' }] }; },
};
<\/script>
\`\`\`

### 插槽里的表达式用父组件的数据

\`note\` 是父组件的「周五前」，子组件自己的同名字段在这段文字里读不到，子组件的数据要经作用域插槽传出来。

\`\`\`vue
<template>
  <task-item :title="title">{{ note }}</task-item>
</template>
<script>
import TaskItem from './TaskItem.vue';
export default {
  components: { TaskItem },
  data() { return { title: '周报', note: '周五前' }; },
};
<\/script>
\`\`\`

### .sync 同步一个字段

子组件 \`$emit('update:title', v)\` 时，父组件的 \`title\` 变成 \`v\`，等价于 \`:title\` 再加 \`@update:title\`。

\`\`\`vue
<template>
  <editor :title.sync="title" />
</template>
<script>
export default {
  data() { return { title: '周报' }; },
};
<\/script>
\`\`\`

### 组件上的 v-model 默认是 value 和 input

父组件 \`<agree v-model="ok">\` 时，勾选把 \`ok\` 设成新的布尔值。

\`\`\`js
export default {
  props: ['value'],
  methods: {
    toggle() { this.$emit('input', !this.value); },
  },
};
\`\`\`

### model 选项改掉 prop 和事件名

父组件仍写 \`v-model\`，子组件实际接收 \`checked\`，抛出的是 \`change\`。

\`\`\`js
export default {
  model: { prop: 'checked', event: 'change' },
  props: ['checked'],
  methods: {
    toggle() { this.$emit('change', !this.checked); },
  },
};
\`\`\`

### 动态组件按名字换一块界面

\`cur\` 为 \`Draft\` 时显示草稿组件，改成 \`Sent\` 就换成已发送组件，被换掉的那一个会销毁。

\`\`\`vue
<template>
  <component :is="cur" />
</template>
<script>
import Draft from './Draft.vue';
import Sent from './Sent.vue';
export default {
  components: { Draft, Sent },
  data() { return { cur: 'Draft' }; },
};
<\/script>
\`\`\`

### keep-alive 留下切走的实例

点到「已发送」再点回「草稿」，草稿里的输入还在，第一次进入会走 \`mounted\`，之后再显示走 \`activated\`。

\`\`\`vue
<template>
  <div>
    <button @click="cur = 'Draft'">草稿</button>
    <button @click="cur = 'Sent'">已发送</button>
    <keep-alive><component :is="cur" /></keep-alive>
  </div>
</template>
<script>
import Draft from './Draft.vue';
import Sent from './Sent.vue';
export default {
  components: { Draft, Sent },
  data() { return { cur: 'Draft' }; },
};
<\/script>
\`\`\`

### include、exclude 和 max 控制缓存谁

只有名字是 \`Draft\` 的组件会被缓存，缓存个数超过 2 时丢掉最久没访问的那个。

\`\`\`vue
<template>
  <keep-alive include="Draft" :max="2">
    <component :is="cur" />
  </keep-alive>
</template>
\`\`\`

### 换 key 可以清空子组件内部状态

\`item.id\` 从 1 变成 2 时，子组件会拆掉重建，里面的输入回到初始值。

\`\`\`vue
<template>
  <task-item :key="item.id" :title="item.title" />
</template>
\`\`\`

## 高级

### $refs 在挂载后指向节点或子实例

\`mounted\` 里 \`this.$refs.box\` 是这个段落的 DOM，\`this.$refs.editor\` 是子组件实例，挂载前是空的。

\`\`\`vue
<template>
  <div>
    <p ref="box">{{ title }}</p>
    <editor ref="editor" />
  </div>
</template>
<script>
import Editor from './Editor.vue';
export default {
  components: { Editor },
  data() { return { title: '公告' }; },
  mounted() { console.log(this.$refs.box.textContent); },
};
<\/script>
\`\`\`

### v-for 上的 ref 是数组

\`mounted\` 里 \`this.$refs.row\` 是两段段落组成的数组，顺序和当前列表一致。

\`\`\`vue
<template>
  <p v-for="item in list" :key="item.id" ref="row">{{ item.name }}</p>
</template>
<script>
export default {
  data() {
    return { list: [{ id: 1, name: '苹果' }, { id: 2, name: '梨' }] };
  },
};
<\/script>
\`\`\`

### $parent 能摸到父实例，平时别用

子组件里 \`this.$parent.title\` 能读到父组件的标题，这样调用在模板里看不出数据从哪来，层数一变就会断。

\`\`\`js
methods: {
  read() { console.log(this.$parent.title); },
},
\`\`\`

### $children 是当前的子组件实例列表

\`this.$children[0]\` 可能是第一个子组件，顺序不稳定，也不包括普通 DOM，列表变化不会像 \`data\` 那样驱动模板，父子通信用 props 和 \`$emit\`。

\`\`\`js
mounted() {
  console.log(this.$children.length);
},
\`\`\`

### provide 和 inject 跨多层传对象

子孙组件 \`inject: ['theme']\` 后，\`theme.color\` 是红色，改 \`this.theme.color\` 子孙会更新，因为传下去的是同一个对象。

\`\`\`js
provide() {
  return { theme: this.theme };
},
data() {
  return { theme: { color: 'red' } };
},
\`\`\`

### 换成全新对象时 inject 不会跟着换

执行 \`reset\` 后，子孙拿到的仍是旧的 \`theme\`，2.x 的 provide 不跟踪这次替换，只隔一层时改用 props。

\`\`\`js
methods: {
  reset() { this.theme = { color: 'blue' }; },
},
\`\`\`

### 没声明的属性会落到根元素上

父组件写 \`<panel id="side" title="公告" />\`，\`title\` 是 prop，\`id\` 会出现在子组件的根节点上。

\`\`\`js
export default {
  props: ['title'],
};
\`\`\`

### inheritAttrs 关掉自动落到根上

根节点不再自动带上 \`id\`，再由 \`v-bind="$attrs"\` 绑到内部真正的输入框上。

\`\`\`vue
<template>
  <label>
    {{ title }}
    <input v-bind="$attrs">
  </label>
</template>
<script>
export default {
  inheritAttrs: false,
  props: ['title'],
};
<\/script>
\`\`\`

### $listeners 收父组件传来的事件

父组件写 \`@save="onSave"\` 时，点这个内部按钮会进到 \`onSave\`，\`class\` 和 \`style\` 即使关掉了 \`inheritAttrs\` 仍会合并到根节点。

\`\`\`vue
<template>
  <div>
    <button v-on="$listeners">保存</button>
  </div>
</template>
\`\`\`

### 异步组件第一次用到才加载

第一次渲染到 \`<big-chart />\` 时才去下载，可以顺便给上加载中和失败时的组件。

\`\`\`js
components: {
  BigChart: () => ({
    component: import('./BigChart.vue'),
    loading: { template: '<p>加载中</p>' },
    delay: 200,
  }),
},
\`\`\`

### 组件调用自己时要有 name

\`TreeNode\` 可以在自己的模板里写 \`<tree-node>\`，用来画下一层子节点。

\`\`\`js
export default {
  name: 'TreeNode',
  props: { node: { type: Object, required: true } },
};
\`\`\`

### 读作用域插槽用 $scopedSlots

\`header\` 这个槽如果父组件填过函数，调用它并传入标题，页面上会用父组件的写法渲染，2.6 起普通槽也在 \`$scopedSlots\` 上。

\`\`\`js
render(h) {
  const slot = this.$scopedSlots.header;
  return h('header', slot ? slot({ title: this.title }) : this.title);
},
\`\`\`

## 看完你应该能

- 局部登记一个子组件，用带类型、默认值和校验的 props 把数据传进去。
- 在子组件里 \`$emit\`，让父组件接到载荷，并用 \`.sync\` 或 \`v-model\` 写回一个字段。
- 写默认插槽、具名插槽，以及 \`slot-scope\` 和 \`v-slot\` 两种作用域插槽。
- 用 \`<component :is>\` 和 \`<keep-alive>\` 切换一块界面，并知道缓存在什么时候不销毁。
- 在 \`mounted\` 里使用 \`$refs\`，说清为什么 \`$parent\` 和 \`$children\` 不适合当通信方式。
`,Se=`# 6. 响应式原理与陷阱（Vue 2 必读）

**版本：整条 2.x。** Vue 2 用 \`Object.defineProperty\` 跟踪数据。它只能跟踪创建时已经在的字段，所以有些赋值页面不刷新。这些限制在 Vue 3 的 Proxy 里基本没有了，维护 2.x 时仍然会碰到。

## 入门

### 已有字段装了 getter 和 setter

每点一次，按钮上的数字加 1，初始化时 Vue 给 \`n\` 装上了这对存取器，赋值就会安排更新。

\`\`\`vue
<template>
  <button @click="add">{{ n }}</button>
</template>
<script>
export default {
  data() { return { n: 0 }; },
  methods: { add() { this.n += 1; } },
};
<\/script>
\`\`\`

### 嵌套对象会一层层装上

\`user\` 和 \`name\` 都会变成访问器，把 \`name\` 改成 Bob 后，模板显示 Bob。

\`\`\`vue
<template>
  <p>{{ user.name }}</p>
</template>
<script>
export default {
  data() { return { user: { name: 'Ada' } }; },
  methods: { rename() { this.user.name = 'Bob'; } },
};
<\/script>
\`\`\`

### 读值的时候登记依赖

模板读过 \`n\`，这份渲染就被记在 \`n\` 名下，以后 \`n\` 被赋值，就通知它再画一次。

\`\`\`vue
<template>
  <p>{{ n }}</p>
</template>
<script>
export default {
  data() { return { n: 1, extra: 2 }; },
};
<\/script>
\`\`\`

### 没人读过的字段不会驱动这块模板

把 \`extra\` 改成 3，段落仍显示 1，因为渲染时没读 \`extra\`，它的 setter 没有这份渲染可通知。

\`\`\`js
methods: {
  touch() { this.extra = 3; },
},
\`\`\`

### 替换整个对象会走已有字段的 setter

\`user\` 本身是响应式字段，整份换成新对象后，模板显示 18。

\`\`\`js
methods: {
  grow() { this.user = { name: 'Ada', age: 18 }; },
},
\`\`\`

## 初级

### 后加的键没有 setter

\`age\` 写进了内存，模板仍不出现 18，因为初始化时对象上还没有这个键。

\`\`\`js
methods: {
  grow() { this.user.age = 18; },
},
\`\`\`

### $set 补上访问器并通知更新

模板 \`{{ user.age }}\` 会显示 18，\`this.$set\` 就是 \`Vue.set\`。

\`\`\`js
methods: {
  grow() { this.$set(this.user, 'age', 18); },
},
\`\`\`

### 事先占位就不用 $set

\`age\` 一开始就是 \`null\`，后来直接赋值，模板从空变成 18。

\`\`\`js
data() {
  return { user: { name: 'Ada', age: null } };
},
methods: {
  grow() { this.user.age = 18; },
},
\`\`\`

### $delete 删掉键并通知视图

模板里的年龄会消失，用 \`delete this.user.age\` 只会改内存，画面还留着 18。

\`\`\`js
methods: {
  clearAge() { this.$delete(this.user, 'age'); },
},
\`\`\`

### 数组的变更方法被包装过

每点一次多一段「新」，\`push\`、\`pop\`、\`shift\`、\`unshift\`、\`splice\`、\`sort\`、\`reverse\` 都会触发更新。

\`\`\`vue
<template>
  <div>
    <button @click="add">加一条</button>
    <p v-for="item in list" :key="item.id">{{ item.name }}</p>
  </div>
</template>
<script>
export default {
  data() { return { list: [] }; },
  methods: {
    add() { this.list.push({ id: Date.now(), name: '新' }); },
  },
};
<\/script>
\`\`\`

### 按下标赋值不会更新

\`this.list[0] = item\` 不走包装过的方法，第一行文字不动，改成 \`splice\` 才会换成新内容。

\`\`\`js
methods: {
  replace(item) { this.list.splice(0, 1, item); },
},
\`\`\`

### 下标也可以用 $set

和第 0 项换成 \`item\` 的效果一样，列表会重画。

\`\`\`js
methods: {
  replace(item) { this.$set(this.list, 0, item); },
},
\`\`\`

### 改 length 不会拆掉节点

\`this.list.length = 0\` 之后，旧的段落还在，换成 \`this.list = []\` 页面上的列表才空。

\`\`\`js
methods: {
  clear() { this.list = []; },
},
\`\`\`

### 根上临时加的字段也不是响应式

\`this.extra = 1\` 不会让 \`{{ extra }}\` 出现，除非 \`extra\` 已经写在 \`data\` 的返回值里。

\`\`\`js
created() { this.extra = 1; },
\`\`\`

## 中级

### 谁在求值时读了字段，谁就是依赖

计算属性只读了 \`first\`，把 \`last\` 改成「四」时，\`full\` 仍是「张三」，不会重算。

\`\`\`js
computed: {
  full() { return this.first + '三'; },
},
\`\`\`

### 计算属性用脏标记做缓存

\`first\` 不变时，模板读两次 \`full\` 只会打出一次「算」，依赖变了才把脏标记设上并重算。

\`\`\`vue
<template>
  <p>{{ full }} {{ full }}</p>
</template>
<script>
export default {
  data() { return { first: '张' }; },
  computed: {
    full() {
      console.log('算');
      return this.first + '三';
    },
  },
};
<\/script>
\`\`\`

### 同一轮里改很多次，DOM 只更新一次

连续把 \`n\` 改成 1 再改成 2，页面不会闪过 1，最后只画出 2。

\`\`\`js
methods: {
  run() {
    this.n = 1;
    this.n = 2;
  },
},
\`\`\`

### 更新排进异步队列

赋值语句下面立刻读 \`textContent\`，常常还是旧文字，同一轮事件里的修改会合并成一次刷新。

\`\`\`js
methods: {
  add() {
    this.n += 1;
    console.log(this.$el.textContent);
  },
},
\`\`\`

### nextTick 在 DOM 更新之后执行

回调里的文字已经是新数字，\`this.$nextTick\` 也可以不传回调，返回一个 Promise。

\`\`\`js
methods: {
  add() {
    this.n += 1;
    this.$nextTick(() => {
      console.log(this.$el.textContent);
    });
  },
},
\`\`\`

### 组件按创建顺序刷新

父组件比子组件先创建，队列里父组件的更新排在子组件前面，所以父级先补 DOM。

\`\`\`js
methods: {
  add() {
    this.n += 1;
    this.childN += 1;
  },
},
\`\`\`

### 换新数组会触发，因为换的是字段本身

\`filter\` 返回的新数组赋回 \`list\`，走的是 \`list\` 的 setter，不合条件的行会从页面消失。

\`\`\`js
methods: {
  onlyOn() {
    this.list = this.list.filter((item) => item.on);
  },
},
\`\`\`

### 数组里的对象，已有字段仍然是响应式

\`push\` 进去的 \`name\` 会被装上访问器，之后改 \`this.list[0].name\` 页面会变，再给这个对象加新键则还是要 \`$set\`。

\`\`\`js
methods: {
  rename() { this.list[0].name = '梨'; },
},
\`\`\`

### 深度侦听听不到后加的键

\`user\` 上后来写的 \`age\` 没有 getter，\`deep\` 遍历时碰不到它，回调不会跑，先 \`$set\` 再改值才能听到。

\`\`\`js
watch: {
  user: {
    handler() { console.log('变了'); },
    deep: true,
  },
},
\`\`\`

## 高级

### Vue.observable 做出一份共享的响应式对象

任何一个在计算属性里读了 \`store.n\` 的组件，都会在 \`add\` 之后更新，这是 2.6 起的 API。

\`\`\`js
import Vue from 'vue';
export const store = Vue.observable({ n: 0 });
export function add() { store.n += 1; }
\`\`\`

### 共享对象后加键仍然要 Vue.set

直接写 \`store.age = 18\` 往往不更新，\`Vue.set\` 会补上访问器，读 \`store.age\` 的模板才会出现 18。

\`\`\`js
import Vue from 'vue';
Vue.set(store, 'age', 18);
\`\`\`

### $forceUpdate 不会补上缺失的字段

它只让当前组件再渲染一次，新键还是没有 getter，下一次同样的 \`this.user.age = 18\` 仍然不刷新。

\`\`\`js
methods: {
  grow() {
    this.user.age = 18;
    this.$forceUpdate();
  },
},
\`\`\`

### 不驱动界面的缓存不要放进 data

\`this._cache\` 没有访问器，往里塞结果不会引起渲染，适合放请求去重这种内部数据。

\`\`\`js
created() { this._cache = Object.create(null); },
methods: {
  remember(id, value) { this._cache[id] = value; },
},
\`\`\`

### Object.freeze 的对象不会被观测

\`user\` 被冻住之后，Vue 不会给 \`name\` 装 setter，再改名字页面也不动，适合纯展示的大列表。

\`\`\`js
data() {
  return { user: Object.freeze({ name: 'Ada' }) };
},
\`\`\`

### nextTick 也可以用静态方法

不在组件里时用 \`Vue.nextTick\`，回调同样排在这次 DOM 更新之后，里面再读高度才是新的。

\`\`\`js
import Vue from 'vue';

Vue.nextTick(() => {
  console.log(document.body.offsetHeight);
});
\`\`\`

### created 里预约的 nextTick 能看到首次渲染

\`created\` 同步执行完才会轮到微任务，所以回调里的 \`textContent\` 已经是「公告」。

\`\`\`js
created() {
  this.$nextTick(() => {
    console.log(this.$el.textContent);
  });
},
\`\`\`

### 计算属性依赖的是这次真正读到的字段

\`showLast\` 为 false 时，改 \`last\` 不会重算 \`full\`，因为这次求值没碰 \`last\`。

\`\`\`js
computed: {
  full() {
    return this.showLast ? this.first + this.last : this.first;
  },
},
\`\`\`

### 同一组件的多次赋值合成一个渲染任务

十次 \`push\` 放在一个方法里，队列里这个组件只登记一次，页面一次画出十条，不会闪十次。

\`\`\`js
methods: {
  addMany() {
    for (let i = 0; i < 10; i += 1) {
      this.list.push({ id: i, name: '新' });
    }
  },
},
\`\`\`

## 看完你应该能

- 说明 \`Object.defineProperty\` 只在初始化时给已有字段装 getter 和 setter。
- 用 \`$set\` 给对象补字段，用 \`$delete\` 删字段，用 \`push\` 或 \`splice\` 改列表。
- 认出下标赋值、改 \`length\`、给根实例临时加字段这三种页面不刷新的写法。
- 说清渲染时谁读了字段谁就被收集，计算属性为什么会缓存。
- 在要读取新 DOM 时使用 \`$nextTick\`，并知道同一轮里的多次修改只会刷新一次。
`,Ce="# 7. 生命周期、混入、内置组件\n\n**版本：≥2.0。** `errorCaptured` **≥2.5**。组件从创建到销毁会按固定顺序调用钩子。请求、定时器、第三方 DOM 库，都要挂在对的钩子上，离开时拆掉。\n\n## 入门\n\n`created` 时，`data` 和 `props` 已经能用，DOM 还没有。`mounted` 时，`$el` 已经在页面上。\n\n```vue\n<template>\n  <p>{{ text }}</p>\n</template>\n<script>\nexport default {\n  data() {\n    return { text: '加载前' };\n  },\n  mounted() {\n    this.text = '已挂上页面';\n  },\n};\n<\/script>\n```\n\n`mounted` 跑完后，这段话是「已挂上页面」，`this.$el` 就是这个 `<p>`。在 `created` 里访问 `this.$el` 还不行。\n\n顺序可以先记四段：`beforeCreate` → `created` → `beforeMount` → `mounted`，更新是 `beforeUpdate` → `updated`，销毁是 `beforeDestroy` → `destroyed`。Vue 3 把最后两个改名为 `beforeUnmount` / `unmounted`，读 2.x 代码时认 2 的名字。被 `<keep-alive>` 缓存时，切走走 `deactivated`，再回来走 `activated`，这两次都不会再跑创建和销毁。\n\n| 钩子 | 此时已经有什么 | 适合做什么 |\n| --- | --- | --- |\n| `beforeCreate` | 还没有 `data`、`methods` | 几乎不写业务 |\n| `created` | `data`、`props`、`methods` 可用，没有 DOM | 请求、读 props |\n| `beforeMount` | 模板已编译，还没挂到页面 | 很少用 |\n| `mounted` | `$el` 已在页面上 | 量尺寸、聚焦、绑第三方 DOM |\n| `beforeUpdate` | 数据变了，DOM 还是旧的 | 不要在这里改数据 |\n| `updated` | DOM 已按新数据补好 | 只观察，不要再改 `data` |\n| `beforeDestroy` | 实例仍可用，即将拆掉 | 清定时器、解绑监听 |\n| `destroyed` | 指令、监听已拆，实例不可再用 | 很少再做事 |\n| `activated` / `deactivated` | 只在 `keep-alive` 里 | 第二次打开要刷新的请求 |\n\n改完数据、要等 DOM 更新后再量高度，用 `this.$nextTick(fn)`。它排进更新队列的后面。在 `created` 里 `$nextTick` 也等不到 `$el`，量高度仍要放 `mounted`。\n\n## 初级\n\n不用碰 DOM 的请求放 `created`，组件一创建就开始，不必等渲染。\n\n```js\ncreated() {\n  this.load();\n},\nmethods: {\n  load() { console.log(this.title); },\n},\n```\n\n控制台能打出 `title`。此时还没有 `$el`，不要在 `load` 里量高度。\n\n定时器和 `window` 监听一定要拆。\n\n```js\nmounted() {\n  this.timer = setInterval(this.tick, 1000);\n},\nbeforeDestroy() {\n  clearInterval(this.timer);\n},\n```\n\n组件留在页面上时，每秒调用一次 `tick`。路由离开、`v-if` 变成 false，定时器停。\n\n更新钩子用来观察「DOM 已经按新数据补好了」。\n\n```js\nupdated() {\n  console.log(this.$el.textContent);\n},\n```\n\n数据引起的这次 DOM 更新结束后，日志是新文字。\n\n最常见的一个错：在 `updated` 里再改 `data`。改数据会再次更新，钩子又会改数据，页面卡死。同样，只在 `mounted` 里 `addEventListener` 或 `setInterval`，离开组件时不拆，下次进来会再绑一份。\n\n钩子不要写成箭头函数，否则没有组件的 `this`。`beforeCreate` 里也还没有 `data`，读 `this.title` 要等 `created`。\n\n## 中级\n\n标签页来回切、输入还要留着，用内置的 `<keep-alive>` 包住动态组件。\n\n```vue\n<template>\n  <div>\n    <button @click=\"cur = 'Draft'\">草稿</button>\n    <button @click=\"cur = 'Sent'\">已发送</button>\n    <keep-alive><component :is=\"cur\" /></keep-alive>\n  </div>\n</template>\n<script>\nimport Draft from './Draft.vue';\nimport Sent from './Sent.vue';\nexport default {\n  components: { Draft, Sent },\n  data() { return { cur: 'Draft' }; },\n};\n<\/script>\n```\n\n点「已发送」再点回「草稿」，草稿里的输入还在。切走时走 `deactivated`，不会走 `destroyed`。再显示时走 `activated`，不会再走 `mounted`。\n\n什么时候用：同一组面板反复出现，表单或滚动位置要保留。`:include` 可以只缓存列出的组件名，`:max` 限制个数。什么时候别用：每次进入都要重新请求、旧状态必须扔掉的页面。包了 `keep-alive` 却只在 `mounted` 里拉数，第二次打开不会再请求。拉数放到 `activated`，或在 `activated` 里按需要刷新。\n\n`<router-view>` 外包一层 `<keep-alive>` 是同一套规则。没有缓存时，不要用 `activated` 代替 `mounted`。\n\n## 高级\n\n旧项目用 mixin 把一段 `created` 和几个方法塞进很多组件。\n\n```js\nconst logger = {\n  created() { console.log(this.$options.name); },\n  methods: { log(msg) { console.log(msg); } },\n};\nexport default {\n  name: 'Editor',\n  mixins: [logger],\n};\n```\n\n这个组件创建时会打出 `Editor`，模板里也能调用 `log`。合并时可以记这几条，读旧代码时才对得上：\n\n- 生命周期钩子会合并成数组，混入的先跑，组件自己的后跑。\n- `methods`、`components`、`directives` 同名时，组件自己的那份生效，混入里的那份悄悄没了。\n- `data` 是浅合并。同名字段也是组件自己的赢。嵌套对象不会深合并。\n- 全局 `Vue.mixin` 会进每个组件，包括第三方组件。新文件不要再加。\n\n你现在用不上也没关系，读到 `mixins: [...]` 时知道逻辑可能来自另一份对象。\n\n`errorCaptured`（≥2.5）能接住子孙组件渲染和 watcher 里的错误。返回 `false` 会阻止继续往上冒。用来上报即可，不必每个页面都写。\n\n```js\nerrorCaptured(err, vm, info) {\n  console.log(info, err);\n  return false;\n}\n```\n\n`info` 是错误来源的短字符串，例如渲染函数。它接不住事件处理器里没被 Vue 包住的异常，那些仍要自己 `try`。\n\n2.x 还有过滤器和事件总线，Vue 3 都去掉了。\n\n```vue\n<template>\n  <p>{{ price | currency }}</p>\n</template>\n<script>\nexport default {\n  filters: {\n    currency(v) { return '¥' + v; },\n  },\n};\n<\/script>\n```\n\n`price` 为 12 时，页面显示「¥12」。可以串联：`{{ price | currency | bracket }}`。新代码改成 `computed` 或方法。现在用不上过滤器也没关系。\n\n```js\nimport Vue from 'vue';\nVue.prototype.$bus = new Vue();\n```\n\n然后 `this.$bus.$on('refresh', this.load)`、`this.$bus.$emit('refresh')`。销毁时 `this.$bus.$off('refresh', this.load)`。这是旧代码的暗线，新的传递用 props、`$emit` 或 `provide`。\n\n`<transition>` 包住 `v-if` 可以做进入和离开的 CSS 动画，类名是 `v-enter`、`v-enter-active` 这一套。只做显隐时用不上也没关系。`errorCaptured`（≥2.5）能接住子孙组件的错误，用来上报，不必每个页面都写。\n\n## 看完你应该能\n\n- 把不依赖 DOM 的请求放进 `created`，把聚焦输入框放进 `mounted`。\n- 在 `beforeDestroy` 里清除自己启动的定时器。\n- 用 `<keep-alive>` 包一个动态组件，并在 `activated` 里补第二次打开要做的事。\n- 认出 `filters` 和 `$bus`，知道新代码不必再加。\n",we="# 8. Vue 2.7：收官与 Composition API 回移植\n\n**版本：≥2.7.0（2022-07）。** 这是 Vue 2 最后一个功能版本。前面的章节都用选项式 API。只有这一章用 `ref`、`setup` 和 `<script setup>`。响应式底下仍是 getter/setter，不是 Vue 3 的 Proxy。\n\n## 入门\n\n2.7 把组合式 API 收进了 `'vue'` 包。一段逻辑可以写成 `setup` 函数，再把要用的名字返回给模板。\n\n```vue\n<template>\n  <p>{{ n }}</p>\n</template>\n<script>\nimport { ref } from 'vue';\nexport default {\n  setup() {\n    const n = ref(1);\n    return { n };\n  },\n};\n<\/script>\n```\n\n页面显示 1。模板里写 `n` 就行，不用写 `n.value`。脚本里要读数字，才用 `n.value`。\n\n请从 `'vue'` 引入。项目如果还装着 `@vue/composition-api`，升到 2.7 后改成从 `'vue'` 引，并卸掉那个插件，避免两套实现叠在一起。\n\n这一层可以先不管：`<script setup>`、`watchEffect`、CSS 里的 `v-bind`、和 Vue 3 的差别。先让一个 `ref` 出现在模板上。选项式的 `data` 在 2.7 里仍然可用，旧文件不用为了这一章改写。\n\n## 初级\n\n`<script setup>` 里顶层的变量会自动给模板用，不必 `return`。\n\n计数：\n\n```vue\n<template>\n  <button @click=\"inc\">{{ n }}</button>\n</template>\n<script setup>\nimport { ref } from 'vue';\nconst n = ref(0);\nfunction inc() { n.value += 1; }\n<\/script>\n```\n\n每点一次，按钮上的数字加 1。\n\n派生值用 `computed`。脚本里读它的结果要 `.value`，模板里不用。\n\n```vue\n<template>\n  <p>{{ full }}</p>\n</template>\n<script setup>\nimport { ref, computed } from 'vue';\nconst first = ref('张');\nconst last = ref('三');\nconst full = computed(() => first.value + last.value);\n<\/script>\n```\n\n页面显示「张三」。只有 `first.value` 或 `last.value` 变了才会重算。\n\n跟着数据做事，用 `watch`。监听 ref 时，回调拿到的是里面的值。\n\n```vue\n<script setup>\nimport { ref, watch } from 'vue';\nconst keyword = ref('');\nwatch(keyword, (value) => {\n  console.log(value);\n});\n<\/script>\n```\n\n执行 `keyword.value = 'vue'` 后，控制台打出 `vue`。\n\n挂载钩子用 `onMounted`，对应选项式的 `mounted`。还有 `onBeforeUnmount` 等，名字按 Vue 3 的来，不是 `beforeDestroy`。\n\n```vue\n<script setup>\nimport { onMounted } from 'vue';\nonMounted(() => {\n  console.log('挂载了');\n});\n<\/script>\n```\n\n组件挂到页面上之后打印一次。\n\n最常见的一个错：在脚本里把 ref 当数字用。\n\n```js\nconst n = ref(0);\nn += 1;\n```\n\n`n` 还是那个 ref 对象，模板上的数字不变。改成 `n.value += 1`。模板里的 `{{ n }}` 保持不写 `.value`。\n\n## 中级\n\n一个要接收标题、还要向外报数字的按钮，在 2.7 里可以写成：\n\n```vue\n<template>\n  <button @click=\"inc\">{{ title }} {{ n }}</button>\n</template>\n<script setup>\nimport { ref } from 'vue';\nconst props = defineProps({ title: String });\nconst emit = defineEmits(['change']);\nconst n = ref(0);\nfunction inc() {\n  n.value += 1;\n  emit('change', props.title + n.value);\n}\n<\/script>\n```\n\n父组件传入 `title` 为「次数」时，按钮一开始是「次数 0」。点击后数字增加，并抛出 `change`，载荷是标题拼上新数字。\n\n什么时候用：仓库已经是 2.7，这段逻辑想写成独立函数，以后搬到 Vue 3 少改一层。同一个组件里可以继续留 `data`，再加一个 `setup`，不必一次改完。什么时候别用：依赖还是 2.6，`<script setup>` 编译不过。文件只有几个字段加一个点击时，留着选项式更直白，不必为了风格重写。\n\n`defineExpose({ n })` 让父组件的 `$refs` 能读到 `n`。默认 `<script setup>` 是封闭的，父组件拿不到里面的变量。没有 Vue 3.3 的 `defineOptions`，也没有 3.4 的 `defineModel`。\n\n## 高级\n\n`reactive` 在 2.7 里会改原来的对象，返回值就是它自己。新字段仍然不会自动被跟踪。\n\n```js\nimport { reactive, set } from 'vue';\nconst user = reactive({ name: 'Ada' });\nset(user, 'age', 18);\n```\n\n之后读 `user.age` 得到 18，模板也会更新。`user.age = 18` 经常仍然不更新页面。`reactive` 包过的数组，按下标赋值同样要 `set`，或继续用 `splice`。`readonly` 对后加字段也弱。这些和选项式那一章是同一套 getter/setter。\n\n样式可以直接绑一个 ref。这是 2.7 的 CSS `v-bind`。\n\n```vue\n<template>\n  <p class=\"title\">标题</p>\n</template>\n<script setup>\nimport { ref } from 'vue';\nconst color = ref('red');\n<\/script>\n<style>\n.title { color: v-bind(color); }\n</style>\n```\n\n段落是红色。把 `color.value` 改成 `'blue'`，字会变蓝。\n\n2.7 没有顶层 `await`，模板里也不能写 TypeScript。没有 `createApp`，没有 Teleport、多根节点和 Suspense。现在整仓都是选项式的话，这一章用不上也没关系。已有仓库若短期还留在 2，把版本钉在 2.7 的补丁上，例如 2.7.16，新功能别再堆进已经 EOL 的线上。能排期迁移时再升到 Vue 3。\n\n## 看完你应该能\n\n- 在 2.7 里用 `ref` 写一个点击加 1 的按钮，分清模板和脚本里要不要 `.value`。\n- 用 `computed` 和 `watch` 各写一处，从 `'vue'` 引入。\n- 用 `defineProps` 和 `defineEmits` 接一个标题并抛出事件。\n- 给 `reactive` 对象加新字段时调用 `set`，而不是直接赋值。\n",Te="# 9. Vue 2 生态\n\n页面能跑起来之后，路由、共享数据和构建工具才进场。Vue 2 配的是 **Vue Router 3** 和 **Vuex 3**。组件写法仍是选项式 API。\n\n## 入门\n\n路由做两件事：地址变了，就换掉页面中间那一块。模板里用两个内置标签。\n\n```vue\n<template>\n  <div>\n    <router-link to=\"/home\">首页</router-link>\n    <router-view />\n  </div>\n</template>\n```\n\n点「首页」后，地址变成 `/home`，`<router-view>` 里换成路由表里那个组件。`router-link` 渲染成一个链接，并给当前项加上高亮类。\n\n路由表是一组 `{ path, component }`。`path: '/home'` 对上首页组件时，地址变成 `/home`，中间那块就画出首页。入口里把路由实例交给根组件：`new Vue({ router, render: (h) => h(App) }).$mount('#app')`，并先 `Vue.use(VueRouter)`。没有 `router` 选项时，这两个标签不会工作。组件里用 `this.$router` 做跳转，用 `this.$route` 读当前地址。\n\n这一层可以先不管：导航守卫、Vuex、vue-cli 和 Vite 的差别。先让一个链接把中间区域换掉。\n\n## 初级\n\n在方法里跳转：\n\n```js\nmethods: {\n  go() { this.$router.push('/home'); },\n},\n```\n\n点击后地址变成 `/home`，`<router-view>` 换成对应组件。`replace` 是跳转但不留历史记录，浏览器后退不会回到这一页。\n\n路径参数放在 `this.$route` 上：\n\n```js\ncomputed: {\n  id() { return this.$route.params.id; },\n},\n```\n\n路由写成 `/user/:id`、地址是 `/user/3` 时，`id` 是字符串 `'3'`。拿它去请求详情。查询串在 `this.$route.query`。\n\n共享状态用 Vuex 3。改状态走 mutation，而且 mutation 是同步的。\n\n```js\nimport Vue from 'vue';\nimport Vuex from 'vuex';\nVue.use(Vuex);\nexport default new Vuex.Store({\n  state: { n: 0 },\n  mutations: { add(state) { state.n += 1; } },\n});\n```\n\n别处 `this.$store.commit('add')` 之后，`state.n` 是 1。请求放 `actions`，action 里再 `commit`。不要在 mutation 里写异步，开发工具的时间旅行会对不上。\n\n全局守卫拦一道导航：\n\n```js\nrouter.beforeEach((to, from, next) => {\n  if (to.path === '/admin') next('/home');\n  else next();\n});\n```\n\n访问 `/admin` 会改去 `/home`。`next` 一定要调用，不然地址变了、页面停住。组件内的 `beforeRouteEnter` 拿不到 `this`，要等 `next(vm => { ... })` 里的 `vm`。\n\n路由实例是 `new VueRouter({ mode: 'hash', routes })`。`routes` 里每一项的 `component` 仍是选项式组件。`getters` 负责派生，例如已完成的条数；组件用 `mapGetters` 去读。请求放在 `actions` 里，成功后再 `commit`，mutation 保持同步。\n\n安装时对主版本：`vue` 是 `2.x`，`vue-router` 和 `vuex` 都是 `3.x`。三位版本号写死在 `package.json` 里，避免一次安装跳到下一条大版本。\n\n最常见的一个错：在 Vue 2 项目里安装 Vue Router 4。4 的入口是 `createRouter`，给 Vue 3 用。2 的项目用 `vue-router@3`，写法是 `Vue.use(VueRouter)` 和 `new VueRouter({ routes })`。Vuex 同理：Vue 2 用 Vuex 3，不要装只适配 Vue 3 的 Vuex 4 却按 3 的教程混写。\n\n## 中级\n\n一个页面同时读仓库里的数字，并用 action 去改。这是列表页、购物车计数那种拼法。\n\n```vue\n<template>\n  <button @click=\"add\">{{ n }}</button>\n</template>\n<script>\nimport { mapState, mapActions } from 'vuex';\nexport default {\n  computed: mapState({ n: (s) => s.n }),\n  methods: mapActions(['add']),\n};\n<\/script>\n```\n\n按钮上是仓库里的 `n`。点击后走到名为 `add` 的 action。action 里 `commit` 一个 mutation，数字加 1，按钮跟着变。\n\n路由可以起名字：`{ path: '/home', name: 'home', component: Home }`，跳转写成 `this.$router.push({ name: 'home' })`。页面文件很大时，`component` 写成 `() => import('./Home.vue')`，第一次进入才下载。`beforeEach` 里要判断登录时，读已经有的用户信息，并且一定调用 `next`。\n\n仓库变大就拆 `modules`。组件里还有 `mapGetters`、`mapMutations`。getter 和组件的 `computed` 一样会缓存，里面不要发请求。\n\n什么时候用 Vuex：很多不相关的页面都要读、都要改的同一份数据，例如登录用户。什么时候别用：只有这一个表单用得到的输入，放组件的 `data`。路由参数已经在 `$route` 里，不必再抄进 Vuex。\n\n`mode: 'history'` 的地址没有 `#`。服务器要把未知路径回落到 `index.html`，否则刷新会 404。做不到这一点时用 `mode: 'hash'`。\n\n`router-link` 的当前项会带上 `router-link-active`。整段路径都对上时，再多一个 `router-link-exact-active`，样式写在布局组件里即可。\n\n嵌套路由写在 `children` 里。父组件的模板还要再放一个 `<router-view>`，子页面才有地方渲染。只有一层页面时，根上那一个 `<router-view>` 就够。\n\nVue 3 官方后来的共享状态库是 Pinia。你读的这份 2.x 仓库仍然是 Vuex 3 的 `state`、`getters`、`mutations`、`actions`、`modules`。\n\n## 高级\n\n构建工具决定 `.vue` 能不能编译。2 的时代默认是 **vue-cli 4/5**（底下是 webpack）。换到 Vite 时，插件要用 Vue 2 那一个。\n\n```js\nimport { createVuePlugin } from 'vite-plugin-vue2';\nexport default {\n  plugins: [createVuePlugin()],\n};\n```\n\n开发服务器能打开 `.vue` 单文件组件。`@vitejs/plugin-vue` 是给 Vue 3 的，装错后单文件组件起不来。\n\nvue-cli 工程的入口多半是 `src/main.js`，脚本是 `vue-cli-service serve` 和 `vue-cli-service build`。`.vue` 靠 `vue-loader` 拆开。端口和接口代理写在 `vue.config.js` 的 `devServer` 里。这些文件已经在仓库里时，照着改页面即可。项目还用 vue-cli 的话，上面这段 Vite 配置现在用不上也没关系。\n\n组件库也锁在 Vue 2 的版本上。Element UI 这样登记：\n\n```js\nimport Vue from 'vue';\nimport ElementUI from 'element-ui';\nVue.use(ElementUI);\n```\n\n模板里可以写 `<el-button>`。样式还要单独引入 `element-ui/lib/theme-chalk/index.css`，不然按钮没有皮肤。Vuetify 2、iView、Ant Design Vue 1.x 也是配 Vue 2 的发布线。页面还没有组件库时，现在用不上也没关系。\n\n升到 Vue 3 时，这些包要换对应的新主版本：Element Plus、Vuetify 3、Ant Design Vue 3/4。换库和换 Vue 一起做，不要在 2 的页面里先混进新库的组件。\n\n本仓库是 React，没有 Vue 运行时。路由和仓库的例子用来读老项目，对照笔记在 [React](../reactjs/README.md)。\n\n## 看完你应该能\n\n- 在模板里放 `router-link` 和 `router-view`，点链接换一块页面。\n- 用 `this.$router.push` 跳转，用 `this.$route.params` 取出 id。\n- 写一个带同步 mutation 的 Vuex 3 仓库，并在组件里 `commit`。\n- 在 `package.json` 里确认 `vue-router` 和 `vuex` 的主版本都是 3。\n",Ee=`# Vue 2

会一点 HTML 和 JS、还没怎么写过 Vue，就按下面的顺序读。目标是看懂已经在跑的页面：数据写在哪、点按钮会跑哪个方法、列表为什么不刷新。

官方归档：[v2.vuejs.org](https://v2.vuejs.org/)（中文常在 [v2.cn.vuejs.org](https://v2.cn.vuejs.org/)）。本仓库前端是 React，这里没有 Vue 运行时，笔记只供学习和读老项目。对照可以看 [Vue 3](../vue3/README.md) 和 [React](../reactjs/README.md)。

新项目不要再选 Vue 2，请直接学 [Vue 3](../vue3/README.md)。这里往后都是在读存量代码。

**阅读顺序**

| 顺序 | 文档 | 内容 | 版本基线 |
| --- | --- | --- | --- |
| 1 | [版本时间线](./01-version-timeline.md) | 2.0 → 2.7、和 3 的对照、EOL | 查阅 |
| 2 | [核心思想与模板](./02-core-ideas.md) | 实例、SFC、声明式渲染 | **≥2.0** |
| 3 | [Options API](./03-options-api.md) | data / computed / watch / methods | **≥2.0** |
| 4 | [指令与列表表单](./04-directives.md) | v-if / v-for / v-model / 事件修饰符 | **≥2.0**；\`v-slot\` **≥2.6** |
| 5 | [组件通信](./05-components.md) | props、\`$emit\`、slot、\`.sync\`、provide/inject | inject **≥2.2**；scoped slot **≥2.1/2.6** |
| 6 | [响应式原理与陷阱](./06-reactivity.md) | \`defineProperty\`、\`Vue.set\`、数组 | **2.x 特有，3 已消失** |
| 7 | [生命周期与混入](./07-lifecycle-mixins.md) | 钩子、mixin、keep-alive | **≥2.0** |
| 8 | [2.7 与收官](./08-vue-2-7.md) | 回移植的 Composition API、\`script setup\` | **≥2.7（2022-07）** |
| 9 | [生态](./09-ecosystem.md) | Vue Router 3、Vuex 3、vue-cli | 实践 |

版本标记：\`≥2.6\` 表示该小版本起可用。2.7 虽能写 Composition API，响应式仍是 getter/setter，和 Vue 3 的 Proxy 不是一回事。前七篇的例子全部是选项式 API：\`data\` 函数、\`methods\`、\`computed\`、\`watch\`。

## 入门

### 先看版本号

\`package.json\` 里的 \`"vue": "^2.6.14"\` 表示这条线停在 2.6 的补丁，不会自己变成 2.7。

\`\`\`js
import Vue from 'vue';
console.log(Vue.version);
\`\`\`

### 页面显示的是数据

模板里的 \`{{ title }}\` 读 \`data\` 返回的字段，改字段，字就换。

\`\`\`vue
<template>
  <p>{{ title }}</p>
</template>
<script>
export default {
  data() {
    return { title: '你好' };
  },
};
<\/script>
\`\`\`

### 入口把根组件挂到节点上

\`new Vue\` 配 \`render\`，再 \`$mount('#app')\`，空节点的位置换成根组件。

\`\`\`js
import Vue from 'vue';
import App from './App.vue';

new Vue({
  render: (h) => h(App),
}).$mount('#app');
\`\`\`

### 一个文件就是一块界面

\`<template>\` 写结构，\`<script>\` 里 \`export default\` 写选项，\`<style>\` 写样式。

\`\`\`vue
<template>
  <p class="tip">{{ title }}</p>
</template>
<script>
export default {
  data() {
    return { title: '公告' };
  },
};
<\/script>
<style>
.tip { color: #333; }
</style>
\`\`\`

## 初级

### 点按钮改数字

\`methods\` 里的函数用 \`this\` 改 \`data\`，模板上的字会跟着变。

\`\`\`vue
<template>
  <button @click="add">{{ count }}</button>
</template>
<script>
export default {
  data() { return { count: 0 }; },
  methods: { add() { this.count += 1; } },
};
<\/script>
\`\`\`

### 输入写回字段

\`v-model\` 把输入框和 \`data\` 连起来，你打什么，\`this.name\` 就是什么。

\`\`\`vue
<template>
  <input v-model="name">
</template>
<script>
export default {
  data() { return { name: '' }; },
};
<\/script>
\`\`\`

### 展示用的字用计算属性

\`name\` 为空时模板是「请输入」，有字时是问候，这个结果会缓存。

\`\`\`js
computed: {
  tip() {
    return this.name ? '你好，' + this.name : '请输入';
  },
},
\`\`\`

### 列表要带稳定的 key

\`:key\` 用每行自己的 id，Vue 才能认出哪一行是哪一行。

\`\`\`vue
<template>
  <ul>
    <li v-for="item in list" :key="item.id">{{ item.name }}</li>
  </ul>
</template>
<script>
export default {
  data() {
    return { list: [{ id: 1, name: '苹果' }] };
  },
};
<\/script>
\`\`\`

### 2.x 的入口不是 createApp

仓库还是 Vue 2 时，启动写 \`new Vue\`，不要写成 Vue 3 的 \`createApp\`。

\`\`\`js
import Vue from 'vue';
import App from './App.vue';

new Vue({
  render: (h) => h(App),
}).$mount('#app');
\`\`\`

## 中级

### 父组件把数据传给子组件

子组件用 \`props\` 接收，父组件用 \`:title\` 传入，子组件里模板直接写 \`title\`。

\`\`\`vue
<template>
  <task-item :title="title" />
</template>
<script>
import TaskItem from './TaskItem.vue';
export default {
  components: { TaskItem },
  data() { return { title: '周报' }; },
};
<\/script>
\`\`\`

### 子组件用事件把结果交回来

子组件 \`this.$emit('save', v)\`，父组件的 \`@save\` 进到 \`onSave\`，标题换成新值。

\`\`\`vue
<template>
  <task-item :title="title" @save="onSave" />
</template>
<script>
import TaskItem from './TaskItem.vue';
export default {
  components: { TaskItem },
  data() { return { title: '周报' }; },
  methods: { onSave(v) { this.title = v; } },
};
<\/script>
\`\`\`

### 后来才有的字段要用 $set

\`user\` 创建时没有 \`age\`，直接赋值页面不刷新，\`$set\` 会补上跟踪并更新。

\`\`\`js
methods: {
  grow() {
    this.$set(this.user, 'age', 18);
  },
},
\`\`\`

### 按下标改数组要用 splice

\`push\` 能刷新，\`this.list[0] = item\` 不能，换成 \`splice\` 列表才会重画。

\`\`\`js
methods: {
  replace(item) {
    this.list.splice(0, 1, item);
  },
},
\`\`\`

## 高级

### 离开页面时拆掉定时器

\`mounted\` 里启动的 \`setInterval\`，要在 \`beforeDestroy\` 里 \`clearInterval\`，否则组件没了定时器还在跑。

\`\`\`js
mounted() {
  this.timer = setInterval(this.tick, 1000);
},
beforeDestroy() {
  clearInterval(this.timer);
},
\`\`\`

### 同名方法会被组件自己盖住

\`mixins\` 里的 \`log\` 和组件自己的 \`log\` 撞名时，模板调用到的是组件这份，混入那份不会跑。

\`\`\`js
const logger = {
  methods: { log() { console.log('mixin'); } },
};
export default {
  mixins: [logger],
  methods: { log() { console.log('self'); } },
};
\`\`\`

### 缓存住的面板走另一套钩子

\`<keep-alive>\` 包住的组件切走时走 \`deactivated\`，不会走 \`destroyed\`，再显示时走 \`activated\`。

\`\`\`vue
<template>
  <keep-alive><component :is="cur" /></keep-alive>
</template>
<script>
export default {
  data() { return { cur: 'Draft' }; },
};
<\/script>
\`\`\`

### 路由和仓库仍是选项式

Vue 2 配 Vue Router 3 和 Vuex 3，跳转用 \`this.$router\`，改共享数字用 \`commit\`。

\`\`\`js
methods: {
  go() { this.$router.push('/home'); },
  add() { this.$store.commit('add'); },
},
\`\`\`

## 看完你应该能

- 打开任意 \`.vue\`，指出数据在 \`data\`、点击在 \`methods\`、展示用的派生值在 \`computed\`。
- 写一个带 \`v-model\` 和 \`v-for\` 的小表单，并给列表一个稳定的 \`key\`。
- 写一对父子组件，用 props 下发、用 \`$emit\` 回传。
- 遇到「赋值了页面不刷新」，会换成 \`$set\` 或 \`splice\`。
- 在 \`beforeDestroy\` 里清掉自己启动的定时器，认得出 \`mixins\` 里被盖住的同名方法。
- 在 \`package.json\` 里确认版本后，决定这行语法能不能用。
`,De=`# 1. Vue 3 版本时间线

查「这个 API 从哪一版能用」。新项目按 **3.5** 写。\`npm\` 上的 \`vue\` 默认就是 3。Vue 2 已于 **2023-12-31 EOL**。

| 版本 | 时间 | 一句话 |
| --- | --- | --- |
| **3.0** | 2020-09 | Proxy、Composition API、Fragment、Teleport、Suspense、\`createApp\`、\`emits\` |
| 3.1 | 2021 | 内部/IE 相关收尾（IE 最终放弃） |
| **3.2** | 2021-08 | **\`<script setup>\` 稳定推荐**、\`v-memo\`、\`effectScope\`、\`defineCustomElement\`、SFC CSS 增强 |
| **3.3** | 2023-05 | \`defineOptions\` \`defineSlots\`、导入类型用于 props、泛型组件 |
| **3.4** | 2023-12 | **\`defineModel\` 稳定**、同名属性简写、解析器重写 |
| **3.5** | 2024-09 | **响应式 props 解构稳定**、\`useTemplateRef\` \`useId\` \`onWatcherCleanup\`、响应式/SSR 性能 |
| 3.5.x 补丁 | 2025–2026 | 修复与小改进，心智不变 |

**API 引入对照**

| 知识点 | 版本 |
| --- | --- |
| \`createApp\` / 应用作用域插件 | **≥3.0** |
| \`ref\` \`reactive\` \`computed\` \`watch\` \`watchEffect\` | **≥3.0** |
| \`setup()\` | **≥3.0** |
| 多根节点 Fragment | **≥3.0** |
| \`Teleport\` | **≥3.0** |
| \`Suspense\`（异步组件/async setup） | **≥3.0**（实验色彩随文档，生产要会 fallback） |
| 多个 \`v-model:foo\` | **≥3.0** |
| \`emits\` 选项 | **≥3.0** |
| \`<script setup>\` | 3.0 实验，**≥3.2 稳定主推** |
| \`defineProps\` \`defineEmits\` \`defineExpose\` | **≥3.0/3.2** 宏 |
| \`v-memo\` | **≥3.2** |
| \`effectScope\` | **≥3.2** |
| \`defineOptions\` \`defineSlots\` | **≥3.3** |
| \`defineModel\` | 3.3 实验，**≥3.4 稳定** |
| 模板同名简写 \`:id\` 同 \`id\` 变量 | **≥3.4** |
| 解构 props 保持响应 | **≥3.5 稳定**（3.3/3.4 有过实验开关） |
| \`useTemplateRef\` \`useId\` \`onWatcherCleanup\` | **≥3.5** |

\`filters\`、\`$on\` / \`$off\` / \`$once\`、\`.native\`、\`.sync\`、\`$listeners\`、\`Vue.set\`、\`$children\` 在 3 里没有。对照见 [09 迁移](./09-migration-from-v2.md)。

表是查阅用的。下面按版本写能直接跑的用法。数字以这两张表为准。

## 入门

先记住两行：**3.0** 奠定现在这套写法，**3.5** 是你该安装的版本。3.1 放弃了 IE11，因为响应式改成了 Proxy，IE 没有 Proxy。

### ref 从 3.0 到 3.5 都这样写

\`ref\` 在 3.0 就稳定了，3.5 的补丁没有改它的用法，按钮计数仍然改 \`.value\`。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const n = ref(0);
<\/script>

<template>
  <button @click="n++">点了 {{ n }} 次</button>
</template>
\`\`\`

点一次，按钮变成「点了 1 次」。

### createApp 从 3.0 就是入口

每个应用用 \`createApp\` 创建，插件挂在这份应用上，不再有一个全局的 \`Vue\` 单例。

\`\`\`vue
<script>
import { createApp } from 'vue';
import App from './App.vue';
createApp(App).mount('#app');
<\/script>
\`\`\`

\`#app\` 里出现根组件的模板。这段在 3.0 到 3.5 都一样。

### 多根、Teleport、emits 都是 3.0

3.0 同时带来了 Fragment、Teleport、Suspense 和 \`emits\`。新项目默认就有，不必等 3.5。

\`\`\`vue
<script setup>
const emit = defineEmits(['save']);
<\/script>

<template>
  <header>标题</header>
  <button @click="emit('save')">保存</button>
</template>
\`\`\`

页面上是标题和按钮两块。点击后父组件的 \`@save\` 会收到这次事件。

## 初级

每天用的东西，门槛都在 3.2。打开 \`package.json\`，\`vue\` 大于等于 3.2 就能把 \`<script setup>\` 当正式写法。

### script setup 从 3.2 起当推荐

3.0 时 \`<script setup>\` 还是实验语法。3.2 起顶层变量和 \`import\` 的组件自动出现在模板里。

\`\`\`vue
<script setup>
import { ref } from 'vue';
import Panel from './Panel.vue';
const n = ref(1);
<\/script>

<template>
  <Panel />
  <p>{{ n }}</p>
</template>
\`\`\`

\`Panel.vue\` 的内容和数字 1 一起出现。不用 \`return\`，也不用 \`components: {}\`。

### defineProps 不用从 vue 导入

\`defineProps\`、\`defineEmits\`、\`defineExpose\` 是编译器宏。3.2 的日常组件直接调用。

\`\`\`vue
<script setup>
const props = defineProps({ title: String });
<\/script>

<template>
  <h2>{{ props.title }}</h2>
</template>
\`\`\`

父组件写 \`<Panel title="你好" />\`，标题是你好。

### 同一个组件多个 v-model 是 3.0 就有的

参数写在 \`v-model:\` 后面，对应同名 prop 和 \`update:\` 事件。\`.sync\` 不要再出现。

\`\`\`vue
<script setup>
defineProps({ title: String });
const emit = defineEmits(['update:title']);
function onInput(e) {
  emit('update:title', e.target.value);
}
<\/script>
\`\`\`

父组件写 \`v-model:title="name"\`，输入会写回 \`name\`。

\`v-memo\` 也是 3.2：依赖数组不变就跳过这一行的更新。\`defineModel\` 在 3.3 仍是实验，锁在 3.2 时继续手写 \`modelValue\`。

## 中级

依赖已经是 3.4 或 3.5 时，用稳定的宏少写样板。仓库若还在 3.2 或 3.3，保持手写 props。

### defineModel 从 3.4 起可以依赖

它返回 ref，内部就是 \`modelValue\` 和 \`update:modelValue\`。

\`\`\`vue
<script setup>
const model = defineModel({ default: '' });
<\/script>

<template>
  <input v-model="model" />
</template>
\`\`\`

父组件写 \`<Field v-model="name" />\`，输入 Ada 后 \`name\` 是 Ada。

### 同名属性简写是 3.4

变量名和属性名一样时，写成 \`:id\` 就等于 \`:id="id"\`。3.3 及更早要写全。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const id = ref('a1');
const src = ref('/a.png');
<\/script>

<template>
  <img :id :src alt="封面" />
</template>
\`\`\`

图片的 id 是 a1，地址是 \`/a.png\`。

### defineOptions 和 defineSlots 是 3.3

组件名写在 \`defineOptions\` 里，\`KeepAlive\` 的 \`include\` 才能对上。插槽类型用 \`defineSlots\`。

\`\`\`vue
<script setup>
defineOptions({ name: 'UserList' });
defineSlots({ default: Object });
<\/script>

<template>
  <slot />
</template>
\`\`\`

父组件 \`<KeepAlive include="UserList">\` 能缓存这个组件。

类型可以从别的文件引进 \`defineProps\`，泛型写在 \`<script setup generic="T">\` 上，这两件也是 3.3。

### 3.5 才让 props 解构保持响应

3.4 里 \`const { label } = defineProps(...)\` 拿到的是第一次的字符串。3.5 编译器会把它编回对 props 的读取。

\`\`\`vue
<script setup>
const { label = '名称' } = defineProps({ label: String });
const model = defineModel({ default: '' });
<\/script>

<template>
  <label>{{ label }}<input v-model="model" /></label>
</template>
\`\`\`

父组件写 \`<NameField v-model="name" label="姓名" />\`，输入改 \`name\`，左边的字跟着 \`label\` 变。

## 高级

3.5 的 \`useTemplateRef\`、\`useId\`、\`onWatcherCleanup\` 是日常页面后期会用到的三个 API。3.2 的 \`effectScope\` 和 \`defineCustomElement\` 也在这一层写完。

### useTemplateRef 用字符串对上模板 ref

3.5 起用 \`useTemplateRef('input')\` 明确对应模板上的 \`ref="input"\`，挂载后可以调用 DOM 方法。

\`\`\`vue
<script setup>
import { onMounted, useTemplateRef } from 'vue';
const input = useTemplateRef('input');
onMounted(() => input.value?.focus());
<\/script>

<template>
  <input ref="input" />
</template>
\`\`\`

组件挂上页面后，这个输入框获得焦点。

### useId 生成一对稳定的 id

服务端和客户端要同一对 \`label for\` 和 \`input id\` 时，用 \`useId\`，不要用 \`Math.random()\`。

\`\`\`vue
<script setup>
import { useId } from 'vue';
const id = useId();
<\/script>

<template>
  <label :for="id">姓名</label>
  <input :id="id" />
</template>
\`\`\`

点「姓名」会聚焦输入框。再渲染一次，这一对仍然匹配。

### onWatcherCleanup 停掉上一次的副作用

3.5 在 \`watch\` 回调里登记清理，下一次执行前先跑清理函数。

\`\`\`vue
<script setup>
import { onWatcherCleanup, ref, watch } from 'vue';
const q = ref('');
watch(q, (keyword) => {
  const ctrl = new AbortController();
  onWatcherCleanup(() => ctrl.abort());
  fetch('/api?q=' + keyword, { signal: ctrl.signal });
});
<\/script>
\`\`\`

\`q\` 从 a 连着改成 b 时，a 那次请求被 abort。

### effectScope 从 3.2 可以成组停下

\`run\` 里面创建的侦听器归这个 scope，调用 \`stop()\` 后它们不再执行。

\`\`\`vue
<script setup>
import { effectScope, ref, watchEffect } from 'vue';
const scope = effectScope();
const n = ref(0);
scope.run(() => watchEffect(() => console.log(n.value)));
<\/script>
\`\`\`

\`n.value++\` 会打印。\`scope.stop()\` 之后再改 \`n\`，不再打印。

### defineCustomElement 从 3.2 注册自定义元素

它返回一个浏览器自定义元素类，再用 \`customElements.define\` 挂到标签名上。

\`\`\`vue
<script>
import { defineCustomElement } from 'vue';
const El = defineCustomElement({
  props: { name: String },
  template: '<p>{{ name }}</p>',
});
customElements.define('my-greet', El);
<\/script>
\`\`\`

页面写 \`<my-greet name="Ada"></my-greet>\` 时，段落显示 Ada。3.4 重写过模板解析器，3.5.x 补丁只修问题，不换这些写法。

## 看完你应该能

- 看着 \`package.json\` 里的版本，判断能不能用 \`<script setup>\`、\`defineModel\`、props 解构
- 用 3.0 就有的 \`ref\` 和 \`createApp\` 写一个挂到页面上的计数按钮
- 在 3.2 项目里用 \`defineProps\`，并用手写 \`modelValue\` 代替 \`defineModel\`
- 在 3.4 里写 \`defineModel\` 和 \`:id\` 同名简写
- 在 3.5 里用 \`useTemplateRef\`、\`useId\`、\`onWatcherCleanup\`
- 查到过滤器、\`$on\`、\`.sync\` 在 3 里没有，并打开迁移篇
`,Oe=`# 2. 相对 Vue 2 的核心变化

**版本：≥3.0（2020-09）。** \`v-if\`、\`v-for\`、\`v-model\`、\`@click\` 都还在。变的是应用怎么启动、组件能不能有多个根、插件注册在谁身上，以及一批 Vue 2 的全局能力被删掉或改名。

这一章把入口、模板结构和那些破坏性差别写完。响应式的每个 API 在 [Proxy 响应式](./03-reactivity.md)，组件通信的细节在 [组件](./06-components.md)，升级对照表在 [迁移](./09-migration-from-v2.md)。

## 入门

一个 Vue 3 应用从 \`createApp\` 开始。你交给它根组件，再挂到页面上已有的一个节点。

### 用 createApp 挂上根组件

\`createApp(App).mount('#app')\` 把 \`App.vue\` 画进 \`index.html\` 里的 \`<div id="app">\`。

\`\`\`vue
<script>
import { createApp } from 'vue';
import App from './App.vue';

createApp(App).mount('#app');
<\/script>
\`\`\`

根组件里写 \`<h1>你好</h1>\` 时，刷新后这块区域出现「你好」。

### 模板里的 v-if 和 v-for 还在

条件和列表的写法没换，数据仍然来自 \`<script setup>\` 里的 \`ref\`。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const show = ref(true);
const items = ref(['甲', '乙']);
<\/script>

<template>
  <ul v-if="show">
    <li v-for="item in items" :key="item">{{ item }}</li>
  </ul>
</template>
\`\`\`

\`show\` 为真时，列表是「甲」「乙」两行。\`v-if\` 和 \`v-for\` 不要写在同一个标签上，编译会报错。

### 根组件里用 ref 计数

新文件用 \`<script setup>\`。模板里的 \`n++\` 会改到 \`n.value\`。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const n = ref(0);
<\/script>

<template>
  <button @click="n++">{{ n }}</button>
</template>
\`\`\`

每点一次，按钮上的数字加 1。

### 每个 createApp 是一份独立应用

组件、指令、插件只属于创建它们的那一份应用，第二份要自己再注册。

\`\`\`vue
<script>
import { createApp } from 'vue';
import App from './App.vue';
import Widget from './Widget.vue';

createApp(App).mount('#app');
createApp(Widget).mount('#widget');
<\/script>
\`\`\`

\`#app\` 显示 \`App\`，\`#widget\` 显示 \`Widget\`。装在第一份上的路由，第二份里用不了。

## 初级

### 一个组件可以有多个根节点

模板最外层可以并列几个元素，浏览器里不会多出一个包裹用的 \`div\`。

\`\`\`vue
<template>
  <header>标题</header>
  <main>正文</main>
</template>
\`\`\`

页面上是「标题」和「正文」两块。

### 多个根叫 Fragment

Fragment 是「这一层没有自己的 DOM 盒子」。\`<template v-for>\` 包一层列表时也是 Fragment，外面不会多一个元素。

\`\`\`vue
<script setup>
const items = ['甲', '乙'];
<\/script>

<template>
  <template v-for="item in items" :key="item">
    <dt>{{ item }}</dt>
    <dd>说明</dd>
  </template>
</template>
\`\`\`

页面上是两组 \`dt\` 和 \`dd\`，没有额外的包裹标签。\`key\` 写在这个 \`<template>\` 上。

### 新文件用 script setup

顶层的 \`ref\`、函数和 \`import\` 进来的组件自动出现在模板里，不用 \`return\`，也没有 \`this\`。

\`\`\`vue
<script setup>
import { ref } from 'vue';
import Panel from './Panel.vue';
const n = ref(1);
<\/script>

<template>
  <Panel />
  <p>{{ n }}</p>
</template>
\`\`\`

页面上是 \`Panel\` 的内容，加上数字 1。选项式在 3 里仍能运行，新文件按这段写。

### 插件挂在这一份 app 上

路由、状态库用 \`app.use\` 装上，再 \`mount\`。只有这个应用里的组件能用到。

\`\`\`vue
<script>
import { createApp } from 'vue';
import App from './App.vue';
import router from './router';

const app = createApp(App);
app.use(router);
app.mount('#app');
<\/script>
\`\`\`

地址变化时，这个应用按 \`router\` 换页面。再 \`createApp\` 一次时，要自己再 \`use\` 一次。

### 全局 API 改挂在 app 上

Vue 2 写在 \`Vue\` 上的注册，在 3 里写在 \`createApp\` 返回的应用上。

\`\`\`vue
<script>
import { createApp } from 'vue';
import App from './App.vue';
import BaseButton from './BaseButton.vue';

const app = createApp(App);
app.component('BaseButton', BaseButton);
app.mount('#app');
<\/script>
\`\`\`

任意模板都能写 \`<BaseButton />\`。对照：\`Vue.component\` 换成 \`app.component\`，\`Vue.directive\` 换成 \`app.directive\`，\`Vue.mixin\` 换成 \`app.mixin\`，\`Vue.use\` 换成 \`app.use\`，\`Vue.prototype\` 换成 \`app.config.globalProperties\`，\`Vue.config\` 换成 \`app.config\`。

### 用 emits 声明组件事件

组件会向外抛的事件要声明。声明过的名字留给组件自己，不会掉到根节点上变成原生监听。

\`\`\`vue
<script setup>
const emit = defineEmits(['save']);
function submit() {
  emit('save', 'ok');
}
<\/script>

<template>
  <button @click="submit">保存</button>
</template>
\`\`\`

父组件 \`@save\` 收到 \`'ok'\`。没声明的监听会落到根 DOM 上，这就是 Vue 2 里 \`.native\` 做的那件事，3 里用声明来区分。

### v-model 改成 modelValue

自定义组件的 \`v-model\` 默认 prop 从 \`value\` 改成 \`modelValue\`，事件从 \`input\` 改成 \`update:modelValue\`。

\`\`\`vue
<script setup>
defineProps({ modelValue: String });
const emit = defineEmits(['update:modelValue']);
<\/script>

<template>
  <input
    :value="modelValue"
    @input="emit('update:modelValue', $event.target.value)"
  />
</template>
\`\`\`

父组件写 \`<Field v-model="name" />\`，输入 Ada 后 \`name\` 是 Ada。\`.sync\` 改成 \`v-model:title\` 这种带参数的写法。

### 过滤器已经删除

模板里不能再写 \`{{ price | yuan }}\`。把格式化写成普通函数，在插值里调用。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const price = ref(1999);
function yuan(n) {
  return '¥' + n;
}
<\/script>

<template>
  <p>{{ yuan(price) }}</p>
</template>
\`\`\`

页面显示 ¥1999。要跟着数据变的格式，也可以放进 \`computed\`。

## 中级

### Teleport 把节点送到另一个父元素

弹层要贴在 \`<body>\` 上时，用 \`<Teleport to="body">\`。数据仍是当前组件的 \`ref\`。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const open = ref(false);
<\/script>

<template>
  <button @click="open = true">打开</button>
  <Teleport to="body">
    <p v-if="open">对话框</p>
  </Teleport>
</template>
\`\`\`

点「打开」后，「对话框」出现在 \`body\` 末尾。\`to\` 可以是选择器，也可以是一个 DOM 节点。

### Suspense 给异步子组件一个等待画面

子组件的 \`<script setup>\` 里有顶层 \`await\`，或它是异步组件时，父级用 \`Suspense\` 包住，\`#fallback\` 在等待时显示。

\`\`\`vue
<template>
  <Suspense>
    <AsyncPage />
    <template #fallback>
      <p>加载中</p>
    </template>
  </Suspense>
</template>
\`\`\`

\`AsyncPage\` 还在请求时，页面显示「加载中」。请求结束，换成那个页面。请求抛错时要在外层用 \`onErrorCaptured\` 接住。

### 事件名必须和 emit 的字符串一致

Vue 3 不再通过 \`$on\` 把驼峰和短横线互相对上。你 \`emit\` 什么名字，父组件就监听什么名字。

\`\`\`vue
<script setup>
const emit = defineEmits(['item-click']);
function send() {
  emit('item-click', 1);
}
<\/script>

<template>
  <button @click="send">选择</button>
</template>
\`\`\`

父组件写 \`@item-click\` 才能收到 \`1\`。写成 \`@itemClick\` 对不上。\`$on\`、\`$off\`、\`$once\` 已经删除，组件上不能再当事件总线用。

### Proxy 让新字段和数组下标都能更新

Vue 3 用 \`Proxy\` 拦截对象的读写。给对象加字段、按下标改数组，界面会更新，不用 \`Vue.set\`。

\`\`\`vue
<script setup>
import { reactive } from 'vue';
const state = reactive({ items: ['a'] });
function add() {
  state.ok = true;
  state.items.push('b');
}
<\/script>

<template>
  <p>{{ state.ok }} {{ state.items.length }}</p>
</template>
\`\`\`

调用 \`add\` 之后，段落变成 \`true 2\`。官方构建因此不再支持 IE11。

### 全局组件只登记全站都要用的

按钮、图标可以 \`app.component\`。只在一个页面出现的筛选栏，在那个页面里 \`import\`。

\`\`\`vue
<script setup>
import FilterBar from './FilterBar.vue';
<\/script>

<template>
  <FilterBar />
</template>
\`\`\`

这个页面能用 \`FilterBar\`，别的应用和别的页面不会自动有它。

### 多根组件没有包住一切的 $el

要聚焦或量尺寸时，给那个元素写 \`ref\`，在 \`onMounted\` 里用。

\`\`\`vue
<script setup>
import { onMounted, useTemplateRef } from 'vue';
const box = useTemplateRef('box');
onMounted(() => box.value?.focus());
<\/script>

<template>
  <header>标题</header>
  <button ref="box">关闭</button>
</template>
\`\`\`

挂载后焦点在「关闭」上。\`useTemplateRef\` 需要 3.5；更早的版本把 \`ref\` 变量和模板 \`ref\` 写成同一个名字。

### 单个根会接住没声明的属性

父组件写在子组件标签上、又没在 props 里声明的 class、id、监听，会落到那一个根节点上。

\`\`\`vue
<template>
  <section>正文</section>
</template>
\`\`\`

父组件写 \`<Card class="card" id="c1" />\` 时，渲染出来的 \`section\` 带上 \`class="card"\` 和 \`id="c1"\`。多个根时不会自动落，控制台会警告，要在你指定的那个根上写 \`v-bind="$attrs"\`。

## 高级

### 渲染函数用导入的 h

模板写不出的结构，从 \`vue\` 导入 \`h\`，自己创建虚拟节点。参数是标签、属性和子节点，不再是 Vue 2 那套 \`on\` / \`props\` / \`attrs\` 分层。

\`\`\`vue
<script setup>
import { h, ref } from 'vue';
const n = ref(0);
const btn = () => h('button', { onClick: () => n.value++ }, String(n.value));
<\/script>

<template>
  <btn />
</template>
\`\`\`

这里的 \`btn\` 是渲染函数，点按钮数字加 1。日常界面继续写 \`<template>\`。要写 JSX，再装 \`@vitejs/plugin-vue-jsx\`。

### 自定义指令用 mounted 和 unmounted

钩子改成和组件生命周期同一套名字。\`inserted\` 不会再被调用。

\`\`\`vue
<script setup>
const vFocus = {
  mounted(el) {
    el.focus();
  },
};
<\/script>

<template>
  <input v-focus />
</template>
\`\`\`

输入框一出现就获得焦点。完整钩子是 \`created\`、\`beforeMount\`、\`mounted\`、\`beforeUpdate\`、\`updated\`、\`beforeUnmount\`、\`unmounted\`。钩子参数是元素、\`binding\`、当前 vnode 和上一个 vnode。\`binding.value\` 是指令的值。

### errorHandler 接住渲染和侦听器里的错

\`app.config.errorHandler\` 收到错误、触发它的组件实例和一段来源说明。

\`\`\`vue
<script>
import { createApp } from 'vue';
import App from './App.vue';

const app = createApp(App);
app.config.errorHandler = (err, instance, info) => {
  console.error(info, err, instance);
};
app.mount('#app');
<\/script>
\`\`\`

子组件渲染抛错时，控制台打出来源 \`info\` 和错误对象，应用不会因为没人接而只剩一条看不懂的栈。

### globalProperties 只用来搬原型上的函数

\`app.config.globalProperties.x\` 对应 Vue 2 的 \`Vue.prototype.x\`。\`<script setup>\` 里没有 \`this\`，读不到它。

\`\`\`vue
<script>
import { createApp } from 'vue';
import App from './App.vue';

const app = createApp(App);
app.config.globalProperties.$yuan = (n) => '¥' + n;
app.mount('#app');
<\/script>
\`\`\`

选项式模板里可以写 \`$yuan(1999)\`，得到 ¥1999。新代码把 \`yuan\` 做成普通函数再 \`import\`。

### 自定义元素不要被当成 Vue 组件

页面上的 Web Component 标签，在 \`compilerOptions.isCustomElement\` 里认领，编译器才不会把它当缺失的组件。

\`\`\`vue
<script>
import { createApp } from 'vue';
import App from './App.vue';

const app = createApp(App);
app.config.compilerOptions.isCustomElement = (tag) => tag.startsWith('my-');
app.mount('#app');
<\/script>
\`\`\`

模板里的 \`<my-button>\` 会原样交给浏览器。Vue 2 里这叫 \`ignoredElements\`。用 Vite 时，同样的判断要写在 \`@vitejs/plugin-vue\` 的 \`template.compilerOptions\` 里，构建时才会生效。

### 应用级 provide 给整棵组件树

\`app.provide\` 在入口放一份数据，任意深度的组件用 \`inject\` 读取。

\`\`\`vue
<script>
import { createApp, ref } from 'vue';
import App from './App.vue';

const app = createApp(App);
app.provide('theme', ref('dark'));
app.mount('#app');
<\/script>
\`\`\`

子组件里 \`const theme = inject('theme')\`，读到的是 \`'dark'\`。传入 \`ref\` 时，以后改 \`theme.value\`，注入的一方会跟着变。

### 页面拆掉时调用 unmount

\`unmount\` 卸掉组件、指令和在组件里注册的监听。对应的 DOM 容器留在页面上，里面的 Vue 内容被清掉。

\`\`\`vue
<script>
import { createApp } from 'vue';
import App from './App.vue';

const app = createApp(App);
app.mount('#app');
app.unmount();
<\/script>
\`\`\`

调用 \`unmount()\` 之后，\`#app\` 里不再有这棵组件树。微前端或测试里用完一份应用，就这样收掉。

### 组合式 API 把一件事收进一个函数

同一件事的状态、计算和请求放在一个 \`use\` 开头的函数里，组件里调用。这是相对 Vue 2 选项格子的另一种组织方式，细节在 [Composition API](./04-composition-api.md)。

\`\`\`vue
<script setup>
import { computed, ref } from 'vue';
function useDouble() {
  const n = ref(2);
  const double = computed(() => n.value * 2);
  return { n, double };
}
const { double } = useDouble();
<\/script>

<template>
  <p>{{ double }}</p>
</template>
\`\`\`

页面显示 4。

## 看完你应该能

- 用 \`createApp(App).mount('#app')\` 把根组件挂到页面上，并用 \`app.use\` 装路由
- 写一个并列 \`header\` 和 \`main\` 的 Fragment，并在 \`<template v-for>\` 上写 \`key\`
- 用 \`defineEmits\` 声明 \`save\`，用 \`modelValue\` / \`update:modelValue\` 接住 \`v-model\`
- 用函数代替过滤器，并用 kebab-case 事件名对齐 \`emit\`，不再使用 \`$on\`
- 用 \`reactive\` 给对象加字段、给数组 \`push\`，并看到界面更新
- 用 \`Teleport\` 把对话框送到 \`body\`，用 \`Suspense\` 给异步页面一个「加载中」
- 给多根组件里要聚焦的那个元素写 \`ref\`，单根组件则让额外属性落到根上
- 用 \`h\` 写一个按钮，用 \`mounted\` 写聚焦指令，用 \`errorHandler\` 和 \`unmount\` 管住应用
`,ke=`# 3. Proxy 响应式

**版本：≥3.0。** Vue 3 用 \`Proxy\` 拦截对象的读写。你给对象加一个新字段，或按下标改数组，界面会更新。因为依赖 Proxy，官方构建不再支持 IE11。单个值用 \`ref\`，一整组字段用 \`reactive\`。模板会自动拆开顶层 \`ref\`，脚本里要写 \`.value\`。由现有数据算出来的用 \`computed\`，值变了要去做另一件事用 \`watch\`。

## 入门

### ref 包住一个会变的值

\`ref(0)\` 得到一个带 \`value\` 的对象，模板里写 \`n\` 就会显示里面的数字，点击加 1。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const n = ref(0);
<\/script>

<template>
  <button @click="n++">{{ n }}</button>
</template>
\`\`\`

点一次，按钮从 0 变成 1。模板里的 \`n++\` 会改 \`n.value\`。

### 脚本里改 ref 要写 value

函数写在脚本里时，Vue 不会自动拆开 \`ref\`，赋值必须写 \`.value\`。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const name = ref('Ada');
function rename() {
  name.value = 'Bo';
}
<\/script>

<template>
  <button @click="rename">{{ name }}</button>
</template>
\`\`\`

点击后按钮文字变成 Bo。\`console.log(n)\` 看到的是带 \`value\` 的对象，不是数字本身。

### 一组字段用 reactive

\`reactive\` 返回原对象的代理。改代理上的字段，用到这些字段的模板会重画。

\`\`\`vue
<script setup>
import { reactive } from 'vue';
const state = reactive({ count: 0, items: ['a'] });
function add() {
  state.count += 1;
  state.items.push('b');
  state.ok = true;
}
<\/script>

<template>
  <p>{{ state.count }} {{ state.items.join(',') }}</p>
</template>
\`\`\`

调用 \`add\` 之后，段落变成 \`1 a,b\`，并且对象上多了 \`ok: true\`。不用 \`Vue.set\`。

\`reactive(obj)\` 是另一份代理，继续改原来的普通对象，界面不会动。

## 初级

### 派生值用 computed

能从现有数据算出来的结果放进 \`computed\`。依赖不变时，多次读取不会重算。

\`\`\`vue
<script setup>
import { computed, ref } from 'vue';
const n = ref(2);
const double = computed(() => n.value * 2);
<\/script>

<template>
  <p>{{ double }}</p>
</template>
\`\`\`

页面显示 4。\`n.value = 3\` 之后，下次读取显示 6。只读 computed 上写 \`double.value = 9\` 会在控制台警告。

### computed 也可以写回去

传入 \`get\` 和 \`set\` 时，它既会算出来，也能在赋值时做你写的事。

\`\`\`vue
<script setup>
import { computed, ref } from 'vue';
const n = ref(2);
const double = computed({
  get: () => n.value * 2,
  set: (v) => { n.value = v / 2; },
});
<\/script>

<template>
  <button @click="double = 8">{{ n }} / {{ double }}</button>
</template>
\`\`\`

点击后 \`double\` 被设成 8，\`n\` 变成 4，按钮文字是 \`4 / 8\`。

### 值变了做副作用用 watch

\`watch\` 的第一个参数是 ref 或 getter，回调拿到新值和旧值。只是把数据显示出来时不必写它。

\`\`\`vue
<script setup>
import { ref, watch } from 'vue';
const keyword = ref('');
watch(keyword, (value, oldValue) => {
  console.log(oldValue, value);
});
<\/script>
\`\`\`

\`keyword.value\` 从 \`''\` 改成 \`'vue'\` 时，控制台打印空字符串和 vue。

### watch 一个 getter 就能盯住对象里的字段

getter 里读到的响应式数据会被记下来，那个字段一变就执行回调。

\`\`\`vue
<script setup>
import { reactive, watch } from 'vue';
const state = reactive({ id: 1 });
watch(() => state.id, (id) => {
  console.log(id);
});
<\/script>
\`\`\`

\`state.id = 2\` 时打印 2。改别的字段不会打印。

### readonly 把一份数据锁成只读

\`readonly\` 包住 reactive 或 ref 之后，写入会警告，原数据也不变。嵌套的字段同样只读。

\`\`\`vue
<script setup>
import { reactive, readonly } from 'vue';
const state = reactive({ n: 1 });
const view = readonly(state);
function bump() {
  view.n += 1;
}
<\/script>

<template>
  <button @click="bump">{{ view.n }}</button>
</template>
\`\`\`

点击后按钮仍是 1，控制台警告这是只读的。对 \`state.n\` 加 1，按钮会变成 2，因为锁的是 \`view\`。

### toRef 拿出一个仍连着源的 ref

\`toRef(对象, '字段')\` 得到的 ref 和源对象的那个字段是同一份数据。

\`\`\`vue
<script setup>
import { reactive, toRef } from 'vue';
const state = reactive({ count: 0 });
const count = toRef(state, 'count');
function add() {
  count.value += 1;
}
<\/script>

<template>
  <button @click="add">{{ state.count }}</button>
</template>
\`\`\`

点击后按钮从 0 变成 1。\`state.count\` 和 \`count.value\` 一起变。

### toRefs 把每个字段都变成 ref

解构 \`reactive\` 对象会丢掉响应。先 \`toRefs\`，拆出来的才是 ref。

\`\`\`vue
<script setup>
import { reactive, toRefs } from 'vue';
const state = reactive({ count: 0, name: 'Ada' });
const { count, name } = toRefs(state);
function add() {
  count.value += 1;
}
<\/script>

<template>
  <p>{{ name }} {{ count }}</p>
</template>
\`\`\`

页面先是 \`Ada 0\`。点击调用 \`add\` 后变成 \`Ada 1\`。模板里这两个 ref 会自动拆开。

### 直接解构 reactive 会丢掉响应

拆出来的数字或字符串是那一瞬间的拷贝，再改它，模板里的代理字段不动。

\`\`\`vue
<script setup>
import { reactive } from 'vue';
const state = reactive({ count: 0 });
let { count } = state;
function add() {
  count += 1;
}
<\/script>

<template>
  <button @click="add">{{ state.count }}</button>
</template>
\`\`\`

点多少次，按钮都显示 0。要改就写 \`state.count += 1\`，或改用上一节的 \`toRefs\`。

### 给 reactive 变量重新赋值也对不上模板

模板抓住的是最初那份代理。把变量指到另一个 \`reactive(...)\` 上，界面仍看旧的那份。整棵替换时改用 \`ref\`。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const form = ref({ name: 'Ada' });
function reset() {
  form.value = { name: '' };
}
<\/script>

<template>
  <button @click="reset">{{ form.name }}</button>
</template>
\`\`\`

点击后按钮文字变成空字符串。若已经拿着 \`reactive\` 对象、只想覆盖字段，用 \`Object.assign(form, { name: '' })\`。

## 中级

### unref 和 isRef 用来写工具函数

\`unref\` 对 ref 返回 \`.value\`，对普通值原样返回。\`isRef\` 判断是不是 ref。

\`\`\`vue
<script setup>
import { isReactive, isRef, reactive, ref, unref } from 'vue';
const n = ref(2);
const state = reactive({ n: 1 });
console.log(unref(n), unref(5), isRef(n), isReactive(state));
<\/script>
\`\`\`

控制台打印 \`2 5 true true\`。\`isReactive\` 对 \`reactive\` 和 \`shallowReactive\` 的结果为真，对 \`readonly\` 的结果为假。

### watch 的 immediate、deep 和多个源

\`immediate: true\` 会立刻用当前值跑一次。直接把 reactive 对象交给 \`watch\` 时，内部字段变化也会触发，回调里的新旧值是同一个对象。

\`\`\`vue
<script setup>
import { reactive, watch } from 'vue';
const state = reactive({ q: 'a', page: 1 });
watch(state, (value) => {
  console.log(value.q, value.page);
}, { immediate: true });
<\/script>
\`\`\`

加载时就打印 \`a 1\`。\`state.q = 'b'\` 后再打印 \`b 1\`。要盯住几个 ref，写成 \`watch([a, b], ([av, bv]) => {})\`。默认在渲染前调用；要等 DOM 更新再量高度，加 \`{ flush: 'post' }\`。

### watchEffect 立刻跑，并跟踪读过的数据

它没有单独的「源」，回调里读到哪个 ref，哪个就变成依赖。第一次就会执行。

\`\`\`vue
<script setup>
import { ref, watchEffect } from 'vue';
const n = ref(1);
watchEffect((onCleanup) => {
  console.log(n.value);
  const id = setInterval(() => {}, 1000);
  onCleanup(() => clearInterval(id));
});
<\/script>
\`\`\`

加载时打印 1。\`n.value = 2\` 时先清掉上一个定时器，再打印 2。清理函数要在回调里同步登记。

### watchPostEffect 在 DOM 更新之后跟踪

它就是 \`flush: 'post'\` 的 \`watchEffect\`。适合「数据变了，画完再量」。

\`\`\`vue
<script setup>
import { ref, watchPostEffect } from 'vue';
const n = ref(1);
watchPostEffect(() => {
  console.log(n.value);
});
<\/script>

<template>
  <p>{{ n }}</p>
</template>
\`\`\`

第一次渲染结束后打印 1。\`n.value = 2\` 并且段落已经变成 2 之后，再打印 2。同步版是 \`watchSyncEffect\`，回调在数据一变时立刻跑，还没排进渲染队列。

### shallowRef 只关心引用换了没有

\`.value\` 被换成另一个对象时才会通知界面。改对象里面的字段不会。

\`\`\`vue
<script setup>
import { shallowRef } from 'vue';
const chart = shallowRef(null);
function setChart(instance) {
  chart.value = instance;
}
<\/script>
\`\`\`

\`setChart\` 之后，用到 \`chart\` 的模板会更新一次。再改 \`instance\` 里面的字段，Vue 不会跟着渲染。地图、图表实例用它或 \`markRaw\`。

### shallowReactive 只代理第一层

第一层字段的替换会更新。嵌套对象按普通对象处理，改里面的字段不会通知。

\`\`\`vue
<script setup>
import { shallowReactive } from 'vue';
const state = shallowReactive({ user: { name: 'Ada' } });
function rename() {
  state.user = { name: 'Bo' };
}
<\/script>

<template>
  <button @click="rename">{{ state.user.name }}</button>
</template>
\`\`\`

点击后按钮变成 Bo。若只写 \`state.user.name = 'Bo'\`，按钮仍是 Ada。

### toValue 取出 ref、普通值或 getter 的当前值

3.3 起，\`toValue\` 对 ref 读 \`.value\`，对函数执行一次，对普通值原样返回。它自己不建立长期订阅，写在 \`computed\` 或 \`watch\` 里时才会被跟踪。

\`\`\`vue
<script setup>
import { ref, toValue } from 'vue';
const n = ref(2);
const a = toValue(n);
const b = toValue(() => n.value + 1);
<\/script>
\`\`\`

\`a\` 是 2，\`b\` 是 3。组件自己的 ref 直接写 \`.value\` 即可，\`toValue\` 用来写「参数可能是三种形态」的工具函数。

### 同一轮里的多次修改合成一次 DOM 更新

改完数据要立刻量 DOM，先 \`await nextTick()\`，等这一轮渲染画完再量。

\`\`\`vue
<script setup>
import { nextTick, ref } from 'vue';
const n = ref(0);
async function add() {
  n.value += 1;
  await nextTick();
  console.log(document.body.innerText.includes(String(n.value)));
}
<\/script>

<template>
  <button @click="add">{{ n }}</button>
</template>
\`\`\`

点击后控制台打印 true，因为段落里已经是新数字。

### 嵌在 reactive 里的 ref 会被拆开

ref 作为 reactive 对象的字段时，读出来是里面的值，赋值也会写回那个 ref。放进数组、Map、Set 时不会拆开。

\`\`\`vue
<script setup>
import { reactive, ref } from 'vue';
const n = ref(1);
const state = reactive({ n, list: [n] });
state.n = 2;
console.log(n.value, state.list[0]);
<\/script>
\`\`\`

\`n.value\` 变成 2，因为 \`state.n = 2\` 写进了原来的 ref。\`state.list[0]\` 仍是那个 ref 对象，不是数字 2。

## 高级

### customRef 自己决定何时跟踪、何时通知

\`get\` 里调用 \`track()\`，表示这次读取要被记下。\`set\` 里在你准备好之后调用 \`trigger()\`，界面才更新。

\`\`\`vue
<script setup>
import { customRef } from 'vue';
function debounced(delay) {
  let value = '';
  let timer;
  return customRef((track, trigger) => ({
    get() { track(); return value; },
    set(v) {
      clearTimeout(timer);
      timer = setTimeout(() => { value = v; trigger(); }, delay);
    },
  }));
}
const text = debounced(200);
<\/script>
\`\`\`

连续给 \`text.value\` 赋值时，停下来约 200 毫秒后模板才变成最后一次的文字。

### effectScope 把一批副作用绑在一起

3.2 起，\`scope.run\` 里面创建的 \`watch\`、\`watchEffect\`、\`computed\` 都属于这个 scope。\`scope.stop()\` 一次全部停下。组件卸载时，Vue 会停掉 setup 里的侦听器，不必自己包一层。

\`\`\`vue
<script setup>
import { effectScope, onScopeDispose, ref, watchEffect } from 'vue';
const scope = effectScope();
const n = ref(0);
scope.run(() => {
  watchEffect(() => console.log(n.value));
  onScopeDispose(() => console.log('stopped'));
});
<\/script>
\`\`\`

\`n.value++\` 打印新数字。\`scope.stop()\` 时先打印 stopped，之后再改 \`n\` 不再打印。\`effectScope(true)\` 得到脱离父级的 scope，组件卸载不会顺带停掉它。

### markRaw 让对象永远不要被代理

放进 \`reactive\` 状态里的第三方实例，先 \`markRaw\`，Vue 就不会去代理它内部的字段。

\`\`\`vue
<script setup>
import { markRaw, reactive } from 'vue';
const chart = markRaw({ points: [1, 2, 3] });
const state = reactive({ chart, title: '图' });
<\/script>

<template>
  <p>{{ state.title }}</p>
</template>
\`\`\`

改 \`state.title\` 会更新段落。改 \`chart.points\` 不会触发渲染，图表库自己管那份数据。

调试时用 \`toRaw(state)\` 看代理背后的对象。改界面不要改 \`toRaw\` 的结果，那会绕过跟踪。

### triggerRef 强制通知 shallowRef 的读者

浅层 ref 内部变了、但你确实需要重画时，调用 \`triggerRef\`。

\`\`\`vue
<script setup>
import { shallowRef, triggerRef } from 'vue';
const box = shallowRef({ n: 1 });
function bump() {
  box.value.n += 1;
  triggerRef(box);
}
<\/script>

<template>
  <button @click="bump">{{ box.n }}</button>
</template>
\`\`\`

点击后按钮从 1 变成 2。不调用 \`triggerRef\` 的话，改 \`box.value.n\` 不会重画。\`shallowReadonly\` 只锁第一层；\`isReadonly\`、\`isProxy\` 用来区分只读代理和普通代理。

### watch 的返回值是停止函数

调用它之后，这个侦听器不再执行。3.4 还可以写 \`{ once: true }\`，触发一次就自己停。3.5 在回调里用 \`onWatcherCleanup\` 登记「下次执行前先做」的清理，搜索请求那一章会再写。

\`\`\`vue
<script setup>
import { ref, watch } from 'vue';
const n = ref(0);
const stop = watch(n, (value) => console.log(value));
function add() {
  n.value += 1;
  if (n.value >= 2) stop();
}
add();
add();
add();
<\/script>
\`\`\`

第一次打印 1，第二次打印 2 然后停止。第三次 \`n\` 变成 3，但不再打印。字符串和数字不要交给 \`reactive\`，用 \`ref\`。

## 看完你应该能

- 用 \`ref\` 做按钮计数，并说清脚本里为什么要 \`.value\`，模板里为什么不用
- 用 \`reactive\` 加字段、\`push\` 数组，并避免改原始对象或把代理变量重新赋值
- 用 \`computed\` 显示双倍数字，用带 \`get\`/\`set\` 的 computed 把赋值写回源
- 用 \`watch\` 盯 ref、getter 和整个 reactive 对象，并加上 \`immediate\`、\`deep\` 或 \`flush: 'post'\`
- 用 \`watchEffect\` 和 \`watchPostEffect\` 跟踪回调里读到的数据，并用 \`onCleanup\` 清定时器
- 用 \`toRef\`、\`toRefs\`、\`toValue\`、\`unref\` 传递数据，用 \`isRef\`、\`isReactive\` 做判断
- 用 \`readonly\`、\`shallowRef\`、\`shallowReactive\`、\`markRaw\`、\`customRef\`、\`effectScope\`、\`triggerRef\` 控制代理和副作用
`,Ae=`# 4. Composition API

**版本：≥3.0 稳定。** 同一件事用到的状态、计算、请求和生命周期，放进一个函数里。这个函数约定叫 composable，名字以 \`use\` 开头。

新代码写在 \`<script setup>\` 里，直接调用这些函数。\`<script setup>\` 就是 \`setup\` 的编译结果。需要看参数和返回值时，下面会写出 \`setup(props, context)\` 本身。

## 入门

### composable 就是返回 ref 的函数

函数里创建 \`ref\`，把模板要用的状态和方法 \`return\` 出去。

\`\`\`vue
<script>
import { ref } from 'vue';
export function useCounter() {
  const n = ref(0);
  function add() { n.value += 1; }
  return { n, add };
}
<\/script>
\`\`\`

去掉外面的 \`<script>\` 标签，保存为 \`composables/useCounter.js\`。

### 组件里调用一次就能用

\`<script setup>\` 顶层调用 \`useCounter()\`，解构出来的 \`n\` 和 \`add\` 自动出现在模板里。

\`\`\`vue
<script setup>
import { useCounter } from './useCounter';
const { n, add } = useCounter();
<\/script>

<template>
  <button @click="add">{{ n }}</button>
</template>
\`\`\`

每点一次，数字加 1。

### 每次调用都有自己的数据

composable 里的 \`ref\` 写在函数内部，谁调用谁一份，两个组件的数字不会缠在一起。

\`\`\`vue
<script setup>
import { useCounter } from './useCounter';
const a = useCounter();
const b = useCounter();
<\/script>

<template>
  <button @click="a.add">A {{ a.n }}</button>
  <button @click="b.add">B {{ b.n }}</button>
</template>
\`\`\`

只点 A 时，A 变成 1，B 仍是 0。

### setup 的第一个参数是 props

\`props\` 是响应式对象，而且是只读的。在 \`setup\` 执行期间读取 \`props.title\` 会建立依赖。

\`\`\`vue
<script>
import { computed } from 'vue';
export default {
  props: { title: String },
  setup(props) {
    const label = computed(() => props.title + '!');
    return { label };
  },
};
<\/script>
\`\`\`

父组件传入 \`title="日报"\` 时，模板里的 \`label\` 是「日报!」。不要给 \`props.title\` 赋值。

### setup 返回对象，字段交给模板

返回对象上的 ref 在模板里会自动拆开。没返回的变量，模板里用不了。

\`\`\`vue
<script>
import { ref } from 'vue';
export default {
  setup() {
    const n = ref(0);
    function add() { n.value += 1; }
    return { n, add };
  },
};
<\/script>

<template>
  <button @click="add">{{ n }}</button>
</template>
\`\`\`

点按钮，数字加 1。\`<script setup>\` 里的顶层绑定等于自动做了这次 \`return\`。

## 初级

### 和 DOM 有关的事放进 onMounted

\`setup\` 执行的那一刻，模板还没挂到文档上。量宽度、聚焦、发第一笔请求，放在 \`onMounted\` 里。

\`\`\`vue
<script setup>
import { onMounted, ref } from 'vue';
const width = ref(0);
onMounted(() => {
  width.value = window.innerWidth;
});
<\/script>

<template>
  <p>{{ width }}</p>
</template>
\`\`\`

组件出现在页面上之后，段落变成当时的窗口宽度。\`onBeforeMount\` 在挂载前调用，这时还量不到节点。

### 离开页面时用 onUnmounted 解开监听

加上的 \`window\` 监听要在卸载时移除，否则组件没了还在改数据。

\`\`\`vue
<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
const x = ref(0);
function move(e) { x.value = e.pageX; }
onMounted(() => window.addEventListener('mousemove', move));
onUnmounted(() => window.removeEventListener('mousemove', move));
<\/script>

<template>
  <p>{{ x }}</p>
</template>
\`\`\`

鼠标移动时段落变成横坐标。组件从页面拿掉之后，再移动鼠标，这个 \`x\` 不再变。\`onBeforeUnmount\` 在卸载前触发，适合停定时器。

### 更新前后用 onBeforeUpdate 和 onUpdated

数据变了、DOM 还没改完时走 \`onBeforeUpdate\`。DOM 已经是新的之后走 \`onUpdated\`。

\`\`\`vue
<script setup>
import { onUpdated, ref } from 'vue';
const n = ref(0);
onUpdated(() => console.log('画完', n.value));
<\/script>

<template>
  <button @click="n++">{{ n }}</button>
</template>
\`\`\`

点击后先把按钮画成新数字，再在控制台打印「画完」和这个数字。

### 生命周期名字对照

Vue 2 的 \`beforeDestroy\` / \`destroyed\` 在 3 里改名为 \`beforeUnmount\` / \`unmounted\`。\`beforeCreate\` 和 \`created\` 就是 \`setup\` 函数体本身，不必再写钩子。

\`\`\`vue
<script setup>
import { onBeforeUnmount, onUnmounted } from 'vue';
onBeforeUnmount(() => console.log('要卸载'));
onUnmounted(() => console.log('已卸载'));
<\/script>
\`\`\`

组件从页面拿掉时，先打印「要卸载」，再打印「已卸载」。其余对照：\`onBeforeMount\`、\`onMounted\`、\`onBeforeUpdate\`、\`onUpdated\`、\`onErrorCaptured\`、\`onActivated\`、\`onDeactivated\`。

### 钩子必须在 setup 执行过程中同步注册

把 \`onMounted\` 放进 \`setTimeout\`、\`Promise.then\` 或 \`await\` 之后，挂载时机已经过了，回调不会跑。

\`\`\`vue
<script setup>
import { onMounted, ref } from 'vue';
const title = ref('');
onMounted(async () => {
  const res = await fetch('/api/title');
  title.value = (await res.json()).title;
});
<\/script>

<template>
  <p>{{ title }}</p>
</template>
\`\`\`

请求结束，段落显示接口里的 \`title\`。\`await\` 写在回调里面可以，写在 \`onMounted(...)\` 这行之前就不行。

### 请求放在 composable 里，组件只拿结果

composable 可以自己登记 \`onMounted\`，只要它是在 setup 期间被同步调用的。

\`\`\`vue
<script>
import { onMounted, ref } from 'vue';
export function useTitle() {
  const title = ref('加载中');
  onMounted(async () => {
    const res = await fetch('/api/title');
    title.value = (await res.json()).title;
  });
  return { title };
}
<\/script>
\`\`\`

组件写 \`const { title } = useTitle()\` 后，段落先是「加载中」，请求结束换成接口字符串。\`return\` 里没有的临时变量，组件调用不到。

### 渲染函数从 setup 返回

\`setup\` 返回一个函数时，这个函数就是渲染函数，每次重绘都会再调用它。返回函数之后，就不要再指望模板。

\`\`\`vue
<script>
import { h, ref } from 'vue';
export default {
  setup() {
    const n = ref(0);
    return () => h('button', {
      onClick: () => { n.value += 1; },
    }, String(n.value));
  },
};
<\/script>
\`\`\`

点按钮，文字从 0 变成 1。\`<script setup>\` 里如果写了模板，就用模板，不必再返回渲染函数。

## 中级

### setup 的第二个参数是上下文

上下文里有 \`attrs\`、\`slots\`、\`emit\`、\`expose\`。没有 \`this\`。

\`\`\`vue
<script>
import { ref } from 'vue';
export default {
  props: { label: String },
  emits: ['save'],
  setup(props, { attrs, slots, emit, expose }) {
    const text = ref('');
    expose({ focus: () => {} });
    function save() { emit('save', text.value); }
    return { props, attrs, slots, text, save };
  },
};
<\/script>
\`\`\`

父组件监听 \`@save\` 时，\`save()\` 把当前文字交出去。\`attrs\` 是没声明成 props 的属性，\`slots\` 是父组件传进来的插槽函数。

### script setup 里用对应的办法拿同一份上下文

没有 \`setup\` 的第二个参数时，\`defineEmits\` 就是 \`emit\`，\`useAttrs()\` 就是 \`attrs\`，\`useSlots()\` 就是 \`slots\`，\`defineExpose\` 就是 \`expose\`。

\`\`\`vue
<script setup>
import { useAttrs, useSlots } from 'vue';
const attrs = useAttrs();
const slots = useSlots();
const emit = defineEmits(['save']);
<\/script>

<template>
  <button @click="emit('save', attrs.id)">{{ slots.default ? '有默认插槽' : '无' }}</button>
</template>
\`\`\`

父组件写了默认插槽时，按钮文字是「有默认插槽」。点击后 \`@save\` 收到标签上的 \`id\`。

### composable 用参数接收 ref 或 getter

外面的数据可能是 ref，也可能是普通值。在函数里用 \`toValue\` 读取，用 getter 交给 \`watch\`，这样两边都能跟踪。

\`\`\`vue
<script>
import { toValue, watch } from 'vue';
export function useLog(source) {
  watch(() => toValue(source), (value) => console.log(value));
}
<\/script>
\`\`\`

组件里 \`useLog(n)\` 或 \`useLog(() => props.id)\` 都可以。\`n.value\` 或 \`props.id\` 一变，控制台打印新值。

### 只把接口 return 出去

内部的定时器 id、请求计数不要放进返回值。调用方拿到的就是模板和交互要用的那几项。

\`\`\`vue
<script>
import { computed, ref } from 'vue';
export function useSearch() {
  const q = ref('');
  const ready = computed(() => q.value.trim().length > 0);
  return { q, ready };
}
<\/script>
\`\`\`

组件绑定 \`q\`，用 \`ready\` 决定按钮能不能点。\`q\` 是空字符串时 \`ready\` 为 false，输入一个字之后为 true。

### 跨多层的数据用 provide 和 inject

传一个 \`ref\`，子孙才会跟着变。只传给直接子组件的标题，用 props。

\`\`\`vue
<script setup>
import { provide, ref } from 'vue';
const theme = ref('dark');
provide('theme', theme);
<\/script>

<template>
  <button @click="theme = theme === 'dark' ? 'light' : 'dark'">{{ theme }}</button>
</template>
\`\`\`

子组件 \`const theme = inject('theme')\`。每点一次，两边的文字在 dark 和 light 之间切换。键可以用 \`Symbol\`，避免和别的库撞名。默认值写成 \`inject('theme', ref('light'))\`。

### 盯住 props 的字段时用 getter

3.5 之前不要解构 \`props\`，解构拿到的是普通值。\`watch\` 一个读取 \`props.id\` 的函数，id 变了才会再请求。

\`\`\`vue
<script setup>
import { ref, watch } from 'vue';
const props = defineProps({ id: String });
const title = ref('加载中');
watch(() => props.id, async (id) => {
  const res = await fetch('/api/item/' + id);
  title.value = (await res.json()).title;
}, { immediate: true });
<\/script>

<template>
  <h1>{{ title }}</h1>
</template>
\`\`\`

第一次渲染和之后每次 \`id\` 变化，标题都换成接口返回的 \`title\`。3.5 的解构写法在 [3.3–3.5](./07-vue-3-3-to-3-5.md)。

### 全应用共用的状态放在函数外面

写在模块顶层的 \`ref\` 只有一份。写在函数里面的，每次调用各有一份。登录用户适合外面那份，计数器适合里面那份。

\`\`\`vue
<script>
import { ref } from 'vue';
const user = ref('');
export function useUserName() {
  function setName(v) { user.value = v; }
  return { user, setName };
}
<\/script>
\`\`\`

两个组件都调用 \`useUserName()\` 再 \`setName('Ada')\`，两边的 \`user\` 都变成 Ada。

## 高级

### onErrorCaptured 接住子孙组件的错误

钩子返回 \`false\` 时，错误不再往上冒。适合给一块区域换一张错误提示。

\`\`\`vue
<script setup>
import { onErrorCaptured, ref } from 'vue';
const message = ref('');
onErrorCaptured((err) => {
  message.value = err.message;
  return false;
});
<\/script>

<template>
  <p v-if="message">{{ message }}</p>
  <slot v-else />
</template>
\`\`\`

子孙在渲染里抛出 \`Error('失败')\` 时，这段显示「失败」，错误停在这里。

### KeepAlive 里用 onActivated 和 onDeactivated

组件被缓存、再次显示时不会重走 \`onMounted\`。要在重新出现时刷新，用 \`onActivated\`。

\`\`\`vue
<script setup>
import { onActivated, ref } from 'vue';
const n = ref(0);
onActivated(() => { n.value += 1; });
<\/script>

<template>
  <p>看过 {{ n }} 次</p>
</template>
\`\`\`

第一次出现是 1。被 \`KeepAlive\` 藏起来再显示，变成 2，\`onMounted\` 不会再跑。藏起来的那一刻走 \`onDeactivated\`。

### 调试渲染用 onRenderTracked 和 onRenderTriggered

开发时看「谁被读了」用 \`onRenderTracked\`，看「谁触发了这次重绘」用 \`onRenderTriggered\`。

\`\`\`vue
<script setup>
import { onRenderTriggered, ref } from 'vue';
const n = ref(0);
onRenderTriggered((e) => console.log(e.key, e.type));
<\/script>

<template>
  <button @click="n++">{{ n }}</button>
</template>
\`\`\`

点击后控制台打印这个 ref 的 key 和 \`set\`。生产环境里这两个钩子不会帮你更新界面，查完依赖就拿掉。

### 组件外面的副作用用 effectScope 自己停

composable 若会在组件之外调用，里面的 \`watchEffect\` 没有组件帮你卸载。用 \`effectScope\` 包住，不用时 \`stop()\`。

\`\`\`vue
<script>
import { effectScope, ref, watchEffect } from 'vue';
export function startLogger() {
  const scope = effectScope();
  const n = ref(0);
  scope.run(() => watchEffect(() => console.log(n.value)));
  return { n, stop: () => scope.stop() };
}
<\/script>
\`\`\`

\`startLogger()\` 之后改 \`n.value\` 会打印。调用返回的 \`stop()\` 之后再改，不再打印。

### getCurrentInstance 不是业务接口

它能摸到当前组件实例。库在没有别的办法时可以偶尔用。业务代码用 props、emit、inject 和模板 ref。

\`\`\`vue
<script setup>
import { getCurrentInstance, onMounted } from 'vue';
onMounted(() => {
  const vm = getCurrentInstance();
  console.log(vm.type.__name || vm.type.name);
});
<\/script>
\`\`\`

挂载后控制台打印当前组件的名字。实例的字段不保证稳定，不要靠它去改数据。

### expose 决定父组件的 ref 能看见什么

\`setup\` 的 \`expose({ focus })\` 和 \`<script setup>\` 的 \`defineExpose\` 是同一件事。不调用的话，\`<script setup>\` 组件的 ref 是一个空对象。

\`\`\`vue
<script>
export default {
  setup(props, { expose }) {
    function focus() { console.log('focus'); }
    expose({ focus });
    return {};
  },
};
<\/script>
\`\`\`

父组件拿到这个组件的 ref 后调用 \`focus()\`，控制台打印 focus。没写 \`expose\` 时，这次调用是 \`undefined\`。

### 组合函数按「输入、状态、清理」拆开

一个文件只做一件事：输入是参数，状态是内部的 ref，清理放在 \`onUnmounted\` 或 \`watch\` 的停止函数里。组件文件只负责把这些函数接到模板上。

\`\`\`vue
<script setup>
import { useCounter } from './useCounter';
import { useTitle } from './useTitle';
const { n, add } = useCounter();
const { title } = useTitle();
<\/script>

<template>
  <h1>{{ title }}</h1>
  <button @click="add">{{ n }}</button>
</template>
\`\`\`

标题来自接口，按钮是另一份计数。两段逻辑以后可以各自拿到别的页面用，组件不必再把请求和计数写在一起。

## 看完你应该能

- 写一个 \`useCounter\`，在两个组件里各用一次，确认数字互不影响
- 写出 \`setup(props)\` 并 \`return\` 给模板，也能 \`return\` 一个 \`h\` 渲染函数
- 从上下文里取出 \`emit\`、\`attrs\`、\`slots\`、\`expose\`，并知道 \`<script setup>\` 里对应的宏
- 在 \`onMounted\` 里读 \`window.innerWidth\`，在 \`onUnmounted\` 里移除 \`mousemove\`
- 把 \`onMounted\` 留在 setup 的同步位置，请求的 \`await\` 放在回调里面
- 用 \`provide\` 一个 \`theme\` ref，子组件 \`inject\` 后跟着变
- 用 \`watch(() => props.id)\` 在 id 变化时请求，不把 props 解构成普通值
- 在 \`onErrorCaptured\` 里显示错误，在 \`KeepAlive\` 场景用 \`onActivated\` 计数
`,je=`# 5. \`<script setup>\`

**3.0 时是实验，≥3.2（2021-08）稳定，并成为官方推荐写法。** 它是编译器语法糖：\`<script setup>\` 顶层的变量、函数、\`import\` 会自动进入模板，不用 \`return\`，也不用写 \`components: {}\`。

宏（\`defineProps\`、\`defineEmits\`、\`defineExpose\`、\`withDefaults\`、\`defineOptions\`、\`defineSlots\`、\`defineModel\`）由编译器处理，不要从 \`vue\` 导入。

## 入门

### 顶层绑定自动出现在模板里

导入的组件、\`ref\` 和函数写在顶层，模板里直接用名字。

\`\`\`vue
<script setup>
import { ref } from 'vue';
import Foo from './Foo.vue';
const n = ref(0);
<\/script>

<template>
  <Foo />
  <button @click="n++">{{ n }}</button>
</template>
\`\`\`

\`Foo.vue\` 里如果只有一行「你好」，页面上就是「你好」加上一颗从 0 开始的按钮。点按钮，数字加 1。

### 自动给模板用，不会自动给父组件

顶层变量模板能读。父组件拿到的组件 ref，默认看不到这些变量，除非 \`defineExpose\`。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const secret = ref('内部');
<\/script>

<template>
  <p>{{ secret }}</p>
</template>
\`\`\`

这个组件自己的段落显示「内部」。父组件的 \`child.secret\` 是 \`undefined\`。

### 宏不要从 vue 导入

\`defineProps\` 不是运行时函数。写了 \`import { defineProps } from 'vue'\` 会报不存在，或者绕过编译器，模板对不上。

\`\`\`vue
<script setup>
const props = defineProps({ title: String });
<\/script>

<template>
  <h2>{{ props.title }}</h2>
</template>
\`\`\`

父组件写 \`<Heading title="日报" />\`，标题是日报。删掉任何对 \`defineProps\` 的导入。

### props 在脚本里当只读对象读

运行时声明用对象写类型、\`required\` 和 \`default\`。脚本里读 \`props.title\`，不要给它赋值。

\`\`\`vue
<script setup>
const props = defineProps({
  title: { type: String, required: true },
  count: { type: Number, default: 0 },
});
<\/script>

<template>
  <h2>{{ props.title }} {{ props.count }}</h2>
</template>
\`\`\`

父组件写 \`<Heading title="日报" />\`，标题是「日报 0」。\`count\` 用了默认值。

## 初级

### 类型声明配 withDefaults 写默认值

项目开了 TypeScript 时，\`defineProps<{}>()\` 只描述类型。可选字段的默认值交给 \`withDefaults\`。

\`\`\`vue
<script setup lang="ts">
const props = withDefaults(defineProps<{ title?: string; likes?: number }>(), {
  title: '你好',
  likes: 0,
});
<\/script>

<template>
  <p>{{ props.title }} {{ props.likes }}</p>
</template>
\`\`\`

父组件什么都不传时，段落是「你好 0」。传了 \`title="日报"\`，前半变成日报，\`likes\` 仍是 0。

### 事件用 defineEmits 声明

数组写法只声明名字。对象写法可以校验参数，校验函数返回 false 时控制台会警告。

\`\`\`vue
<script setup>
const emit = defineEmits({
  save: (id) => typeof id === 'number',
});
function onClick() {
  emit('save', 1);
}
<\/script>

<template>
  <button @click="onClick">保存</button>
</template>
\`\`\`

父组件写 \`<Editor @save="onSave" />\`，点击后 \`onSave\` 收到数字 1。没在 \`defineEmits\` 里声明的事件，可能掉到根节点上变成原生监听。

### 类型写法把参数形状写在泛型里

\`defineEmits<{ save: [id: string] }>()\` 表示 \`save\` 的第一个参数是字符串。≥3.3 可以把 props 类型从别的文件 \`import type\` 进来。

\`\`\`vue
<script setup lang="ts">
const props = defineProps<{ title: string }>();
const emit = defineEmits<{ save: [id: string] }>();
function onClick() {
  emit('save', props.title);
}
<\/script>
\`\`\`

\`props.title\` 是字符串。点击时 \`emit('save', props.title)\` 把这个字符串交给父组件。

### 父组件要调用的方法用 defineExpose

只有放进 \`defineExpose\` 的函数或 ref，父组件的模板 ref 才能调用。交出去的 ref 会被拆开，父组件拿到的是值，不是 ref 对象。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const input = ref(null);
function focus() {
  input.value?.focus();
}
defineExpose({ focus });
<\/script>

<template>
  <input ref="input" />
</template>
\`\`\`

父组件在自己的 \`onMounted\` 里调用 \`child.value.focus()\`，这个输入框获得焦点。

### 组件名和 inheritAttrs 用 defineOptions

3.3 起，\`KeepAlive\` 要的 \`name\`、以及关掉属性透传的 \`inheritAttrs: false\`，写在 \`defineOptions\` 里。

\`\`\`vue
<script setup>
defineOptions({ name: 'SearchBar', inheritAttrs: false });
<\/script>

<template>
  <label v-bind="$attrs">搜索</label>
</template>
\`\`\`

\`include="SearchBar"\` 能匹配这个组件。父组件写的 class 落到 \`label\` 上，因为自动透传被关掉后，由你自己 \`v-bind="$attrs"\`。

### defineSlots 声明插槽会收到什么

3.3 起用它描述每个插槽的参数。运行时它返回和 \`useSlots()\` 一样的插槽对象。

\`\`\`vue
<script setup>
const slots = defineSlots();
<\/script>

<template>
  <section>
    <slot />
    <p v-if="!slots.default">没有内容</p>
  </section>
</template>
\`\`\`

父组件在标签中间写了字，那些字出现在 \`section\` 里，下面那行「没有内容」不出现。什么都不写时，只显示「没有内容」。

### 双向绑定用 defineModel

3.4 起稳定。它返回一个 ref，对应 \`modelValue\` 和 \`update:modelValue\`。脚本里读 \`model.value\`。

\`\`\`vue
<script setup>
const model = defineModel({ default: '' });
<\/script>

<template>
  <input v-model="model" />
</template>
\`\`\`

父组件写 \`<Field v-model="name" />\`。输入 Ada，\`name\` 变成 Ada。带名字的写法是 \`defineModel('title')\`，父组件用 \`v-model:title\`。修饰符和版本差别在 [3.3–3.5](./07-vue-3-3-to-3-5.md)。

## 中级

### 宏只能写在 script setup 的顶层

不要把 \`defineProps\` 放进 \`if\` 或函数。编译器要在编译时看到它。一个组件里每种宏调用一次。

\`\`\`vue
<script setup>
const props = defineProps({ title: String });
const emit = defineEmits(['save']);
function save() {
  emit('save', props.title);
}
<\/script>

<template>
  <button @click="save">{{ props.title }}</button>
</template>
\`\`\`

父组件传入「日报」并监听 \`@save\`，点击后收到「日报」。

### 一个输入条同时要 props、emit 和 expose

标签从 props 来，确认时把文字抛出去，父组件还能主动让输入框聚焦。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const props = defineProps({ label: String });
const emit = defineEmits(['save']);
const input = ref(null);
const text = ref('');
function save() { emit('save', text.value); }
function focus() { input.value?.focus(); }
defineExpose({ focus });
<\/script>

<template>
  <label>{{ props.label }}<input ref="input" v-model="text" /></label>
  <button @click="save">保存</button>
</template>
\`\`\`

父组件 \`@save\` 拿到输入文字。调用暴露的 \`focus()\`，光标进输入框。

### 同一段逻辑两处要用时抽成 composable

这个文件只保留和模板、props、emit 有关的代码。请求放到 \`useXxx\` 里，组件调用它。

\`\`\`vue
<script setup>
import { useTitle } from './useTitle';
const props = defineProps({ id: String });
const { title } = useTitle(props);
<\/script>

<template>
  <h1>{{ title }}</h1>
</template>
\`\`\`

\`useTitle\` 里按 \`props.id\` 请求，\`title\` 从「加载中」变成接口返回的字符串。不要再写一块选项式 \`export default\` 去登记 \`components\`。

### 没有 setup 参数时用 useAttrs 和 useSlots

非 prop 属性在 \`useAttrs()\`，插槽函数在 \`useSlots()\`。在脚本里读它们，才能在 \`watch\` 里用。

\`\`\`vue
<script setup>
import { useAttrs, useSlots } from 'vue';
const attrs = useAttrs();
const slots = useSlots();
<\/script>

<template>
  <div v-bind="attrs">
    <slot />
  </div>
</template>
\`\`\`

父组件写 \`<Box class="box" id="a">正文</Box>\` 时，外层 div 带上 class 和 id，中间是「正文」。\`slots.default\` 是渲染这段内容的函数。

### 样式跟着 ref 走用 CSS v-bind

3.2 起，\`<style>\` 里的 \`v-bind(color)\` 会变成 CSS 变量，\`color\` 一变，样式跟着变。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const color = ref('red');
<\/script>

<template>
  <p class="el">字</p>
  <button @click="color = 'blue'">变色</button>
</template>

<style scoped>
.el { color: v-bind(color); }
</style>
\`\`\`

一开始「字」是红色。点击后变成蓝色。\`v-bind\` 里也可以写一个表达式，例如 \`v-bind(color + '!important')\` 并不合适，保持它是一个值。

### 泛型组件把列表元素的类型传进来

3.3 起，\`<script setup generic="T">\` 让 props 里的 \`T\` 由父组件的实参决定。需要 TypeScript。

\`\`\`vue
<script setup lang="ts" generic="T extends { id: number }">
defineProps<{ items: T[]; selected: T }>();
<\/script>

<template>
  <p>{{ items.length }}</p>
</template>
\`\`\`

父组件传入带 \`id\` 的对象数组，段落显示长度。\`selected\` 必须是数组元素那一种类型。

### 顶层 await 让这个组件变成异步组件

\`<script setup>\` 最顶层可以直接 \`await\`。父级要用 \`<Suspense>\` 包住，否则内容不出现，并有警告。

\`\`\`vue
<script setup>
const data = await fetch('/api/user').then((r) => r.json());
<\/script>

<template>
  <p>{{ data.name }}</p>
</template>
\`\`\`

请求返回 \`{ name: 'Ada' }\` 时，段落显示 Ada。\`await\` 只能写在顶层，不能为了它把 \`defineProps\` 放到后面的分支里。普通「进来再请求」继续用 \`onMounted\`。

## 高级

### useTemplateRef 用字符串对应模板 ref

3.5 起，\`useTemplateRef('input')\` 在挂载后指向 \`ref="input"\` 的元素。名字是字符串，不依赖变量名刚好相同。

\`\`\`vue
<script setup>
import { onMounted, useTemplateRef } from 'vue';
const input = useTemplateRef('input');
onMounted(() => input.value?.focus());
<\/script>

<template>
  <input ref="input" />
</template>
\`\`\`

组件挂上页面后，输入框获得焦点。3.5 之前把 \`const input = ref(null)\` 和 \`ref="input"\` 写成同一个名字，效果相同。\`v-for\` 里同一个 ref 名字会收成数组。

### defineModel 的 get 和 set 改进出的值

\`get\` 改显示出来的值，\`set\` 改写回父组件的值。需要修饰符时，把返回值解构成 ref 和 modifiers。

\`\`\`vue
<script setup>
const [model, modifiers] = defineModel({
  set(value) {
    if (modifiers.capitalize) return value.charAt(0).toUpperCase() + value.slice(1);
    return value;
  },
});
<\/script>

<template>
  <input v-model="model" />
</template>
\`\`\`

父组件写 \`<Field v-model.capitalize="name" />\`，输入 ada 后 \`name\` 变成 Ada。这是 3.4 的稳定写法。

### defineExpose 可以交出一个 ref 的当前能力

父组件通过模板 ref 调用的是暴露出去的函数。想让父组件读到一个数字，把 ref 放进对象，父组件读到的是拆开后的值。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const n = ref(0);
function add() { n.value += 1; }
defineExpose({ n, add });
<\/script>

<template>
  <button @click="add">{{ n }}</button>
</template>
\`\`\`

父组件 \`child.n\` 是数字 0，调用 \`child.add()\` 后变成 1。不要在父组件里写 \`child.n.value\`。

### 异步组件的错误交给 Suspense 和外层

顶层 \`await\` 拒绝时，最近的 \`Suspense\` 不会自动变成错误页，错误会走到 \`onErrorCaptured\`。

\`\`\`vue
<script setup>
import { onErrorCaptured, ref } from 'vue';
const message = ref('');
onErrorCaptured((err) => { message.value = err.message; return false; });
<\/script>

<template>
  <p v-if="message">{{ message }}</p>
  <Suspense v-else>
    <AsyncUser />
    <template #fallback>加载中</template>
  </Suspense>
</template>
\`\`\`

\`AsyncUser\` 还在请求时显示「加载中」。请求抛错时，段落换成错误信息。

### 编译器宏和普通导入可以写在一起

从 \`vue\` 导入的是运行时 API，例如 \`ref\`、\`computed\`、\`useTemplateRef\`。宏和它们放在同一个 \`<script setup>\` 里，各干各的。

\`\`\`vue
<script setup>
import { computed, ref } from 'vue';
const props = defineProps({ price: Number });
const n = ref(1);
const total = computed(() => props.price * n.value);
<\/script>

<template>
  <p>{{ total }}</p>
</template>
\`\`\`

\`price\` 是 10、\`n\` 是 1 时，段落显示 10。\`n.value = 2\` 后显示 20。

## 看完你应该能

- 新建一个 \`<script setup>\` 组件，引入子组件并在模板里直接使用
- 用 \`defineProps\` 和 \`withDefaults\` 声明必填标题和默认数字
- 用 \`defineEmits\` 在点击时把一个 id 传给父组件，并且没有 \`import { defineProps }\`
- 用 \`defineExpose\` 露出 \`focus\`，让父组件聚焦输入框
- 用 \`defineOptions\` 写组件名，用 \`defineSlots\` 判断默认插槽在不在
- 用 \`defineModel\` 接住 \`v-model\`，并用 \`set\` 处理 \`capitalize\` 修饰符
- 在 3.5 里用 \`useTemplateRef\` 聚焦，在顶层 \`await\` 时让父级包 \`Suspense\`
- 用 \`useAttrs\`、\`useSlots\` 和 CSS \`v-bind\` 处理透传属性和跟数据走的颜色
`,Me="# 6. 组件、v-model、内置组件\n\n组件之间只走几条路：父传 props，子用事件回话，父用 `v-model` 做双向，插槽把一块模板交给子组件摆放。弹层这类要贴在 `<body>` 上的，用内置的 `Teleport`。\n\n下面都按 `<script setup>` 写。≥3.4 的 `defineModel` 能缩短 `v-model`，下一章再收。这一章先把 3.0 就有的拼法写熟。\n\n## 入门\n\n子组件要被父组件 `v-model` 绑住时，约定是：prop 名叫 `modelValue`，改动时抛出 `update:modelValue`。\n\n```vue\n<script setup>\ndefineProps({ modelValue: String });\nconst emit = defineEmits(['update:modelValue']);\nfunction onInput(e) {\n  emit('update:modelValue', e.target.value);\n}\n<\/script>\n\n<template>\n  <input :value=\"modelValue\" @input=\"onInput\" />\n</template>\n```\n\n父组件写 `<Field v-model=\"name\" />`。用户输入 Ada，父组件的 `name` 变成 Ada。\n\nprops 是只读的。子组件不要给 `modelValue` 重新赋值，要改就 `emit`。父组件传来的对象也一样：可以读，不要改它的字段。要一份自己的副本，用 `ref` 或 `computed` 的 get/set。\n\n## 初级\n\n**先声明事件，避免漏到根节点**\n\n```vue\n<script setup>\nconst emit = defineEmits(['save']);\nfunction submit() {\n  emit('save', 'ok');\n}\n<\/script>\n\n<template>\n  <button @click=\"submit\">保存</button>\n</template>\n```\n\n父组件 `@save` 收到 `'ok'`。声明过的事件不会进 `$attrs`，也就不会变成根 DOM 上的原生监听。\n\n**一个组件上可以有多个 v-model**\n\n```vue\n<script setup>\ndefineProps({ title: String, open: Boolean });\nconst emit = defineEmits(['update:title', 'update:open']);\n<\/script>\n```\n\n父组件写 `v-model:title=\"name\"` 和 `v-model:open=\"show\"`，对应两对 prop 和 `update:` 事件。Vue 2 的 `.sync` 在这里不要再用。\n\n**默认插槽：父组件塞进来的内容**\n\n```vue\n<template>\n  <section>\n    <h3>卡片</h3>\n    <slot />\n  </section>\n</template>\n```\n\n父组件写 `<Card>正文</Card>` 时，页面是标题「卡片」加上「正文」。\n\n**带数据的插槽：子组件把一行数据交出去**\n\n```vue\n<script setup>\ndefineProps({ item: Object });\n<\/script>\n\n<template>\n  <slot name=\"row\" :item=\"item\">{{ item.name }}</slot>\n</template>\n```\n\n父组件可以用 `<template #row=\"{ item }\">{{ item.name }}</template>` 自己决定怎么画。不写这个模板时，显示 `item.name`。\n\n最常见的错：自定义组件仍用 Vue 2 的 `value` + `input`。父组件写了 `v-model`，子组件却在听 `input`、读 `value`，输入框永远是空的，父组件变量也不变。3 的默认名字是 `modelValue` 和 `update:modelValue`。\n\n### props 的类型和默认值\n\n运行时声明能在开发环境里检查类型。对象和数组的默认值必须是函数，否则每个实例会共享同一份。\n\n```vue\n<script setup>\nconst props = withDefaults(\n  defineProps({\n    title: { type: String, required: true },\n    tags: { type: Array, default: () => [] },\n  }),\n  { title: '' },\n);\n<\/script>\n```\n\n父组件没写 `tags` 时，每个实例各自拿到一个新数组。`title` 必填，漏了会在开发环境告警。TypeScript 项目更常写成 `defineProps<{ title: string; tags?: string[] }>()`，默认值仍用 `withDefaults`。\n\n### provide 和 inject\n\n祖先要把一份数据交给很深的子孙，又不想每一层都写 props，用 `provide`。子孙用 `inject` 取。这不是响应式的替代品：传一个 `ref`，子孙拿到的也是那个 `ref`，改 `.value` 两边一起变。\n\n```vue\n<script setup>\nimport { provide, ref } from 'vue';\nconst theme = ref('light');\nprovide('theme', theme);\n<\/script>\n```\n\n```vue\n<script setup>\nimport { inject } from 'vue';\nconst theme = inject('theme', 'light');\n<\/script>\n```\n\n没人 `provide` 时，第二个参数 `'light'` 是默认值。键用字符串容易撞名，库里更常导出一个 `InjectionKey`。只隔一层父子时，继续用 props，不要为了少写一个属性就 `provide`。\n\n### 动态组件\n\n同一个位置要换成另一个组件，用 `<component :is=\"view\">`。`:is` 可以是组件对象，也可以是已注册的名字。\n\n```vue\n<script setup>\nimport { ref } from 'vue';\nimport Draft from './Draft.vue';\nimport Sent from './Sent.vue';\nconst view = ref(Draft);\n<\/script>\n\n<template>\n  <component :is=\"view\" />\n  <button @click=\"view = Sent\">已发送</button>\n</template>\n```\n\n点按钮后，草稿换成已发送。默认会把旧组件卸掉。要留下输入，用下一节的 `KeepAlive` 包住它。\n\n## 中级\n\n对话框要盖住整页，而且外层常常有 `overflow: hidden`。用 `Teleport` 把节点送到 `body` 下，数据仍然留在当前组件。\n\n```vue\n<script setup>\nimport { ref } from 'vue';\nconst open = ref(false);\n<\/script>\n\n<template>\n  <button @click=\"open = true\">打开</button>\n  <Teleport to=\"body\">\n    <div v-if=\"open\" class=\"modal\">\n      <p>对话框</p>\n      <button @click=\"open = false\">关闭</button>\n    </div>\n  </Teleport>\n</template>\n```\n\n点「打开」，`body` 末尾出现对话框；点「关闭」，对话框消失。`open` 还是这个组件自己的 `ref`。\n\n什么时候用：模态框、全屏菜单、要逃离裁剪的提示。什么时候别用：页面正文里的卡片和表单，它们就该留在父布局里。`Teleport` 只搬 DOM，不代替 props。`disabled` 设为 true 时，内容留在原处，用来做「移动端才传送」之类的开关。\n\n组件有多个根时，没有唯一节点可接收 class、id。把要落在哪个根上写清楚：`v-bind=\"$attrs\"`。只有一个根时，没声明成 props 的属性会自动落在那个根上，一般不用管。`inheritAttrs: false` 可以关掉这份自动绑定，3.3 起放在 `defineOptions` 里。\n\n## 高级\n\n异步组件和长列表跳过更新，是页面已经慢了或要拆包时才用的。现在用不上也没关系。\n\n子组件 `<script setup>` 里有顶层 `await` 时，父级用 `Suspense` 给一个等待画面：\n\n```vue\n<template>\n  <Suspense>\n    <AsyncPage />\n    <template #fallback>加载中</template>\n  </Suspense>\n</template>\n```\n\n`AsyncPage` 还在请求时，页面显示「加载中」；请求结束，换成那个页面。请求抛错时，这里不会自动变成错误页，要在外层用 `onErrorCaptured` 接住。普通列表的加载态用 `v-if` 就够，不必包 `Suspense`。\n\n路由级组件想拆包，用 `defineAsyncComponent`：\n\n```vue\n<script setup>\nimport { defineAsyncComponent } from 'vue';\nconst Book = defineAsyncComponent(() => import('./Book.vue'));\n<\/script>\n\n<template>\n  <Book />\n</template>\n```\n\n第一次渲染 `Book` 时才去下载那份 JS。可以再配 `loadingComponent` 和 `errorComponent`。\n\n`v-memo`（≥3.2）写在大列表的一行上：`<div v-memo=\"[item.id, selected]\">`。依赖数组没变时，这一行跳过更新。依赖写漏了，该变的文字会卡住。列表不到明显卡顿，不要加。\n\n### KeepAlive 和 Transition\n\n`<KeepAlive>` 包住动态组件或路由出口后，切走时不销毁，输入和滚动还在。切走走 `onDeactivated`，再回来走 `onActivated`，不会重新 `onMounted`。\n\n```vue\n<template>\n  <KeepAlive include=\"Draft\" :max=\"4\">\n    <component :is=\"view\" />\n  </KeepAlive>\n</template>\n```\n\n`include` 认的是组件 `name`，不是文件名。`<script setup>` 默认没有名字，用 `defineOptions({ name: 'Draft' })` 写上，否则缓存对不上。`:max` 限制个数，超出时丢掉最久没访问的那份。每次进入都要重新请求的页面不要包它，否则 `onMounted` 里的请求只跑第一次。\n\n`<Transition>` 包住 `v-if` 或动态组件，进入和离开时加上 CSS 类。默认类名是 `v-enter-from`、`v-enter-active`、`v-leave-to`。Vue 2 的 `v-enter` 在 3 里改成了 `v-enter-from`。只做显隐、没有动画时不必包。\n\n### 组件上的 ref\n\n父组件要调用子组件的 `focus`，给子组件一个模板 ref。`<script setup>` 默认是关闭的，必须 `defineExpose` 才看得到方法。\n\n```vue\n<script setup>\nfunction focus() {}\ndefineExpose({ focus });\n<\/script>\n```\n\n父组件 `child.value.focus()`。没有 `defineExpose` 时，`child.value` 是空的，这不是 ref 写错了。不要去遍历子组件列表来找，`$children` 在 3 里已经删除。\n\n## 看完你应该能\n\n- 写一个 `modelValue` 输入框，用父组件的 `v-model` 接住\n- 用 `defineEmits` 声明 `save`，确认它不会掉到根节点上\n- 用 `withDefaults` 给数组 prop 一个工厂函数默认值\n- 用 `provide` / `inject` 把一个 `ref` 传给深层子组件，并知道只隔一层时仍用 props\n- 写一个默认插槽卡片，并写一个把 `item` 交给父组件的具名插槽\n- 用 `<component :is>` 切换组件，需要留住输入时再包 `KeepAlive`\n- 用 `Teleport to=\"body\"` 做打开/关闭对话框\n- 用 `defineExpose` 把 `focus` 交给父组件的模板 ref\n",Ne=`# 7. Vue 3.3 – 3.5

新项目按 **3.5** 写。3.3 补的是组件名字和类型，3.4 把 \`defineModel\` 变成可以依赖的写法，3.5 让 props 解构保持响应，并加上模板 ref 的新写法。

更早的 \`ref\`、\`computed\`、\`<script setup>\` 不用改。这一章只加「少写样板」的那几项。

## 入门

双向绑定从 3.4 起用 \`defineModel\`。它在内部就是 \`modelValue\` 和 \`update:modelValue\`，返回一个 \`ref\`。

\`\`\`vue
<script setup>
const model = defineModel({ default: '' });
<\/script>

<template>
  <input v-model="model" />
</template>
\`\`\`

父组件写 \`<Field v-model="name" />\`。输入 Ada，父组件的 \`name\` 变成 Ada。脚本里读的是 \`model.value\`。

这一层可以先不管：泛型组件、\`defineSlots\`、\`useId\`、\`onWatcherCleanup\`。只有一个 \`v-model\` 时，记 \`defineModel\` 就够。项目若还在 3.2，回到上一章手写 \`modelValue\`。

## 初级

**多个字段就给 \`defineModel\` 起名字**

\`\`\`vue
<script setup>
const title = defineModel('title', { default: '' });
const open = defineModel('open', { default: false });
<\/script>

<template>
  <input v-model="title" />
</template>
\`\`\`

父组件写 \`v-model:title="name"\` 时，输入写回 \`name\`。\`open\` 留给复选框用同样的方式。

**组件名写在 setup 里，3.3 起**

\`\`\`vue
<script setup>
defineOptions({ name: 'UserList' });
<\/script>
\`\`\`

\`KeepAlive\` 的 \`include="UserList"\` 能匹配到这个组件。3.3 之前做不到这一点，得再加一块不带 \`setup\` 的 \`<script>\`。

**模板属性和变量同名时可以省略，3.4 起**

\`\`\`vue
<script setup>
import { ref } from 'vue';
const id = ref('a1');
const src = ref('/a.png');
<\/script>

<template>
  <img :id :src alt="封面" />
</template>
\`\`\`

渲染出来的图片 id 是 a1，地址是 \`/a.png\`。等价于 \`:id="id"\` 和 \`:src="src"\`。3.3 及更早要写全，否则编译失败。

**类型可以从别的文件引进来，3.3 起**

\`\`\`vue
<script setup lang="ts">
import type { TitleProps } from './types';
const props = defineProps<TitleProps>();
<\/script>
\`\`\`

\`props.title\` 的类型跟 \`types.ts\` 里声明的一样。这只影响类型检查，运行时仍然要靠你传对 props。

最常见的错：在 3.4 或更早把 props 解构，以为和 3.5 一样还能响应。

\`\`\`vue
<script setup>
const { title } = defineProps({ title: String });
<\/script>

<template>
  <h2>{{ title }}</h2>
</template>
\`\`\`

在 3.4 里，父组件后来把标题从「旧」改成「新」，这里的 \`<h2>\` 仍显示旧。解构拿到的是第一次的字符串。3.5 之前请写 \`const props = defineProps(...)\`，模板用 \`props.title\`。

## 中级

3.5 的页面可以同时用两件省事的写法：解构 props（编译器会把它编回 \`props.title\`，所以还是响应的），以及 \`useTemplateRef\` 拿到 DOM。打开弹层时让输入框聚焦，就是这个组合。

\`\`\`vue
<script setup>
import { onMounted, useTemplateRef } from 'vue';
const { label = '名称' } = defineProps({ label: String });
const model = defineModel({ default: '' });
const input = useTemplateRef('input');
onMounted(() => input.value?.focus());
<\/script>

<template>
  <label>
    {{ label }}
    <input ref="input" v-model="model" />
  </label>
</template>
\`\`\`

挂载后输入框获得焦点。父组件改 \`label\`，左边的字会跟着变；输入则写回父组件的 \`v-model\`。

什么时候用：依赖已经是 3.5，你愿意少写 \`props.\`，并且模板 ref 不想跟变量名绑死。什么时候别用：还要支持 3.4。那里解构会丢掉响应，\`useTemplateRef\` 也不存在。也别以为 \`label\` 变成了 ref，脚本里没有 \`label.value\` 这种东西，它只是编译后仍会读取最新 props。

\`toValue\`（3.3）用来写工具函数：参数可能是 ref、普通值或 getter 时，用它取出当前值。组件自己的数据直接 \`.value\` 即可。

## 高级

无障碍 id，和「监听回调里取消上一次请求」，是 3.5 才需要细看的两件事。现在用不上也没关系。

表单控件要一对 \`id\` 和 \`label for\`，服务端渲染时又不能用 \`Math.random()\`，否则水和客户端对不上。用 \`useId\`：

\`\`\`vue
<script setup>
import { useId } from 'vue';
const id = useId();
<\/script>

<template>
  <label :for="id">姓名</label>
  <input :id="id" />
</template>
\`\`\`

标签的 \`for\` 和输入框的 \`id\` 是同一个字符串，点标签能聚焦输入框。换一次渲染，这一对仍然匹配。

请求写在 \`watch\` 里时，关键词连着变会发出很多次。3.5 可以在回调里登记清理，下一次执行前先中断上一次：

\`\`\`vue
<script setup>
import { ref, watch, onWatcherCleanup } from 'vue';
const q = ref('');
watch(q, (keyword) => {
  const ctrl = new AbortController();
  onWatcherCleanup(() => ctrl.abort());
  fetch('/api?q=' + keyword, { signal: ctrl.signal });
});
<\/script>
\`\`\`

快速把 \`q\` 从 a 改成 b 时，a 那次请求会被 abort，只有最后一次继续。页面简单、没有搜索框时，继续用普通 \`watch\` 即可。

另外两件不要追：

- **Reactivity Transform**（\`$ref\` 这种免写 \`.value\` 的实验）已经放弃。新代码写 \`.value\`。
- 泛型组件 \`<script setup generic="T">\` 和 \`defineSlots\` 是给组件库做类型的。业务页可以一直不写。Vue Vapor（不用虚拟 DOM 的运行时）还不是默认，不用改构建。

3.5 同时把响应式的内存和触发做准了，SSR 水合也有改进。应用代码通常看不出差别。

## 看完你应该能

- 用 \`defineModel\` 写一个输入框，父组件用 \`v-model\` 接住
- 用 \`defineModel('title')\` 配合父组件的 \`v-model:title\`
- 用 \`defineOptions\` 给组件起名，让 \`KeepAlive\` 的 \`include\` 对得上
- 在 3.5 里解构 \`label\` 并配合 \`useTemplateRef\` 在挂载后聚焦
- 指出 3.4 里解构 props 会让标题停在旧值，以及不要再写 \`$ref\`
`,Pe=`# 8. Vue 3 生态

Vue 本身不管路由和跨页状态。新项目的配套是：Vite 打包，Vue Router 4 管地址，Pinia 管登录用户这类全局数据。UI 库要选声明支持 Vue 3 的那一版。

本仓库前端是 Vite + React，插件是 \`@vitejs/plugin-react\`。学 Vue 时换成 \`@vitejs/plugin-vue\`，工具链是同一类。

## 入门

官方脚手架会把 Vite、单文件组件插件和目录一起生成好。在空目录执行 \`npm create vue@latest\`，按提示选上 Router 和 Pinia 即可。

入口只负责创建应用并挂上插件：

\`\`\`vue
<script>
import { createApp } from 'vue';
import App from './App.vue';
import router from './router';

const app = createApp(App);
app.use(router);
app.mount('#app');
<\/script>
\`\`\`

浏览器打开开发地址，能看到 \`App.vue\` 的模板。地址变化时由 \`router\` 决定显示哪个页面。

vue-cli 不再作为新项目的推荐脚手架。这一层可以先不管：导航守卫、Pinia 插件、测试、UI 库的主题变量。先把脚手架跑起来。

## 初级

**路由表：路径对应组件**

\`\`\`vue
<script>
import { createRouter, createWebHistory } from 'vue-router';
import Page from './Page.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [{ path: '/p/:id', component: Page, props: true }],
});
<\/script>
\`\`\`

访问 \`/p/3\` 会渲染 \`Page\`。\`props: true\` 表示路由参数 \`id\` 同时变成组件的 prop。

**页面里读当前地址**

\`\`\`vue
<script setup>
import { useRoute, useRouter } from 'vue-router';
const route = useRoute();
const router = useRouter();
function open() {
  router.push('/p/3');
}
<\/script>

<template>
  <p>{{ route.params.id }}</p>
</template>
\`\`\`

当前地址是 \`/p/3\` 时，段落显示 3。调用 \`open()\` 会跳到这个地址。用的是组合式的 \`useRoute\` / \`useRouter\`，不要在新代码里用 \`this.$route\`。

**跨页状态用 Pinia 的 setup 写法**

Store 放在单独文件 \`stores/user.js\` 里（不要带下面的 \`<script>\` 标签）：

\`\`\`vue
<script>
import { ref } from 'vue';
import { defineStore } from 'pinia';

export const useUser = defineStore('user', () => {
  const name = ref('');
  function setName(v) {
    name.value = v;
  }
  return { name, setName };
});
<\/script>
\`\`\`

没有 mutations。同步和异步都写在函数里，最后 \`return\` 给组件用。

组件里直接调用：

\`\`\`vue
<script setup>
import { useUser } from './stores/user';
const user = useUser();
user.setName('Ada');
<\/script>

<template>
  <p>{{ user.name }}</p>
</template>
\`\`\`

页面显示 Ada。另一个页面再 \`useUser()\`，拿到的是同一份 \`name\`。

入口还要 \`app.use(createPinia())\`，否则 \`useUser()\` 会报错。

最常见的错：装了 Vue 2 时代的 \`vue-router@3\` 或 \`vuex@3\`。它们的 \`Vue.use\` 对不上 \`createApp\`，要么安装失败，要么路由不切换。Vue 3 用 \`vue-router@4\`。Vuex 4 能跑在 Vue 3 上，新项目仍用 Pinia。

## 中级

一个详情页通常两件事放在一起：从地址拿 id，从 Pinia 拿「有没有登录」。列表数据属于这一页，继续用本地 \`ref\`，不要什么都放进 store。

\`\`\`vue
<script setup>
import { useRoute } from 'vue-router';
import { useUser } from './stores/user';
const route = useRoute();
const user = useUser();
<\/script>

<template>
  <p v-if="user.name">{{ user.name }} 在看 {{ route.params.id }}</p>
  <p v-else>请先登录</p>
</template>
\`\`\`

\`user.name\` 是 Ada、地址是 \`/p/3\` 时，显示「Ada 在看 3」。没登录时显示「请先登录」。

什么时候用：地址决定打开哪一条，登录态、购物车数量这种换页还要在的数据。什么时候别用：输入框里打到一半的文字、某一页的折叠开关。那些用 \`ref\` 放在组件里，离开页面就该消失。

\`router-view\` 可以套 \`KeepAlive\`，用插槽拿到当前页面组件。\`beforeRouteEnter\` 进入前还没有组件实例，读不到 \`ref\`，要等进入之后再请求。守卫先会「进页面之前能不能进」就够，细的请求放 \`onMounted\` 或 \`watch(route)\`。

## 高级

测试和 UI 库的选型，等页面能跑通再做。现在用不上也没关系。

组件测试用 Vue Test Utils 2 加 Vitest。下面这段确认按钮会改 store 里的名字：

\`\`\`vue
<script>
import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import NameButton from './NameButton.vue';

const wrapper = mount(NameButton, { global: { plugins: [createPinia()] } });
<\/script>
\`\`\`

\`mount\` 之后可以 \`await wrapper.get('button').trigger('click')\`，再断言页面上的文字。Vue Test Utils 1 是给 Vue 2 的，不要装。Testing Library 也有 Vue 版，和上面二选一即可。

UI 认准 peer 依赖是 Vue 3 的包：Element Plus、Vuetify 3、Naive UI、Ant Design Vue 4。Element UI（没有 Plus）是 Vue 2 的，装上会和 \`createApp\` 冲突。

和 React 的概念可以这样记，方便你在本仓库两边切换：

| Vue 3 | React |
| --- | --- |
| \`ref\`，模板自动拆开 \`.value\` | \`useState\` |
| \`computed\` | 渲染时直接算，或 \`useMemo\` |
| \`watch\` / \`watchEffect\` | \`useEffect\` |
| \`onMounted\` | 空依赖的 \`useEffect\` |
| composable \`useXxx\` | 自定义 Hook |
| \`Teleport\` | \`createPortal\` |
| \`defineModel\` | \`value\` 加 \`onChange\` |
| Pinia | Zustand / Redux |
| 单文件模板 | JSX |

Vue 默认按用到的数据更新那一块；React 默认重新执行函数再做 diff。两边都可能写出慢页面，只是慢的位置不同。

## 看完你应该能

- 用 \`npm create vue@latest\` 生成一个带 Vite 的项目并在浏览器打开
- 配一条 \`/p/:id\` 路由，页面里用 \`useRoute\` 显示出 id
- 写一个 Pinia store 保存 \`name\`，两个页面读到同一份
- 做一个详情页：没登录显示提示，登录后显示名字和路由 id
- 安装 UI 库时核对它支持 Vue 3，测试时用 Vue Test Utils 2
`,Fe="# 9. 从 Vue 2 迁到 Vue 3\n\n官方说明在 [v3-migration.vuejs.org](https://v3-migration.vuejs.org/)，批量替换可以看 `vue-codemod`。这一章只写会让 Vue 2 代码跑不起来、或跑起来行为变了的点。\n\n3 允许 Options API 和 `<script setup>` 待在同一个仓库里。升级当天要换的是入口、依赖和几处已经删除的 API，不是把每个 `data()` 重写一遍。\n\n## 入门\n\n先换启动方式。Vue 2 的全局 `Vue` 和 `new Vue().$mount` 在 3 里没有。一份应用用 `createApp` 创建，插件挂在这份应用上。\n\n```vue\n<script>\nimport { createApp } from 'vue';\nimport App from './App.vue';\nimport router from './router';\n\nconst app = createApp(App);\napp.use(router);\napp.mount('#app');\n<\/script>\n```\n\n页面挂到 `#app`，并且只有这个应用能用这次装上的路由。\n\n这一层可以先不管：过滤器怎么改、事件总线、函数式组件、`$children`。入口能起来之后，再按报错往下修。模板里的 `v-if`、`v-for`、`@click` 大多不用动。\n\n## 初级\n\n**自定义组件的 v-model 改名**\n\nVue 2 默认是 prop `value`、事件 `input`。3 默认是 `modelValue` 和 `update:modelValue`。\n\n```vue\n<script setup>\ndefineProps({ modelValue: String });\nconst emit = defineEmits(['update:modelValue']);\nfunction onInput(e) {\n  emit('update:modelValue', e.target.value);\n}\n<\/script>\n\n<template>\n  <input :value=\"modelValue\" @input=\"onInput\" />\n</template>\n```\n\n父组件的 `<Field v-model=\"name\" />` 又能写回 `name`。以前的 `.sync` 改成 `v-model:title` 这种带参数的写法。\n\n**生命周期改名**\n\n`beforeDestroy` 改成 `beforeUnmount`，`destroyed` 改成 `unmounted`。`<script setup>` 里写成：\n\n```vue\n<script setup>\nimport { onBeforeUnmount, onUnmounted } from 'vue';\nonBeforeUnmount(() => console.log('要卸载'));\nonUnmounted(() => console.log('已卸载'));\n<\/script>\n```\n\n组件从页面拿掉时，先打印「要卸载」，再打印「已卸载」。旧名字的钩子不会被调用，定时器就会残留。\n\n**过滤器和 `$set` 换成普通函数、直接赋值**\n\n```vue\n<script setup>\nimport { ref } from 'vue';\nconst price = ref(1999);\nconst state = ref({ tags: [] });\nfunction yuan(n) {\n  return '¥' + n;\n}\nfunction addTag() {\n  state.value.tags.push('新');\n}\n<\/script>\n\n<template>\n  <p>{{ yuan(price) }}</p>\n</template>\n```\n\n页面显示 ¥1999。`addTag` 之后数组里有「新」，界面会更新。不用 `Vue.set`，模板里也不再写 `{{ price | yuan }}`，过滤器已删除。\n\n**旧插槽属性换成 `v-slot`**\n\n`slot=\"header\"` 和 `slot-scope` 换成 `<template #header>`、`<template #row=\"{ item }\">`。2.6 就可以先改，和升级 Vue 3 分开做。\n\n必改对照（行为会直接变或直接报错）：\n\n| Vue 2 | Vue 3 |\n| --- | --- |\n| `new Vue().$mount` | `createApp(App).mount` |\n| `Vue.use(Router)` | `app.use(router)` |\n| 自定义 `v-model` 的 `value` / `input` | `modelValue` / `update:modelValue` |\n| `.sync` | `v-model:foo` |\n| `.native` | 删掉；用 `emits` 区分组件事件和原生事件 |\n| `$listeners` | 合并进 `$attrs`（含 `onXxx`） |\n| `$on` `$off` `$once` | 删除；跨组件通信用 props、Pinia 或 mitt |\n| `filters` | 函数或 `computed` |\n| `beforeDestroy` / `destroyed` | `beforeUnmount` / `unmounted` |\n| 指令 `inserted` / `unbind` | `mounted` / `unmounted` |\n| `Vue.set` / `$set` | 直接赋值 |\n| `slot` / `slot-scope` | `v-slot` |\n| `{ functional: true }` | 普通函数 `(props, { slots }) => ...` |\n| `$children` | 删除；用 provide 或模板 ref |\n| 同一节点 `v-if` + `v-for` | 明确禁止 |\n\n最常见的错：`v-if` 和 `v-for` 写在同一个标签上。Vue 2 里它「有时能跑」，只是优先级容易看错。Vue 3 直接编译报错，列表出不来。把 `v-for` 放在 `<template>` 或外层，`v-if` 放在内层元素上。\n\n## 中级\n\n一个旧的选项式表单组件，如果这段逻辑你正在改，就顺手收成 `<script setup>`。仓库里没人动的页面可以继续留 Options API，3 能跑。\n\n```vue\n<script setup>\nimport { computed, ref } from 'vue';\nconst props = defineProps({ modelValue: String });\nconst emit = defineEmits(['update:modelValue']);\nconst text = computed({\n  get: () => props.modelValue,\n  set: (v) => emit('update:modelValue', v),\n});\n<\/script>\n\n<template>\n  <input v-model=\"text\" />\n</template>\n```\n\n父组件 `<Field v-model=\"name\" />` 输入时，`name` 跟着变。这就是旧 `value` + `input` 的替代。\n\n什么时候用：这个文件本来就要改需求，或者它用了过滤器、`$on`、`.sync`，不改就不能编译。什么时候别用：为了「全仓库一种风格」在升级当天改完所有 `data()`。行为对齐、依赖升完就可以发版。Composition API 是可读性上的整理，不是 3 的强制门槛。\n\n建议节奏：\n\n1. 先升到 Vue 2.7，把插槽改成 `v-slot`，去掉过滤器和事件总线，能抽的 mixin 改成函数。\n2. 再换 Vue 3：入口改 `createApp`，`v-model` 改名，路由换 4，UI 库换对应的 Vue 3 版。\n3. 新文件用 `<script setup>`。旧的 Options 组件留着，两边可以互相引用。\n\n构建也要换配套，否则入口改了仍然起不来：\n\n- webpack + vue-loader 15：新项目用 Vite 和 `@vitejs/plugin-vue`\n- vue-router 3 换成 4，`new VueRouter` 换成 `createRouter`\n- vuex 3 换成 Pinia，或临时用 vuex 4\n- Element UI 换成 Element Plus\n\n## 高级\n\n事件总线和 `$children` 是老代码里藏得比较深的两处。业务已经能用 props 说清时，现在用不上替代方案也没关系。\n\nVue 2 里常见 `bus.$on` / `bus.$emit`。实例上的 `$on` 已经删除。两个组件确实不在一棵父子树上、又不值得进 Pinia 时，用一个很小的 mitt：\n\n```vue\n<script>\nimport mitt from 'mitt';\nexport const bus = mitt();\n<\/script>\n```\n\n发送方 `bus.emit('saved', id)`，接收方在 `onMounted` 里 `bus.on('saved', handler)`，并在 `onUnmounted` 里 `bus.off('saved', handler)`。只剩父子通信时，删掉总线，改回 props 和 emit。\n\n`$children` 也删除了。父组件要调用某个子组件的 `focus`，给那个子组件 `ref`，子组件用 `defineExpose` 露出方法。不要去遍历「所有子组件」来找。\n\n函数式组件 `{ functional: true }` 改成普通函数，参数是 props 和带 `slots` 的上下文。页面组件很少需要它。自定义指令如果还写着 `inserted`，改名为 `mounted`，否则指令不会执行。\n\n升级清单核对完、页面能完成主流程之后就可以停。剩下的 Options 组件等下次改到那个文件再动。\n\n### 还会直接报错或行为变了的点\n\n这些不在每天的模板里，但一升级就会在控制台或编译期出现：\n\n| Vue 2 | Vue 3 里怎么处理 |\n| --- | --- |\n| `Vue.prototype.$http = ...` | `app.config.globalProperties.$http = ...`，只对这份应用生效 |\n| `Vue.component` / `Vue.directive` 全局注册 | `app.component` / `app.directive` |\n| `@keyup.13`、`keyCodes` | 改成 `@keyup.enter`。数字键码已删除 |\n| 组件上的 `.native` | 删掉。组件事件写进 `emits`，其余监听落在根节点 |\n| 多根组件（3 允许 Fragment） | 父组件传来的 class 不再自动落到「唯一根」上，要自己 `v-bind=\"$attrs\"` |\n| `v-model` 用在原生组件上的 `model` 选项 | 改成 `defineModel` 或 `modelValue`。原生 `<input v-model>` 不用改 |\n| 渲染函数里的 `h` 从 `this.$createElement` 来 | 从 `'vue'` 引入 `h`，参数顺序仍是类型、属性、子节点 |\n| `functional: true` 模板 | 改成函数组件，或普通组件。性能差别在 3 里已经很小 |\n| 异步组件写成 `() => import()` 工厂 | 用 `defineAsyncComponent(() => import())` |\n| `inline-template`、`$scopedSlots` | 删除。插槽统一走 `slots` / `v-slot` |\n| 过滤器写在 `v-bind` 里 | 改成方法或计算属性。模板里 `{{ }}` 和属性绑定都不再有过滤器 |\n\n全局 API 挂在 `app` 上，是为了同一页能有两份 Vue 应用，互不污染。测试和微前端里这一点会碰到。普通单页只创建一次 `createApp` 即可。\n\n响应式的差别不必在迁移当天改业务：2 是 `Object.defineProperty`，给对象新增字段要 `$set`；3 是 Proxy，直接赋值就会更新。数组按下标改、给对象加新键，在 3 里不用再包一层。旧代码里的 `$set` 删掉即可，不是改成别的 API。\n\n## 看完你应该能\n\n- 把 `new Vue().$mount` 换成 `createApp`，并用 `app.use` 装上路由\n- 把自定义组件的 `value` / `input` 换成 `modelValue` / `update:modelValue`\n- 把 `beforeDestroy` 换成 `onBeforeUnmount`，把过滤器换成函数\n- 把写在同一节点上的 `v-if` 和 `v-for` 拆开，让列表重新编译通过\n- 决定哪个文件今天改成 `<script setup>`，哪个 Options 组件先留着\n",Ie=`# Vue 3

面向新项目，也面向从 Vue 2 升级。默认按 **Composition API + \`<script setup>\`** 写。Options API 在 3 里仍然正式支持，新文件用 \`<script setup>\`。

当前主线：**3.5.x**（2024-09 起，之后多为补丁）。文档：[vuejs.org](https://vuejs.org/) / [cn.vuejs.org](https://cn.vuejs.org/)。

本仓库前端是 React，这份 Vue 笔记放在博客教程里学习用。Vue 2 对照：[vue2](../vue2/README.md)。

读者会写 HTML，也会写函数、对象和数组。下面每篇都按这个起点讲。

## 怎么读

| 顺序 | 文档 | 内容 | 版本 |
| --- | --- | --- | --- |
| 1 | [版本时间线](./01-version-timeline.md) | 3.0 → 3.5 特性表 | 查阅 |
| 2 | [相对 Vue 2 的核心变化](./02-core-changes.md) | createApp、多根、Teleport | **≥3.0** |
| 3 | [Proxy 响应式](./03-reactivity.md) | ref / reactive / computed / 不再需要 \`$set\` | **≥3.0** |
| 4 | [Composition API](./04-composition-api.md) | setup、生命周期、watch、composables | **≥3.0** |
| 5 | [\`<script setup>\`](./05-script-setup.md) | 宏、defineProps/Emits | **≥3.2 推荐写法** |
| 6 | [组件、插槽、内置](./06-components.md) | v-model 参数、Teleport、Suspense、Fragment | **≥3.0** |
| 7 | [3.3–3.5](./07-vue-3-3-to-3-5.md) | defineModel、useTemplateRef、props 解构 | **≥3.3 / 3.4 / 3.5** |
| 8 | [生态](./08-ecosystem.md) | Vite、Router 4、Pinia | 实践 |
| 9 | [从 2 迁移](./09-migration-from-v2.md) | 破坏性变更清单 | 升级 |

最短路径（新项目，按 3.5）：\`createApp\` → \`ref\`/\`computed\` → \`<script setup>\` + \`defineProps\` → \`v-model\` / 插槽 → 需要双向再 \`defineModel\`（≥3.4）。

### 九篇各自解决一件事

第 1 篇查版本，第 2 篇对照 Vue 2 的入口和模板结构，第 3 篇管数据怎么变，第 4 篇把逻辑收进函数，第 5 篇用编译器宏写组件，第 6 篇让组件互相通信，第 7 篇用上 3.3 到 3.5 的省事写法，第 8 篇接上路由和全局状态，第 9 篇把旧项目改到能编译。

## 入门

只读第 1、2 章。你会创建应用，并用一个 \`ref\` 在按钮上计数。

### 创建一个应用

\`createApp\` 接收根组件，\`mount\` 把它画进页面上已经有的节点。

\`\`\`vue
<script>
import { createApp } from 'vue';
import App from './App.vue';

createApp(App).mount('#app');
<\/script>
\`\`\`

\`index.html\` 里有 \`<div id="app"></div>\` 时，这块区域显示 \`App.vue\`。

### 用 ref 计数

\`ref\` 包住一个会变的值，模板里直接写名字，点击会加 1。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const n = ref(0);
<\/script>

<template>
  <button @click="n++">{{ n }}</button>
</template>
\`\`\`

点一下，按钮上的数字从 0 变成 1。模板里写 \`n\`，不用写 \`n.value\`。

### 组件可以并列两个根

Vue 3 的模板最外层可以有多个节点，中间不必再包一层 \`div\`。

\`\`\`vue
<template>
  <header>标题</header>
  <main>正文</main>
</template>
\`\`\`

页面上是「标题」和「正文」两块。这种多个根叫 Fragment。

### 先对上版本再抄代码

新项目安装 Vue 3.5。\`defineModel\` 要 3.4，\`useTemplateRef\` 要 3.5，版本不够时编译器会说宏不存在。查表用[版本时间线](./01-version-timeline.md)。

## 初级

读第 3、4、5 章。每天写组件，会四件事：\`ref\` 存数据，\`computed\` 算展示，\`watch\` 盯变化，\`defineProps\` / \`defineEmits\` 和父组件通信。

### 用 computed 显示派生文字

能从现有数据算出来的字，放进 \`computed\`，源一变，结果跟着变。

\`\`\`vue
<script setup>
import { computed, ref } from 'vue';
const props = defineProps({ title: String });
const n = ref(1);
const label = computed(() => \`\${props.title} \${n.value}\`);
<\/script>

<template>
  <p>{{ label }}</p>
</template>
\`\`\`

\`title\` 是「分数」、\`n\` 是 1 时，页面显示「分数 1」。\`n\` 一变，文字跟着变。

### 用 watch 在值变化时做一件事

\`watch\` 不负责算展示文字，它负责值变了以后去请求、打日志或写回别处。

\`\`\`vue
<script setup>
import { ref, watch } from 'vue';
const keyword = ref('');
watch(keyword, (value) => {
  console.log(value);
});
<\/script>
\`\`\`

把 \`keyword.value\` 改成 \`'vue'\`，控制台打印 vue。

### 向父组件声明 props 和事件

\`defineProps\` 接收父组件传来的数据，\`defineEmits\` 声明子组件会抛出的事件。

\`\`\`vue
<script setup>
const props = defineProps({ title: String });
const emit = defineEmits(['save']);
function onSave() {
  emit('save', props.title);
}
<\/script>

<template>
  <button @click="onSave">{{ props.title }}</button>
</template>
\`\`\`

父组件写 \`<Editor title="日报" @save="onSave" />\`，点击后 \`onSave\` 收到「日报」。

### 同一段逻辑放进 use 开头的函数

计数、请求、监听如果两处都要用，抽成函数，每个组件调用一次就有自己的数据。

\`\`\`vue
<script setup>
import { ref } from 'vue';
function useCounter() {
  const n = ref(0);
  function add() { n.value += 1; }
  return { n, add };
}
const { n, add } = useCounter();
<\/script>

<template>
  <button @click="add">{{ n }}</button>
</template>
\`\`\`

每点一次，数字加 1。另一个组件再调用 \`useCounter()\`，数字互不影响。

## 中级

读第 6、7 章。页面要拆组件：父组件拿数据，子组件用 \`v-model\` 改数据，弹层再用 \`Teleport\`。依赖是 3.4 及以上时，双向绑定用 \`defineModel\`。

### 子组件用 defineModel 接住 v-model

\`defineModel\` 返回一个 ref，输入框改它，父组件的变量跟着改。

\`\`\`vue
<script setup>
const model = defineModel({ default: '' });
<\/script>

<template>
  <input v-model="model" />
</template>
\`\`\`

父组件写 \`<Field v-model="name" />\` 后，输入会写回 \`name\`。输入框、开关这种「子组件改、父组件存」的字段用它。纯展示只用 props。

### 默认插槽把父组件的内容摆进来

子组件写 \`<slot />\` 的地方，会被父组件标签中间的内容换掉。

\`\`\`vue
<template>
  <section>
    <h3>卡片</h3>
    <slot />
  </section>
</template>
\`\`\`

父组件写 \`<Card>正文</Card>\`，页面是「卡片」加上「正文」。

### Teleport 把弹层送到 body

对话框要盖住整页时，用 \`Teleport\` 把节点挂到 \`body\`，数据仍留在当前组件。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const open = ref(false);
<\/script>

<template>
  <button @click="open = true">打开</button>
  <Teleport to="body">
    <p v-if="open">对话框</p>
  </Teleport>
</template>
\`\`\`

点「打开」后，这段文字出现在 \`body\` 末尾，\`open\` 仍是这个组件的 ref。

### 3.5 可以解构 props

3.5 里从 \`defineProps\` 解构出来的字段仍会跟着父组件变。更早的版本解构后只是普通值。

\`\`\`vue
<script setup>
const { label = '名称' } = defineProps({ label: String });
<\/script>

<template>
  <span>{{ label }}</span>
</template>
\`\`\`

父组件把 \`label\` 从「名称」改成「姓名」，这里的文字会变成姓名。

## 高级

读第 8、9 章。新项目用 Vite 官方脚手架，路由用 Vue Router 4，跨页状态用 Pinia。旧仓库升级时按迁移清单改入口、依赖和已删除的 API。

### 用 Vue Router 4 读地址参数

\`useRoute()\` 读当前地址，\`params.id\` 就是路径里那一段。

\`\`\`vue
<script setup>
import { useRoute } from 'vue-router';
const route = useRoute();
<\/script>

<template>
  <p>{{ route.params.id }}</p>
</template>
\`\`\`

地址是 \`/p/3\` 时，段落里是 3。配套路由表用 \`createRouter\`，不要用 Vue Router 3。

### 用 Pinia 保存换页还在的数据

登录名这种跨页数据放进 Pinia 的 setup store，两个页面读到同一份。

\`\`\`vue
<script setup>
import { ref } from 'vue';
import { defineStore } from 'pinia';
export const useUser = defineStore('user', () => {
  const name = ref('');
  return { name };
});
<\/script>
\`\`\`

入口还要 \`app.use(createPinia())\`。新项目用 Pinia，不要把 Vuex 当成 Vue 3 的默认选择。

### 异步组件外面套 Suspense

\`<script setup>\` 顶层有 \`await\` 时，这个组件是异步的，父级用 \`Suspense\` 给出等待画面。

\`\`\`vue
<template>
  <Suspense>
    <AsyncPage />
    <template #fallback>加载中</template>
  </Suspense>
</template>
\`\`\`

\`AsyncPage\` 还在请求时显示「加载中」，请求结束换成那个页面。

### 升级时先换入口和已删除的 API

\`new Vue().$mount\` 换成 \`createApp\`，过滤器、\`$on\`、\`.sync\`、\`.native\` 按[迁移篇](./09-migration-from-v2.md)逐条改。Options API 可以留在还没改的文件里。

\`\`\`vue
<script>
import { createApp } from 'vue';
import App from './App.vue';
createApp(App).mount('#app');
<\/script>
\`\`\`

页面挂到 \`#app\`。Router 3、Vuex 3、Element UI 不能配 Vue 3，分别换成 Vue Router 4、Pinia、Element Plus。

## 看完你应该能

- 按上面的表从第 1 篇读到第 9 篇，并说出每一篇在解决什么
- 用 \`createApp\` 挂载应用，并用 \`ref\` 做按钮计数
- 用 \`computed\` 显示派生文字，用 \`watch\` 在关键字变化时打印
- 写一个接收 \`title\`、点击后 \`emit('save')\` 的子组件
- 用 \`defineModel\` 把输入框接回父组件的变量
- 用默认插槽和 \`Teleport\` 做一张卡片和一个对话框
- 在 3.5 里解构 props，并知道更早版本不能这样写
- 新建项目时选 Vue Router 4 和 Pinia，升级旧项目时打开迁移篇
`,Le="# 1. webpack 版本时间线\n\n文档默认 webpack 5。读任何配置以前，先看它是 4 还是 5。本仓库应用不走这张表，用 Vite 8。根 `package.json` 没有 `webpack` 这一项。\n\n| 版本 | 时间 | 一句话 |\n| --- | --- | --- |\n| 1.x | 2012–2016 | CommonJS 打包、loader 雏形 |\n| 2 / 3 | 2016–2017 | Tree shaking 起步、`import()` |\n| **4.0** | 2018-02 | `mode`、`splitChunks` 取代 CommonsChunk、零配也能跑 |\n| **5.0** | 2020-10 | **持久缓存**、Module Federation、更好的 tree shaking、WASM、不再内置 Node polyfill |\n| 5.x 长期 | 2020–今 | 仍是 CRA、大量后台管理系统的基线 |\n| 6 | 规划中 | 未作为本笔记默认 |\n\n表里的版本号和时间保持原样。1.x 到 3 只在特别老的仓库里出现。你打开的若是本仓库的 `vite.config.ts`，用 Vite 那篇的 **8.0 / 2026**。\n\n## 入门\n\n### 先找 4 和 5 两行\n\n先找 **4.0 / 2018-02** 和 **5.0 / 2020-10**。4 开始有 `mode`，不写也能跑；5 是现在老项目的基线。\n\n```js\nmodule.exports = {\n  mode: 'production',\n};\n```\n\n`mode` 从 4 才有。它会打开压缩，并设置 `process.env.NODE_ENV`。\n\n### 看见 CommonsChunk 就是 4 以前\n\n1.x 到 3 的拆包插件名字还是 CommonsChunk。\n\n```js\nplugins: [new webpack.optimize.CommonsChunkPlugin({ name: 'vendor' })]\n```\n\n看到这个构造函数，先按 4 的表头改成 `optimization.splitChunks`，再谈缓存。本仓库没有这份插件。\n\n### 在老项目里印版本\n\n配置能跑之前，先确认二进制是哪一代。\n\n```bash\nnpx webpack --version\n```\n\n这是老项目里的命令，不是本仓库 `package.json` 的脚本。本仓库看 Vite 用 `vite --version`，根依赖是 `vite: ^8.0.1`。\n\n### 2 和 3 带来动态导入\n\n2016–2017 那一行开始有 tree shaking 的起步，以及 `import()`。\n\n```js\nconst page = import('./page.js');\n```\n\n动态 `import()` 到 4、5 仍然是拆异步 chunk 的写法。路由懒加载写在页面里，不写进配置的 `entry`。\n\n## 初级\n\n### contenthash 从 4 开始\n\n每天读老配置，用 4 和 5 的差别判断字段能不能留。\n\n```js\noutput: {\n  filename: 'js/[name].[contenthash:8].js',\n}\n```\n\n内容变了 hash 才变。`[hash]` 会跟着每次构建变，长缓存用 `[contenthash]`。\n\n### splitChunks 取代 CommonsChunk\n\n4 用 `optimization.splitChunks` 做拆包。\n\n```js\noptimization: {\n  splitChunks: { chunks: 'all' },\n}\n```\n\n`chunks: 'all'` 让同步和异步模块都参与。还写着 `CommonsChunkPlugin` 的文件，要先换成这段。\n\n### output.clean 是 5.20 以后\n\n5 已经内置清空输出目录的字段。\n\n```js\noutput: { clean: true }\n```\n\nwebpack 5.20 起用它代替 clean-webpack-plugin。4 没有这个字段。更早的 5 小版本也没有，先对上 `npx webpack --version` 再开。\n\n### 持久缓存是 5 的 type\n\n二次构建变快，靠磁盘缓存。\n\n```js\ncache: { type: 'filesystem' }\n```\n\n这行只属于 **5.0 / 2020-10** 之后。4 的缓存没有这个 `type`。\n\n**最常见的错：** 把 5 的写法和 4 的插件混在一份配置里。例如 5 的 `output.clean` 抄进 webpack 4，配置会直接报不认识的字段。先对上表的版本，再抄插件。\n\n### Node 18 不是 webpack 这张表的门槛\n\nVite 5 起要求 Node 18+。webpack 5 的表没有把 Node 18 写成自己的一行。\n\n```bash\nnode -v\n```\n\n你在本仓库里跑 `vite` 时，Node 仍要满足 Vite 那篇的 18+。读老 webpack 项目时，以那个项目的 engines 为准。\n\n## 中级\n\n### 5 去掉了 Node polyfill\n\n真正维护一个 webpack 5 项目时，看 **5.0 / 2020-10** 带来的三件事：持久缓存、联邦模块、去掉 Node polyfill。\n\n```js\nmodule.exports = {\n  resolve: {\n    fallback: { buffer: false },\n  },\n};\n```\n\n4 会自动填 `Buffer`、`process`。5 去掉了。`buffer: false` 表示明确不垫这个 Node 模块。某个老库确实需要实现时，再换成对应的浏览器包。\n\n### 联邦模块要 5.0 以上\n\nModule Federation 写在 5 的内置插件里。\n\n```js\nnew ModuleFederationPlugin({\n  name: 'admin',\n  filename: 'remoteEntry.js',\n  exposes: { './Widget': './src/Widget.js' },\n  shared: { react: { singleton: true } },\n})\n```\n\n字段是 `name`、`filename`、`remotes`、`exposes`、`shared`。本仓库微前端用 qiankun，不写这个插件。\n\n### 和 5 对齐的周边版本\n\n周边包要和 webpack 5 一起升。\n\n| 包 | 对齐 |\n| --- | --- |\n| `webpack-cli` | 4/5 搭配 webpack 5 |\n| `webpack-dev-server` | 4.x 配 webpack 5 |\n| `html-webpack-plugin` | 5.x |\n| `babel-loader` / `ts-loader` / `css-loader` | 跟 webpack 5 |\n| `mini-css-extract-plugin` | 生产抽 CSS |\n| Module Federation | **≥5.0** 内置 |\n\n`html-webpack-plugin` 5 才能喂给 webpack 5。4 的 html 插件不要留在 5 的项目里。\n\n### devServer 跟着周边表走\n\n本地服务不是 webpack 核心里的一个 `mode`，要装 `webpack-dev-server`。\n\n```js\ndevServer: {\n  port: 8080,\n  hot: true,\n  proxy: { '/api': 'http://127.0.0.1:3000' },\n}\n```\n\n表里写的是 dev-server 4.x 配 webpack 5。本仓库没有这个依赖。主应用的端口和代理在 `server.port`、`server.proxy`。\n\n### tree shaking 在 5 更严格\n\n5 的 tree shaking 比 2 / 3 那一行的起步更完整。包的 `sideEffects` 标错时，CSS 会被摇掉。\n\n```json\n{ \"sideEffects\": [\"**/*.css\"] }\n```\n\nCSS 不要放进 `sideEffects: false` 的范围。没有测量数据时，不要为了体积把整个仓库标成无副作用。\n\n### 什么时候还改 webpack\n\n你在改 CRA、Vue CLI 或公司后台的 webpack 4/5 时，按这张表改。\n\n```bash\nnpx webpack --mode production\n```\n\n它们冻结之后，新的 SPA 用 Vite。本仓库的 `apps/*/vite.config.ts` 不要为了「对齐 5」加一份 webpack。Vue CLI / CRA 底层是 webpack 4/5，开发时也要整包打一遍，所以新项目改用 Vite 的原生 ESM。\n\n## 高级\n\n### 6 不作为默认\n\n表的最后一行写着 6 还在规划。现有配置按 5 读。\n\n```bash\nnpx webpack --version\n```\n\n打印出 5.x 就用 5 的字段：`cache.type`、`output.clean`、Module Federation。不要按一篇「webpack 6 将要」的草稿改正在运行的配置。\n\n### 持久缓存的目录\n\n`cache.type` 设成 `filesystem` 之后，缓存落在 `node_modules/.cache/webpack` 一类目录里。\n\n```js\ncache: {\n  type: 'filesystem',\n  buildDependencies: { config: [__filename] },\n}\n```\n\n`buildDependencies.config` 把配置文件算进缓存键。改了 `webpack.config.js` 会让缓存失效。本仓库清依赖预构建用 `vite --force`，那是另一套目录 `node_modules/.vite`。\n\n### 联邦的 shared 策略\n\n`singleton: true` 让运行时只保留一份 React。版本不一致时还可以写 `requiredVersion`。\n\n```js\nshared: {\n  react: { singleton: true, requiredVersion: '^18.0.0' },\n  'react-dom': { singleton: true, requiredVersion: '^18.0.0' },\n}\n```\n\n没有「页面上两份 React」这个症状时，不要把所有依赖都标成 singleton。本仓库 login 用 Vite 的 `resolve.dedupe` 收束 React，其它应用没有这段。\n\n### WASM 和资源模块是 5 的默认能力\n\n5 用 Asset Modules 代替 `file-loader`，也可以把 `.wasm` 当模块引入。\n\n```js\n{ test: /\\.png$/, type: 'asset/resource' }\n```\n\n`asset/resource` 发出单独文件，`asset/inline` 变成 data URL，`asset` 按体积自动选。新的图片规则用 `type`，不要再加 4 时代的 `file-loader`。\n\n### 本仓库怎么对上这张表\n\n打开 `apps/main/vite.config.ts` 时，你不在 webpack 5 那一行上。\n\n```bash\nvite --version\n```\n\n8.x 的生产打包是 Rolldown。webpack 的 `splitChunks` 在这里对应 `manualChunks: appManualChunks`。`HtmlWebpackPlugin` 在这里对应 Vite 以 `index.html` 为入口。`DefinePlugin` 对应 `define: deployTagDefine()`。\n\n## 看完你应该能\n\n- 把一份老配置对上表里的 4 或 5，而不是按 webpack 6 来改。\n- 指出 `mode`、`splitChunks`、`contenthash` 从 4 开始，`cache.filesystem` 和 Module Federation 从 5 开始。\n- 说明 5 不再内置 Node polyfill，以及 `resolve.fallback` 什么时候才写。\n- 列出和 webpack 5 搭配的 cli、dev-server、html 插件、抽 CSS 插件。\n- 说明 `output.clean` 要 webpack 5.20 起才内置。\n- 说明本仓库新应用用 Vite 8，而这张表用来读旧项目。\n",Re="# 2. 核心概念\n\nwebpack 把项目看成一张模块依赖图：从 `entry` 出发，顺着 `import` 和 `require` 把文件收进来，用 loader 把非 JS 变成 JS，用 plugin 插进构建过程，最后写出 `output`。本仓库新应用不用这张图，开发服务器是 Vite。读老项目时按下面几层对。\n\n本仓库没有 `webpack.config.js`。示例是老项目的写法，命令 `npx webpack` 也不是本仓库脚本。本仓库的页面用 `vite` 和 `vite build`。\n\n## 入门\n\n### 它适合已经有配置的 SPA\n\n老的应用打包器，适合已经有 webpack 配置的 SPA。新页面用 Vite。打 npm 库用 Rollup 或 tsup。\n\n```js\nmodule.exports = {\n  entry: './src/index.js',\n  output: { filename: 'bundle.js' },\n};\n```\n\n从 `src/index.js` 递归收集依赖，得到一个 `bundle.js`。\n\n### 一次构建顺着文件看完\n\n读 `entry` 指向的文件，遇到非 JS 就交给匹配的 loader，遇到 `import()` 就记成异步 chunk，插件在收尾时生成 HTML。\n\n```js\nentry: './src/index.js'\n```\n\n1. 读 `src/index.js`。2. `import './app.css'` 用 `test` 配到 CSS 规则。3. 图片走 Asset Modules，模块导出 URL。4. `import()` 不塞进主包。5. `HtmlWebpackPlugin` 把文件名写进 HTML。6. `output.filename` 决定主文件叫什么。没有内容 hash 时，发版后浏览器可能一直用旧文件。\n\n### 图上的点都是模块\n\n`index.js` 引用 `App.js`，`App.js` 再引用 `Button.js`，webpack 都会跟进去。\n\n```js\nimport App from './App.js';\n```\n\nCSS、图片默认不是 JS，要先经过 loader，才能变成图上的模块。plugin 在编译开始、生成资源、写盘这些时机插入。\n\n### 开发时这条链也跑\n\n开发时结果先放在内存里，由 `webpack-dev-server` 提供。\n\n```bash\nnpx webpack serve\n```\n\n改一行也要等一轮打包。Vite 的开发服务器不走整包，本仓库因此用 Vite。读老配置时，先指出 entry、一条 rule、一个 plugin，再谈体积。\n\n### 和旁边几个工具\n\n读配置时用这张表判断该打开哪个文件。\n\n| 工具 | 典型场景 |\n| --- | --- |\n| webpack | SPA 应用、复杂 loader、联邦模块 |\n| Rollup | 库（ESM 输出干净） |\n| esbuild / Rolldown | 极快；Vite 开发、生产分别用过它们 |\n| Vite | 开发不打包源码，生产再打包（8 起用 Rolldown） |\n\n本仓库落在最后一行。你打开的如果是 `vite.config.ts`，就不要再找 `webpack.config.js`。\n\n## 初级\n\n### mode\n\n`mode` 是 4 起的总开关。\n\n```js\nmode: 'production'\n```\n\n`production` 会压缩，并设置 `NODE_ENV`。本地看未压缩代码时写成 `development`。两份都要时，用命令行 `--mode` 覆盖文件里的值。\n\n### 多页入口\n\n两个入口各打一份，页面之间不共用同一个 `bundle.js`。\n\n```js\nentry: { main: './a.js', admin: './b.js' }\n```\n\n`output.filename` 里用 `[name]`，就会得到 `main` 和 `admin` 两份。本仓库每个应用是自己的 Vite 配置和自己的 `index.html`，不是 webpack 的多 entry。\n\n### output 的目录必须是绝对路径\n\n`path` 是磁盘上的输出目录，`filename` 是主文件模板。\n\n```js\nconst path = require('path');\n\noutput: {\n  path: path.resolve(__dirname, 'dist'),\n  filename: 'js/[name].[contenthash:8].js',\n}\n```\n\n`path` 用相对路径时，webpack 会拒绝或打到意外的位置。本仓库 Vite 的 `build.outDir` 可以写相对路径，例如 `../../dist/blog`，那是 Vite 的字段。\n\n### CSS loader 从右往左\n\n`use` 从右往左：先解析，再注入。\n\n```js\n{ test: /\\.css$/, use: ['style-loader', 'css-loader'] }\n```\n\n`css-loader` 解析 `@import` 和 `url()`，`style-loader` 把样式插进页面。写成 `['css-loader', 'style-loader']` 时，样式还没解析就被拿去注入。\n\n### 生产把 CSS 抽成文件\n\n生产环境用抽离插件代替 `style-loader`，样式成为单独的 css 文件。\n\n```js\nconst MiniCssExtractPlugin = require('mini-css-extract-plugin');\n\n{\n  test: /\\.css$/,\n  use: [MiniCssExtractPlugin.loader, 'css-loader'],\n}\n```\n\n插件本身还要放进 `plugins`。已经抽成文件的项目，不要改回 `style-loader`，否则样式会重新塞进 JS。Vite 生产构建默认会抽出 CSS，本仓库靠这个默认行为，配置里没有 `css` 字段。\n\n### 图片走 Asset Modules\n\nwebpack 5 用 `type` 代替 `file-loader` 和 `url-loader`。\n\n```js\n{ test: /\\.png$/, type: 'asset/resource' }\n```\n\n匹配到的 png 会变成单独文件，模块导出 URL。小图想内联时用 `type: 'asset'`，并设 `parser.dataUrlCondition.maxSize`。\n\n### TypeScript 也是一条 rule\n\nTypeScript 用 `ts-loader` 或 `babel-loader`，放在 `module.rules` 里。\n\n```js\n{ test: /\\.tsx?$/, use: 'ts-loader', exclude: /node_modules/ }\n```\n\n不要和 CSS 那条 `test` 混成一个正则。`exclude` 避开 `node_modules`，否则每次全量转译依赖。Vite 8 转 TS 和 JSX 走 Oxc，不写这条 rule。\n\n### 副作用标记\n\n只 `import { used }` 时，同文件里没用到的 ESM `export` 可以被 tree shaking 删掉。\n\n```js\nexport function used() {\n  return 1;\n}\n```\n\nCommonJS 的 `require` 很难摇。包的 `package.json` 里 `sideEffects: false` 表示「导入即执行」的副作用可以忽略。CSS 文件不要误标成无副作用。\n\n**最常见的错：** loader 顺序写反。数组右边那个先执行。样式不出现时，先交换 `use` 里的两项，再看有没有抽 CSS 插件和 `style-loader` 叠在一起。\n\n## 中级\n\n### 一份还能看懂的老 SPA\n\n把入口、长缓存文件名、生产模式和一条 CSS 规则放在一起。\n\n```js\nconst path = require('path');\n\nmodule.exports = {\n  mode: 'production',\n  entry: './src/index.js',\n  output: {\n    path: path.resolve(__dirname, 'dist'),\n    filename: 'js/[name].[contenthash:8].js',\n  },\n  module: {\n    rules: [{ test: /\\.css$/, use: ['style-loader', 'css-loader'] }],\n  },\n};\n```\n\n`mode: 'production'` 已经会做压缩。没有测量数据时，不要再叠一层重复的压缩插件。\n\n### rules 只写要转的类型\n\nJS 若还要转语法，再加一条 `babel-loader`。\n\n```js\nrules: [\n  { test: /\\.jsx?$/, use: 'babel-loader', exclude: /node_modules/ },\n  { test: /\\.css$/, use: ['style-loader', 'css-loader'] },\n]\n```\n\n两条 `test` 各管一类文件。把 CSS 的 loader 写进 JS 那条，两种文件都会走错的转换。\n\n### resolve.alias\n\n导入路径太长，或两份 React 要收成一份时，写别名。\n\n```js\nresolve: {\n  alias: {\n    '@': path.resolve(__dirname, 'src'),\n    react: path.resolve(__dirname, 'node_modules/react'),\n  },\n  extensions: ['.js', '.jsx', '.json'],\n}\n```\n\n`extensions` 让 `import './App'` 能补上后缀。本仓库 Vite 的别名是 `@` 和 `@style-config`，login 另外用 `resolve.dedupe` 收束 `react` 和 `react-dom`。\n\n### devServer\n\n文件在内存里提供，接口转发写 `devServer.proxy`。\n\n```js\ndevServer: {\n  port: 8080,\n  hot: true,\n  historyApiFallback: true,\n  proxy: { '/api': 'http://127.0.0.1:3000' },\n}\n```\n\n`hot: true` 打开热更新。`historyApiFallback` 让前端路由的刷新回到 `index.html`。本仓库主应用用代理的 `bypass` 做类似的事：HTML 导航返回主应用的 `/index.html`。\n\n### HMR 的业务侧\n\n热更新走到模块时，可以接受某个依赖的替换。\n\n```js\nif (module.hot) {\n  module.hot.accept('./App.js', () => {\n    render();\n  });\n}\n```\n\nReact 的热更新要另加 Fast Refresh 插件，单靠 `module.hot` 不够保住组件状态。Vite 主应用的 `@vitejs/plugin-react` 负责这件事。子应用开发期注册的是 `vite-plugin-qiankun` 的 `useDevMode: true`。\n\n### HtmlWebpackPlugin\n\n插件读打包结果，生成 HTML，并把脚本和样式标签写进去。\n\n```js\nconst HtmlWebpackPlugin = require('html-webpack-plugin');\n\nplugins: [\n  new HtmlWebpackPlugin({ template: './public/index.html' }),\n]\n```\n\n多入口时可以写多个实例，用 `chunks` 指定这一页要哪些入口。Vite 直接把项目根的 `index.html` 当入口，不需要这个插件。本仓库每个应用都有自己的 `index.html`。\n\n### DefinePlugin\n\n构建期替换全局标识符。值必须是 JSON 字符串，否则会变成代码片段。\n\n```js\nconst webpack = require('webpack');\n\nplugins: [\n  new webpack.DefinePlugin({\n    'process.env.API': JSON.stringify('https://example.com'),\n    __DEV__: JSON.stringify(false),\n  }),\n]\n```\n\n替换结果会出现在浏览器能下载的包里。密钥不要放这里。Vite 的对应写法是 `define`。本仓库 `deployTagDefine()` 注入的是 `import.meta.env.VITE_DEPLOY_TAG`。页面里的接口地址用 `import.meta.env.VITE_API_SERVER_BASE`。\n\n### 什么时候用这份配置\n\n你在改已有的 webpack SPA，需要把入口、产物目录和 CSS 讲清楚时，用上面的 15 行形状。\n\n```bash\nnpx webpack --mode production\n```\n\n本仓库的 Vite 应用不要把这段翻译进 `vite.config.ts` 再留着一份 webpack。生产环境若已经用 `mini-css-extract-plugin` 把 CSS 抽成文件，就保持抽离。\n\n## 高级\n\n### loader 和 plugin 的边界\n\nloader 只转换某一种文件，输入是文件内容，输出是 JS 模块。插件监听整个编译。\n\n```js\nmodule.exports = function (source) {\n  return source.replace('DEBUG', '');\n};\n```\n\n这个函数就是一个 loader。它不知道 HTML 叫什么名字。生成 HTML、清目录、定义全局变量，都交给插件。\n\n### 手写插件的 apply\n\n`apply` 拿到 `compiler`，在钩子上 `tap`。\n\n```js\nclass LogPlugin {\n  apply(compiler) {\n    compiler.hooks.done.tap('LogPlugin', (stats) => {\n      console.log(stats.hasErrors() ? 'failed' : 'webpack done');\n    });\n  }\n}\n```\n\n`compiler.hooks` 是整次编译的钩子，`compilation.hooks` 是这一轮模块图的钩子。打日志用 `done` 就够。要改每个模块的源码，用 loader，不要在 `done` 里回头改已经写出的文件。把它放进 `plugins: [new LogPlugin()]` 才会运行。这不是本仓库的文件。\n\n### 常见钩子时机\n\n`environment`、`beforeRun` 在编译开始前，`compilation` 能碰到模块图，`emit` 在写盘前，`done` 在结束时。\n\n```js\ncompiler.hooks.emit.tap('LogPlugin', () => {\n  console.log('about to emit');\n});\n```\n\n清输出目录、改资源名，发生在 `emit` 前后。webpack 5.20 起的 `output.clean` 已经能清目录，不必再为了删除 `dist` 写一个插件。\n\n### 两份 React\n\n老项目里钩子报错或样式错乱，先看是不是打进了两份 React。\n\n```js\nresolve: {\n  alias: {\n    react: path.dirname(require.resolve('react/package.json')),\n    'react-dom': path.dirname(require.resolve('react-dom/package.json')),\n  },\n}\n```\n\n没有联邦时，用 alias 指到同一份物理路径。本仓库只有 login 写了 Vite 的 `resolve.dedupe: ['react', 'react-dom']`。\n\n### Module Federation\n\n多个独立构建的应用要在运行时共享模块，才用联邦，而且要 webpack **≥5**。\n\n```js\nnew ModuleFederationPlugin({\n  name: 'admin',\n  filename: 'remoteEntry.js',\n  exposes: { './Widget': './src/Widget.js' },\n  remotes: { shop: 'shop@http://localhost:8082/remoteEntry.js' },\n  shared: { react: { singleton: true }, 'react-dom': { singleton: true } },\n})\n```\n\n对方页面在运行时请求 `remoteEntry.js`，再按 `exposes` 的键去加载模块。`shared` 没做成单例时，远程组件和宿主会各持一份 React。本仓库子应用由 qiankun 加载入口 HTML，不加载 `remoteEntry.js`。主应用的注册表在 `apps/main/src/utils/qiankun.ts`，开发期端口表在 `microAppsDev`。\n\n### 联邦和 alias 不要叠着解决同一个问题\n\n只用打包进了两份 React、应用又不是远程模块时，alias 或 Vite 的 `dedupe` 就够。\n\n```js\nshared: { react: { singleton: true } }\n```\n\n为了消一份重复依赖就引入联邦，会多出一个必须部署的 `remoteEntry.js`。本仓库没有这个文件。\n\n## 看完你应该能\n\n- 从 `entry` 出发，说出依赖图怎么收到 `output`，以及开发时为什么仍要等一轮打包。\n- 写一条从右到左的 CSS loader，并在生产换成 `mini-css-extract-plugin` 的 loader。\n- 用 `asset/resource` 处理 png，用单独一条 rule 处理 TypeScript。\n- 配上 `resolve.alias`、`devServer.proxy`、`HtmlWebpackPlugin`、`DefinePlugin`。\n- 说明 loader 转换一种文件，插件的 `apply` 挂在 `compiler.hooks` 上。\n- 认出联邦的 `exposes`、`remotes`、`shared`，并确认本仓库用 qiankun。\n",ze="# 3. 配置与拆包\n\n概念那篇解决「字段是什么意思」。这篇解决老项目里真正会改的输出、拆包和缓存。本仓库没有 `webpack.config.js`，应用用 Vite。下面的文件名是 webpack 自己的配置名，不是本仓库的脚本。本仓库应用的构建命令是 `vite build`，前面还会跑 `scripts/deploy/emit_deploy_tag_env.mjs` 和 `tsc -b`。\n\n## 入门\n\n### 生产构建的最小文件\n\n`webpack.config.js` 放在老项目根上，webpack 会自动读它。\n\n```js\nconst path = require('path');\n\nmodule.exports = {\n  mode: 'production',\n  entry: './src/index.js',\n  output: {\n    path: path.resolve(__dirname, 'dist'),\n    filename: 'js/[name].[contenthash:8].js',\n    clean: true,\n  },\n};\n```\n\n执行 webpack 后，`dist` 里是带 8 位内容 hash 的 JS。`clean: true` 在 webpack 5.20 起内置，每次构建先清输出目录。\n\n### 配置文件也可以是 TypeScript\n\n文件可以叫 `webpack.config.ts`，但要额外准备加载器来执行它。\n\n```bash\nnpx webpack --config webpack.config.js\n```\n\n能用 JS 就先用 JS。本仓库的应用配置是 `vite.config.ts`，由 Vite 自己加载，不需要为 webpack 再装 ts-node。\n\n### 命令行覆盖 mode\n\n文件里写了 `mode`，临时构建仍可以用参数覆盖。\n\n```bash\nnpx webpack --mode development\n```\n\n这是老项目的命令。本仓库开发用 `vite`，生产用应用脚本里的 `vite build`。\n\n### 看一次产物再谈拆包\n\n先确认入口文件出现在 `output.path`，再加 `splitChunks`。\n\n```bash\nnpx webpack\n```\n\n`dist/js/` 下应该有带 contenthash 的文件。目录是空的，先查 `entry` 和 `path`，不要先加 `cacheGroups`。\n\n## 初级\n\n### 长缓存\n\n内容不变，文件名就不变，浏览器可以继续用缓存。\n\n```js\noutput: { filename: 'js/[name].[contenthash:8].js' }\n```\n\n异步块的名字用 `chunkFilename`，模板同样带 `[contenthash]`。只给入口加 hash、异步块用固定名字时，懒加载页面会一直拿旧文件。\n\n### 站点前缀\n\n异步 chunk 和资源都从 `publicPath` 去拉。\n\n```js\noutput: { publicPath: '/admin/' }\n```\n\nHTML 能打开，网络里异步 chunk 请求的是站点根上的 `/js/...`，实际文件在 `/admin/js/...`，于是 404。先改 `publicPath`。本仓库 Vite 的对应字段是 `base`：blog 是 `/blog/`，主应用生产是 `/main/`。\n\n### 开发源码映射\n\n开发时错误能对上源码。\n\n```js\ndevtool: 'eval-source-map'\n```\n\n`eval-source-map` 重建快，适合本地。生产用 `hidden-source-map` 或 `false`。`source-map` 会把完整映射公开到网站上。本仓库 Vite 配置没有 `build.sourcemap`，排错时再临时打开。\n\n### 二次构建\n\nwebpack 5 把缓存写到磁盘。\n\n```js\ncache: { type: 'filesystem' }\n```\n\n4 没有这个 `type`。改了 loader 却仍看到旧产物时，删掉 `node_modules/.cache/webpack` 再构建。本仓库依赖预构建的缓存目录是 `node_modules/.vite`。\n\n### 路由懒加载不写进配置\n\n动态导入写在页面里，会再产出一个异步块。\n\n```js\nconst Page = () => import('./page.js');\n```\n\n这些块怎么合并，由 `splitChunks` 决定。不要把每个页面都写进 `entry`，否则它们会进首屏。Vite 里同样用动态 `import()`，拆包函数 `appManualChunks` 只处理 `node_modules`。\n\n**最常见的错：** `publicPath` 少了子路径。先改 `publicPath`，不要先改路由代码。开发和生产的前缀经常不同：开发页面在网站根上时用 `/`，生产挂在子路径时用 `/admin/`。分成两份配置，或按环境变量分支。\n\n### 5 的 Node 模块\n\n老库报 `Buffer` 或 `process` 缺失时，再写 `resolve.fallback`。\n\n```js\nresolve: { fallback: { buffer: false, process: false } }\n```\n\n缺哪个补哪个。不要默认垫一整套。loader 顺序仍然从右到左，CSS 不生效时先看 `use` 数组。\n\n### DefinePlugin 的值要 JSON.stringify\n\n标识符会被替换成你给出的表达式。\n\n```js\nnew webpack.DefinePlugin({\n  'process.env.NODE_ENV': JSON.stringify('production'),\n})\n```\n\n写成字符串 `'production'` 而不 `JSON.stringify`，会变成一个变量名而不是字符串字面量。`mode: 'production'` 已经会设置 `NODE_ENV`，不要再定义一遍互相矛盾的值。\n\n### HtmlWebpackPlugin 写文件名\n\n模板里留一个根节点，插件负责插入脚本。\n\n```js\nnew HtmlWebpackPlugin({\n  template: './public/index.html',\n  filename: 'index.html',\n})\n```\n\n`filename` 相对 `output.path`。多页时每个页面一个插件实例。Vite 不生成这份 HTML，它从应用目录的 `index.html` 出发，按 `base` 改写资源 URL。\n\n## 中级\n\n### 默认拆包\n\n一份控制在十几行内的配置，把输出前缀和默认拆包放在一起。\n\n```js\nconst path = require('path');\nmodule.exports = {\n  mode: 'production',\n  entry: './src/index.js',\n  output: {\n    path: path.resolve(__dirname, 'dist'),\n    filename: 'js/[name].[contenthash:8].js',\n    publicPath: '/admin/',\n    clean: true,\n  },\n  optimization: {\n    splitChunks: { chunks: 'all' },\n    runtimeChunk: 'single',\n  },\n};\n```\n\n`splitChunks.chunks: 'all'` 让同步、异步模块都参与拆分。`runtimeChunk: 'single'` 把运行时单独成块，业务 hash 变化时，运行时的缓存更稳。\n\n### cacheGroups 是下一步\n\n默认拆包不够时，再把 `node_modules` 收成具名文件。\n\n```js\nsplitChunks: {\n  chunks: 'all',\n  cacheGroups: {\n    vendor: {\n      test: /[\\\\/]node_modules[\\\\/]/,\n      name: 'vendor',\n      chunks: 'all',\n    },\n  },\n}\n```\n\n`name` 一多，缓存策略更难对。默认 `splitChunks` 已经把大依赖拆开时，不要再加很多组。本仓库是 Vite，拆包写在 `build.rolldownOptions` 的 `manualChunks`，函数 `appManualChunks` 把 React 收成 `react-vendor`，其余依赖收成 `vendor`。\n\n### 发版后看网络面板\n\n文档先要 HTML，再要带 hash 的入口 JS。\n\n```text\n/admin/js/main.a1b2c3d4.js\n/admin/js/src_page_js.e5f6g7h8.js\n```\n\n切到懒加载路由时，还应出现一个异步 JS，地址前缀是 `publicPath`。这个请求若打到域名根上，就是前缀错了。入口和依赖的 hash 每次一起变，再考虑已经写上的 `runtimeChunk`。\n\n### 开发和生产的 publicPath\n\n本地 `webpack-dev-server` 若页面在根上，开发配置里可以是 `/`。\n\n```js\noutput: { publicPath: process.env.NODE_ENV === 'production' ? '/admin/' : '/' }\n```\n\n不要把生产前缀抄进开发却不看网络面板，也不要在生产构建里留着开发代理。本仓库主应用用 `loadEnv` 读 `NODE_ENV`，开发 `base` 是 `/`，生产是 `/main/`。子应用的 `base` 始终是子路径。\n\n### devServer 不在那 15 行里\n\n需要本地页面时再加代理和热更新。\n\n```js\ndevServer: {\n  port: 8080,\n  hot: true,\n  proxy: { '/api': 'http://127.0.0.1:3000' },\n}\n```\n\nHMR 用 `module.hot`，React 还要 Fast Refresh 插件。只开 devServer 不会保住组件状态。本仓库主应用 `server.proxy` 把 `/blog` 等前缀转到 9002 等端口，并带 `ws: true`，好让子应用的热更新 websocket 通过。\n\n### resolve.alias 收束 React\n\n页面上钩子报错，或样式错乱，先把 `react` 和 `react-dom` 指到同一份。\n\n```js\nresolve: {\n  alias: {\n    react: path.resolve(__dirname, 'node_modules/react'),\n    'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),\n  },\n}\n```\n\n没有联邦时，不要为了这个去加 Module Federation。本仓库 login 的 Vite 配置用 `resolve.dedupe`。\n\n### 只有这些情况继续改 webpack\n\n公司脚手架锁死、已经有一堆自定义 loader、或确实在用 Module Federation 时，才继续改 webpack。\n\n```bash\nnpx webpack --mode production\n```\n\n新的 SPA 用 Vite。库用 Rollup、tsup 或 tsdown。本仓库应用是第一种，库打包那几篇用来读工具，仓库自己的 `packages/*` 由 Vite 在 workspace 里解析源码。\n\n### 压缩已经包含在 mode 里\n\n`mode: 'production'` 会打开 `optimization.minimize`。\n\n```js\noptimization: { minimize: true }\n```\n\n再挂一个 Terser 插件之前，先看包体积是不是入口没拆，而不是压缩没开。Vite 8 的压缩落在 Rolldown 这条链上，本仓库没有指定 esbuild 压缩。\n\n## 高级\n\n### Module Federation 的四个字段\n\n多个独立构建的应用要在运行时共享模块，才用 Module Federation，而且要 webpack **≥5**。\n\n```js\nconst { ModuleFederationPlugin } = require('webpack').container;\n\nplugins: [\n  new ModuleFederationPlugin({\n    name: 'admin',\n    filename: 'remoteEntry.js',\n    exposes: { './Widget': './src/Widget.js' },\n    remotes: { shop: 'shop@http://localhost:8082/remoteEntry.js' },\n    shared: { react: { singleton: true } },\n  }),\n]\n```\n\n`name` 是这个应用的联邦名。`filename` 是宿主去拉的清单。`exposes` 把本地模块暴露出去。对方用 `remotes` 指向这里的 `remoteEntry.js`。`shared` 里的 `singleton` 让 React 只有一份。\n\n### 宿主怎么消费\n\n宿主的 `remotes` 写上远端名字和清单地址，业务代码按那个名字导入。\n\n```js\nremotes: { admin: 'admin@http://localhost:8081/remoteEntry.js' }\n```\n\n```js\nconst Widget = React.lazy(() => import('admin/Widget'));\n```\n\n`admin/Widget` 的前半是 `remotes` 的键，后半是对方 `exposes` 的键。清单 404 时先查 `filename` 和 `publicPath`，不要先改组件。本仓库没有这种导入。子应用入口是各自的 `base` 加上 HTML，由 qiankun 拉取。\n\n### shared 的 requiredVersion\n\n单例还要约束版本，避免宿主把不兼容的 React 塞给远程组件。\n\n```js\nshared: {\n  react: { singleton: true, requiredVersion: '^18.0.0' },\n  'react-dom': { singleton: true, requiredVersion: '^18.0.0' },\n}\n```\n\n没有两份 React 的症状时，不要把 lodash 之类也标成 singleton。版本对不上时，联邦会在运行时警告，构建仍可能成功。\n\n### 源码映射和联邦是两件事\n\n开发用 `eval-source-map`，栈能对上源码。生产用 `hidden-source-map`，或直接关掉。\n\n```js\ndevtool: 'hidden-source-map'\n```\n\n完整 sourcemap 公开出去，等于把源码也部署了。映射文件丢失不会导致 `remoteEntry.js` 404。404 先看 `publicPath`。\n\n### fallback 按缺的名字补\n\n5 去掉 Node polyfill 之后，老库缺 `Buffer` 或 `process` 会在运行时才爆。\n\n```js\nresolve: {\n  fallback: { buffer: require.resolve('buffer/') },\n}\n```\n\n这行只在确认某个依赖要在浏览器里用 `Buffer` 时才写。`false` 用来明确拒绝。不要把一份网上的 polyfill 清单整段贴进每个项目。本仓库的 Vite 应用没有这个字段。\n\n### output.clean 的范围\n\n`output.clean` 只删输出目录。\n\n```js\noutput: { path: path.resolve(__dirname, 'dist'), clean: true }\n```\n\n不要把 `path` 指到仓库根。webpack 5.20 起内置这个字段。更早的 5 小版本用 clean-webpack-plugin。本仓库根上的 `pnpm build` 会 `rm -rf dist` 再构建全部应用，那是仓库脚本，不是 webpack 的 `clean`。\n\n### 插件变多时构建变慢\n\n多一个 loader 就多一次全量转换。\n\n```js\n{ test: /\\.js$/, use: ['babel-loader'], exclude: /node_modules/ }\n```\n\n`exclude` 写上 `node_modules`。老项目变慢时，先看是不是每条 rule 都扫了依赖，再看 `cache.type` 是不是还没开。本仓库的转换在 Vite 8 里走 Oxc，依赖预构建走 Rolldown，不靠这条 babel rule。\n\n### 和本仓库字段的对照\n\n读完老配置，回到 Vite 时按这张表找字段。\n\n| webpack | 本仓库 |\n| --- | --- |\n| `entry` | 应用目录的 `index.html` |\n| `output.publicPath` | `base` |\n| `output.path` | `build.outDir`，例如 `../../dist/blog` |\n| `devtool` | 配置里目前没有 `build.sourcemap` |\n| `devServer.proxy` | 只有主应用的 `server.proxy` |\n| `splitChunks` | `manualChunks: appManualChunks` |\n| `DefinePlugin` | `define: deployTagDefine()` |\n| Module Federation | qiankun 与 `vite-plugin-qiankun` |\n\n不要为了对照表在 `apps/` 里新增 `webpack.config.js`。\n\n## 看完你应该能\n\n- 写一份带 `contenthash`、`publicPath` 和 `clean` 的 `webpack.config.js`。\n- 用 `publicPath` 解释异步 chunk 的 404，并改到正确的子路径。\n- 加上 `splitChunks` 和 `runtimeChunk`，并说出什么时候再加 `cacheGroups`。\n- 在业务代码里用 `import()` 拆出异步页面，并用 `DefinePlugin`、`HtmlWebpackPlugin` 完成常量和 HTML。\n- 写出联邦的 `name`、`filename`、`exposes`、`remotes`、`shared`。\n- 把这些字段对回本仓库的 `base`、`outDir`、`server.proxy`、`appManualChunks` 和 qiankun。\n",Be="# webpack\n\n**定位：** 以应用为主的打包器，历史最久，配置最全，也最重。本仓库不用 webpack，应用开发用 Vite 8。学它是为了读老项目，看懂 loader、plugin，以及 Module Federation。\n\nWebpack 是老的应用打包器。Rollup 打库。Rolldown 是 Rust 写的 Rollup 后继，Vite 8 用它做生产打包。tsup 是包在打包器上面的库打包命令。\n\n官方：[webpack.js.org](https://webpack.js.org/)（文档默认 **5**）\n\n| | 文档 |\n| --- | --- |\n| 1 | [版本时间线](./01-version-timeline.md) |\n| 2 | [核心概念](./02-concepts.md) |\n| 3 | [配置与拆包](./03-config.md) |\n\n本仓库根 `package.json` 和应用的 `package.json` 都没有 `webpack` 依赖，也没有 `webpack.config.js`。下面的 `npx webpack` 是在老项目里执行的命令，不是本仓库的脚本。本仓库启动页面用根上的 `pnpm dev`，或应用目录里已有的 `vite`。\n\n## 入门\n\n### 先认 webpack 5\n\n先读时间线。文档默认的 webpack 5 带来持久缓存、Module Federation，并且不再内置 Node polyfill。\n\n```bash\nnpx webpack --version\n```\n\n在老项目里打印版本。看到 5.x，就按 5 的文档读 `webpack.config.js`。本仓库没有这份配置要改。\n\n### 入口和出口\n\n从入口文件递归收集依赖，写出一个包。\n\n```js\nmodule.exports = {\n  entry: './src/index.js',\n  output: { filename: 'bundle.js' },\n};\n```\n\n`entry` 是图的起点，`output.filename` 是主文件的名字。\n\n### mode 从 4 开始有\n\n`mode` 会打开一套默认优化，并设置 `process.env.NODE_ENV`。\n\n```js\nmodule.exports = { mode: 'production' };\n```\n\n开发调试写成 `development`。没有这行的配置，多半还停在 4 以前。\n\n### 本仓库的对应物\n\n老项目用 webpack 打页面的地方，本仓库用 Vite。\n\n```bash\nvite\n```\n\n开发服务器、端口和 `base` 都在 `apps/*/vite.config.ts`。读到 `webpack.config.js` 时，你是在仓库外面的老项目里。\n\n## 初级\n\n### loader 转文件\n\n再读[核心概念](./02-concepts.md)。loader 把非 JS 变成模块，plugin 挂在构建过程上。\n\n```js\n{ test: /\\.css$/, use: ['style-loader', 'css-loader'] }\n```\n\n数组从右往左执行，先 `css-loader` 解析 CSS，再 `style-loader` 注入页面。\n\n### plugin 挂过程\n\n插件在编译的某个时机插入，不负责「把 css 变 js」。\n\n```js\nconst HtmlWebpackPlugin = require('html-webpack-plugin');\n\nplugins: [new HtmlWebpackPlugin()]\n```\n\n`HtmlWebpackPlugin` 生成 HTML，并把打出来的脚本文件名写进去。\n\n### 别名\n\n`resolve.alias` 把导入路径指到固定文件。\n\n```js\nresolve: { alias: { '@': path.resolve(__dirname, 'src') } }\n```\n\n老项目里出现两份 React 时，也可以把 `react` 指到同一份物理路径。本仓库的别名写在 Vite 的 `resolve.alias`。\n\n### 开发服务器\n\n本地页面由 `webpack-dev-server` 从内存里提供。\n\n```js\ndevServer: { port: 8080, proxy: { '/api': 'http://127.0.0.1:3000' } }\n```\n\n改一行也要等一轮打包。本仓库的开发服务器是 Vite，主应用端口是 9000，代理只写在 `apps/main/vite.config.ts`。\n\n**最常见的错：** 把 loader 写成从左到右。样式不出现时，先看 `use` 数组右边那一项是不是先执行的解析器。\n\n## 中级\n\n### 长缓存文件名\n\n然后读[配置与拆包](./03-config.md)。线上资源 404 或缓存不更新，先看输出文件名和前缀。\n\n```js\noutput: { filename: 'js/[name].[contenthash:8].js' }\n```\n\n`[contenthash]` 从 4 起使用。内容变了 hash 才变。\n\n### 站点前缀\n\n异步 chunk 从 `publicPath` 去拉。\n\n```js\noutput: { publicPath: '/admin/' }\n```\n\n本仓库 Vite 应用用的是 `base`，例如 blog 的 `/blog/`、主应用生产的 `/main/`。不要把 `publicPath` 写进 `vite.config.ts`。\n\n### 拆包\n\n同步和异步模块都纳入拆包。\n\n```js\nsplitChunks: { chunks: 'all' }\n```\n\nwebpack 4 起用它，用来代替更早的 CommonsChunk。本仓库拆包写在 `build.rolldownOptions` 的 `manualChunks`，函数是 `appManualChunks`。\n\n### 源码映射\n\n开发时错误要对上源码，用 `devtool`。\n\n```js\ndevtool: 'eval-source-map'\n```\n\n生产用 `hidden-source-map` 或关掉。本仓库的 Vite 配置没有写 `build.sourcemap`。\n\n### 常量替换\n\n构建期把标识符换成字面量，用 `DefinePlugin`。\n\n```js\nnew webpack.DefinePlugin({\n  'process.env.NODE_ENV': JSON.stringify('production'),\n})\n```\n\nVite 里对应的是 `define` 和 `import.meta.env`。本仓库用 `deployTagDefine()` 注入 `import.meta.env.VITE_DEPLOY_TAG`。\n\n## 高级\n\n### 磁盘缓存\n\nwebpack 5 把编译缓存写到磁盘，第二次构建会快一截。\n\n```js\ncache: { type: 'filesystem' }\n```\n\n4 没有这个 `type`。Vite 应用的依赖缓存是 `node_modules/.vite`，用 `vite --force` 清掉，不要加这段 webpack 配置。\n\n### 手写插件\n\n插件类实现 `apply`，在 `compiler` 的钩子上登记回调。\n\n```js\nclass LogPlugin {\n  apply(compiler) {\n    compiler.hooks.done.tap('LogPlugin', () => {\n      console.log('webpack done');\n    });\n  }\n}\n```\n\n放进 `plugins: [new LogPlugin()]` 才会运行。loader 只转换匹配到的文件。这不是本仓库的文件。\n\n### Module Federation\n\n多个独立构建要在运行时共享模块时，用 webpack 5 的联邦插件。\n\n```js\nnew ModuleFederationPlugin({\n  name: 'admin',\n  filename: 'remoteEntry.js',\n  exposes: { './Widget': './src/Widget.js' },\n  remotes: { other: 'other@http://localhost:8081/remoteEntry.js' },\n  shared: { react: { singleton: true } },\n})\n```\n\n`exposes` 把本地模块暴露出去，`remotes` 声明要消费的远端，`shared` 的 `singleton` 让 React 只有一份。本仓库微前端是 qiankun：子应用用 `vite-plugin-qiankun`，主应用在 `apps/main/src/utils/qiankun.ts` 里 `registerMicroApps`。\n\n### HMR\n\n开发服务器替换模块时，业务代码可以接住热更新。\n\n```js\nif (module.hot) {\n  module.hot.accept('./App', () => {});\n}\n```\n\nReact 组件状态要保住，还要 Fast Refresh 插件，单靠 `module.hot` 不够。Vite 的 React 热更新由 `@vitejs/plugin-react` 做，主应用始终注册了它。\n\n### Node polyfill\n\n5 去掉了自动垫上的 `Buffer`、`process`。老库报缺名字时，再写 fallback。\n\n```js\nresolve: { fallback: { buffer: false } }\n```\n\n`false` 表示明确不垫。某个库确实需要浏览器实现时，再换成对应的包。不要把一整份 polyfill 清单贴进每个项目。本仓库的 Vite 配置没有 `resolve.fallback`。\n\n## 看完你应该能\n\n- 按上表读完三篇，并说明本仓库应用为什么不写 webpack 配置。\n- 在老项目里指出 `entry`、`output`、`mode`、一条 loader、一个 plugin。\n- 把 CSS 的 loader 按从右到左的顺序放对，并说出 `HtmlWebpackPlugin` 和 `DefinePlugin` 各做什么。\n- 用 `publicPath`、`contenthash`、`splitChunks` 和 `devtool` 解释 404、缓存和源码映射。\n- 认出 Module Federation 的 `remotes` / `exposes` / `shared`，并知道本仓库走 qiankun。\n",Ve=[{key:`lang`,label:`语言与框架`,series:[`typescript`,`reactjs`,`react-source`,`vue2`,`vue3`]},{key:`build`,label:`构建与规范`,series:[`vite`,`webpack`,`rolldown`,`rollup`,`tsup`,`eslint`,`prettier`,`oxlint`,`oxfmt`]},{key:`ops`,label:`容器与编排`,series:[`docker`,`kubernetes`,`k3s`]}],He=Object.assign({"./docker/01-version-timeline.md":e,"./docker/02-concepts.md":t,"./docker/03-dockerfile-and-compose.md":n,"./docker/04-this-repo.md":r,"./docker/README.md":i,"./eslint/01-version-timeline.md":a,"./eslint/02-concepts.md":o,"./eslint/README.md":s,"./k3s/01-version-timeline.md":ee,"./k3s/02-what-and-why.md":te,"./k3s/03-install-and-ops.md":ne,"./k3s/04-this-repo.md":re,"./k3s/README.md":ie,"./kubernetes/01-version-timeline.md":c,"./kubernetes/02-concepts.md":l,"./kubernetes/03-workloads-and-network.md":u,"./kubernetes/04-this-repo.md":d,"./kubernetes/README.md":f,"./oxfmt/01-version-timeline.md":p,"./oxfmt/02-usage.md":m,"./oxfmt/README.md":h,"./oxlint/01-version-timeline.md":g,"./oxlint/02-usage.md":_,"./oxlint/README.md":v,"./prettier/01-version-timeline.md":y,"./prettier/02-usage.md":b,"./prettier/README.md":x,"./react-source/01-version-timeline.md":S,"./react-source/02-createElement-and-render.md":C,"./react-source/03-concurrent-and-fibers.md":w,"./react-source/04-commit-and-reconciliation.md":T,"./react-source/05-function-components-and-hooks.md":E,"./react-source/06-map-to-real-source.md":D,"./react-source/07-react-18-source.md":O,"./react-source/08-react-19-source.md":k,"./react-source/09-diff.md":A,"./react-source/10-state-update.md":j,"./react-source/README.md":M,"./reactjs/01-version-timeline.md":N,"./reactjs/02-core-ideas.md":P,"./reactjs/03-state-events-lists-forms.md":F,"./reactjs/04-hooks.md":I,"./reactjs/05-class-lifecycle.md":L,"./reactjs/06-composition-advanced.md":R,"./reactjs/07-react-18-concurrent.md":z,"./reactjs/08-react-19.md":B,"./reactjs/09-ecosystem.md":V,"./reactjs/README.md":H,"./rolldown/01-version-timeline.md":U,"./rolldown/02-concepts.md":W,"./rolldown/README.md":G,"./rollup/01-version-timeline.md":K,"./rollup/02-concepts.md":q,"./rollup/README.md":J,"./tsup/01-version-timeline.md":Y,"./tsup/02-usage.md":ae,"./tsup/README.md":oe,"./typescript/01-version-timeline.md":se,"./typescript/02-type-system.md":ce,"./typescript/03-compiler-and-project.md":le,"./typescript/04-this-repo.md":ue,"./typescript/05-ts-6-and-7.md":de,"./typescript/README.md":fe,"./vite/01-version-timeline.md":pe,"./vite/02-dev-and-build.md":me,"./vite/03-config-and-repo.md":he,"./vite/README.md":ge,"./vue2/01-version-timeline.md":_e,"./vue2/02-core-ideas.md":ve,"./vue2/03-options-api.md":ye,"./vue2/04-directives.md":be,"./vue2/05-components.md":xe,"./vue2/06-reactivity.md":Se,"./vue2/07-lifecycle-mixins.md":Ce,"./vue2/08-vue-2-7.md":we,"./vue2/09-ecosystem.md":Te,"./vue2/README.md":Ee,"./vue3/01-version-timeline.md":De,"./vue3/02-core-changes.md":Oe,"./vue3/03-reactivity.md":ke,"./vue3/04-composition-api.md":Ae,"./vue3/05-script-setup.md":je,"./vue3/06-components.md":Me,"./vue3/07-vue-3-3-to-3-5.md":Ne,"./vue3/08-ecosystem.md":Pe,"./vue3/09-migration-from-v2.md":Fe,"./vue3/README.md":Ie,"./webpack/01-version-timeline.md":Le,"./webpack/02-concepts.md":Re,"./webpack/03-config.md":ze,"./webpack/README.md":Be});function Ue(e){return e.replace(/从\s*0\s*到\s*1/g,``).replace(/\s{2,}/g,` `).trim()}function X(e,t){var n;return Ue(((n=e.match(/^#\s+(.+)$/m))==null||(n=n[1])==null?void 0:n.trim())||t)||t}function Z(e){return e.replace(/^(#{1,6}\s+.*?)\s*从\s*0\s*到\s*1\s*$/gm,`$1`)}function We(e){let t=e.replace(/^#\s+.+\n+/,``).split(/\n\s*\n/).map(e=>e.trim()).find(e=>e&&!e.startsWith(`#`)&&!e.startsWith(`|`)&&!e.startsWith("```"));return t?t.replace(/\[([^\]]+)\]\([^)]+\)/g,`$1`).replace(/[*_`]/g,``).replace(/\s+/g,` `).slice(0,140):`从 0 到 1 的入门教程。`}function Q(e){return e===`README`?``:e}function Ge(){let e=new Map;for(let[n,r]of Object.entries(He)){var t;let i=n.match(/^\.\/([^/]+)\/([^/]+)\.md$/);if(!i)continue;let[,a,o]=i,s=(t=e.get(a))==null?[]:t;s.push({id:o,title:X(r,o),markdown:Z(r)}),e.set(a,s)}return[...e.entries()].map(([e,t])=>{var n;t.sort((e,t)=>Q(e.id).localeCompare(Q(t.id)));let r=(n=t.find(e=>e.id===`README`))==null?t[0]:n;return{id:e,title:X(r.markdown,e),summary:We(r.markdown),chapters:t}}).sort((e,t)=>e.title.localeCompare(t.title,`zh`))}var Ke=Ge(),$=new Map(Ke.map(e=>[e.id,e]));function qe(e){return $.get(e)}function Je(e){return e.flatMap(e=>{let t=$.get(e);return t?[t]:[]})}function Ye(e,t){var n;let r=(n=t.split(`#`)[0])==null?void 0:n.trim(),i=t.includes(`#`)?t.slice(t.indexOf(`#`)):``;if(!r||/^(https?:|mailto:)/.test(r))return null;r.endsWith(`.md`)||(r=`${r.replace(/\/$/,``)}/README.md`);let a=[e];for(let e of r.split(`/`))!e||e===`.`||(e===`..`?a.pop():a.push(e));let o=a[0],s=a.at(-1);return!o||!s||!$.has(o)?null:`/blog/guide/${o}/${s.replace(/\.md$/,``)}${i}`}export{Je as i,qe as n,Ye as r,Ve as t};