var e=`# 1. Docker 版本时间线

「Docker」常被混成三样东西：**Docker Engine**（守护进程 + CLI）、**Docker Desktop**（Mac/Windows 套件）、**Compose**（多容器编排文件）。下面 Engine 为主。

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

表用来查「这个语法从哪一版才有」。下面说怎么用这些版本号，不必背整张表。

## 入门

版本号解决的是：文档和报错对得上哪一代 Engine。镜像和容器这套模型从 **1.0（2014-06）** 就定了，后面主要是构建更好用。

看本机 Engine，而不是 Desktop 关于页上的 4.x：

\`\`\`bash
docker version --format '{{.Server.Version}}'
\`\`\`

得到 \`29.x\` 就是本稿主线；得到 \`28\` 或 \`20.10\` 也还能打镜像。OCI（**2015**）之后，这份镜像 k8s/k3s 都能跑。

## 初级

写 Dockerfile 时，用版本表判断三条语法能不能用。

多阶段（**≥17.05**）把编译和运行拆开：

\`\`\`dockerfile
FROM node:20-bookworm-slim AS builder
FROM nginx:alpine
COPY --from=builder /repo/dist/main /usr/share/nginx/html
\`\`\`

最终镜像只留下第二阶段的文件。

构建参数（**≥1.9**）只在 \`docker build\` 时传入：

\`\`\`dockerfile
ARG APP=main
\`\`\`

\`APP\` 默认 \`main\`，运行中的容器里不会自动多一个同名环境变量。

缓存挂载要 BuildKit（可选 **≥18.09**，默认 **≥23.0**）：

\`\`\`dockerfile
# syntax=docker/dockerfile:1
RUN --mount=type=cache,target=/root/.local/share/pnpm pnpm install --frozen-lockfile
\`\`\`

Engine 23 以上这条能过。再确认 CLI 是不是还在叫旧 Compose：

\`\`\`bash
docker compose version
\`\`\`

有输出就是 V2 插件（2026 年 CLI 可到 **v5.x**）。带连字符的 \`docker-compose\` 是 V1，**2023-07** 停更。

最常见的一个错：Mac 上看 Desktop 4.x，以为 Engine 还在 4。构建失败时先看 \`docker version\` 的 Server。

## 中级

要交一份能跑的前端镜像，认准 **17.05** 之后的多阶段，再加 **23.0** 之后默认的 BuildKit。旧机器停在 **20.10** 或 **28** 时，多阶段仍然能用；\`RUN --mount\` 要先打开 BuildKit。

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

什么时候用：CI 或本机要打生产镜像，Engine 在 23 以上可以直接用。什么时候别用：发行版锁在 18.09 且没开 BuildKit 时，先拿掉 \`# syntax\` 和 \`--mount\`，只留多阶段。本仓库开发不靠这张表，本机 Vite 照旧。

## 高级

以后镜像要进仓库、或要在根less 环境里构建，再看这两件。现在用不上也没关系。

多架构推送（buildx，随 BuildKit）：

\`\`\`bash
docker buildx build --platform linux/amd64,linux/arm64 -t registry.example.com/private-main:abc1234 --push .
\`\`\`

一条命令打出 amd64 和 arm64。Mac（Apple 芯片）打出来默认是 arm64，云主机常常是 amd64，平台不一致时页面镜像会起不来。

**19.03** 的 rootless 在 2026 年已经能用，它让守护进程不必以 root 跑。本仓库打 nginx 静态镜像，先用普通 Engine 即可。containerd 2.x 是 **29.0（2025-11）** 静态包里的运行时，集群节点用不用 Docker Engine，和这个版本号无关。

## 看完你应该能

- 用 \`docker version\` 读出 Engine，并和 Desktop 4.x 分开
- 指出多阶段从 **17.05**、BuildKit 默认从 **23.0**、当前主线是 **29.0（2025-11）**
- 认出 \`docker compose\` 是 V2，\`docker-compose\` 已在 **2023-07** 停更
- 在旧 Engine 上报 \`RUN --mount\` 语法错时，知道先看是不是 BuildKit
- 知道 OCI 镜像可以交给 k8s/k3s，不必在节点上装同一版 Engine
`,t="# 2. 镜像、容器、网络、存储\n\nDocker 解决的是：**同一份构建产物，在任何装了兼容运行时的机器上以隔离进程跑起来。** 对写前端的人，就是把 `pnpm build` 得到的静态文件和 nginx 封成一个包，换一台机器也能打开同一个页面。\n\n开发仍是本机 Node + Vite。下面的命令只在你要看「生产包长什么样」时才用。Kubernetes 怎么管很多容器，这篇不展开。\n\n## 入门\n\n镜像是只读的分层文件，加上元数据：默认用户、入口命令、环境变量。用 tag 引用，例如 `nginx:alpine`、`node:20-bookworm-slim`。容器是这份只读文件上面再叠一层可写层，然后真正跑起进程。删容器默认不删镜像。\n\n先跑一个官方页面，确认本机 Docker 能把端口送出来：\n\n```bash\ndocker run --rm -p 8080:80 nginx:alpine\n```\n\n浏览器打开 `http://localhost:8080` 能看到 nginx 欢迎页。`--rm` 表示这个容器一停就删掉，镜像 `nginx:alpine` 还留在本机，下次不用重新拉。\n\n同一个 tag 可以被很多容器共用。第一次会下载各层，第二份 `nginx:alpine` 就很快，因为只读层能共享。tag 是名字，删掉容器不会把这个名字背后的层一起删掉。本仓库构建阶段用 `node:20-bookworm-slim`，跑起来的阶段用 `nginx:alpine`：Node 只负责把页面编出来。\n\n| 层 | 里面有什么 |\n| --- | --- |\n| 镜像层 | 只读，可共享。例如 `nginx:alpine` 的各层 |\n| 可写层 | 这个容器运行时改过的文件，随容器删除 |\n| 进程 / 网络 / 挂载 | 真正跑起来的 nginx，以及端口和卷 |\n\n`-p` 的写法是 `主机端口:容器端口`。8080 是你电脑上的，80 是容器里 nginx 在听的。本仓库的 nginx 听哪一个口，由环境变量 `PORT` 决定，映射必须对上这个口。\n\n## 初级\n\n每天看生产镜像，就是构建、映射端口、看日志、必要时进容器瞧一眼文件。源码仍然在本机改。\n\n打标签并构建（在仓库根目录）：\n\n```bash\ndocker build -t my-app:dev .\n```\n\n当前目录成了构建上下文，Dockerfile 在这个上下文里执行。本仓库单应用镜像会带上 `APP`，见后面的篇章；这里先记住「标签是你给镜像起的名字」。\n\n跑起来并指定本仓库那种端口：\n\n```bash\ndocker run --rm -e PORT=80 -p 8080:80 my-app:dev\n```\n\n`-e` 把 `PORT` 放进容器。模板会在启动时把监听口写成这个值。\n\n看还在跑的容器，以及它打印了什么：\n\n```bash\ndocker ps\ndocker logs <id>\n```\n\n容器秒退、页面打不开，先看日志里的 nginx 报错。\n\n确认静态文件有没有拷进去：\n\n```bash\ndocker exec -it <id> sh\n```\n\n进去后看 html 目录里有没有 `index.html`。这是排错，不是改代码的地方；改完要重新 `build`。\n\n最常见的一个错：端口写反，或刷新 SPA 出现 404 就去改 Vite。`-p 80:8080` 会把主机的 80 转到容器的 8080，和 nginx 实际监听对不上。SPA 刷新要靠镜像里的 `try_files … /index.html`，本仓库模板已经这么写。另一个紧挨着的坑：容器里访问 `localhost` 是容器自己。容器要访问你电脑上的服务，Linux 用宿主机 IP，Desktop 常用 `host.docker.internal`。\n\n镜像列表和容器列表是两份清单。`docker images` 看的是只读包还在不在，`docker ps -a` 才连同已退出的容器一起看。页面打不开时，先分清是镜像没打成，还是容器起来了但端口没映射。退出的容器不占端口，但可写层还在，直到你 `docker rm`。\n\n本仓库运行阶段选 `nginx:alpine`，是因为浏览器要的是静态文件，不需要把 `node:20-bookworm-slim` 留在最终镜像里。构建阶段那一层再大，只要没有 `COPY --from` 把它带出来，就不会进你推上去的包。\n\n## 中级\n\n交付一个能跑的前端服务时，把构建分成可缓存的层：依赖没变就不要重装，源码变了只重编，最后镜像里只留静态文件。\n\n```dockerfile\nFROM node:20-bookworm-slim AS builder\nWORKDIR /repo\nCOPY package.json pnpm-lock.yaml ./\nRUN corepack enable && corepack prepare pnpm@10.13.1 --activate\nRUN pnpm install --frozen-lockfile\nCOPY . .\nRUN pnpm exec turbo run build --filter=main\nFROM nginx:alpine\nCOPY --from=builder /repo/dist/main /usr/share/nginx/html\n```\n\n每一条指令通常是一层，**从上到下**，某一层变了，它后面的缓存整段失效。所以上面先拷 lockfile 再安装，页面改动不会每次重装依赖。本仓库根 `Dockerfile` 就是这个顺序，并用 `pnpm exec turbo run build --filter=${APP}`。`APP` 默认 `main`。\n\n什么时候用：要一份没有 Node、没有源码的生产镜像，交给 CI 或一台只装了运行时的机器。什么时候别用：本地改组件。Vite 的热更新不在容器里做。也别为了「先感受多容器」去写 Compose——本仓库没有 `docker-compose.yml`。\n\n构建上下文会整包发给守护进程。`.dockerignore` 的作用和 `.gitignore` 类似，把 `node_modules`、`.git` 排除掉，上下文才不会又大又慢。依赖是在镜像里用 `pnpm install --frozen-lockfile` 装的，把本机的 `node_modules` 送进去只会让每一次构建变慢，而且平台还可能不一致（Mac 上编出来的原生模块，Linux 容器里用不上）。镜像里的发行版只是用户空间：容器共享宿主机内核（namespaces + cgroups），不是一台完整虚拟机。Linux 宿主机上不能跑 Windows 容器。Mac 能跑 Linux 容器，是因为 Engine 跑在 Linux 虚拟机里（Desktop / Colima / OrbStack / Rancher Desktop），命令一样，磁盘和端口的手感不完全一样。\n\n网络只要先记住默认的 bridge：容器有自己的 IP，`-p` 把端口映射到主机。几个容器要互相叫名字时，用自定义 bridge，容器名可以当 DNS；Compose 会给项目建一个。静态页面对外，用默认 bridge 加端口映射就够。\n\n| 模式 | 用途 |\n| --- | --- |\n| bridge | 默认；端口映射到主机 |\n| host | 共用主机网络栈（Linux；Desktop 上行为有限） |\n| none | 无网 |\n| 自定义 bridge | Compose / 多容器互访 |\n\n从浏览器到文件，默认 bridge 上是这条路：你打开 `localhost:8080`，Docker 把主机的 8080 转到容器的 80，容器里的 nginx 按 `try_files` 找 html 目录。刷新 `/main/xxx` 时，若配置把找不到的路径退回 `index.html`，前端路由才能接着工作。这一步发生在镜像里，不是 Vite 开发服务器。\n\n## 高级\n\n镜像要长期放在服务器上时，再补持久化和密钥。只发静态页面的话，现在用不上也没关系。\n\n密钥不要 `COPY` 进镜像，也不要写成 `ENV PASSWORD=`。BuildKit 可以让某一次 `RUN` 临时看到密钥：\n\n```dockerfile\n# syntax=docker/dockerfile:1\nRUN --mount=type=secret,id=npmrc,target=/root/.npmrc \\\n    pnpm install --frozen-lockfile\n```\n\n这条需要 BuildKit（Engine **≥23** 默认开启）。密钥不会留在最终层。本仓库按 lockfile 安装，一般用不上这条。\n\n容器可写层随容器删掉。数据要留下，按下表选一种：\n\n| 方式 | 特点 |\n| --- | --- |\n| **named volume** | Docker 管目录；适合数据库数据 |\n| **bind mount** | 挂主机路径；适合开发时挂源码 |\n| tmpfs | 内存，重启丢失 |\n\n命名卷一例：\n\n```bash\ndocker run --rm -v pgdata:/var/lib/postgresql/data postgres:16\n```\n\n`pgdata` 由 Docker 保管，适合数据库。开发时想挂源码，用 bind mount（主机路径挂进容器）。临时文件用 tmpfs。静态站点没有要留的数据，不必加卷。匿名卷容易忘，排障时先 `docker volume ls`。\n\n另外两件生产习惯，现在可以只记住名字。tag 用 git sha 或版本号，别用 `latest` 当生产标签，否则以为更新了，机器上还是旧层。生产阶段尽量非 root；nginx 镜像有自己的惯例用户。把 `docker.sock` 挂进容器，等于把宿主机的 Docker 控制权交出去，CI 里要当高权限依赖。\n\n## 看完你应该能\n\n- 用 `docker run --rm -p 8080:80 nginx:alpine` 在本机打开欢迎页\n- 说清删容器之后镜像还在，可写层会消失\n- 用 `docker ps`、`docker logs`、`docker exec` 判断页面为什么没出来\n- 写出「先 lockfile、再 install、再源码」的层顺序，并解释缓存\n- 判断静态前端用不上卷，密钥不写进镜像层\n",n='# 3. Dockerfile 与 Compose\n\nDockerfile 是生产镜像的菜谱。Compose 是本机把多个容器一起拉起来的文件。本仓库有根 `Dockerfile` 和整站用的 `Dockerfile.cvm`，**没有** `docker-compose.yml`。开发继续本机 Node + Vite。\n\n## 入门\n\n一条镜像菜谱从基础镜像开始，以默认启动命令结束。最小的一页静态站：\n\n```dockerfile\nFROM nginx:alpine\nCOPY dist/main /usr/share/nginx/html\n```\n\n`docker build -t private-main:dev .` 之后，镜像里只有 nginx 和拷进去的文件。浏览器能打开的是容器跑起来的结果，不是 Dockerfile 本身。\n\n本仓库真正的菜谱比这长：构建阶段还要 Node 和 pnpm。上面三行只说明「运行时是 nginx」。\n\n## 初级\n\n按执行顺序记这几条就够写前端镜像。每天改菜谱，动的是其中两三段。\n\n| 指令 | 作用 |\n| --- | --- |\n| `FROM` | 基础镜像；多阶段可写多次 |\n| `WORKDIR` | 后续命令的当前目录 |\n| `ARG` | 构建参数，**不会**自动进运行时环境 |\n| `ENV` | 镜像内环境变量，运行时还在 |\n| `COPY` / `ADD` | `COPY` 更可预期；`ADD` 会解包远程 URL（少用） |\n| `RUN` | 构建时执行（安装依赖、编译） |\n| `EXPOSE` | 文档性端口，**不会**真的发布端口 |\n| `CMD` | 容器默认命令（可被 `docker run` 覆盖） |\n| `ENTRYPOINT` | 固定入口；常和 `CMD` 搭配当默认参数 |\n| `HEALTHCHECK` | **≥1.12** 探活 |\n| `USER` | 之后进程的用户 |\n\n构建参数和运行时端口分开写：\n\n```dockerfile\nARG APP=main\nENV PORT=80\n```\n\n`APP` 只在 `docker build --build-arg APP=main` 时存在。`PORT` 会留在容器里，本仓库用它渲染 nginx 的 `listen`。\n\n默认命令用 exec 数组，信号才能直接到进程：\n\n```dockerfile\nCMD ["nginx", "-g", "daemon off;"]\n```\n\n写成 shell 字符串时，PID 1 是 shell，停容器会慢半拍。\n\n声明端口不会自动映射到主机：\n\n```dockerfile\nEXPOSE 80\n```\n\n真正打开主机端口的是 `docker run -p 8080:80`。`EXPOSE` 只是文档。\n\n最常见的一个错：把 `ARG APP` 当成运行时环境变量，进容器 `echo $APP` 是空的。要在运行时读到，得再写 `ENV`。第二个紧挨着的错是以为 `EXPOSE` 已经发布了端口。\n\n## 中级\n\n要交付能跑的服务，用多阶段（**≥17.05**）：编译器留在第一阶段，第二阶段只拷 `dist`。\n\n```dockerfile\nFROM node:20-bookworm-slim AS builder\nWORKDIR /repo\nRUN corepack enable && corepack prepare pnpm@10.13.1 --activate\nRUN pnpm install --frozen-lockfile\nRUN pnpm exec turbo run build --filter=${APP}\nFROM nginx:alpine\nCOPY --from=builder /repo/dist/${APP} /usr/share/nginx/html\n```\n\n`--from=` 可以是前面的 `AS` 名，也可以是别的镜像。`APP` 默认 `main`。什么时候用：生产镜像要小、里面没有 `pnpm` 和源码。什么时候别用：本机调试。多阶段不会提供 Vite 热更新。锁文件怎么拷、`nginx.conf.template` 怎么写，以仓库里的 `Dockerfile` 为准。模板用 `envsubst` 把 `${PORT}` 写进 `listen`。SPA 刷新靠 `try_files … /index.html`，这样前端路由在刷新时仍回到 `index.html`。\n\n构建时若跳过 lockfile、直接 `COPY . .` 再安装，任何源码改动都会让 `pnpm install` 重跑。先拷 `package.json` 和 lockfile，是这条菜谱里最值钱的顺序。`pnpm install --frozen-lockfile` 要求锁文件和声明一致，CI 才不会悄悄装上另一套版本。\n\n本仓库根文件用构建参数选择子应用：\n\n```dockerfile\nARG APP=main\nRUN pnpm exec turbo run build --filter=${APP}\n```\n\n不传 `--build-arg` 时就是 `main`，产物在 `dist/main`。整站不要用这个过滤，改 `Dockerfile.cvm` 的 `pnpm run build` 加 `postbuild`。\n\nBuildKit（可选 **≥18.09**，默认 **≥23**）才有缓存挂载和密钥挂载：\n\n```dockerfile\n# syntax=docker/dockerfile:1\nRUN --mount=type=cache,target=/root/.local/share/pnpm \\\n    pnpm install --frozen-lockfile\n```\n\n旧 builder 见到 `RUN --mount` 会报语法错。先看 `docker buildx version`，Desktop 默认已经是 BuildKit。`docker buildx build` 还可以做多架构（`linux/amd64,linux/arm64`），并把镜像直接推到仓库。\n\n本机若真要同时起页面和别的进程，Compose 用一份 YAML 代替一长串 `docker run`。命令中间是空格：`docker compose up -d`（V2+）。带连字符的 `docker-compose` 是 V1，**2023-07** 停更。\n\n```yaml\nservices:\n  web:\n    build: .\n    ports:\n      - "8080:80"\n    environment:\n      PORT: "80"\n  api:\n    image: ghcr.io/example/api:1.2.3\n    depends_on:\n      - web\n```\n\n同一项目里，服务名可以当主机名，例如 `http://api:3000`。`ports` 才映射到你的电脑；服务之间用容器端口互访。`version: "3.8"` 在新 spec 里已经弱化，新文件可以不写。什么时候用 Compose：你的电脑上要同时起好几个依赖。什么时候别用：本仓库现在没有这份文件；生产集群（k8s/k3s）一般也不跑 Compose，同一份镜像改用 Deployment 和 Service 描述。\n\n## 高级\n\n镜像要交给别人拉，再补仓库和探活。只在本机 `docker run` 的话，现在用不上也没关系。\n\n推到仓库（默认 Docker Hub；公司常用 GHCR、Harbor、云厂商 ACR/ECR）：\n\n```bash\ndocker tag private-main:dev registry.example.com/private/main:abc1234\ndocker push registry.example.com/private/main:abc1234\n```\n\ntag 约定是 `registry/org/name:git-sha`。`:latest` 在集群里会被缓存，看起来像更新了，节点仍用旧层。k8s 拉私有镜像要 `imagePullSecrets`，那是集群侧的事。\n\n容器自己报健康（**≥1.12**）：\n\n```dockerfile\nHEALTHCHECK CMD wget -q -O- http://127.0.0.1:80/ || exit 1\n```\n\n`docker ps` 的 STATUS 会出现 `healthy`。集群里更常用探针，不必在前端镜像里先写这条。密钥仍然用 BuildKit 的 `RUN --mount=type=secret`，不要写进 `ENV`。\n\n## 看完你应该能\n\n- 分清 `ARG`、`ENV`、`EXPOSE`、`CMD` 谁在构建时、谁在运行时生效\n- 写出 15 行内的两阶段 Dockerfile：Node 构建，nginx 只收 `dist`\n- 用 exec 形式写 `CMD`，让停止信号能到 nginx\n- 判断本仓库要不要 Compose：现在不要\n- 给镜像打 git sha 标签再 `docker push`，避开 `:latest`\n',r="# 4. 和本仓库\n\n本仓库是前端 monorepo，**用 Docker 只做生产镜像**，开发仍是本机 Node + Vite。没有 `docker-compose.yml`，也没有 k8s 清单。\n\n## 入门\n\nDocker 在这里只回答一件事：页面构建完以后，用什么文件对外提供。根目录 `Dockerfile` 打**一个**子应用；整站另有文件。\n\n先打默认的 `main`：\n\n```bash\ndocker build --build-arg APP=main -t private-main:dev .\n```\n\n`APP` 不传也是 `main`。得到的镜像是 `private-main:dev`，里面是 nginx 和 `dist/main`，不是 Vite 开发服务器。\n\n## 初级\n\n两阶段各自干什么，对着仓库改的时候就看这两段。\n\n1. **builder**：`node:20-bookworm-slim`。`corepack` 启用 **pnpm@10.13.1**（对齐 `packageManager`），拷 lockfile，然后 `pnpm install --frozen-lockfile`，再 `pnpm exec turbo run build --filter=${APP}`。\n2. **runtime**：`nginx:alpine`。把 `/repo/dist/${APP}` 拷到 html 目录。`nginx.conf.template` 用 `envsubst` 把 **`${PORT}`** 写进 `listen`，用来适配 Render 一类平台注入的端口。\n\n本机看这个单应用：\n\n```bash\ndocker run --rm -e PORT=80 -p 8080:80 private-main:dev\n```\n\n`http://localhost:8080` 是该应用的页面。SPA 刷新靠模板里的 `try_files … /index.html`。\n\n换一个子应用名：\n\n```bash\ndocker build --build-arg APP=login -t private-login:dev .\n```\n\n拷贝的是 `dist/login`。标签随你起名，`APP` 决定 Turbo 过滤哪一个包。\n\n看镜像里有没有 Node（应该没有）：\n\n```bash\ndocker run --rm private-main:dev nginx -v\n```\n\n打印的是 nginx 版本。运行时镜像没有 `pnpm`，也没有源码。\n\n最常见的一个错：用根 `Dockerfile` 去发整站。qiankun 生产 base 是 `/main/`、`/login/` 等，发布物是整棵 `dist/`。根文件只把 `dist/${APP}` 放到站点根，路径对不上。\n\n## 中级\n\n浏览器要的是静态 JS/CSS/HTML，Node 只在构建机需要。最终镜像小，攻击面也小。构建命令和 CI、本机的 `turbo run build` 是同一条路径，本地能编过，镜像里也能编过。OpenAPI 生成等依赖 Turbo 的 `^generate`，不要绕过 Turbo 只跑单个 app 的 `build`。\n\n整站用 [`Dockerfile.cvm`](../../Dockerfile.cvm)：`pnpm run build` 加 `postbuild`，拷贝整棵 `/repo/dist`。\n\n```bash\ndocker build -f Dockerfile.cvm -t private-site:dev .\ndocker run --rm -e PORT=80 -p 8080:80 private-site:dev\n```\n\n什么时候用根 `Dockerfile`：只发布一个应用，或 Render 那种单应用布局。什么时候改用 `Dockerfile.cvm`：腾讯云上要整站，路径是 `/main/`、`/login/`。推 TCR、在 CVM 上 `-e PORT=80 -p 80:80` 的步骤见 **[docs/tencent-cvm-docker.md](../../docs/tencent-cvm-docker.md)**。什么时候别用 Docker：日常改代码，继续本机 `pnpm` 和 Vite。\n\n## 高级\n\n以后要进集群，再做这两件。现在镜像只在本机或单台 CVM 上跑的话，用不上也没关系。\n\n推一个不会被覆盖的标签：\n\n```bash\ndocker tag private-site:dev registry.example.com/private/site:abc1234\ndocker push registry.example.com/private/site:abc1234\n```\n\n然后在 k3s / k8s 里写 Deployment 和 Service。入口用 Traefik（k3s 默认）或 Ingress / Gateway API，写法见 [kubernetes](../kubernetes/) 与 [k3s](../k3s/)。\n\n集群节点不必装 Docker，装 containerd 即可。本机的 Docker 或 Desktop 只负责 `build` 和 `push`。不要把 `vite dev` 放进镜像，也不要在前端镜像里再装 kubectl。\n\n## 看完你应该能\n\n- 用 `docker build --build-arg APP=main -t private-main:dev .` 打出单应用镜像\n- 用 `-e PORT=80 -p 8080:80` 在本机打开，并知道刷新靠 `try_files … /index.html`\n- 说清 builder 用 `pnpm@10.13.1` 和 Turbo，runtime 只有 nginx\n- 整站改打 `Dockerfile.cvm`，因为生产 base 是 `/main/`、`/login/`\n- 指出本仓库没有 Compose，也还没有 k8s 清单\n",i=`# Docker

**定位：** 把应用打成 **镜像**、在本机/CI 里 **跑容器**。本仓库根目录有 \`Dockerfile\`：多阶段构建前端静态资源，再用 nginx 提供 SPA。集群里真正拉起容器的通常是 **containerd**（k8s / k3s），不一定再经过 Docker Engine。

官方：[docs.docker.com](https://docs.docker.com/) · Engine 发行说明 [28](https://docs.docker.com/engine/release-notes/28/) / [29](https://docs.docker.com/engine/release-notes/29/)

当前主线（2026-08）：**Docker Engine 29.x**（29.0 起于 **2025-11**）。很多 Linux 发行版包、旧文档仍写 24–28，概念通用。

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

下面按阅读顺序：每一步只要会这一层，后面的先放着。

## 入门

这一步只回答：Docker 在这条链上干什么。它把前端构建结果封成镜像。Kubernetes 负责「跑几份、挂了重启」，k3s 是轻量的那一版 Kubernetes，不要在这篇里展开。

先确认本机 CLI 是哪一代：

\`\`\`bash
docker version
\`\`\`

输出里的 Engine 版本落在 29.x，就和本稿主线一致；落在 24–28 也照样能读后面的概念。Desktop 的 4.x 是 Mac/Windows 套件的版本，和 Engine 的 29 不是同一个数。

## 初级

读[概念](./02-concepts.md)时，每天会用的就是构建和看一眼是否跑起来。开发仍是本机 Node + Vite，这两条只在要看生产镜像时才敲。

打一个单应用镜像：

\`\`\`bash
docker build --build-arg APP=main -t private-main:dev .
\`\`\`

\`APP\` 默认就是 \`main\`，这条和默认值相同。

在本机映射端口看页面：

\`\`\`bash
docker run --rm -e PORT=80 -p 8080:80 private-main:dev
\`\`\`

浏览器开 \`http://localhost:8080\`。容器停掉后这次运行也删掉，镜像还在。

看有没有在跑、退出前打了什么：

\`\`\`bash
docker ps
docker logs <id>
\`\`\`

最常见的一个错：把 Desktop 的 4.x 当成 Engine 版本，或把 \`localhost\` 理解成自己的电脑。容器里的 \`localhost\` 是容器自己。

## 中级

读 [Dockerfile 与 Compose](./03-dockerfile-and-compose.md) 时，只要会把「编译」和「对外提供页面」拆开。本仓库根 \`Dockerfile\` 就是两阶段：builder 用 \`node:20-bookworm-slim\`，runtime 用 \`nginx:alpine\`。

\`\`\`dockerfile
FROM node:20-bookworm-slim AS builder
WORKDIR /repo
RUN corepack enable && corepack prepare pnpm@10.13.1 --activate
RUN pnpm install --frozen-lockfile
RUN pnpm exec turbo run build --filter=\${APP}

FROM nginx:alpine
COPY --from=builder /repo/dist/\${APP} /usr/share/nginx/html
\`\`\`

这是结构缩略，锁文件拷贝和 \`nginx.conf.template\` 以仓库里的文件为准。最终镜像里没有 Node。什么时候用：要一份可推送的生产镜像。什么时候别用：改组件、看热更新，继续本机 Vite。本仓库没有 \`docker-compose.yml\`，不必为了单页先学 Compose。

## 高级

读[本仓库](./04-this-repo.md) 时再处理「整站」和「以后要不要进集群」。qiankun 生产 base 是 \`/main/\`、\`/login/\` 等，根 \`Dockerfile\` 只拷 \`dist/\${APP}\`，对不上整站。整站用 [\`Dockerfile.cvm\`](../../Dockerfile.cvm)。

\`\`\`bash
docker build -f Dockerfile.cvm -t private-site:dev .
\`\`\`

步骤（推 TCR、CVM 上 \`-e PORT=80 -p 80:80\`）见 [docs/tencent-cvm-docker.md](../../docs/tencent-cvm-docker.md)。集群节点不必装 Docker，containerd 即可；入口怎么写见 [Kubernetes](../kubernetes/) 和 [k3s](../k3s/)。现在只在本机打镜像的话，这些用不上也没关系。

## 看完你应该能

- 说出 Docker 只负责镜像，集群上跑容器的是 containerd
- 用 \`docker version\` 分清 Engine 29.x 和 Desktop 4.x
- 用根 \`Dockerfile\` 打出 \`private-main:dev\` 并在 8080 打开
- 指出整站要换 \`Dockerfile.cvm\`，因为生产路径是 \`/main/\`、\`/login/\`
- 按上面的表决定下一篇读概念、Dockerfile 还是本仓库
`,a="# 1. ESLint 版本时间线\n\n| 版本 | 时间 | 一句话 |\n| --- | --- | --- |\n| 1–3 | 2013–2016 | 取代 JSHint；可插拔规则 |\n| 4–6 | 2017–2019 | 范围收紧、`eslint:recommended` 进化 |\n| **7** | 2020 | 可选链等语法、报告格式 |\n| **8** | 2021 | `eslintrc` 成熟期；**2024-10 EOL** |\n| **9.0** | 2024-04 | **默认 Flat Config**（`eslint.config.js`）；eslintrc 要兼容包才读 |\n\n| 包 | 对齐 |\n| --- | --- |\n| `eslint` 8 | `.eslintrc.*`；`eslint-plugin-react` 老文档 |\n| `eslint` 9 | `eslint.config.js`；**typescript-eslint v8** |\n| `eslint-plugin-react-hooks` | 跟 React 版本；19.2 要新到认识 `useEffectEvent` |\n| `@eslint/js` | 9 的官方推荐集 |\n| `eslint-config-prettier` | 关掉和 Prettier 冲突的格式规则 |\n\nOxlint 的规则 id 大量沿用 ESLint 社区的名字（`no-unused-vars`）。先把上面两张表对上，再读 Oxlint 文档会快很多。\n\n## 入门\n\n表里和你有关的是最后一行：从 2024-04 起，ESLint 9 默认读 `eslint.config.js`。更早的 `.eslintrc.*` 要装兼容包才会被 9 读取。\n\n先看本机版本：\n\n```bash\nnpx eslint --version\n```\n\n打出来的主版本号去对表。是 9，就按 Flat Config 配；是 8，就继续用 `.eslintrc.*`，并记住它已在 2024-10 停止维护。\n\n## 初级\n\n每天打开旧仓库，先看文件名，再决定读哪一列文档。\n\n```js\n// 文件名是 .eslintrc.cjs 时，这是 8 的写法\nmodule.exports = {\n  root: true,\n  extends: ['eslint:recommended'],\n  rules: { 'no-console': 'warn' },\n};\n```\n\n`extends` 里的 `eslint:recommended`、`plugin:react/recommended` 是 8 的文档用语。9 不靠子目录里再放一份配置去合并，所以上面这种文件在 9 里默认不生效。\n\n最常见的错法：人在 9 上改 `.eslintrc.cjs`，命令却在读 `eslint.config.js`，改了像没改。先看 `--version`，再改那一个会被读到的文件。\n\n## 中级\n\n配项目时把包的主版本对齐，格式规则单独交给 Prettier。\n\n```js\nimport js from '@eslint/js';\nimport prettier from 'eslint-config-prettier';\n\nexport default [\n  js.configs.recommended,\n  prettier,\n];\n```\n\n`@eslint/js` 提供 9 的官方推荐集。`typescript-eslint` 用 v8，和 ESLint 9 一起装。`eslint-config-prettier` 放在数组后面，把 ESLint 里的格式规则关掉。React 19.2 要配认得出 `useEffectEvent` 的 `eslint-plugin-react-hooks`，插件版本跟着 React 走。\n\n两套都开的情况要避开：ESLint 8 和 9 不要在同一个项目里各写一份配置同时生效。格式上也不要让 ESLint 和 Prettier 一起管引号、分号。保存时只跑一个格式化器。本仓库应用检查走 Oxlint，根上没有 `eslint.config.js`。\n\n## 高级\n\n8 已经 EOL。还留着 `.eslintrc` 的仓库，要么整份迁到 `eslint.config.js`，要么显式装 9 的兼容包。兼容包只为了过渡，新项目不必上。\n\n自定义规则、把 warn 也当成 CI 失败，都建立在版本已经对齐之后。版本表对上之前，这些可以先不碰，现在用不上也没关系。\n\n```bash\nnpx eslint . --max-warnings 0\n```\n\n这条要求当前目录按已对齐的配置检查，有 warn 也失败。本仓库的应用检查命令是 `pnpm lint`，不会去跑这行。\n\n## 看完你应该能\n\n- 用 `npx eslint --version` 对上 8 还是 9\n- 看见 `.eslintrc.*` 就去查 8 的文档，看见 `eslint.config.js` 就按 9 改\n- 把 `typescript-eslint` v8、`@eslint/js`、`eslint-config-prettier` 和 ESLint 9 放在一起\n- 确认 hooks 插件认得当前 React（含 19.2 的 `useEffectEvent`）\n- 知道 8 已在 2024-10 EOL，迁移完成前不必先写自定义规则\n",o="# 2. 规则、插件、Flat Config\n\nESLint 在运行前读语法树，把会出问题的写法报出来。分号、引号、换行、一行多长，交给 Prettier 或本仓库的 Oxfmt。两边分工用 `eslint-config-prettier`：它关掉 ESLint 里的格式规则，避免同一处被改两次。\n\n## 入门\n\n它管对错。变量写了没人读、`==` 做了意料之外的类型转换、React hooks 漏了依赖、源码里留着 `debugger`，都归它。\n\n它不管排版。单引号还是双引号、句末有没有分号、对象最后一项的逗号、`printWidth`，由格式化工具统一改。\n\n```bash\nnpx eslint src\n```\n\n有 error 时进程以非 0 退出，终端按文件打出规则名和行号。\n\n## 初级\n\n每条规则三档：`off` 不查，`warn` 只提示，`error` 让命令失败。\n\n```js\nconst name = 'Ada';\n```\n\n`no-unused-vars`：`name` 声明之后没有任何读取。\n\n```js\nif (count == 1) {\n  start();\n}\n```\n\n`eqeqeq`：`==` 会把字符串 `\"1\"` 也放进这个分支，比较应写成 `===`。\n\n```js\nconsole.log(user);\n```\n\n`no-console` 常设成 warn：程序能跑，但这条日志会留在要提交的源码里。\n\n```js\nuseEffect(() => {\n  document.title = name;\n}, []);\n```\n\n`react-hooks/exhaustive-deps`：effect 读了 `name`，依赖数组却是空的，`name` 更新后标题不会变。\n\n最常见的一条是未使用变量。参数按接口必须接收、函数里又确实不用时，把名字写成 `_event`，并给规则加上选项：\n\n```js\nrules: {\n  'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],\n}\n```\n\n方括号第一项是级别，第二项是这条规则自己的选项。`^_` 表示参数名以下划线开头就放过。\n\n改完再跑一次 `npx eslint src`。同一条消失，说明这一处过了。`npx eslint src --fix` 只改规则标明能安全改的地方，例如有的 `==` 可以换成 `===`。它不会按行宽把整份文件重排，那是格式化器的事。\n\n## 中级\n\nESLint 9 默认读项目根的 `eslint.config.js`，导出一个数组。写在后面的项覆盖前面的项。子目录里不会再悄悄合并另一份 `.eslintrc`，那是 8 的行为，难查是谁把规则打开的。9 默认不读 `.eslintrc.*`，除非装了兼容包。\n\n项目用这一份。最后一项来自 `eslint-config-prettier`，必须靠后，否则前面的推荐集又会把格式规则打开：\n\n```js\nimport js from '@eslint/js';\nimport prettier from 'eslint-config-prettier';\n\nexport default [\n  js.configs.recommended,\n  { ignores: ['dist/**'] },\n  {\n    files: ['**/*.{js,jsx,ts,tsx}'],\n    rules: {\n      eqeqeq: 'error',\n      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],\n    },\n  },\n  prettier,\n];\n```\n\n`js.configs.recommended` 来自 `@eslint/js`，是官方那组基础规则。`files` 让后面的 `rules` 只作用在脚本上。`ignores` 跳过构建目录。\n\nTypeScript 再配 `typescript-eslint` v8。它自带解析器和推荐规则，和 ESLint 9 对齐。用法是把 `tseslint.configs.recommended` 展开进上面的数组。要抓显式 `any`，再把 `@typescript-eslint/no-explicit-any` 设成 `error`。按类型信息做的检查（typed lint）会跑一遍 TS 工程，比 Oxlint 慢。本仓库日常不靠它。\n\n8 的文档把推荐集写成 `extends: ['eslint:recommended', 'plugin:react/recommended']`，解析器写成 `parser: '@typescript-eslint/parser'`。9 改成在数组里声明插件，再放进推荐规则。老文件可以留着读，新配置按数组写。\n\n这些插件按需要加，核心规则本身在 ESLint 仓库里：\n\n| 插件 | 用途 |\n| --- | --- |\n| `eslint-plugin-react` | JSX 实践 |\n| `eslint-plugin-react-hooks` | hooks 规则，几乎必开 |\n| `eslint-plugin-import` | import 顺序/循环（Oxlint 覆盖不全时还要它） |\n| `eslint-plugin-jsx-a11y` | 无障碍 |\n| `eslint-plugin-vue` | Vue SFC |\n\n`eslint-plugin-react-hooks` 跟着 React 版本走。React 19.2 要新到认识 `useEffectEvent` 的那一版。\n\n什么时候用这份配置：项目要查 hooks、未使用变量、`==`，保存时另有一个格式化器改排版。\n\n什么时候不要两套一起开：\n\n- 缩进、引号、分号只留 Prettier，或只留本仓库的 Oxfmt。ESLint 里对应的格式规则保持关闭。\n- 编辑器保存时只跑一个格式化器。Prettier 和 Oxfmt 不要各改一遍。\n- 本仓库根脚本 `pnpm lint` 是 `turbo run lint --filter=./apps/*`，各 app 跑的是 Oxlint。根上没有 `eslint.config.js`。同一批 `no-unused-vars` 不必再装一套 ESLint 查第二遍。规则名两边相通，看到报错可以去 app 的 `.oxlintrc.json` 里对名字。\n\n## 高级\n\n自定义规则给公司规范用。内置的 `no-debugger` 已经会抓 `debugger`。下面这段只说明形状：碰到某类语法树节点就 `report`。\n\n```js\nexport default {\n  meta: { type: 'problem' },\n  create(context) {\n    return {\n      DebuggerStatement(node) {\n        context.report({ node, message: '不要提交 debugger' });\n      },\n    };\n  },\n};\n```\n\nOxlint 跑不了任意一份稳定的 `eslint-plugin-xxx`。某条规则只有 ESLint 插件里有，或公司要自己的规则，才值得把 ESLint 留在仓库里。你现在写业务，用不上也没关系。\n\n生成代码和手写代码分开。OpenAPI 的 `gen/` 适合忽略：\n\n```js\nexport default [{ ignores: ['dist/**', '**/gen/**'] }];\n```\n\nFlat Config 的忽略写在这个数组里。8 才习惯另找 `.eslintignore`。\n\nCI 连警告也要失败时：\n\n```bash\nnpx eslint . --max-warnings 0\n```\n\n只要还有 warn，退出码就不是 0。流水线适合只检查、不改文件。本地可以另跑 `npx eslint src --fix`。本仓库没有名为 eslint 的脚本，应用检查失败看的是 `pnpm lint`。\n\ntyped lint 同样可以以后再开。它能把类型上的问题报得更准，代价是慢。当前用 Oxlint 的仓库，不必为了这一项先把 ESLint 配完整。\n\n## 看完你应该能\n\n- 跑 `npx eslint src`，分清 error 会让命令失败、warn 不一定\n- 改掉未使用变量，或给 `_` 开头的参数加上 `argsIgnorePattern`\n- 写出一份 15 行以内、末尾带 `eslint-config-prettier` 的 `eslint.config.js`\n- 说明本仓库日常是 `pnpm lint`（Oxlint），格式不交给 ESLint\n- 决定自定义规则和 `--max-warnings 0` 先不写\n",s=`# ESLint

**定位：** JS/TS 的代码质量。它抓 bug，以及风格里能分对错的部分，例如 React hooks。本仓库各应用的检查已经换成 **Oxlint**。学 ESLint，是为了读得懂规则名和插件，也知道哪些场景 Oxlint 还覆盖不了。

官方：[eslint.org](https://eslint.org/) · 现默认大版本 **9（Flat Config）**

**怎么读**

| | 文档 |
| --- | --- |
| 1 | [版本时间线](./01-version-timeline.md) |
| 2 | [规则、插件、Flat Config](./02-concepts.md) |

## 入门

这一步只要会一句话：ESLint 管对错，分号、引号、换行不是它的活。排版交给 Prettier，或本仓库的 Oxfmt。

最小命令：

\`\`\`bash
npx eslint src
\`\`\`

有 error 时，命令以非 0 退出，终端按文件列出规则名和行号。

## 初级

读 [版本时间线](./01-version-timeline.md)。这一步只要会对上号：9 用 \`eslint.config.js\`，8 用 \`.eslintrc.*\`，8 在 2024-10 结束维护。

每天先认识这一条：

\`\`\`js
const name = 'Ada';
\`\`\`

\`no-unused-vars\` 会指出 \`name\` 声明了却没有读取。这是最常见的一条。

## 中级

读 [规则、插件、Flat Config](./02-concepts.md)。这一步只要会配项目：一份数组配置，最后用 \`eslint-config-prettier\` 关掉格式规则。

保存时只跑一个格式化器。ESLint 和 Prettier 不要同时管缩进、引号、分号。本仓库根上没有 \`eslint.config.js\`，日常检查是 \`pnpm lint\`（Oxlint）。同一批「变量没用到」不必两套都开。

## 高级

仍在概念那一篇的后半。自定义规则、\`ignores\`、CI 里的 \`--max-warnings 0\`，知道它们解决什么即可。公司还没有自己的规则时，用不上也没关系，可以先跳过。

\`\`\`bash
npx eslint . --max-warnings 0
\`\`\`

还有 warn 时退出码也不是 0，流水线会失败。本仓库没有这条脚本。

## 看完你应该能

- 说出 ESLint 管对错，排版交给 Prettier 或 Oxfmt
- 跑 \`npx eslint src\`，凭退出码判断有没有 error
- 对照时间线，区分 Flat Config 和 \`.eslintrc\`
- 写一份把 \`eslint-config-prettier\` 放在最后的配置
- 指出本仓库日常检查是 \`pnpm lint\`，不是根上的 ESLint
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

表用来对 \`apiVersion\` 和「节点还要不要装 Docker」。下面说写前端清单时怎么用。

## 入门

版本号解决的是：这份 YAML 在你的集群上还认不认。当前（2026-08）同时维护 **1.36 / 1.35 / 1.34**。1.33 已在 **2026-06-28** 结束支持。

先看 Server，而不是你电脑上 kubectl 客户端的版本：

\`\`\`bash
kubectl version
\`\`\`

Server 是 1.36.4 这类补丁号时，写 \`apps/v1\` 和 \`networking.k8s.io/v1\`。镜像仍由 Docker 打，节点用 containerd 跑。

## 初级

写一份前端 Deployment 时，对照弃用表选组名。每天会碰到的是下面三种。

无状态页面用 2018 年就稳定的组：

\`\`\`yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
\`\`\`

这是 **≥1.9** 的写法。\`extensions/v1beta1\` 在 **1.16（2019）** 去掉了。

对外 HTTP 用：

\`\`\`yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web
\`\`\`

**≥1.19** 才有这个稳定组，**1.22（2021）** 起不再 serve \`v1beta1\`。

确认集群还提供哪些组：

\`\`\`bash
kubectl api-versions
\`\`\`

列表里有 \`apps/v1\` 才能 \`apply\` 上面的 Deployment。

看节点用的是不是容器运行时、而不是 Docker Engine：

\`\`\`bash
kubectl get nodes -o wide
\`\`\`

CONTAINER-RUNTIME 一列常见 \`containerd\`。**1.24（2022-05）** 之后这是预期情况。

最常见的一个错：报错 \`no matches for kind\` 时去改镜像 tag。要改的是 \`apiVersion\` 那一行。

## 中级

要交付能跑的服务，YAML 停在「现在写」那一列，升级路径一次只走一个 minor。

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

什么时候用：集群 Server 在 1.34 到 1.36，前端镜像已经推上仓库。什么时候别用：手头只有 2019 年的示例，里面是 \`extensions/v1beta1\` 或 Ingress \`v1beta1\`。先改组名再 \`apply\`。从 1.34 升到 1.36 要经过 1.35，不要跳。

## 高级

定时任务、自动扩容、sidecar 是后面才用的 API。静态页面现在用不上也没关系。

定时任务用 **1.25** 之后只剩的稳定组（\`batch/v1\` 自 **≥1.21** 稳定）：

\`\`\`yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: rebuild-hint
spec:
  schedule: "0 4 * * *"
\`\`\`

上面只标了组名和日程，没有 \`jobTemplate\`，不要直接 apply。水平扩容写 \`autoscaling/v2\`（**1.26** 去掉 \`v2beta2\`）。原生 sidecar 在 **1.28–1.29** 推进，**1.33（2025-04）** GA。前端 nginx 一个容器就够，不必配 sidecar。PodSecurityPolicy 已在 **1.25** 去掉，替代品是 Pod Security Admission。

## 看完你应该能

- 用 \`kubectl version\` 读出 Server 是 1.34、1.35 还是 1.36
- 把 Deployment 写成 \`apps/v1\`，把 Ingress 写成 \`networking.k8s.io/v1\`
- 遇到 \`no matches for kind\` 时改 API 组，而不是改镜像
- 说明 **1.24** 去掉的是 dockershim，Docker 打的镜像仍然能跑
- 升级时从 1.34 到 1.35 再到 1.36，一次一个 minor
`,l=`# 2. 对象模型

Kubernetes 把集群状态存在 **etcd**（k3s 默认可换成 SQLite），你用 YAML/JSON 声明「想要什么」，控制器把现状掰成想要的样子。核心动词：\`kubectl apply\`。

对写前端的人，可以把它想成：镜像已经打好了，这里负责「跑几份、挂了拉起来、给一个不会变的地址」。本仓库还没有这些 YAML。开发继续本机 Vite。

## 入门

集群要解决的是进程会挂、机器 IP 会变、你不想每次登录服务器手敲启动命令。你提交一份愿望清单，控制器盯着它。

最小的调度单位是 Pod。一个前端容器可以先写成：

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

\`kubectl apply -f web.yaml\` 之后，某个节点上会有一个 nginx 进程，它和镜像共享只读层，自己有 IP。这个 IP 一重建就变。所以这份 Pod 只适合看懂「最小单位」，长期页面不要手搓 Pod。

一个 Pod 里可以有多个容器，它们共享网络：同一个 \`localhost\`、同一个 IP。本仓库的 nginx 镜像通常是一容器一 Pod。

## 初级

每天看集群，就是提交清单、看 Pod、看日志、看事件。对象名字先认这几个。

**Namespace** 把名字隔开。什么都不写就在 \`default\`。系统组件在 \`kube-system\`。

看当前命名空间里的 Pod：

\`\`\`bash
kubectl get pods
\`\`\`

列出名字、状态、重启次数。\`CrashLoopBackOff\` 表示进程起来又退出了。

看这份愿望清单和现状差在哪：

\`\`\`bash
kubectl describe pod web
\`\`\`

事件在最下面。镜像拉不下来、探针失败，会写在这里。

只看容器打印：

\`\`\`bash
kubectl logs pod/web
\`\`\`

nginx 报配置错误时，日志比 \`describe\` 更直接。静态页的 \`PORT\` 若和 \`listen\` 不一致，启动日志里能看到。

删掉这个演示用的 Pod：

\`\`\`bash
kubectl delete pod web
\`\`\`

手写的 Pod 删了就没了，没有人再创建。Deployment 管着的 Pod 删了会被补上。

| 组件 | 干什么 |
| --- | --- |
| **kube-apiserver** | 唯一对外 API；认证、鉴权、准入 |
| **etcd** | 状态存储 |
| **scheduler** | 给 Pod 选 Node |
| **controller-manager** | Deployment、Node、Job 等一堆控制循环 |
| **kubelet** | 每个节点：按 PodSpec 调 CRI 跑容器 |
| **kube-proxy** 或替代 CNI datapath | Service 的集群内转发 |

托管 k8s（EKS 等）把控制面藏起来，你只管 Node 和工作负载。k3s 把上面打成一个二进制，见 [k3s](../k3s/)。Node 是机器，一般不用你创建，kubelet 注册上来。

最常见的一个错：\`selector\` 和模板上的 label 不一致。Deployment 的 \`selector\` 必须匹配模板的 labels，而且 **创建后不能改**（\`apps/v1\` 起）。\`app: web\` 和 \`app: frontend\` 对不上时，副本数永远到不了你写的 N。

## 中级

交付一个能跑的前端服务，用 Deployment 管副本和滚动更新，用 Service 给一个稳定地址。Pod IP 会变，Service 用 label 把流量转到当前还活着的 Pod。DNS 形如 \`my-svc.my-ns.svc.cluster.local\`。

\`\`\`yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: web }
spec:
  replicas: 2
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

\`kubectl apply -f deploy.yaml\` 之后，集群维持两份相同的 Pod。改 image 再 apply，就是滚动更新。\`kubectl rollout undo deployment/web\` 可以退回上一份。ReplicaSet 保证份数，几乎不直接写，由 Deployment 管着。

什么时候用：无状态静态页，镜像用 git sha 这种不可变 tag。什么时候别用：本机开发；数据库要稳定网名和独立磁盘（那是 StatefulSet）；你只有一份演示 Pod 还想靠它过夜。命令式的 \`kubectl run web --image=nginx\` 可以临时看一眼，Git 里保存的应是 \`kubectl apply -f\` 的清单。

清单里永远带 \`apiVersion\`、\`kind\`、\`metadata.name\`，工作负载再加 \`spec\`。容器端口写在 \`ports.containerPort\`，这里省略是为了把副本和标签放在同一屏里；本仓库 nginx 听的是 \`PORT\`，和 Service 的 \`targetPort\` 要对上。Service 是下一篇的最小 YAML。没有 Service 时，Pod 只有会变的 IP，浏览器进不来。

label 是给控制器找对象用的，比如 \`app: web\`。注解（annotation）只是贴在对象上的说明，不参与筛选。改副本数可以再 apply；改已经创建的 Deployment 的 \`selector\` 会被 API 拒绝。Namespace 不写就落在 \`default\`。系统组件用 \`kubectl get pods -n kube-system\` 去看，不要和自己的页面 Pod 混在一个列表里猜。

你几乎不用登录到 etcd 那台机器。\`kubectl apply\` 把 YAML 交给 apiserver，scheduler 挑 Node，kubelet 调 containerd 把镜像跑起来。托管集群连这些进程都不让你看见。k3s 把它们收成一个二进制，对象还是这一套。

## 高级

副本能跑之后，再加探活、配置和权限。只有一份演示时，现在用不上也没关系。

就绪探针把还没听端口的 Pod 从 Service 里拿掉。静态 nginx 探首页即可：

\`\`\`yaml
readinessProbe:
  httpGet:
    path: /
    port: 80
resources:
  requests:
    cpu: 50m
    memory: 64Mi
\`\`\`

\`livenessProbe\` 是进程死了就重启容器。\`startupProbe\`（**≥1.16** 进入主线、后来稳定）用来保护启动很慢的进程，避免 liveness 误杀。前端静态 nginx 有 readiness 就够，不必写复杂的 liveness。\`resources.requests\` 给调度看，\`limits\` 防止一个进程吃光节点。

配置放 ConfigMap，敏感值放 Secret，挂成环境变量或文件。Secret 默认只是 base64，不是加密；生产要加密存储再加上 RBAC。改 ConfigMap 不会自动重启 Pod。本仓库的 \`PORT\` 放在 Pod 的 \`env\` 里，容器启动时由镜像里的 \`envsubst\` 写进 nginx。

磁盘用 PVC 向 StorageClass 要空间。静态站点通常不要盘。k3s 自带 local-path，那是发行版的默认项。

\`kubectl\` 读 \`~/.kube/config\`，多集群靠 \`context\` 切换。集群里的进程用 ServiceAccount，再绑 Role 或 ClusterRole。不要把管理员 kubeconfig 打进前端镜像。

Ingress / Gateway 把集群外的 HTTP 接到 Service。Ingress 是老接口。Gateway API 是另一条规范，1.0 GA 在 **2023-10**，和 k8s 的 minor 版本分开演进。入口的具体 YAML 在下一篇；k3s 默认的实现是 Traefik。

## 看完你应该能

- 用一份 Pod YAML 看懂最小调度单位，并删掉它
- 改用 Deployment，让副本挂了还能被补上
- 用 \`kubectl get\`、\`describe\`、\`logs\` 判断是镜像问题还是 label 没对上
- 写出 \`selector\` 和模板 labels 相同的 \`apps/v1\` Deployment
- 知道 Service、探针、Secret 是下一步，静态页先不必要 PVC
`,u='# 3. 工作负载与流量\n\n镜像进仓库之后，集群要回答三件事：跑几份、集群里怎么找到它、集群外的 HTTP 怎么进来。本仓库还没有这些清单。Docker 只负责把镜像打出来。\n\n## 入门\n\n流量要有一个稳定的名字。Deployment 负责 Pod，Service 负责这个名字。\n\n最小的集群内地址：\n\n```yaml\napiVersion: v1\nkind: Service\nmetadata:\n  name: web\nspec:\n  selector:\n    app: web\n  ports:\n    - port: 80\n      targetPort: 80\n```\n\n`kubectl apply -f svc.yaml` 之后，同命名空间里可以用 `http://web` 访问。`port` 是 Service 的端口，`targetPort` 是容器里 nginx 在听的端口。默认类型是 ClusterIP，只有集群内能用。\n\n## 初级\n\n每天发布静态页，就是改镜像 tag、看滚动是否完成、确认 Service 选中了 Pod。\n\n提交或更新 Deployment：\n\n```bash\nkubectl apply -f deploy.yaml\n```\n\nimage 从 `abc1234` 换成新的 git sha 再执行一次，就会滚动。旧 Pod 逐渐被新 Pod 换掉。\n\n看这一次换到哪了：\n\n```bash\nkubectl rollout status deployment/web\n```\n\n输出完成之前，不要急着宣布页面已更新。\n\n退回上一份能跑的镜像：\n\n```bash\nkubectl rollout undo deployment/web\n```\n\ntag 写错、页面全白时，用这条回到 apply 之前的 ReplicaSet。\n\n看 Service 后面有没有端点：\n\n```bash\nkubectl get endpoints web\n```\n\n地址是空的，说明没有 Pod 同时满足 selector 和就绪。最常见的一个错：镜像用 `:latest`。节点缓存了旧层，你以为更新了，端点上仍是旧页面。生产 tag 用不可变的 git sha。\n\nDeployment 默认 RollingUpdate，`maxUnavailable` / `maxSurge` 在 `apps/v1` 里默认 25%。一份副本时，滚动过程中可能先多起一个新 Pod。\n\n## 中级\n\n交付时把副本、端口和 Service 想成一套。下面这份 Deployment 是页面进程；上一节的 Service 用 `app: web` 找到它。\n\n```yaml\napiVersion: apps/v1\nkind: Deployment\nmetadata: { name: web }\nspec:\n  replicas: 2\n  selector:\n    matchLabels: { app: web }\n  template:\n    metadata:\n      labels: { app: web }\n    spec:\n      containers:\n        - name: nginx\n          image: registry.example.com/private-main:abc1234\n          env: [{ name: PORT, value: "80" }]\n```\n\n什么时候用：无状态前端，两份可以随便换、没有本地磁盘。本仓库 nginx 在启动时用 `envsubst` 把 `PORT` 写进配置，所以 `env` 要和 `containerPort` 一致。什么时候别用：数据库。那要用 StatefulSet（稳定网络名、有序的盘）。每个节点都要跑一份日志或 CNI 时用 DaemonSet。跑完就停的任务用 Job；定时用 CronJob，API 组是 `batch/v1`（**≥1.21** 稳定，**1.25** 去掉 beta）。\n\n原生 sidecar（同一个 Pod 里的辅助容器）从 **1.28** 起用 initContainer 加 `restartPolicy: Always` 推进，**1.33** GA。老做法是普通的多容器 Pod，谁先退出靠约定。静态页一个 nginx 容器就够。\n\nService 还有三种以后才常见的类型。NodePort 在每台机器上开一个高位端口，适合小集群试一把。LoadBalancer 请云厂商分配负载均衡。ExternalName 是一条 DNS CNAME。Service 工作在 IP 和端口这一层。按域名、路径、TLS 分流，要走 Ingress 或 Gateway。\n\n## 高级\n\n集群外要打开页面时，再加入口和探活。只在集群内用 `kubectl port-forward` 看一眼的话，现在用不上也没关系。\n\nk3s 默认的入口是 Traefik，IngressClass 就写 `traefik`：\n\n```yaml\napiVersion: networking.k8s.io/v1\nkind: Ingress\nmetadata: { name: web }\nspec:\n  ingressClassName: traefik\n  rules:\n    - host: app.example.com\n      http:\n        paths:\n          - path: /\n            pathType: Prefix\n            backend:\n              service:\n                name: web\n                port: { number: 80 }\n```\n\n`pathType: Prefix` 在 `networking.k8s.io/v1` 里必填。`Exact` 只匹配整段路径，前端路由很多，静态站用 `Prefix` 把 `/` 交给这一个 Service 即可。浏览器里的 `/main/`、`/login/` 由镜像里的 `try_files … /index.html` 回到首页，不必为每个前端路由写一条 Ingress。相对旧的 `v1beta1`：**1.22** 起旧 API 不再提供。`spec.backend` 改成 `defaultBackend`，`serviceName` / `servicePort` 改成 `service.name` / `service.port.number`。Ingress 自己不转发流量，要有控制器。k3s 自带 Traefik；别的集群可能是 ingress-nginx 或云厂商的控制器。\n\n没就绪就别接流量：\n\n```yaml\nreadinessProbe:\n  httpGet:\n    path: /\n    port: 80\n```\n\n放在容器字段里即可。静态 nginx 探 `/` 就够。本仓库的镜像不做 TLS，证书放在 Ingress 或 Gateway 的控制器上，容器继续只听 HTTP。`PORT` 仍由 Pod 的环境变量注入，和本机 `docker run -e PORT=80` 是同一件事。\n\nIngress 表达不了的多协议、共享网关、角色分开，用 Gateway API（`GatewayClass`、`Gateway`、`HTTPRoute` 等 CRD）。它和 k8s 核心版本分开安装。新集群可以直接学 Gateway，现有集群里 Ingress 仍然到处都是。\n\n蓝绿或金丝雀是两份 Deployment 再切 Service，或用 Argo Rollouts、Gateway 的权重。Helm 是「模板化清单 + 版本仓库」，不是另一种编排 API。改 ConfigMap 不会自动重启 Pod，除非你用 checksum 注解触发滚动，或挂文件让应用自己 reload。静态站点通常不需要 PVC。用户上传和数据库才要盘。\n\n## 看完你应该能\n\n- 写出 ClusterIP Service，让集群内用名字 `web` 访问 nginx\n- 改镜像 sha 之后 `kubectl apply`，并用 `rollout status` / `rollout undo` 看结果\n- 避开 `:latest`，确认 `endpoints` 不是空的\n- 用一份 `apps/v1` Deployment 加上 `PORT=80` 跑本仓库这种镜像\n- 需要域名时写 `networking.k8s.io/v1` Ingress，k3s 上把 class 设为 `traefik`\n',d=`# 4. 和本仓库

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

## 怎么读

| 顺序 | 文档 | 版本基线 |
| --- | --- | --- |
| 1 | [版本时间线](./01-version-timeline.md) | 1.0 → **1.36**；dockershim 移除 **1.24** |
| 2 | [对象模型](./02-concepts.md) | Pod / 控制器 / 声明式 API |
| 3 | [工作负载与流量](./03-workloads-and-network.md) | \`apps/v1\`、\`networking.k8s.io/v1\` |
| 4 | [和本仓库](./04-this-repo.md) | 镜像已有，集群侧尚未落地 |

最短路径：Pod 是最小调度单位 → 永远不要手搓长期 Pod，用 **Deployment** → Service 给稳定 DNS → 对外用 Ingress 或 Gateway API → 运行时是 **containerd**，不是 Docker Engine。

镜像怎么打，只看 [Docker](../docker/)。这篇只讲「一堆容器怎么被声明出来」。单机少运维时用 [k3s](../k3s/)，YAML 相同。

## 入门

读[时间线](./01-version-timeline.md) 时只要会一件事：集群吃的是 OCI 镜像，节点上跑容器的是 containerd。Docker 在这里只负责事先把镜像打好。

看你连上的集群是哪一条 minor：

\`\`\`bash
kubectl version
\`\`\`

Server 落在 1.34、1.35 或 1.36，就在 2026-08 的维护窗口里。YAML 的 \`apiVersion\` 以这个 Server 为准。

## 初级

读[对象模型](./02-concepts.md) 时，每天会用的是「提交想要的状态」和「看有没有达到」。

把清单交给集群：

\`\`\`bash
kubectl apply -f deploy.yaml
\`\`\`

集群记下 Deployment 想要的副本数，控制器负责把现状掰过去。

看页面那一组 Pod 在不在：

\`\`\`bash
kubectl get pods -l app=web
\`\`\`

\`Running\` 只说明进程起来了，流量能不能进来还要看 Service。

看某一次启动失败打了什么：

\`\`\`bash
kubectl logs deploy/web
\`\`\`

镜像名写错、端口和 \`PORT\` 对不上，都会先出现在这里。

最常见的一个错：手写一个长期 Pod，或者把 2019 年的 \`extensions/v1beta1\` 贴进 1.36。长期运行的前端用 \`apps/v1\` 的 Deployment。

## 中级

读[工作负载与流量](./03-workloads-and-network.md) 时，只要会把一份静态镜像收成「副本 + 稳定地址」。镜像用不可变 tag，不要用 \`:latest\`。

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

\`kubectl apply\` 之后，集群里有一个名为 \`web\` 的 Deployment。什么时候用：镜像已经在仓库里，要它一直跑着。什么时候别用：本机改组件。开发继续 Vite，不要把 \`vite dev\` 放进集群。对外的域名和 TLS 是下一层的 Ingress，k3s 默认入口是 Traefik。

## 高级

读[本仓库](./04-this-repo.md) 时再补对外入口和权限。清单还没进仓库，现在用不上也没关系。

本仓库已有的是镜像：单应用看根 \`Dockerfile\`，整站看 \`Dockerfile.cvm\`。上集群时最少再加 Service、Ingress（或 Gateway）、私有仓的 \`imagePullSecrets\`。节点不必装 Docker。Mac 上练 API，用 [k3s](../k3s/) 的 Linux 虚机或 k3d，不要直接装上游 kubeadm。

\`\`\`bash
kubectl config current-context
\`\`\`

确认 kubectl 指着你想练的那一个集群，再 \`apply\`。管理员 kubeconfig 不要打进前端镜像。

## 看完你应该能

- 说出 Kubernetes 管的是一堆容器，镜像仍然用 Docker 打
- 用 \`kubectl version\` 对上 1.34 / 1.35 / 1.36
- 用 \`kubectl apply\` 提交 Deployment，而不是手写长期 Pod
- 用 \`kubectl get pods\` 和 \`kubectl logs\` 看静态页有没有起来
- 按上表决定下一篇是时间线、对象、流量，还是本仓库
`,p=`# 1. Oxfmt 版本

Oxfmt 随 Oxc 工具链发版。0.x、0.4x 仍可能改默认值。本仓库锁 \`oxfmt ^0.42.0\`。

它的目标：在 Prettier 3 的结果上尽量让 diff 小，从 Prettier 迁过来时主要改命令行。不能保证 100% 字节级一致。注释怎么折行、一些边角语法，仍可能不同。

语言覆盖：JS、TS、JSON、Markdown 等，以当前版本为准。Svelte 等是后加的。CSS 本仓库仍用 Stylelint，不是 Oxfmt 一家包办。

## 入门

它管排版，不管变量有没有用、hooks 依赖对不对。那些是 Oxlint 的事。CSS / SCSS 走 \`pnpm lint:style\`。

\`\`\`bash
pnpm exec oxfmt --version
\`\`\`

打出来的版本落在 \`^0.42.0\` 这一档即可。0.x 还可能改默认值，所以仓库把版本写进依赖，不跟着最新版漂。

## 初级

和 Prettier 3 对齐的结果，每天就是这些可见的改动。

\`\`\`js
const user = { name: 'Ada', role: 'dev' };
\`\`\`

单引号、分号、运算符两侧的空格，来自 \`singleQuote\`、\`semi\` 和默认空格。这是排版。

\`\`\`js
const user = {
  name: 'Ada',
  role: 'dev',
};
\`\`\`

多行对象最后一项后面的逗号，对应 \`trailingComma: "all"\`，和 Prettier 3 的默认相同。

最常见的惊吓是第一次格式化：双引号整文件换成单引号，diff 铺满。代码行为没变。看 diff 时先确认是不是只有引号和空白。

## 中级

本仓库已经迁完。根 \`package.json\` 的 \`format\` 是 \`oxfmt\`，devDependencies 里没有 prettier。配置在根的 \`.oxfmtrc.json\`，不在各个 app 里再放一份 Prettier。

什么时候用 Oxfmt：保存和 \`pnpm format\` 都要统一 JS/TS/JSON/Markdown 的样子。

什么时候不要两个都开：不要再装 Prettier，也不要在编辑器里让 Prettier 和 Oxfmt 都在保存时写文件。CSS 继续交给 Stylelint，不要指望 Oxfmt 把 \`.scss\` 的规则也检查了。Vite+ 可以把 Oxc 工具收成 \`vp check\`。本仓库是分开的：\`pnpm format\` 与 \`pnpm lint\`。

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

这是和 Prettier 3 对齐的核心值，也是本仓库文件里的取值。\`proseWrap\` 等其余键在配置那一篇。

## 高级

0.4x 若改了默认值，锁着 \`^0.42.0\` 的仓库不会无声跟着变。升级小版本后跑一次 \`pnpm format\`，看 git diff 是不是只剩边角。注释折行、少见语法对不齐 Prettier 时，以本仓库这份配置的结果为准，不必为了字节相同退回 Prettier。

命令行可以把 Prettier 配置迁到 \`.oxfmtrc.json\`：

\`\`\`bash
oxfmt --migrate prettier
\`\`\`

本仓库已经手写好配置，没有 prettier 可迁。这条现在用不上也没关系。

CI 只检查时用 \`oxfmt --check\`。未格式化则退出码非 0。和「版本锁哪一档」无关，版本先锁住，检查才稳定。

## 看完你应该能

- 用 \`pnpm exec oxfmt --version\` 对上 \`^0.42.0\`
- 认出单引号、分号、多行尾逗号是 Prettier 3 那一套
- 说明本仓库 \`pnpm format\` 就是 oxfmt，根上没有 prettier
- 把 CSS 留给 \`pnpm lint:style\`，保存时不再开 Prettier
- 知道 \`--migrate prettier\` 和字节级一致都不是当前要做的事
`,m='# 2. 配置与本仓库\n\n根脚本 `pnpm format` 就是 `oxfmt`。配置在仓库根的 `.oxfmtrc.json`。它和 Prettier 用同一套键名。Oxlint 不负责这些键。CSS 用 Stylelint，命令是 `pnpm lint:style`。\n\n## 入门\n\n它管怎么排：空格、换行、引号、分号、尾逗号、一行大约多长。Markdown 是否被折行也归它。\n\n它不管对不对：未使用变量、`==`、hooks、类型。那些是 Oxlint 或 ESLint。`.css` / `.scss` 的写法它也不包办。\n\n```bash\npnpm format\n```\n\n命令按 `.oxfmtrc.json` 把文件写回。oxfmt 的默认模式就是 `--write`，所以脚本里不必再加这个参数。\n\n## 初级\n\n下面几个键就是每天的结果。取值以本仓库文件为准。\n\n```js\nconst user = { name: "Ada" };\n```\n\n`singleQuote: true` 把 `"Ada"` 收成 `\'Ada\'`。\n\n```js\nconst ready = true\n```\n\n`semi: true` 在句末补上分号。\n\n```js\nconst user = {\n  name: \'Ada\',\n  role: \'dev\',\n};\n```\n\n`trailingComma: "all"` 给多行对象、多行数组、多行参数的最后一项加逗号。`tabWidth: 2` 是两个空格。\n\n```js\nconst label =\n  user.firstName + \' \' + user.lastName + \' \' + user.title + \' \' + user.team;\n```\n\n`printWidth: 120` 大约超过 120 列就换行。`endOfLine: "lf"` 把换行收成 LF。\n\n`proseWrap: "never"` 不把 Markdown 的段落按行宽折开。博客和文档不会因为格式化被拆成很多短行。\n\n最常见的一次大 diff 是引号。原来的双引号会整文件换成单引号。先跑格式化，再看逻辑 diff。换行若是 CRLF，同样会整文件变动，因为这里锁了 `lf`。\n\n## 中级\n\n本仓库根配置的核心就是这些值。`ignorePatterns` 里的 `/dist` 让构建输出不参与格式化：\n\n```json\n{\n  "ignorePatterns": ["/dist"],\n  "printWidth": 120,\n  "tabWidth": 2,\n  "endOfLine": "lf",\n  "proseWrap": "never",\n  "semi": true,\n  "singleQuote": true,\n  "trailingComma": "all"\n}\n```\n\n键名按 Prettier 记。没写的键走 Prettier 的默认，例如 `arrowParens` 默认 `always`，单个参数的箭头函数也加括号。\n\n和另外两个工具的分工：\n\n| 工具 | 职责 |\n| --- | --- |\n| Oxfmt / Prettier | 怎么排版 |\n| Oxlint / ESLint | 对不对、坑不坑 |\n| Stylelint | CSS/SCSS |\n\n什么时候用 Oxfmt：改 JS、TS、JSON、Markdown 的排版，包括保存和 `pnpm format`。\n\n什么时候不要两个都开：\n\n- 根 devDependencies 没有 prettier。不要再装一个，让保存时写两遍。\n- ESLint 若还开着 `indent`、`quotes`、`semi`，用 `eslint-config-prettier` 关掉。本仓库应用检查是 Oxlint，不要在 `.oxlintrc.json` 里再加一套引号和分号。`.oxlintrc.json` 里虽然写了 `eol-last`，当前 Oxlint 并不会因为少了末尾换行而失败，换行仍以这份 Oxfmt 为准。\n- CSS 继续 `pnpm lint:style`。Oxfmt 不代替 Stylelint。\n- Cursor / VS Code 只指定一个 defaultFormatter。本仓库用 Oxfmt 扩展或把默认格式化器指到 Oxfmt。Prettier 扩展 `esbenp.prettier-vscode` 不要同时 format on save。\n\n从 Prettier 迁的做法：把 `.prettierrc` 的字段抄进 `.oxfmtrc.json`，跑一次 `pnpm format`，看 diff 是否只剩注释折行和边角语法。然后删除 Prettier 依赖。若已经没有 ESLint 格式规则，再删 `eslint-config-prettier`。本仓库已经完成：`format` 是 oxfmt，根上没有 prettier。\n\n用一个文件把分工走通。把某行写成双引号、不写分号，运行 `pnpm format`。这行会变成单引号和分号，换行是 LF。接着运行 `pnpm lint`。文件里若还有未使用变量，Oxlint 仍会警告。格式化不会修「变量没用到」，检查也不会把引号改回去。\n\n保存也按这个边界试一次。改一个空格再保存，只有 Oxfmt 写文件。若保存后变成单引号，紧接着又被改回双引号，说明还有第二个格式化器，或 lint 里仍开着引号规则。关掉多余的那一个，再保存一次，结果应保持稳定。\n\n`printWidth` 不要来回改。从 80 改到 120 会让许多换行消失，diff 很大，行为不变。本仓库已经是 120。\n\n## 高级\n\n同一份配置可以用 `overrides` 按 glob 改少数文件。本仓库只对 JSON5 开了例外：键上原来的引号保持不动（`quoteProps: "preserve"`），字符串仍用单引号。\n\n```json\n{\n  "overrides": [\n    {\n      "files": ["*.json5"],\n      "options": {\n        "quoteProps": "preserve",\n        "singleQuote": true\n      }\n    }\n  ]\n}\n```\n\n普通 JS 不必抄这段。没有 JSON5 时，用不上也没关系。\n\n`overrides` 只改命中的文件。`*.json5` 以外仍用上面的 `semi`、`singleQuote`、`printWidth`。想确认某文件吃到哪一组，改一处引号再跑 `pnpm format`，看只有 JSON5 的字符串变成单引号即可。\n\n普通 `.json` 仍是双引号。JSON 语法要求双引号，`singleQuote` 作用在 JS 和 TS 上，不会把 `.json` 收成单引号。\n\n忽略还有两条路。配置里的 `ignorePatterns` 已经写了 `/dist`。没有另外指定忽略文件时，oxfmt 还会读当前目录的 `.gitignore` 和 `.prettierignore`。锁文件、依赖目录因此通常不会被重排。要临时看某个路径，再加 `--ignore-path`。\n\nCI 只检查、不写文件：\n\n```bash\noxfmt --check\n```\n\n有文件不符合配置时，输出会列出路径，退出码不是 0，并且不会把文件写回去。本地用 `pnpm format` 写回，流水线用 `--check`。也可以用 `oxfmt --list-different` 只列文件名。本仓库的 `package.json` 没有单独的 format 检查脚本，要把失败接进 CI 时直接调用 `oxfmt --check`。\n\n`--check` 变绿只说明排版对齐，不说明 Oxlint 通过。两条都要留：格式失败看 oxfmt 的退出码，对错失败看 `pnpm lint`。不要把 `pnpm format` 放进 CI 去写文件，那会在流水线里改工作区。\n\n`oxfmt --migrate prettier` 能从 Prettier 配置生成 `.oxfmtrc.json`。本仓库文件已经写好，不必再跑。0.x 的默认值以后还可能变，升级后看一次 diff 即可。\n\n## 看完你应该能\n\n- 跑 `pnpm format`，看到单引号、分号、多行尾逗号和 LF\n- 改 `.oxfmtrc.json` 里的 `printWidth` 或 `proseWrap`，再说一次 format 看 diff\n- 说明 CSS 走 `pnpm lint:style`，检查走 `pnpm lint`，保存时只有 Oxfmt\n- 指出 JSON5 的 `overrides` 只影响 `*.json5`\n- 用 `oxfmt --check` 让未格式化的提交在 CI 里失败\n',h="# Oxfmt\n\n**定位：** Oxc 家族的格式化。配置和 Prettier 高度同形，速度按原生实现来。本仓库根依赖 `oxfmt ^0.42.0`，根脚本 `pnpm format`，配置是仓库根的 `.oxfmtrc.json`。\n\n文档：[oxc.rs](https://oxc.rs/) 的 formatter 章节（随发版更新）。\n\n**怎么读**\n\n| | 文档 |\n| --- | --- |\n| 1 | [版本](./01-version-timeline.md) |\n| 2 | [配置与本仓库](./02-usage.md) |\n\n## 入门\n\n这一步只要会分工：Oxfmt 管排版，Oxlint 管对错。CSS 不归它，本仓库 CSS 用 Stylelint（`pnpm lint:style`）。\n\n```bash\npnpm format\n```\n\n根脚本就是 `oxfmt`。它按 `.oxfmtrc.json` 把文件重写，`--write` 是默认行为。\n\n## 初级\n\n读 [版本](./01-version-timeline.md)。这一步只要知道锁的是 `^0.42.0`，目标是和 Prettier 3 的结果少 diff，不能保证每个字节都一样。\n\n每天会看见的一种改写：\n\n```js\nconst user = { name: 'Ada', role: 'dev' };\n```\n\n双引号变成单引号，运算符两边补上空格，句末加上分号。逻辑没变。\n\n## 中级\n\n读 [配置与本仓库](./02-usage.md)。这一步只要会改根上那一份 `.oxfmtrc.json`，并且保存时只绑定这一个格式化器。不要再开 Prettier。\n\n核心值和 Prettier 同一套名字：`printWidth` 120、`tabWidth` 2、`semi` true、`singleQuote` true、`trailingComma` all、`endOfLine` lf。\n\n## 高级\n\n`ignorePatterns`、JSON5 的 `overrides`、CI 的 `oxfmt --check`，知道即可。还没有流水线时，用不上也没关系。\n\n```bash\noxfmt --check\n```\n\n有文件不符合配置时退出码不是 0，并且不会把文件写回去。\n\n## 看完你应该能\n\n- 说出 Oxfmt 管排版、Oxlint 管对错、Stylelint 管 CSS\n- 跑 `pnpm format`，看到引号和分号被收成仓库的样子\n- 对上 `^0.42.0`，并知道和 Prettier 3 只求 diff 小，不求字节相同\n- 改 `.oxfmtrc.json` 里那几个键，保存时不再开第二个格式化器\n- 用 `oxfmt --check` 让未格式化的文件在 CI 里失败\n",g='# 1. Oxlint 版本与边界\n\nOxlint 跟 Oxc 解析器一起发版。主版本还在 0.x / 1.x 快速迭代。本仓库根依赖锁定 `oxlint ^1.57.0`。规则集持续从 ESLint、typescript-eslint、React 往里搬。\n\n它和 Oxfmt、Rolldown 用同一套解析器：检查、格式化、打包少解析几次。Vite+ 把它们收成一条 `vp check`。本仓库仍是用 pnpm 分别调用 `oxlint` 和 `oxfmt`。\n\n## 入门\n\n它管对错，而且只实现自己写进二进制里的那些规则。规则名尽量与 ESLint 相同，报错前缀常是 `eslint`。\n\n它不管排版。引号、分号、行宽属于 Oxfmt。规则由 Oxlint 自己实现，读的是 Oxc 的语法树。npm 上的 `eslint-plugin-xxx` 不会因此自动跑起来。\n\n```bash\npnpm exec oxlint --version\n```\n\n打出来的版本对上 `^1.57.0` 这一档即可。小版本会继续加规则，所以锁版本的仓库要看升级说明。\n\n## 初级\n\n每天看到的规则名可以直接拿 ESLint 文档来查。\n\n```js\nconst name = \'Ada\';\n```\n\n`no-unused-vars`：声明了没有读取。Oxlint 的输出写成 `eslint(no-unused-vars)`。\n\n```js\nconsole.log(user);\n```\n\n`no-console`：留下了控制台输出。本仓库各 app 把它设成 warn。\n\n```js\nconst name = 1;\nname = 2;\n```\n\n`no-const-assign`：`const` 不能再赋值。这属于默认会带上的 correctness（明显写错）一类，不必先在配置里点名。\n\n最常见的一条仍是未使用变量。输出里的 `eslint` 前缀只是命名空间，不表示本仓库还要再装一份 ESLint。\n\n## 中级\n\n什么时候继续用 ESLint，而不是只靠 Oxlint：\n\n- 某个插件还没有 Ox 的实现，例如很偏的 import 图\n- 公司自己的规则\n- 要完整的 typed lint（按 TypeScript 类型信息检查）\n- 某一种 `eslint --fix` 自动重构，Ox 还没有\n\n多数 React 仓库把 hooks、未使用变量、`eqeqeq` 交给 Oxlint 就够。本仓库选它，是为了 monorepo 里 `pnpm lint` 的速度。\n\n`plugins` 这个字段一旦出现，就替换默认插件列表，数组里要写上你真正想用的全部插件。本仓库各 app 写的是空数组，因此帮助文档里默认开启的 typescript、unicorn、oxc 不会按默认那套打开。核心 correctness 还在。要 hooks，把 `react` 写进 `plugins`。React 插件和 `eslint-plugin-react-hooks` 不是逐条等价，升级时看 changelog。\n\n格式化不要开第二套。`categories` 里的 `style` 偏写法习惯，容易和 Oxfmt 抢引号、分号。本仓库 `categories` 是空对象，没有把 `style` 整组打开。保存时只跑 Oxfmt。\n\n```json\n{\n  "plugins": ["react", "typescript"],\n  "rules": {\n    "eqeqeq": "error"\n  }\n}\n```\n\n这是「要补插件」时的写法，不是本仓库现在的文件。现在的文件见配置那一篇：`plugins` 为 `[]`。\n\n## 高级\n\n1.x 的配置字段还在变。实验能力可以知道名字，不必现在用。\n\n`jsPlugins` 能试着加载 ESLint 插件，文档标成 alpha，不跟版本号承诺兼容。本仓库没有用。公司规则在它稳定之前仍留在 ESLint。你现在用不上也没关系。\n\n按类型信息检查要另装 `oxlint-tsgolint`，并打开类型相关选项。本仓库的 `.oxlintrc.json` 没有写这项。深度类型规则仍可能弱于 `typescript-eslint` 的 type-checked 套件。\n\n升级 `oxlint` 的次版本可能新增规则，原来能过的代码变红。先看 diff，再决定改代码还是改配置。CI 要连警告一起失败时再加参数，现在的 `pnpm lint` 没加：\n\n```bash\npnpm oxlint --max-warnings 0\n```\n\n有警告也会以非 0 退出。规则本身写成 `error` 时，即使不加这个参数，error 也会让检查失败。\n\n## 看完你应该能\n\n- 用 `pnpm exec oxlint --version` 对上本仓库的 `^1.57.0`\n- 把 `eslint(no-unused-vars)` 当成 ESLint 同名规则来查，而不是再装一套 ESLint\n- 列出仍然要留 ESLint 的情况：没有的插件、公司规则、完整 typed lint\n- 知道空的 `plugins` 会换掉默认插件，hooks 要显式写上 `react`\n- 把 `--max-warnings 0` 和 `jsPlugins` 留到需要时再用\n',_='# 2. 配置与本仓库\n\n各 app 一份 `.oxlintrc.json`，例如 `apps/main/.oxlintrc.json`。内容目前一样。根上 `pnpm lint` 经 turbo 调到各 app 的 `lint` 脚本，脚本里是 oxlint。排版不要写在这里，用 `pnpm format`（oxfmt）。\n\n## 入门\n\n它管会写错的代码：没用到的变量、不该出现的 `console`、给 `const` 重新赋值，以及你在 `rules` 里点成 error 的那些名字。\n\n它不管怎么排版。引号、分号、行宽、文件末尾用 LF，交给 Oxfmt。保存时只跑这一个格式化器。\n\n```bash\npnpm oxlint\n```\n\n有 error 时退出码不是 0。只有 warning 时命令成功，终端仍会把警告打出来。\n\n## 初级\n\n规则三档和 ESLint 一样：`off`、`warn`、`error`。本仓库把下面两条设成 warn。默认的 correctness 还会再带上一批「明显写错」的规则，例如 `no-const-assign`、`no-debugger`，级别也多半是 warn。\n\n```js\nconst name = \'Ada\';\n```\n\n`eslint/no-unused-vars`：输出写成 `eslint(no-unused-vars)`，`name` 没有任何读取。\n\n```js\nconsole.log(user);\n```\n\n`no-console`：本仓库是 warn。帮助文本会建议删掉这句。命令不会因此失败。\n\n```js\nconst name = 1;\nname = 2;\n```\n\n`no-const-assign`：`const` 被重新赋值。这是 correctness 里的一条，配置文件不必再写一遍也会出现。\n\n```js\ndebugger;\n```\n\n`no-debugger`：这句会留到构建结果里，默认作为警告。\n\n最常见的是未使用变量。故意不用的参数改成 `_` 开头。输出里写着 unused variables should start with a `_`。只有警告、退出码是 0 时，检查算通过。别把它当成命令失败。\n\n`--fix` 能修的让它修。各 app 的 `lint` 脚本多数已经带了 `--fix`（resume 的脚本是不带 `--fix` 的 `oxlint`）。能自动修的是规则允许的那一点，不是把文件重新排版。\n\n## 中级\n\n本仓库各 app 的配置就是这一份：\n\n```json\n{\n  "$schema": "./node_modules/oxlint/configuration_schema.json",\n  "plugins": [],\n  "categories": {},\n  "rules": {\n    "no-console": "warn",\n    "no-empty-sequence": "error",\n    "eol-last": "error",\n    "eslint/no-unused-vars": "warn"\n  },\n  "globals": {},\n  "ignorePatterns": []\n}\n```\n\n`$schema` 只给编辑器提示。`rules` 里点名的级别盖过类别的默认。`eslint/no-unused-vars` 就是输出里的 `eslint(no-unused-vars)`。`no-console` 是 warn，所以留着 `console.log` 时 `pnpm lint` 不会失败。\n\n`plugins` 一旦写出来，就替换默认插件列表，空数组表示不用那一批内置插件。命令行帮助里，typescript、unicorn、oxc 默认是开的；写成 `[]` 之后按这份空列表来。核心 correctness 还在，所以你仍看得到未使用变量。要 hooks，把 `"react"` 放进数组。React 插件默认关闭，打开后是 `exhaustive-deps` 的一个子集，和 `eslint-plugin-react-hooks` 不是逐条相同。1.x 字段还在变，以当前版本文档为准。规则表在 [oxc linter rules](https://oxc.rs/docs/guide/usage/linter/rules.html)。从 ESLint 迁过来时，先保持 correctness，再按红了的规则名一条条对。\n\n`categories` 空对象表示不在这里改整组开关。帮助里的组有 correctness、suspicious、pedantic、perf、style、restriction、nursery。`style` 偏写法，容易和格式化重叠。本仓库没有把 `style` 打开。`eol-last` 和 `no-empty-sequence` 写在 `rules` 里，当前这版 Oxlint 不会按这两个名字报错：文件末尾没有换行时命令仍是 0；`foo, bar;` 报的是 `no-unused-expressions` 警告，不是 `no-empty-sequence` 错误。换行、引号、分号、缩进交给 `pnpm format`。每天终端里稳定出现的是 `no-console` 和 `no-unused-vars` 这类警告。\n\nTypeScript 走 Oxc 的解析，不必再装 `@typescript-eslint/parser`。按类型信息的规则仍可能弱于 `typescript-eslint` 的 type-checked。本仓库这份文件没有开类型检查。\n\n什么时候用 Oxlint：React 项目的日常对错，以及 monorepo 要快。本仓库就是这个选择。\n\n什么时候不要两套一起开：\n\n- 不要为了同一批 `no-unused-vars` 再跑一份 ESLint。ESLint 留给 Ox 还没有的插件和公司自定义规则。\n- 不要让 Oxlint 和 Oxfmt 同时管引号、分号、缩进。保存时只启动 Oxfmt。\n- `pnpm oxlint --fix` 和 `pnpm format` 是两件事。前者改规则允许的代码，后者重排版。\n\n根命令 `pnpm lint` 等于 `turbo run lint --filter=./apps/*`。提交前，`.lintstagedrc.mjs` 里 JS/TS 的变更会触发 `pnpm lint`。turbo 的 lint 不接受文件参数，所以那里用函数丢掉 lint-staged 传入的文件列表，一次把各 app 扫完。单次要快，才用这个 Rust 实现。同一份配置里，CSS 变更还会再跑 `pnpm lint:style`。样式规则不归 Oxlint。\n\n读一条输出看三处：规则名（例如 `eslint(no-unused-vars)`）、文件和行号、下面的 help。help 是修改建议。警告那一行以 `!` 开头时，退出码仍可以是 0。错误那一行以 `x` 开头时，退出码不是 0。先改 error，再决定这次提交要不要把 warn 也清掉。\n\n想核对空的 `plugins` 之后还开着哪些规则，可以只打印生效配置、不跑检查：\n\n```bash\npnpm exec oxlint --print-config -c .oxlintrc.json src\n```\n\n在对应的 app 目录执行。输出很长时，先找 `no-console` 和 `no-unused-vars`。打印结果里的名字可能不带 `eslint/` 前缀，和源文件里的 `eslint/no-unused-vars` 是同一条。配置里的 `eol-last`、`no-empty-sequence` 如果打印结果里没有，就说明这条名字当前没生效，不要靠它们做门禁。看懂仓库即可，不必把每一条都改掉。\n\n`eqeqeq` 这类名字和 ESLint 相同。设成 `error` 之后，出现 `==` 会让 `pnpm lint` 失败。设成 `warn` 则只提示。本仓库点名的 `no-console` 和未使用变量是 warn，所以只有它们时，门禁仍然通过。\n\n## 高级\n\n生成代码不要和手写代码一起报。当前各 app 的 `ignorePatterns` 是空数组。要忽略 OpenAPI 的 `gen/` 时再写 glob，路径相对这份配置文件：\n\n```json\n{\n  "ignorePatterns": ["**/gen/**", "dist/**"]\n}\n```\n\n能关一条就不要关整个插件。例如只想放过 `no-console`，把那一条改成 `off`，不要把 `plugins` 拿去凑数。\n\nCI 里的失败有两种。规则写成 `error` 时，出现一次，`pnpm lint` 就非 0。规则是 `warn` 时，本仓库这条脚本仍然成功。希望警告也失败，再加阈值：\n\n```bash\npnpm oxlint --max-warnings 0\n```\n\n超过 0 条警告就退出码非 0。配置里也可以写 `options.maxWarnings`，和这个参数同一件事。本仓库的 `pnpm lint` 没加。你只想先看警告的话，保持现状即可，现在用不上也没关系。\n\n自定义规则：稳定的做法仍是 ESLint 插件。Oxlint 1.57 有实验字段 `jsPlugins`，可以指向本地或 npm 上的 ESLint 插件，文档写明 alpha，不保证跟版本兼容。本仓库没写这个字段。公司规范还在 ESLint 里时，继续用 ESLint，不要把 alpha 当正式门禁。\n\n```json\n{\n  "rules": {\n    "eqeqeq": "error"\n  }\n}\n```\n\n这是「让某一条在 CI 里失败」的最小改法：级别用 `error`。`==` 出现时命令非 0。不需要这条时不必加。\n\n升级次版本后若突然变红，先看 Oxlint 的 changelog，再决定改代码还是在 `rules` 里调整级别。不要为了消红把整个 correctness 关掉。\n\n## 看完你应该能\n\n- 跑 `pnpm oxlint`，分清只有 warn 时退出码是 0\n- 改掉一个未使用变量，或把参数改成 `_` 开头\n- 读完各 app 那份 13 行配置，说清 `plugins: []` 会换掉默认插件\n- 用 `pnpm format` 管排版，不在 Oxlint 里再开引号和分号\n- 需要时再写 `ignorePatterns`，或给 CI 加上 `--max-warnings 0`\n',v="# Oxlint\n\n**定位：** Oxc 家族的检查器，用 Rust 实现最常用的 ESLint 规则，大约快 10 到 100 倍。本仓库根依赖 `oxlint ^1.57.0`。各 app 有自己的 `.oxlintrc.json`。根脚本 `pnpm lint` 通过 turbo 跑这些 app。\n\n官方：[oxc.rs/docs/guide/usage/linter](https://oxc.rs/docs/guide/usage/linter.html)\n\n**怎么读**\n\n| | 文档 |\n| --- | --- |\n| 1 | [版本与边界](./01-version-timeline.md) |\n| 2 | [配置与本仓库](./02-usage.md) |\n\n## 入门\n\n这一步只要会分工：Oxlint 管对错，排版交给 Oxfmt。它读的是 Oxc 自己的语法树，规则名尽量和 ESLint 相同，所以报错里会看到 `eslint(...)`。\n\n```bash\npnpm oxlint\n```\n\n出现 error 时退出码不是 0。只有 warning 时命令仍然成功。\n\n## 初级\n\n读 [版本与边界](./01-version-timeline.md)。这一步只要知道：它跟着 Oxc 发版，主版本还在 0.x / 1.x 里迭代，本仓库锁在 `^1.57.0`。它自己实现规则，不能把任意稳定的 ESLint 插件当成正式依赖。\n\n每天最常见的一条：\n\n```js\nconst name = 'Ada';\n```\n\n输出里的规则名是 `eslint(no-unused-vars)`：变量声明了没有读取。只有这条警告时，退出码仍是 0。\n\n## 中级\n\n读 [配置与本仓库](./02-usage.md)。这一步只要会看各 app 的 `.oxlintrc.json`：`plugins` 一旦写了，就替换默认插件列表。本仓库是空数组。格式不要再在这里开一套引号和分号。\n\n根上的全量检查：\n\n```bash\npnpm lint\n```\n\n这是 `turbo run lint --filter=./apps/*`。各 app 的 `lint` 脚本调用 oxlint，多数带 `--fix`。`--fix` 只改规则允许自动改的代码，不负责整份排版。排版用 `pnpm format`。\n\n## 高级\n\n忽略生成目录、把 warn 变成 CI 失败、实验中的 `jsPlugins`，知道边界即可。现在用不上也没关系。\n\n```bash\npnpm oxlint --max-warnings 0\n```\n\n警告数量超过 0 时退出码变成非 0。本仓库的 `pnpm lint` 没有加这个参数。\n\n## 看完你应该能\n\n- 说出 Oxlint 管对错、Oxfmt 管排版，保存时只跑一个格式化器\n- 跑 `pnpm oxlint`，分清 warning 成功、error 失败\n- 对上本仓库版本 `^1.57.0`，以及规则名和 ESLint 相同\n- 读懂 app 里那份 `.oxlintrc.json`，知道空的 `plugins` 会换掉默认插件\n- 用 `pnpm lint` 检查各 app，需要时再加 `--max-warnings 0`\n",y=`# 1. Prettier 版本时间线

| 版本 | 时间 | 一句话 |
| --- | --- | --- |
| 1.x | 2017 | 爆红；少配置 |
| **2.0** | 2020 | \`--end-of-line\`、更好的 TS |
| **3.0** | 2023-07 | **纯 ESM**、默认 \`trailingComma: "all"\`、插件 API 不兼容 2 |

## 入门

表上和日常有关的是 3.0：2023-07 发布，默认尾逗号改成 \`all\`（函数参数也算），插件接口和 2 不兼容。1.x 在 2017 靠「少配置」流行。2.0 在 2020 补上 \`--end-of-line\`，TypeScript 也更好。

先看版本：

\`\`\`bash
npx prettier --version
\`\`\`

主版本是 3，就按下面的 ESM 和尾逗号来。本仓库格式化不走这条命令，根脚本 \`pnpm format\` 是 oxfmt，选项按 Prettier 3 这一套锁的。

## 初级

3 的默认尾逗号会动到多行参数和多行对象。

\`\`\`js
const user = {
  name: 'Ada',
  role: 'dev',
};
\`\`\`

最后一项 \`role\` 后面有逗号。这是 3 的默认 \`trailingComma: "all"\`，不是谁手滑多打了一个。

2 升级到 3 之后，旧插件常常直接挂掉，要换成标明兼容 3 的版本。最常见的错是仓库还留着 2 的插件，一跑就报插件接口不兼容。先对 \`--version\`，再升插件，不要先改业务代码。

## 中级

3 是纯 ESM。在 CommonJS 文件里 \`require('prettier')\` 要小心。配置可以写成 \`prettier.config.cjs\`，或在 \`"type": "module"\` 的包里用 \`.js\`。也仍然可以是 \`.prettierrc\`、\`.prettierrc.json\`，或 \`package.json\` 里的 \`"prettier"\` 字段。一个项目只留一种，避免两份选项各写各的。

和 ESLint 一起用时，格式只留 Prettier。\`eslint-config-prettier\` 关掉 ESLint 的格式规则。保存时只绑定一个格式化器。本仓库已经不用 Prettier：根上 \`pnpm format\` 是 oxfmt，\`.oxfmtrc.json\` 里是同一类键。不要把 Prettier 再装回来，在保存时和 Oxfmt 各改一次。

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

这些值就是本仓库 Oxfmt 的核心选项。\`trailingComma: "all"\` 和 Prettier 3 的默认一致。

## 高级

换行、插件、ESM 对齐之后，CI 才有意义。有人还在争论要不要分号时，先把上表的版本锁住，不必先写忽略规则或自定义插件。那些现在用不上也没关系。

\`\`\`bash
npx prettier --check src
\`\`\`

有文件不符合配置时退出码不是 0。本仓库检查格式用的是 oxfmt 的 \`--check\`，不是这行。

## 看完你应该能

- 用 \`npx prettier --version\` 分清 2 和 3
- 认出多行结构末尾的逗号来自 3 的默认 \`all\`（2023-07）
- 选一种配置文件名：\`.prettierrc.json\` 或 \`prettier.config.cjs\`
- 把核心选项配成和本仓库 Oxfmt 相同，并只留一个格式化器
- 知道 2 的插件不能直接用在 3 上，CI 的 \`--check\` 可以后补
`,b='# 2. 用法与分工\n\nPrettier 把语法树再打印成代码。能改的选项很少。争论要不要分号没有技术结论，锁死一份配置，让全仓库同一副面孔即可。本仓库的格式化是 Oxfmt，键和 Prettier 相同。\n\n## 入门\n\n它管排版：空格、换行、引号、分号、尾逗号、一行大约多长。\n\n它不管对错：变量有没有用到、`==` 还是 `===`、hooks 依赖、类型里的 `any`。那些是 ESLint 或 Oxlint 的事。\n\n```bash\nnpx prettier --write .\n```\n\n命令成功后，被改写的文件按同一套规则排好，逻辑不变。\n\n## 初级\n\n常见就这几项。本仓库 Oxfmt 的取值写在第三列，没写进配置的键按 Prettier 的默认。\n\n| 选项 | 常见值 | 本仓库 Oxfmt |\n| --- | --- | --- |\n| `printWidth` | 80/100/120 | 120 |\n| `tabWidth` | 2 | 2 |\n| `semi` | true | true |\n| `singleQuote` | true | true |\n| `trailingComma` | all（3 默认） | all |\n| `endOfLine` | lf | lf |\n| `arrowParens` | always | （Ox 跟 Prettier 默认） |\n\n```js\nconst user = { name: \'Ada\' }\n```\n\n`semi: true` 会在这句末尾补上分号。\n\n```js\nconst user = { name: "Ada" };\n```\n\n`singleQuote: true` 会把 `"Ada"` 收成 `\'Ada\'`。\n\n```js\nconst user = {\n  name: \'Ada\',\n  role: \'dev\',\n};\n```\n\n`trailingComma: "all"` 在多行对象、多行数组、多行函数参数的最后一项后面加逗号。\n\n```js\nconst label =\n  user.firstName + \' \' + user.lastName + \' \' + user.title + \' \' + user.team;\n```\n\n`printWidth: 120` 表示大约超过 120 列就换行。本仓库也是 120，比常见的 80 宽。\n\n`tabWidth: 2` 是缩进两个空格。`arrowParens` 不写时按 Prettier 默认 `always`：只有一个参数的箭头函数也加括号。Oxfmt 跟这个默认。\n\n最常见的麻烦是换行符。Windows 上文件往往是 CRLF，仓库要 `lf`。一次格式化会让整份文件都进 diff。把 `endOfLine` 锁成 `lf`，编辑器也按 LF 保存，diff 里就只剩真正的改动。\n\n## 中级\n\n项目根放一份配置。文件名可以是 `.prettierrc`、`.prettierrc.json`、`prettier.config.mjs`，或 `package.json` 的 `"prettier"` 字段。下面这份和本仓库 Oxfmt 的核心值相同：\n\n```json\n{\n  "printWidth": 120,\n  "tabWidth": 2,\n  "semi": true,\n  "singleQuote": true,\n  "trailingComma": "all",\n  "endOfLine": "lf"\n}\n```\n\n和 ESLint 的分工：Prettier 改空白、换行、引号；ESLint 查对错、hooks、未使用变量。装上 `eslint-config-prettier`，放在 ESLint 配置的最后，把 `indent`、`quotes`、`semi` 这类格式规则关掉。两个都开，保存时会来回改同一行。\n\n编辑器同样只留一个格式化器。VS Code / Cursor 安装扩展 `esbenp.prettier-vscode`，默认格式化器只指到它。保存时由 Prettier 改排版。检查用另一条命令，不要在同一次保存里再跑 Oxfmt。本仓库若已经把默认格式化器指到 Oxfmt，就不要再打开 Prettier 的 format on save。\n\n配好后用一个文件确认分工。先写成双引号、句末不写分号，再对这个文件执行 `npx prettier --write`。引号和分号会被改掉，变量名不动。接着跑 ESLint：未使用变量该报还报，不会因为已经格式化就消失。若 ESLint 也开始改引号，就是 `eslint-config-prettier` 没有放在配置数组的最后。\n\n一个仓库只留一种配置文件。`.prettierrc.json` 和 `package.json` 里的 `"prettier"` 字段不要各写一套。Prettier 按查找顺序只稳定采用其中一份，另一份会像没写过。\n\n什么时候用 Prettier：仓库还没有 Oxfmt，需要把排版锁死。\n\n什么时候不要两个都开：本仓库根脚本 `pnpm format` 就是 oxfmt，根 devDependencies 里没有 prettier。`.oxfmtrc.json` 的键就是上面这几项，另外还有 `proseWrap: "never"` 和 `ignorePatterns`。再装 Prettier，保存时就会有两个格式化器抢同一份文件。\n\n`printWidth` 用 120 是本仓库的选择，不是 Prettier 的默认 80。已经按 120 排过的仓库，不要再改回 80，否则大量换行会进 diff，逻辑却一点没变。先把分号和引号锁住，行宽维持 120。\n\n改完配置再对 `src` 跑一次 `--write`，确认 diff 里只剩排版。\n\n## 高级\n\n不参与格式化的路径写在 `.prettierignore`，一行一个路径。构建目录 `dist`、锁文件 `pnpm-lock.yaml` 都适合放进去。`#` 开头是注释。这个文件和 ESLint 的 `ignores` 各管各的：格式化跳过 `dist`，检查仍然扫 `src`。\n\n想先看会改哪些文件、先不写回：\n\n```bash\nnpx prettier --list-different src\n```\n\n这里列出的是「排版还没对齐」的路径。它不报告未使用变量。那部分仍交给 ESLint 或本仓库的 `pnpm lint`。\n\n忽略文件写错时，`--check` 会突然变绿，因为该查的文件被跳过了。改完 `.prettierignore` 用上面的命令看一眼 `src` 是否仍在范围内。`dist` 和锁文件消失是预期，业务源码消失就要把那一行删掉。\n\nCI 只检查、不写回：\n\n```bash\nnpx prettier --check src\n```\n\n有文件还没格式化时退出码不是 0，流水线失败。本地用 `--write` 改文件，流水线用 `--check`。本仓库没有 prettier 脚本，对应的检查是 `oxfmt --check`。\n\n编辑器可以写成：\n\n```json\n{\n  "editor.formatOnSave": true,\n  "editor.defaultFormatter": "esbenp.prettier-vscode"\n}\n```\n\n`defaultFormatter` 只留这一个。若改成 Oxfmt 的格式化器，就把 Prettier 从保存动作里拿掉。两行都设成「保存时格式化」，文件会被写两遍。\n\n自定义插件（例如某种模板语言）跟 Prettier 3 的插件 API 绑定。2 的插件不能直接用。业务仓库多数只用内置语言，插件现在用不上也没关系。\n\n从 Prettier 迁到本仓库这种 Oxfmt：把 `.prettierrc` 里的键抄进 `.oxfmtrc.json`，跑一次 `pnpm format`，看 diff 是不是只剩注释折行之类的边角。然后去掉 Prettier 依赖。若 ESLint 已经不再管格式，`eslint-config-prettier` 也可以去掉。本仓库这一步已经做完。\n\n`--check` 和 `--write` 不要用反。`--write` 会改文件。流水线机器上改完的内容不会自己变成一次提交。CI 只跑 `--check`，自己电脑用 `--write`，或交给保存时的那一个格式化器。两边读同一份配置，结果才一致。\n\n`.prettierignore` 写宽了，`--check` 会跳过路径，CI 一直通过，编辑器里打开仍是旧排版。改完忽略列表后，对一个 `src` 里的文件再跑一次 `--check`，确认它还在检查范围内。忽略管的是「谁不参与重排」，不管变量用没用到。\n\n## 看完你应该能\n\n- 跑 `npx prettier --write .`，看到引号、分号、尾逗号被统一\n- 把 `printWidth`、`semi`、`singleQuote`、`trailingComma`、`endOfLine` 锁成和本仓库一样\n- 用 `eslint-config-prettier` 关掉 ESLint 的格式规则，保存时只留一个格式化器\n- 写 `.prettierignore`，把 `dist` 和 `pnpm-lock.yaml` 排除\n- 知道 CI 用 `--check`，本仓库实际命令是 `pnpm format` 和 `oxfmt --check`\n',x=`# Prettier

**定位：** 意见很固定的格式化工具。它把代码解析成语法树，再按同一套规则打印回来。它几乎不讨论「这种空格算不算错」，只让整个仓库长得一样。本仓库的格式化已经换成 **Oxfmt**，选项刻意和 Prettier 对齐。

官方：[prettier.io](https://prettier.io/)

**怎么读**

| | 文档 |
| --- | --- |
| 1 | [版本](./01-version-timeline.md) |
| 2 | [用法与和 ESLint 分工](./02-usage.md) |

## 入门

这一步只要会分工：Prettier 管排版，ESLint / Oxlint 管对错。保存时只跑一个格式化器。

\`\`\`bash
npx prettier --write .
\`\`\`

它按配置把当前目录里的文件重写，成功后这些文件就是同一套排版。

## 初级

读 [版本](./01-version-timeline.md)。这一步只要知道自己在用 3 还是 2：3 从 2023-07 起默认 \`trailingComma\` 为 \`all\`，并且是纯 ESM。

每天会碰到的一个结果：

\`\`\`js
const user = { name: 'Ada', role: 'dev' };
\`\`\`

双引号会变成单引号，句末补上分号。这是排版，变量名对不对它不管。

## 中级

读 [用法与和 ESLint 分工](./02-usage.md)。这一步只要会把少数几个选项锁死，并用 \`eslint-config-prettier\` 关掉 ESLint 的格式规则。

本仓库不跑 Prettier。根脚本 \`pnpm format\` 调用的是 oxfmt，键名和这里同一套：\`printWidth\` 120、\`tabWidth\` 2、\`semi\` true、\`singleQuote\` true、\`trailingComma\` all、\`endOfLine\` lf。不要再装一个 Prettier 在保存时改第二遍。

## 高级

忽略文件、\`--check\` 让 CI 失败、编辑器只绑定一个格式化器，知道即可。还没接流水线时，用不上也没关系。

\`\`\`bash
npx prettier --check src
\`\`\`

有文件还没格式化时，退出码不是 0。

## 看完你应该能

- 用一句话分清 Prettier 管排版、ESLint 管对错
- 跑 \`npx prettier --write .\`，看见图引号和分号被统一
- 对照 3.0（2023-07）记住默认尾逗号是 \`all\`
- 配一份和本仓库 Oxfmt 相同的核心选项，并关掉 ESLint 的格式规则
- 确认保存时只有一个格式化器，CI 用 \`--check\` 可以以后再加
`,S="# 1. 架构时间线与仓库地图\n\n用法 API 的时间线在 [reactjs/01](../reactjs/01-version-timeline.md)。这里只记调和器怎么演进，以及打开 [facebook/react](https://github.com/facebook/react) 时该进哪个包。理念对齐 [卡颂《React技术揭秘》理念篇](https://react.iamkasong.com/preparation/idea.html)（书中源码基线 **17.0.0-alpha**）。\n\n先把表留在这里。表后面的四层只教你怎么读，不用一次背完。\n\n| 瓶颈 | 用户感知 | React 的解 |\n| --- | --- | --- |\n| **CPU** | 大树一次递归算完，超过一帧 **16.6ms**（60Hz），JS 和 GUI 线程互斥，掉帧 | **时间切片**：每片大约 **5ms**（`frameYieldMs`），把长任务拆开，把主线程还给布局/绘制 |\n| **IO** | 网络回来之前界面要么空白要么 loading 闪一下 | **Suspense / 过渡**：先在当前界面多停一小会儿请求数据；太久再显示 fallback。19 的 `use` 仍走这条 |\n\n| 版本 | 时间 | 引擎 | 一句话 |\n| --- | --- | --- | --- |\n| ≤15 | 2016 前 | **Stack Reconciler** | 同步递归，调用栈就是工作栈；树一大就卡主线程 |\n| **16.0** | 2017-09 | **Fiber** | 把栈帧改成堆上的链表节点；为可中断渲染铺路 |\n| 16.8 | 2019-02 | 同一套 Fiber | Hooks：状态从 class 实例搬到 fiber.memoizedState |\n| 17 | 2020-10 | 同一套 Fiber | 事件委托挂到根；JSX 新运行时；内部开始用 Lane 试验 |\n| **18.0** | 2022-03 | Fiber + **Lane** + 默认并发入口 | `createRoot`；`requestIdleCallback` 早就不在主路径 |\n| **19.0** | 2024-12 | 同一套 + **Flight / `use`** | RSC 稳定；Actions；ref 当普通 prop |\n| **19.2** | 2025-10 | 同一套 | `<Activity>`、`useEffectEvent`、部分预渲染 resume |\n\n| 时期 | 优先级怎么表达 | 让出主线程 |\n| --- | --- | --- |\n| Didact / 教学 | 无优先级 | `requestIdleCallback` |\n| 16 早期 Fiber | `expirationTime`（一个数字，越早越急） | Scheduler（后来独立成包） |\n| **≥18** | **Lane**：31 位掩码，多种更新可并存 | `packages/scheduler`，默认 **~5ms** 时间片，用 `MessageChannel` 续跑 |\n\n和渲染相关的包：\n\n- `react/`：对外 API，`createElement`、Hooks、Activity、`use`\n- `react-dom/`：浏览器渲染器，`createRoot`、DOM 属性、事件、SSR\n- `react-reconciler/`：Fiber、work loop、`beginWork` / `completeWork` / commit\n- `scheduler/`：优先级队列 + 时间片\n- `react-client/`：RSC 客户端，解 Flight 流\n- `react-server/`：RSC 服务端，序列化组件树\n- `react-server-dom-*`：接 webpack / turbopack 的 Flight 绑定\n\n调和器里最常打开的文件（路径相对于 `packages/react-reconciler/src/`）：\n\n| 文件 | 职责 |\n| --- | --- |\n| `ReactFiber.js` | Fiber 节点构造 |\n| `ReactFiberWorkLoop.js` | `performUnitOfWork`、同步/并发 work loop、进入 commit |\n| `ReactFiberBeginWork.js` | 向下：调组件函数、调和子节点 |\n| `ReactFiberCompleteWork.js` | 向上：创建 host 实例、冒泡 `subtreeFlags` |\n| `ReactFiberCommitWork.js` | 真正改 DOM / 跑 layout 与 passive effect |\n| `ReactFiberReconciler.js` | 对渲染器暴露的 `updateContainer` 等 |\n| `ReactFiberHooks.js` | `useState` / `useEffect` / `use` 的 dispatcher |\n| `ReactFiberLane.js` | Lane 常量与 `getNextLanes` |\n| `ReactFiberRootScheduler.js` | 根节点如何挂到 Scheduler |\n\n`react-dom` 侧入口：**≥18** 看 `packages/react-dom/src/client/ReactDOMRoot.js`（`createRoot`）。\n\n## 入门\n\n把上面的版本表想成地铁线路图。你要去某个站，先看这一站换了哪条轨道，不用把每站的时刻表背下来。React 要解决的是「大应用还要跟手」。人点一下，页面得尽快有反应。拖慢反应的只有表上那两行：算得太久（CPU），等得太久（IO）。\n\n最小流程就三站：\n\n```js\n// 15：调和完一个节点就改 DOM，调用栈要一口气走完\n// 16：节点改成 Fiber 链表，算的时候可以停下\n// 18：createRoot 把「停下、以后再续」变成默认入口\n```\n\n官网那句「用 JS 构建能快速响应的大型 Web 应用」，读表时就落在这两道瓶颈上。时间切片把长任务切成大约 5ms 一片，把主线程还给布局和绘制。Suspense 让数据还在飞的时候，当前界面先多停一会儿，太久再显示 fallback。\n\n瓶颈表的「用户感知」可以当检查项。页面掉帧，去 CPU 那行，再去版本表看当时的引擎能不能把长任务切开。界面空白或 loading 闪一下，去 IO 那行，答案是 Suspense，19 的 `use` 仍走这条。\n\n15 的两层是交替的。调和完一个节点就改宿主，再回来调和下一个：\n\n```js\n// Reconciler：找出一个 li 的变化\n// Renderer：立刻把这个 li 插进 DOM\n// 再调和下一个 li\n```\n\n16 起改成三层，中间不再交替。render 全程在内存里，commit 才交给渲染器：\n\n```js\n// Scheduler：谁先做、做多久\n// Reconciler：只打 Placement / Update / Deletion\n// 整棵树的 render 结束之后\n// Renderer：按标记改 DOM\n```\n\n`requestIdleCallback` 本可以充当调度器。官方不用它当主路径：兼容性差，切到后台标签页之后回调会变得极慢。自研的是 `packages/scheduler`。`react-reconciler` 与平台无关，`react-dom` 只是其中一种渲染器。\n\n## 初级\n\n**第 1 步，先读瓶颈表，再读版本表的前两行。** 15 的引擎叫 Stack Reconciler：调用栈就是工作栈。调和和渲染交替进行。一个 `li` 算完就插进 DOM，再算下一个。过程是同步的。若中途真能停下（15 实际不会），屏幕上会出现 `123` 变成 `223` 这种半截界面。Didact 里「边 `appendChild` 边走树」就是这个问题的教学版。\n\n**第 2 步，16 这一行要连着 18 那一行读。** 16 把栈帧改成堆上的链表，结构名叫 Fiber。Hooks（16.8）把状态从 class 实例搬到 `fiber.memoizedState`，轨道没换。17 把事件委托挂到根上，JSX 改用新运行时，Lane 开始在内部试验。并发作为稳定默认行为，要到 18 的 `createRoot`。卡颂文里的 `unstable_createRoot` 就是这条路的实验名。16/17 的 `ReactDOM.render` 仍然会把树同步走完。\n\n**第 3 步，调度表单独看「优先级」和「让出」两列。** Didact 没有优先级，用 `requestIdleCallback` 表示「浏览器闲了再叫我」。16 早期用一个数字 `expirationTime`，越早越急。18 换成 Lane：31 位掩码。一个数字很难同时表达「这棵树上既有点击，又有 transition」；位可以并存、合并，也可以被更高的位抢先。\n\n**第 4 步，包和文件表当索引，不要当课文。** `react-reconciler` 与平台无关，`react-dom` 只是其中一种渲染器。同一套调和器还能驱动 `react-native` 和测试渲染器。Didact 把这两层写在一个文件里。打开仓库时，循环去 `ReactFiberWorkLoop.js`，向下去 `ReactFiberBeginWork.js`，向上去 `ReactFiberCompleteWork.js`，改 DOM 去 `ReactFiberCommitWork.js`。\n\n读文件表时只练一次查找，不要通读。想知道「循环在哪」，打开 `ReactFiberWorkLoop.js`，搜 `performUnitOfWork`。想知道「函数组件在哪执行」，打开 `ReactFiberBeginWork.js`。想知道「DOM 在哪改」，打开 `ReactFiberCommitWork.js`。Hooks 在 `ReactFiberHooks.js`，Lane 在 `ReactFiberLane.js`。其余文件等你读到那一篇再回来。\n\n**最容易记混：** 16 有 Fiber，就以为 16 已经会切片。表上「Fiber」和「默认并发入口」是两行。切片要 `createRoot`。16/17 的 `ReactDOM.render` 仍把树同步走完。卡颂文里的 `unstable_createRoot` 是 18 这条入口的实验名。\n\n## 中级\n\n你写的组件最后都会进这张线路图。下面这几行已经够把现象对上表：\n\n```jsx\nfunction Panel() {\n  const [text, setText] = useState('旧')\n  return <button onClick={() => setText('新')}>{text}</button>\n}\n```\n\n点击之后，按钮文字不会在 `setText` 那一行立刻变成「新」。18 的 `createRoot` 把这次更新登记给调度器（表上的 Scheduler 那一层）。调和器只在内存里给 Fiber 打标记，屏幕上的 current 树先不动。等这一轮 render 结束，渲染器在 commit 里改 DOM，你才看见「新」。\n\n若按钮里渲染了一大棵子树，16 的链表让循环有地方记住「做到哪了」。18 起默认大约每 5ms 看一眼要不要把主线程还回去，所以输入和动画还有机会插进来。15 的递归做不到这件事，调用栈要等整棵树返回。\n\n数据还没回来时的空白或闪烁，走表上的 IO 那一行：Suspense，19 的 `use` 仍是这条。本仓库锁的是 react@19.2，Lane、work loop、Hooks 链表从 18 到 19.2 骨架没换。\n\n双缓冲也在这条路上。current 是屏幕上那棵，workInProgress 是正在算的下一棵，`alternate` 把对应节点互指。Commit 成功后，根上的 current 指针一换，刚才的草稿纸变成新的正式稿。Didact 里的 `currentRoot` / `wipRoot` 就是这件事的教学版。\n\n指针挂在哪，读源码时容易看错一层。根对象是 `fiberRootNode`，它指向 `rootFiber`。`current` 指针挂在 FiberRoot 上，不是挂在某个组件 fiber 上。mount 时会先创建一棵空的 current，所以 rootFiber 从一开始就有 `alternate`。后面 `beginWork` 才能走「更新打标」，而不是给每个新节点都打 `Placement`。细节见 [06](./06-map-to-real-source.md) 和卡颂讲的 beginWork。\n\nDidact 对上的是 **16.8 的架构草图**：Fiber、可中断循环、函数组件、一个 `useState`。Lane、独立调度器、Suspense、RSC 都不在那篇文章里。所以版本表 18 和 19 那两行，不要拿 Didact 的变量名硬套。\n\n## 高级\n\n再往下才会用到的两件事，现在记不住也能写页面。\n\n第一，Lane 为什么要换成位。`expirationTime` 是一个到期时刻。同一棵树上既有点击又有过渡时，一个数字排不出两件同时存在的事。Lane 用 31 位掩码：可以并存，可以按位合并，也可以被更高的位抢先。挑这一趟要算哪些位，看 `ReactFiberLane.js` 里的 `getNextLanes`。根怎么挂上调度器，看 `ReactFiberRootScheduler.js`。你写普通 `setState` 不用自己选位，入口会按当前上下文选。\n\n```js\n// 一个数字：点击和 transition 挤在同一个到期时刻里\n// 位掩码：两种更新各占几位，可以同时挂在根上\n// getNextLanes：这一趟只取出要算的那几位\n```\n\n第二，19 的新包和调和器仍是同一套引擎。`react-server` / `react-client` 负责 Flight 的编解码。`<Activity>`、`useEffectEvent` 仍挂在原来的 Fiber 上。本仓库的页面走 `createRoot`，平时打不开那两个 RSC 包。要看 19 加了什么，直接去 [08](./08-react-19-source.md)。\n\n现在记不住也能写页面。文件表里的名字，用到哪篇再回来查。写按钮、列表、请求数据，不需要先记住 `subtreeFlags` 放在哪个文件。你只要能从版本表说出「自己站在 19.2，骨架是 18 的 Lane，结构是 16 的 Fiber」。\n\n## 看完你应该能\n\n- 用瓶颈表解释：算太久用时间切片，等太久用 Suspense。\n- 指出 16 换上了 Fiber，并发的稳定入口要到 18 的 `createRoot`。\n- 说出三层怎么分工：调度器决定何时做，调和器在内存里打标，渲染器在 commit 里改 DOM。\n- 打开官方仓库时知道：循环、Hooks、Lane 各在哪个文件，RSC 在另外的包。\n- 说明本仓库的 19.2 没有换掉 18 的 Fiber 和 Lane 骨架。\n",C="# 2. `createElement` 与递归 `render`\n\n对应原文 **Step Zero–II**。[Build your own React](https://pomb.us/build-your-own-react/) 把这份迷你实现叫 **Didact**。这章先丢掉框架，用原生 DOM 把同一棵树画出来，再自己写 `createElement` 和第一次 `render`。\n\n心智对应 **React ≤15**：一次递归走完整棵树，中途不能停。真实 15 还有 class、合成事件、批量更新，教学实现先不做。术语：element 指元素对象，node 指真实 DOM。\n\n## 入门\n\n写 JSX 像在便签上点菜，还没进厨房。便签上只有两栏：菜名，和这道菜的做法、配菜。`createElement` 负责把便签抄成普通对象。`render` 才是进厨房：按对象创建 DOM，抄属性，再处理每一道配菜，最后端上桌。\n\n问题就出在「端上桌」和「做下一道」绑在同一次递归里。树有多深，调用栈就有多深。整桌没做完，浏览器插不进「有人在说话」（点击、输入、动画）。\n\n最小流程：\n\n```jsx\nconst element = <h1 title=\"foo\">Hello</h1>\n```\n\n编译器把它收成函数调用。17 之前默认是经典运行时，之后仍可选：\n\n```js\nconst element = React.createElement('h1', { title: 'foo' }, 'Hello')\n```\n\n返回值就是一张纸条：\n\n```js\n{\n  type: 'h1',\n  props: { title: 'foo', children: 'Hello' },\n}\n```\n\n`type` 是字符串时，就是 host 组件，对应 `document.createElement` 的标签名。函数类型留到 [05](./05-function-components-and-hooks.md)。`props.children` 是字符串，更常见是子元素数组，所以元素本身就是树。\n\n## 初级\n\n**第 1 步，不用 React，手动画同一棵树。** 先确认纸条和 DOM 是两样东西。下面只处理一个 `h1` 和一个文本：\n\n```js\nconst node = document.createElement(element.type)\nnode.title = element.props.title\nconst text = document.createTextNode('')\ntext.nodeValue = element.props.children\nnode.appendChild(text)\ncontainer.appendChild(node)\n```\n\n文本走 `createTextNode`，是为了后面把文本也当成一种元素，和标签共用同一套逻辑。`innerText` 会把这条路堵死。\n\n**第 2 步，自己写 `createElement`。** `children` 用 rest，保证永远是数组。字符串、数字包成 `TEXT_ELEMENT`：\n\n```js\nfunction createElement(type, props, ...children) {\n  return {\n    type,\n    props: {\n      ...props,\n      children: children.map((child) =>\n        typeof child === 'object' ? child : createTextElement(child),\n      ),\n    },\n  }\n}\n```\n\n```js\nfunction createTextElement(text) {\n  return {\n    type: 'TEXT_ELEMENT',\n    props: { nodeValue: text, children: [] },\n  }\n}\n```\n\n官方不会把原始值预先包成元素，也没有 children 时不会造空数组。Didact 为了少写分支故意简化。告诉编译器用我们的函数，可以写 `/** @jsx Didact.createElement */`。今天的项目一般是 `\"jsx\": \"react-jsx\"`，产物里看不到这条 pragma。\n\n**第 3 步，第一次 `render`：递归创建 DOM。** 这里只处理第一次挂载。更新和删除在 [04](./04-commit-and-reconciliation.md)。\n\n```js\nfunction render(element, container) {\n  const dom =\n    element.type === 'TEXT_ELEMENT'\n      ? document.createTextNode('')\n      : document.createElement(element.type)\n  Object.keys(element.props)\n    .filter((key) => key !== 'children')\n    .forEach((name) => {\n      dom[name] = element.props[name]\n    })\n  element.props.children.forEach((child) => render(child, dom))\n  container.appendChild(dom)\n}\n```\n\n顺序固定：按 `type` 建节点，抄 props，对每个 child 递归，再 `appendChild`。到这里 JSX 已经能出现在页面上。\n\n**第 4 步，看清这一步为什么走不远。** `render` 是同步递归。树一大，主线程被占满，点击和输入都要等整棵树返回。这就是 15 的 Stack Reconciler 卡顿的来源。下一章把工作拆成单元，见 [03](./03-concurrent-and-fibers.md)。\n\n**最容易记混：** 元素对象和 DOM 节点。`createElement` 不碰页面。页面上的节点要等 `render` 里的 `document.createElement` 和 `appendChild`。\n\n## 中级\n\n你在组件里 `return` 的那棵 JSX，运行时就是这种元素树。这一章的 `render` 还不会调用函数组件，它只认识 host。你第一次打开页面、整棵界面一起出现，对上的就是这次同步递归：每个节点建完就挂到父 DOM 上，浏览器要等递归结束才有机会绘制。\n\n```jsx\nconst element = (\n  <div id=\"foo\">\n    <a>bar</a>\n    <b />\n  </div>\n)\n// render(element, container) 的顺序：\n// div 建节点 → 递归 a → 递归 b → 自底向上 appendChild\n```\n\n把上面这棵树展开走一遍，就能对上「第一次打开页面」。先处理 `div`：`type` 是字符串，`document.createElement('div')`，把 `id` 抄到节点上。然后递归第一个孩子 `a`。`a` 的孩子是文本，先包成 `TEXT_ELEMENT`，`createTextNode`，再挂到 `a` 上。`a` 挂到 `div` 上。接着同样处理空的 `b`。最后 `div` 挂到容器上。整段递归返回之前，浏览器插不进绘制，所以你看到的是整棵一起出现。\n\n`setState`、调度、Fiber、diff 都还没进场。没有单独的 commit，因为 `appendChild` 就写在递归里面。真实 React 15 的递归发生在 `reconcileChildren` 一类函数里，同样是边调和边碰宿主。16 起这段递归被循环替换。你后来看到的「点一下，数字下一帧才变」，要等更新从「立刻 appendChild」里拆出去。\n\n你在组件里写的是函数，这一章的 `render` 还不会调用它。它收到的是已经调用过 `createElement` 的元素。函数要等 `type` 是函数时才执行，那是 [05](./05-function-components-and-hooks.md)。卡颂讲 JSX 时是同一件事：JSX 是 `createElement` / `jsx()` 的语法糖。运行时看到的是 `{ type, props, key, ref }`。\n\n今天项目里的编译选项一般是 `\"jsx\": \"react-jsx\"`。产物不会再依赖文件顶上的 `/** @jsx Didact.createElement */`。教学代码仍用这条 pragma，是为了让 `<div>` 调用我们自己的 `createElement`，而不是 `React.createElement`。\n\n## 高级\n\n再往下读源码，才会碰到两件教学实现故意省掉的事。现在记不住也能写页面。你继续写 JSX 就行，编译器会帮你调用。\n\n第一，17 起的新 JSX 运行时。产物里的函数名是 `jsx` / `jsxs`。子节点在编译期就能数清时用 `jsxs`，运行时少一次「这是不是数组」的判断。文件在 `packages/react/src/jsx/ReactJSXElement.js`。经典路径仍叫 `createElement`。两种入口交出来的都是元素对象，后面的 `render` 不关心你从哪个函数进来。\n\n```js\n// 经典：React.createElement('h1', { title: 'foo' }, 'Hello')\n// 新运行时：jsx('h1', { title: 'foo', children: 'Hello' })\n// 多个静态子节点：jsxs('div', { children: [...] })\n```\n\n第二，元素上还有 `$$typeof`（`REACT_ELEMENT_TYPE`）。它用来防 XSS。JSON 不能携带 Symbol，服务端若把一段普通对象塞进页面，缺少这个字段就不会被当成元素。Didact 的纸条只有 `type` 和 `props`，够看清递归。读官方 `createElement` 时再看这个字段，以及一并写上的 `key`、`ref`。\n\n官方也不会把字符串预先包成 `TEXT_ELEMENT`，没有 children 时也不会造空数组。那是教学实现为了少写分支。你在页面里写字，不需要模仿这个包装。现在记不住 `jsxs` 和 `$$typeof` 也能写页面。编译器会调用正确的函数，你继续写 JSX 即可。\n\n## 看完你应该能\n\n- 把一段 JSX 说成 `createElement` 调用，并写出 `{ type, props }` 里有什么。\n- 用手写 DOM 的四步复述第一次渲染：建节点、抄属性、递归子节点、`appendChild`。\n- 说明元素是普通对象，DOM 是 `render` 造出来的另一样东西。\n- 说出同步递归为什么会占住主线程，以及这和 15 的卡顿是同一件事。\n",w="# 3. 可中断循环与 Fiber\n\n对应原文 **Step III–IV**。上一章的 `render` 一旦递归进去，就要走到叶子才返回。这一章把那次递归改成「每次只做一个很小的工作单元，做完可以把主线程还给浏览器」。\n\n真实世界：**Fiber 数据结构和可中断循环是 16.0 引入的**。对外可用的并发 API（`createRoot`、`startTransition`）是 **18.0**。Didact 用 `requestIdleCallback` 演示「可以让出」。官方很早就不走这个 API，文末对照。\n\n## 入门\n\n把递归想成一口气爬完整栋楼，爬到顶之前不能接电话。Fiber 是贴在每一层楼梯上的便签：这一层做完，便签上写着下一层是谁。电话来了，你把「当前便签」留下，去接电话，回来从那张便签接着爬。\n\n问题是：调用栈在返回之前，外面的代码插不进来。便签放在堆上，暂停时只要记住 `nextUnitOfWork` 指向哪一张。\n\n最小循环：\n\n```js\nfunction workLoop(deadline) {\n  let shouldYield = false\n  while (nextUnitOfWork && !shouldYield) {\n    nextUnitOfWork = performUnitOfWork(nextUnitOfWork)\n    shouldYield = deadline.timeRemaining() < 1\n  }\n  requestIdleCallback(workLoop)\n}\n```\n\n`requestIdleCallback` 可以想成「浏览器觉得闲了再叫你」，并带一个 `deadline`。Pombo 原文已经写明：React 不用它了，改用独立的 `scheduler` 包，概念相同。16/17 稳定版更接近「有活就一口气做完」的 `while (nextUnitOfWork)`。并发循环要到 18 才成为默认路径。\n\n## 初级\n\n**第 1 步，每个元素配一个工作单元。** `render` 只创建 root fiber，把它设成 `nextUnitOfWork`。真正干活在 `performUnitOfWork`。每个 fiber 做三件事：准备 DOM、为 children 创建 fiber、返回下一个要处理的 fiber。\n\n```js\nfunction render(element, container) {\n  nextUnitOfWork = {\n    dom: container,\n    props: { children: [element] },\n  }\n}\n```\n\n为了找下一个节点，fiber 上有三条指针：\n\n| Didact | 真实源码 | 含义 |\n| --- | --- | --- |\n| `child` | `child` | 第一个子 fiber |\n| `sibling` | `sibling` | 下一个兄弟 |\n| `parent` | **`return`** | 父节点 |\n\n官方把父指针叫 `return`。[卡颂的解释](https://react.iamkasong.com/process/fiber.html) 是：子节点做完 `completeWork` 之后，要返回的下一个节点就是父节点。这是在模拟调用栈的 return。\n\n**第 2 步，记住 Fiber 的三层含义。** 读 `ReactFiber.js` 时按这三类看，字段就不会堆成一团：\n\n| 含义 | 是什么 | 典型字段 |\n| --- | --- | --- |\n| **架构** | 16 的调和器叫 Fiber，相对 15 的 stack | `return` / `child` / `sibling` |\n| **静态数据结构** | 每个节点对应一个元素 | `tag`、`key`、`type`、`stateNode`（DOM） |\n| **动态工作单元** | 这一次更新要干什么 | `memoizedState`、`flags`（旧名 `effectTag`）、`lanes` |\n\n另外还有 `alternate`：指向另一棵树上的自己。可中断更新像把中间状态留下，浏览器要时间就让出，回来接着干。JS 没有纤程，React 用链表把栈帧搬到堆上。Generator 也能暂停，官方调和器没有用 Generator 实现 work loop。\n\n**第 3 步，按深度优先找下一个。** 有 `child` 就去 child。没有 child、有 `sibling` 就去兄弟。都没有就回到 parent，找 parent 的 sibling。一路回到 root 且 root 也没有 sibling，这一轮的单元就做完了。\n\n```jsx\n// div 做完去 h1，h1 做完去 p\n// p 没有 child，去 sibling a\n// a 做完，回到 h1，h1 没有 sibling，回到 div，去 h2\n<div>\n  <h1>\n    <p />\n    <a />\n  </h1>\n  <h2 />\n</div>\n```\n\n**第 4 步，先只管挂载的 `performUnitOfWork`。** 第一个 child 挂在 `fiber.child` 上，其余用 `sibling` 串起来。返回值就是循环的下一步。DOM 先记在 `fiber.dom`（真实 host 组件用 `stateNode`）。这一步里如果立刻 `appendChild`，下一章会把问题暴露出来。\n\n```js\nif (fiber.child) return fiber.child\nlet nextFiber = fiber\nwhile (nextFiber) {\n  if (nextFiber.sibling) return nextFiber.sibling\n  nextFiber = nextFiber.parent\n}\n```\n\n建子节点时，第一个挂在 `child` 上，后面的挂在前一个的 `sibling` 上。DOM 先放在 `fiber.dom`。真实 host 组件把这个字段叫 `stateNode`。\n\n```js\nif (index === 0) fiber.child = newFiber\nelse prevSibling.sibling = newFiber\nprevSibling = newFiber\n```\n\n创建 DOM 本身很直白：文本走 `createTextNode`，标签走 `document.createElement`，再把 `children` 以外的 props 抄上去。这一章先允许在 `performUnitOfWork` 里 `appendChild`。下一章会把这次挂载挪走，因为循环可能在树走完之前停下来。\n\n**最容易记混：** 16 有了 Fiber 和这种循环，不等于 16 的 `ReactDOM.render` 会切片。结构从 16 就在。默认按时间片让出，要到 18。另一处名字：教学代码写 `parent`，源码字段是 `return`。\n\n## 中级\n\n你写的组件树，就是这条深度优先路线。一次渲染里，调度器反复问「下一个单元是谁」。Fiber 是工作单元；你在页面上看到的标签，是 host fiber 的 `stateNode`。函数组件自己没有 DOM，它的 fiber 仍然占一个单元，用来执行函数、再给子节点建 fiber。\n\n```jsx\nfunction Page() {\n  return (\n    <div>\n      <h1>标题</h1>\n      <h2>副标题</h2>\n    </div>\n  )\n}\n```\n\n`Page` 的 fiber 做完，下一个是 `div`，然后 `h1`，再 `h2`。若循环在 `h1` 之后让出，而每个单元都已经 `appendChild`，用户会看见只有标题、没有副标题的半截页面。这就是本章留下的问题：计算和改 DOM 还粘在一起。`setState` 以后也是重新把根设成 `nextUnitOfWork`，沿同一套 child / sibling / return 再走一遍。diff 决定哪些单元可以复用，那是下一章的事。\n\n你感觉「大列表一渲染，输入框就卡住」，对上的就是这条循环太久不让出。16/17 的稳定入口经常把 while 跑完。18 的并发循环才会在 `shouldYield` 为真时停下来，把 `workInProgress` 留在当前这张便签上，下一片时间再继续。\n\n`setState` 在这一章还没有队列。教学上它做的事就是把根重新放进 `nextUnitOfWork`。调度器以后再调用 `workLoop`。diff 决定哪些子 fiber 可以沿用旧的 DOM，那是 [04](./04-commit-and-reconciliation.md)。你现在只要能指出：现象发生在「走到哪个 fiber」，数据还在 fiber 上，页面上的半截来自过早的 `appendChild`。\n\n## 高级\n\n两件现在可以先放过的细节。记不住也能写页面。你只要知道工作可以按节点暂停，暂停点是 `nextUnitOfWork`。\n\n第一，让出主线程的实现。Didact 看 `deadline.timeRemaining() < 1`。官方在 `packages/scheduler` 里用 `MessageChannel.postMessage` 续跑（没有再退回 `setTimeout`）。默认时间片 `frameYieldMs` 大约 5ms，一帧 16.67ms 里留出布局和绘制。`requestIdleCallback` 在页面忙时可能一直不回调，后台标签页还会变得极慢。源码里对应 `workLoopConcurrent` / `workLoopSync`，是否让出看调度器的 `shouldYield`。过期或必须同步的更新走 sync，中间不让出。\n\n第二，官方把 Didact 塞在一个函数里的活拆开了。`performUnitOfWork` 先 `beginWork`（向下调和），没有子节点再 `completeWork`（向上创建 host 实例）。`tag` 用数字区分函数组件、class、原生 DOM、Fragment，避免每次都 `typeof type === 'function'`。\n\n读 18/19 的节点时，教学字段会摊成更多名字。先认这几组就够，其余等 [06](./06-map-to-real-source.md)：\n\n```js\nconst fiber = {\n  tag, type, key,\n  child, sibling, return, // return 就是 parent\n  pendingProps, memoizedProps,\n  memoizedState, // hooks 链表头\n  stateNode, // Didact 的 dom\n  flags, alternate, lanes,\n}\n```\n\n`lanes` 和 `childLanes` 是优先级，这一章的循环还用不到。现在记不住这些字段也能写页面。你只要能说出：暂停点是下一个 fiber，三条指针决定它是谁。\n\n## 看完你应该能\n\n- 用「便签 / 下一个单元」解释为什么 Fiber 能在中途停，递归调用栈不行。\n- 对着一棵小 JSX 说出遍历顺序：先 child，再 sibling，最后 return 到父节点。\n- 分清 Fiber 的三层：架构上的链表、元素的静态数据、这一次更新的工作。\n- 说明 16 带来了结构和循环，默认时间片要到 18 的并发入口。\n- 指出现在每个单元都改 DOM，所以中途让出会看到半截界面。\n",T="# 4. Render / Commit 与调和\n\n对应原文 **Step V–VI**。两件设计从这里定型，一直用到 React 19：\n\n1. **Render 阶段**只建 fiber 树，可被打断\n2. **Commit 阶段**一次性改 DOM，不能打断\n3. 下一轮 render 拿上一轮 commit 完的树做 diff（调和）\n\n## 入门\n\n上一章像边改正式稿边誊写。誊到一半被打断，读者会看到半页。这一章改成：先在草稿纸上把整篇改完，确认没人再改了，再一次性誊到正式稿上。\n\n草稿纸是 `wipRoot`（work in progress root）。`nextUnitOfWork` 变成空，说明这一轮算完，然后 `commitRoot()` 才碰 DOM。屏幕上已经发表的那篇是 `currentRoot`。\n\n```js\nfunction workLoop(deadline) {\n  let shouldYield = false\n  while (nextUnitOfWork && !shouldYield) {\n    nextUnitOfWork = performUnitOfWork(nextUnitOfWork)\n    shouldYield = deadline.timeRemaining() < 1\n  }\n  if (!nextUnitOfWork && wipRoot) commitRoot()\n  requestIdleCallback(workLoop)\n}\n```\n\n`performUnitOfWork` 里删掉 `appendChild`，只准备 DOM 节点并建子 fiber。算到一半停下来，页面仍是上一版。\n\n开始一轮工作时，根要带着上一棵树：\n\n```js\nfunction render(element, container) {\n  wipRoot = {\n    dom: container,\n    props: { children: [element] },\n    alternate: currentRoot,\n  }\n  deletions = []\n  nextUnitOfWork = wipRoot\n}\n```\n\n`alternate` 指向已经画在屏幕上的那棵。第一次 mount 时 `currentRoot` 还是空的，没有旧节点可复用。第二次起，调和才能拿旧 fiber 的 `dom` 来比。\n\n## 初级\n\n**第 1 步，commit 一次挂上整棵树。** 先处理要删的，再从 `wipRoot.child` 往下走。走完把 `currentRoot` 指到这棵新树。\n\n```js\nfunction commitRoot() {\n  deletions.forEach(commitWork)\n  commitWork(wipRoot.child)\n  currentRoot = wipRoot\n  wipRoot = null\n}\n```\n\n```js\nfunction commitWork(fiber) {\n  if (!fiber) return\n  const domParent = fiber.parent.dom\n  if (fiber.effectTag === 'PLACEMENT' && fiber.dom != null) {\n    domParent.appendChild(fiber.dom)\n  }\n  commitWork(fiber.child)\n  commitWork(fiber.sibling)\n}\n```\n\n这就是官方一直沿用的两阶段。卡颂把 15 会露出半截 DOM 说得很清楚：当时调和器和渲染器交替，一个 `li` 改完再调和下一个。16 起 render 只打标。18 起 commit 还会再拆 before mutation / mutation / layout / passive，见 [07](./07-react-18-source.md)。「render 可中断、commit 同步」不变。\n\n**第 2 步，分清「递」和「归」。** Didact 一个 `performUnitOfWork` 做完所有事。官方拆成深度优先的两段（[beginWork](https://react.iamkasong.com/process/beginWork.html) / [completeWork](https://react.iamkasong.com/process/completeWork.html)）：\n\n```js\n// performUnitOfWork\n//   beginWork（递）：创建或复用子 fiber，返回 child\n//   没有 child 了 → completeWork（归）\n//   Host 在归的时候创建 DOM，再找 sibling；没有就 return 到父节点\n```\n\n`completeWork` 对 Host 会 `appendAllChildren`：把已经完成的子孙 DOM 挂到当前节点上。归到 root 时，内存里已经有一棵离屏 DOM 树。首屏 commit 往往只需把这棵树一次性插入容器。\n\n**第 3 步，同位置比 type。** `reconcileChildren` 一边走新元素数组，一边走旧 fiber 链表（从 `wipFiber.alternate.child` 起）。\n\n| 条件 | 动作 | `effectTag` |\n| --- | --- | --- |\n| 两边都有，且 `type` 相同 | 复用 `oldFiber.dom`，换新 props | `UPDATE` |\n| 有新元素，type 不同或没有旧节点 | 新建 fiber，`dom: null` | `PLACEMENT` |\n| 有旧 fiber，type 不同或没有新元素 | 旧节点要删 | `DELETION`（打在旧 fiber 上） |\n\n```js\nconst sameType = oldFiber && element && element.type === oldFiber.type\nif (sameType) {\n  newFiber = { type: oldFiber.type, props: element.props, dom: oldFiber.dom,\n    parent: wipFiber, alternate: oldFiber, effectTag: 'UPDATE' }\n}\n```\n\ntype 相同就复用 DOM。有新元素但对不上 type，就新建并标 `PLACEMENT`。旧 fiber 对不上，就在旧 fiber 上标 `DELETION`，推进 `deletions`。Didact 按位置比，故意不做 `key`。官方用 `key` 做同级匹配，实现在 `reconcileChildFibers`（`ReactChildFiber.js`），展开见 [09](./09-diff.md)。\n\n**第 4 步，UPDATE 时改属性，而不是把节点拆掉。** `updateDom` 对比新旧 props：去掉消失的，写入新的。`on` 开头的走 `addEventListener` / `removeEventListener`。\n\n```js\nconst isEvent = (key) => key.startsWith('on')\nconst isProperty = (key) => key !== 'children' && !isEvent(key)\n// 旧的事件先 removeEventListener，新的再 addEventListener\n// 普通属性：旧的没有了就清掉，新的不同就写上 dom[name]\n```\n\n**最容易记混：** 删除打在旧 fiber 上。commit 从 WIP 根往下走，新树上没有这些旧节点，所以要另存 `deletions`，commit 时先处理删除。\n\n## 中级\n\n你看到的「点按钮，数字变了，DOM 没有整颗换掉」，就是 UPDATE。你看到的「条件从 A 换成完全不同的标签，里面的输入状态没了」，就是 type 不同，旧的 DELETION，新的 PLACEMENT。\n\n```jsx\nfunction Counter() {\n  const [n, setN] = useState(0)\n  return <button onClick={() => setN(n + 1)}>{n}</button>\n}\n```\n\n点击之后，`setN` 会像 `render` 一样排一次从根开始的工作。队列怎么攒，在 [05](./05-function-components-and-hooks.md) 和 [10](./10-state-update.md)。调度器以后再跑 `workLoop`。Render 里 `reconcileChildren` 看见新旧都是 `button`，type 相同，复用原来的 DOM，标 `UPDATE`。这个阶段页面上仍是旧数字。`nextUnitOfWork` 空了才 `commitRoot`，`updateDom` 改文本。Fiber 的 `alternate` 指着上一棵 current 上的那个按钮，所以新旧 props 比得了。\n\n若你把 `<button>` 换成 `<a>`，type 对不上。新 fiber 标 `PLACEMENT`，`dom` 先是空的，等 commit 再插入。旧按钮标 `DELETION`，放进 `deletions`，commit 一开始就 `removeChild`。这就是「换成另一种标签，里面没提升的状态会消失」：复用没发生，DOM 是新的。\n\n若 render 在中途让出，你仍看见旧数字，看不见半个新按钮。这就是「render 可以停、commit 不停」在组件上的现象。双缓冲就是 `currentRoot = wipRoot`。发表之后，草稿纸变成新的正式稿，下一轮再以它为 alternate。\n\n全局就这四个变量，已经能讲清 16 的主路径：`nextUnitOfWork`、`currentRoot`、`wipRoot`、`deletions`。真实根对象是 `FiberRoot`（`ReactFiberRoot.js`），上面还有 `pendingLanes`、`callbackNode`。教学里用模块级变量代替。事件方面，这段 `updateDom` 把 `onClick` 直接绑到节点上。官方长期是委托，17 起挂到根容器，见本章高级。\n\n## 高级\n\n两件读源码时才需要对齐的细节。现在记不住也能写页面。你只要记得：标在 render，DOM 在 commit。\n\n第一，首屏不会给每个节点打 `Placement`。`mountChildFibers` 和 `reconcileChildFibers` 几乎是同一个工厂，差别是 `shouldTrackSideEffects`。更新（current 不是空）才打 `Placement` / `Deletion`。mount（current 是空）不打，否则每个节点都插入一次。首屏仍能出现，是因为 rootFiber 一开始就有 current（FiberRoot 上那棵空树），根走 `reconcileChildFibers`，只有根子树带一次 `Placement`。commit 把 complete 阶段拼好的离屏 DOM 一次插进容器。见 [卡颂 beginWork · effectTag](https://react.iamkasong.com/process/beginWork.html)。\n\n第二，标记后来变成位。**≥16** 用 `flags`，可以同时带 `Placement`、`Update`、`Deletion`。教学代码用的是单个字符串 `effectTag`。**≥18** 还用 `subtreeFlags`：子节点把「我这棵子树有没有 effect」冒泡到父节点，commit 看见 0 就整枝跳过。16/17 还会在归的过程中把有副作用的节点串成 `effectList`（`firstEffect` / `lastEffect` / `nextEffect`），commit 只走这条链表。18 以后链表不如早期显眼，跳过干净子树的想法还在。Didact 每次 commit 都走完整棵树。\n\n事件是另一件可以以后再记的事。教学代码把监听直接挂在节点上，`onClick` 会变成 `addEventListener('click', ...)`。真实 `react-dom` 长期是委托：16 挂在 `document`，17 改挂到根容器，这样同一页可以有多个 React 根。19 仍是根上委托，再把事件优先级映射到 Lane。\n\n现在记不住 `subtreeFlags` 和委托挂在哪，也能写页面。你只要分得清：标是在 render 里打的，DOM 是在 commit 里改的。首屏为什么不是每个节点都插入一次，等你读到 `mountChildFibers` 再回来看第一点。\n\n## 看完你应该能\n\n- 说清 render 只在内存里打标，commit 才 `appendChild` / 改属性 / 删除。\n- 对着 type 相同、type 不同、节点消失这三种情况，说出 UPDATE、PLACEMENT、DELETION。\n- 解释删除标记为什么在旧 fiber 上，以及 `deletions` 为什么要单独存。\n- 用「递 / 归」描述 `beginWork` 向下、`completeWork` 向上创建 host。\n- 说明 current 和 WIP 靠 `alternate` 成对，commit 之后交换根指针。\n",E="# 5. 函数组件与 `useState`\n\n对应原文 **Step VII–VIII**，也就是 **React 16.8** 那一层：函数也可以有状态。状态不在 class 实例上，而在 fiber 上的 hooks 列表。\n\n## 入门\n\n函数组件像一位不带抽屉的店员。他只负责报出下一层要摆什么（return 的元素）。钱和账本不能放在他口袋里，因为函数一返回，局部变量就没了。账本改挂在他工位的挂钩上，挂钩就是这个函数对应的 fiber。\n\n他每次上班，按固定顺序摸挂钩：第一次摸到的是第一个 `useState`，第二次是第二个。顺序乱了，就会把别人的账算到自己头上。\n\n```jsx\nfunction App(props) {\n  return <h1>Hi {props.name}</h1>\n}\n// type 是 App 这个函数，不是字符串 'h1'\n```\n\n和 `div` 相比，差两点：这个 fiber 没有 DOM；children 不是 `props.children`，而是把函数执行一遍的返回值。编译之后，`type` 就是函数本身：\n\n```js\nconst element = Didact.createElement(App, { name: 'foo' })\n// element.type === App\n// 执行 App({ name: 'foo' }) 才得到 h1 那张元素\n```\n\n`performUnitOfWork` 先看 type，再决定走哪条路。调和函数不用改，变的只是 children 从哪来：\n\n```js\nconst isFunctionComponent = fiber.type instanceof Function\nif (isFunctionComponent) updateFunctionComponent(fiber)\nelse updateHostComponent(fiber)\n```\n\n## 初级\n\n**第 1 步，按 type 分成两条路。** 函数走 `updateFunctionComponent`，host 走 `updateHostComponent`。调和算法不用改，变的只是 children 从哪来。\n\n```js\nfunction updateFunctionComponent(fiber) {\n  const children = [fiber.type(fiber.props)]\n  reconcileChildren(fiber, children)\n}\n\nfunction updateHostComponent(fiber) {\n  if (!fiber.dom) fiber.dom = createDom(fiber)\n  reconcileChildren(fiber, fiber.props.children)\n}\n```\n\n`fiber.type(fiber.props)` 就是你写的函数。官方在 `ReactFiberBeginWork.js` 里按 `fiber.tag` 分支，函数名和 Didact 对齐。在函数组件里打断点，调用栈里仍能看到 `performUnitOfWork` → `updateFunctionComponent`。\n\n**第 2 步，commit 时父节点可能没有 DOM。** 函数组件夹在中间，`fiber.parent.dom` 可能是空的。插入和删除都要向上找到最近的、有 DOM 的 fiber。删除时如果自己没有 DOM，就继续向下找真正的 host。\n\n```js\nlet domParentFiber = fiber.parent\nwhile (!domParentFiber.dom) {\n  domParentFiber = domParentFiber.parent\n}\nconst domParent = domParentFiber.dom\n```\n\n官方找 host 父节点会用一类辅助函数；删除还要处理 Fragment、Portal 等更多 tag。教学版先把「向上找到有 DOM 的父节点」说清。\n\n**第 3 步，`useState` 挂在当前 fiber 上。** 调用前先记下「现在是哪个 fiber、第几个 hook」。首次没有旧挂钩，state 用初始值。点击时 `setState` 不改当前 state，只把 action 推进队列，再排一次从根开始的工作。\n\n```js\nfunction updateFunctionComponent(fiber) {\n  wipFiber = fiber\n  hookIndex = 0\n  wipFiber.hooks = []\n  const children = [fiber.type(fiber.props)]\n  reconcileChildren(fiber, children)\n}\n```\n\n```js\nconst oldHook = wipFiber.alternate && wipFiber.alternate.hooks && wipFiber.alternate.hooks[hookIndex]\nconst hook = { state: oldHook ? oldHook.state : initial, queue: [] }\nconst actions = oldHook ? oldHook.queue : []\nactions.forEach((action) => {\n  hook.state = action(hook.state)\n})\n```\n\n```js\nconst setState = (action) => {\n  hook.queue.push(action)\n  wipRoot = { dom: currentRoot.dom, props: currentRoot.props, alternate: currentRoot }\n  nextUnitOfWork = wipRoot\n  deletions = []\n}\nwipFiber.hooks.push(hook)\nhookIndex++\nreturn [hook.state, setState]\n```\n\n按时间读：首次 render，没有 `alternate.hooks`，队列是空的。点击只入队并安排新的 `wipRoot`。下一次 `updateFunctionComponent` 用旧 hook 的 queue 算出新 state，再返回给组件。这就是「更新要等下一次渲染才看得见」的迷你版。\n\n**第 4 步，对上号靠的是顺序。** `hookIndex` 每次 render 从 0 数起。两次 render 的调用次数必须一样。`if` 里多一次 `useState`，后面的 state 会安到错误的挂钩上。规则来自实现。\n\n官方不用数组，用链表：`fiber.memoizedState` 指向第一个 hook，每个 hook 的 `next` 指向下一个。Didact 用数组更好读，语义相同。源码在 `ReactFiberHooks.js` 的 `updateWorkInProgressHook`。\n\n**最容易记混：** `setState` 的下一行还是旧值。action 进了队列，要等下一次执行函数组件时才 fold 进 state。另一处：函数组件的 fiber 没有 `dom`，别在它身上找页面节点。\n\n## 中级\n\n计数器把调度、Fiber、下次渲染连在一起。diff 仍是上一章的 `reconcileChildren`：`h1` 的 type 没变，就复用 DOM，commit 时改文本。\n\n```jsx\nfunction Counter() {\n  const [state, setState] = Didact.useState(1)\n  return <h1 onClick={() => setState((c) => c + 1)}>Count: {state}</h1>\n}\n```\n\n你点击标题时，发生的是这些事。`onClick` 调用的 `setState` 属于当前这次 render 里创建的那个 hook。它把 `(c) => c + 1` 推进队列，然后做一个新的 `wipRoot`，`alternate` 指向现在屏幕上的 `currentRoot`，`nextUnitOfWork` 从根开始。调度循环以后才进入 `updateFunctionComponent`：`hookIndex` 回到 0，从 alternate 上取出旧 hook，把队列里的函数应用到 state 上，函数返回新的 `<h1>`。调和发现 type 还是 `h1`，标更新。commit 找到有 DOM 的父节点，改文字。\n\n`Didact` 导出的是 `{ createElement, render, useState }`。组件里拿到的 `setState` 来自正在执行的那个 fiber，所以每个 `Counter` 实例的数字互不影响。两个计数器是两根 fiber，各自有自己的 `hooks` 数组。点击左边不会把 action 推进右边的队列。\n\n你在一次点击里写两次 `setState`，Didact 会排两次从根开始的工作，因为每次入队都改写 `wipRoot` 和 `nextUnitOfWork`。官方会把它们收成一次，那是 Lane 和批处理的事，见 [10](./10-state-update.md)。两边相同的部分是：队列先攒着，下次 render 再算。屏幕上的数字变化仍要等 `h1` 的 `UPDATE` 走到 commit。\n\n删除也要跟着「没有 DOM」走。函数组件自己 `removeChild` 不了，得沿着 child 找到真正的 host：\n\n```js\nfunction commitDeletion(fiber, domParent) {\n  if (fiber.dom) domParent.removeChild(fiber.dom)\n  else commitDeletion(fiber.child, domParent)\n}\n```\n\n## 高级\n\n读官方 Hooks 时再看两件事。现在记不住也能写页面。你遵守「每次 render 调用同一批 Hook、不要在条件里增减」就够用。\n\n第一，dispatcher。`renderWithHooks` 先选一份函数表，你写的 `useState` 实际是 `ReactCurrentDispatcher.current.useState`。\n\n| 时机 | dispatcher | 实际函数 |\n| --- | --- | --- |\n| 还没有 current 或还没有 hooks | `HooksDispatcherOnMount` | `mountState` / `mountEffect` |\n| 已有 current | `HooksDispatcherOnUpdate` | `updateState` / `updateEffect` |\n| 在 `useEffect` 回调里再调 Hook | `ContextOnlyDispatcher` | `throwInvalidHookError` |\n\n所以除了「不能在条件里改变 Hook 数量」，还有「不能在 effect 里调 `useState`」。那时函数表已经换成会扔错的那份。对齐 [卡颂 · Hooks 数据结构](https://react.iamkasong.com/hooks/structure.html)。\n\n第二，两个都叫 `memoizedState` 的字段。单个 hook 节点长这样，不要和 fiber 的同名字段混在一起：\n\n```js\nconst hook = {\n  memoizedState: null, // 这一个 hook 自己的值\n  baseState: null,\n  baseQueue: null,\n  queue: null, // 待处理的 Update 环\n  next: null, // 下一个 hook\n}\n```\n\n`fiber.memoizedState` 是这条函数组件的 hooks 链表头。`hook.memoizedState` 是这一个 hook 自己的数据。`useState` / `useReducer` 放当前 state。`useRef` 放 `{ current }`。`useMemo` 放 `[计算结果, deps]`，`useCallback` 放 `[函数本身, deps]`。`useEffect` / `useLayoutEffect` 放 effect 对象（create / destroy / deps），effect 链表同时还在 `fiber.updateQueue`。`useContext` 不占这份 memoizedState，走 `readContext`。`useState` 内部就是预设了 reducer 的 `useReducer`。Update 怎么按 Lane 筛选，见 [10](./10-state-update.md)。\n\n现在记不住 dispatcher 三张表，也能写页面。你遵守两条约定即可：每次 render 调用同一批 Hook；不要在 effect 里再调 `useState`。条件分支里增减 Hook 数量，会让 `hook.next` 和上一次对错位。\n\nPombo 文末的作业，官方都有：`style` 对象由 `react-dom` 展开；children 数组由 JSX 运行时打平；`useEffect` 放在 commit 之后的 passive effects；按 `key` 调和在 `ReactChildFiber.js`。\n\n## 看完你应该能\n\n- 说明函数组件没有 DOM，子元素是把函数执行一遍的返回值。\n- 按时间讲清 `useState`：首次用初始值，点击只入队，下次 render 才算出新 state。\n- 说出 Hook 靠调用顺序对齐，条件里增减调用会把 state 安错位置。\n- 指出 commit 插入节点时，要向上找到真正有 DOM 的父 fiber。\n- 区分 fiber 上的 hooks 链表头，和单个 hook 自己保存的那份 state。\n",D="# 6. Didact 对照真实源码（16.8–17）\n\nPombo 写 Didact 的目的之一：变量名、函数名尽量和官方一致，方便你在真实调用栈里对上号。这一章把教学实现钉到 **facebook/react**，并列出原文 Epilogue 说的「React 多做了什么」。\n\n读 tag 时：**16.8–17.x** 仍能看到 expirationTime；**18+** 同一文件里换成 Lane / `flags`。骨架没变。\n\n## 入门\n\nDidact 像一份同名路标的小区地图。小区里的路还在，正式城区把一条路拆成了上车线和下车线，还加了限行。你带着小区地图进城，先对路名，再看哪几条限行是后来加的。\n\n路名对上之后，最小的一条街是这样：\n\n```js\n// 概念对齐，不是源码摘抄\nfunction performUnitOfWork(unitOfWork) {\n  const next = beginWork(current, unitOfWork, renderLanes)\n  if (next === null) completeUnitOfWork(unitOfWork)\n  else workInProgress = next\n}\n```\n\n`beginWork` 负责向下：调你的组件、调和子节点。没有 child 了，`completeUnitOfWork` 里会走到 `completeWork`：创建 host 实例，把子树的标记冒泡到 `subtreeFlags`。Didact 把这两段揉进一个函数，而且在向下的阶段就 `createDom`。官方多在向上时创建，这样子节点先完成，父节点才能一次把孩子挂好。\n\n对着上面这几行，把名字读出声。`current` 是屏幕上那棵树上的对应节点。`unitOfWork` 是正在算的这一个。`renderLanes` 是这一趟允许处理的优先级。返回值 `next` 若还有 child，循环就把 `workInProgress` 设成它，相当于 Didact 里 `nextUnitOfWork = fiber.child`。返回空，说明这条枝走到头了，改成向上收尾。\n\n你在自己的函数组件里下断点，调用栈会比这个草图多两层：`updateFunctionComponent`，然后 `renderWithHooks`，最里面才是你的函数。草图先记住「向下 / 向上」这一分叉即可。初级的表负责把 Didact 的变量名逐个换掉。\n\n## 初级\n\n**第 1 步，先对调用栈。** 在真实应用的函数组件里打一个断点，开发构建下大致是：\n\n```js\n// workLoopSync / workLoopConcurrent   ReactFiberWorkLoop.js\n//   performUnitOfWork                 ReactFiberWorkLoop.js\n//     beginWork                       ReactFiberBeginWork.js\n//       updateFunctionComponent       ReactFiberBeginWork.js\n//         renderWithHooks             ReactFiberHooks.js\n//           YourComponent()           你的源码\n```\n\n你的函数出现在 `renderWithHooks` 里面。再往上是调和，浏览器不会直接调用你的组件。\n\n从上往下，每一层只做一件事：\n\n- `workLoopSync` / `workLoopConcurrent`：这一趟要不要让出主线程。17 的默认更常是 sync。\n- `performUnitOfWork`：处理当前这一个 fiber，和 Didact 同名。\n- `beginWork`：向下。决定 mount 还是 update，然后调和子节点。\n- `updateFunctionComponent`：因为这个 fiber 的 tag 是函数组件。\n- `renderWithHooks`：选好 dispatcher，沿着 hook 链表取出上一次的 state。\n- `YourComponent`：你写的函数。它 return 的元素这一刻还不是 DOM。\n\n断点停在你的函数里时，页面上多半仍是上一次 commit 的样子。DOM 要等子树走完，`completeWork` 向上创建 host，再进入 commit 才会变。\n\n这串栈对应的文件就在名字右边。工作循环和 `performUnitOfWork` 在 `ReactFiberWorkLoop.js`。`beginWork` 和 `updateFunctionComponent` 在 `ReactFiberBeginWork.js`。`renderWithHooks` 在 `ReactFiberHooks.js`。\n\n你不用一次打开这三个大文件。先在断点的调用栈里点进去，对上函数名即可。17 的开发构建里，这几个名字都还在；变的是优先级字段，从 expirationTime 换成后面的 Lane。\n\n**第 2 步，`beginWork` 用 current 区分首次和更新。** `beginWork(current, workInProgress, renderLanes)` 里，`current === null` 表示 mount。[卡颂](https://react.iamkasong.com/process/beginWork.html) 把更新时的短路写清楚了：旧 props 和新 props 相同、type 没变、当前 fiber 的 lanes 不在这次 `renderLanes` 里，就走 `bailoutOnAlreadyFinishedWork`，直接复用 `current.child`。否则按 `workInProgress.tag` 进入 `updateFunctionComponent` / `updateHostComponent`，最后都进 `reconcileChildren`。\n\n```js\nif (current === null) {\n  workInProgress.child = mountChildFibers(...)\n} else {\n  workInProgress.child = reconcileChildFibers(...)\n}\n```\n\n`mountChildFibers` 不打 `Placement`。`reconcileChildFibers` 才打 effect 标记。\n\n**第 3 步，`completeWork` 向上。** 函数组件多数 tag 直接返回，没有 DOM 可建。`HostComponent` 创建 `stateNode`，`appendAllChildren`，再把子树 flags 冒泡。16/17 在 `completeUnitOfWork` 里把带 `effectTag` 的节点接到 `effectList` 上，commit 从 `rootFiber.firstEffect` 走到 `lastEffect`。见 [completeWork](https://react.iamkasong.com/process/completeWork.html)。\n\n**第 4 步，把教学名字换成源码名字。** 读 16.8 及以后的文件时，按这张表找：\n\n| Didact | 真实源码（约 16.8+） |\n| --- | --- |\n| `createElement` | `react` 包 `createElement` / 17+ `jsx` |\n| `render` | 17：`ReactDOM.render`；18+：`root.render` → `updateContainer` |\n| `nextUnitOfWork` | 模块级 `workInProgress` |\n| `performUnitOfWork` | 同名 |\n| `workLoop` | `workLoopSync` / `workLoopConcurrent` |\n| `parent` | **`return`** |\n| `dom` | host 组件的 **`stateNode`** |\n| `wipRoot` | `FiberRoot.current.alternate` |\n| `currentRoot` | `FiberRoot.current` |\n| `alternate` | 同名 |\n| `effectTag` | **`flags`** 位掩码 |\n| `deletions` 数组 | fiber 上的 `deletions`，再冒泡 |\n| `wipFiber.hooks` 数组 | **`memoizedState` 链表** |\n| `hookIndex` | 遍历 `hook.next` |\n| `requestIdleCallback` | **`scheduler` 包** |\n\n**最容易记混：** `wipRoot` 不是一个全局变量的名字。源码里正在算的那棵，是 `FiberRoot.current.alternate`。`workInProgress` 这个模块级变量才对应 Didact 的 `nextUnitOfWork`，它沿着树走，走完不一定等于根。\n\n## 中级\n\n你在组件里打断点时，看到的现象可以逐层对上表。下面这个按钮一被点击，开发构建的栈就是第 1 步那一串。\n\n```jsx\nfunction Counter() {\n  const [n, setN] = useState(0)\n  return <button onClick={() => setN(n + 1)}>{n}</button>\n}\n```\n\n`setN` 之后，根通过 `updateContainer` 进入工作循环（18 起入口是 `root.render`，17 是 `ReactDOM.render`）。`performUnitOfWork` 走到 Counter 的 fiber，`beginWork` 发现它是函数组件，`renderWithHooks` 调用你的函数，`useState` 沿 `memoizedState` 链表取出上一轮的 `n`。返回的 `<button>` 在 `reconcileChildFibers` 里和 current 上的 button 比 type。type 没变，复用 `stateNode`，打上更新标记。子节点做完，`completeWork` 向上冒泡。commit 从带标记的节点改按钮文字。\n\n若父组件 props 没变、也没有待处理更新，`bailoutOnAlreadyFinishedWork` 会跳过整棵子树，直接复用 `current.child`。你给子组件套 `React.memo`，子函数没再执行，就是这条短路。`PureComponent` 也走这里。Didact 没有这层，每次都从根把函数重新跑完，所以教学实现里看不到「子组件没刷新」。\n\n调度上的让出仍看 `workLoopConcurrent`。这一章的版本基线是 16.8–17，那时默认更常走 `workLoopSync`，while 中间不询问要不要让出。你在 17 的页面上感觉点击很同步，和「已经有 Fiber」不矛盾：结构能暂停，入口仍把循环跑完。\n\n再往下看 commit。16/17 在 `completeUnitOfWork` 里把带标记的节点接到 `effectList`，从 `firstEffect` 走到 `lastEffect`。按钮文字变了，是这条链表上的更新节点在 commit 里改了 `stateNode`，不是 `renderWithHooks` 里改的。\n\n## 高级\n\n原文 Epilogue 里，生产环境比教学实现多做的事，现在记不住也能写页面。你写组件时按普通的 props、state、列表来即可。读性能问题或读源码时再回来看这两条。\n\n第一，跳过和复用。Didact 每次从根走完整棵树，WIP 也总是新对象。官方在 props 没变、没有 pending update、context 没变时 `bailout`，子树不进 `updateFunctionComponent`。`PureComponent` 和 hooks 的 `bailoutOnAlreadyFinishedWork` 都走这里。Commit 侧，子树 `flags` / `subtreeFlags` 为 0 就整枝跳过；16 早期还有一条更显眼的 effect list，只串「要改 DOM 或要跑 effect」的 fiber。Fiber 对象本身也复用：`createWorkInProgress` 优先拿 `current.alternate` 那块内存改字段，两套节点轮流当 current 和 WIP，减少 GC。\n\n第二，优先级，以及 17 你能看见的表面变化。Didact 在 render 中途又来一次 `setState`，会丢掉整棵 WIP，从根再来。16 用 `expirationTime` 决定这次算不算、能不能被打断；18 换成 Lane，见 [07](./07-react-18-source.md)。高优先级可以打断低优先级的 WIP，打断后低优先级的工作会重做。17 把事件委托从 `document` 改到根容器，JSX 新运行时是 `jsx()`，对外几乎没有新特性。Lane 已在实验路径出现，稳定并发仍要等 18。合成事件、受控表单、Suspense、Error Boundary、Profiler、hydration 都挂在同一套 Fiber 上，不另起调和器。\n\n打开仓库按这个顺序，一次只搜一个名字：\n\n1. `packages/react/src/jsx/ReactJSXElement.js`：元素长什么样。\n2. `packages/react-reconciler/src/ReactFiber.js`：节点字段。\n3. `ReactFiberWorkLoop.js`：搜 `performUnitOfWork`。\n4. `ReactFiberBeginWork.js`：搜 `updateFunctionComponent`。\n5. `ReactFiberCompleteWork.js`：搜 `appendAllChildren`。\n6. `ReactFiberHooks.js`：搜 `updateReducer` 或 `mountWorkInProgressHook`。\n7. `ReactFiberCommitWork.js`：搜 `commitMutationEffects`。\n8. `ReactChildFiber.js`：Diff，配合 [09](./09-diff.md)。\n\n然后带着「Didact 缺了优先级」去读 18 的 `ReactFiberLane.js`，以及 [10](./10-state-update.md) 的 Update 队列。现在背不下这八个文件也能写页面。你在自己的组件里打断点，能对上 `beginWork` 和 `renderWithHooks`，这篇的目标就达到了。17 还有几处表面上的变化，不影响这条主路径：事件委托从 `document` 改到根容器，JSX 运行时换成 `jsx()`，对外几乎没有新特性。Lane 已在实验路径出现，稳定并发仍要等 18。\n\n## 看完你应该能\n\n- 在脑中放下一串调用栈：工作循环、`beginWork`、你的函数组件、`renderWithHooks`。\n- 把 Didact 的 `parent`、`dom`、`effectTag`、`hooks` 说成 `return`、`stateNode`、`flags`、`memoizedState`。\n- 说明向下是调和，向上才创建 host 实例并冒泡标记。\n- 说出 bailout 是「props 没变就复用旧的子 fiber」，以及这和 `React.memo` 是一条路。\n- 知道 17 换了事件挂载点和 JSX 运行时，Fiber 主路径的文件还在。\n",O="# 7. React 18 源码：Lane、Scheduler、`createRoot`\n\n**18.0 稳定：2022-03。** Fiber 从 16 就在。可中断的并发渲染作为默认能力，是 18 通过新入口打开的。本仓库已经是 19，主路径仍是这一章的循环 + Lane。\n\n用法（`createRoot`、`startTransition`）见 [reactjs/07](../reactjs/07-react-18-concurrent.md)。这里只讲源码怎么接。\n\n## 入门\n\n18 之前，厨房接到订单就一口气做完，哪怕前台又喊了一声「先做那盘」。18 的调度器像一位会看表的领班：手上这单最多做大约 5ms，时间到了就把灶台让出来；若新来的是急单，先做急单，慢单等会儿重做。\n\nLane 是灶台上的灯号。点击一盏灯，过渡另一盏灯。两盏可以同时亮。领班每次只挑这一趟要做的灯。\n\n```js\ncreateRoot(container).render(<App />)\n```\n\n内部会创建 `FiberRoot`，`tag` 为 ConcurrentRoot，再 `updateContainer`。旧 `ReactDOM.render` 走 LegacyRoot：底层仍是 Fiber，工作循环却同步跑完，没有时间片，也不能被 transition 抢占。**19 删除了 `ReactDOM.render`。** 现在读源码以 `createRoot` 为准。SSR 对称的是 `hydrateRoot`；流式 SSR 是 `renderToPipeableStream`（Node）和 `renderToReadableStream`（Web Streams）。\n\n同一个 `<App />`，换入口，现象就不一样。`createRoot` 把根登记成并发根，调度器可以在大约 5ms 后把主线程还回去，`startTransition` 里的更新可以被点击抢走。LegacyRoot 即使节点已经是 Fiber，while 循环也不询问 `shouldYield`，所以 16/17 的页面感觉仍是「点一下就同步算完」。\n\n你在本仓库里看到的入口是 `react-dom/client` 的 `createRoot`。读 `packages/react-dom/src/client/ReactDOMRoot.js` 时，只要找到它如何建 `FiberRoot` 并调用 `updateContainer`。后面的时间片和 Lane 是调度器和调和器的事，不在这个文件里展开。流式 SSR 的两个函数这一步知道名字即可，Vite 的页面渲染不走它们。\n\n## 初级\n\n**第 1 步，调度器做两件事：时间切片，和按优先级排队。** 独立包是 `packages/scheduler`。React 把「这个 root 有活」登记进去，到期回调 `performConcurrentWorkOnRoot`。对齐 [卡颂 · Scheduler](https://react.iamkasong.com/concurrent/scheduler.html)。它的优先级数字和 React 自己的 Lane 不是同一套。\n\n浏览器一帧里，JS 能插的位置大致是：宏任务，清完微任务，`rAF`，重排重绘，然后才是 `requestIdleCallback`。官方不用 `requestIdleCallback`：兼容性差，后台标签页里回调会变得极慢。`rAF` 卡在绘制之前。调度器用 `MessageChannel.postMessage` 把回调放进宏任务（没有就退回 `setTimeout`）。嵌套的 `setTimeout(0)` 有 4ms 下限，MessageChannel 没有。\n\n默认时间片 `frameYieldMs` 大约 5ms。一帧 16.6ms 里留给布局和绘制。跑久了会按帧率微调。任务过期按调度器优先级算：\n\n| Scheduler 优先级 | 过期（卡颂书中数量级） |\n| --- | --- |\n| Immediate | `-1`（已经过期，立刻跑） |\n| UserBlocking | ~250ms |\n| Normal | ~5000ms |\n| Low | ~10000ms |\n| Idle | 几乎永不过期 |\n\n`commitRoot` 包在 `runWithPriority(Immediate, …)` 里，所以 commit 是同步的、最高那一档。内部两个小顶堆：`timerQueue` 放还没到开始时间的任务，`taskQueue` 放已就绪的，每次取最早过期的那个。\n\n**第 2 步，并发循环就是会让出的 Didact `workLoop`。** 没干完时，回调返回自己，调度器把同一条任务接着排，这就是切片后续跑。过期或必须同步的 Lane 走 `workLoopSync`，中间不调用 `shouldYield`。\n\n```js\nfunction workLoopConcurrent() {\n  while (workInProgress !== null && !shouldYield()) {\n    performUnitOfWork(workInProgress)\n  }\n}\n```\n\n**第 3 步，Lane 是 31 位掩码。** 文件是 `packages/react-reconciler/src/ReactFiberLane.js`。[卡颂 · lane 模型](https://react.iamkasong.com/concurrent/lane.html) 用赛车道比喻：31 位就是 31 条赛道，位数越小越靠内、优先级越高。相邻若干位组成一批。`Lanes` 是一组，`Lane` 是其中一条。\n\n16 的 `expirationTime` 是一个数字，很难表达「树上同时挂着点击和 transition」。位可以并存、按位或合并、按最高有效位先做。三个需求：能表示不同优先级；能表示同一档里有多批；计算是位运算，所以便宜。\n\n```js\nincludesSomeLane(a, b) // (a & b) !== 0\nmergeLanes(a, b) // a | b\nremoveLanes(set, x) // set & ~x\n```\n\n低优先级占用的位更多（Transition 一大段，Sync 只有 1 位）：低优先级更容易被打断、积压，需要更多槽。书里的 `SyncBatchedLane`、`InputDiscreteLanes` 等名字在 18/19 有过整理，读源码以当前文件为准。\n\n| Lane | 典型来源 |\n| --- | --- |\n| `SyncLane` | 离散输入：click、keydown、change |\n| `InputContinuousLane` | 连续输入：drag、mousemove |\n| `DefaultLane` | 普通 `setState`（不在 transition 里） |\n| `TransitionLane` | `startTransition` / `useDeferredValue` |\n| `RetryLane` | Suspense 数据回来后的重试 |\n| `IdleLane` | 隐藏子树、空闲时预渲染 |\n\n**最容易记混：** 调度器的 Immediate / UserBlocking，和 Lane 的 `SyncLane` / `TransitionLane`，是两套号码。前者决定任务何时过期、commit 有多急；后者决定这一趟 render 算哪些更新。\n\n## 中级\n\n一次点击里的 `setState`，在源码里走的是这条路径。你看到的「同一事件里写了三次 setState，只渲染一次」，就是它们进了同一条 Lane，调度器只醒来一次。18 的自动批处理把这件事从合成事件扩到 timeout 和 Promise。\n\n```jsx\nfunction Panel() {\n  const [n, setN] = useState(0)\n  return <button onClick={() => setN(n + 1)}>{n}</button>\n}\n```\n\n1. `requestUpdateLane` 看当前是不是在事件里、是不是 `startTransition`。这次点击多半是 `SyncLane`。\n2. 更新挂到 fiber 的 `updateQueue`，该 Lane 并进 fiber 和根的 `pendingLanes`。\n3. `ensureRootIsScheduled`（`ReactFiberRootScheduler.js`）把 root 交给调度器。\n4. 回调进 `performConcurrentWorkOnRoot`，`getNextLanes` 选出这一趟要算的子集，`workLoopConcurrent` 里 `beginWork` 调你的组件。\n5. `completeWork` 创建或复用 DOM，冒泡 flags。然后 `commitRoot`：`commitBeforeMutationEffects`、`commitMutationEffects`（改 DOM）、`commitLayoutEffects`（`useLayoutEffect`、ref）、`commitPassiveMountEffects`（`useEffect`，绘制之后）。\n\n按钮上的数字在 mutation 那段才变。整段 commit 拆开之后，每一段都有固定的理由：\n\n| 子阶段 | 典型工作 | 为何在这一段 |\n| --- | --- | --- |\n| **before mutation** | `getSnapshotBeforeUpdate`；给 `useEffect` 调度，还没执行 | DOM 还是旧的，快照对得上旧 UI |\n| **mutation** | 按 Placement / Update / Deletion 改 DOM，卸旧 ref | 真正碰宿主 |\n| **layout** | `useLayoutEffect`、`componentDidMount` / `Update`、赋新 ref | DOM 已是新的，但还没 paint |\n| **passive** | `useEffect` 的 create / destroy | Normal 优先级，不挡首屏绘制 |\n\n`useLayoutEffect` 能读到新布局，是因为它在绘制前的 layout 段。`useEffect` 不挡首次绘制，是因为它被排到 passive。卡颂把前三段叫 before mutation / mutation / layout。18 起还有绘制之后的 passive。`componentWillXXX` 在 Fiber 下可能随 render 重跑，所以标成 `UNSAFE_`。需要旧界面快照的逻辑改到 before mutation，这段同步，只走一次。\n\n`useEffect` 分三步。before mutation 里 `scheduleCallback(flushPassiveEffects)`。layout 之后把 root 记到 `rootWithPendingPassiveEffects`。回调里才真正遍历执行。必须赶在绘制前的事放在 `useLayoutEffect`。`useInsertionEffect`（**≥18**）比 layout 还早，给 CSS-in-JS 插样式，卡颂书里还没有。\n\n更高优先级到来时，当前 WIP 丢掉，先做高的，再重做低的。抢占是丢弃，半截 fiber 不会和点击的结果合并。等太久的低优先级会被抬到同步，避免一直被点击打断、永远 commit 不了。这就是饿死保护。\n\nStrict Mode 在开发环境故意渲染两次，就是在模拟「render 被丢掉重来」。所以 render 可以跑很多次，commit 才是你看得见的那一次。双缓冲仍是 `current` 和 `alternate`。并发下同一根可能多次 render 才成功 commit，中间那几次被作废，用户仍看着上一次 commit 的界面。\n\n18 的自动批处理也来自 Lane。同一次事件里多次 `setState`，还有 18 起 timeout / Promise 里的多次 `setState`，进同一条 Lane，调度器只排一次 render。你看到「三次 setState 只刷一次屏幕」，对上的是 `ensureRootIsScheduled` 没有为同一批再醒一次。\n\n## 高级\n\n两件写普通页面可以先不背的细节。现在记不住也能写页面。点击、`setState`、`useEffect` 的时机，初级和中级已经够用。\n\n第一，Suspense 在调和器里的位置。你可以按「看见 fallback」来记：\n\n1. 组件抛出 promise，或框架包了一层再抛。\n2. `ReactFiberThrow.js` 顺着 fiber 向上，找到最近的 `<Suspense>`。\n3. 该子树改成 fallback。这次 commit 之后，你看见等待界面。\n4. 重试登记到 `RetryLane`。Promise 完成后再走一遍 `beginWork`。\n5. 流式 SSR 是同一想法的服务端版本：先吐 fallback HTML，后续 chunk 替换。客户端 `hydrateRoot` 按同一套 Fiber 对上。\n\n本仓库的 Vite SPA 不走流式 SSR。浏览器里用 `<Suspense>` 包一层懒加载，仍然会进 `ReactFiberThrow.js`。现在记不住 `RetryLane` 这个名字也能写页面。你只要知道：未完成的数据抛出去，最近的边界显示 fallback。\n\n第二，18 新 Hook 都落在 `ReactFiberHooks.js` 附近。对照你已经见过的现象：\n\n| Hook | 你看到的现象 |\n| --- | --- |\n| `useTransition` | 包在里面的更新走 Transition Lane，点击还能插进来 |\n| `useDeferredValue` | 先用旧值 commit，新值走低优先级 |\n| `useId` | 按树路径生成 id，服务端和客户端对得上 |\n| `useSyncExternalStore` | 用 `getSnapshot` 防止并发渲染撕出两半画面 |\n| `useInsertionEffect` | 比 layout 更早，给 CSS-in-JS 插样式 |\n\n`useSyncExternalStore` 存在，是因为并发 render 可能跑到一半被丢掉。期间若直接读可变外存，屏幕上会留下不一致的快照。卡颂书里还没有 `useInsertionEffect`。\n\n`ReactFiberWorkLoop.js` 很长，里面同时有同步、并发、错误恢复、Suspense、hydration、DevTools。抓住三个函数即可：`ensureRootIsScheduled`、`performUnitOfWork`、`commitRoot`。卡颂书里没写完的打断、批处理、Suspense，就在 `shouldYield`、Lane 抢占、18 的自动批处理、`ReactFiberThrow.js`。19 的 `use` 和 RSC 见 [08](./08-react-19-source.md)。\n\n## 看完你应该能\n\n- 说明 `createRoot` 才打开默认的可中断循环，旧的 `ReactDOM.render` 会把 Fiber 同步跑完。\n- 说出调度器用大约 5ms 的时间片和 `MessageChannel`，commit 走立即执行。\n- 用「位可以并存」解释 Lane，并举出点击和 transition 是不同的位。\n- 把一次 `setState` 按顺序讲到 commit 的 mutation，并说出 `useEffect` 在绘制之后。\n- 说明高优先级会丢掉当前算到一半的树，低优先级的更新稍后重做。\n",k="# 8. React 19 / 19.2 源码\n\n**19.0 稳定：2024-12。19.2：2025-10。** 本仓库锁 **19.2**。\n\n调和器骨架仍是第 7 章的 Fiber + Lane + Scheduler。19 是在这套机器上接了几块新能力：**Thenable（`use`）**、**Flight（RSC）**、**Actions**，以及 19.2 的 **Activity / `useEffectEvent`**。用法见 [reactjs/08](../reactjs/08-react-19.md)。\n\n[《React技术揭秘》](https://react.iamkasong.com/) 停在 **17.0.0-alpha**。读完卡颂后用这一章接上：`use` 把「等数据」从框架抛出 promise，收进了核心；Flight 是第三种线上载荷；Activity 是 Offscreen 的稳定 API。Fiber、Lane、commit 那几段没有换。\n\n## 入门\n\n19 没有翻修公路。Fiber 还是那条路，Lane 还是车道。新开的是路边的服务区：有的服务区负责「数据还没到就先歇一下」（`use`），有的负责「表单提交也走过渡车道」（Actions），有的负责「这个标签页先藏起来，但包还留着」（Activity）。\n\n服务端组件是另一趟班车：人在服务端上车，带到浏览器的是一份打包好的元素说明（Flight），不是 HTML，也不是组件源码。\n\n你在浏览器里写的按钮，仍走 `createRoot` 这条已经认识的路。`use`、表单 Action、Activity 是路边的服务区，车子还是 Fiber。只有当你打开的文件属于 `react-server` 或 `react-client`，才是在看 Flight 那趟班车。本仓库的页面进不了那两个包。\n\n```js\nconst data = use(promise)\n// promise 还在路上：抛出去，最近的 Suspense 显示 fallback\n// 已经到了：把结果交给组件，继续往下渲染\n```\n\n上面这三行就是最小的暂停。promise 还在飞，render 抛出它，最近的 Suspense 画出 fallback，屏幕上是等待界面。promise 到了，再按 Retry Lane 渲染一次，`use` 把结果交给组件，组件 return 的元素才进入 diff 和 commit。这和 `setState` 改同一个按钮的文字不是同一条现象：一个是整块换成 fallback 再换回来，一个是同一个节点更新 props。\n\n## 初级\n\n**第 1 步，先认仓库里多出来的包。** 浏览器里的页面主要仍是 `react`、`react-dom`、`react-reconciler`。\n\n| 包 | 职责 |\n| --- | --- |\n| `react` | `use`、`cache`、`Activity`、`useActionState`、`useOptimistic`、`useEffectEvent` |\n| `react-dom` | 表单 Action、`useFormStatus`、metadata、`preload`、resume 预渲染 |\n| `react-reconciler` | Thenable、Offscreen / Activity、Hooks dispatcher 的新分支 |\n| `react-server` | 服务端把组件树编成 Flight 流 |\n| `react-client` | 客户端解开 Flight，接成客户端组件的 fiber |\n| `react-server-dom-webpack` 等 | 和打包器约定模块 id、`'use client'` 边界 |\n\n**第 2 步，`use` 读的是 Thenable。** **≥19.0。** 它可以写在条件里，因为它走的是 Thenable 协议，不是 hooks 链表上的固定槽位。这和 `useState` 的顺序规则不同。\n\n源码大致在 `ReactFiberThenable.js`，以及 Hooks dispatcher 里的 `use`：\n\n1. Promise 还 pending：当前 fiber 抛出这个 thenable，和 Suspense 同一条 `ReactFiberThrow` 路径。\n2. 最近的 `<Suspense>` 显示 fallback。Promise 登记成 wakeable，resolve 后按 Retry Lane 再 render。\n3. 已经 resolve：`use` 返回结果，组件继续往下走。\n\n因此每次 render 都 `fetch()` 一个新 Promise，会反复进入 fallback。你在组件函数顶上直接写 `use(fetch(url))`，父组件再渲染一次，又是一个新的 Promise，Suspense 会再次显示 fallback。框架用 `cache()` 或模块级 Map 把同一个请求并成一份。RSC 里 `cache()` 的生命周期，19.2 可以用 `cacheSignal` 感知结束。\n\nContext 也能 `use(SomeContext)`。内部转到读 context，不抛出。所以 `use` 有两条路：读 Promise 可能暂停，读 context 只是取值。你在条件里调用 `use(promise)` 是允许的，因为它不靠 hook 链表的槽位。旁边的 `useState` 仍然要保持次数不变。\n\n**第 3 步，分清三种「页面从哪来」。** CSR、SSR、RSC 共用 Fiber，差别是在哪执行、线上传什么。\n\n| 模式 | 跑在哪 | 线上传什么 |\n| --- | --- | --- |\n| CSR | 浏览器 | 无（JS 自己建树） |\n| SSR | 服务端出 HTML，浏览器 hydrate | HTML 字符串 |\n| RSC | 服务端组件在服务端执行 | **Flight 载荷**（序列化元素树） |\n\n服务端组件不能用 `useState`、`useEffect`、浏览器 API。它可以直接 `await` 数据、碰密钥。产物默认不进客户端 JS 包。把这三条分开记：\n\n- 状态和 effect 依赖客户端 fiber 上的 hook，以及后面的 DOM。服务端组件没有这条。\n- `await` 和密钥留在服务端。浏览器包里默认看不到这段模块。\n- `'use client'` 标出边界。这边的模块才打进浏览器，成为客户端组件的 fiber。\n\n服务端传来的树里，客户端组件的位置是占位加引用。客户端再把这块接上。编码在 `packages/react-server/src/ReactFlightServer.js`，解码在 `packages/react-client/src/ReactFlightClient.js`。本仓库是 Vite + qiankun 的 SPA，没有 Flight 运行时。不要在 `apps/main` 里写 `'use server'`。\n\n把一次 `use(promise)` 按时间摊开，以后对源码就按这个顺序找：\n\n1. 组件执行到 `use`。Hooks dispatcher 里的实现看到 thenable 还没完成。\n2. 当前 fiber 抛出这个 thenable。和组件自己抛出 promise 一样，进 `ReactFiberThrow`。\n3. 最近的 `<Suspense>` 把子树换成 fallback。这次会 commit，所以你看得到等待界面。\n4. Promise 登记成 wakeable。resolve 之后用 Retry Lane 再调度一次 render。\n5. 再次执行到 `use`。这次返回结果，不再抛出。组件的 return 进入普通 diff。\n\n`use(SomeContext)` 在第 2 步就分岔：它去读 context，不抛出，所以没有 fallback。\n\n条件里可以写 `use`，是因为这条协议不占 hook 链表的固定槽位。`useState` 仍占槽位，次数变了就会对错。\n\n**最容易记混：** `use(promise)` 看起来像 Hook，却可以写在条件分支里。`useState` 仍然必须保持调用顺序。把 `use` 放进 `if` 是协议允许的；把 `useState` 放进 `if` 仍会把挂钩对错。\n\n## 中级\n\n你在客户端写的组件，19 仍然走第 7 章那条路：`setState` 入队，调度器按 Lane 挑选，`beginWork` 调和，commit 改 DOM。19 新增的是「这次更新从哪来」和「等数据时怎么暂停」。\n\n```jsx\nfunction Panel() {\n  const [n, setN] = useState(0)\n  return <button onClick={() => setN(n + 1)}>{n}</button>\n}\n```\n\n这个按钮的点击还是一次普通更新，不经过 Flight。数字变化仍发生在 commit。若你把读数据换成 `const data = use(promise)`，render 进行到这一行时，promise 未完成就会抛出，最近的 Suspense 显示出 fallback。promise 完成后按 Retry Lane 再跑一遍 render，`use` 这次返回数据，组件的 return 才进入 diff。这就是你看到的「先是等待界面，数据到了整块换成内容」，而不是按钮那种「同一个节点改文字」。\n\n表单再往前一步。`<form action={fn}>` 或 `useActionState` 把这次提交标成 transition 一类：可以打断，并带 pending。`useFormStatus` 从最近的 form fiber 读 pending。`useOptimistic` 在同一条 transition 里先改一条乐观队列，action 结束后对回真实 state。函数带 `'use server'` 时，浏览器不跑函数体，而是发请求调用服务端导出。SPA 里用不带 `'use server'` 的 async `action` 仍然合法：只走客户端 pending，不碰 RSC。`useActionState` 在 `ReactFiberHooks.js` 附近，本质是 reducer 加上挂起标记，和 `useState` 同一套 hook 链表，多了 action 队列。\n\nref 也更贴近你写的 props。19 起函数组件的 `ref` 出现在 `props.ref`，不必再包一层 `forwardRef`。调和器不再把函数组件的 ref 从 props 里剥掉。class 仍有自己的 ref 路径。你把 ref 传到函数组件上，在子组件里读 `props.ref`，这就是 19 的接法。\n\n另外两件和「页面上突然多出来的标签」有关，仍然走 host 配置，不另起调和器。客户端渲染 `<title>` / `<meta>` 时，`react-dom` 把它们提升到 `document.head`。`preload` / `prefetchDNS` 是资源提示，给框架在 render 时插入 hint。本仓库的业务组件很少直接写这些。\n\n表单那条再对一下你看到的 pending。提交瞬间按钮进入等待，是 transition 那条 Lane 还没 commit 完真实结果。`useOptimistic` 先让界面显示猜测值，action 结束再对回队列里算出来的 state。整个过程里 Fiber 的 begin / complete / commit 没有换，变的是更新被标成可打断，并且多了一条乐观队列。\n\n## 高级\n\n19.2 还有两件，现在记不住也能写页面。日常的 state、列表、请求，用 `useState` 和 Suspense 的心智就够。\n\n第一，`<Activity>`。对外叫 Activity，内部长期叫 Offscreen（`ReactFiberOffscreenComponent.js` 一类文件）。两种 mode：\n\n| mode | 行为 |\n| --- | --- |\n| `visible` | 正常显示，effect 挂载，更新按普通 Lane |\n| `hidden` | 子树隐藏，保留 state 和 DOM，effect cleanup，更新降到空闲 Lane |\n\n`{show && <A />}` 会卸掉 fiber，state 就没了。只写 CSS 隐藏时，effect 还在跑。Activity 是「节点留着，副作用拆掉」。实现上是给子树挂 Offscreen fiber：hidden 时 `childLanes` 走低优先级，commit 时对 effect 走卸载，节点不删。适合标签页、返回时还要表单和滚动位置。隐藏时界面上像 `display: none`，但定时器和订阅会停。\n\n第二，`useEffectEvent`。它把「像事件、但碰巧从 Effect 里触发」的函数从依赖数组里拆出去。每次 render 更新内部 ref 到最新闭包，函数身份保持稳定。只在定义它的组件或 Hook 的 Effect 里调用，不要当 prop 传来传去。`eslint-plugin-react-hooks` 会查。别为了消掉提示把什么都包进去。\n\n同期还有几条，写 SPA 时很少碰到：Performance Tracks 向浏览器性能面板上报调度轨道；`react-dom/server` 的 `resume` / `resumeAndPrerender` 把预渲染接着流式补完；RSC 的 `cache()` 可以用 `cacheSignal` 在作用域结束时 abort；`useId` 前缀调整为 `_r_`。React Compiler 是编译期自动插入 memo，不改 Fiber 算法，也不在 `react-reconciler` 里。本仓库没有强制开启。\n\n从 16 到 19.2，主干没有换。读新文件之前先在脑子里过一遍：\n\n```js\n// 元素 { type, props }                 一直都在\n// Fiber：child / sibling / return      ≥16.0\n// beginWork / completeWork / commit    ≥16.0\n// Hooks 链表挂在 memoizedState         ≥16.8\n// Lane + Scheduler + createRoot        ≥18.0\n// use / Flight / Actions               ≥19.0\n// Activity / useEffectEvent / resume   ≥19.2\n```\n\n19 的新文件大多是这条主干上的 tag 分支和服务端协议。现在记不住 Activity 的 mode 名字和 `useEffectEvent` 的限制，也能写页面。隐藏一块 UI 你仍可以用条件渲染，只是 state 会卸掉；要留下状态再去查 Activity。Effect 里需要最新闭包时，先把依赖写对，再考虑 `useEffectEvent`。\n\n19 拿掉的旧路径，读老文章时会对不上：`ReactDOM.render` / `hydrate`、字符串 ref、旧 Context（`childContextTypes`）、函数组件 `defaultProps` 的运行时。参数默认值代替 `defaultProps`。对照 Didact 时，`Didact.render(element, container)` 对应 18 以前的入口。用 19 的脑子翻译，写成 `createRoot(container).render(element)`。\n\n## 看完你应该能\n\n- 说明 19 仍是 Fiber + Lane，`use`、Flight、Actions、Activity 是加在这套机器上的。\n- 讲清 `use(promise)`：没完成就走 Suspense 那条抛出路径，完成后返回结果。\n- 区分 CSR、SSR、RSC 线上分别传什么，并知道本仓库的 SPA 不跑 Flight。\n- 说出 Activity 隐藏时留下 state 和 DOM，同时会卸掉 effect。\n- 指出函数组件的 ref 在 `props.ref` 上，`Didact.render` 对应到 19 要写成 `createRoot`。\n",A='# 9. Diff 算法\n\n对应 [卡颂第五章](https://react.iamkasong.com/diff/prepare.html)。Didact 只按下标比 `type`（[04](./04-commit-and-reconciliation.md)）。官方在 `ReactChildFiber.js` 的 `reconcileChildFibers`。算法从 16 到 19.2 没有换骨架。\n\n## 入门\n\n点名时老师只看同一排，不会拿前排的人和后排的人配对。React 比两棵树也是这样：只比兄弟这一排。完全比对两棵树是 O(n³)，1000 个节点就是十亿级比较。三条限制把复杂度压到 O(n)。\n\n同一时刻，一个宿主节点可能同时和四份描述有关：\n\n| 东西 | 角色 |\n| --- | --- |\n| **current Fiber** | 已经画在屏幕上的那份 |\n| **workInProgress Fiber** | 这次要生成、准备画上去的那份 |\n| **DOM 节点** | 宿主实例，`stateNode` |\n| **JSX / element** | 这次 `render()` 或函数组件的返回值 |\n\nDiff 拿 current Fiber 和这次的 JSX 比，生成 WIP Fiber，并打上 flags。真正的 `appendChild` 在 commit，不在这一步。\n\n三条限制可以各配一个你写过的情况。\n\n只比同级：把 `<div>` 里面的 `<span>` 挪到 `<div>` 外面，React 不会把原来的 span DOM 拎出来复用。旧的删掉，新的再建。跨层寻找的代价就是那个 O(n³)。\n\ntype 不同整棵拆掉：`<div><input /></div>` 换成 `<p><input /></p>`，输入框里打到一半的字会丢。因为 div 和 p 对不上，子树一起卸掉，不会单独把 input 救出来。\n\nkey 声明「还是同一个」：同一排 `li` 交换顺序时，key 相同的那一项继续用原来的 DOM。没写 key，就只能按下标比，下标 0 的人换了，就被当成另一个节点。\n\n```js\n// 1. 只比同级。跨层移动当成删掉再新建\n// 2. type 不同，整棵子树拆掉重建\n// 3. key 用来声明「还是同一个」\n```\n\n## 初级\n\n**第 1 步，先记三条限制，再看 key。** 节点跨层（`div` 里的 `span` 挪到外面）不尝试复用。`<div>` 换成 `<p>`，子孙全部卸掉重建，不递归去猜能不能挪。没有 key 时，列表换位会被当成「这个位置的 type 变了」。\n\n```jsx\n<div>\n  <p key="ka">ka</p>\n  <h3 key="song">song</h3>\n</div>\n```\n\n```jsx\n<div>\n  <h3 key="song">song</h3>\n  <p key="ka">ka</p>\n</div>\n```\n\n没有 key：第一个孩子从 `p` 变成 `h3`，第二个从 `h3` 变成 `p`，两次都拆掉重建。有 key：只交换顺序，DOM 复用。列表里用 index 当 key，一旦中间插入或删除，后面的 key 全错，等于废了第 3 条。\n\n**第 2 步，入口先看「同级有几个」。** `reconcileChildFibers(returnFiber, currentFirstChild, newChild)` 按新子节点的形状分支：\n\n| `newChild` | 走哪条 | 同级数量 |\n| --- | --- | --- |\n| 元素对象（`$$typeof === REACT_ELEMENT_TYPE`） | `reconcileSingleElement` | 单节点 |\n| `string` / `number` | `reconcileSingleTextNode` | 单节点 |\n| 数组 | `reconcileChildrenArray` | 多节点 |\n| 其它对不上 | `deleteRemainingChildren` | 全删 |\n\nFragment、Portal、Iterable 还有专门分支。心智相同：先看能不能当一个孩子，否则当列表。\n\n**第 3 步，单节点从左到右找唯一能复用的。** 从 `currentFirstChild` 顺着 `sibling` 看。`key` 相同（没写 key 则两边都是 `null`，也算相同）并且 `type` 相同，就 `useFiber` 复用 DOM，剩下的兄弟全部 `Deletion`。见 [卡颂 · 单节点](https://react.iamkasong.com/diff/one.html)。\n\n| 情况 | 删除范围 |\n| --- | --- |\n| **key 相同、type 不同** | `deleteRemainingChildren`：当前这个以及后面所有兄弟 |\n| **key 不同** | 只 `deleteChild` 当前这个，继续看下一个 sibling |\n\nkey 相同但 type 不同时，唯一候选已经废了，后面不可能再匹配这一个新节点，所以后面的兄弟一起删。页面是 `ul > li * 3`，更新成 `ul > p`，属于单节点 Diff。三个 `li` 逐个看能不能给这个 `p` 复用，对不上的打删除。\n\n| 更新前 | 更新后 | 复用？ |\n| --- | --- | --- |\n| `<div>ka</div>` | `<p>ka</p>` | 否。key 都是 `null`，type 变了 |\n| `<div key="xxx">` | `<div key="ooo">` | 否。key 已经不同 |\n| `<div key="xxx">` | `<p key="ooo">` | 否 |\n| `<div key="xxx">ka</div>` | `<div key="xxx">xiao</div>` | 是。复用 DOM，子文本走 Update |\n\n**第 4 步，多节点分两趟。** 同级是数组时，第一趟从左往右吃掉能原地复用的前缀。`key` 和 `type` 对上就复用，`lastPlacedIndex` 记下已经放到的最右旧位置。一旦对不上，跳出第一趟。第二趟把剩下的旧节点放进 Map（有 key 用 key，没 key 用下标），剩下的新节点逐个查表。\n\n查到且 type 对，就复用，并看旧下标和 `lastPlacedIndex`：旧节点要往右挪才打 `Placement`。往左移的情况靠别人插入自然挤过去，避免每个节点都移动。查不到就新建，标 `Placement`。Map 里最后还剩的旧节点标 `Deletion`。这是「尽量少动 DOM」的启发式，不是最优编辑距离。函数名随版本会变，两趟这个想法不变。\n\n用两个节点走一遍。旧列表是 `a`、`b`，新列表是 `b`、`a`，key 分别是 `"a"` 和 `"b"`。第一趟比较下标 0：旧的 `a` 和新的 `b` 对不上，前缀到此为止。第二趟 Map 里还有 `a` 和 `b`。新的第一个是 `b`，查表命中，type 也相同，复用 `b` 的 DOM。新的第二个是 `a`，同样复用。谁需要 `Placement`，看它的旧位置是不是落到了 `lastPlacedIndex` 右边。Didact 没有这第二趟，只按下标比 type，于是会把两个节点都当成变了，DOM 全部拆掉再建。\n\n官方有 key 时，这次更新主要是移动。没有 key 时，下标 0 的 type 若也不同，就更走拆建。所以 key 稳定，比「写了一个看起来唯一的字符串」更重要：中途插入或删除之后，后面的 key 不能跟着下标一起变。index 当 key 就会这样。\n\n**最容易记混：** key 相同只是「可以继续比 type」。type 不同仍然整棵拆掉。只写了 key、把 `div` 换成 `p`，DOM 不会留下来。\n\n## 中级\n\n你写的列表和条件渲染，最后都变成同级 Diff。`setState` 让函数再跑一遍，返回新的元素。调度器选中这一趟之后，`beginWork` 里调用 `reconcileChildFibers`。flags 打在 WIP 上，页面要等 commit 的 mutation 段才变，见 [07](./07-react-18-source.md)。\n\n```jsx\nfunction List({ items }) {\n  return (\n    <ul>\n      {items.map((item) => (\n        <li key={item.id}>{item.name}</li>\n      ))}\n    </ul>\n  )\n}\n```\n\n`items` 只是换了顺序时，同级是数组，走多节点。可以按这个顺序在脑子里走一遍：\n\n1. 第一趟从下标 0 比较。key 和 type 都能对上的前缀直接复用，`lastPlacedIndex` 记下已经放过的最右旧位置。\n2. 第一个对不上的地方停下来。剩下的旧 `li` 放进 Map，key 就是 `item.id`。\n3. 剩下的新项逐个查表。查到且仍是 `li`，复用原来的 DOM。需要往右挪的才标 `Placement`。\n4. Map 里最后没人认领的旧项标 `Deletion`，commit 时才从文档里拿掉。\n\n你在输入框里打字、列表没有整表闪一下，靠的就是第 3 步复用了 DOM。漏了 key，或者用了会变的 index，中间插入一项之后，后面的 `li` 会在 Map 里对错人，输入状态跟着错位。若某一项从 `<li>` 换成 `<div>`，type 不同，这一项的子树拆掉重建。\n\nFiber 上 current 是屏幕那排 `li`，WIP 是这次算出来的那排。`stateNode` 只有在复用成功时才指着原来的 DOM。flags 打在 WIP 上，页面要等 commit 的 mutation 段才变，见 [07](./07-react-18-source.md)。\n\n单节点的例子是：原来 `ul` 下面有三个 `li`，更新后 `ul` 下面只剩一个 `p`。新子节点是单个元素，走 `reconcileSingleElement`，不会进数组那两趟。三个 `li` 顺着 `sibling` 逐个看，key 和 type 都对不上这个 `p`，于是打删除。`p` 作为新节点插入。你看到整行列表换成一段文字，就是这条，而不是多节点的换序。\n\n`setState` 在这里的角色只是让函数再返回一棵新元素。调度器决定这一趟算不算。Fiber 的 current 仍是屏幕上那排 `li`，WIP 是这次要提交的 `p`。flags 打完，mutation 段才 `removeChild` 和 `appendChild`。渲染次数和 Lane 在 [10](./10-state-update.md)，这一篇只回答「哪些 DOM 可以留下来」。\n\n## 高级\n\n产出标记的两处细节，现在记不住也能写页面。你写列表时给稳定的 `key`、让同一位置的 `type` 保持稳定，行为就已经对了。\n\n第一，三种标记各写在哪。`Placement` 表示插入，移动也走它。`Update` 表示同一个节点改 props。`Deletion` 打在 current 那一侧，挂到父 fiber 的 `deletions` 上。commit 才 `appendChild` / `removeChild`。读源码时搜 `placeChild`（决定要不要 `Placement`）、`updateSlot` / `updateFromMap`（第二趟）。\n\n第二，mount 和 update 共用一套实现，差别是 `shouldTrackSideEffects`。`mountChildFibers` 在 current 为空时不打 `Placement`，避免首屏每个节点插入一次。`reconcileChildFibers` 在更新时才记录这些副作用。首屏仍能出现，是因为根上那一次插入把 complete 阶段拼好的离屏 DOM 放进容器。文件都在 `packages/react-reconciler/src/ReactChildFiber.js`。搜 `reconcileSingleElement`、`reconcileChildrenArray`、`placeChild`、`updateSlot`、`updateFromMap` 就能对上上面的两趟。\n\n现在记不住 `lastPlacedIndex` 的左右规则，也能写页面。列表给稳定 `key`，同一位置不要无故更换 `type`。移动和插入的具体标记，等页面上出现「不该卸载的状态被卸了」再回来查。\n\n首屏那一次插入发生在根上。子节点在 complete 阶段已经在内存里拼成离屏 DOM，commit 只把这棵子树挂进容器一次。所以打开页面时，不会看见每个 `li` 各自插入一次。\n\n## 看完你应该能\n\n- 用「只比同级、type 不同就拆子树、key 表示还是同一个」解释 Diff 为什么是 O(n)。\n- 说出单个元素走单节点，数组走两趟：先吃前缀，再查 Map。\n- 判断一个小例子能不能复用：先看 key，再看 type。\n- 说明没有稳定 key 时，列表中间插入会让后面的节点对错位。\n- 指出 Diff 只打标记，DOM 的插入和删除发生在 commit。\n',j="# 10. 状态更新\n\n对应 [卡颂第六章](https://react.iamkasong.com/) 实现篇「状态更新」。Didact 的 `setState` 是：把 action 推进数组，再从根排一次工作（[05](./05-function-components-and-hooks.md)）。官方把「一次更新」做成 Update 对象，接成链表或环，再按优先级决定这一轮算不算它。16 用 expirationTime，**≥18** 用 Lane。\n\n卡颂书里的入口还是 `ReactDOM.render` / `this.setState`。19 只保留 `createRoot().render`。class 的 `setState` 仍在，新代码走 Hooks。内部入队的方式还在。\n\n## 入门\n\n`setState` 像往信箱里塞一封信，不是当场把告示牌上的字刮掉重写。下一班邮差（下一次 render）才拆信，按信里的内容算出新的 state，再交给调和，最后在 commit 里改页面。\n\n你在 `setState` 下一行读到的，仍是这一次 render 的值。信还在箱子里。没有「立刻改 `this.state`」这条路。payload 要等下一轮 `processUpdateQueue` 才 fold 进 `memoizedState`。\n\n顺着箭头看，每一步对应你能观察到的一件事：\n\n1. 触发。`root.render`、`this.setState`、`useState` 的 dispatch，最后都变成「某个 fiber 上多了一条 Update」。\n2. 创建。对象上有 `payload`（新状态或函数）、`lane`（这一次有多急）、`next`（队列里的下一条）。\n3. 入队。class 接到 `fiber.updateQueue`，函数组件接到 `hook.queue`。入队本身不改屏幕。\n4. 登记根。`pendingLanes` 并上这条 lane，`ensureRootIsScheduled` 让调度器知道这棵树有活。\n5. 计算。render 里 class 走 `processUpdateQueue`，函数组件走 `updateReducer`。这时组件函数才看到新值。\n6. 提交。commit 改 DOM。你看见按钮文字变了，是这一步，不是第 1 步。\n\n```js\n// 触发（render / setState / dispatch）\n//   → 创建 Update { payload, lane, next }\n//   → 接到 fiber.updateQueue 或 hook.queue\n//   → 根 pendingLanes 并上这条 lane\n//   → ensureRootIsScheduled\n//   → render 时 processUpdateQueue / updateReducer\n//   → commit 才改 DOM\n```\n\n## 初级\n\n**第 1 步，看清 Update 上有什么。** class 组件在 `ReactFiberClassUpdateQueue.js`。概念上是：\n\n```js\nconst update = {\n  lane,\n  tag, // UpdateState / ReplaceState / ForceUpdate / CaptureUpdate\n  payload, // setState 的对象或函数；render 的元素\n  callback, // setState 的第二个参数\n  next: null,\n}\n```\n\n`fiber.updateQueue` 上是环形链表。`shared.pending` 指向最后一次入队的节点，它的 `next` 指向这一批的第一个。插到环上是 O(1)，不用走到链表尾巴。函数组件的 hook 上也有 `queue.pending`，同样是环。\n\n环在 render 时要剪开，否则会转个不停：\n\n1. 从 `pending` 找到这一批的头，把环拆成一条链。\n2. 按当前 `renderLanes` 过滤。lane 不在这趟里的 Update 留在 `baseQueue`。\n3. 命中的 payload 按顺序 fold 进 `memoizedState`。\n\n高优先级的点击可以先收完并 commit。过渡那几张单还在 `baseQueue` 里，并没有被扔掉。这就是「高优先级先生效，低优先级的 payload 稍后补算」。Didact 的数组做不到按车道跳过。\n\n`useState` 就是这样一个 `useReducer`：payload 是函数就 `payload(state)`，否则把它当作新的 state。class 的 `payload` 还可以是一部分 state。tag 用来区分 `UpdateState`、`ReplaceState`、`ForceUpdate`、`CaptureUpdate`。`callback` 是 `setState` 的第二个参数，在 commit 之后调用。\n\n**第 2 步，render 时把环剪开，再按这一趟的车道过滤。** 上面三步就是全部。Lane 不在这趟里的 Update 跳过，等这次高优先级 commit 完再算。\n\n**第 3 步，不同 API 进同一条流水线。** 差别只是入队点。\n\n| API | 入队点 | 备注 |\n| --- | --- | --- |\n| `root.render(element)` | HostRoot 的 `updateContainer` | 18+ 替代 `ReactDOM.render` |\n| `this.setState` / `this.forceUpdate` | class fiber 的 `enqueueUpdate` | payload 是部分 state 或函数 |\n| `useState` / `useReducer` 的 dispatch | `dispatchSetState` / `dispatchReducerAction` | 队列空且新值和当前值相同，可以不调度 |\n| 事件里多次 `setState` | 同一 Lane，合并成一次 render | 18 起 timeout / Promise 里也批；17 只有事件里批 |\n\n`dispatchSetState` 有一条 eager 路径：队列是空的，并且算出来的 `eagerState` 和当前 state 一样，就不再调度。`flushSync` 强制走同步 Lane，绕开批处理。\n\nrender 时的 fold 可以想成收银。这一趟 `renderLanes` 是「现在收哪些单」。单子上的 lane 不在这趟里，就留在 `baseQueue`，下次再收。在这趟里的，按队列顺序算进 `memoizedState`。高优先级的点击可以先收完并 commit，过渡那几张单还在箱子里，并没有被扔掉。\n\n**最容易记混：** 批处理合并的是「渲染次数」。同一次事件里写 `setN(n + 1)` 两次，两次闭包读到的都是这一次 render 的 `n`，不会变成加 2。要按上一张单的结果接着算，写成 `setN(c => c + 1)`，render 时才会沿队列 fold。`setState` 下一行立刻读 `n`，读到的仍是这一次渲染的值。\n\n## 中级\n\n点击按钮时，你看到的延迟和合并，都发生在入队和调度，不发生在 JSX 那一行。\n\n```jsx\nfunction Counter() {\n  const [n, setN] = useState(0)\n  return (\n    <button\n      onClick={() => {\n        setN((c) => c + 1)\n        setN((c) => c + 1)\n      }}\n    >\n      {n}\n    </button>\n  )\n}\n```\n\n两次 `setN` 都调用 `dispatchSetState`。它们带上同一条 Lane（这次点击多半是同步那一档），Update 接在 hook 的环上。`ensureRootIsScheduled` 发现根已经排过，调度器只醒来一次。render 时 `updateReducer` 把两条函数依次应用到 state 上，`n` 加 2。然后 `beginWork` 里的 `reconcileChildren` 拿新元素去做 Diff（[09](./09-diff.md)），按钮 type 没变，打更新标记。commit 才改按钮上的文字。\n\n`requestUpdateLane` 看当时的执行上下文：离散输入（click）走向高优先级或 Sync；包在 `startTransition` 里走 Transition Lane；普通 `setState` 走 Default Lane。对齐 [07](./07-react-18-source.md)。同一事件里 Lane 相同，所以只醒一次，这就是批。18 把批从「仅合成事件」扩到其它地方，内部仍是「同 Lane 的 Update 挂在同一条队列上」。\n\n若一个低优先级的渲染算到一半，用户又点击了，WIP 丢掉。点击这条先算、先 commit。低优先级那些 Update 还在 queue 里，高优先级 commit 之后再开一趟 render 把它们算完。等太久会过期，被抬到同步，防止永远轮不上。你感觉「过渡里的大更新让路给了点击，过一会儿大更新还是出现了」，就是这条。半成品 fiber 不会和点击结果拼在一起。\n\n和 Didact 比，差在队列和「算不算这一趟」：\n\n| Didact | 官方 |\n| --- | --- |\n| 模块级数组 `hook.queue` | fiber 或 hook 上的环 |\n| 每次 `setState` 从根把整棵树重做 | 有 Lane 才进这趟 `renderLanes`，bailout 可跳过子树 |\n| 中途又来更新就扔掉 WIP 从头来 | 同优先级合并；高优先级打断后，低优先级的 Update 仍在队列里 |\n| 教学里主要是函数形式的 action | class 还有 replace、以及 Error Boundary 用的捕获更新 |\n\n`root.render(element)` 走的是 HostRoot 的 `updateContainer`，payload 是那棵新元素，不是组件里的 `useState`。它和按钮的 `setN` 最后都变成「根被调度」。区别是入队点：一个在根上，一个在 hook 的 `queue.pending` 上。\n\n## 高级\n\n两件读 19 源码和查 bug 时才需要的细节。现在记不住也能写页面。函数形式的 `setState`、别在渲染期间乱改外部变量，日常就够。\n\n第一，书和现在的入口名字不一样。卡颂演示的是 `ReactDOM.render` 触发的 HostRoot 更新，以及 class `setState` 的函数。读 19 时去搜 `updateContainer`、`dispatchSetState`、`enqueueConcurrentHookUpdate`。class 的 `processUpdateQueue` 还在；函数组件的平行逻辑在 `updateReducer`。别把 `legacyRenderSubtreeIntoContainer` 当成主路径。\n\n第二，开发环境 Strict Mode 会把某些 render 跑两遍，用来模拟打断之后重做。updater 函数可能执行两次，它必须是纯的。`setCount(c => c + 1)` 可以。`setCount(c => { window.x++; return c + 1 })` 会把外部变量改乱。你在控制台看到数字加了两次、外部计数却跳了四下，先检查函数里有没有副作用，再去怀疑队列丢了更新。\n\n`flushSync` 会强制走同步 Lane，把这一次从批处理里摘出来。能不用就不用。它存在，是因为有的测量必须在浏览器绘制前看到 DOM。日常点击不需要它。\n\n现在记不住 `baseQueue` 和 `shared.pending` 的环怎么接，也能写页面。你记住三句：更新是入队；函数形式按顺序 fold；同一条 Lane 里多次 `setState` 合成一次渲染。\n\n把这一章和 Diff 接起来就是整条更新。Update 算出新的元素树，`beginWork` 里调和子节点，Diff 打 flags，commit 改 DOM。中间任何一次「屏幕还是旧的」，都说明还停在入队或 render，还没进 commit。\n\n你在组件里可以这样自查。\n\n下一行读到旧值：更新还在队列里。同一次点击写了两次函数形式的 `setState`，屏幕只跳一次、数字加二：两条 Update 进了同一条 Lane，render 时按顺序 fold。过渡里的大列表先让路给点击、过一会儿又出现：低优先级的 Update 还在队列里，高优先级 commit 之后补算。\n\n这三句对上的分别是入队、同一条 Lane 上的批处理、以及高优先级打断后的补算。\n\n写页面时先用这三句解释现象，再决定要不要打开 `ReactFiberHooks.js`。调度器和 Diff 的细节在第 7 篇和第 9 篇，这一篇只负责「更新怎么进队列、什么时候被算进去」。\n\n## 看完你应该能\n\n- 把 `setState` 说成「入队，下次 render 再算」，并解释下一行为什么还是旧值。\n- 说出 Update 上有 payload 和 lane，队列是一个环，render 时按这一趟的 Lane 过滤。\n- 区分同一批里的 `setN(n + 1)` 和 `setN(c => c + 1)`：前者读的是这一次渲染的 `n`。\n- 说明多次 `setState` 进同一条 Lane 时，调度器只渲染一次。\n- 讲清高优先级会丢掉算到一半的树，低优先级的更新还在队列里，稍后补算。\n",M="# React 源码\n\n这不是用法教程。用法在 [reactjs](../reactjs/README.md)。你已经会写组件。这套笔记只回答：你写下的 JSX、`setState`、列表，在源码里被哪一段接住。\n\n读法是自顶向下，再落到代码：\n\n1. **理念**（为什么要可中断）：CPU 掉帧 + IO 延迟 → 时间切片 / Suspense\n2. **迷你实现**（怎么跑通）：[Didact](https://pomb.us/build-your-own-react/)\n3. **真实架构**（官方怎么拆）：[《React技术揭秘》](https://react.iamkasong.com/) 的 Scheduler / Reconciler / Renderer\n4. **当前主线**：facebook/react **19.2**（Lane、`use`、RSC、Activity）\n\n卡颂那本书写到 **v17.0.0-alpha**（站点说明），Concurrent 后半（打断、batchedUpdates、Suspense）当时标的是未完成。理念、Fiber、「递/归」、commit 三子阶段、Diff、Update、Hooks 链表到今天仍然适用；入口 API、`effectTag` → `flags`、expirationTime → Lane、19 的 Flight 要以本笔记 6–8 章为准。\n\n本仓库前端是 **React 19.2**。读源码以 [github.com/facebook/react](https://github.com/facebook/react) 的 `main` / `19.2.x` 为准。\n\n建议：1（理念+地图）→ Didact 2–5 → 6 对照官方 → 9 Diff / 10 Update → 7–8。已经会 Fiber 的人可以从 [01](./01-version-timeline.md) 跳到 6，再补 9、10。\n\n| 顺序 | 文档 | 内容 | 版本基线 |\n| --- | --- | --- | --- |\n| 1 | [架构时间线](./01-version-timeline.md) | 理念、15/16 分层、Stack → Fiber → Lane → RSC | 查阅 |\n| 2 | [`createElement` 与递归 `render`](./02-createElement-and-render.md) | JSX、元素对象、第一次画到 DOM | 对应 **≤15** 心智 |\n| 3 | [可中断循环与 Fiber](./03-concurrent-and-fibers.md) | 工作单元；Fiber 三层含义 | Fiber **≥16.0** |\n| 4 | [Render / Commit 与调和](./04-commit-and-reconciliation.md) | 双缓冲、「递/归」、`effectList` | **≥16.0** |\n| 5 | [函数组件与 `useState`](./05-function-components-and-hooks.md) | dispatcher、hooks 链表 | **≥16.8** |\n| 6 | [Didact 对照真实源码](./06-map-to-real-source.md) | `beginWork` / `completeWork` 落点 | 16.8–17 |\n| 7 | [React 18：Lane 与并发](./07-react-18-source.md) | Scheduler、Lane、commit 三子阶段 | **≥18.0** |\n| 8 | [React 19 / 19.2](./08-react-19-source.md) | `use`、RSC、Actions、Activity | **19.0 / 19.2** |\n| 9 | [Diff 算法](./09-diff.md) | 三条限制、单节点 / 多节点 | **≥16.0** |\n| 10 | [状态更新](./10-state-update.md) | Update 链表、`setState`、优先级 | **≥16**；Lane **≥18** |\n\n文中版本标记与用法笔记相同：\n\n- **≥16.8**：该版本起源码里就有这条路径\n- **仅 16.x / 17 书中写法**：后来被 Lane / flags 替换，读卡颂或老 tag 才看得到原字段名\n- 迷你实现里的名字（`parent`、`effectTag`、`requestIdleCallback`）会标明真实源码里的对应物\n\n[《React技术揭秘》](https://react.iamkasong.com/) 按理念篇 / 架构篇 / 实现篇排。本笔记不另起一套目录，把对应关系钉在这里：\n\n| 卡颂 | 本笔记 |\n| --- | --- |\n| 理念：CPU / IO、时间切片 | [01](./01-version-timeline.md) |\n| 老架构（15 两层）/ 新架构（16 三层） | [01](./01-version-timeline.md) |\n| Fiber 心智、实现、工作原理 | [03](./03-concurrent-and-fibers.md)、[04](./04-commit-and-reconciliation.md) |\n| 文件结构、JSX、调试 | [01](./01-version-timeline.md)、[02](./02-createElement-and-render.md) |\n| render：`beginWork` / `completeWork` | [04](./04-commit-and-reconciliation.md)、[06](./06-map-to-real-source.md) |\n| commit：before mutation / mutation / layout | [07](./07-react-18-source.md) |\n| Diff：单节点 / 多节点 | [09](./09-diff.md) |\n| 状态更新、Update、优先级、`setState` | [10](./10-state-update.md) |\n| Hooks 理念、数据结构、`useState`/`useEffect` | [05](./05-function-components-and-hooks.md) |\n| Concurrent：Scheduler、Lane | [07](./07-react-18-source.md) |\n| （书未写完）打断、batchedUpdates、Suspense | [07](./07-react-18-source.md)、[08](./08-react-19-source.md) 的 `use` |\n\n## 入门\n\n把后厨想成一条传送带。你在前台只会点菜（写组件）。这套笔记看的是盘子经过哪几个窗口。入门只要看懂前两站，后面的窗口先记住名字。\n\n第 1 步，[架构时间线](./01-version-timeline.md)，只要懂两道瓶颈。CPU：大树一次算完，超过一帧大约 16.6ms，页面就掉帧。IO：数据还在路上，界面要么空白要么闪一下 loading。时间切片对付 CPU，Suspense 对付 IO。再记住一张对照：15 是调和和改 DOM 交替做；16 起先在内存里算完，再一次性改 DOM。\n\n第 2 步，[`createElement` 与递归 render](./02-createElement-and-render.md)，只要懂元素是一张普通纸条。JSX 编译成 `createElement`（17 起也可以是 `jsx()`）。纸条上主要是 `type` 和 `props`。第一次 `render` 按这张纸条递归建 DOM，建完一个就挂上页面。树一大，主线程要等递归结束才能响应点击。这就是 15 的卡顿从哪来。\n\n这一层先别追 Lane、Hooks 链表、Diff 的第二趟。你能指着 `<h1>Hello</h1>` 说出「这是 `{ type, props }`，然后同步递归画到页面上」，入门就完成了。\n\n停下来的标准可以再具体一点。\n\n第 1 篇读完，你应能填这三格：15 的引擎叫 Stack Reconciler；16 把栈帧换成 Fiber；并发的默认入口是 18 的 `createRoot`。第 1 篇里的文件职责表，这一步只当目录。卡颂的理念篇对这一篇，架构篇对后面的 Fiber。\n\n第 2 篇读完，你应能把一行 JSX 说成对象，并说出第一次画上页面的顺序：建节点、抄属性、递归子节点、`appendChild`。\n\n```jsx\nconst element = <h1 title=\"foo\">Hello</h1>\n```\n\n```js\n{ type: 'h1', props: { title: 'foo', children: 'Hello' } }\n```\n\n树一大，这次递归不返回，点击就没机会插进来。这就是为什么后面要有 Fiber。做到这里就翻第 3 篇。\n\n版本标记按两种来认。**≥16.8** 表示这条路径从该版本起就在。「仅 16.x / 17 书中写法」表示字段名后来换成了 Lane 或 `flags`，读卡颂或老 tag 才对得上原名。\n\n迷你实现里的 `parent`、`effectTag`、`requestIdleCallback`，后文会标明源码里的对应物。教学名字和源码名字不要提前混背，读到那一篇再对。\n\n## 初级\n\n初级对应迷你实现的中段：把递归拆开，并且让函数组件能记住状态。看 [03](./03-concurrent-and-fibers.md)、[04](./04-commit-and-reconciliation.md)、[05](./05-function-components-and-hooks.md) 时，每篇只抓下面这一句。\n\n第 3 步只要懂工作单元。Fiber 是堆上的一个节点，用 `child`、`sibling`、`return` 串成树。循环每次处理一个节点，做完可以问调度器要不要让出主线程。Didact 用 `requestIdleCallback` 演示让出；官方用独立的 `scheduler` 包，概念相同。\n\n第 4 步只要懂两个阶段。Render 只在内存里建下一棵树，可以停。Commit 才改 DOM，不停。屏幕上那棵叫 current，正在算的叫 workInProgress，成对的节点用 `alternate` 互指。你点击之后数字没在 `setState` 那一行变，是因为改 DOM 发生在 commit。\n\n第 5 步只要懂函数组件没有自己的 DOM。`type` 是函数时，children 来自「把函数执行一遍」。`useState` 的数据挂在这个 fiber 上，靠调用顺序和第几次对上号。条件里多写一个 Hook，顺序就错了。\n\n```jsx\nfunction Counter() {\n  const [n, setN] = useState(0)\n  return <button onClick={() => setN(n + 1)}>{n}</button>\n}\n```\n\n读到这里，你只要能把这段分成三句：按钮是 host 节点；`n` 住在 Counter 的 fiber 上；点击会排一次新的 render，commit 时才改按钮文字。\n\n这三句分别交给三篇，不要揉成一篇背。\n\n第 3 篇你要能画出 `child` / `sibling` / `return`。按钮在 Counter 下面，所以 Counter 的 `child` 指向按钮那条 fiber。第 4 篇你要能说出「新数字先写在内存里的标记上，commit 才写进按钮」。第 5 篇你要能说出「下一次 render 靠调用顺序找到同一个 hook」。`if` 里多写一个 `useState`，顺序就对不上，旧的 `n` 会安到别的挂钩上。\n\n## 中级\n\n中级是把迷你名字对上官方文件，并看清你写的列表和 `setState` 后来怎么变成 DOM 操作。顺序是 [06](./06-map-to-real-source.md) → [09](./09-diff.md) → [10](./10-state-update.md)。\n\n第 6 步只要懂调用栈怎么对。开发构建里，你的函数组件出现在 `performUnitOfWork` → `beginWork` → `updateFunctionComponent` → `renderWithHooks` 下面。Didact 的 `parent` 在源码里叫 `return`，`dom` 叫 `stateNode`，`effectTag` 叫 `flags`。向下调和、向上创建 DOM，官方拆成 `beginWork` 和 `completeWork`。你在按钮上打断点，只要能在调用栈里认出这几个名字，这篇就读完了。\n\n第 9 步只要懂 Diff 的三条限制：只比同级；`type` 不同就整棵子树换掉；`key` 用来声明「还是同一个」。没有 key 时，列表换位常常被当成「这个位置的类型变了」。中间插入一行、后面的输入框状态错位，先回到这三条，先别去翻完整的 `reconcileChildFibers`。\n\n第 10 步只要懂更新是入队。`setState` 造一个 Update，挂到队列上，再让根被调度。下一轮 render 才把 payload 算进 state。同一轮事件里的多次 `setState` 会合成一次渲染。高优先级来了，当前算到一半的树丢掉重来，低优先级的更新还在队列里，稍后补算。你在 `setState` 下一行打印，仍是这一次 render 的值，因为信还在队列里。\n\n串起来是七句，每句对应上面某一篇：\n\n1. 元素就是 `{ type, props }`。JSX 编译成 `createElement`，或 17 起的 `jsx()`。\n2. Fiber 把递归调用栈摊成链表，才能暂停。节点同时是架构、静态数据、工作单元。\n3. Render 可打断，只在内存里打标。Commit 不可打断，这时才改 DOM。\n4. 函数组件没有 DOM。hooks 挂在 fiber 的链表上，靠调用顺序对齐。\n5. 真实 React 用 Lane 位掩码和调度器。教学里的 `requestIdleCallback` 只是「可以让出」的演示。\n6. Diff 只比同级，靠 `key` 和 `type` 决定能不能复用 DOM。\n7. 19 在同一套 Fiber 上加了 Thenable（`use`）、Flight（RSC）、表单 Action、Activity。\n\n## 高级\n\n高级两篇是 18 和 19，看 [07](./07-react-18-source.md) 和 [08](./08-react-19-source.md)。现在记不住也能写页面。你平时的 `useState`、props、列表，前面六篇加上 9、10 已经够用。\n\n第 7 步只要懂入口和两套「谁先做」。并发的稳定入口是 `createRoot`。16 虽然已有 Fiber，`ReactDOM.render` 仍会把树同步走完。调度器按大约 5ms 的时间片让出主线程，内部用 `MessageChannel`。Lane 是另一套号码：31 位掩码，点击和 `startTransition` 可以同时挂在树上。Commit 再拆成 before mutation、mutation、layout、passive。所以 `useLayoutEffect` 赶在绘制前，`useEffect` 不挡首屏。你写页面时只要记得这两个 effect 的时机，位运算可以以后再看。\n\n第 8 步只要懂「加在同一条路上」。19 没有换 Fiber。`use` 在 render 里读 Promise，没准备好就走和 Suspense 同一条抛出路径。RSC 的 Flight 传的是序列化元素树。Actions 把异步提交收成 transition。19.2 的 `<Activity>` 隐藏子树时留下 state 和 DOM，但会卸掉 effect。卡颂书里标成未完成的打断、batchedUpdates、Suspense，分别落在第 7 篇和第 8 篇的 `use`。\n\n`apps/*` 跑的是浏览器 CSR + Vite，走 `react-dom/client` 的 `createRoot`。页面不会碰到 RSC / Flight。第 8 章仍然写 RSC，是为了读官方仓库和 Next 时对得上号。你在本仓库里搜 `'use server'` 不该有结果；要对 Flight，去官方的 `react-server` / `react-client`。\n\n## 看完你应该能\n\n- 按上面的表排出阅读顺序，并说出每一篇只要弄懂的那一句。\n- 用自己的话讲清：元素是 `{ type, props }`，Fiber 让渲染可以暂停，Commit 才改页面。\n- 指出卡颂哪一块对应本笔记的哪一篇，以及书里没写完的并发后半在 7、8 章。\n- 说明本仓库是 19.2 的浏览器渲染，源码主线仍是 18 的 Lane 和调度器，RSC 要另看第 8 章。\n",N="# 1. React 版本时间线与特性对照\n\nReact 的大版本，不是每年换一个新框架。今天每天用的很多 API，是在 **16.x 的小版本**里加上的。Hooks 是 16.8，不是 17。\n\n下面的表留着查。先看版本号、年份和「一句话」。写到某个 API，再对那一行。补丁号（如 19.2.7）一般是安全和回归修复，不引入新写法。本仓库在用 **19.2**。\n\n### 大版本一览\n\n| 版本 | 稳定发布时间 | 一句话 |\n| --- | --- | --- |\n| 0.14 | 2015 | `react` 与 `react-dom` 拆包；函数组件出现 |\n| 15 | 2016-04 | 主要是堆栈调和器上的改进，API 变化不大 |\n| **16.0** | 2017-09 | **Fiber** 重写；Fragments、Error Boundary、Portal、自定义 DOM 属性 |\n| 16.3 | 2018-03 | 新 Context、`createRef`、`forwardRef`、新生命周期 |\n| 16.6 | 2018-10 | `memo`、`lazy`、`Suspense`（代码分割）、`contextType` |\n| **16.8** | 2019-02 | **Hooks 稳定** |\n| 16.9 | 2019-08 | `UNSAFE_` 前缀；`<Profiler>` |\n| **17.0** | 2020-10 | 「无新特性」大版本；事件委托改挂到根节点；为渐进升级铺路 |\n| 17 + 新 JSX 运行时 | 2020-10 配套 | 不必 `import React from 'react'` 才能写 JSX |\n| **18.0** | 2022-03 | **并发渲染**、`createRoot`、自动批处理、若干新 Hook |\n| 18.3 | 2024 | 为升 19 打的弃用警告 |\n| **19.0** | 2024-12 | Actions、`use`、RSC 稳定、ref 作 prop、文档 metadata |\n| 19.1 | 2025-03 | 稳定补强 |\n| **19.2** | 2025-10 | `Activity`、`useEffectEvent`、Performance Tracks；本仓库在用 |\n\n### 组件模型\n\n| 知识点 | 版本 | 说明 |\n| --- | --- | --- |\n| 函数组件（无 state） | **≥0.14** | 当时叫 stateless function |\n| 类组件 `React.Component` | **≥0.13 / 0.14** | ES6 class；15/16 仍是主流写法 |\n| 类组件 `PureComponent` | **≥15.3** | 浅比较 props/state |\n| Hooks 函数组件可以有状态 | **≥16.8** | 今日默认写法 |\n| `memo` | **≥16.6** | 函数组件浅比较，对标 PureComponent |\n\n### JSX 与渲染入口\n\n| 知识点 | 版本 | 说明 |\n| --- | --- | --- |\n| JSX | 一开始 | 需 Babel/TS 编译 |\n| `React.createElement` | 一开始 | JSX 的编译目标（经典运行时） |\n| 新 JSX 运行时 `jsx()` | **≥17** | `jsx: react-jsx`；不必为了 JSX 引入 `React` |\n| `ReactDOM.render` | 经典 | **18 弃用，19 移除** |\n| `createRoot` / `root.render` | **≥18.0** | 并发特性的入口 |\n| `hydrate` | SSR 经典 | **18 起改用 `hydrateRoot`** |\n\n### 状态与副作用\n\n| 知识点 | 版本 |\n| --- | --- |\n| `this.state` / `setState`（class） | 早期 |\n| `useState` `useEffect` `useContext` `useRef` `useReducer` `useMemo` `useCallback` `useLayoutEffect` `useImperativeHandle` `useDebugValue` | **≥16.8** |\n| `useId` `useTransition` `useDeferredValue` `useSyncExternalStore` `useInsertionEffect` | **≥18.0** |\n| `use` `useOptimistic` `useActionState` `useFormStatus` | **≥19.0** |\n| `useEffectEvent` | **≥19.2** |\n\n### 数据流与组合\n\n| 知识点 | 版本 |\n| --- | --- |\n| props / children / 单向数据流 | 一开始 |\n| 旧 Context（`getChildContext`） | 早期；**19 移除** |\n| 新 Context（`createContext`） | **≥16.3** |\n| `contextType`（class 订阅单个 context） | **≥16.6** |\n| `createRef` | **≥16.3**（取代字符串 ref、callback ref 仍可用） |\n| `forwardRef` | **≥16.3**；**19 起多数场景不必再用**（ref 是普通 prop） |\n| Portal | **≥16.0** |\n| Fragments `<>` | **16.0** 长语法；**16.2** 短语法 |\n| Error Boundary | **≥16.0**（只有 class；函数组件至今无官方等价物，常用包模拟） |\n\n### 并发、懒加载、服务端\n\n| 知识点 | 版本 |\n| --- | --- |\n| Fiber 架构 | **16.0** |\n| `React.lazy` + `Suspense` 切代码 | **≥16.6** |\n| `Suspense` 等数据（非官方框架里能力有限） | **18** 部分；**19** 与 RSC/`use` 更完整 |\n| Concurrent rendering / `startTransition` | **≥18.0** |\n| Automatic batching 在异步里也批 | **≥18.0** |\n| React Server Components | 18 实验；**19.0 稳定**（通常靠 Next 等框架，不单用 CRA） |\n| Form Actions / `<form action={fn}>` | **≥19.0** |\n| `<Activity>` | **≥19.2** |\n| React Compiler 1.0 | **2025-10**（编译器，不是 React 运行时大版本） |\n\n### 明确废弃 / 移除（读老代码时用）\n\n| API | 废弃 | 移除 | 替代 |\n| --- | --- | --- | --- |\n| `ReactDOM.render` / `unmountComponentAtNode` | 18 | **19** | `createRoot` / `root.unmount` |\n| 字符串 ref `ref=\"foo\"` | 很早 | **19** | `useRef` / `createRef` |\n| 旧 Context API | 16.3 起不推荐 | **19** | `createContext` |\n| `componentWillMount` 等未加 `UNSAFE_` 的名 | **16.9** 弃用 | 后续逐步 | `componentDidMount` 或 Hooks |\n| `UNSAFE_componentWillMount` 等 | 16.9 起带前缀 | 仍能见到 | 迁到新生命周期或函数组件 |\n| `defaultProps` 在函数组件上 | 19 更强调参数默认值 | 函数组件上弱化 | `function C({ n = 1 })` |\n| `PropTypes` 内置 | 15.5 拆到 `prop-types` | — | TypeScript |\n| `mixins` | 早期 | 实质死亡 | HOC / Hooks / 组合 |\n| `findDOMNode` | 不推荐已久 | 尽量不用 | ref |\n| `react-test-renderer` 若干旧 API | 随 19 | 看 changelog | `@testing-library/react` |\n\n## 入门\n\n你现在只要记住两格：**16.8（2019-02）Hooks**，**19.2（2025-10）本仓库**。新代码用函数组件。\n\n```tsx\nfunction Hello() {\n  return <p>Hello</p>;\n}\n```\n\n在 19.2 里这样写就能渲染一段文字。函数组件从 0.14（2015）就有，你不用先背那一年。\n\n可以先不管：Fiber、15 的堆栈调和器、`UNSAFE_`、RSC、编译器。那些行先留在表里。\n\n## 初级\n\n每天对表，只做一件事：这个 API 从哪一版开始，我这套 19.2 能不能用。\n\n```tsx\nimport { useState } from 'react';\n\nfunction Counter() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN((v) => v + 1)}>{n}</button>;\n}\n```\n\n点一下，数字加 1。`useState` 在「状态与副作用」表里是 **≥16.8**。19.2 直接用。\n\n```tsx\nimport { createRoot } from 'react-dom/client';\n\ncreateRoot(document.getElementById('root')!).render(<App />);\n```\n\n页面挂到 `#root`。入口表写着 `createRoot` 是 **≥18.0（2022-03）**。19 也用它。`ReactDOM.render` 在 19 已删除。\n\n```tsx\nfunction Field({ ref, ...rest }: { ref?: React.Ref<HTMLInputElement> }) {\n  return <input ref={ref} {...rest} />;\n}\n```\n\n父组件能拿到 input。`forwardRef` 那一行写着：16.3 起要包一层，**19 起 ref 可以当普通 prop**。\n\n最常见的错：把 Hooks 当成 17 或 18 才有。16.8 就能用 state。没有的是 18 的并发渲染，不是 `useState`。\n\n## 中级\n\n写页面时，表用来挡老文章，不用来给每一行 `useState` 盖章。\n\n```tsx\nfunction SearchBox() {\n  const [q, setQ] = useState('');\n  return <input value={q} onChange={(e) => setQ(e.target.value)} />;\n}\n```\n\n输入框跟着打字变。`useState` 和受控 input 都是 16.8 就有的写法，在 19.2 里直接用。\n\n什么时候翻表：片段里出现 `ReactDOM.render`、字符串 `ref=\"foo\"`、`componentWillMount`、`getChildContext`，或者 `'use server'`。先对「废弃」表和「服务端」表，再决定能不能抄。\n\n什么时候别翻：项目已经是 19.2，你写的是 `useState` / `useEffect` / 列表 `key`。补丁号也不改这些写法。\n\n另外记三条，避免对错列：\n\n1. **16.8 不等于必须升到 17。** 卡在 16.14 的 Hooks 项目能跑，只是没有并发渲染。\n2. **18 的并发是可中断的渲染，不是多线程。** 仍在 JS 单线程里排优先级。细节在第 7 章。\n3. **19 的 Server Components 不是 `useEffect` 里 fetch 的简写。** 服务端组件不能用 state 和 effect。本仓库是 Vite SPA + qiankun，**没有 RSC**。\n\n## 高级\n\n废弃表是给维护老代码用的。新页面先别背。\n\n```tsx\nimport { createRoot } from 'react-dom/client';\n\nconst root = createRoot(document.getElementById('root')!);\nroot.render(<App />);\n```\n\n这是 `ReactDOM.render` 的替代。18 弃用，19 移除。卸掉用 `root.unmount()`。\n\n```tsx\nconst Theme = createContext('light');\n```\n\n这是 16.3 的新 Context。旧的 `getChildContext` 在 19 已移除，看到不要抄。`mixins` 那一行也一样：早就不该学，逻辑用 Hook 组合。\n\n18.3（2024）没有新模型，主要是升 19 之前的弃用警告。例如函数组件上的 `defaultProps`，改成参数默认值 `function C({ n = 1 })`。\n\n现在业务代码里碰不到这些旧 API 的话，废弃表放着就行。报错里出现被删的名字，再回来对「移除」那一列。\n\n## 看完你应该能\n\n- 在大版本表里指出 Hooks（16.8 / 2019-02）、并发（18.0 / 2022-03）、Actions（19.0 / 2024-12）\n- 看到 `ReactDOM.render` 时换成 `createRoot`\n- 分清「16.8 就有 Hooks」和「17 才不必为了 JSX 引入 React」\n- 知道本仓库是 19.2，而且没有 RSC\n- 在废弃表里查到字符串 ref、旧 Context、`UNSAFE_` 的替代\n",P='# 2. 核心思想与 JSX\n\n**版本基线：** JSX、组件、props 从一开始就有。函数组件 **≥0.14**。带 state 的函数组件要 **≥16.8**。Fiber **≥16.0（2017-09）**。新 JSX 运行时 **≥17**。\n\nReact 是描述界面的库，不是带路由和请求的整套框架。那些在第 9 章。\n\n## 入门\n\n你要做的事：数据是这样时，界面就长那样。数据变了，组件函数再跑一遍，React 去改 DOM。你不用自己 `querySelector` 再改文字。\n\n同一组 props 和 state，画出来应该一样。发请求、改 `document.title` 放到后面的 effect。别在函数体里随便做。\n\n数据用 props 往下传。子组件要改它，就调用父组件传来的函数。这叫单向数据流。\n\n```tsx\nfunction Hello({ name }: { name: string }) {\n  return <p>你好，{name}</p>;\n}\n```\n\n写成 `<Hello name="Ada" />` 时，页面上是「你好，Ada」。\n\n组件名必须大写开头。写成 `hello`，React 会把它当成 HTML 标签。\n\n可以先不管：Fiber、`key` 的调和细节、`memo`、Strict Mode 为什么让 effect 跑两遍。\n\n## 初级\n\n每天写 JSX，记住它是 JavaScript 表达式，不是 HTML 字符串。\n\n```tsx\nfunction SaveButton({ busy, onSave }: { busy: boolean; onSave: () => void }) {\n  return (\n    <button type="button" className="ok" disabled={busy} onClick={onSave}>\n      {busy ? \'保存中\' : \'保存\'}\n    </button>\n  );\n}\n```\n\n`busy` 为真时，按钮灰掉，文字是「保存中」。点下去会调用 `onSave`。\n\n属性用小驼峰：`className`、`htmlFor`、`onClick`。样式是对象：`style={{ marginTop: 8 }}`，数字一般按像素。\n\n```tsx\nfunction Panel({ title, children }: { title: string; children?: React.ReactNode }) {\n  return (\n    <section>\n      <h2>{title}</h2>\n      {children}\n    </section>\n  );\n}\n```\n\n`<Panel title="简介"><p>正文</p></Panel>` 会画出标题和那段正文。`children` 就是标签中间的内容，也是一个 prop。\n\n```tsx\nfunction Notice({ count }: { count: number }) {\n  return count > 0 ? <p>{count} 条</p> : <p>没有通知</p>;\n}\n```\n\n`count` 是 0 时，页面上是「没有通知」，不会冒出一个数字 0。\n\n```tsx\nfunction Pair() {\n  return (\n    <>\n      <span>左</span>\n      <span>右</span>\n    </>\n  );\n}\n```\n\n页面上是两个 span，外面没有多包一层 div。`<>` 是 **≥16.2** 的 Fragment。**≥16.0** 的长写法是 `<React.Fragment>`。短写法不能加 `key`。\n\n最常见的错：`{count && <List />}`。`count` 为 0 时，`0 && …` 的结果是 `0`，React 会把 0 画出来。空与不空用三元，或写成 `count > 0 && <List />`。\n\n`{}` 里的 `false`、`null`、`undefined`、`true` 不会画出来。`0` 会。\n\n## 中级\n\n拼一页时，先写一个接收数据的父组件。它决定登录与否、有没有空状态，再把一块块交给子组件。\n\n```tsx\nfunction Home({ user, notices }: { user: { name: string } | null; notices: { id: string; title: string }[] }) {\n  if (!user) return <p>请先登录</p>;\n  return (\n    <section>\n      <h1>{user.name}</h1>\n      {notices.length === 0\n        ? <p>没有通知</p>\n        : notices.map((n) => <p key={n.id}>{n.title}</p>)}\n    </section>\n  );\n}\n```\n\n没登录只看到「请先登录」。登录后标题是名字。没有通知就显示空状态，有通知就逐条列出。`key` 用每条自己的 `id`。\n\n什么时候用：这一块有自己的标题、数据和「没有内容」时的样子。列表会插入、删除、排序时，`key` 必须稳定。用下标的话，某一行的输入会串到另一行。\n\n什么时候别用：把每个单词都拆成组件，读的时候要跳很多层。props 在子组件里只读，不要改它。只有一个子节点时，`children` 不是数组。\n\n默认值写在参数上：`function Avatar({ size = 40 }: { size?: number })`。**≥19** 更推荐这样，少用函数组件的 `defaultProps`。\n\n要往下传剩余属性时：`<button type="button" {...rest} />`。写在后面的同名属性会盖住前面的。\n\n## 高级\n\n有两件事后才会在意。现在写得出界面，就可以先不深究。\n\n换一块 UI、又想清空它里面的 state 时，改 `key`：\n\n```tsx\nfunction Tabs({ tab }: { tab: string }) {\n  return <Editor key={tab} />;\n}\n```\n\n`tab` 一变，Editor 里没提交的输入会被清掉。React 拆掉旧实例，再挂一个新的。effect 也会重跑。\n\n`key` 只需要在同一层兄弟里稳定、唯一。不要用会变的下标，除非列表只追加、不重排。用下标时，排序会让某一行的输入串到另一行。\n\n第二件是渲染被拆开以后的行为。一次更新大致是：某处 `setState` 或父组件重渲染；组件函数再跑，得到新元素树；React 在同一层按 `type` 和 `key` 比较；提交时改 DOM，并处理 ref 和 effect。\n\n**15** 这一趟必须跑完。**16.0 Fiber** 起可以拆成小段。**18** 可以丢掉没画完的渲染，先处理点击。源码在 [react-source](../react-source/README.md)，现在不读也行。\n\n元素是描述，大概是 `{ type, props, key, ref }`。`type` 是 `\'div\'` 时对应 DOM。`type` 是函数时，React 调用它。函数组件没有一直活着的 `this`，state 在 Hook 上。\n\n开发时若包了 `StrictMode`（**≥16.3**，**18+** 加了这次检查），React 会故意挂载、卸掉、再挂载，用来暴露没写清理的 effect。\n\n```tsx\n<StrictMode>\n  <App />\n</StrictMode>\n```\n\n开发时，App 里的 effect 会先跑、清掉、再跑一遍。生产包不会这么做。本仓库用 Vite，开发时看到 effect 跑两遍是预期。现在不必为了它改业务逻辑。\n\nJSX 编译也分两段。经典配置 `"jsx": "react"` 会变成 `React.createElement`，文件里要能访问 `React`。**≥17** 的 `"jsx": "react-jsx"` 从 `react/jsx-runtime` 引入。本仓库 `packages/ts-config` 用的是后者，所以可以不写 `import React from \'react\'`。真正用到的 Hook 仍要自己 import。\n\n别在渲染过程里 `document.querySelector` 去改 DOM。要读节点，用 ref，放在 effect 里。\n\n## 看完你应该能\n\n- 写一个大写开头的函数组件，用 props 显示文字\n- 写出带 `className`、三元表达式和 `children` 的 JSX\n- 用 `count > 0 ? … : …` 避开页面上多余的 0\n- 给列表项加上稳定的 `key`，而不是下标\n- 用 `key={tab}` 让一块子界面连同内部输入一起重置\n',F="# 3. 交互：状态、事件、列表、表单\n\n**版本基线：** 事件和 `setState` 很早就有。下面按 **≥16.8** 的函数组件来写。**17** 起，事件委托挂在根容器上，不再挂在 `document`。微前端里多个 React 实例因此不容易抢同一个 `document`。本仓库的 qiankun 会碰到这件事。\n\n## 入门\n\n`props` 是父组件给的。组件自己要记住的东西放 state：输入框里的字、弹窗开没开、请求结果。\n\n改 state 会排队重渲染。组件函数再跑一遍，界面用新的值画出来。\n\n```tsx\nimport { useState } from 'react';\n\nfunction Counter() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN((v) => v + 1)}>{n}</button>;\n}\n```\n\n点按钮，数字加 1。\n\n`useState(0)` 里的 `0` 只在第一次挂载时用。后面的渲染不会再用它当当前值。贵的初始计算写成 `useState(() => compute())`，函数只跑一次。\n\n新 state 和旧值用 `Object.is` 比下来一样时，React 可以跳过这次重渲染。\n\n可以先不管：批处理、`flushSync`、过期请求、19 的 form Action。\n\n## 初级\n\n每天就这几样：按上次的值更新、受控输入、列表、不要多存一份算得出来的数据。\n\n```tsx\nfunction Counter() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN((v) => v + 1)}>{n}</button>;\n}\n```\n\n连点也不会丢次数。`setN(n + 1)` 用的是这一轮函数里的 `n`，同一次点击里连续写两次，可能还是旧数字。\n\n```tsx\nfunction Search() {\n  const [q, setQ] = useState('');\n  return <input value={q} onChange={(e) => setQ(e.target.value)} />;\n}\n```\n\n打一个字，框里就是这个字，`q` 也是这个字。值在 React 里，后面好做校验、清空、禁用提交。\n\n```tsx\nfunction UserList({ users }: { users: { id: string; name: string }[] }) {\n  return (\n    <ul>\n      {users.map((u) => (\n        <li key={u.id}>{u.name}</li>\n      ))}\n    </ul>\n  );\n}\n```\n\n每个用户一行。过滤先 `filter` 再 `map`。不要在 `map` 里 `splice` 原数组。\n\n```tsx\nfunction Name({ first, last }: { first: string; last: string }) {\n  const fullName = `${first} ${last}`;\n  return <p>{fullName}</p>;\n}\n```\n\n传入名和姓，段落是拼好的全名。全名能算出来，就不要再 `useState` 一份，也不要在 `useEffect` 里 `setFullName`。\n\n事件名是 `on` 加小驼峰：`onClick`、`onChange`。传入函数，不要传入调用结果。捕获阶段用 `onClickCapture`。要取消链接或表单的默认跳转，在处理函数里调用 `e.preventDefault()`，然后再 `save()`。`e` 是 React 的合成事件。**≥17** 不再回收事件对象，异步里读 `e.target` 是安全的。16 及以前才需要 `e.persist()`。\n\n最常见的错：改数组或对象时直接 `list.push(item)`。React 看到的还是原来那份引用，列表不更新。要复制一份再改：`setList([...list, item])`。\n\n对象也一样，改副本，不要改原来的字段。\n\n常见控件：文本和 textarea 用 `value` + `onChange`。checkbox 和 radio 用 `checked`。`select` 用 `value`。文件框让 DOM 自己存，用 ref 读，见高级里的边界。`value` 和 `defaultValue` 不要挂在同一个控件上。\n\n## 中级\n\n两个子块要看同一份数据时，把 state 放到最近的共同父组件。父组件用 props 传下去，用回调接上来。这就是状态提升。\n\n```tsx\nfunction Page() {\n  const [first, setFirst] = useState('Ada');\n  const [last, setLast] = useState('Lovelace');\n  const fullName = `${first} ${last}`;\n  return (\n    <>\n      <input value={first} onChange={(e) => setFirst(e.target.value)} />\n      <input value={last} onChange={(e) => setLast(e.target.value)} />\n      <p>{fullName}</p>\n    </>\n  );\n}\n```\n\n改任意一个框，下面的全名马上变。全名没有第二份 state。\n\n什么时候用：兄弟组件要同步，例如一个输入、一处预览。跨很多层再考虑第 6 章的 Context，或第 9 章的状态库。\n\n什么时候别用：数据只在一个组件里用，就留在那里。也别用 effect 把 `fullName` 再写进 state，那会多一次渲染，还容易短暂对不上。\n\n同一轮点击里多次 `setState`，React 会并成一次渲染。点一次保存，名称和状态一起变，通常只画一轮。**16** 在 React 事件里就会合并。**≥18** 在 `setTimeout`、Promise、原生监听里也会合并，见第 7 章。\n\n## 高级\n\n请求和「非受控」控件，等页面真的要接接口、接文件时再写。现在可以先不背。\n\n`id` 变得很快时，先发出的请求可能后返回。要丢掉过期结果：\n\n```tsx\nuseEffect(() => {\n  let cancelled = false;\n  fetchUser(id).then((u) => {\n    if (!cancelled) setUser(u);\n  });\n  return () => {\n    cancelled = true;\n  };\n}, [id]);\n```\n\n快速换 `id` 时，旧用户不会盖住新用户。这是 **16.8** 的 `useEffect` 写法，不是 18 才有。也可以用 `AbortController`。\n\n文件选择活在 DOM 里，不适合每个瞬间都受控：\n\n```tsx\nfunction FilePicker() {\n  const ref = useRef<HTMLInputElement>(null);\n  return <input ref={ref} type=\"file\" />;\n}\n```\n\n选完文件后，用 `ref.current.files` 去读。`defaultValue` 只在第一次生效。\n\n非要在 `setState` 的下一行就读到新 DOM，才用 `flushSync`。它会打断并发，平时别用。输入非常卡、又确认是大列表时，再看第 7 章的 `useDeferredValue`（**≥18**）。\n\n**≥19** 可以把函数交给 `<form action={fn}>`。纯 SPA 仍可以用 `onSubmit`。本仓库的 Antd 表单继续用 `onSubmit` 就对，见第 8 章。\n\n扩展界面时用 `children`、具名属性，或把组件当 prop 传。自定义 Hook 抽逻辑（**≥16.8**）。不要用 class 继承去「扩展」一个按钮。HOC（`withRouter(Comp)`）是 16 时代留下的，现在多被 Hook 取代。\n\n## 看完你应该能\n\n- 用 `useState` 做计数器，并用函数式更新连点不丢\n- 写一个 `value` + `onChange` 的受控输入框\n- 用 `map` 渲染列表，并带上稳定 `key`\n- 把两份输入的 state 放在父组件，下面直接算出全名\n- 在 effect 里用 `cancelled` 丢掉过期的请求结果\n",I="# 4. Hooks 详解\n\n**版本：≥16.8.0（2019-02-06）稳定。** `react` 和 `react-dom` 都要 ≥16.8，否则运行时对不上。\n\nHooks 让函数组件拥有 state、订阅和 context。class 还在，新代码默认不写 class。\n\n## 入门\n\nHook 就是 `use` 开头的函数。React 按调用顺序，把 state 存在组件上。所以有两条规则：\n\n只在函数组件的顶层调用，或在自定义 Hook 的顶层调用。不要放进 `if`、循环、嵌套函数。条件调用会让下一次渲染和上一次对错位。\n\n不要在普通函数里调用。名字以 `use` 开头的函数，才能里面再调 Hook。\n\n```tsx\nimport { useState } from 'react';\n\nfunction Counter() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN((v) => v + 1)}>{n}</button>;\n}\n```\n\n点按钮，数字加 1。`n` 会留到下一次渲染。\n\n可以先不管：`useMemo`、`useTransition`、`useEffectEvent`、`use`。先把 `useState` 写对。\n\n本仓库用 Oxlint，能挡一部分 Hooks 规则。完整的 `rules-of-hooks` 和 `exhaustive-deps` 来自 `eslint-plugin-react-hooks`。\n\n## 初级\n\n每天真正会写的是 `useEffect`、`useRef`、`useContext`。依赖数组决定 effect 什么时候重跑。\n\n```tsx\nuseEffect(() => {\n  const id = setInterval(tick, 1000);\n  return () => clearInterval(id);\n}, []);\n```\n\n挂上之后每秒调用 `tick`。组件卸掉时定时器被清掉。清理函数也会在下一次 effect 重跑之前执行。\n\n```tsx\nfunction Box() {\n  const el = useRef<HTMLDivElement>(null);\n  const clicks = useRef(0);\n  return <div ref={el} onClick={() => { clicks.current += 1; }} />;\n}\n```\n\ndiv 挂到 `el.current`。点击次数写在 `clicks.current` 上，界面不会因此重画。`useRef` 的初值只记一次。你传一个函数，它不会帮你调用。\n\n```tsx\nconst ThemeContext = createContext<'light' | 'dark'>('light');\n\nfunction Title() {\n  const theme = useContext(ThemeContext);\n  return <h1 data-theme={theme}>标题</h1>;\n}\n```\n\n标题带上当前主题。没有 Provider 时，用的是 `'light'`。`createContext` 是 **≥16.3**，`useContext` 是 **≥16.8**。\n\n依赖数组：\n\n| 写法 | 什么时候跑 |\n| --- | --- |\n| 不写第二个参数 | 每次渲染之后。几乎总是错的 |\n| `[]` | 挂载后一次，卸掉时清理 |\n| `[a, b]` | `a` 或 `b` 变了才跑（`Object.is`） |\n\n最常见的错：`useEffect` 不写依赖数组。组件每渲染一次就再请求一次，停不下来。要「只在挂载后请求」就写 `[]`。要「`id` 变了再请求」就写 `[id]`。\n\n对象和函数每次渲染都是新引用。把它们放进依赖，effect 会每轮重跑。事件里才用到的值，不必塞进 effect。稳定函数用 `useCallback`，但没必要时别包。\n\n`useEffect` 在画完之后跑，适合订阅、请求、改标题。`useLayoutEffect` 在浏览器绘制前同步跑，适合量高度、避免闪一下。服务端没有布局，SSR 会警告，那种情况改回 `useEffect`。\n\n**开发 + Strict Mode（≥18）：** 挂载时 effect 会跑两次，用来检查你有没有清理。生产只跑一次。\n\n用户一点击就要请求时，把 `fetch` 放在 `onClick` 里。不要为了点击再写一个 effect。\n\n## 中级\n\n同一段「state + 订阅 + 清理」出现两次以上，抽成自定义 Hook。它复用逻辑，不复用那块 JSX。\n\n```tsx\nfunction useOnline() {\n  const [on, setOn] = useState(true);\n  useEffect(() => {\n    const go = () => setOn(true);\n    const off = () => setOn(false);\n    window.addEventListener('online', go);\n    window.addEventListener('offline', off);\n    return () => {\n      window.removeEventListener('online', go);\n      window.removeEventListener('offline', off);\n    };\n  }, []);\n  return on;\n}\n```\n\n断网时 `on` 变成 `false`，调用它的组件会重画。恢复在线再变回 `true`。\n\n什么时候用：两处都要知道在不在线，或都要订同一个外部源。相关字段很多、分支也多时，换成 `useReducer`。`dispatch` 的引用是稳定的，适合传到深层，常常不必再包 `useCallback`。惰性初值是 `useReducer(reducer, arg, init)`，同样 **≥16.8**。\n\n什么时候别用：只用一次的两三行 `useState`，留在组件里更好读。Hook 里也不要偷偷改 DOM 去「顺便」画界面。Provider 的 `value` 如果每次都是新对象，所有 `useContext` 的子组件都会重画。对象价值要稳定时再 `useMemo`。\n\n多个独立字段用多个 `useState`。必须一起变的快照，用一个对象 state。\n\n## 高级\n\n下面这些等卡顿、连接、或读到 18/19 文档时再写。现在用不上也没关系。\n\n输入要跟手、旁边有一块很重的列表时，用 **≥18.0** 的 `useTransition`。需要 `createRoot`，旧的 `ReactDOM.render` 拿不到完整能力。\n\n```tsx\nconst [isPending, startTransition] = useTransition();\n\nfunction onChange(e: React.ChangeEvent<HTMLInputElement>) {\n  setQuery(e.target.value);\n  startTransition(() => setListFilter(e.target.value));\n}\n```\n\n输入框马上变。列表过滤可以被打断，所以打字不容易卡死。`isPending` 为真时可以显示「筛选中」。也有不在组件里调用的 `startTransition(fn)`。\n\n效果相近的还有 `useDeferredValue(query)`：把滞后的值交给重子树。你要包的是某一次 setState，用 transition。你已经有紧急值，只想延迟传下去，用 deferred。\n\n第二件是 **≥19.2（2025-10）** 的 `useEffectEvent`。effect 里有个回调要读最新的 props，但这个回调变化不应该重新订阅：\n\n```tsx\nconst onConnected = useEffectEvent(() => {\n  showToast(`已连接（主题 ${theme}）`);\n});\n\nuseEffect(() => {\n  const conn = connect(roomId);\n  conn.on('open', () => onConnected());\n  return () => conn.disconnect();\n}, [roomId]);\n```\n\n`theme` 变了不会重新连接。`roomId` 变了会。不要把 `onConnected` 写进依赖。也不要拿它去关掉依赖检查。没有这种「连接一次、回调要最新」的代码，就先别用。\n\n其余 Hook，记住名字和版本即可：\n\n| Hook | 版本 | 你现在要不要写 |\n| --- | --- | --- |\n| `useMemo` / `useCallback` | ≥16.8 | 测过慢，或要稳住 `memo` 子组件的 props 时再写 |\n| `useImperativeHandle` | ≥16.8 | 父组件通过 ref 只调 `focus()` 这类方法。19 起 ref 见第 8 章 |\n| `useDebugValue` | ≥16.8 | 给 DevTools 看，业务很少写 |\n| `useId` | ≥18 | 无障碍 id。不要当列表 `key`。19.2 前缀是 `_r_` |\n| `useSyncExternalStore` | ≥18 | 状态库用来读到一致快照 |\n| `useInsertionEffect` | ≥18 | CSS-in-JS 插样式，业务别写 |\n| `use` / `useOptimistic` / `useActionState` / `useFormStatus` | ≥19 | 见第 8 章。`use` 可以写在 `if` 里 |\n\n`useMemo` 缓存计算结果。`useCallback(fn, deps)` 缓存函数引用。没测量就全包上，往往看不出差别。React Compiler（2025-10）会自动做一部分，但要接构建插件，不是升级 React 就有。\n\n和 class 的粗略对照，方便读老代码：\n\n| Class | 函数组件里 |\n| --- | --- |\n| `constructor` 里的 `this.state` | `useState` 的初值 |\n| `componentDidMount` | `useEffect(..., [])` |\n| `componentDidUpdate` | `useEffect(..., [deps])`，挂载后也会跑 |\n| `componentWillUnmount` | effect 的清理函数 |\n| `PureComponent` | `memo` 加稳定 props |\n| `componentDidCatch` | 没有 Hook，仍用 class，见第 5 章 |\n\n`componentDidUpdate` 不会在第一次挂载时跑。`useEffect` 会。迁移时要多看一眼。\n\n## 看完你应该能\n\n- 在组件顶层调用 `useState`，不把它放进 `if`\n- 写出带清理函数的 `useEffect`，并写对 `[]` 或 `[id]`\n- 用 `useRef` 记住 DOM 或一个不触发渲染的数字\n- 抽出一个像 `useOnline` 这样的自定义 Hook\n- 说出 `useTransition` 是 18、`useEffectEvent` 是 19.2，现在可以先不写\n",L="# 5. 类组件与生命周期\n\n**版本：** 类组件从 **0.13 / 0.14** 起就是当时的主流。**16.3（2018-03）** 换了一批生命周期。**16.8** 之后，新能力主要加在 Hooks 上。\n\n新页面用函数组件。这篇是为了读懂旧代码、旧的 Antd 示例，以及 Error Boundary。只有这一章的例子用 `class`。\n\n## 入门\n\n类组件是一个继承 `Component` 的类。`render` 返回界面。`this.props` 是外面传的。`this.state` 是自己记的。`setState` 之后会再 `render`。\n\n```tsx\nimport { Component } from 'react';\n\nclass Counter extends Component<{ title: string }, { n: number }> {\n  state = { n: 0 };\n  inc = () => this.setState((s) => ({ n: s.n + 1 }));\n  render() {\n    return (\n      <button type=\"button\" onClick={this.inc}>\n        {this.props.title}: {this.state.n}\n      </button>\n    );\n  }\n}\n```\n\n点按钮，标题旁边的数字加 1。\n\n`setState` 可以传对象，也可以传函数。传函数时，拿到的是已经排队的上一次 state。不要给 `this.state` 直接赋值。\n\n可以先不管：`getDerivedStateFromProps`、`UNSAFE_`、Error Boundary 怎么抓错误。新功能先写 Hook。\n\n## 初级\n\n读一个类时，按「挂上、更新、拿掉」三条线找。\n\n挂载：`constructor` → `static getDerivedStateFromProps`（**≥16.3**，更新时也会走）→ `render` → `componentDidMount`。\n\n更新：`getDerivedStateFromProps` → `shouldComponentUpdate` → `render` → `getSnapshotBeforeUpdate`（**≥16.3**，DOM 改之前）→ `componentDidUpdate(prevProps, prevState, snapshot)`。\n\n拿掉：`componentWillUnmount`。\n\n```tsx\ninc = () => this.setState((s) => ({ n: s.n + 1 }));\n```\n\n连点也不会丢次数。同一次事件里写 `this.setState({ n: this.state.n + 1 })`，可能还是旧的 `n`。`setState` 不会马上改好 `this.state`。\n\n```tsx\ncomponentDidMount() {\n  this.load(this.props.id);\n}\n```\n\n组件第一次出现在页面上之后再加载。不要在 `render` 里发请求。`render` 可能跑很多次。\n\n```tsx\ncomponentWillUnmount() {\n  if (this.timer) clearInterval(this.timer);\n}\n```\n\n组件被拿掉时清掉定时器。不清的话，卸掉以后还会 `setState`。\n\n```tsx\nconstructor(props: { title: string }) {\n  super(props);\n  this.state = { n: 0 };\n}\n```\n\n这和类字段 `state = { n: 0 }` 是同一件事，只在创建实例时记一次初值。`props` 要先交给 `super`。后面父组件传入的新 props 不会再跑构造函数。\n\n`render` 只根据 `this.props` 和 `this.state` 返回元素。不要在 `render` 里 `setState`，也不要发请求。一次更新里它可能跑多次，写了就会循环或重复请求。\n\n`id` 变了要重新加载时，用 `componentDidUpdate`。先拿 `prevProps.id` 和 `this.props.id` 比较，不一样再 `this.load`。它不会在第一次挂载时跑，所以初次加载仍放在 `componentDidMount`。\n\n最常见的错：把普通方法交给 `onClick`，运行时 `this` 是 `undefined`。用上面这种类字段箭头函数，或者在构造函数里 `bind`。JSX 里写 `onClick={() => this.inc()}` 也能绑上 `this`，但每次 `render` 都是一个新函数。\n\n`PureComponent`（**≥15.3**）会浅比较 props 和 state，相等就跳过更新。函数组件里对应的是 `memo`。\n\n## 中级\n\n真正还要写 class 的地方，主要是包住一块可能渲染出错的子树。函数组件到现在没有官方的 `componentDidCatch`。\n\n```tsx\nclass ErrorBoundary extends Component<{ children: React.ReactNode }, { err: Error | null }> {\n  state = { err: null as Error | null };\n  static getDerivedStateFromError(err: Error) {\n    return { err };\n  }\n  render() {\n    if (this.state.err) return <p>出错了</p>;\n    return this.props.children;\n  }\n}\n```\n\n子组件渲染抛错时，这里改成显示「出错了」，页面其他部分还在。`componentDidCatch(err, info)` 里可以 `console.error(err, info.componentStack)`，用来上报。\n\n什么时候用：一整块页面、一个远程模块、一块你不信任的子树。生产里也常用 `react-error-boundary`，里面仍是 class。\n\n什么时候别用：不要每个按钮包一层。它抓不到事件处理器、`setTimeout`、服务端渲染，也抓不到边界自己的渲染错误。点击里的异常用 `try/catch`。\n\n维护期碰到 class，用第 4 章的对照表翻译成 Hook 即可。不必先把文件全部改完再加功能。\n\n## 高级\n\n`Will` 系列会在 `render` 之前同步跑，容易和后来的异步渲染冲突。**16.9** 起改名为 `UNSAFE_*`。新文件不要写。19 的依赖里仍可能见到，不要复制。\n\n对应关系：\n\n- `componentWillMount`：放到 `constructor`、`componentDidMount`，或下面这个静态方法\n- `componentWillReceiveProps`：多半不该把 props 再存进 state\n- `componentWillUpdate`：改成 `getSnapshotBeforeUpdate` 或 `componentDidUpdate`\n\n`getDerivedStateFromProps` 是静态方法，没有 `this`。返回对象就合并进 state，返回 `null` 表示不改。它很容易变成「props 一份、state 又一份」。\n\nprops 变了要重置内部输入时，用 `key`：\n\n```tsx\nfunction Page({ docId }: { docId: string }) {\n  return <Editor key={docId} docId={docId} />;\n}\n```\n\n换一篇文档，Editor 内部的 state 会清空重来。现在多数页面用函数组件加 `key`，这个静态方法可以不写。\n\n第二件是更新前读布局。业务里很少见，看到再查即可。\n\n```tsx\ngetSnapshotBeforeUpdate() {\n  const el = this.listRef.current;\n  return el ? el.scrollHeight : null;\n}\n```\n\n浏览器改 DOM 之前，把列表高度交出去。`componentDidUpdate` 的第三个参数就是这个数。聊天记录想钉在底部时才会用。现在写函数组件的话，量高度放在 `useLayoutEffect` 里，这个方法可以不写。\n\n错误边界还有一条边界：子组件在渲染时抛错，它才接得住。你在 `onClick` 里抛错，它接不住，要自己 `try/catch`。异步回调、服务端渲染同样在它外面。\n\n## 看完你应该能\n\n- 读懂一个带 `render`、`this.props` 和 `setState` 的类组件\n- 指出请求放 `componentDidMount`，清理放 `componentWillUnmount`\n- 用类字段箭头函数避免 `this` 丢失\n- 写一个最小的 Error Boundary，包住一块子树\n- 用 `key={docId}` 重置子组件，而不是写 `getDerivedStateFromProps`\n",R=`# 6. 组合进阶：Context、ref、Portal、Suspense

这一章是把组件拼成真正界面时用的几样工具。新 Context **≥16.3**。\`useContext\`、\`useRef\` **≥16.8**。Portal **≥16.0**。\`memo\`、\`lazy\`、\`Suspense\` **≥16.6**。旧 Context（\`contextTypes\` / \`getChildContext\`）在 **19 移除**，不要学。

## 入门

props 要穿过很多层，只为了把「当前用户」或「主题」送到叶子上时，用 Context。上面提供一份值，下面谁要用谁自己读。

\`\`\`tsx
const UserContext = createContext('访客');

function App() {
  return (
    <UserContext.Provider value="Ada">
      <Avatar />
    </UserContext.Provider>
  );
}

function Avatar() {
  const name = useContext(UserContext);
  return <p>{name}</p>;
}
\`\`\`

Avatar 显示 Ada。中间不必再写 \`<Avatar name="Ada" />\`。

可以先不管：Portal、\`memo\`、\`Suspense\`、\`forwardRef\`、Profiler。字符串 ref 在 19 已删除，看到 \`ref="foo"\` 换成 \`useRef\`。

## 初级

每天会碰到的是：Context 的值从 state 来、用 ref 聚焦、弹层挂到 \`body\`、偶尔用 \`memo\` 跳过一行。

\`\`\`tsx
function App() {
  const [user, setUser] = useState({ name: 'Ada' });
  return (
    <UserContext.Provider value={user}>
      <Page />
    </UserContext.Provider>
  );
}
\`\`\`

\`user\` 换成另一份对象时，读了 Context 的组件会重画。还是同一份引用时，不会因为 Provider 的父组件随便渲染就全部重来。

\`\`\`tsx
function SearchBox() {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={ref} />
      <button type="button" onClick={() => ref.current?.focus()}>聚焦</button>
    </>
  );
}
\`\`\`

点「聚焦」，光标进入输入框。改 \`ref.current\` 不会触发渲染。

\`\`\`tsx
function Modal({ children }: { children: React.ReactNode }) {
  return createPortal(children, document.body);
}
\`\`\`

弹层的 DOM 在 \`body\` 下，父级 \`overflow: hidden\` 裁不到它。React 树仍算 Modal 的父组件，Context 和事件冒泡按 React 树走。本仓库 Antd Modal 底层就是 Portal。

\`\`\`tsx
const Row = memo(function Row({ name }: { name: string }) {
  return <li>{name}</li>;
});
\`\`\`

父组件重渲染时，\`name\` 没变，这一行可以跳过。\`memo\`（**≥16.6**）默认浅比较 props。

最常见的错：写成 \`<Provider value={{ user }}>\`。每次渲染都是新对象，消费者每次都重画。把 \`user\` 自己当 value，或把对象放进 \`useMemo\`。

父组件写 \`onClick={() => save(id)}\` 时，每次都是新函数，\`memo\` 会失效。可以把回调放进 \`useCallback\`，或让子组件自己去订数据。

类组件订 Context：\`static contextType = UserContext\`（**≥16.6**，只能订一份），或用 \`UserContext.Consumer\`。新代码用 \`useContext\`。

## 中级

一页里经常是：先看有没有登录用户，再打开一个挂到 \`body\` 的编辑层。

\`\`\`tsx
function Page() {
  const user = useContext(UserContext);
  const [open, setOpen] = useState(false);
  if (!user) return null;
  return (
    <>
      <p>{user.name}</p>
      <button type="button" onClick={() => setOpen(true)}>编辑</button>
      {open ? <Modal><Editor user={user} /></Modal> : null}
    </>
  );
}
\`\`\`

有用户时能看见名字。点「编辑」后，编辑层出现在 \`body\` 下，里面拿得到同一份 \`user\`。

什么时候用 Context：主题、当前用户、语言。本仓库 \`@packages/i18n\` 就是 Provider。弹层、菜单、浮层用 Portal，避免被卡片裁切。

什么时候别用：高频变化的输入、大列表的每一格。那种数据留在局部 state，或拆成更小的 Context。一个巨大 Context 的 value 一变，所有消费者都渲染。更频繁的外部数据，库作者会用 \`useSyncExternalStore\`（**≥18**），见第 4 章。

\`ref\` 曾经不能当普通 prop 传进函数组件。**≥16.3** 用 \`forwardRef\` 包一层。**≥19** 多数业务可以直接声明 \`ref\` 参数，见第 8 章。库若要同时支持 18，仍会写 \`forwardRef\`。

回调 ref \`ref={(node) => { ... }}\` 一直能用，动态列表里偶尔见到。\`createRef\` 给 class。\`flushSync\` 后再读 \`ref.current\` 可以量到刚更新的 DOM，少用。

## 高级

路由级拆包，和「这块 DOM 不是 React 画的」，都是后面才需要的。现在页面还小的话，可以先不写。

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

先看见「加载中」。Editor 的代码到了，再换成编辑器。\`lazy\` 只支持默认导出。没有 fallback 的 Suspense 会往上找，最外层没有就到根。

**16.6** 的 Suspense 用来等代码。自己 \`throw promise\` 去等数据，在 18 的客户端能跑，但没有缓存容易死循环。**19** 的 \`use(promise)\` 在有缓存时才会好好 suspend。本仓库更常见的是路由懒加载。

第二件是图表、地图这类库。留一个空 div，在 effect 里创建，清理时销毁：

\`\`\`tsx
useEffect(() => {
  const chart = new Chart(el.current!);
  return () => chart.dispose();
}, []);
\`\`\`

图画在 React 不再改的那块 DOM 里。卸掉组件时实例被清掉。这是逃生舱，不是每天的写法。

\`<Profiler id="Home" onRender={onRender}>\`（**≥16.9**）用来看这一块提交花了多久。平时别包在业务 JSX 上。Error Boundary 仍是 class，写法在第 5 章。

## 看完你应该能

- 用 \`createContext\` 和 \`useContext\` 把当前用户传到深层组件
- 避免给 Provider 每次传一个新对象
- 用 \`useRef\` 聚焦输入框
- 用 \`createPortal\` 把弹层挂到 \`document.body\`
- 用 \`lazy\` + \`Suspense\` 给一块重界面显示「加载中」
`,z=`# 7. React 18：并发渲染

**版本：≥18.0.0（2022-03-29）。** 本仓库已经是 19。18 的入口和「更新可以让一让」仍然是基础。

JS 还是单线程。并发的意思是：React 可以暂停、甚至丢掉一次没画完的渲染，先处理点击和输入，再回来画重的结果。

紧急更新要马上看见，例如输入框里的字。过渡更新用 \`startTransition\` 包起来，可以被打断。

## 入门

18 起，应用从 \`createRoot\` 挂上去。不换入口，\`useTransition\` 和自动批处理都不完整。19 已经删掉 \`ReactDOM.render\`。

\`\`\`tsx
import { createRoot } from 'react-dom/client';

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
\`\`\`

\`#root\` 里出现 App。卸掉调用 \`root.unmount()\`。

可以先不管：\`useTransition\`、\`useDeferredValue\`、流式 SSR、\`flushSync\`。普通页面用第 3 章的 \`useState\` 就够。

开发时 Strict Mode 会让 effect 多跑一轮，用来查没写清理。不要假设「挂载逻辑只会跑一次」。生产环境不会故意跑两遍。

## 初级

每天先记住批处理：同一轮里多次 setState，通常只渲染一次。18 把这件事扩大到了异步代码。

\`\`\`tsx
function onClick() {
  setA((x) => x + 1);
  setB((x) => x + 1);
}
\`\`\`

点一次，A 和 B 一起变，只画一轮。17 只在 React 的事件函数里合并。**18** 在 \`setTimeout\`、Promise、原生 \`addEventListener\` 里也合并。

\`\`\`tsx
setTimeout(() => {
  setA((x) => x + 1);
  setB((x) => x + 1);
}, 0);
\`\`\`

定时器到了也只画一轮。旧代码如果靠「\`setA\` 之后下一行 DOM 已经变了」来量高度，18 以后会量不到中间那一帧。

\`\`\`tsx
function onChange(e: React.ChangeEvent<HTMLInputElement>) {
  const next = e.target.value;
  setQuery(next);
  startTransition(() => setFilter(next));
}
\`\`\`

输入框马上变成 \`next\`。列表用的 \`filter\` 可以慢一点，打字不会被大列表堵住。\`startTransition\` 也可以在组件外调用。

\`\`\`tsx
function Search({ query }: { query: string }) {
  const deferred = useDeferredValue(query);
  return <HugeList query={deferred} />;
}
\`\`\`

框里用最新的 \`query\`。列表先用上一次的 \`deferred\`，空闲再跟上。

最常见的错：升级之后仍以为 \`setA\` 的下一行，DOM 已经变了。18 把更多路径并成一次渲染，中间那一帧不一定存在。真的要读到中间 DOM，才用 \`flushSync\`。平时别用。

旧代码若还写着 \`ReactDOM.render(<App />, el)\`，在 19 会直接失败。SSR 用 \`hydrateRoot\`，不要用 \`ReactDOM.hydrate\`。

## 中级

搜索页就是「紧急的输入」加「可以慢的列表」。分不清两种 API 时，用延迟值更直观。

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

打字立刻出现在输入框里。列表还在用旧关键字时，上面显示「筛选中」。

什么时候用：大列表、大树，而且输入必须跟手。你清楚「这一次 setState 可以慢」，用 \`startTransition\`。你已经有一份紧急 state，只想把滞后的值传给子树，用 \`useDeferredValue\`。

什么时候别用：普通表单、几十个节点。什么都不要包。并发也画不完一万行 DOM，那种要分页、虚拟列表，或第 6 章的 \`memo\`。

选择可以记成：

| 手段 | 场景 |
| --- | --- |
| 什么都不包 | 普通表单、少量 DOM |
| \`startTransition\` | 你知道这次 setState 可以慢一点 |
| \`useDeferredValue\` | 已有紧急 state，派生一份延迟值 |
| \`memo\` / 少画 DOM | 行数多到并发也忙不过来 |

## 高级

服务端把 HTML 吐出来再在浏览器接上事件，才用 \`hydrateRoot\`。本仓库是 Vite SPA，没有流式 SSR。这条现在用不上也没关系。

\`\`\`tsx
import { hydrateRoot } from 'react-dom/client';

hydrateRoot(document.getElementById('root')!, <App />);
\`\`\`

浏览器沿用已有的 HTML，并绑上点击。不要在纯客户端入口里换这个。

**≥18** 的 \`renderToPipeableStream\` 能把 HTML 一块块推出去，Suspense 的 fallback 先到浏览器。本仓库没有这条链路。自己在客户端 \`throw promise\` 等数据，缺少缓存时容易反复挂起。等数据的正式写法，更多在框架和 19 的 \`use\` 里，见第 8 章。

无障碍要一对稳定 id 时，用 \`useId\`。不要拿它当列表 \`key\`。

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

点 label 能聚焦到旁边的输入框。服务端和浏览器生成的 id 一致，不会对不上。**19.2** 起默认前缀是 \`_r_\`，方便拿去当 CSS 的 \`view-transition-name\`。普通表单还没碰到无障碍 id 时，可以先不写。

\`useSyncExternalStore\` 给 Redux 这类外部存储用，避免并发渲染读到撕开的两半状态。\`useInsertionEffect\` 给 CSS-in-JS 在 DOM 变更前插样式。这两个业务页面通常都不写。

**18.3（2024）** 没有新模型，主要是升 19 之前的弃用警告，例如函数组件上的 \`defaultProps\`。看到警告，去对 [版本时间线](./01-version-timeline.md) 的移除表。

## 看完你应该能

- 用 \`createRoot\` 挂上应用，并知道 19 不能再用 \`ReactDOM.render\`
- 在一次点击里连续 setState，预期只渲染一轮
- 用 \`useDeferredValue\` 让输入框先更新、大列表后跟上
- 说出普通表单不必包 \`startTransition\`
- 知道本仓库没有 \`hydrateRoot\` 和流式 SSR，可以先不写
`,B="# 8. React 19 与 19.2\n\n**19.0 稳定：2024-12。19.2：2025-10-01。** 本仓库 `apps/*` 依赖 `react@^19.2`。\n\n19 接在 18 的并发上面，把表单提交、乐观更新、服务端组件、资源加载收进核心。很多能力在 Next.js 这类框架里最完整。纯 Vite SPA 只用其中一部分。\n\n## 入门\n\n19 起，`ref` 是函数组件的普通 prop。为了转给内部的 input，多数情况不必再包 `forwardRef`。`forwardRef` 还能用，主要给还要兼容 18 的库。类型要用 `@types/react` 19。\n\n```tsx\nfunction Input({ ref, ...rest }: React.ComponentProps<'input'>) {\n  return <input ref={ref} {...rest} />;\n}\n```\n\n父组件写 `<Input ref={elRef} />`，`elRef.current` 就是那个 input。\n\n可以先不管：`'use server'`、RSC、`Activity`、React Compiler。表单若已经用 Antd 的 `onSubmit`，继续用，不必改成 Action。\n\n## 初级\n\n每天可能见到的 19 写法有三样：把头信息写在组件里、客户端表单 Action、提交按钮读 pending。\n\n```tsx\nfunction Head({ title }: { title: string }) {\n  return <title>{title}</title>;\n}\n```\n\n浏览器标签上的文字变成 `title`。`meta`、`link` 也可以写在组件里，React 会提升到 `document.head`。本仓库的 SEO 更多走 `@packages/seo` 的 `applyDocumentSeo`，解决的是同一件事。\n\n```tsx\nfunction SaveForm() {\n  return (\n    <form action={async (formData) => {\n      await api.save(String(formData.get('name')));\n    }}>\n      <input name=\"name\" />\n      <button type=\"submit\">保存</button>\n    </form>\n  );\n}\n```\n\n提交后，React 知道这个异步函数还在跑。输入框的 `name` 会进 `formData`。这是 **≥19.0** 的 Form Actions。\n\n```tsx\nimport { useFormStatus } from 'react-dom';\n\nfunction SaveButton() {\n  const { pending } = useFormStatus();\n  return <button type=\"submit\">{pending ? '保存中' : '保存'}</button>;\n}\n```\n\n这个按钮必须渲染在那个 `<form>` 里面。提交过程中文字变成「保存中」。\n\n最常见的错：从 Next 的文章里抄上 `'use server'`。那一行表示函数在服务端跑。本仓库是 Vite + qiankun 的浏览器应用，没有这套运行时。纯客户端的 `action={async (formData) => { ... }}` 不要加那一行。\n\n`useOptimistic` 也是 19.0，用来先把结果画出来。日常表单先不必写，例子在本章高级。\n\n## 中级\n\n提交要同时拿到错误和 pending 时，用 `useActionState`（实验期叫过 `useFormState`）。\n\n```tsx\nfunction Editor() {\n  const [error, submit, pending] = useActionState(async (_prev, formData) => {\n    return save(String(formData.get('name')));\n  }, null);\n  return (\n    <form action={submit}>\n      <input name=\"name\" />\n      <button type=\"submit\" disabled={pending}>保存</button>\n      {error ? <p>{error}</p> : null}\n    </form>\n  );\n}\n```\n\n保存失败时，段落里出现 `save` 返回的错误。请求进行中，按钮是禁用的。\n\n什么时候用：你自己写原生 form，又想少管一套 loading。Action 会把异步函数当成更新来处理。\n\n什么时候别用：页面已经是 Antd 表单。继续 `onSubmit` 是对的。不要为了用新 API 把现有表单改掉。也不要在 SPA 里加 `'use server'`。\n\n`use(promise)` 或 `use(context)` 在渲染时读取。Promise 还没完成就会 suspend，上面要有 `Suspense`。它和普通 Hook 不同，可以写在 `if` 里。每次渲染都 `fetch()` 出一个新 Promise，会反复挂起，需要框架的 `cache()` 或你自己按 key 去重。客户端页面更常见的仍是 `useEffect` 或请求库。细节上的依赖规则见 [Hooks 详解](./04-hooks.md)。\n\n## 高级\n\nTab 切走还要记住输入，又不要后台定时器一直跑，用 **19.2** 的 `Activity`。现在没有这种 Tab，可以先不写。\n\n```tsx\nimport { Activity } from 'react';\n\nfunction Tabs({ tab }: { tab: string }) {\n  return (\n    <Activity mode={tab === 'a' ? 'visible' : 'hidden'}>\n      <PanelA />\n    </Activity>\n  );\n}\n```\n\n`hidden` 时界面是隐藏的，state 和 DOM 还在，effect 会清理，更新推迟到空闲。`visible` 时再显示，effect 重新挂上。条件卸载会丢掉输入。一直挂着又会让定时器在后台跑。`Activity` 卡在这两者中间。\n\n先把新的一行画出来、请求失败再收回，用 `useOptimistic`：\n\n```tsx\nconst [optimistic, addOptimistic] = useOptimistic(todos);\n\nfunction onAdd(text: string) {\n  addOptimistic([...optimistic, { text, pending: true }]);\n  startTransition(() => save(text));\n}\n```\n\n点添加后，列表马上多出一条待办。`save` 失败时，画面回到原来的 `todos`。没有这种「先显示成功」的按钮，可以先不写。\n\n另一件是 Server Components。**18 实验，19.0 稳定。** 组件默认在服务端跑完，把结果发到浏览器。服务端组件不能 `useState`、`useEffect`，也不能碰浏览器 API。它可以 `await` 数据库，密钥只留在服务端。要交互的那一块用 `'use client'` 标成客户端组件。\n\n本仓库是浏览器里的 Vite + qiankun，没有 RSC。不要在 `apps/main` 里写 `'use server'`。以后如果用 Next，再学这一层。\n\n从 18 升到 19，这些不删掉会直接挂：`ReactDOM.render`、字符串 ref、旧 Context。`propTypes` 改用 TypeScript。函数组件的 `defaultProps` 改成参数默认值。**19.1（2025-03）** 是稳定补强，没有另一套页面写法。\n\n19.2 其余增量，业务里多半先不用：`useEffectEvent`（第 4 章）、性能面板里的 React tracks、预渲染的 resume API、`useId` 的前缀 `_r_`。`preload`、`prefetchDNS` 给框架预加载字体和样式，单页先不必手写。\n\nReact Compiler 1.0 也在 **2025-10**，和 19.2 同一时期，但是构建插件，不是换了 React 就自动开启。它帮你少写 `useMemo` / `useCallback`。本仓库还没有把它当成默认必开项。\n\n你现在写页面，按这个顺序就够：函数组件和 16.8 的 Hooks，入口交给已经写好的 `createRoot`，需要转发 ref 时把它当 prop。大表格再加第 7 章的 transition。\n\n`use(promise)` 要和缓存一起用。每次渲染都 `fetch()` 出一个新 Promise，会反复 suspend。客户端页面继续用第 3 章的 effect，或 `@packages/openapi`。框架里的 `cache()` 再留给以后的 RSC。\n\n## 看完你应该能\n\n- 在函数组件参数里接收 `ref`，并转到内部 input\n- 写一个不带 `'use server'` 的客户端 `<form action={...}>`\n- 用 `useFormStatus` 或 `useActionState` 显示提交中和错误\n- 说出 Antd 表单继续用 `onSubmit` 是对的\n- 知道 `Activity` 和 RSC 是后面的题目，本仓库现在没有 RSC\n",V=`# 9. 生态与本仓库对照

React 本身不管路由、请求和打包。下面是写页面时要认识的周围工具，以及这个 monorepo 已经选好的答案。

## 入门

你写的是组件。Vite 负责开发时把文件送进浏览器，生产时再打包。本仓库根上是 **Vite 8**，加上 \`@vitejs/plugin-react\`。子应用还有 \`vite-plugin-qiankun\`。JSX 配置是 **\`react-jsx\`（≥17）**，所以组件文件可以不写 \`import React from 'react'\`。

\`\`\`tsx
export function ToolsPage() {
  return <h1>工具</h1>;
}
\`\`\`

路由指到它时，页面上就是这个标题。打包和挂载不用写在组件里面。

可以先不管：Redux、Next.js、RSC、enzyme、webpack。旧文章里的 \`react-scripts\` 已经冻结，本仓库不用 CRA。

## 初级

每天对得上的是三件事：路由用 v6/v7 的写法、数据先放组件自己的 state、按钮用本仓库的 Ant Design。

\`\`\`tsx
import { Route, Routes } from 'react-router-dom';

function AppRoutes() {
  return (
    <Routes>
      <Route path="/tools" element={<ToolsPage />} />
      <Route path="/tools/:id" element={<ToolDetail />} />
    </Routes>
  );
}
\`\`\`

打开 \`/tools\` 看到列表页。打开 \`/tools/12\` 看到详情页。不要背 v5 的 \`<Switch>\` 和 \`<Route exact>\`。

\`\`\`tsx
import { useParams } from 'react-router-dom';

function ToolDetail() {
  const { id } = useParams();
  return <p>当前编号 {id}</p>;
}
\`\`\`

地址里的 \`12\` 会显示成「当前编号 12」。跳转用 \`useNavigate\`，不要用 v5 的 \`withRouter\`。

\`\`\`tsx
import { Button } from 'antd';

function Save() {
  return <Button type="primary">保存</Button>;
}
\`\`\`

页面上是 Ant Design 的主按钮。本仓库是 **antd 6** 加 \`@ant-design/icons\`，peer 要求 React 19。它仍遵守 props 和 state，不是另一套框架。

\`\`\`tsx
function Go() {
  const nav = useNavigate();
  return <button type="button" onClick={() => nav('/tools')}>去工具</button>;
}
\`\`\`

点一下，地址变成工具列表。这是 v6/v7 的 \`useNavigate\`。不要再找 \`history.push\` 或 \`withRouter\`。

最常见的错：把接口结果放进 Redux 再读出来。本仓库业务页多数是局部 state，请求用 \`@packages/openapi\` 生成的 SDK。TanStack Query（React Query）管的是服务端缓存，不是用来代替输入框 state 的。

周围方案的年份，查的时候看这张表：

| 方案 | 大约何时 | 本仓库 |
| --- | --- | --- |
| webpack + CRA | 2016–2021 主流 | 不用，\`react-scripts\` 已冻结 |
| Vite | 2020 起 | 在用。开发走 ESM，生产打包 |
| react-router v6 | 2021-11 | \`<Routes>\`、嵌套、\`useNavigate\` |
| react-router v7 | 与 Remix 合并后的数据 API | \`react-router-dom@^7\`，当库来用 |
| Redux / Redux Toolkit | 2015 起；Toolkit **≥2019** 才是现代写法 | 业务页没上全局 Redux |
| Zustand / Jotai / Valtio | 2020 之后更轻的选择 | 现在不必先装 |
| \`useSyncExternalStore\` | **≥18** | 给外部 store 的作者用 |

## 中级

子应用里的一屏，通常是：路由已经选中这个组件，组件自己管输入，提交或 effect 里再请求。

\`\`\`tsx
function ToolsPage() {
  const [q, setQ] = useState('');
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <input value={q} onChange={(e) => setQ(e.target.value)} />
      <p>将按「{q}」查询</p>
    </form>
  );
}
\`\`\`

打字时，下面那句跟着变。真正发请求时记得处理取消和过期响应，见第 3 章。

什么时候用路由：换 URL 就要换一整屏，用 \`Routes\` / \`Route\` / \`useParams\`。嵌套页面就嵌套 \`Route\`。

什么时候别用路由：一个弹层、一个 Tab。用 state。弹层用 Antd Modal（里面是 Portal），不要自己 \`appendChild\`，除非你在接图表那种非 React 库。

什么时候用 Context：登录态和语言。去读 \`apps/login\` 的 \`I18nProvider\` 和 \`useT\`。

什么时候别上全局 store：列表还没卡。卡了先分页或 \`memo\`。TypeScript 直接写 \`function C(props: Props)\`。不必强求 \`React.FC\`。常用类型是 \`ReactNode\`、\`ComponentProps<'button'>\`、\`CSSProperties\`。\`@types/react\` 跟 19 走，\`ref\` 在 DOM 和自定义组件上更统一。

在本仓库里加第一页，可以按这个放：

1. 在 \`apps/utils\` 或任意子应用写一个函数组件，用 \`useState\` 管表单。
2. 用 \`useEffect\` 调一次 \`@packages/openapi\` 生成的接口，离开页面或关键字变了就 abort。
3. 用 \`react-router-dom\` 加一条嵌套路由。子路由画在父路由的 \`<Outlet />\` 里。
4. 读 \`apps/login\` 的 \`I18nProvider\` 和 \`useT\`，看 Context 怎么包一层。
5. 弹层用 Antd Modal。列表卡了再分页，不要先装 Redux。

## 高级

微前端和测试，做到那一步再查。现在只加一个页面的话，可以先不碰。

主应用按 URL 用 qiankun 挂载子应用。子应用内部再用自己的 Router。\`basename\` 要和 \`micro-apps.registry.json\` 里的路径前缀一致。

\`\`\`tsx
import { BrowserRouter } from 'react-router-dom';

function Root() {
  return (
    <BrowserRouter basename="/utils">
      <AppRoutes />
    </BrowserRouter>
  );
}
\`\`\`

子应用挂在 \`/utils\` 下时，里面的 \`/tools\` 实际地址是 \`/utils/tools\`。前缀不一致时，页面会空白或匹配不到路由。

测试按用户能看见的文字和点击来写，用 **React Testing Library**。不要新开 enzyme，它停在 class 和 16 那一代。Hooks 规则本仓库用 **Oxlint**。

Next.js 把路由、SSR、RSC 绑在一起，并绑死 React 版本。本仓库不是 Next。第 8 章的服务端组件不要抄进 \`apps/*\`。

Redux Toolkit 仍然是一套完整的全局状态方案。这里的页面用不上它也没关系。以后某个状态真的被几十个无关页面读写，再考虑它或更轻的库。

官方材料：

- 教程：[react.dev/learn](https://react.dev/learn)（按 19 写）
- API：[react.dev/reference/react](https://react.dev/reference/react)
- 升级 18：[react.dev/blog/2022/03/08/react-18-upgrade-guide](https://react.dev/blog/2022/03/08/react-18-upgrade-guide)
- 升级 19：[react.dev/blog/2024/04/25/react-19-upgrade-guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide)
- 回到本目录：[README](./README.md)

## 看完你应该能

- 在子应用里加一个带 \`useState\` 输入框的函数组件页面
- 用 \`Routes\`、\`Route\`、\`useParams\` 加一条 \`/tools/:id\`
- 说清本仓库是 Vite 8、React Router 7、antd 6、React 19
- 指出语言在 \`apps/login\` 的 \`I18nProvider\`，弹层用 Antd Modal
- 列出现在不必引入的东西：Redux、enzyme、Next、RSC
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

## 入门

这一步只要会三件事：函数组件、JSX、\`props\`。去读 [核心思想与 JSX](./02-core-ideas.md)。

组件是一个函数。参数是别人传进来的数据。返回值描述这一小块界面。

\`\`\`tsx
function Hello({ name }: { name: string }) {
  return <p>你好，{name}</p>;
}

export function App() {
  return <Hello name="Ada" />;
}
\`\`\`

页面上会画出「你好，Ada」。

可以先不管：Hooks 的依赖数组、类组件、并发渲染、服务端组件。时间线里的 0.14 和 Fiber 年份先别背，用到再查 [版本时间线](./01-version-timeline.md)。

## 初级

每天写页面，再加四样：\`useState\`、事件、列表 \`key\`、受控输入框。去读 [交互：状态、事件、列表、表单](./03-state-events-lists-forms.md)。\`useEffect\` 和 \`useRef\` 去读 [Hooks 详解](./04-hooks.md) 的前半。

\`\`\`tsx
import { useState } from 'react';

function Counter() {
  const [n, setN] = useState(0);
  return <button onClick={() => setN((v) => v + 1)}>{n}</button>;
}
\`\`\`

点按钮，数字加 1，字会跟着变。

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

每个用户占一行。\`key\` 用稳定的 \`id\`。

\`\`\`tsx
function Search() {
  const [q, setQ] = useState('');
  return <input value={q} onChange={(e) => setQ(e.target.value)} />;
}
\`\`\`

打一个字，输入框里就是这个字。值存在 \`q\` 里。

最常见的错：写成 \`onClick={save()}\`。括号会马上调用函数。要传函数本身：\`onClick={save}\`。

可以先不管：\`useMemo\`、\`useTransition\`、类组件生命周期。

## 中级

拼真正的页面时，共享数据放到最近的共同父组件。主题或当前用户用 Context。同一段订阅用自定义 Hook 抽走。去读 [Hooks 详解](./04-hooks.md) 后半，以及 [组合进阶](./06-composition-advanced.md)。一条路由怎么挂，看 [生态与本仓库](./09-ecosystem.md)。

\`\`\`tsx
function Page() {
  const [temp, setTemp] = useState(20);
  return (
    <>
      <Celsius value={temp} onChange={setTemp} />
      <Fahrenheit value={temp} onChange={setTemp} />
    </>
  );
}
\`\`\`

两边显示同一份温度。一边改，另一边跟着变。

什么时候用：两个组件要看同一份数据，或同一段「订阅 / 取消」要在多页复用。

什么时候别用：只有一个按钮的开关，留在那个组件里。也别为了「以后可能很大」先上 Redux。本仓库业务页多数是局部 state。

## 高级

这些等碰到再查。现在写普通页面可以不学完。

类组件和 Error Boundary 去读 [类组件与生命周期](./05-class-lifecycle.md)。入口 \`createRoot\`、自动批处理、Transition 去读 [React 18：并发渲染](./07-react-18-concurrent.md)。\`ref\` 当普通 prop、表单 Action、\`use\`、RSC、\`Activity\` 去读 [React 19](./08-react-19.md)。

\`\`\`tsx
import { createRoot } from 'react-dom/client';

createRoot(document.getElementById('root')!).render(<App />);
\`\`\`

应用挂到 \`#root\`。19 只认这个入口。本仓库的 Vite 模板已经接好，业务页通常不用自己写。

\`\`\`tsx
function Field({ ref, ...rest }: React.ComponentProps<'input'>) {
  return <input ref={ref} {...rest} />;
}
\`\`\`

父组件写 \`<Field ref={elRef} />\`，能拿到里面的 input。这是 19 的写法。

类组件、\`UNSAFE_*\`、字符串 ref、旧 Context 先别学。维护老代码时再翻第 5 章，以及第 1 章的废弃表。

## 看完你应该能

- 按上表从第 2 章读到第 4 章，写出带 props、state、列表和输入框的函数组件
- 说出 \`useState\` 从 16.8 就有，\`createRoot\` 从 18 开始
- 知道主题和当前用户去第 6 章看 Context
- 知道本仓库是 Vite SPA，第 8 章的 RSC 先不抄进业务代码
- 打开老代码时，知道去第 5 章对生命周期，而不是在新文件里写 class
`,U=`# 1. Rolldown 版本与工具链位置

Rolldown 用 Rust 实现 Rollup 那套打包模型。你在本仓库里碰到它，是因为 Vite 8 把生产和依赖预构建都交给了它。先看时间，再决定配置写哪。

| 时间 | 事件 |
| --- | --- |
| 2023–2024 | 公开开发，目标「Rust 实现的 Rollup」 |
| Vite 7 | 可选 \`rolldown-vite\` 预演 |
| **Vite 8（2026）** | **默认引擎**，不再默认调用 Rollup/esbuild |
| Rolldown **1.0** | 稳定期；独立 CLI 也能打库 |

同家族（Oxc 解析器）：

| 工具 | 角色 |
| --- | --- |
| Oxc | AST/解析/转译 |
| **Rolldown** | 打包 |
| Oxlint | lint |
| Oxfmt | format |
| Vite | 开发服务器 + 调用 Rolldown |
| tsdown | 库打包（生态方向，对标 tsup） |

## 入门

看表先停在 **Vite 8（2026）**。本仓库就是这一行：默认引擎，不再默认调用 Rollup 做生产打包，也不再默认用 esbuild 做依赖预构建和转译。2023–2024 那一行只说明它从哪来，不必按当年的实验配置写项目。

\`\`\`bash
vite --version
\`\`\`

打印 8.x 就对上表。开发服务器仍是 Vite，打包才是 Rolldown。

它存在，是因为三边各缺一块：Rollup 产物干净，但是 JS 实现，大项目慢；esbuild 快，插件模型不同，应用拆包没有 Rollup 熟；Rolldown 尽量保住 Rollup 插件生态，同时把速度做到 esbuild 这一量级，让 Vite 的开发和生产共用一套打包语义。

## 初级

每天改的是 Vite 配置，不是 Rolldown 的版本号。Vite 8 的字段：

\`\`\`ts
export default {
  build: {
    rolldownOptions: {
      output: { chunkFileNames: 'js/[name]-[hash].js' },
    },
  },
};
\`\`\`

chunk 文件名交给默认引擎。Vite 7 若要同样的行为，得另装表里的 \`rolldown-vite\`。已经是 8，就不要再装预演包。

\`\`\`ts
export default {
  optimizeDeps: { rolldownOptions: {} },
};
\`\`\`

预构建也走 Rolldown。缓存正常时，这个对象留空。

**最常见的错：** 看着 2023 年的文章，在 Vite 8 项目里写 \`build.rollupOptions\`。新代码写 \`rolldownOptions\`。旧键还会自动映射一阵，随后弃用。转换侧同样从 \`esbuild\` 迁到 \`oxc\`。

## 中级

做应用时，用家族表分清谁负责哪一步，避免装重复的工具。

- Oxc：解析和转译。Vite 8 转换走它。
- Rolldown：打包。\`vite build\` 和依赖预构建都调用它。
- Oxlint / Oxfmt：lint 和 format，不负责打页面。
- Vite：开发服务器，再去调用 Rolldown。
- tsdown：库打包方向，对标 tsup。本仓库没有把应用改成 tsdown。

什么时候按表改依赖：从 Vite 7 升到 8，要卸掉单独的 \`rolldown-vite\`，改用正式 \`vite\`。什么时候别动：应用已经是 Vite 8，lint 也正常。不要为了「全家桶」把业务构建改成直接调用 Oxlint 或 tsdown。

\`\`\`ts
export default {
  optimizeDeps: {
    rolldownOptions: {},
  },
};
\`\`\`

这是依赖预构建的出口。没有预构建报错就不要填选项。Rollup 4 的生产配置留在还没升级的旧项目里，不要和这段同时生效。

独立 CLI 到了 Rolldown 1.0 可以打库。本仓库应用不需要为了这一行去加 \`rolldown.config.js\`。

## 高级

实验能力和库打包 CLI 是后面才拆出来用的。应用侧等 Vite 文档把能力标成稳定再开。现在用不上也没关系。

官方和 Vite 8 的方向包括更灵活的 chunk、模块级持久缓存、Module Federation、full bundle mode（实验）。表里没有把它们写成已经默认开启。

\`\`\`js
export default {
  input: 'src/index.ts',
  output: { file: 'dist/index.js', format: 'esm' },
  external: ['react'],
};
\`\`\`

这是独立 \`rolldown.config.js\` 的形状，字段大体是 Rollup 的 \`input\`、\`output\`、\`external\`、\`plugins\`。应用继续把同样的意图写进 \`build.rolldownOptions\`。打库也可以仍用 Rollup 或 tsup，不必为了 1.0 立刻换命令。

## 看完你应该能

- 把本仓库 Vite 8 对上表里「默认引擎」那一行。
- 说出 Oxc 转译、Rolldown 打包、Vite 提供开发服务器。
- 在 Vite 8 里写 \`rolldownOptions\`，不再新装 \`rolldown-vite\`。
- 分清 tsdown 是库打包方向，本仓库应用没有改用它。
- 知道实验中的联邦和 full bundle mode 可以先不开。
`,W="# 2. 概念、配置、和 Vite 8\n\nRolldown 是 Rust 写的 Rollup 后继：插件钩子对齐 Rollup，速度接近 esbuild。在本仓库里，你通过 Vite 8 用到它。生产打包和 `node_modules` 的预构建都是这条链。转换是 Oxc，不是再默认走 esbuild。\n\n## 入门\n\n做 Vite 应用时用它，但日常不必执行 `npx rolldown`。打开 `vite.config.ts`，只写打包器那一段：\n\n```ts\nexport default {\n  build: {\n    rolldownOptions: {\n      output: {\n        manualChunks: {\n          'react-vendor': ['react', 'react-dom'],\n        },\n      },\n    },\n  },\n};\n```\n\n`vite build` 之后，React 进单独的块，业务代码和它分开缓存。\n\n对着 `dist` 可以核对三样东西：业务入口一个文件，`react-vendor` 另一个文件，懒加载页面再是单独的 chunk。hash 来自内容。只改业务组件时，vendor 文件名可以不变，用户就不用重新下载 React。\n\n开发时不要到 `dist` 里找这次改动。`vite` 仍按模块把源码交给浏览器。Rolldown 在开发期只做依赖预构建，结果在 `node_modules/.vite`。没换依赖就会复用。升级了 `react` 却还看到旧接口，清这个目录，不要先改 `manualChunks`。\n\n`manualChunks` 写包名，不写每个页面的路径。页面用动态 `import()` 就会自己拆出去。把所有页面都写进 `manualChunks`，缓存会碎，一次发版要下很多小文件。\n\n开发服务器仍然是 Vite：浏览器按 ESM 要源码，改组件走 HMR。Rolldown 在开发期负责把依赖预构建成少量 ESM，在生产期负责把应用打进 `dist/`。Vite 2 到 7 这两件事分别是 esbuild 和 Rollup。看到旧配置里的 `rollupOptions`，先确认 Vite 是不是 8。\n\n本仓库 `apps/main/vite.config.ts` 已经在用这种出口，拆包函数来自 `@packages/vite-build-utils` 的 `appManualChunks`。读那个文件时，你看到的对象或函数，就是在配 Rolldown。\n\n## 初级\n\n每天会改的是块名字、文件名、过期缓存。插件坏了再查兼容，不要先换打包器。\n\n**依赖拆块**\n\n```ts\noutput: {\n  manualChunks: { 'react-vendor': ['react', 'react-dom'] },\n}\n```\n\nReact 打进 `react-vendor`，业务包变小，React 可以长期缓存。\n\n**产物文件名**\n\n```ts\noutput: {\n  chunkFileNames: 'js/[name]-[hash].js',\n}\n```\n\nchunk 落在 `js/` 下，文件名带 hash。内容变了，浏览器才会重新下载。\n\n**预构建过期**\n\n```bash\nvite --force\n```\n\n升级依赖后页面还是旧模块时，用它丢掉 `node_modules/.vite` 里的预构建缓存再启动。\n\n**最常见的错：** 新代码仍写 `build.rollupOptions` 或 `optimizeDeps.esbuildOptions`。Vite 8 写 `build.rolldownOptions` 和 `optimizeDeps.rolldownOptions`。旧键会自动映射一段时间，并提示弃用。映射期能跑，不代表你该继续写旧键。\n\n多数 Rollup 插件的 `resolveId`、`load`、`transform` 还能用。插件如果依赖 Rollup 的内部对象或只存在于 JS 实现里的细节，会在 8 上失败。先对官方迁移表，不要先把 Vite 降回 7。\n\n`manualChunks` 可以是对象，也可以是函数。函数签名以当前安装的 `rolldown` / `vite` 类型为准。本仓库两种都有。类型报错时改到和类型一致，不要同时留两套互相覆盖的拆包。\n\n## 中级\n\n真正上线的应用，把文件名和拆包写在一处。15 行以内：\n\n```ts\nimport { defineConfig } from 'vite';\n\nexport default defineConfig({\n  build: {\n    rolldownOptions: {\n      output: {\n        manualChunks: {\n          'react-vendor': ['react', 'react-dom'],\n        },\n        chunkFileNames: 'js/[name]-[hash].js',\n      },\n    },\n  },\n});\n```\n\n- `rolldownOptions`：只覆盖打包器选项，开发服务器的端口和代理仍写在 `server`。\n- `manualChunks`：按包名把稳定的大依赖拆出去。\n- `chunkFileNames`：异步块和拆出来的块都用这个模板。入口文件名如果也要改，再用 `entryFileNames`，没有需求就别加。\n\n和另外两个打包器的位置：\n\n| | Rollup 4 | esbuild | Rolldown |\n| --- | --- | --- | --- |\n| 语言 | JS | Go | Rust |\n| 插件生态 | 最成熟（库） | 自己一套 | 走 Rollup 模型 |\n| Vite 里 | 7 及以前生产 | 7 及以前预构建+minify | **8 默认全程** |\n| 拆 chunk | 强 | 弱一些 | 对齐 Rollup 并增强 |\n\n什么时候用上面这份配置：Vite 8 应用的生产包太大，你要指定 React 单独成块，并统一 hash 文件名。什么时候别动：`apps/main/vite.config.ts` 已经通过 `appManualChunks` 拆过。再写一个 `manualChunks` 对象会盖掉工具函数。应用还小、网络里也没有一份特别大的 vendor 时，留空即可。打库不要为了这份应用配置去跑 Rolldown，库继续用 Rollup 或 tsup，除非你在做独立 CLI 实验。\n\n预构建没有报错时，不要写 `optimizeDeps.rolldownOptions`。minify 在 Vite 8 也落在这条链上，不要再按 Vite 7 的习惯指定 esbuild 压缩。\n\n## 高级\n\n脱离 Vite、单独打一个库时，才用 CLI。应用开发用不上也没关系。\n\n```js\nexport default {\n  input: 'src/index.ts',\n  output: { file: 'dist/index.js', format: 'esm' },\n  external: ['react'],\n  plugins: [],\n};\n```\n\n保存为 `rolldown.config.js` 后执行：\n\n```bash\nrolldown -c rolldown.config.js\n```\n\n`input`、`output`、`external`、`plugins` 大体抄 Rollup。`external` 让 React 留在包外面。这不是本仓库应用的构建命令，仓库里也没有要求你新增这个文件。\n\n后面才可能开的能力还有更灵活的 chunk、模块级持久缓存、Module Federation、full bundle mode。它们还在 Vite 文档稳定之前，应用里先别开。插件要自己写时，按 Rollup 的 `resolveId` / `load` / `transform` 写；Vite 独有的开发服务器中间件仍然放在 Vite 插件的 `configureServer`，不要指望 Rolldown 配置去挂端口。\n\n## 看完你应该能\n\n- 在 Vite 配置里用 `manualChunks` 把 React 拆成单独的块。\n- 用 `chunkFileNames` 给产物加上 hash 路径。\n- 依赖更新后执行 `vite --force`，清掉 `node_modules/.vite`。\n- 判断该改 `appManualChunks`，还是不要再写第二份 `manualChunks`。\n- 知道独立的 `rolldown -c` 是打库实验，当前应用可以不用。\n",G=`# Rolldown

**定位：** 用 Rust 写的打包器，插件 API 对齐 Rollup，速度接近 esbuild。VoidZero / Vite 团队主导。Vite 8 默认的生产打包和依赖预构建都是它。本仓库的 \`build.rolldownOptions\` 就是在配它。

Rolldown 是 Rollup 的后继。Vite 管应用开发服务器，并在 8 里调用 Rolldown。Webpack 是更早的应用打包器。Rollup 仍然用来打库。tsup 是包在 esbuild 和 Rollup 插件之上的库打包命令，不是 Rolldown 的外壳。

官方：[rolldown.rs](https://rolldown.rs/)

| | 文档 |
| --- | --- |
| 1 | [版本与关系](./01-version-timeline.md) |
| 2 | [概念、配置、和 Rollup/Vite](./02-concepts.md) |

## 入门

先读版本那篇。这一步只要会把「Vite 8」和「默认引擎是 Rolldown」对上，知道不必再装 \`rolldown-vite\`。

\`\`\`bash
vite --version
\`\`\`

看到 8.x，生产构建和依赖预构建就走 Rolldown。转换走同家族的 Oxc。

## 初级

再读概念篇的前半。这一步只要会在 Vite 配置里找到 \`build.rolldownOptions\`，并改文件名或一个简单的 \`manualChunks\`。日常不要执行 \`npx rolldown\`。

\`\`\`ts
build: {
  rolldownOptions: {
    output: { chunkFileNames: 'js/[name]-[hash].js' },
  },
}
\`\`\`

生产 chunk 的名字带 hash。内容变了，地址才变。

\`\`\`bash
vite --force
\`\`\`

依赖升级后页面仍是旧模块时，用它丢掉 \`node_modules/.vite\` 里的预构建。

**最常见的错：** 在 Vite 8 里继续写 \`build.rollupOptions\`。新代码写 \`rolldownOptions\`。

## 中级

概念篇的项目配置那一层，只要会判断拆包该写在应用里，还是已经交给 \`@packages/vite-build-utils\` 的 \`appManualChunks\`。本仓库 \`apps/main/vite.config.ts\` 用的是后者。

\`\`\`ts
manualChunks: { 'react-vendor': ['react', 'react-dom'] }
\`\`\`

React 单独成块。什么时候用：生产包里的 React 大到值得长期缓存。什么时候别动：已经有 \`appManualChunks\` 时，改那个函数，不要再写一份对象盖掉它。

## 高级

独立 CLI、\`rolldown.config.js\`、以及还在实验的 Module Federation，都是以后打库或做工具链时才看。应用开发继续改 Vite 配置。现在用不上也没关系。

\`\`\`bash
rolldown -c rolldown.config.js
\`\`\`

这会按一份类似 Rollup 的配置打库。本仓库应用不走这条命令。

## 看完你应该能

- 说明 Vite 8 的生产打包和依赖预构建是 Rolldown。
- 在 \`vite.config.ts\` 里写出 \`build.rolldownOptions\`，而不是新代码继续用 \`rollupOptions\`。
- 用 \`manualChunks\` 把 React 拆出去，或指出仓库已有的 \`appManualChunks\`。
- 清掉 \`node_modules/.vite\` 里过期的预构建缓存。
- 知道独立的 \`rolldown\` CLI 可以先不学。
`,K=`# 1. Rollup 版本时间线

Rollup 是打 ESM 库的打包器。Vite 5 起到 7，生产打包绑的是 Rollup 4。Vite 8 不再默认调用它，改走兼容这套 API 的 Rolldown。读配置先对版本。

| 版本 | 时间 | 一句话 |
| --- | --- | --- |
| 0.x | 2015 起 | Rich Harris（后来 Svelte） |
| **1.0** | 2018 | 稳定插件钩子 |
| **2.0** | 2020 | 破坏性：更严格的 treeshake、部分钩子调整 |
| **3.0** | 2022 | 打包器本体与 CLI 现代化 |
| **4.0** | 2023-10 | Node 18+、默认更好的 ESM、部分官方插件合并进核心 |

## 入门

先看 **4.0 / 2023-10**。新的库配置按这一行：Node 18 以上，ESM 是默认方向。0.x 是起源，1.0 才把插件钩子稳定下来。你写插件或读 Vite 插件时，钩子模型从 1.0 这条线延续到现在。

\`\`\`bash
node -v
\`\`\`

版本号大于等于 18，才能跑 Rollup 4，也才能跑绑了 Rollup 4 的 Vite 5。低于 18 时先升级 Node，而不是改 \`treeshake\`。

## 初级

每天看库的打包脚本，用版本判断 treeshake 有多严格。

\`\`\`js
export default {
  input: 'src/index.ts',
  output: { file: 'dist/index.js', format: 'esm' },
};
\`\`\`

这是 4.x 下一条 ESM 产物。Vite 5 到 7 的 \`vite build\` 内部就是在跑这一代 Rollup。本仓库是 Vite 8，应用配置写 \`build.rolldownOptions\`，不要再加这份文件来打页面。

\`\`\`js
external: ['react', 'react-dom']
\`\`\`

宿主依赖留在包外。4.0 没有改掉这条，升级版本也不要把 React 打进去。

**最常见的错：** 用 Rollup 2 的文章改 Rollup 4 的钩子。2.0 收紧了 treeshake，并调整了部分钩子。插件行为怪时，先看 \`rollup\` 版本是不是 4，再查 2.0 那一行的破坏性说明，不要先关掉 tree shaking。

## 中级

维护一个还在用 Rollup 的组件库时，把表和你还能见到它的地方对上。

- \`rollup.config.mjs\`：很多组件库用它打 \`dist/index.js\`，再配声明文件。
- tsup 内部：JS 转译用 esbuild，\`.d.ts\` 常用 rollup-plugin-dts。所以你没写 Rollup 配置，声明文件阶段仍可能经过它。
- 官方插件：\`@rollup/plugin-node-resolve\`、\`commonjs\`、\`terser\`、\`replace\`。4.0 把一部分官方插件合并进了核心，升级后如果某个包提示已内置，就不要重复注册。

Vite **5** 起生产打包绑 Rollup 4。Vite **8** 不再默认调 Rollup。Rolldown 的卖点之一，就是尽量兼容这些插件的 \`resolveId\`、\`load\`、\`transform\`。

什么时候按表改项目：库还在发 npm，或者你在读 Vite 7 的 \`build.rollupOptions\`。什么时候别动：本仓库 \`apps/*/vite.config.ts\`。那是 Vite 8，生产引擎是 Rolldown。不要为了表里的 4.0 把应用改回 Rollup。

\`\`\`js
export default {
  external: ['react', 'react-dom'],
  output: [
    { file: 'dist/index.js', format: 'esm' },
    { file: 'dist/index.cjs', format: 'cjs' },
  ],
};
\`\`\`

双格式是库在 4.x 上最常见的输出。应用不需要同时出 CJS。

## 高级

2.0 的 treeshake 破坏性、以及「插件合并进核心」，只在升级旧库时要查。现在打 Vite 应用，用不上也没关系。

\`\`\`js
export default {
  treeshake: { moduleSideEffects: true },
};
\`\`\`

样式或初始化代码被摇掉时，用它临时确认是不是 2.0 以后更严格的默认。确认完删掉，让 4.0 的默认 ESM tree shaking 继续生效。不要把这行留在生产配置里当永久开关。

手写插件仍按 1.0 稳定下来的钩子：\`resolveId\`、\`load\`、\`transform\`。Vite 的 \`enforce: 'pre'\` 只是把同一个钩子排到更前面。

## 看完你应该能

- 把库项目对上 Rollup **4.0 / 2023-10**，并确认 Node 是 18+。
- 说明 Vite 5 到 7 的生产打包是 Rollup 4，Vite 8 已换成 Rolldown。
- 认出 \`rollup.config.mjs\` 和 tsup 生成 \`.d.ts\` 时用到的 Rollup 插件。
- 写出 ESM 和 CJS 两个 \`output\`，而不是用这份配置去打本仓库的应用。
- 知道 treeshake 变严是 2.0 的事，临时开关用完要拿掉。
`,q="# 2. 概念、配置、插件\n\nRollup 按 ES 模块的静态结构把文件收成少数几个 chunk，并删掉没用到的 `export`。它不自带一套 CSS loader、开发服务器和 HMR。那些交给 Vite。本仓库应用是 Vite 8，生产打包已经是 Rolldown；你仍要懂 Rollup，是因为库、tsup 的声明文件、以及 Vite 插件钩子都沿这套模型。\n\n## 入门\n\n发一个 npm 包、要干净的 ESM 时用它。随便 `require` 图片和 HTML 的老应用，插件会堆很多，那种项目用 webpack 或 Vite。\n\n最小配置写在 `rollup.config.mjs`：\n\n```js\nexport default {\n  input: 'src/index.ts',\n  output: [\n    { file: 'dist/index.js', format: 'esm', sourcemap: true },\n    { file: 'dist/index.cjs', format: 'cjs' },\n  ],\n  external: ['react', 'react-dom'],\n  plugins: [],\n};\n```\n\n得到 `dist` 里的 ESM 和 CJS 各一份，并带 ESM 的 sourcemap。React 不在包里。\n\n`format` 常用四个名字：`esm`、`cjs`、`iife`、`umd`。库用前两个。要直接放进 `<script>` 再用 `iife` 或 `umd`。\n\n执行打包：\n\n```bash\nnpx rollup -c rollup.config.mjs\n```\n\n终端结束后看 `dist/index.js` 和 `dist/index.cjs`。没有 `node_modules` 里的包被打进来时，说明 `external` 生效了。若这两个文件根本没生成，先看 `input` 路径，不要先加插件。\n\n## 初级\n\n每天会改的是格式、外部依赖、解析插件、以及「摇过头」时的临时开关。\n\n**给 script 标签**\n\n```js\noutput: { file: 'dist/index.iife.js', format: 'iife', name: 'MyLib' }\n```\n\n浏览器用一个全局变量 `MyLib` 调用。现代库只发 ESM 时不要加这份产物。\n\n**不把 React 打进去**\n\n```js\nexternal: ['react', 'react-dom']\n```\n\n使用方自己安装 React。写在 `peerDependencies` 里的包，就放进 `external`。\n\n**找到依赖并转成 ESM**\n\n```js\nimport resolve from '@rollup/plugin-node-resolve';\nimport commonjs from '@rollup/plugin-commonjs';\n\nexport default { plugins: [resolve(), commonjs()] };\n```\n\n`node-resolve` 解析 `lodash` 这类包的路径。`commonjs` 把 CJS 依赖转成 ESM，后面的 tree shaking 才有静态 `export` 可以摇。\n\n**确认是不是摇没了**\n\n```js\ntreeshake: { moduleSideEffects: true }\n```\n\nCSS 或「只导入就执行」的代码消失时，用它临时关掉按模块的副作用推断。确认是 `package.json` 的 `sideEffects` 标错之后，改标记，再删掉这行。\n\n**最常见的错：** 漏了 `@rollup/plugin-node-resolve`。源码里 `import 'lodash'` 时，Rollup 不知道去 `node_modules` 找，直接报找不到模块。漏 `commonjs` 则是另一种现象：CJS 依赖打出来变成空对象，运行时没有函数。两条都要有；新手先撞上的是找不到包。\n\n官方还常见 `@rollup/plugin-typescript`、`terser`、`replace`。TypeScript 只是转译的话也可以交给别的工具，但解析和 CJS 这两步不要省。\n\n## 中级\n\n真正要发出去的库，把双格式、外部依赖和两个插件放进一份 15 行以内的配置：\n\n```js\nimport resolve from '@rollup/plugin-node-resolve';\nimport commonjs from '@rollup/plugin-commonjs';\n\nexport default {\n  input: 'src/index.ts',\n  external: ['react', 'react-dom'],\n  output: [\n    { file: 'dist/index.js', format: 'esm', sourcemap: true },\n    { file: 'dist/index.cjs', format: 'cjs' },\n  ],\n  plugins: [resolve(), commonjs()],\n};\n```\n\n- `input`：库的唯一公开入口。多入口再改成对象，不要先拆。\n- `external`：React 保持外部。漏了会把一整份 React 打进 `dist`，使用方页面上就有两份。\n- `output` 两条：`esm` 给 `import`，`cjs` 给 `require`。文件名和 `package.json` 的 `module`、`main` 对上。\n- `plugins` 顺序：先 resolve 找到文件，再 commonjs 转换。反了，CJS 包可能还没被认出来。\n\n什么时候用：你在维护一个要同时发 ESM 和 CJS 的库，而且依赖里有 CJS。什么时候别动：本仓库的应用。它们用 Vite 8，`manualChunks` 写在 `build.rolldownOptions`，不要再加 `rollup.config.mjs` 打页面。依赖已经全是 ESM、打包也不报错时，不要额外登记一长串插件。`treeshake: { moduleSideEffects: true }` 只用于排查，不要留在这份生产配置里。\n\ntsup 能生成同样的双格式时，小库可以不手写这份文件。你需要完整的 Rollup 插件、或很特别的输出，再回到这里。Vite 2 到 7 的 `build.rollupOptions` 就是在透传这份模型；Vite 8 透传到 Rolldown。\n\n代码要拆成多个 chunk 时，把 `file` 换成 `output.dir`，源码里使用动态 `import()`。`manualChunks` 从 Rollup 2 起可以写成函数，放在 `output` 里。单文件库不要改成 `dir`。\n\n## 高级\n\n自定义插件和 UMD 全局名是后面才要的。只发 ESM/CJS、用官方插件就够的库，现在用不上也没关系。\n\n钩子按这个顺序理解：`options`、`buildStart`，然后每个模块的 `resolveId`（`import` 该指向哪个路径）、`load`（读文件）、`transform`（改代码，例如 JSX），最后 `generateBundle`、`writeBundle`。同一个钩子按 `plugins` 数组的顺序执行。Vite 的 `enforce: 'pre'` 就是插到更前面。\n\n```js\nfunction banner() {\n  return {\n    name: 'banner',\n    transform(code, id) {\n      if (!id.endsWith('index.ts')) return null;\n      return `/* lib */\\n${code}`;\n    },\n  };\n}\n```\n\n这个插件只在入口文件前加一行注释。放进 `plugins` 数组才会跑。它不是本仓库的文件。\n\n要打 UMD 时，外部依赖还要一个全局名：\n\n```js\noutput: {\n  format: 'umd',\n  name: 'MyLib',\n  globals: { react: 'React' },\n}\n```\n\n页面上的 `React` 对应包名 `react`。没有 `<script>` 场景就不要加 `globals`。\n\n## 看完你应该能\n\n- 写一份输出 ESM 和 CJS 的 `rollup.config.mjs`。\n- 把 React 放进 `external`，避免打进库里。\n- 配上 `node-resolve` 和 `commonjs`，让依赖找得到、CJS 不是空对象。\n- 用 `sideEffects` 和临时的 `moduleSideEffects` 判断样式为什么被删掉。\n- 读到 `transform` 时知道它是插件钩子，而手写插件可以先不写。\n",J="# Rollup\n\n**定位：** 以 ESM 库见长的打包器。输出干净，tree-shaking 好。应用侧历史上被 webpack 和 Vite 接走。Vite 2 到 7 的生产打包就是 Rollup。Vite 8 改用 Rolldown，API 刻意兼容 Rollup。\n\nRollup 用来打库。Vite 管应用的开发服务器。Webpack 是更早的应用打包器。Rolldown 是 Rust 写的 Rollup 后继。tsup 把双格式、声明文件这些步骤包成一条库打包命令，类型声明里仍常会用到 Rollup 插件。\n\n官方：[rollupjs.org](https://rollupjs.org/)\n\n| | 文档 |\n| --- | --- |\n| 1 | [版本时间线](./01-version-timeline.md) |\n| 2 | [概念、配置、插件](./02-concepts.md) |\n\n## 入门\n\n先读时间线。这一步只要会认 Rollup 4：Vite 5 到 7 的生产打包绑的是它；本仓库 Vite 8 已经不默认调用 Rollup。\n\n```bash\nnpx rollup --version\n```\n\n在还维持 `rollup.config.mjs` 的库项目里看版本。4.x 就按 Node 18+ 和现在的插件写法读配置。\n\n## 初级\n\n再读概念篇前半。这一步只要会写 `input`、两个 `output`，以及 `external`，让 React 不要打进库。\n\n```js\nexport default {\n  input: 'src/index.ts',\n  external: ['react', 'react-dom'],\n};\n```\n\n打包从 `src/index.ts` 开始，React 留在包外面，由使用方安装。\n\n```js\nplugins: [resolve(), commonjs()]\n```\n\n`resolve` 找到依赖，`commonjs` 把 CJS 转成 ESM。\n\n**最常见的错：** 漏了 `node-resolve`，一打包就找不到 `lodash`。\n\n## 中级\n\n概念篇里那份带 `node-resolve` 和 `commonjs` 的配置，是真正发库时要会的。应用仓库不用落地这份文件。什么时候别加插件：依赖都是 ESM，而且打包没有报找不到模块。\n\n```js\nplugins: [resolve(), commonjs()]\n```\n\n`resolve` 找到 `node_modules` 里的包，`commonjs` 把 CJS 转成 ESM，tree-shaking 才摇得动。什么时候用：这个库要同时发 ESM 和 CJS，而且依赖里有 CJS。什么时候别动：本仓库的应用用 Vite 8，不要再加一份 `rollup.config.mjs` 打页面。\n\n## 高级\n\n自定义插件、UMD 的 `globals`、动态 `import()` 拆块，都是库要进 script 标签或要多 chunk 时才写。只发 ESM 和 CJS 可以先不看。现在用不上也没关系。\n\n```js\noutput: { format: 'umd', globals: { react: 'React' } }\n```\n\nUMD 把 `react` 这个包名对应到页面上的全局 `React`。ESM 库不用这行。\n\n## 看完你应该能\n\n- 说明 Rollup 用来打库，本仓库应用的生产打包已经是 Rolldown。\n- 写一份 ESM + CJS 的 `rollup.config.mjs`，并把 React 放进 `external`。\n- 加上 `node-resolve` 和 `commonjs`，解决找不到包或 CJS 变成空对象。\n- 指出 Vite 插件上的 `resolveId` / `transform` 来自这套钩子。\n- 知道 UMD 和手写插件可以以后再学。\n",Y=`# 1. tsup 版本与定位

tsup 没有一套独立的大版本故事，它跟着 esbuild 转译。用它以前先看引擎，再看本仓库到底有没有这条命令。

| 线 | 说明 |
| --- | --- |
| tsup 6/7 | 常用；Node 16+ |
| tsup 8 | 依赖更新、dts 仍多靠 Rollup 插件 |
| esbuild 0.19–0.25 | 真正转译/压缩的引擎 |
| **tsdown** | VoidZero 侧、给 Vite+ 的库打包；API 类似「下一代 tsup」，本仓库未用 |

## 入门

看表先分两列：tsup 自己的 6、7、8 是命令行的迭代；真正把 TS 转成 JS 的是 esbuild 0.19–0.25。tsdown 是旁边的新工具，不是 tsup 8 的别名。本仓库没有用 tsup，也没有用 tsdown。

\`\`\`bash
npx tsup src/index.ts --format esm
\`\`\`

在库项目里执行后，得到一份 ESM。手写 Rollup 时要自己排 resolve、commonjs、typescript、dts、双格式和 external，tsup 把这些收成默认值。

## 初级

每天改的是命令行上的格式和声明文件，不是去锁 esbuild 的小版本。

\`\`\`bash
npx tsup src/index.ts --format esm,cjs --dts --clean
\`\`\`

\`--format\` 出 ESM 和 CJS，\`--dts\` 出声明，\`--clean\` 先清 \`dist\`。适合 cli、工具包、简单组件库。CSS 和 Vue SFC 要额外插件，复杂 UI 库常常不够。

\`\`\`ts
export default { format: ['esm', 'cjs'], dts: true };
\`\`\`

和上面的命令是同一组开关，写进配置后就不用每次重敲参数。

**最常见的错：** 把 tsup 8 当成「会做全量类型检查的 tsc」。表里写了 dts 仍多靠 Rollup 插件，那是在合并 \`.d.ts\`，不是在跑 \`tsc --noEmit\`。类型错误要另查。esbuild 一行版本号变了，只说明转译引擎变了，不会让 tsup 突然变成类型检查器。

## 中级

选工具时用表的最后一行做边界。本仓库 \`packages/*\` 现在是源码直接交给 Vite 解析（workspace），没有 tsup 发 npm 的流程。

| 你要做的事 | 用谁 |
| --- | --- |
| 应用开发服务器、HMR | Vite |
| 已经是 Vite 8 的应用再打一份库命令 | 先别套 tsup |
| 小库，要 ESM/CJS/d.ts | tsup 6/7/8 |
| 新的 VoidZero 库打包 | 看 tsdown，本仓库未用 |
| 要很多 Rollup 插件 | 手写 Rollup |

什么时候按表加 tsup：以后把某个包抽出去单独发 npm，而且入口简单。什么时候别动：现有的 \`apps/*/vite.config.ts\` 和 workspace 源码。不要为了表里的 tsdown 先把包改一遍，仓库还没有这条流程。

\`\`\`ts
import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  target: 'es2022',
});
\`\`\`

\`target\` 跟 esbuild 的语法目标走。没有要兼容的旧运行时，就不要把它降到特别老。Node 16+ 对上 tsup 6/7 那一行；更老的 Node 先升级，而不是换打包参数。

## 高级

只有在声明文件阶段失败、或要对照 esbuild 版本排错时，才往下看。现在包还没发，用不上也没关系。

tsup 8 的 dts 仍然经常经过 rollup-plugin-dts。复杂的 re-export 合并失败，不是 esbuild 0.19–0.25 的转译坏了，而是声明文件那一步。可以改 \`dts.compilerOptions\`，或改成单独的 \`tsc --emitDeclarationOnly\`。

\`\`\`bash
npx tsc --emitDeclarationOnly
\`\`\`

这行不经过 tsup 的 dts 打包，直接按 TypeScript 出声明。转译仍可以继续用 tsup / esbuild。两条命令同时写进仓库之前，先确认真的有一个要发的包。本仓库还没有。

## 看完你应该能

- 把 tsup 6/7/8 和 esbuild 0.19–0.25 分成「命令」和「转译引擎」。
- 用一条命令打出 ESM、CJS 和 d.ts，并先清掉旧的 \`dist\`。
- 说明 dts 合并常用 Rollup 插件，类型检查不是 tsup 的默认步骤。
- 说出本仓库未用 tsup，也未用 tsdown，包仍由 Vite 解析源码。
- 知道声明文件失败时可以改走 \`tsc --emitDeclarationOnly\`。
`,ae="# 2. 用法与边界\n\ntsup 把「打一个 TypeScript 库」收成一条命令：JS 用 esbuild 转译和压缩，声明文件多数时候用 rollup-plugin-dts 搓到一起。它不负责应用的 HTML 和 HMR。本仓库 `packages/*` 是 workspace 源码，由 Vite 直接解析，没有 tsup 发 npm 的流程。下面的命令和 `tsup.config.ts` 是库项目的写法，不是本仓库已有的脚本。\n\n## 入门\n\n要发一个入口简单的 cli、工具函数或薄组件库时用它。应用开发用 Vite。已经有很多 Rollup 插件要编排时，手写 Rollup。\n\n```bash\nnpx tsup src/index.ts --format esm,cjs --dts --clean\n```\n\n`dist` 里得到 ESM、CJS 和一份 `.d.ts`，并且先清掉上一次的产物。\n\n手写 Rollup 时，resolve、commonjs、typescript、dts、双格式、external 要十几行。这条命令用默认值把它们做完。CSS 和 Vue / SFC 还要额外插件，复杂界面库常常到不了「一条命令够用」。\n\n跑完先看三个文件在不在：`dist/index.js`、`dist/index.cjs`、`dist/index.d.ts`。少了声明文件，多半是没加 `--dts`。少了 CJS，多半是 `--format` 里没有 `cjs`。\n\n## 初级\n\n每天会改的是双格式、声明、外部依赖、以及边改边看的 watch。\n\n**两种格式**\n\n```ts\nexport default { format: ['esm', 'cjs'] };\n```\n\n同一份源码出两份：`import` 用 ESM，`require` 用 CJS。\n\n**声明文件**\n\n```ts\nexport default { dts: true };\n```\n\n多出 `.d.ts`，编辑器才能跳到类型。这一步通常用 rollup-plugin-dts 把声明合并起来，不是在做全量类型检查。\n\n**React 留在外面**\n\n```ts\nexport default { external: ['react', 'react-dom'] };\n```\n\n库不自带 React，安装这个包的项目自己提供，避免页面上两份 React。\n\n**边改边打**\n\n```bash\nnpx tsup src/index.ts --watch\n```\n\n保存入口就重新打包，用来核对 `dist`。发布前再跑一次不带 `--watch` 的干净构建。\n\n**最常见的错：** 以为 tsup 跑过就等于类型检查通过。JS 转译是 esbuild，快，但不跑 `tsc` 的全量检查。发版前还要执行 `npx tsc --noEmit`。这行只报类型错误，不改 `dist`。跳过它，就可能把类型错误的包发出去。\n\n对着 `dist` 点三个文件名：`index.js`、`index.cjs`、`index.d.ts`。少了哪一个，就回到上面四项里查 `format`、`dts` 或入口路径。三个都在，再改 `package.json` 的指向。\n\n`package.json` 要和产物对上：`type` 为 `module` 时，`main` 指向 `./dist/index.cjs`，`module` 指向 `./dist/index.js`，`types` 指向 `./dist/index.d.ts`。`exports` 里 `import` 走 js，`require` 走 cjs，`types` 走声明。文件名对不上，打包成功也引用不到。\n\n本地用包的人如果还是拿到旧的 `dist`，先看是不是 `--watch` 没开、或 `clean` 把刚生成的声明清掉后又没跑完。发布目录只保留一次不带 watch 的构建结果。\n\n复杂 re-export 让 `dts: true` 失败时，再改成 `dts: { compilerOptions }`，或单独执行 `tsc --emitDeclarationOnly`。不要先关 `dts` 把类型从包里拿掉。\n\n## 中级\n\n要放进仓库、反复打的库，用 `tsup.config.ts`，仍然控制在 15 行以内：\n\n```ts\nimport { defineConfig } from 'tsup';\n\nexport default defineConfig({\n  entry: ['src/index.ts'],\n  format: ['esm', 'cjs'],\n  dts: true,\n  splitting: true,\n  sourcemap: true,\n  clean: true,\n  treeshake: true,\n  external: ['react', 'react-dom'],\n  target: 'es2022',\n});\n```\n\n- `entry`：公开入口。先保持一个，多文件再加。\n- `format`：ESM 和 CJS。只给现代打包器使用的库可以只留 `esm`，但要同时改 `package.json`。\n- `dts`：合并声明。失败再细化，不要在这里塞一整份 tsconfig。\n- `splitting`：配合动态 `import()` 拆块。单文件工具库没有动态导入时，可以关掉。\n- `clean`：每次先清 `dist`，避免旧的 cjs 残留。\n- `external`：React 不打进去。其它 `peerDependencies` 同样加进来。\n- `target`：esbuild 的语法目标。没有旧环境需求就保持 `es2022`，不要随手降到 es5。\n- `treeshake`：删掉没用到的导出。库的入口如果有「只导入就执行」的代码，先确认不会被摇掉再开。\n\n什么时候用这份配置：以后把一个入口简单的包单独发 npm。什么时候别动：本仓库现在的 `packages/*`。它们是源码，Vite 在 workspace 里直接解析，没有 tsup 发布流程。加上这份文件不会让应用的 `vite build` 变快，还会多出一套谁来跑的问题。\n\n这些场合不用 tsup：\n\n- 要开发服务器、HTML、HMR：用 Vite。\n- 要完整的 Rollup 插件、输出很特别：手写 Rollup。\n- 已经是 Vite 8 的应用：不必再套一层 tsup。\n- 文档在讲 VoidZero 的新库工具：看 tsdown 或 `vp pack`。本仓库还没有改用它们。\n\n`banner` 和 `esbuildOptions` 能碰到 esbuild 的底层，但那是下一层的事。这份 15 行能打出双格式就先停。\n\n## 高级\n\n声明合并失败，或要在产物里塞一段固定文本时，再动底层。现在 `dist` 已经正确，用不上也没关系。\n\n```ts\nimport { defineConfig } from 'tsup';\n\nexport default defineConfig({\n  banner: { js: '/* my-lib */' },\n  dts: { compilerOptions: { skipLibCheck: true } },\n  esbuildOptions(options) {\n    options.banner = { js: '/* via esbuild */' };\n  },\n});\n```\n\n`banner` 写在 tsup 这一层，会加到产物开头。`esbuildOptions` 把同样的能力直接交给 esbuild，两处都写会重复，只留一处。`dts.compilerOptions` 在声明阶段出问题时再填，例如跳过依赖库的类型检查。能用 `dts: true` 就不要抄这段。\n\n仍然失败时，声明改走单独的命令，转译继续用 tsup：\n\n```bash\nnpx tsc --emitDeclarationOnly\n```\n\n这样 `.d.ts` 由 TypeScript 按工程配置发出，不再经 rollup-plugin-dts 合并。入口文件的 re-export 特别绕时才值得拆开。没有这个症状，就保持中级那份配置。\n\nwatch 只用于本地看 `dist`。发布用一次 `clean` 过的正式构建，再加上 `tsc --noEmit`。不要把 watch 进程的产物直接当发布包。\n\n`target` 决定 esbuild 把语法降到哪一档。配置里的 `es2022` 适合现在的 Node 和现代浏览器。没有人在旧浏览器里直接跑这个库时，不要把它改成 `es5`，体积会上去，也解决不了类型问题。\n\n## 看完你应该能\n\n- 用一条命令打出 ESM、CJS、d.ts，并清掉旧的 `dist`。\n- 在 `tsup.config.ts` 里打开双格式、sourcemap，并把 React 放进 `external`。\n- 让 `package.json` 的 `main`、`module`、`types`、`exports` 指向这三份产物。\n- 发版前跑 `tsc --noEmit`，不把 tsup 当成类型检查。\n- 说明本仓库的 workspace 包还不用加 tsup，复杂库再回到 Rollup。\n",oe=`# tsup

**定位：** 基于 esbuild 的库打包命令，配置很少，作者是 egoist。一条命令把 TypeScript 打成 ESM、CJS 和 d.ts。本仓库没有用 tsup：应用用 Vite；VoidZero 新栈里的库打包更常提到 tsdown。

tsup 是包在打包器上面的一层：JS 转译走 esbuild，声明文件常用 Rollup 的 rollup-plugin-dts。应用开发服务器是 Vite。Webpack 是更早的应用打包器。Rolldown 是 Rust 写的 Rollup 后继，Vite 8 用它打应用，不是 tsup 的引擎。

仓库：[github.com/egoist/tsup](https://github.com/egoist/tsup)

| | 文档 |
| --- | --- |
| 1 | [版本](./01-version-timeline.md) |
| 2 | [用法与边界](./02-usage.md) |

## 入门

先读版本那篇。这一步只要会把 tsup 对上 esbuild：它没有一套独立的「语言版本」，跟着转译引擎走。本仓库 \`packages/*\` 也还没有这条命令。

\`\`\`bash
npx tsup src/index.ts --format esm,cjs --dts --clean
\`\`\`

在一个库目录里执行后，\`dist\` 里会有 ESM、CJS 和声明文件。这是教学命令，不是本仓库的脚本。

## 初级

再读用法篇的前半。这一步只要会改格式、声明文件和 \`external\`。JS 转得再快，也不等于做过类型检查。

\`\`\`bash
npx tsup src/index.ts --watch
\`\`\`

保存入口会重新打包，用来看 \`dist\` 是否跟着变。

\`\`\`ts
export default { external: ['react', 'react-dom'] };
\`\`\`

React 留在库外面，使用方自己安装。

**最常见的错：** 以为 tsup 跑完就做完了类型检查。发版前还要 \`tsc --noEmit\`。

## 中级

用法篇里的 \`tsup.config.ts\` 是要发 npm 时才提交的那份。本仓库的 workspace 包由 Vite 直接解析源码，不要为了「统一工具」加上这份配置。

\`\`\`ts
export default {
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
};
\`\`\`

入口打成两种格式，并生成 \`.d.ts\`。什么时候用：以后要把一个入口简单的包发出去。什么时候别动：本仓库 \`packages/*\` 仍由 Vite 直接解析源码，不要先加这份配置。React 组件库还要把 \`react\` 写进 \`external\`。

## 高级

\`banner\`、\`esbuildOptions\`、以及声明文件生成失败后的 \`tsc --emitDeclarationOnly\`，都是包要发出去之后才碰。现在用不上也没关系。复杂 UI、SFC、要很多 Rollup 插件时，改回手写 Rollup，而不是把 tsup 撑成第二套构建系统。

\`\`\`ts
export default { banner: { js: '/* my-lib */' } };
\`\`\`

这行只在产物开头加注释。没有这需要就别写。

## 看完你应该能

- 用一条命令把 \`src/index.ts\` 打成 ESM、CJS 和 d.ts。
- 说明 tsup 用 esbuild 转译，类型检查仍要另跑 \`tsc --noEmit\`。
- 在配置里把 React 放进 \`external\`，并让 \`package.json\` 的 exports 指向 \`dist\`。
- 说出本仓库为什么还没有 tsup 发 npm 的流程。
- 知道该换手写 Rollup 或去看 tsdown 的场合，而不是继续加插件。
`,se='# 1. TypeScript 版本时间线\n\n这张表回答一件事：某个写法从哪一版开始有。先看表，再用后面四层决定你现在要记哪几行。\n\n| 版本 | 时间 | 一句话 |\n| --- | --- | --- |\n| 1.0 | 2014 | 标注 JS 的超集 |\n| **2.0** | 2016 | `null` 检查（`--strictNullChecks`） |\n| 2.1 | 2016 | `keyof` / mapped types |\n| 2.8 | 2018 | 条件类型 `T extends U ? X : Y` |\n| **3.0** | 2018 | Project References、`unknown`、剩余元组 |\n| 3.7 | 2019 | 可选链 `?.`、空值合并 `??`、assertion functions |\n| 3.8 | 2020 | `import type` / `export type` |\n| **4.0** | 2020 | 可变元组、class 属性推断 |\n| 4.1 | 2020 | 模板字面量类型、key remapping |\n| 4.5 | 2021 | `Awaited<T>`、`.mts/.cts` |\n| **4.9** | 2022-11 | **`satisfies` 操作符** |\n| **5.0** | 2023-03 | 标准装饰器、`const` 类型参数、**`moduleResolution: "bundler"`**、`verbatimModuleSyntax` |\n| 5.4 | 2024 | `NoInfer<T>` |\n| 5.5 | 2024 | 推断类型谓词、`isolatedDeclarations` 起步 |\n| 5.8 | 2025 | **`erasableSyntaxOnly`**（禁 enum/namespace 等擦不掉的语法） |\n| 5.9 | 2025 | 5.x 收官 |\n| **6.0** | 2026-03 | **过渡大版本**：改默认值、弃用旧 flag；类型系统与 5.9 仍同源（JS `tsc`）。本仓库锁 `~6.0.3` |\n| **7.0** | 2026-07 | **Go 原生移植**；检查结果对齐 6.0；全量检查大约快 8–12 倍；**7.0 无稳定编译器 API**（计划 7.1） |\n\n## 入门\n\n先只记一行：本仓库用 **6.0.3**，不升 7。\n\n6.0（2026-03）仍是 JavaScript 写的 `tsc`，别人可以用 `import \'typescript\'` 调用它。7.0（2026-07）换成了 Go 原生编译器。7 的稳定版还没有这套接口，`@hey-api/openapi-ts` 用不上，所以这里不升。类型语法没有另起一套。6 和 5.9 的类型系统仍是同源的。\n\n依赖里是这样锁的：\n\n```json\n{\n  "devDependencies": {\n    "typescript": "~6.0.3"\n  }\n}\n```\n\n结果：包管理器留在 6.0 的补丁号上，不会跳到 7。装好之后，`tsc` 还是在 Node 里跑的 JavaScript 编译器。\n\n5.x 以及更早的版本，补丁号只修回归，不改你要学的语法。表是用来查的。\n\n这一层可以不管 1.0 到 5.9 每一行的细节，也可以不管 `--checkers` 和 `ignoreDeprecations`。\n\n## 初级\n\n写代码时用这张表确认「我们这版有没有这个写法」。下面四件是日常会碰到的变化。语言本身在 6 里没有换皮，变的是默认要不要检查。\n\n`strict` 在 **6/7 默认 true**。`null` 不能赋给 `string`。这项检查 **2.0** 就有，老项目以前常常没开。\n\n```ts\nfunction len(text: string) {\n  return text.length;\n}\n```\n\n这是在干什么：参数必须是字符串，传入 `null` 会在检查期报错。\n\n`unknown` 从 **3.0** 开始，用来接住「还不知道是什么」的值。`import type` 从 **3.8** 开始，把类型导入和运行时导入分开。\n\n```ts\nfunction show(value: unknown) {\n  if (typeof value === \'string\') return value.toUpperCase();\n  return \'\';\n}\n```\n\n这是在干什么：先承认类型未知，确认是字符串之后再调用方法。\n\n`satisfies` 从 **4.9**（2022-11）开始。它检查形状，又把更具体的字面量留下来。\n\n```ts\nconst cfg = { port: 80 } as const satisfies { port: number };\n```\n\n这是在干什么：确认 `port` 是数字，同时让类型停留在字面量 `80`，而不是被拓宽成 `number`。\n\n`moduleResolution: "bundler"` 从 **5.0**（2023-03）开始，给 Vite 用。`erasableSyntaxOnly` 从 **5.8**（2025）开始，禁止 `enum` 这种擦不掉、会留在产物里的语法。\n\n```ts\ntype Status = \'on\' | \'off\';\n```\n\n这是在干什么：用字符串联合表示状态。本仓库打开了 `erasableSyntaxOnly`，`enum` 过不了检查。\n\n最常见的一个错：看见表里很早的语法就照抄。版本里有 `enum`，不代表本仓库允许。先看 **6.0** 那一行，再看我们打开的检查。\n\n日常要查「类型从哪版开始」，看这张小表：\n\n| 知识点 | 版本 |\n| --- | --- |\n| `interface` / `type` / 联合 / 交叉 | 早期 |\n| 泛型 | 早期 |\n| `strictNullChecks` | **≥2.0** |\n| `unknown`（替代不该用的 `any`） | **≥3.0** |\n| 条件类型 / `infer` | **≥2.8** |\n| 模板字面量类型 | **≥4.1** |\n| `satisfies` | **≥4.9** |\n| `const` type parameter | **≥5.0** |\n\n可选链 `?.` 和 `??` 是 **3.7** 的事，已经是 JavaScript 里的普通写法。`Awaited<T>` 从 **4.5** 开始。这些不用为了 6 重新学。\n\n## 中级\n\n升级时不要从 1.0 往下读。先看你离开的那一版，和 **6.0** 之间默认值变了什么。**6 的破坏来自默认值和弃用，不是一套新语法。** 7 的检查语义跟 6，实现换成了 Go，编辑器走 LSP。\n\n`tsconfig` 里没写这些选项时，升到 **≥6.0**（7 继承同样的默认）行为会变：\n\n| 选项 | 5.x 缺省 | **≥6.0（7 继承）** |\n| --- | --- | --- |\n| `strict` | `false` | **`true`** |\n| `module` | 常被推断成 `commonjs` 一类 | **`esnext`** |\n| `target` | 偏老 | 当前稳定 ES（紧挨着 `esnext` 的那一档，如 ES2025） |\n| `noUncheckedSideEffectImports` | 关 | **开** |\n| `libReplacement` | 开 | **关** |\n| `stableTypeOrdering` | 可关 | **开且 7 不能关** |\n| `rootDir` | 推断公共根 | **默认为 `./`（tsconfig 所在目录）** |\n| `types` | 自动收 `node_modules/@types` | **默认 `[]`，要全局类型必须显式列出**（旧行为 `"types": ["*"]`） |\n\n一份 Vite 应用迁到 6 时，先把会变的默认值写出来：\n\n```json\n{\n  "compilerOptions": {\n    "strict": true,\n    "module": "ESNext",\n    "moduleResolution": "bundler",\n    "verbatimModuleSyntax": true,\n    "erasableSyntaxOnly": true,\n    "noEmit": true,\n    "types": ["vite/client"],\n    "rootDir": "./src",\n    "jsx": "react-jsx"\n  }\n}\n```\n\n这是在干什么：把 6 会改掉的默认值写死，并加上本仓库真正在用的几项。前端要 Vite 的全局类型时，`types` 写成 `["vite/client"]`。源码在 `src/` 里，就把 `rootDir` 写成 `"./src"`。\n\n什么时候用这张默认值表：准备改 `typescript` 的版本，或旧项目一升上来就多出一大串报错。什么时候别用：你只是给函数加参数类型。那种改动看 [类型系统](./02-type-system.md) 就够。\n\n6.0 可以用 `"ignoreDeprecations": "6.0"` 暂时压住警告。**7.0 会把 6 里弃用的选项变成硬错误。** 官方的顺序是先升 6、清掉警告，再考虑 7。本仓库已经停在 6，并且不再写 `baseUrl`。`paths` 以 `./` 开头。\n\n和模块相关、升级时容易配错的选项：\n\n| 选项 | 版本 | 含义 |\n| --- | --- | --- |\n| `module: nodenext` | 4.7+ | 按 Node 的 ESM/CJS 规则 |\n| `moduleResolution: bundler` | **≥5.0** | 给 Vite/webpack 用：允许扩展名、不强制 Node 的导出检查 |\n| `allowImportingTsExtensions` | **≥5.0** | `import \'./a.ts\'`，必须 `noEmit` 或 `emitDeclarationOnly` |\n| `verbatimModuleSyntax` | **≥5.0** | 类型导入必须 `import type`，否则运行时会留下擦不掉的 import |\n| `erasableSyntaxOnly` | **≥5.8** | 只允许能被抹掉的语法（禁 `enum`、`namespace`、参数属性） |\n| `jsx: react-jsx` | **≥4.1**（配合 React 17 新运行时） | 不必 `import React` |\n\n发给 npm、要给 Node 直接跑的库，按 `nodenext` 来配。Vite 应用用 `bundler`。两套不要抄混。\n\n## 高级\n\n7.0 换的是编译器的实现，不是类型语法。全量检查大约快 8–12 倍。这些现在用不上也没关系。本仓库继续用 6 的 JavaScript `tsc`。\n\n和类型语法无关的差异：\n\n| 点 | 含义 |\n| --- | --- |\n| 实现 | `tsc` 是原生二进制，不是 Node 里跑的 JS |\n| 并行 | `--checkers`（类型检查 worker，默认 4）、`--builders`（`tsc -b` 并行项目）、`--singleThreaded` |\n| `--watch` | 换了文件监视（Parcel watcher 的 Go 移植） |\n| 编译器 API | **7.0 不带**；eslint / vue-tsc / svelte 等继续用 **6** 的 API |\n| 并存 | `@typescript/typescript6` 提供 `tsc6`；可用 npm alias 让 `typescript` 指向 6、另装 7 的 `tsc` |\n\n工具还要 `import \'typescript\'`、命令行又想用 7 时，官方的过渡写法是：\n\n```json\n{\n  "devDependencies": {\n    "@typescript/native": "npm:typescript@^7.0.2",\n    "typescript": "npm:@typescript/typescript6@^6.0.2"\n  }\n}\n```\n\n这是在干什么：`tsc` 走 7，需要编译器接口的工具走 6。**7.1** 才计划提供一套新的、不一样的 API。本仓库不这么装。`@hey-api/openapi-ts` 用的就是现在这份 6.0.3。\n\n## 看完你应该能\n\n- 在文首的表里指出本仓库的版本：6.0，2026-03，锁 `~6.0.3`。\n- 说出 `satisfies` 从 4.9、`bundler` 从 5.0、`erasableSyntaxOnly` 从 5.8。\n- 升级前先对照 6.0 的默认值表，而不是从 1.0 重读。\n- 说明不能把依赖改成 `typescript@^7`：稳定版还没有 `import \'typescript\'`。\n- 要查某个写法的起始版本时，回到文首那张表，读对应的一行。\n',ce="# 2. 类型系统\n\nTypeScript 是带静态类型的 JavaScript。类型在编译的时候检查。默认情况下，真正跑起来之前，类型会被擦掉。浏览器执行的仍是 JavaScript。\n\n## 入门\n\n类型用来在运行之前抓住写错的调用。你改了函数参数，调用的地方马上出现红线，而不是上线以后才碰到 `undefined.foo`。编辑器里的补全，也是从类型来的，不是猜的。改名、挪文件时，类型能帮你把引用一起对上。\n\n它不做运行时校验。用户提交的 JSON 要在运行时拦截，那是校验库的事。你写的 `interface` 不会出现在打包产物里。\n\n最小例子：\n\n```ts\nfunction add(a: number, b: number) {\n  return a + b;\n}\n\nadd(1, 2);\n```\n\n结果：`add(1, 2)` 得到数字 `3`。把其中一个参数写成字符串，检查阶段就会报错，这行到不了浏览器。\n\n这一层可以不管泛型、`satisfies`、条件类型、映射类型，也可以不管 `enum` 和 `.d.ts`。先把「在参数上写类型」用熟。\n\n## 初级\n\n每天写函数和数据，用下面几种就够。\n\n```ts\nlet count: number = 1;\nconst pair: [string, number] = ['age', 1];\nconst title: string | null = null;\n```\n\n这是在干什么：给值标上类型；`pair` 固定是「字符串、数字」两位，`title` 允许为空。\n\n`strict` 在 **6/7 默认 true**。这时单独的 `string` 不能放 `null`，要写成 `string | null`。这项检查叫 `strictNullChecks`，**≥2.0** 就有。5.x 的项目如果没写 `\"strict\": true`，以前常常是放过的。\n\n```ts\ntype Id = string | number;\n\nfunction label(id: Id) {\n  if (typeof id === 'string') return id.toUpperCase();\n  return String(id);\n}\n```\n\n这是在干什么：`Id` 表示字符串或数字，`typeof` 确认是字符串之后才能调用 `toUpperCase`。\n\n这种「先判断、再使用」叫收窄。除了 `typeof`，还可以用 `in`、`instanceof`，或者和某个具体值比较。自定义判断可以写成 `value is Cat` 这种谓词，告诉编译器「这个分支里它就是 Cat」。日常先把 `typeof` 用会。\n\n```ts\ninterface User {\n  id: string;\n  name?: string;\n}\n```\n\n这是在干什么：描述一个对象；`name?` 表示这个字段可以不写，不写时读出来仍可能是 `undefined`。\n\n`interface` 可以分成几次声明，最后合并成一个类型。给别人的库补字段时用这个。联合和元组更适合写成 `type`，例如 `type Id = string | number`。字段前面加 `readonly`，表示不要再改它。键不固定时，用 `Record<string, number>`，或者 `{ [key: string]: number }`。\n\n```ts\ntype Event =\n  | { type: 'click'; x: number }\n  | { type: 'key'; code: string };\n\nfunction readX(event: Event) {\n  if (event.type === 'click') return event.x;\n  return 0;\n}\n```\n\n这是在干什么：用共同的 `type` 字段区分两种形状，判断过 `'click'` 之后才能读 `x`。\n\n这叫可辨识联合。分支一多，比写一串可选字段清楚：可选字段是「也许有」，可辨识联合是「这一种里面一定有」。\n\n还会反复看到这几个顶层类型：\n\n| 类型 | 含义 |\n| --- | --- |\n| `any` | 关掉检查。能不用就不用 |\n| `unknown` **≥3.0** | 还不知道是什么。先收窄，再使用 |\n| `never` | 不该走到的分支，用来确认每种情况都写了 |\n| `void` | 函数没有要交给调用方的返回值 |\n| `object` | 非原始值。范围太宽，少用 |\n\n函数可以写成声明，也可以写成箭头函数，例如 `(a: number, b: number) => a + b`。参数类型通常要写。返回值很多时候能推断出来，写出来是为了让调用方一眼看见。\n\n可选参数放在参数列表的后面。`b?: number` 表示可以不传，值可能是 `undefined`。`b = 0` 表示不传就用 `0`。这两件不是同一件事。个数不固定时写成 `...args: number[]`。传给 `map`、`filter` 的回调，参数尽量让 TypeScript 自己推断，不必每个都手写一遍。函数类型本身可以写成 `type Unary = (value: number) => number`，用来描述「接受一个数字、返回一个数字」的回调。\n\n最常见的一个错：写成 `any`，把红线按掉。检查没了，补全也没了。一时不知道类型时写成 `unknown`，确认过再往下用。\n\n## 中级\n\n项目里常见一张写死的表：路由、权限、事件名。你希望写错字段名会报错，同时调用处还能按真实的名字补全。`satisfies` 负责检查，`as const` 负责把具体的字符串留下来。泛型负责把「这一项自己的类型」带到函数外面。\n\n```ts\nconst routes = [\n  { path: '/', name: 'home' },\n  { path: '/blog', name: 'blog' },\n] as const satisfies readonly { path: string; name: string }[];\n\ntype RouteName = (typeof routes)[number]['name'];\n\nfunction go(name: RouteName) {\n  return routes.find((item) => item.name === name)?.path;\n}\n```\n\n这是在干什么：`satisfies`（**≥4.9**）检查每一项都有 `path` 和 `name`；`as const` 让 `name` 停留在 `'home' | 'blog'`；`go` 只能接收这两个名字。\n\n`typeof routes` 是从这个值反推类型。`[number]` 取出数组里的一项。`['name']` 再取出名字那一栏。`keyof` 则是拿出一个类型上全部的键，**2.1** 起就有，映射类型也是那一版开始的。例如 `{ [Key in keyof User]: User[Key] | null }` 表示「原样保留每个字段，但都再允许 `null`」。业务表用上面的 `satisfies` 就够，映射类型可以先放着。\n\n什么时候用：取值在写代码时就定死，例如路由名、配置键。`satisfies` 比单独的 `as` 合适。`as { path: string }[]` 会把类型拓宽，写错字段名也可能被你强行按过去。\n\n什么时候别用：值来自输入框或接口，本来就是任意字符串。不要对这种值写 `as const`。函数只处理一种具体类型时，参数直接写成 `string` 或 `User`，不必做泛型。多种调用方式如果用一个联合就说得清，不要写函数重载。重载是好几个调用声明加上一个实现，实现要用更宽的类型，读的人更容易改错。\n\n从现有函数反推类型时，用标准库的工具类型，不必自己造：`Partial`、`Required`、`Pick`、`Omit`、`Record`、`ReturnType`、`Parameters`。`Awaited`（**≥4.5**）用来拿出 Promise 里面的类型。\n\n类的字段类型、`implements`、`public` 这类修饰符很早就有。本仓库描述数据时用 `type` 和 `interface`。DOM 节点这种编译器看不到的场合，才偶尔写 `as HTMLDivElement`。少用。`document.querySelector('#a')!` 里的 `!` 是在保证「这里不是空」。一旦真是空的，运行时会抛。能用 `if` 判断掉空值，就不要写 `!`。\n\n## 高级\n\n下面两件会在读库类型、或写很通用的函数时出现。现在用不上也没关系。\n\n```ts\ntype Unpack<T> = T extends Promise<infer R> ? R : T;\n```\n\n这是在干什么：条件类型（**≥2.8**）判断 `T` 是不是 Promise；`infer R` 把里面的类型抽出来，否则保持 `T` 不变。\n\n页面上的异步函数，返回值写成 `Promise<User>` 即可。需要从别的函数上摘类型时，先用 `Awaited<T>` 和 `ReturnType`。自己写 `infer` 之前，先看标准库里有没有同名的工具。\n\n```ts\ntype Handler<K extends string> = `on${Capitalize<K>}`;\n```\n\n这是在干什么：模板字面量类型（**≥4.1**）把 `'click'` 变成 `'onClick'` 这种字符串类型。\n\n组件库的事件名里看得到。一个普通按钮的点击回调，写成函数就行。`const` 类型参数（**≥5.0**）是另一件类似的事：`function keep<const T>(value: T) { return value; }` 会把传入的字面量留窄。你把 `as const` 写在对象旁边，就能覆盖日常需要。\n\n还有一件本仓库已经定死了。`enum` 会生成一个真正的对象，留在运行时。`erasableSyntaxOnly`（**≥5.8**）不允许这种擦不掉的语法，参数属性、`namespace` 也一样。状态写成联合：\n\n```ts\ntype Status = 'on' | 'off';\n```\n\n这是在干什么：用两个字符串字面量表示开关，运行时不会多出一个对象。\n\n`.d.ts` 是给 JavaScript 库补类型的文件，里面的声明也不会变成你的业务逻辑。完全没有类型的包，可以用 `declare module '某个包'` 补一个模块名。React 的类型在 `@types/react`。本仓库开了 `skipLibCheck: true`，不深究依赖里那些声明文件的内部错误，检查会快一些。\n\n## 看完你应该能\n\n- 写一个参数为 `number` 的函数，并说明传入字符串会在检查期报错。\n- 写出 `string | number`，用 `typeof` 分成两支再调用方法。\n- 写一个带 `name?` 的 `interface`，并说明这个字段可以缺，读出来可能是 `undefined`。\n- 用 `as const satisfies` 写一张两行的路由表，让 `name` 停留在具体字符串上。\n- 用 `'on' | 'off'` 表示状态，不写 `enum`。\n",le='# 3. 编译选项与工程\n\n`tsc` 读 `tsconfig.json`，按里面的选项检查你的文件。Vite 做的是另一件事：它负责把代码交出去给浏览器。两边要分开看。\n\n## 入门\n\n应用工程里最常见的安排是：`tsc` 只检查类型，打包器负责产出 JavaScript。对应的选项是 **`noEmit: true`**。没有这个选项时，`tsc` 还会试着自己生成 `.js`。\n\n```json\n{\n  "compilerOptions": {\n    "strict": true,\n    "noEmit": true\n  }\n}\n```\n\n结果：运行 `tsc` 时，类型不对就报错，目录里不会多出一份 `.js`。页面仍由 Vite 打包。\n\n`strict` 在 **6/7 默认就是 true**。5.x 必须自己写 `"strict": true`，否则 `null` 那类检查是关的。现在写出来，是为了读配置的人一眼能看见。\n\n`lib` 决定内置类型里有什么，例如 `ESNext` 和 `DOM`。浏览器应用需要 DOM。纯 Node 脚本改用 `@types/node`，不要把 DOM 类型塞进一个不跑在浏览器里的包。\n\n这一层可以不管路径别名、Project References、`--checkers`，也可以不管 `nodenext`。先记住：检查和打包是两条命令。\n\n## 初级\n\n每天会碰到的选项就这一组。6 改过默认值，所以表里标了「不写的时候现在是什么」。\n\n| 选项 | 建议 | 说明 |\n| --- | --- | --- |\n| `strict` | 开 | **≥6.0 默认 true**；5.x 必须自己写 `"strict": true` |\n| `target` | `ESNext` 或当前稳定 ES | 6/7 默认已是较新 ES；Vite 还会再处理 |\n| `module` | `ESNext` | **≥6 默认 `esnext`** |\n| `moduleResolution` | 应用用 **`bundler` ≥5.0**；发 npm 的库看 `nodenext` | 决定 `import` 怎么找文件 |\n| `jsx` | React 用 `react-jsx` **≥4.1** | 配合 React 17 的新运行时 |\n| `skipLibCheck` | 开 | 不深究依赖里 `.d.ts` 的内部错误 |\n| `isolatedModules` | Vite 按「每个文件单独转译」来理解 | 不能靠 `namespace` 把名字连到另一个文件 |\n| `noEmit` | Vite 应用开 | 只检查，不写出 JavaScript |\n| `types` | 把要用的 `@types` 写清楚 | **≥6 默认 `[]`，不再自动灌入全部 `@types`** |\n| `rootDir` | 源码在 `src/` 就写 `"./src"` | **≥6 默认是 tsconfig 所在目录** |\n\nReact 应用里，模块和 JSX 常常一起写：\n\n```json\n{\n  "compilerOptions": {\n    "module": "ESNext",\n    "moduleResolution": "bundler",\n    "jsx": "react-jsx"\n  }\n}\n```\n\n这是在干什么：按现代的 ESM 解析模块，并把 JSX 交给 React 17 之后的新运行时，组件文件就不必再 `import React`。\n\n`bundler`（**≥5.0**）是给 Vite、webpack 用的。它允许你在导入路径里写扩展名，也不按 Node 那套导出字段去卡。要发布到 npm、让 Node 直接加载的库，用 `nodenext`（`module: nodenext` 从 **4.7** 起）。\n\n类型和值要分开导入。`verbatimModuleSyntax`（**≥5.0**）会检查这件事。\n\n```ts\nimport type { User } from \'./user\';\nimport { getUser } from \'./user\';\n```\n\n这是在干什么：`User` 只在类型里出现，所以用 `import type`；`getUser` 运行时真的要调用，所以用普通导入。\n\n如果 `User` 只是类型，却写成 `import { User }`，类型擦掉之后会留下一句运行时的 import。那个导出在 JavaScript 里并不存在，跑起来就会失败。同一行混写也可以：`import { type User, getUser } from \'./user\'`。\n\n**≥6** 时，`types` 默认是空数组。用到的全局类型必须自己列出。以前的行为相当于 `"types": ["*"]`，会把 `node_modules/@types` 全部收进来。\n\n```json\n{\n  "compilerOptions": {\n    "types": ["vite/client"]\n  }\n}\n```\n\n这是在干什么：告诉编译器只带上 Vite 的全局类型，这样 `import.meta.env` 这类名字才有类型。\n\n还有一个 6 起默认打开的检查：`noUncheckedSideEffectImports`。\n\n```ts\nimport \'./setup\';\n```\n\n这是在干什么：这个文件被当成只有副作用的导入；6 会确认它真的能解析到一个模块。\n\n`rootDir` 也变了。6 起默认是 `tsconfig.json` 所在的目录（`./`）。源码如果都在 `src/`，写成 `"rootDir": "./src"`，旁边的脚本才不会被算进同一棵源码树。`target` 在 6/7 默认已经靠近当前稳定的 ES（紧挨着 `esnext` 的那一档，例如 ES2025）。Vite 之后还会再转一层，所以应用里写成 `ESNext` 即可。\n\n最常见的一个错：类型只用普通 `import` 引进来。`verbatimModuleSyntax` 打开后，检查失败；就算检查被跳过，擦除类型后运行时也会留下一句非法导入。\n\n## 中级\n\n真正开一个 Vite + React 应用时，把初级那些选项放进同一份 `tsconfig`。再加本仓库会打开的三项：类型导入必须分开、禁止擦不掉的语法、允许在源码里写 `.ts` 扩展名。\n\n```json\n{\n  "compilerOptions": {\n    "target": "ESNext",\n    "module": "ESNext",\n    "moduleResolution": "bundler",\n    "jsx": "react-jsx",\n    "strict": true,\n    "noEmit": true,\n    "verbatimModuleSyntax": true,\n    "erasableSyntaxOnly": true,\n    "allowImportingTsExtensions": true,\n    "types": ["vite/client"],\n    "paths": { "@/*": ["./src/*"] }\n  }\n}\n```\n\n这是在干什么：`tsc` 按 Vite 的方式检查这棵源码，不写出 JavaScript；`@/*` 指向 `./src/*`。\n\n`allowImportingTsExtensions`（**≥5.0**）允许 `import \'./a.ts\'`。打包器认得这个路径。`tsc` 自己要是还负责生成 `.js`，就不能这么写，所以它必须和 `noEmit` 一起用，或者改成只生成声明文件（`emitDeclarationOnly`）。\n\n`erasableSyntaxOnly`（**≥5.8**）只留下能被抹掉的语法。`enum`、`namespace`、构造函数的参数属性都会报错。原因是 esbuild、Oxc、swc 也会转同一份 TypeScript。它们不负责把 `enum` 编成 `tsc` 那种运行时对象。只让一种工具做「会留下代码的语法」，检查才和产物一致。\n\n`paths` 的值写成 `./src/*` 这种以 `./` 开头的路径。**不要再写 `baseUrl`。** 6 把它标成弃用，**7.0 已经删掉**。`paths` 只影响 `tsc` 和编辑器怎么找文件。Vite 还要在 `resolve.alias` 里配一份同样的别名，否则编辑器能跳转，页面打包时找不到模块。细节见 [和本仓库](./04-this-repo.md)。\n\n什么时候用这份配置：浏览器里的 Vite 应用，类型检查交给 `tsc`，产物交给打包器。什么时候别用：要发到 npm、让 Node 按 ESM/CJS 规则加载的库。那种包用 `nodenext`，不要抄 `bundler`，也不要写 `types: ["vite/client"]`。纯 Node 包不要加 `DOM`。源码在子目录时，再补一行 `"rootDir": "./src"`。\n\n`"type": "module"` 的包，`.ts` 按 ESM 来想。`require()` 属于 CJS。新代码不要混在同一个文件里。\n\n## 高级\n\n仓库变大以后，会把每个包分成自己的 `tsconfig`，再用引用串起来。这是 Project References（**≥3.0**）。现在用不上也没关系。你只改一个应用里的函数时，不必自己加。\n\n```json\n{\n  "references": [{ "path": "./packages/foo" }]\n}\n```\n\n这是在干什么：告诉 `tsc`，当前工程依赖 `./packages/foo` 那一份配置；子项目要打开 `composite`。\n\n本仓库用 `tsc -b`（build mode）做各应用的 typecheck。`-b` 会按引用的顺序检查。日常命令是这些：\n\n```bash\ntsc --noEmit\ntsc -b\ntsc -b --pretty false\n```\n\n第一行只检查、不产出。第二行按 references 构建检查信息。第三行关掉彩色，方便日志里阅读。\n\n**≥7.0** 的原生 `tsc` 还有并行旗标：`--checkers 8` 提高类型检查的 worker 数（默认 4，更吃内存），`tsc -b --builders 2` 让多个项目同时建，`--singleThreaded` 则全部改回单线程，用来和 6 对比，或限制 CI 的核数。`--builders` 和 `--checkers` 会相乘，笔记本上不要开得很大。本仓库还在 6，这些旗标现在用不上也没关系。\n\n老的 CJS 库有时用 `export =` 导出。那种声明要写成 `import fs = require(\'fs\')`，或打开 `esModuleInterop`。新代码在 `nodenext` 或 `bundler` 下直接写：\n\n```ts\nimport fs from \'node:fs\';\n```\n\n这是在干什么：按现在的 ESM 写法导入 Node 内置模块。你会在旧教程里看见 `require`，知道它属于上一套模块格式就行。\n\n## 看完你应该能\n\n- 写一份带 `strict` 和 `noEmit` 的 `tsconfig`，并说明 `tsc` 不会因此生成 `.js`。\n- 把 `moduleResolution` 设为 `bundler`，把 React 的 `jsx` 设为 `react-jsx`。\n- 把只作类型用的名字改成 `import type`。\n- 给 `@/*` 写一条以 `./src/*` 开头的 `paths`，并记得 Vite 的 `resolve.alias` 也要改。\n- 说明 `erasableSyntaxOnly` 打开时，`enum` 会被拒绝。\n',ue='# 4. 本仓库的 TypeScript\n\n根 `package.json` 和 `@packages/openapi` 都把 TypeScript 锁在 **`typescript: ~6.0.3`**。这仍是 JavaScript 版的 `tsc`，带 `import \'typescript\'` 这套编译器接口。共享配置在 `packages/ts-config/`。`@hey-api/openapi-ts` 直接使用这一份 6.0.3。\n\n## 入门\n\n你在应用里写的 `tsconfig.json` 不用从头配。它继承 `packages/ts-config/`，再补上这个应用自己的别名。例如 blog 的配置是 `extends: "@packages/ts-config"`。\n\n已经显式打开的有 `strict`、`module: ESNext`、`noUncheckedSideEffectImports`。别名只用 `paths`，值写成 `./src/*`。6 把 `baseUrl` 标成弃用，7 会直接删掉，所以这里不再写。\n\n锁版本的那一行是：\n\n```json\n{\n  "devDependencies": {\n    "typescript": "~6.0.3"\n  }\n}\n```\n\n结果：安装之后得到的是 6.0.3 这一支 JavaScript 编译器，不是 7 的原生二进制。类型规则按 6 来，工具也能 `import \'typescript\'`。\n\n这一层可以不管 `Deno.serve` 的声明、两份 TypeScript 怎么并存、以及 7 的 `--checkers`。先知道配置从共享文件来，版本不要自己改到 7。\n\n## 初级\n\n每天写页面，按下面的约定就和仓库一致。`packages/ts-config/tsconfig.base.json` 里已经打开的开关，决定了你能写什么。\n\n| 选项 | 这里的值 | 你写代码时意味着 |\n| --- | --- | --- |\n| `target` / `module` | `ESNext` | 按当前的 ESM 来写 `import` / `export` |\n| `moduleResolution` | `bundler`（**≥5.0**） | 交给 Vite 那种打包器来找文件 |\n| `allowImportingTsExtensions` | `true` | 源码里可以写 `import \'./a.ts\'` |\n| `verbatimModuleSyntax` | `true` | 类型必须 `import type` |\n| `erasableSyntaxOnly` | `true`（**≥5.8**） | 不要 `enum`、`namespace`、构造函数参数属性 |\n| `noEmit` | `true` | `tsc` 只检查 |\n| `strict` | `true` | `null` 和漏写字段会报错 |\n| `noUncheckedSideEffectImports` | `true` | `import \'./setup\'` 这种路径必须真能解析 |\n| `skipLibCheck` | `true` | 不深挖依赖声明文件内部的错误 |\n\n前端那一份再加浏览器需要的三项：`lib` 是 `ESNext` 和 `DOM`，`types` 是 `["vite/client"]`，`jsx` 是 `react-jsx`（React **≥17** 的新运行时，组件不必 `import React`）。\n\n组件的 props 用 `type` 或 `interface` 写在参数上。\n\n```ts\ntype Props = { title: string };\n\nfunction Card(props: Props) {\n  return props.title;\n}\n```\n\n这是在干什么：调用 `Card` 时少了 `title` 就会报错；不必包一层 `React.FC`。\n\n生成出来的 SDK 已经是 TypeScript。从 `@packages/openapi` 拿类型，直接当作参数和返回值。不要再包一层 `any`，也不要手写一套平行的字段。\n\n```ts\nimport type { Props } from \'./card\';\n\nfunction show(props: Props) {\n  return props.title;\n}\n```\n\n这是在干什么：`Props` 只在类型位置出现，所以整行用 `import type`；这是 `verbatimModuleSyntax` 打开后的日常写法。\n\n能收窄就收窄。`as` 只留在你确实比编译器知道得更多的那一行，例如某个 DOM API 的返回值。查询结果可能是 `null` 时，先用 `if` 把空值排除。\n\n```ts\nfunction textOf(el: HTMLElement | null) {\n  if (!el) return \'\';\n  return el.innerText;\n}\n```\n\n这是在干什么：判断过不是 `null` 之后再读 `innerText`，避免使用 `el!` 或 `as HTMLElement`。\n\n路径别名在应用自己的 `tsconfig` 里写，值以 `./` 开头：\n\n```json\n{\n  "compilerOptions": {\n    "paths": { "@/*": ["./src/*"] }\n  }\n}\n```\n\n这是在干什么：让 `@/组件` 指向当前应用的 `./src/组件`；这里不写 `baseUrl`。\n\n最常见的一个错：`paths` 改了，`vite.config.ts` 里的 `resolve.alias` 没改。编辑器能跳进去，页面一跑就找不到模块。两处要一起改。\n\n## 中级\n\n一个应用真正接上共享配置时，长得像 blog 这样：继承仓库的基线，只追加自己的别名，并把入口范围圈在这个应用里。\n\n```json\n{\n  "extends": "@packages/ts-config",\n  "compilerOptions": {\n    "paths": {\n      "@/*": ["./src/*"]\n    }\n  },\n  "include": ["src", "vite.config.ts", "types.d.ts"]\n}\n```\n\n这是在干什么：检查规则用仓库统一的那份；`@/*` 只在这个应用里指向它自己的 `src`；`vite.config.ts` 也纳入检查。\n\nVite 不读 `paths`。blog 的 `vite.config.ts` 里，`resolve.alias` 把 `@` 指到 `path.resolve(__dirname, \'src\')`。你新增一个别名时，`tsconfig` 的键和 Vite 的键要是同一个前缀，目标都要落到同一目录。只改其中一处，类型检查和页面会各认各的。\n\n改完到仓库根执行 `pnpm typecheck`。根脚本用 turbo 跑各应用以及 `@packages/openapi` 的 typecheck。应用脚本本身是 `tsc -b --noEmit`。\n\n打包成功只说明打包器把 JavaScript 交出去了。类型对不对，看这条命令。`noEmit` 已经打开，它不会往 `dist` 里写一份重复的编译结果。\n\n什么时候用这套接法：新页面、新别名、或者你在怀疑「编辑器红了但页面还能开」。什么时候别用：同一个目录里的文件，用相对路径 `./card` 就够，不必为了一次引用去加别名。也不要把 `baseUrl` 加回配置。6 会警告，7 会直接不认。\n\n`@packages/openapi` 的依赖同样是 `~6.0.3`。生成步骤用的 `@hey-api/openapi-ts` 就吃这份编译器接口。调用生成结果时，沿着生成的类型往下写。发现字段对不上，回到 API 的描述重新生成，而不是在调用处改成 `any`。\n\n## 高级\n\n本仓库停在 6.0.3，是工具链的决定，不是类型不够用。现在用不上也没关系，你先不要改版本号。\n\n第一，不升 7。7.0 没有稳定的 `import \'typescript\'`。`@hey-api/openapi-ts` 的稳定版还要这套接口。7.1 才计划另一套新的 API，和现在不是同一个。官方那种「`typescript` 指向 6、另装一个 7 的 `tsc`」的并存方式，这里不采用。\n\n第二，别名已经按 7 的规则写好了：没有 `baseUrl`，`paths` 以 `./` 开头。把 `baseUrl` 加回去，6 里是弃用警告，7 里会被删掉。\n\n第三，后端有一处 `Deno.serve` 的声明，补的是「选项在前、处理函数在后」这一重载。前端页面碰不到它。你在 `apps/` 里写组件时，可以当没看见。\n\n```ts\nDeno.serve({ port }, handler);\n```\n\n这是在干什么：先传监听选项，再传处理函数；这是仓库里补过的那一种调用顺序。\n\n和 6、7 的默认值、并行旗标有关的说明在 [6.0 与 7.0](./05-ts-6-and-7.md)。真要改编译选项的含义，先看 [编译选项与工程](./03-compiler-and-project.md)。\n\n## 看完你应该能\n\n- 在根 `package.json` 里找到 `typescript: ~6.0.3`，并说出 `@packages/openapi` 用的是同一支。\n- 指出共享配置在 `packages/ts-config/`，应用用 `extends` 接上它。\n- 用 `type` 写一个组件的 props，参数直接解构或读取字段，不写 `React.FC`。\n- 给 `@/*` 配好 `paths`，并在 Vite 的 `resolve.alias` 里指到同一个 `src`。\n- 在仓库根跑 `pnpm typecheck`，知道它会走到各应用的 `tsc -b --noEmit`。\n',de='# 5. TypeScript 6.0 与 7.0\n\n**6.0（2026-03）** 仍是 JavaScript 实现的编译器。这一版用来改默认值、扔掉旧选项。类型系统和 5.9 仍是同源的。\n\n**7.0（2026-07）** 是同一套类型逻辑的 Go 原生移植。预览包曾经叫 `@typescript/native-preview`。7 不是一套新的类型语法。能干净通过 6.0、并且打开 `stableTypeOrdering`、又不设置 `ignoreDeprecations` 的代码，到 7.0 里应按同样的结果通过。\n\n本仓库停在 `~6.0.3`。原因见 [和本仓库](./04-this-repo.md)：`@hey-api/openapi-ts` 还要 `import \'typescript\'`。\n\n## 入门\n\n你现在要会的只有一句：我们用 6，类型写法不用为 7 重学。联合、泛型、`satisfies` 在两边是同一套。\n\n6 改的是「没写某个选项时，编译器替你假定什么」。7 改的是「谁来跑这个检查」：从 Node 里的 JavaScript，换成 Go 写的原生程序。检查结果对齐 6.0。编辑器那边走 LSP。\n\n本仓库的依赖保持这样：\n\n```json\n{\n  "devDependencies": {\n    "typescript": "~6.0.3"\n  }\n}\n```\n\n结果：工作区里的 `tsc` 还是 `node` 跑的 JavaScript 编译器，带编译器接口。它不是 7 的原生可执行文件。\n\n这一层可以不管 `--checkers`、`tsc6`、以及 VS Code 的 TS 7 扩展。先不要把版本改成 `typescript@^7`。\n\n## 初级\n\n就算你不打算升级，6 的新默认也会解释「为什么这份配置要写得这么明」。下面四件是日常会撞上的。\n\n`strict` 在 6/7 默认 true。5.x 里靠「没写就等于 false」放过的 `null`，现在会报错。\n\n```ts\nfunction len(text: string) {\n  return text.length;\n}\n```\n\n这是在干什么：参数只接受字符串；`len(null)` 在 6 的默认检查里会失败。\n\n`types` 默认变成空数组。全局类型不再从 `node_modules/@types` 自动灌进来。旧行为要写 `"types": ["*"]`。本仓库的前端写的是 Vite 那一个。\n\n```json\n{\n  "compilerOptions": {\n    "types": ["vite/client"]\n  }\n}\n```\n\n这是在干什么：只把 Vite 客户端的全局名字加进检查；不写的话，6 不会替你把 `@types` 全收进来。\n\n`rootDir` 默认变成 tsconfig 所在的目录 `./`。源码在子目录时要写明，避免把同级的其他文件算进工程。\n\n```json\n{\n  "compilerOptions": {\n    "rootDir": "./src"\n  }\n}\n```\n\n这是在干什么：声明源码根就是 `./src`，不再用 6 那个「配置文件所在目录」的默认值。\n\n别名不再靠 `baseUrl`。6 弃用它，7 删除它。`paths` 的目标以 `./` 开头。\n\n```json\n{\n  "compilerOptions": {\n    "paths": { "@/*": ["./src/*"] }\n  }\n}\n```\n\n这是在干什么：把 `@/` 映射到当前配置旁边的 `src`，并且不写已经弃用的 `baseUrl`。\n\n同一版里，`module` 的默认成了 `esnext`，不再经常被推断成 `commonjs`。`target` 默认是当前稳定的 ES，也就是紧挨着 `esnext` 的那一档，例如 ES2025。`noUncheckedSideEffectImports` 默认打开。`libReplacement` 默认关掉。`stableTypeOrdering` 默认打开，而且 **7 不能关**。这些和「怎么写一个函数」无关，但会在你打开旧项目时一下子冒出新报错。\n\n最常见的一个错：写上 `"ignoreDeprecations": "6.0"`，警告消失，就当作已经升级完成。被压住的选项在 **7.0 会变成硬错误**。要修掉弃用项，而不是把警告藏起来。\n\n## 中级\n\n真的要把一个 5.x 工程升上去时，顺序是固定的：先到 6，把警告清完，确认没设 `ignoreDeprecations`，并让 `stableTypeOrdering` 保持打开。官方建议不要从 5 直接跳到 7。7 会把 6 弃用的 compiler flag 变成错误。\n\n语言知识点不用重学。你要改的是配置：显式写出 `strict`，把用到的全局 `@types` 列进 `types`，源码在子目录就写 `"rootDir": "./src"`，删掉 6 已经弃用的旗标。默认值对照表在 [版本时间线](./01-version-timeline.md)。\n\n打开旧的 `tsconfig` 时，按这个顺序看：\n\n- 有 `"ignoreDeprecations": "6.0"` 就先删掉，让警告重新出现，再逐条改掉对应选项。\n- 有 `baseUrl` 就删掉，把 `paths` 改成以 `./` 开头。本仓库已经是这样。\n- `types` 没写时，6 会当成 `[]`。前端写上 `vite/client`。Node 脚本写上 `node`。不要为了恢复旧行为就写 `"*"`，除非你确定需要全部全局类型。\n- `strict` 没写时，6 会当成 `true`。新的红线在 6 里改完，再考虑 7。\n\n`stableTypeOrdering` 让同一处类型打印出来的成员顺序保持稳定。7 不能关掉它。如果有脚本在比较错误信息里的类型文本，升 7 之前先在 6 里打开它看一遍。普通业务代码不用为它改写法。\n\n有的仓库升 7 是为了速度，可是 eslint、Vue、Svelte、Angular 的语言工具还要 6 的 JavaScript API。官方的过渡是把两份装在一起：\n\n```json\n{\n  "devDependencies": {\n    "@typescript/native": "npm:typescript@^7.0.2",\n    "typescript": "npm:@typescript/typescript6@^6.0.2"\n  }\n}\n```\n\n这是在干什么：`@typescript/native` 提供 7 的原生 `tsc`；名为 `typescript` 的包实际装的是 6，让 `import \'typescript\'` 和 `tsc6` 仍指向 JavaScript 编译器。\n\n什么时候用：工具链离不开 6 的编程接口，同时又想用 7 来跑命令行检查。**7.1** 计划另给一套新 API，和现在这套不是同一个，所以 7.0 不能单装一份就覆盖所有工具。\n\n什么时候别用：本仓库。我们让 `typescript` 这个名字就指向 `~6.0.3`，不拆成两份。`@hey-api/openapi-ts` 直接使用这份 6.0.3。Oxlint 负责 JS/TS 的 lint，这里不跑 typescript-eslint 的 type-aware 规则，所以「eslint 还要 6」这一条比 Vue 单文件组件的仓库轻。即便如此，生成 SDK 的工具仍要编译器接口，版本就停在 6。\n\n装 7 的命令是 `pnpm add -D typescript@^7`。那样做之后，工作区里的 `tsc` 会变成原生可执行文件，不再是 `node tsc.js`。编辑器方面，VS Code 有 TS 7 专用扩展，以各编辑器自己的文档为准。本仓库不要执行这条安装。\n\n## 高级\n\n7 快在实现，不在语法。现在用不上也没关系。官方在 vscode、sentry 那类仓库上，全量 `tsc` 大约是 **8–12 倍**。内存往往略降。编辑器从打开文件到第一条红线，也会快一个数量级。解析、检查、产出可以并行。`tsc -b` 可以多个项目一起建。`--watch` 换了文件监视（Parcel watcher 的 Go 移植），大的 `node_modules` 上更省。\n\n并行靠三个旗标。默认已经有并行，不必第一天就改。\n\n| 旗标 | 作用 | 注意 |\n| --- | --- | --- |\n| `--checkers N` | 类型检查 worker，默认 **4** | 加大会变快，也更吃内存；结果偶尔和顺序有关时，把 N 固定住 |\n| `--builders N` | `tsc --build` 同时建几个 project | 会被工程之间的依赖卡住；和 checkers **相乘** |\n| `--singleThreaded` | 全部改成单线程 | 用来对比 6、调试，或在小机器的 CI 上限制核数 |\n\n```bash\ntsc --checkers 4 --builders 4\n```\n\n这是在干什么：4 个检查 worker，再乘上 4 路项目构建；理论上检查器会很多，笔记本和小的 CI 不要这样开。\n\n速度变了，命令的分工没变。`tsc --noEmit` 仍然只检查。`tsc -b` 仍然按 project references 走。你在 6 里用的这些名字，到 7 还在，只是多了上面的并行旗标。\n\nesbuild、Oxc、swc 做的是转译和打包，默认不做完整的类型检查。7 仍然是会完整检查的 `tsc`，只是实现从 JavaScript 换成了 Go，用来补「检查太慢，所以大家只在 CI 里跑 tsc」这个缺口。\n\nVite 8 的生产构建照样用 Oxc/Rolldown 产出 JavaScript。`pnpm typecheck` 仍应跑 `tsc`，不论那份 `tsc` 是 5、6 还是 7。打包通过，不能代替类型检查。\n\n## 看完你应该能\n\n- 用一句话说清：6 改默认值，7 把同一套检查换成 Go 实现。\n- 列出升到 6 时要写明的三件事：`strict`、`types`、源码在子目录时的 `rootDir`。\n- 说明 `"ignoreDeprecations": "6.0"` 只是暂时压警告，这些选项在 7 里会变成错误。\n- 读懂「`typescript` 指向 6、另装 7」那段依赖，并说明本仓库为什么保持 `~6.0.3` 单份安装。\n- 说出页面打包和 `pnpm typecheck` 是两条线，打包器不代替 `tsc`。\n',fe="# TypeScript\n\n给会一点 JavaScript 的人补类型和编译选项。本仓库的 `tsc` 是 **`typescript: ~6.0.3`**（JavaScript 编译器，带编译器接口）。7.x 是 Go 原生编译器，稳定版还没有 `import 'typescript'` 这套接口，`@hey-api/openapi-ts` 用不上，所以先不升。\n\n官方：[typescriptlang.org](https://www.typescriptlang.org/) · [7.0 公告](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) · [6.0 公告](https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/)\n\n## 怎么读\n\n| 顺序 | 文档 | 版本基线 |\n| --- | --- | --- |\n| 1 | [版本时间线](./01-version-timeline.md) | 1 → **7.0** |\n| 2 | [类型系统](./02-type-system.md) | 基础全程；`satisfies` **≥4.9** |\n| 3 | [编译选项与工程](./03-compiler-and-project.md) | `strict`；`bundler` **≥5.0**；6/7 新默认 |\n| 4 | [和本仓库](./04-this-repo.md) | 6.0.3 + Vite |\n| 5 | [6.0 与 7.0](./05-ts-6-and-7.md) | **6 = 默认值过渡；7 = 原生编译器** |\n\n下面四层是阅读顺序。每一层只要求你会一件事，并指到对应的章。\n\n## 入门\n\n这一层只要会：给参数写上类型，并记住本仓库用 **6.0.3**。\n\n类型在检查的时候起作用。打包进浏览器的仍是 JavaScript。先看 [类型系统](./02-type-system.md) 开头的小函数。再看 [版本时间线](./01-version-timeline.md) 开头那张表里 **6.0** 那一行，确认我们锁的是 `~6.0.3`。\n\n```ts\nfunction hi(name: string) {\n  return 'hi ' + name;\n}\n\nhi('Ada');\n```\n\n结果：`hi('Ada')` 得到字符串 `hi Ada`。`name` 如果换成数字，编辑器会标红。\n\n这一层可以不管泛型、`tsconfig` 的细项、6 和 7 的差别。表里 1.0 到 5.9 的每一行，现在不必背。\n\n## 初级\n\n这一层只要会每天写函数时用到的类型，以及两个会改变报错的开关。\n\n去 [类型系统](./02-type-system.md) 的「初级」：联合类型、可选字段、用 `typeof` 把范围变小。去 [编译选项与工程](./03-compiler-and-project.md) 的「初级」：`strict` 在 **6/7 默认 true**；Vite 应用把 `moduleResolution` 设成 `bundler`（**≥5.0**）。\n\n最短路径就这四步：打开 `strict` → 会写联合 → 知道泛型是「先留一个空位」→ 配置里用 `bundler`，并且不要写 `enum`。\n\n这一层可以不管 Project References、`--checkers`、条件类型。只改一个函数的参数时，读完第 2 章的初级就可以动手。\n\n最常见的一个错：一报错就标成 `any`。红线没了，这段代码的类型也没了。\n\n## 中级\n\n这一层只要会把类型和本仓库的配置接上。你要改别名、改 `tsconfig`、或接生成出来的 SDK 时再读。\n\n去 [和本仓库](./04-this-repo.md)。共享配置在 `packages/ts-config/`。根 `package.json` 和 `@packages/openapi` 都锁着 `typescript: ~6.0.3`。别名 `@` 要改两处：`tsconfig` 的 `paths`，以及 `vite.config.ts` 的 `resolve.alias`。`paths` 的值以 `./` 开头。不再写 `baseUrl`。\n\n去 [编译选项与工程](./03-compiler-and-project.md) 的「中级」看一份能照着对的编译选项。类型导入写成 `import type`（`verbatimModuleSyntax`，**≥5.0**）。`erasableSyntaxOnly`（**≥5.8**）会禁止 `enum`。`noEmit` 打开时，`tsc` 只检查，不生成 JavaScript。\n\n检查命令是仓库根的 `pnpm typecheck`。它会跑各应用的 `tsc -b --noEmit`。\n\n什么时候沿这层往下读：改配置、加路径别名、升级依赖之前。什么时候别用：给一个已经写好的函数补一个 `number` 参数。那种改动不必先把工程章读完。\n\n## 高级\n\n这一层只要知道 6 和 7 各改了什么，避免误升版本。去 [6.0 与 7.0](./05-ts-6-and-7.md)，再回头看 [版本时间线](./01-version-timeline.md) 里 6.0 和 7.0 那两行。\n\n6（2026-03）仍是 JavaScript 编译器，改的是默认值和弃用项。7（2026-07）是 Go 原生编译器，检查结果对齐 6。7.0 没有稳定的编译器接口。需要 `typescript-eslint` 这类工具时，7 还要和 6 并存。本仓库用 Oxlint，并且 `@hey-api/openapi-ts` 要直接使用 6.0.3，所以不升。\n\n升 7 之前要先在 6 里清掉弃用选项。`ignoreDeprecations` 压住的警告，到 7 会变成硬错误。\n\n现在用不上也没关系。写页面不用记 `--checkers`，也不用在依赖里装两份 TypeScript。\n\n## 看完你应该能\n\n- 指出本仓库的 `tsc` 是 `typescript: ~6.0.3`，并说出先不升 7 的原因。\n- 按上面的表打开 [类型系统](./02-type-system.md)，给函数参数加上类型。\n- 写出一个 `string | number`，并用 `typeof` 分成两支。\n- 加路径别名时，同时改 `tsconfig` 的 `paths` 和 Vite 的 `resolve.alias`。\n- 要查「某个写法从哪一版开始」时，打开 [版本时间线](./01-version-timeline.md)，而不是靠猜。\n",pe=`# 1. Vite 版本时间线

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

## 入门

看表先找粗体的 **8.0 / 2026**。本仓库根依赖是 \`vite: ^8.0.1\`，就落在这一行。1.x 还绑着 Vue，2.0 之后才框架无关。你写 React 应用，对上 2.0 以后即可，不必回去翻 1.x。

\`\`\`bash
vite --version
\`\`\`

打印出 8.x，就按最后一行读文档：生产打包和依赖预构建都是 Rolldown，转译是 Oxc。

## 初级

每天改配置时，用 8 相对 7 的改名表，不要混用旧键。

| 7 及以前 | 8 |
| --- | --- |
| \`build.rollupOptions\` | \`build.rolldownOptions\`（旧键会兼容一阵） |
| \`optimizeDeps.esbuildOptions\` | \`optimizeDeps.rolldownOptions\` |
| \`esbuild: { jsxInject }\` | \`oxc: { ... }\` |
| \`transformWithEsbuild\` | \`transformWithOxc\` |

新代码写成这样：

\`\`\`ts
export default {
  build: {
    rolldownOptions: {
      output: { chunkFileNames: 'js/[name]-[hash].js' },
    },
  },
};
\`\`\`

生产文件名交给 Rolldown。旧键 \`rollupOptions\` 还会映射一段时间，随后弃用。

\`\`\`ts
export default {
  optimizeDeps: { rolldownOptions: {} },
};
\`\`\`

依赖预构建的选项走这个新字段。没有报错就不要往对象里填。

插件钩子尽量保持和 Rollup / Vite 兼容，多数社区插件仍能用。

**最常见的错：** 升级到 8 以后，还按博客改 \`build.rollupOptions\` 或 \`esbuild\`。页面也许还能编过，但你改的不是现在这条链。新字段用上表右边那一列。

## 中级

读老项目时，用表把「那一年的 Vite」翻译成「底下是谁在打包」。

| 你在表里看到 | 配置上意味着 |
| --- | --- |
| **5.0**（2023-11） | 生产打包是 Rollup 4，Node 要 18+ |
| 6（2024-11） | 有 Environment API，能区分 client、ssr、自定义环境 |
| 7（2025） | 仍是过渡版，要用 Rolldown 得另装 \`rolldown-vite\` |
| **8.0**（2026） | 默认就是 Rolldown，不必再装预览包 |

本仓库各应用的 \`apps/*/vite.config.ts\` 按 8 写。6 的多环境、7 的 \`rolldown-vite\` 都不要搬进现有配置。Node 低于 18 时，先升级 Node，Vite 5 起就有这条线。

\`\`\`bash
node -v
\`\`\`

版本号大于等于 18，才和表里 5.0 之后的行匹配。

配套包也按这个前提用，不必为了「对齐旧 Vite」换掉：

| 包 | 说明 |
| --- | --- |
| \`@vitejs/plugin-react\` | Babel 或 oxc/swc 做 Fast Refresh；本仓库在用 |
| \`@vitejs/plugin-vue\` | Vue 3 SFC |
| \`vite-plugin-qiankun\` | 本仓库子应用 |
| Vitest | 测试，配置可与 Vite 共享 |

什么时候对照这张表改配置：从 7 或更早的示例迁到本仓库，或依赖声明不是 \`^8\`。什么时候别动：应用已经是 Vite 8，插件也能热更新，就不要为了表里的 6、7 去改 \`plugins\`。

## 高级

只有在做工具链迁移、或插件在 8 上行为变了时，才需要往下看。现在业务配置能跑，用不上也没关系。

Vite 7 那一行的 \`rolldown-vite\` 是预演包。已经在 8 上，就继续用正式的 \`vite\`，不要两个一起装。

\`\`\`ts
export default {
  optimizeDeps: {
    rolldownOptions: {},
  },
};
\`\`\`

这是依赖预构建的出口，对应改名表里的 \`optimizeDeps.rolldownOptions\`。预构建没有报错就留空，甚至整段都别写。社区插件若失败，先看它是不是依赖了 Rollup 的内部实现，而不是先降回 Vite 7。

## 看完你应该能

- 把本仓库的 Vite 8 指到表里 **8.0 / 2026** 那一行。
- 说出 8 之前生产打包是 Rollup、依赖预构建是 esbuild，8 起换成 Rolldown 和 Oxc。
- 把旧字段 \`rollupOptions\`、\`esbuild\` 换成表里的新字段。
- 看到 Vite 5、6、7 的旧配置时，知道哪些是历史能力，不往本仓库里抄。
- 用 \`vite --version\` 和 \`node -v\` 核对表上的版本前提。
`,me="# 2. 开发与生产\n\nVite 是本仓库前端应用的开发服务器，也负责打出上线包。开发时浏览器按 ESM 来要文件，源码几乎不合成一个大包；生产才打包。打给别人 `import` 的库用 Rollup 或 tsup，不从这里开始。\n\n## 入门\n\n本地做页面、要热更新时用它。在应用目录启动：\n\n```bash\nvite\n```\n\n终端给出本地地址。浏览器打开后能看到页面；你保存 `src` 里的文件，通常只更新改过的模块。\n\n一次打开页面，大致是这三步：\n\n1. 浏览器请求 `/src/main.tsx`。Vite 把 TypeScript、JSX 转成浏览器能执行的模块。Vite 8 的转换走 Oxc。这一步不把整个应用打成一个文件。\n2. `import` 到的 `react` 来自 `node_modules`。成百上千个小文件会先预构建成少量 ESM，避免瀑布式请求。Vite 2 到 7 用 esbuild，Vite 8 用 Rolldown。\n3. 你再改业务文件，只让这个模块失效，走 HMR，整站不用重打。入口文件有语法错误时，才会整页刷新。\n\n预构建结果在 `node_modules/.vite`。第一次启动会扫依赖，之后会快一截。这和你改组件时的 HMR 不是同一层缓存。\n\n打开开发者工具的网络面板，能看到对 `/src/...` 的多次请求。这就是「开发几乎不打包源码」。若只看到一个 `bundle.js`，那是别的工具，不是这条开发链。\n\n## 初级\n\n每天会动的是端口、代理、环境变量、资源前缀。\n\n**端口**\n\n```ts\nexport default {\n  server: { port: 9000 },\n};\n```\n\n主应用听 9000，方便和子应用、本地反代对上。\n\n**接口**\n\n```ts\nexport default {\n  server: {\n    proxy: { '/api': 'http://127.0.0.1:3000' },\n  },\n};\n```\n\n页面向同源的 `/api` 发请求，由开发服务器转到本机 3000，浏览器不再为这个接口跨域。\n\n**环境变量**\n\n```ts\nconst api = import.meta.env.VITE_API_URL;\n```\n\n只有 `VITE_` 开头的变量会写进客户端代码，其余 `.env` 留在 Node 侧。\n\n**资源前缀**\n\n```ts\nexport default {\n  base: '/main/',\n};\n```\n\n生产包里的 JS、CSS 都会从 `/main/` 加载，对应本仓库的子路径部署；本地开发一般是 `/`。\n\n**最常见的错：** 把密钥写成 `VITE_TOKEN`。它会进浏览器能下载的包。密钥留在服务端。构建期要写进前端的公开标记，用 `define` 注入。本仓库的部署标签就是这样放进去的，不走 `VITE_`。\n\n`.env`、`.env.production` 按模式加载。代码里用 `import.meta.env.DEV`、`PROD`、`MODE` 区分环境。配置文件里要读同一套变量时，用 `loadEnv(mode, envDir)`。改了 `.env` 却没生效，先看名字有没有 `VITE_`，再重启一次 `vite`。开发服务器不一定会热替换全部 env。\n\n依赖升级后页面还是旧包：预构建缓存还在。执行 `vite --force` 会丢掉 `node_modules/.vite` 再启动，从而重做依赖预构建。业务源码的 HMR 不需要每次都加它。\n\n## 中级\n\n开发快，是因为源码还是散模块。上线不能把几千个源文件直接交给用户，请求数和重复代码都扛不住。`vite build` 在 `dist/` 生成带内容 hash 的 JS 和 CSS。文件内容变了，hash 就变，长缓存才不会串。\n\nVite 8 的生产链是 Rolldown，和开发期的预构建是同一套打包语义。Vite 2 到 7 是 Rollup 打包、esbuild 压缩。看旧文章时先对版本，再抄字段。\n\n`base` 写错时的现象很固定：HTML 能打开，网络里 `/assets/index-xxxx.js` 是 404，因为文件实际在 `/main/assets/`。先改 `base`，不要先改业务组件。\n\n包大了以后才拆块。15 行以内的生产配置：\n\n```ts\nimport { defineConfig } from 'vite';\n\nexport default defineConfig({\n  base: '/main/',\n  build: {\n    outDir: 'dist',\n    rolldownOptions: {\n      output: {\n        manualChunks: { vendor: ['react', 'react-dom'] },\n      },\n    },\n  },\n});\n```\n\n- `base`：产物里资源 URL 的前缀。本仓库生产常用 `/main/` 这类子路径。\n- `outDir`：输出目录，默认也是 `dist`。\n- `rolldownOptions`：交给 Vite 8 的打包器，不是再装一个 Rolldown 应用。\n- `manualChunks.vendor`：把 React 放进单独的块。业务变了，用户可以继续用缓存里的 React。\n\n什么时候用这段：要部署到子路径，而且 React 很大、希望长期缓存。什么时候别动：应用还小，拆一块省不下多少；或者 `apps/main/vite.config.ts` 已经用 `@packages/vite-build-utils` 的 `appManualChunks` 统一拆过。再写一份 `manualChunks` 会盖掉仓库的拆法，chunk 名字对不齐。\n\n`build.rolldownOptions.output.manualChunks` 就是在配打包器。插件上的 `transform`、`resolveId` 也来自同一套模型，发生在解析路径和改写模块的时候。需要兼容旧浏览器时再看 `build.target`（例如 `es2015`）。默认能跑就不要改目标。\n\n本地先跑一次 `vite build`，再看 `dist` 里的文件名是否带 hash、HTML 里的地址是否带上 `base`。开发服务器看起来正常，不能代替这一步。\n\n## 高级\n\n库模式和给 Node 的 SSR 包是后面才开的开关。当前做浏览器里的应用，用不上也没关系。\n\n```ts\nexport default {\n  build: {\n    lib: {\n      entry: 'src/index.ts',\n      formats: ['es'],\n    },\n    rolldownOptions: {\n      external: ['react', 'react-dom'],\n    },\n  },\n};\n```\n\n`build.lib` 打的是供别人引用的单入口，React 留在包外面。业务站点不要开它，否则就不是「一个应用 + 一个 HTML」了。很多库会改用 tsup 或 tsdown，不一定经过 Vite。\n\n另一件事是 `build.ssr`，指向 Node 入口，例如 `src/entry-server.ts`。产物给服务器执行。本仓库日常就是浏览器这条 `vite` / `vite build`。\n\n插件钩子、自定义中间件放在配置那篇。这里只要记住：开发和生产可以是同一份 `vite.config.ts`，用 `command` 区分 `serve` 和 `build`。\n\n## 看完你应该能\n\n- 执行 `vite`，在网络面板里指出源码模块和依赖预构建不是同一种请求。\n- 把端口改成 9000，并把 `/api` 代理到本机接口。\n- 用 `VITE_` 把地址传给页面，并确认密钥没有进客户端。\n- 执行 `vite build`，在 `dist/` 里核对 hash 和 `base`。\n- 判断该不该写 `manualChunks`，还是继续用仓库里的 `appManualChunks`。\n",he="# 3. 配置、插件、本仓库\n\n应用怎么被编译，上一篇已经走过。这篇只解决一件事：打开 `vite.config.ts` 时改哪几行。本仓库根上是 `vite: ^8.0.1`，每个应用一份 `apps/*/vite.config.ts`。\n\n## 入门\n\n配置用 `defineConfig`，类型提示会跟着 Vite 8 的字段走。最小的一份：\n\n```ts\nimport { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\n\nexport default defineConfig({\n  plugins: [react()],\n});\n```\n\n加上 `@vitejs/plugin-react` 之后，JSX 能转换，组件修改走 Fast Refresh。本仓库的 React 应用就用这个插件。Vue 应用才换 `@vitejs/plugin-vue`。\n\n没有这份文件时，`vite` 仍会按默认规则起服务，但别名、端口、生产子路径都对不上本仓库。新应用直接建 `vite.config.ts`，不要只靠命令行参数堆。\n\n## 初级\n\n一周里真正会改的，就是插件、别名、源码映射、预构建缓存。\n\n**React 插件**\n\n```ts\nimport react from '@vitejs/plugin-react';\n\nexport default { plugins: [react()] };\n```\n\n官方插件负责 JSX 和 Fast Refresh。子应用还要再加 `vite-plugin-qiankun`，主应用不要照抄。\n\n**路径别名**\n\n```ts\nexport default {\n  resolve: { alias: { '@': '/src' } },\n};\n```\n\n`import '@/x'` 会落到 `/src/x`。`@style-config` 也要写成和 tsconfig 同一个目标，只改一边编辑器会报红，或者页面找不到文件。\n\n**出错时对上源码**\n\n```ts\nexport default {\n  build: { sourcemap: true },\n};\n```\n\n生产构建会多出 map，浏览器栈能对回 TypeScript。排完错可以关掉，避免把源码公开出去。\n\n**依赖还是旧的**\n\n```bash\nvite --force\n```\n\n这会忽略 `node_modules/.vite` 里的预构建缓存。只改了业务组件时不必加，保存文件就会 HMR。\n\n**最常见的错：** 在 Vite 8 里继续写 `build.rollupOptions`。新代码写 `build.rolldownOptions`。旧键还会兼容一阵，然后弃用。同样，`esbuild: { jsxInject }` 改到 `oxc`，`optimizeDeps.esbuildOptions` 改到 `optimizeDeps.rolldownOptions`。\n\n日志不够时再执行 `vite --debug`，看转换和插件，而不是先把 `manualChunks` 改乱。\n\n从 webpack 迁过来，名词可以这样对：\n\n| webpack | Vite |\n| --- | --- |\n| 开发也打包 | 开发按 ESM 按需编译 |\n| `file-loader` | 源码里 `import` 资源 URL，或把文件放进 `public/` |\n| `DefinePlugin` | `define` / `import.meta.env` |\n| `devServer.proxy` | `server.proxy` |\n| `splitChunks` | `manualChunks`（交给 Rolldown） |\n\n`public/` 里的文件会按原路径拷贝，不经过 `import`。组件里的图片用 `import`，让构建管 hash。不要两套都写同一份文件。\n\n## 中级\n\n本仓库一份能工作的应用配置，控制在 15 行以内：\n\n```ts\nimport { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\n\nexport default defineConfig(({ command }) => ({\n  plugins: [react()],\n  base: command === 'serve' ? '/' : '/main/',\n  resolve: { alias: { '@': '/src' } },\n  server: {\n    port: 9000,\n    proxy: { '/api': 'http://127.0.0.1:3000' },\n  },\n}));\n```\n\n- `command === 'serve'`：本地开发。`build` 时走生产 `base`。`mode` 是另一维，用来区分 `.env.production` 这类文件。\n- `base`：开发是 `/`，生产是 `/main/` 等子路径。写反了，部署后资源 404。\n- `alias`：和 tsconfig 对齐，包含 `@style-config`。\n- `server.port`：主应用 9000。`server.proxy` 把接口转到本机。主应用反代子应用、配合 qiankun 的细节在 `docs/local-dev-whistle-qiankun.md`。\n- `plugins`：React 应用用 `@vitejs/plugin-react`。子应用再加 `vite-plugin-qiankun`，开发和生产才能作为 qiankun 微应用。\n\n`defineConfig` 的回调里还有 `mode`。它决定读哪一份 `.env`。`command` 只区分 `serve` 和 `build`。只改端口和代理时，保持现在这份即可，不必两个参数一起解构。\n\n改完先开开发服务器，确认别名和 `/api`。再跑一次生产构建，看 HTML 里的脚本地址是否带 `/main/`。只看开发服务器，发现不了 `base` 写反。\n\n什么时候用这份形状：新建或改 `apps/*/vite.config.ts` 里的端口、别名、`base`、代理。什么时候别动：拆包已经放在 `apps/main/vite.config.ts`，通过 `@packages/vite-build-utils` 的 `appManualChunks` 写进 `build.rolldownOptions`。不要在每个应用再手写一套 `manualChunks` 盖掉它。`optimizeDeps` 没有报错也别改。qiankun 插件的参数只留在子应用里。\n\n生产文件名和分包如果以后要动，仍然只加 `build.rolldownOptions`，例如把 `react` 和 `react-dom` 放进 `manualChunks`。仓库应用已经接了 `appManualChunks` 时，改那个工具函数，不要两处一起写。\n\n## 高级\n\n自定义插件是 Rollup 那套钩子，外加 Vite 自己的 `configureServer`。业务功能先用现成插件。下面只说明形状，不是仓库里的文件。现在用不上也没关系。\n\n```ts\nexport function stripDebugger() {\n  return {\n    name: 'strip-debugger',\n    enforce: 'pre' as const,\n    transform(code: string, id: string) {\n      if (!id.includes('/src/')) return null;\n      return code.replaceAll('debugger;', '');\n    },\n  };\n}\n```\n\n`resolveId` 决定 `import` 指向哪个文件，`load` 读取内容，`transform` 改代码。`enforce: 'pre' | 'post'` 把插件放到更前或更后。要在开发服务器上挂中间件，用 `configureServer`，这是 Vite 相对 Rollup 多出来的钩子。\n\n库模式 `build.lib`、服务端 `build.ssr` 也是后面才开的。应用要的是 HTML 和 HMR，不要为了「顺便打个包」打开 `build.lib`。外部依赖、声明文件更常交给 tsup 或 Rollup。\n\n## 看完你应该能\n\n- 新建一份带 `@vitejs/plugin-react` 的 `defineConfig`。\n- 把 `@` 配成 `/src`，并对照 tsconfig 检查 `@style-config`。\n- 按 `command` 把开发 `base` 设为 `/`、生产设为 `/main/`。\n- 在主应用里把端口设为 9000，并配好 `server.proxy`。\n- 分清该改 `rolldownOptions`，还是别动已有的 `appManualChunks`。\n",ge="# Vite\n\n**定位：** 前端开发服务器 + 生产打包的胶水层。开发时用原生 ESM，几乎不打包源码；生产再打包。本仓库是 **Vite ^8**：生产和依赖预构建走 **Rolldown**，转换走 **Oxc**，不再默认 esbuild + Rollup。\n\n五个工具各管一截：Vite 管应用的开发服务器（本仓库也用它做生产打包）。Webpack 是更早的应用打包器。Rollup 打库。Rolldown 是 Rust 写的 Rollup 后继。tsup 是包在打包器上面的库打包命令。细节以这篇和另外四篇开头的定位为准。\n\n官方：[vite.dev](https://vite.dev/)\n\n| | 文档 |\n| --- | --- |\n| 1 | [版本时间线](./01-version-timeline.md) |\n| 2 | [开发与生产](./02-dev-and-build.md) |\n| 3 | [配置、插件、本仓库](./03-config-and-repo.md) |\n\n## 入门\n\n先读时间线。这一步只要会认版本：根上的 `vite: ^8.0.1` 对上表里的 **8.0**，就知道该写 `rolldownOptions`，别抄 7 以前的 `rollupOptions`。\n\n```bash\nvite\n```\n\n开发服务器起来后，浏览器按模块要源码，页面能打开。\n\n## 初级\n\n再读[开发与生产](./02-dev-and-build.md)。这一步只要会分清两件事：开发几乎不打包源码，`vite build` 才把应用打进 `dist/`。端口、`/api` 代理、`VITE_` 变量、`base` 会在这篇里改到。\n\n```bash\nvite build\n```\n\n`dist/` 里出现带 hash 的 JS 和 CSS，这就是要部署的包。\n\n```ts\nconst api = import.meta.env.VITE_API_URL;\n```\n\n只有 `VITE_` 开头的变量会进浏览器。密钥不要用这个前缀。\n\n**最常见的错：** 还按 Vite 7 改 `build.rollupOptions`。本仓库是 8，新代码写 `rolldownOptions`。\n\n## 中级\n\n最后读[配置、插件、本仓库](./03-config-and-repo.md)。这一步只要会打开 `apps/*/vite.config.ts`，找到 `plugins`、`base`、`resolve.alias`、`server.proxy`。拆包若已经走 `@packages/vite-build-utils` 的 `appManualChunks`，就不要在每个应用里再写一套。\n\n```ts\nexport default {\n  base: '/',\n  server: { port: 9000 },\n};\n```\n\n本地主应用从 9000 提供页面，资源前缀是 `/`。生产的 `base` 才是 `/main/` 这类子路径。什么时候用：你在改某个应用的端口、别名或 `base`。什么时候别动：拆包已经交给 `appManualChunks`。\n\n## 高级\n\n配置那篇后半的自定义插件、`build.lib`、`build.ssr` 可以先跳过。应用开发用官方的 `@vitejs/plugin-react` 就够。子应用要当 qiankun 微应用时，再看 `vite-plugin-qiankun`。现在用不上自己写插件也没关系。\n\n```ts\nexport default {\n  build: { sourcemap: true },\n};\n```\n\n构建若要对照源码排错，打开 sourcemap；平常发布可以关着。\n\n## 看完你应该能\n\n- 按上表顺序读完三篇，并说清本仓库是 Vite 8，打包引擎是 Rolldown。\n- 在应用目录执行 `vite`，在浏览器里打开开发服务器。\n- 执行 `vite build`，在 `dist/` 里找到带 hash 的产物。\n- 指出 `vite.config.ts` 里端口、代理、`base`、别名各写在哪。\n- 决定拆包该不该动，还是继续用现成的 `appManualChunks`。\n",_e="# 1. Vue 2 版本时间线\n\n查「这行语法我们项目能不能用」时看这页。先对版本号，再写代码。年份和版本保持原样，后面四层讲怎么用这些表。\n\n**大版本**\n\n| 版本 | 时间 | 一句话 |\n| --- | --- | --- |\n| 1.x | 2015 | 早期；和 2 不兼容，可忽略 |\n| **2.0** | 2016-09 | Virtual DOM、组件系统定型，今日「Vue 2」的起点 |\n| 2.1 | 2016 | scoped slot 初版（`slot-scope`） |\n| 2.2 | 2017 | `provide` / `inject`（默认非响应） |\n| 2.5 | 2017-10 | TS 改善、`errorCaptured` |\n| **2.6** | 2019-02 | 槽统一为 `v-slot`、`Vue.observable`、性能 |\n| **2.7** | 2022-07 | 从 3 回移植 Composition API、`<script setup>`、CSS `v-bind` |\n| EOL | **2023-12-31** | 官方不再发功能/常规修复；安全补丁视情况 |\n\n2.x 最后一条维护线是 **2.7**。新特性不会再加。\n\n**API 从哪一版开始**\n\n| 知识点 | 版本 | 说明 |\n| --- | --- | --- |\n| Options API（data/computed/watch/methods） | **≥2.0** | 2 的默认写法 |\n| 单文件组件 `.vue` | **≥2.0** + vue-loader | template + script + style |\n| `v-model` 组件默认 `value` + `input` | **2.x** | 3 改成 `modelValue` + `update:modelValue` |\n| `.sync` | **≥2.3** | 3 删除，改用 `v-model:xxx` |\n| 过滤器 `filters` | **2.x** | 3 删除 |\n| `$on` / `$off` / `$once`（实例事件） | **2.x** | 3 删除（不能当事件总线） |\n| `$listeners` | **2.x** | 3 并进 `$attrs` |\n| `slot-scope` | **≥2.1** | **2.6** 起用 `v-slot`，旧语法仍能跑 |\n| `v-slot` / `#default` | **≥2.6** | 模板上写 `<template #default>` |\n| `provide` / `inject` | **≥2.2** | 2.x 默认不响应；要响应需传 `Vue.observable` 或 `data` 里的对象 |\n| `Vue.set` / `this.$set` | **2.x** | 3 不需要（Proxy） |\n| `Vue.observable` | **≥2.6** | 3 用 `reactive` |\n| `errorCaptured` | **≥2.5** | 子孙组件出错时，父组件可以接住 |\n| Composition API / `<script setup>` | **≥2.7** 内置；更早用 `@vue/composition-api` 插件 | 无 `createApp`、无顶层 await |\n| CSS `v-bind()` | **≥2.7** | 样式里直接用组件里的数据 |\n\n**读迁移时，2 里有、3 里会消失的写法**\n\n| 2.x | 3.x |\n| --- | --- |\n| `new Vue()` | `createApp()` |\n| `Vue.component` 全局注册 | `app.component`，只在当前应用里 |\n| `filters` | 用方法 / computed |\n| `$on` / `$off` 事件总线 | 外部库（mitt）或 provide |\n| `.native` 修饰符 | 监听原生事件直接写在组件上 |\n| `.sync` | `v-model:foo` |\n| `$listeners` | 并入 `$attrs` |\n| 函数式组件的对象写法 | 普通函数组件 |\n| 模板必须单根节点 | 可以多根 |\n\n完整迁移笔记见 [Vue 3：从 2 迁移](../vue3/09-migration-from-v2.md)。\n\n## 入门\n\n版本号回答一个问题：我眼前这行，是不是这个仓库能跑的语法。\n\n入口或任意组件里打印一下：\n\n```js\nimport Vue from 'vue';\nconsole.log(Vue.version);\n```\n\n控制台会出现 `2.6.14` 这种字符串。对照第一张表：2.6 能用 `v-slot`，还没有 2.7 的 `<script setup>`。\n\n`package.json` 里的 `\"vue\": \"^2.6.14\"` 也是同一件事。`^2.6.14` 只会升到 2.6 的补丁，不会自动变成 2.7。\n\n这一层可以先不管：1.x、2.1 和 2.2 的差别、迁移表的每一行。先分清仓库是 2.6 还是 2.7。EOL 那一行表示 2023-12-31 之后官方不再做常规修复，功能停在 2.7。\n\n## 初级\n\n每天看旧文件，用第二张表对语法，不用背。\n\n过滤器只在 2.x 的模板里：\n\n```vue\n<p>{{ price | currency }}</p>\n```\n\n价格会按 `filters.currency` 格式化后再显示。这行不要抄进 Vue 3 的文件，那里已经没有过滤器。\n\n具名插槽的新写法从 2.6 开始：\n\n```vue\n<template v-slot:header>标题</template>\n```\n\n2.6 及以上，这是头部插槽。项目若锁在 2.5，改回 `<template slot=\"header\">`。\n\n`.sync` 从 2.3 开始：\n\n```vue\n<editor :title.sync=\"title\" />\n```\n\n子组件 `$emit('update:title', v)` 时，父组件的 `title` 变成 `v`。Vue 3 里这行写成 `v-model:title`。\n\n补一个后来才有的字段，用 `$set`：\n\n```js\nthis.$set(this.user, 'age', 18);\n```\n\n模板里的 `{{ user.age }}` 会变成 18。这是 2.x 的写法，下一章响应式会讲为什么。\n\n最常见的一个错：没看版本，把 `createApp` 写进 2.6 的入口。2.x 启动用 `new Vue({ render: (h) => h(App) }).$mount('#app')`。\n\n## 中级\n\n写一块真要合进页面的模板前，先用版本号选语法。仓库是 2.6 时，列表插槽这样写：\n\n```vue\n<template>\n  <base-list :rows=\"rows\">\n    <template v-slot:default=\"{ row }\">{{ row.name }}</template>\n  </base-list>\n</template>\n<script>\nexport default {\n  data() {\n    return { rows: [{ name: 'Ada' }] };\n  },\n};\n<\/script>\n```\n\n2.6 及以上会显示 Ada。2.5 及更早没有 `v-slot`，这段要改成 `slot-scope`。\n\n什么时候用这张表：新增插槽、`.sync`、`provide`、`$set` 之前，对一下 `Vue.version`。什么时候别用：仓库已经是 2.7，新文件还去写 `slot-scope`。新文件用 `v-slot`。旧文件里的 `slot-scope` 能跑就先留着。\n\n2.7 才有的 `<script setup>` 不要写进 2.6 的仓库。那一章单独讲，前面的页面继续用 `data` 和 `methods`。\n\n## 高级\n\n旧项目里常见一根事件总线，靠实例上的 `$on`：\n\n```js\nimport Vue from 'vue';\nVue.prototype.$bus = new Vue();\n```\n\n别的组件里 `this.$bus.$on('refresh', this.load)`，某处 `this.$bus.$emit('refresh')`，监听函数会跑。组件销毁时要 `$off`，不然会反复触发。\n\n这套是 2.x 才有的。迁移表里它对应到 Vue 3 的 mitt 或 `provide`。你现在的页面如果都用 props 和 `$emit` 传数据，总线用不上也没关系，读到 `$bus` 再回来查。\n\n另一件后面才碰到的事：函数式组件的对象写法、`.native`、`$listeners`。看到它们，对第三张表，知道升 3 时要换掉。只修一个 2.6 页面的文案时，可以先不改。\n\n## 看完你应该能\n\n- 打印 `Vue.version`，说出这个仓库能不能用 `v-slot` 和 `.sync`。\n- 在模板里看到 `price | currency`，知道这是 2.x 过滤器。\n- 把一段 `slot-scope` 认成旧插槽，并知道 2.6 起的写法是 `v-slot`。\n- 看到 `$set` 或 `$bus`，到表里确认它留在 2、升 3 时会换掉。\n",ve=`# 2. 核心思想与模板

**版本：≥2.0（2016-09）。** 这一章只讲 Vue 2 怎么把数据和页面绑在一起。你会 HTML，也写过几行 JS，就够用。

## 入门

Vue 2 用模板写出页面长什么样。你改的是数据，Vue 去改 DOM。一块界面就是一个带选项的实例，根上用 \`new Vue\` 挂到某个节点。

为什么要管：老项目里每个 \`.vue\` 都是这个形状。入口对不上，后面的指令和组件也读不懂。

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

页面上会显示「你好」。\`{{ title }}\` 读的就是 \`data\` 返回的那个字段。

双花括号会把内容当文本，\`<\` 不会变成标签。入口文件里是 \`new Vue({ render: (h) => h(App) }).$mount('#app')\`，\`#app\` 就是 HTML 里那个空节点。

这一层可以先不管：\`computed\`、\`watch\`、\`scoped\` 的选择器细节、自己写 \`render\`。先记住数据在 \`data\` 函数里，模板用双花括号读它。\`data\` 为什么必须是函数，下一章再写。

## 初级

每天打开的文件分三块：\`<template>\` 是 HTML，\`<script>\` 里 \`export default\` 是选项，\`<style>\` 是样式。

入口把根组件挂上去：

\`\`\`js
import Vue from 'vue';
import App from './App.vue';

new Vue({
  render: (h) => h(App),
}).$mount('#app');
\`\`\`

浏览器里 \`#app\` 的位置换成 \`App\` 的模板。2.x 的全局是同一个 \`Vue\`：\`Vue.use\`、\`Vue.component\` 对所有实例可见。

模板上绑一个属性，用冒号：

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

图片地址是 \`/a.png\`，替代文本是「封面」。没有冒号的 \`src="/a.png"\` 是写死的字符串，不会读 \`data\`。

模板里只写表达式，也就是能放在 \`return\` 右边的那种：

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

\`ok\` 为 true 时，段落是「开」。

2.x 的模板要有一个根节点。两个并列标签外面加一层：

\`\`\`vue
<template>
  <div>
    <h1>{{ title }}</h1>
    <p>{{ note }}</p>
  </div>
</template>
\`\`\`

标题和段落一起出现。根上只有这一层 \`div\`。

最常见的一个错：在 \`{{ }}\` 里写 \`if\` 或 \`for\` 语句。分支用三元运算，或指令那一章的 \`v-if\`。循环用 \`v-for\`。

## 中级

一块真要放进页面的区域，做成单文件组件：自己的标题、自己的数据、样式只影响自己。

\`\`\`vue
<template>
  <section class="panel">
    <h1>{{ title }}</h1>
    <p>{{ note }}</p>
  </section>
</template>
<script>
export default {
  data() {
    return { title: '公告', note: '今晚维护' };
  },
};
<\/script>
\`\`\`

页面上是一个标题「公告」和一行「今晚维护」。

加上 \`<style scoped>\` 后，\`.panel\` 只会作用在这个组件里。编译结果是属性选择器，类名后面带一段 \`data-v-\` 开头的标记。子组件的根节点会带上父组件这份标记，所以父组件的 \`scoped\` 样式有时能选中子组件的根，选不中子组件更里面的节点。

什么时候用：这块界面有自己的数据，或要在好几处出现。什么时候别用：只是设计稿上的一行静态字，普通 HTML 就够，不必包成组件。也不必改成 \`render\` 函数，那是后面的写法。\`lang="scss"\` 要项目里的加载器支持，构建还没配的话先写普通 CSS。

内部仍然会生成虚拟节点再对比差异。你要做的是改 \`title\` 这种字段，不用自己 \`querySelector\` 再改文字。

## 高级

有的老文件没有 \`<template>\`，直接写 \`render\`：

\`\`\`js
export default {
  data() {
    return { title: '公告' };
  },
  render(h) {
    return h('h1', this.title);
  },
};
\`\`\`

页面上是一行「公告」。\`h\` 就是 \`createElement\`：第一个参数是标签，后面是内容和数据。

JSX 在 Vue 2 里要额外的 babel 插件，默认工程没有。表格单元格、按层级递归的节点，偶尔会看到 \`h\`。普通页面用模板。现在用不上 \`render\` 也没关系。

另一件要认得的限制：模板写成两个并列根，2.x 编译会失败。

\`\`\`vue
<template>
  <h1>{{ title }}</h1>
  <p>{{ note }}</p>
</template>
\`\`\`

构建会报需要单个根元素。外面包一个 \`<div>\` 或上一节的 \`<section>\` 即可。多根是 Vue 3 的能力，这份笔记的例子都保持一个根。

真要往页面插 HTML 字符串，用 \`v-html\`，而且只放你信任的内容，因为它不会转义。日常展示用 \`{{ }}\`。

## 看完你应该能

- 写一个单文件组件，用 \`data\` 返回标题，模板用 \`{{ }}\` 显示出来。
- 在入口用 \`new Vue\` 和 \`$mount('#app')\` 把这个组件挂上页面。
- 用 \`:src\` 这种绑定，让属性跟着数据走。
- 给两个并列标签包一个根元素，让 2.x 的模板能通过编译。
`,ye=`# 3. Options API

**版本：≥2.0。** 这是 Vue 2 的主写法。一个组件就是一份选项：数据、计算、方法、侦听，各放各的格子。逻辑按选项类型分块。

## 入门

选项式的意思是：状态放 \`data\`，模板和 \`this\` 都能读到这些字段。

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

页面上是 0。后面你在方法里写 \`this.count += 1\`，这段文字会跟着变。

组件里 \`data\` 写成函数，每次创建实例都返回一个新对象，两个实例不会共用同一份 \`count\`。只有根上的 \`new Vue({ data: { count: 0 } })\` 可以写成对象，因为根只有一个。

这一层可以先不管：\`computed\` 的缓存、\`watch\` 的 \`deep\`、\`$nextTick\`、mixin 怎么合并选项。先让模板上的字来自 \`data\`。

## 初级

每天就这四格。

由现有字段算出一个展示值，用 \`computed\`。依赖不变时，多次读取不会重算。

\`\`\`vue
<template>
  <p>{{ fullName }}</p>
</template>
<script>
export default {
  data() {
    return { first: '张', last: '三' };
  },
  computed: {
    fullName() { return this.first + this.last; },
  },
};
<\/script>
\`\`\`

页面显示「张三」。模板里写三次 \`fullName\`，\`first\` 和 \`last\` 不变的话，函数只算一次。

点击、提交，放 \`methods\`。方法定义在组件选项上，渲染不会每次新建一个函数。

\`\`\`vue
<template>
  <button @click="add">{{ count }}</button>
</template>
<script>
export default {
  data() {
    return { count: 0 };
  },
  methods: {
    add() { this.count += 1; },
  },
};
<\/script>
\`\`\`

每点一次，按钮上的数字加 1。\`@click="add"\` 在点击时调用，并带上事件对象。\`@click="add(1)"\` 也是点击时才调用，实参是 1。不要把函数放进 \`data\`。

数据变了要去做另一件事（请求、打日志），用 \`watch\`：

\`\`\`js
export default {
  data() {
    return { keyword: '' };
  },
  watch: {
    keyword(value) { this.search(value); },
  },
  methods: {
    search(value) { console.log(value); },
  },
};
\`\`\`

\`keyword\` 一变，控制台打出新词。回调里再写 \`this.keyword = ...\` 会再次触发自己，请求放这里，别在这里把一份数据抄到另一份字段上。那种「显示用」的派生值用 \`computed\`。

对象里面的字段也要监听时，打开深度：

\`\`\`js
watch: {
  user: {
    handler() { this.saveUser(); },
    deep: true,
  },
},
\`\`\`

\`user.name\` 改了也会进 \`handler\`。如果只关心 \`user\` 被整个换成新对象，不要加 \`deep\`，遍历整棵对象很贵。\`'user.name'(value) { ... }\` 这种字符串路径只盯一个字段。\`immediate: true\` 会在创建时先跑一次。

最常见的一个错：把 \`data\` 写成对象。

\`\`\`js
export default {
  data: { count: 0 },
};
\`\`\`

多个实例会共用这一个 \`count\`，一处点击，另一处也变。改成 \`data() { return { count: 0 }; }\`。方法也别写成箭头函数，箭头函数没有组件的 \`this\`，\`this.count\` 会是空的。

## 中级

一个小搜索条，把输入、派生文案放在一起。这是日常页面的拼法。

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
    tip() { return this.keyword ? '正在找 ' + this.keyword : '请输入'; },
  },
};
<\/script>
\`\`\`

输入为空时段落是「请输入」。输入「vue」后，段落变成「正在找 vue」。

什么时候用 \`computed\`：模板要显示的字，能由现有数据算出来。什么时候别用：一点按钮就要请求接口，那是 \`methods\`；请求要跟着某个字段自动发，那是 \`watch\`。\`computed\` 里不要发请求、不要改别的字段。

\`v-model\` 已经把输入写回 \`keyword\`，这里不需要再写一个 \`watch\` 去同步第二份文案。第二份文案就是 \`tip\`。

## 高级

监听有时要在创建之后才挂上，用完还要拆掉。\`this.$watch\` 返回一个停止函数。

\`\`\`js
created() {
  this.stop = this.$watch('keyword', (value) => this.search(value));
},
beforeDestroy() {
  this.stop();
},
\`\`\`

\`keyword\` 变化时仍会调用 \`search\`。组件销毁后不再听。选项里的 \`watch\` 会跟着组件走，固定监听用选项就行。动态监听现在用不上也没关系。

少数输入框既要显示计算结果，又要写回去，才用可写的 \`computed\`：

\`\`\`js
computed: {
  n: {
    get() { return this.count; },
    set(v) { this.count = Number(v); },
  },
},
\`\`\`

模板写 \`v-model="n"\` 时，输入会写回 \`count\`，并且变成数字。普通字段直接 \`v-model\` 到 \`data\`，这段可以先不写。

选项从哪来的，读旧代码时会碰到：\`mixins\` 里的生命周期会排成一串都执行，同名 \`methods\` 由组件自己的那份胜出。所以混入里的同名方法会静默被盖住。新文件别靠混入堆逻辑，下一篇生命周期会再提一次。

## 看完你应该能

- 用 \`data\` 函数保存 \`count\`，用方法让按钮每次加 1。
- 用 \`computed\` 把姓和名拼成一行显示，并说清它会缓存。
- 用 \`watch\` 在关键字变化时调用搜索方法。
- 认出 \`data: { ... }\` 这份共享状态，改成函数返回新对象。
`,be='# 4. 指令、列表、表单\n\n**版本：≥2.0**；`v-slot` **≥2.6**；`.sync` **≥2.3**。指令是模板上的 `v-` 开头的标记，用来按数据决定节点在不在、重复几次、属性和事件怎么绑。\n\n## 入门\n\n`v-if` 按条件留下或拆掉一块 DOM。\n\n```vue\n<template>\n  <p v-if="ok">看得到</p>\n</template>\n<script>\nexport default {\n  data() { return { ok: true }; },\n};\n<\/script>\n```\n\n`ok` 为 true 时，页面上有这段话。改成 false，这个节点被拿掉，里面的输入之类的局部状态也没了。\n\n`v-show` 只切换 `display: none`，节点还在，状态还在。经常开关、里面又有输入时用 `v-show`。很少出现的大块用 `v-if`，省得一直留在文档里。`v-else-if`、`v-else` 紧跟在 `v-if` 后面，中间不要插入别的元素。\n\n这一层可以先不管：`v-for` 的 `key`、事件修饰符、组件上的 `v-model`、自定义指令。先会把一块区域按布尔值显隐。\n\n## 初级\n\n列表用 `v-for`。`:key` 用稳定 id，方便 Vue 认出哪一行是哪一行。\n\n```vue\n<template>\n  <ul>\n    <li v-for="item in list" :key="item.id">{{ item.name }}</li>\n  </ul>\n</template>\n<script>\nexport default {\n  data() {\n    return { list: [{ id: 1, name: \'苹果\' }] };\n  },\n};\n<\/script>\n```\n\n页面上是一行「苹果」。后面往 `list` 里 `push` 新对象，会多一行。对象可以用 `v-for="(value, key) in obj"`。会插入、删除、重排的列表不要用下标当 `key`，否则输入框的内容会串到别的行。\n\n类名和样式按数据切换：\n\n```vue\n<template>\n  <div :class="[\'box\', { on: active }]" :style="{ color: color }"></div>\n</template>\n<script>\nexport default {\n  data() { return { active: true, color: \'red\' }; },\n};\n<\/script>\n```\n\n这个 `div` 同时有 `box` 和 `on`，文字是红的。`active` 变成 false 时，`on` 去掉。布尔属性写成 `:disabled="off"`。\n\n事件用 `@`，也就是 `v-on`：\n\n```vue\n<template>\n  <form @submit.prevent="save">\n    <button>保存</button>\n  </form>\n</template>\n<script>\nexport default {\n  methods: { save() { console.log(\'ok\'); } },\n};\n<\/script>\n```\n\n点按钮后控制台打出 `ok`，浏览器不会整页刷新。`.prevent` 是阻止默认行为，`.stop` 是停止冒泡。`@keyup.enter` 只在按下回车时触发。`.once` 只听第一次。组件上的 `.native` 听的是组件根元素的原生事件，这是 2.x 才有的修饰符。\n\n表单用 `v-model` 把控件和字段连起来。默认是 `:value` 加上 `@input`。\n\n```vue\n<template>\n  <div>\n    <input v-model.trim="name">\n    <input v-model.number="age" type="number">\n    <input v-model="on" type="checkbox">\n  </div>\n</template>\n<script>\nexport default {\n  data() { return { name: \'\', age: 0, on: false }; },\n};\n<\/script>\n```\n\n名字会去掉首尾空格，年龄是数字，勾选框对应 true 或 false。下拉框是 `<select v-model="city">`。`.lazy` 改成在 `change` 时再同步，而不是每个输入立刻同步。\n\n最常见的一个错：把 `v-if` 和 `v-for` 写在同一个标签上。Vue 2 会先循环再判断，每一项都先生成，再决定丢不丢。先算好列表：\n\n```js\ncomputed: {\n  visible() {\n    return this.list.filter((item) => item.on);\n  },\n},\n```\n\n模板只写 `v-for="item in visible"`。或者外面包一层 `<template v-if="ready">`。\n\n## 中级\n\n一个真正会提交的小表单，把修饰符和 `v-model` 拼在一起。\n\n```vue\n<template>\n  <form @submit.prevent="save">\n    <input v-model.trim="name">\n    <input v-model.number="age">\n    <p>{{ name }} / {{ age }}</p>\n  </form>\n</template>\n<script>\nexport default {\n  data() { return { name: \'\', age: 0 }; },\n  methods: { save() { console.log(this.name, this.age); } },\n};\n<\/script>\n```\n\n提交后页面不刷新。控制台里的名字没有首尾空格，年龄是数字。段落会跟着输入变。\n\n什么时候用 `v-model`：这个控件要和 `data` 里的字段互相更新。什么时候别用：只展示、不让改，用 `{{ }}` 或 `:value`，不要绑成双向。自己写的组件先用 props 加 `$emit`，等事件名稳定了再收成 `v-model`，别一上来就改 `model` 选项。\n\n`v-once` 让一块只渲染第一次，后面数据变了它也不动。静态页脚可以用，会变的价格不要用。\n\n## 高级\n\n自定义指令在「元素插进页面时做一件 DOM 的事」。自动聚焦：\n\n```vue\n<template>\n  <input v-focus>\n</template>\n<script>\nexport default {\n  directives: {\n    focus: {\n      inserted(el) { el.focus(); },\n    },\n  },\n};\n<\/script>\n```\n\n这个输入框一出现就会聚焦。钩子还有 `bind`、`update`、`componentUpdated`、`unbind`。普通显隐和点击，用内置的 `v-if`、`@click` 就够。自己写指令现在用不上也没关系。\n\n组件上的双向绑定，2.x 默认听 `value` 和 `input`。想改约定就写 `model`：\n\n```js\nexport default {\n  model: { prop: \'checked\', event: \'change\' },\n  props: [\'checked\'],\n  methods: {\n    toggle() { this.$emit(\'change\', !this.checked); },\n  },\n};\n```\n\n父组件 `<agree v-model="ok">` 时，勾选会把 `ok` 设成新的布尔值。\n\n只同步一个名字不是 `value` 的字段，用 `.sync`（≥2.3）：`:title.sync="title"` 等于 `:title="title"` 再加 `@update:title="title = $event"`。页面只用一个点击事件就够时，直接 `$emit`，先不引入 `.sync`。\n\n## 看完你应该能\n\n- 用 `v-if` 和 `v-show` 各写一处显隐，并说清谁会拆掉 DOM。\n- 用 `v-for` 和 `:key="item.id"` 渲染一份列表。\n- 写一个带 `.prevent`、`.trim`、`.number` 的小表单。\n- 把写在同一标签上的 `v-if` 和 `v-for` 拆开。\n',xe=`# 5. 组件通信

**版本：≥2.0。** \`provide\` / \`inject\` **≥2.2**，\`.sync\` **≥2.3**，\`v-slot\` **≥2.6**（旧的 \`slot-scope\` **≥2.1**）。组件把页面拆开。父传子用 props，子通知父用 \`$emit\`，父往子的坑位里填内容用插槽。

## 入门

子组件在父组件里登记一次，就能当标签用。数据从父传到子，方向先只走这一边。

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

父组件写 \`<greeting title="你好" />\` 时，这里显示「你好」。\`props\` 里叫 \`title\`，模板和 \`this.title\` 都用这个名字。

局部登记写在使用它的父组件上：\`components: { Greeting }\`。模板里用 \`<greeting>\` 或 \`<Greeting>\` 都行。全局 \`Vue.component('greeting', ...)\` 会让整个页面都能用这个标签，微前端里容易撞名，日常用局部登记。

这一层可以先不管：\`$emit\`、插槽、\`provide\`、\`$refs\`。先让父组件的一个字符串出现在子组件里。

## 初级

props 写上类型和默认值。数组、对象的默认值要用函数，每次返回新的一份。

\`\`\`js
props: {
  title: { type: String, required: true },
  size: { type: Number, default: 16 },
  list: { type: Array, default: () => [] },
},
\`\`\`

没传 \`size\` 时按 16。每个实例拿到自己的 \`list\`，不会大家共用一个空数组。

子组件把结果交回去，用 \`$emit\`。2.x 不用声明 \`emits\` 选项，事件名靠约定。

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

父组件写 \`<editor :title="title" @save="onSave" />\` 时，\`onSave\` 会收到这份标题。

父组件写在标签中间的内容，落到子组件的 \`<slot>\` 里。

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

父组件写成 \`<card title="公告">今晚维护</card>\` 时，标题下是「今晚维护」。父组件什么都不写，就显示「暂无内容」。

具名插槽把坑位分开。子组件：\`<slot name="footer" />\`。父组件（≥2.6）：

\`\`\`vue
<template #footer>页脚</template>
\`\`\`

\`#footer\` 是 \`v-slot:footer\` 的简写。2.5 及更早写成 \`<template slot="footer">\`。

最常见的一个错：在子组件里改 prop，例如 \`this.title = '新'\`。Vue 2 会在开发模式报警，父组件的数据也会和子组件缠在一起。要改就改父组件的数据，或者在子组件 \`data\` 里复制一份：\`data() { return { inner: this.title }; }\`，再用 \`watch\` 在 prop 变化时更新 \`inner\`。

## 中级

页面上把「传入、回传、插槽」放在一个父组件里。

\`\`\`vue
<template>
  <task-item :title="title" @save="onSave">{{ note }}</task-item>
</template>
<script>
import TaskItem from './TaskItem.vue';
export default {
  components: { TaskItem },
  data() {
    return { title: '周报', note: '周五前' };
  },
  methods: {
    onSave(v) { this.title = v; },
  },
};
<\/script>
\`\`\`

子组件收到标题「周报」，默认插槽里是「周五前」。它抛出 \`save\` 时，父组件的标题换成新值。

什么时候用：同一块卡片要出现两次，或父组件要决定中间那段 HTML。什么时候别用：父子之间再套一层 \`$parent\` 去直接改对方的 \`data\`。那种调用读代码时找不到来源。列表里换了一条记录、还想清空子组件内部输入时，给子组件换 \`:key\`。

组件要调用自己，加上 \`name\`。异步组件写成 \`components: { Big: () => import('./Big.vue') }\`，第一次用到才加载。没在 \`props\` 里声明的属性，默认会落到子组件的根元素上。不想落下去，就设 \`inheritAttrs: false\`，再用 \`v-bind="$attrs"\` 绑到里面的某个节点。

## 高级

插槽不但能填 HTML，还能把子组件的一行数据交回给父组件来画。这是作用域插槽。

\`\`\`vue
<template>
  <ul>
    <li v-for="item in list" :key="item.id">
      <slot :item="item">{{ item.name }}</slot>
    </li>
  </ul>
</template>
<script>
export default {
  props: { list: { type: Array, default: () => [] } },
};
<\/script>
\`\`\`

父组件写 \`<template #default="{ item }">{{ item.name }}</template>\` 时，每一行用父组件自己的写法显示。父组件不填槽，就显示 \`item.name\`。2.6 起普通槽也走这套函数，读插槽用 \`$scopedSlots\`。旧文件里的 \`slot-scope\` 是 2.1 的写法。自己的页面只传字符串时，props 就够，作用域槽现在用不上也没关系。

跨很多层传一个主题对象，用 \`provide\` / \`inject\`（≥2.2），省得每层都写一遍 props。

\`\`\`js
provide() {
  return { theme: this.theme };
},
data() {
  return { theme: { color: 'red' } };
},
\`\`\`

子孙组件 \`inject: ['theme']\`，模板 \`{{ theme.color }}\`。改 \`this.theme.color\`，子孙会更新，因为传下去的是 \`data\` 里的那个对象。把 \`theme\` 整个换成新对象，子孙仍拿着旧的那份，2.x 的 provide 不会跟着换绑。只隔一层的父子，用 props。

\`ref="box"\` 之后，在 \`mounted\` 里用 \`this.$refs.box\`。那是 DOM，或子组件实例。\`v-for\` 上的 ref 是数组。挂载前是空的。能用事件解决的，不必去读 \`$parent\`。

## 看完你应该能

- 局部登记一个子组件，用 prop 把标题传进去。
- 在子组件里 \`$emit\`，让父组件的 \`methods\` 接到载荷。
- 在子组件放 \`<slot>\`，把父组件标签中间的内容显示出来。
- 给数组 prop 一个函数默认值，并避免在子组件里改 prop。
`,Se="# 6. 响应式原理与陷阱（Vue 2 必读）\n\n**版本：整条 2.x。** Vue 2 用 `Object.defineProperty` 跟踪数据。它只能跟踪「创建时已经在的字段」，所以有些赋值页面不刷新。这些坑在 Vue 3 的 Proxy 里基本没有了。维护 2.x 时仍然会碰到。\n\n## 入门\n\n写在 `data` 里的字段，之后再赋值，页面会更新。\n\n```vue\n<template>\n  <button @click=\"add\">{{ n }}</button>\n</template>\n<script>\nexport default {\n  data() { return { n: 0 }; },\n  methods: { add() { this.n += 1; } },\n};\n<\/script>\n```\n\n每点一次，按钮上的数字加 1。初始化时 Vue 给 `n` 装了 getter 和 setter。模板读过 `n`，setter 一触发就安排更新。\n\n初始化只走一遍。`data()` 返回 `{ user: { name: 'Ada' } }` 时，`user` 和 `name` 都会装上这对存取器。模板、`computed`、`watch` 在读值时登记依赖，赋值时通知它们。可以把它想成一份登记表：表上有的名字，一改就刷新；表上没有的名字，只改了内存。\n\n为什么要管：同样是赋值，有的行会刷新，有的行不会。差别在这个字段是不是一开始就在 `data`、`props` 或 `computed` 里。\n\n这一层可以先不管：`$set`、数组下标、`Vue.observable`、`$nextTick`。先确认你改的字段在 `data` 的返回值里。\n\n## 初级\n\n对象上后来才加上的字段，要用 `this.$set`（也就是 `Vue.set`）。\n\n```js\ndata() {\n  return { user: { name: 'Ada' } };\n},\ncreated() {\n  this.$set(this.user, 'age', 18);\n},\n```\n\n模板 `{{ user.age }}` 会显示 18。换成 `this.user = { ...this.user, age: 18 }` 也可以，因为整个 `user` 被替换了，而 `user` 本身是响应式字段。\n\n数组的 `push`、`pop`、`shift`、`unshift`、`splice`、`sort`、`reverse` 被包装过，会触发更新。按下标改某一项，用 `splice`：\n\n```js\nmethods: {\n  replace(i, item) {\n    this.list.splice(i, 1, item);\n  },\n},\n```\n\n第 `i` 条换成 `item`，列表会重画。`this.$set(this.list, i, item)` 同样可以。\n\n清空列表时换一个新数组：\n\n```js\nmethods: {\n  clear() { this.list = []; },\n},\n```\n\n页面上的列表空了。删掉对象的一个键用 `this.$delete(this.user, 'age')`，视图才会去掉它。\n\n字段名事先知道，就在 `data` 里先占一个位，后面直接赋值：\n\n```js\ndata() {\n  return { user: { name: 'Ada', age: null } };\n},\nmethods: {\n  grow() { this.user.age = 18; },\n},\n```\n\n`{{ user.age }}` 会从空变成 18。`age` 一开始就在对象上，走的是现成的 setter。接口字段能预知时，优先占位，少写 `$set`。\n\n不在 `data` 里的实例字段，例如 `this._cache = []`，本来就不是响应式的，适合放不驱动界面的缓存。\n\n最常见的一个错：给已有对象加一个新键，却直接写 `this.user.age = 18`。getter/setter 是初始化时装的，后加的 `age` 没有 setter，模板还停在旧画面。根上也不能临时加 `this.extra = 1`，除非 `extra` 已经写在 `data()` 的返回值里。\n\n## 中级\n\n一块会增长的列表，只用包装过的数组方法。\n\n```vue\n<template>\n  <div>\n    <button @click=\"add\">加一条</button>\n    <p v-for=\"item in list\" :key=\"item.id\">{{ item.name }}</p>\n  </div>\n</template>\n<script>\nexport default {\n  data() { return { list: [] }; },\n  methods: {\n    add() { this.list.push({ id: Date.now(), name: '新' }); },\n  },\n};\n<\/script>\n```\n\n每点一次，多一段「新」。`push` 能刷新，是因为 Vue 换过数组的 `push`、`splice` 这几个方法。`this.list[0] = item` 不走这些方法，画面不动。删掉中间一项用 `this.list.splice(i, 1)`，或 `this.list = this.list.filter(...)` 换成新数组。\n\n这里的 `Date.now()` 只是演示用的 id。真实列表用接口给的 id 当 `:key`，同一行才不会被当成新行。\n\n什么时候用 `$set` 或 `splice`：字段名来自接口，事先没法写进 `data`；或必须改某一项。什么时候别用：字段一开始就在 `data` 里，直接 `this.n = 1`。不要给每个赋值都套 `$set`。也不要 `this.list.length = 0`，长度改了，旧的 `<p>` 还在。\n\n同一轮事件里改很多次 `data`，DOM 只会更新一次。所以连续 `push` 十次，不会闪十次。\n\n## 高级\n\n2.6 起可以用 `Vue.observable` 做一个很小的共享对象，组件的 `computed` 去读它。\n\n```js\nimport Vue from 'vue';\nexport const store = Vue.observable({ n: 0 });\nexport function add() { store.n += 1; }\n```\n\n任何一个在 `computed` 里读了 `store.n` 的组件，都会在 `add` 之后更新。这仍然是 getter/setter：后面再给 `store` 加新键，还是要 `Vue.set`。组件自己的 `data` 够用时，现在用不上也没关系。大一点的共享状态用 Vuex，见生态那一篇。\n\n另一件读 DOM 时才需要的事：更新是异步排队的。\n\n```js\nmethods: {\n  add() {\n    this.n += 1;\n    this.$nextTick(() => {\n      console.log(this.$el.offsetHeight);\n    });\n  },\n},\n```\n\n回调里的高度是更新之后的。写在 `$nextTick` 外面，读到的常常还是旧高度。只改数据、不量 DOM 时，这段用不上。\n\n`this.$forceUpdate()` 能强迫当前组件再渲染一次。它不会给缺了的字段补上 getter。页面不刷新时，先看是不是新字段或下标赋值。强制更新盖不住下一次同样的赋值。\n\n## 看完你应该能\n\n- 改一个 `data` 里原有的数字，让按钮上的文字跟着变。\n- 用 `$set` 给对象补上一个新字段，并在模板里看到它。\n- 用 `push` 或 `splice` 改列表，避免按下标赋值。\n- 在要读取新高度时，把测量放进 `$nextTick`。\n",Ce="# 7. 生命周期、混入、内置组件\n\n**版本：≥2.0。** `errorCaptured` **≥2.5**。组件从创建到销毁会按固定顺序调用钩子。请求、定时器、第三方 DOM 库，都要挂在对的钩子上，离开时拆掉。\n\n## 入门\n\n`created` 时，`data` 和 `props` 已经能用，DOM 还没有。`mounted` 时，`$el` 已经在页面上。\n\n```vue\n<template>\n  <p>{{ text }}</p>\n</template>\n<script>\nexport default {\n  data() {\n    return { text: '加载前' };\n  },\n  mounted() {\n    this.text = '已挂上页面';\n  },\n};\n<\/script>\n```\n\n`mounted` 跑完后，这段话是「已挂上页面」，`this.$el` 就是这个 `<p>`。在 `created` 里访问 `this.$el` 还不行。\n\n顺序可以先记四段：`beforeCreate` → `created` → `beforeMount` → `mounted`，更新是 `beforeUpdate` → `updated`，销毁是 `beforeDestroy` → `destroyed`。Vue 3 把最后两个改名为 `beforeUnmount` / `unmounted`，读 2.x 代码时认 2 的名字。\n\n这一层可以先不管：`keep-alive`、mixin、过滤器、事件总线。先分清「要 DOM 的放 `mounted`，只碰数据的放 `created`」。\n\n## 初级\n\n不用碰 DOM 的请求放 `created`，组件一创建就开始，不必等渲染。\n\n```js\ncreated() {\n  this.load();\n},\nmethods: {\n  load() { console.log(this.title); },\n},\n```\n\n控制台能打出 `title`。此时还没有 `$el`，不要在 `load` 里量高度。\n\n定时器和 `window` 监听一定要拆。\n\n```js\nmounted() {\n  this.timer = setInterval(this.tick, 1000);\n},\nbeforeDestroy() {\n  clearInterval(this.timer);\n},\n```\n\n组件留在页面上时，每秒调用一次 `tick`。路由离开、`v-if` 变成 false，定时器停。\n\n更新钩子用来观察「DOM 已经按新数据补好了」。\n\n```js\nupdated() {\n  console.log(this.$el.textContent);\n},\n```\n\n数据引起的这次 DOM 更新结束后，日志是新文字。\n\n最常见的一个错：在 `updated` 里再改 `data`。改数据会再次更新，钩子又会改数据，页面卡死。同样，只在 `mounted` 里 `addEventListener` 或 `setInterval`，离开组件时不拆，下次进来会再绑一份。\n\n钩子不要写成箭头函数，否则没有组件的 `this`。`beforeCreate` 里也还没有 `data`，读 `this.title` 要等 `created`。\n\n## 中级\n\n标签页来回切、输入还要留着，用内置的 `<keep-alive>` 包住动态组件。\n\n```vue\n<template>\n  <div>\n    <button @click=\"cur = 'Draft'\">草稿</button>\n    <button @click=\"cur = 'Sent'\">已发送</button>\n    <keep-alive><component :is=\"cur\" /></keep-alive>\n  </div>\n</template>\n<script>\nimport Draft from './Draft.vue';\nimport Sent from './Sent.vue';\nexport default {\n  components: { Draft, Sent },\n  data() { return { cur: 'Draft' }; },\n};\n<\/script>\n```\n\n点「已发送」再点回「草稿」，草稿里的输入还在。切走时走 `deactivated`，不会走 `destroyed`。再显示时走 `activated`，不会再走 `mounted`。\n\n什么时候用：同一组面板反复出现，表单或滚动位置要保留。`:include` 可以只缓存列出的组件名，`:max` 限制个数。什么时候别用：每次进入都要重新请求、旧状态必须扔掉的页面。包了 `keep-alive` 却只在 `mounted` 里拉数，第二次打开不会再请求。拉数放到 `activated`，或在 `activated` 里按需要刷新。\n\n`<router-view>` 外包一层 `<keep-alive>` 是同一套规则。没有缓存时，不要用 `activated` 代替 `mounted`。\n\n## 高级\n\n旧项目用 mixin 把一段 `created` 和几个方法塞进很多组件。\n\n```js\nconst logger = {\n  created() { console.log(this.$options.name); },\n  methods: { log(msg) { console.log(msg); } },\n};\nexport default {\n  name: 'Editor',\n  mixins: [logger],\n};\n```\n\n这个组件创建时会打出 `Editor`，模板里也能调用 `log`。同名生命周期会都执行，同名方法是组件自己的那份生效，混入里的那份悄悄没了。新文件不要再加全局 mixin。你现在用不上也没关系，读到 `mixins: [...]` 时知道逻辑可能来自另一份对象。\n\n2.x 还有过滤器和事件总线，Vue 3 都去掉了。\n\n```vue\n<template>\n  <p>{{ price | currency }}</p>\n</template>\n<script>\nexport default {\n  filters: {\n    currency(v) { return '¥' + v; },\n  },\n};\n<\/script>\n```\n\n`price` 为 12 时，页面显示「¥12」。可以串联：`{{ price | currency | bracket }}`。新代码改成 `computed` 或方法。现在用不上过滤器也没关系。\n\n```js\nimport Vue from 'vue';\nVue.prototype.$bus = new Vue();\n```\n\n然后 `this.$bus.$on('refresh', this.load)`、`this.$bus.$emit('refresh')`。销毁时 `this.$bus.$off('refresh', this.load)`。这是旧代码的暗线，新的传递用 props、`$emit` 或 `provide`。\n\n`<transition>` 包住 `v-if` 可以做进入和离开的 CSS 动画，类名是 `v-enter`、`v-enter-active` 这一套。只做显隐时用不上也没关系。`errorCaptured`（≥2.5）能接住子孙组件的错误，用来上报，不必每个页面都写。\n\n## 看完你应该能\n\n- 把不依赖 DOM 的请求放进 `created`，把聚焦输入框放进 `mounted`。\n- 在 `beforeDestroy` 里清除自己启动的定时器。\n- 用 `<keep-alive>` 包一个动态组件，并在 `activated` 里补第二次打开要做的事。\n- 认出 `filters` 和 `$bus`，知道新代码不必再加。\n",we="# 8. Vue 2.7：收官与 Composition API 回移植\n\n**版本：≥2.7.0（2022-07）。** 这是 Vue 2 最后一个功能版本。前面的章节都用选项式 API。只有这一章用 `ref`、`setup` 和 `<script setup>`。响应式底下仍是 getter/setter，不是 Vue 3 的 Proxy。\n\n## 入门\n\n2.7 把组合式 API 收进了 `'vue'` 包。一段逻辑可以写成 `setup` 函数，再把要用的名字返回给模板。\n\n```vue\n<template>\n  <p>{{ n }}</p>\n</template>\n<script>\nimport { ref } from 'vue';\nexport default {\n  setup() {\n    const n = ref(1);\n    return { n };\n  },\n};\n<\/script>\n```\n\n页面显示 1。模板里写 `n` 就行，不用写 `n.value`。脚本里要读数字，才用 `n.value`。\n\n请从 `'vue'` 引入。项目如果还装着 `@vue/composition-api`，升到 2.7 后改成从 `'vue'` 引，并卸掉那个插件，避免两套实现叠在一起。\n\n这一层可以先不管：`<script setup>`、`watchEffect`、CSS 里的 `v-bind`、和 Vue 3 的差别。先让一个 `ref` 出现在模板上。选项式的 `data` 在 2.7 里仍然可用，旧文件不用为了这一章改写。\n\n## 初级\n\n`<script setup>` 里顶层的变量会自动给模板用，不必 `return`。\n\n计数：\n\n```vue\n<template>\n  <button @click=\"inc\">{{ n }}</button>\n</template>\n<script setup>\nimport { ref } from 'vue';\nconst n = ref(0);\nfunction inc() { n.value += 1; }\n<\/script>\n```\n\n每点一次，按钮上的数字加 1。\n\n派生值用 `computed`。脚本里读它的结果要 `.value`，模板里不用。\n\n```vue\n<template>\n  <p>{{ full }}</p>\n</template>\n<script setup>\nimport { ref, computed } from 'vue';\nconst first = ref('张');\nconst last = ref('三');\nconst full = computed(() => first.value + last.value);\n<\/script>\n```\n\n页面显示「张三」。只有 `first.value` 或 `last.value` 变了才会重算。\n\n跟着数据做事，用 `watch`。监听 ref 时，回调拿到的是里面的值。\n\n```vue\n<script setup>\nimport { ref, watch } from 'vue';\nconst keyword = ref('');\nwatch(keyword, (value) => {\n  console.log(value);\n});\n<\/script>\n```\n\n执行 `keyword.value = 'vue'` 后，控制台打出 `vue`。\n\n挂载钩子用 `onMounted`，对应选项式的 `mounted`。还有 `onBeforeUnmount` 等，名字按 Vue 3 的来，不是 `beforeDestroy`。\n\n```vue\n<script setup>\nimport { onMounted } from 'vue';\nonMounted(() => {\n  console.log('挂载了');\n});\n<\/script>\n```\n\n组件挂到页面上之后打印一次。\n\n最常见的一个错：在脚本里把 ref 当数字用。\n\n```js\nconst n = ref(0);\nn += 1;\n```\n\n`n` 还是那个 ref 对象，模板上的数字不变。改成 `n.value += 1`。模板里的 `{{ n }}` 保持不写 `.value`。\n\n## 中级\n\n一个要接收标题、还要向外报数字的按钮，在 2.7 里可以写成：\n\n```vue\n<template>\n  <button @click=\"inc\">{{ title }} {{ n }}</button>\n</template>\n<script setup>\nimport { ref } from 'vue';\nconst props = defineProps({ title: String });\nconst emit = defineEmits(['change']);\nconst n = ref(0);\nfunction inc() {\n  n.value += 1;\n  emit('change', props.title + n.value);\n}\n<\/script>\n```\n\n父组件传入 `title` 为「次数」时，按钮一开始是「次数 0」。点击后数字增加，并抛出 `change`，载荷是标题拼上新数字。\n\n什么时候用：仓库已经是 2.7，这段逻辑想写成独立函数，以后搬到 Vue 3 少改一层。同一个组件里可以继续留 `data`，再加一个 `setup`，不必一次改完。什么时候别用：依赖还是 2.6，`<script setup>` 编译不过。文件只有几个字段加一个点击时，留着选项式更直白，不必为了风格重写。\n\n`defineExpose({ n })` 让父组件的 `$refs` 能读到 `n`。默认 `<script setup>` 是封闭的，父组件拿不到里面的变量。没有 Vue 3.3 的 `defineOptions`，也没有 3.4 的 `defineModel`。\n\n## 高级\n\n`reactive` 在 2.7 里会改原来的对象，返回值就是它自己。新字段仍然不会自动被跟踪。\n\n```js\nimport { reactive, set } from 'vue';\nconst user = reactive({ name: 'Ada' });\nset(user, 'age', 18);\n```\n\n之后读 `user.age` 得到 18，模板也会更新。`user.age = 18` 经常仍然不更新页面。`reactive` 包过的数组，按下标赋值同样要 `set`，或继续用 `splice`。`readonly` 对后加字段也弱。这些和选项式那一章是同一套 getter/setter。\n\n样式可以直接绑一个 ref。这是 2.7 的 CSS `v-bind`。\n\n```vue\n<template>\n  <p class=\"title\">标题</p>\n</template>\n<script setup>\nimport { ref } from 'vue';\nconst color = ref('red');\n<\/script>\n<style>\n.title { color: v-bind(color); }\n</style>\n```\n\n段落是红色。把 `color.value` 改成 `'blue'`，字会变蓝。\n\n2.7 没有顶层 `await`，模板里也不能写 TypeScript。没有 `createApp`，没有 Teleport、多根节点和 Suspense。现在整仓都是选项式的话，这一章用不上也没关系。已有仓库若短期还留在 2，把版本钉在 2.7 的补丁上，例如 2.7.16，新功能别再堆进已经 EOL 的线上。能排期迁移时再升到 Vue 3。\n\n## 看完你应该能\n\n- 在 2.7 里用 `ref` 写一个点击加 1 的按钮，分清模板和脚本里要不要 `.value`。\n- 用 `computed` 和 `watch` 各写一处，从 `'vue'` 引入。\n- 用 `defineProps` 和 `defineEmits` 接一个标题并抛出事件。\n- 给 `reactive` 对象加新字段时调用 `set`，而不是直接赋值。\n",Te="# 9. Vue 2 生态\n\n页面能跑起来之后，路由、共享数据和构建工具才进场。Vue 2 配的是 **Vue Router 3** 和 **Vuex 3**。组件写法仍是选项式 API。\n\n## 入门\n\n路由做两件事：地址变了，就换掉页面中间那一块。模板里用两个内置标签。\n\n```vue\n<template>\n  <div>\n    <router-link to=\"/home\">首页</router-link>\n    <router-view />\n  </div>\n</template>\n```\n\n点「首页」后，地址变成 `/home`，`<router-view>` 里换成路由表里那个组件。`router-link` 渲染成一个链接，并给当前项加上高亮类。\n\n路由表是一组 `{ path, component }`。`path: '/home'` 对上首页组件时，地址变成 `/home`，中间那块就画出首页。入口里把路由实例交给根组件：`new Vue({ router, render: (h) => h(App) }).$mount('#app')`，并先 `Vue.use(VueRouter)`。没有 `router` 选项时，这两个标签不会工作。组件里用 `this.$router` 做跳转，用 `this.$route` 读当前地址。\n\n这一层可以先不管：导航守卫、Vuex、vue-cli 和 Vite 的差别。先让一个链接把中间区域换掉。\n\n## 初级\n\n在方法里跳转：\n\n```js\nmethods: {\n  go() { this.$router.push('/home'); },\n},\n```\n\n点击后地址变成 `/home`，`<router-view>` 换成对应组件。`replace` 是跳转但不留历史记录，浏览器后退不会回到这一页。\n\n路径参数放在 `this.$route` 上：\n\n```js\ncomputed: {\n  id() { return this.$route.params.id; },\n},\n```\n\n路由写成 `/user/:id`、地址是 `/user/3` 时，`id` 是字符串 `'3'`。拿它去请求详情。查询串在 `this.$route.query`。\n\n共享状态用 Vuex 3。改状态走 mutation，而且 mutation 是同步的。\n\n```js\nimport Vue from 'vue';\nimport Vuex from 'vuex';\nVue.use(Vuex);\nexport default new Vuex.Store({\n  state: { n: 0 },\n  mutations: { add(state) { state.n += 1; } },\n});\n```\n\n别处 `this.$store.commit('add')` 之后，`state.n` 是 1。请求放 `actions`，action 里再 `commit`。不要在 mutation 里写异步，开发工具的时间旅行会对不上。\n\n全局守卫拦一道导航：\n\n```js\nrouter.beforeEach((to, from, next) => {\n  if (to.path === '/admin') next('/home');\n  else next();\n});\n```\n\n访问 `/admin` 会改去 `/home`。`next` 一定要调用，不然地址变了、页面停住。组件内的 `beforeRouteEnter` 拿不到 `this`，要等 `next(vm => { ... })` 里的 `vm`。\n\n路由实例是 `new VueRouter({ mode: 'hash', routes })`。`routes` 里每一项的 `component` 仍是选项式组件。`getters` 负责派生，例如已完成的条数；组件用 `mapGetters` 去读。请求放在 `actions` 里，成功后再 `commit`，mutation 保持同步。\n\n安装时对主版本：`vue` 是 `2.x`，`vue-router` 和 `vuex` 都是 `3.x`。三位版本号写死在 `package.json` 里，避免一次安装跳到下一条大版本。\n\n最常见的一个错：在 Vue 2 项目里安装 Vue Router 4。4 的入口是 `createRouter`，给 Vue 3 用。2 的项目用 `vue-router@3`，写法是 `Vue.use(VueRouter)` 和 `new VueRouter({ routes })`。Vuex 同理：Vue 2 用 Vuex 3，不要装只适配 Vue 3 的 Vuex 4 却按 3 的教程混写。\n\n## 中级\n\n一个页面同时读仓库里的数字，并用 action 去改。这是列表页、购物车计数那种拼法。\n\n```vue\n<template>\n  <button @click=\"add\">{{ n }}</button>\n</template>\n<script>\nimport { mapState, mapActions } from 'vuex';\nexport default {\n  computed: mapState({ n: (s) => s.n }),\n  methods: mapActions(['add']),\n};\n<\/script>\n```\n\n按钮上是仓库里的 `n`。点击后走到名为 `add` 的 action。action 里 `commit` 一个 mutation，数字加 1，按钮跟着变。\n\n路由可以起名字：`{ path: '/home', name: 'home', component: Home }`，跳转写成 `this.$router.push({ name: 'home' })`。页面文件很大时，`component` 写成 `() => import('./Home.vue')`，第一次进入才下载。`beforeEach` 里要判断登录时，读已经有的用户信息，并且一定调用 `next`。\n\n仓库变大就拆 `modules`。组件里还有 `mapGetters`、`mapMutations`。getter 和组件的 `computed` 一样会缓存，里面不要发请求。\n\n什么时候用 Vuex：很多不相关的页面都要读、都要改的同一份数据，例如登录用户。什么时候别用：只有这一个表单用得到的输入，放组件的 `data`。路由参数已经在 `$route` 里，不必再抄进 Vuex。\n\n`mode: 'history'` 的地址没有 `#`。服务器要把未知路径回落到 `index.html`，否则刷新会 404。做不到这一点时用 `mode: 'hash'`。\n\n`router-link` 的当前项会带上 `router-link-active`。整段路径都对上时，再多一个 `router-link-exact-active`，样式写在布局组件里即可。\n\n嵌套路由写在 `children` 里。父组件的模板还要再放一个 `<router-view>`，子页面才有地方渲染。只有一层页面时，根上那一个 `<router-view>` 就够。\n\nVue 3 官方后来的共享状态库是 Pinia。你读的这份 2.x 仓库仍然是 Vuex 3 的 `state`、`getters`、`mutations`、`actions`、`modules`。\n\n## 高级\n\n构建工具决定 `.vue` 能不能编译。2 的时代默认是 **vue-cli 4/5**（底下是 webpack）。换到 Vite 时，插件要用 Vue 2 那一个。\n\n```js\nimport { createVuePlugin } from 'vite-plugin-vue2';\nexport default {\n  plugins: [createVuePlugin()],\n};\n```\n\n开发服务器能打开 `.vue` 单文件组件。`@vitejs/plugin-vue` 是给 Vue 3 的，装错后单文件组件起不来。\n\nvue-cli 工程的入口多半是 `src/main.js`，脚本是 `vue-cli-service serve` 和 `vue-cli-service build`。`.vue` 靠 `vue-loader` 拆开。端口和接口代理写在 `vue.config.js` 的 `devServer` 里。这些文件已经在仓库里时，照着改页面即可。项目还用 vue-cli 的话，上面这段 Vite 配置现在用不上也没关系。\n\n组件库也锁在 Vue 2 的版本上。Element UI 这样登记：\n\n```js\nimport Vue from 'vue';\nimport ElementUI from 'element-ui';\nVue.use(ElementUI);\n```\n\n模板里可以写 `<el-button>`。样式还要单独引入 `element-ui/lib/theme-chalk/index.css`，不然按钮没有皮肤。Vuetify 2、iView、Ant Design Vue 1.x 也是配 Vue 2 的发布线。页面还没有组件库时，现在用不上也没关系。\n\n升到 Vue 3 时，这些包要换对应的新主版本：Element Plus、Vuetify 3、Ant Design Vue 3/4。换库和换 Vue 一起做，不要在 2 的页面里先混进新库的组件。\n\n本仓库是 React，没有 Vue 运行时。路由和仓库的例子用来读老项目，对照笔记在 [React](../reactjs/README.md)。\n\n## 看完你应该能\n\n- 在模板里放 `router-link` 和 `router-view`，点链接换一块页面。\n- 用 `this.$router.push` 跳转，用 `this.$route.params` 取出 id。\n- 写一个带同步 mutation 的 Vuex 3 仓库，并在组件里 `commit`。\n- 在 `package.json` 里确认 `vue-router` 和 `vuex` 的主版本都是 3。\n",Ee=`# Vue 2

会一点 HTML 和 JS、还没怎么写过 Vue，就按下面的顺序读。目标是看懂已经在跑的页面：数据写在哪、点按钮会跑哪个方法、列表为什么不刷新。

官方归档：[v2.vuejs.org](https://v2.vuejs.org/)（中文常在 [v2.cn.vuejs.org](https://v2.cn.vuejs.org/)）。本仓库前端是 React，这里没有 Vue 运行时，笔记只供学习和读老项目。对照可以看 [Vue 3](../vue3/README.md) 和 [React](../reactjs/README.md)。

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

先读第 1、2 篇。你只要会三件事：

1. 在 \`package.json\` 或 \`Vue.version\` 里认出这是 2.6 还是 2.7。
2. 看懂一个单文件组件：模板用 \`{{ }}\`，数据从 \`data\` 函数返回。
3. 知道页面入口是 \`new Vue(...).$mount('#app')\`。

最小的一页长这样：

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

挂到页面上之后，段落里是「你好」。

这一层可以先不管：\`v-for\`、组件传参、\`$set\`、生命周期、Vuex。表格里的小版本号，先只分清 2.6 和 2.7。

新项目不要再选 Vue 2，请直接学 [Vue 3](../vue3/README.md)。这里往后都是在读存量代码。

## 初级

接着读第 3、4 篇。每天改页面，就是这几样：\`data\`、\`computed\`、\`methods\`、\`watch\`，再加上 \`v-if\`、\`v-for\`、\`v-model\`。

计数器：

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

每点一次，按钮上的数字加 1。

输入框：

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

你打什么，\`this.name\` 就是什么。

派生文案：

\`\`\`js
computed: {
  tip() {
    return this.name ? '你好，' + this.name : '请输入';
  },
},
\`\`\`

\`name\` 为空时模板显示「请输入」，有字时显示问候。

最常见的一个错：拿 Vue 3 的入口去改 2.x 文件，写成 \`createApp\`。2.x 的入口是 \`new Vue\`。\`data\` 也不要写成一个对象，要写成函数。

## 中级

第 5、6 篇是在拼真正的页面：父组件把数据传给子组件，列表用会触发更新的写法改。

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

子组件收到 \`title\`。它 \`$emit('save', v)\` 时，父组件的标题换成新值。

什么时候用：一块界面要复用，或一个对象要加原来没有的字段、一条列表要按下标改。什么时候别用：只改一句静态文案，不必拆组件，也不必翻 \`$set\`。

## 高级

第 7、8、9 篇是后面维护才碰到的：定时器要清、2.7 的新写法、路由和 Vuex。

\`\`\`js
mounted() {
  this.timer = setInterval(this.tick, 1000);
},
beforeDestroy() {
  clearInterval(this.timer);
},
\`\`\`

组件还在页面上时每秒走一次，离开后定时器停。

现在用不上也没关系：mixin、事件总线、\`<script setup>\`、把 vue-cli 换成 Vite。读到旧文件再回第 7 到第 9 篇。2.7 的 \`ref\` 底下仍是 getter/setter，数组下标那套坑还在，细节在第 6 篇和第 8 篇。

## 看完你应该能

- 打开任意 \`.vue\`，指出数据在 \`data\`、点击在 \`methods\`、展示用的派生值在 \`computed\`。
- 写一个带 \`v-model\` 和 \`v-for\` 的小表单，并给列表一个稳定的 \`key\`。
- 写一对父子组件，用 props 下发、用 \`$emit\` 回传。
- 遇到「赋值了页面不刷新」，会换成 \`$set\` 或 \`splice\`。
- 在 \`package.json\` 里确认版本后，决定这行语法能不能用。
`,De="# 1. Vue 3 版本时间线\n\n查「这个 API 从哪一版能用」。新项目按 **3.5** 写。`npm` 上的 `vue` 默认就是 3。Vue 2 已于 **2023-12-31 EOL**。\n\n| 版本 | 时间 | 一句话 |\n| --- | --- | --- |\n| **3.0** | 2020-09 | Proxy、Composition API、Fragment、Teleport、Suspense、`createApp`、`emits` |\n| 3.1 | 2021 | 内部/IE 相关收尾（IE 最终放弃） |\n| **3.2** | 2021-08 | **`<script setup>` 稳定推荐**、`v-memo`、`effectScope`、`defineCustomElement`、SFC CSS 增强 |\n| **3.3** | 2023-05 | `defineOptions` `defineSlots`、导入类型用于 props、泛型组件 |\n| **3.4** | 2023-12 | **`defineModel` 稳定**、同名属性简写、解析器重写 |\n| **3.5** | 2024-09 | **响应式 props 解构稳定**、`useTemplateRef` `useId` `onWatcherCleanup`、响应式/SSR 性能 |\n| 3.5.x 补丁 | 2025–2026 | 修复与小改进，心智不变 |\n\n**API 引入对照**\n\n| 知识点 | 版本 |\n| --- | --- |\n| `createApp` / 应用作用域插件 | **≥3.0** |\n| `ref` `reactive` `computed` `watch` `watchEffect` | **≥3.0** |\n| `setup()` | **≥3.0** |\n| 多根节点 Fragment | **≥3.0** |\n| `Teleport` | **≥3.0** |\n| `Suspense`（异步组件/async setup） | **≥3.0**（实验色彩随文档，生产要会 fallback） |\n| 多个 `v-model:foo` | **≥3.0** |\n| `emits` 选项 | **≥3.0** |\n| `<script setup>` | 3.0 实验，**≥3.2 稳定主推** |\n| `defineProps` `defineEmits` `defineExpose` | **≥3.0/3.2** 宏 |\n| `v-memo` | **≥3.2** |\n| `effectScope` | **≥3.2** |\n| `defineOptions` `defineSlots` | **≥3.3** |\n| `defineModel` | 3.3 实验，**≥3.4 稳定** |\n| 模板同名简写 `:id` 同 `id` 变量 | **≥3.4** |\n| 解构 props 保持响应 | **≥3.5 稳定**（3.3/3.4 有过实验开关） |\n| `useTemplateRef` `useId` `onWatcherCleanup` | **≥3.5** |\n\n`filters`、`$on` / `$off` / `$once`、`.native`、`.sync`、`$listeners`、`Vue.set`、`$children` 在 3 里没有。对照见 [09 迁移](./09-migration-from-v2.md)。\n\n表是查阅用的。下面说写代码时怎么用这些版本。\n\n## 入门\n\n先记住两行：**3.0** 奠定现在这套写法，**3.5** 是你该安装的版本。中间的 3.1 到 3.4 先别背。\n\n`ref` 从 3.0 就有，到 3.5 仍然这样写：\n\n```vue\n<script setup>\nimport { ref } from 'vue';\nconst n = ref(0);\n<\/script>\n\n<template>\n  <button @click=\"n++\">点了 {{ n }} 次</button>\n</template>\n```\n\n点一次，按钮变成「点了 1 次」。\n\n这一层可以先不管：`defineModel`、`useTemplateRef`、`effectScope`、自定义元素、解析器重写。报「找不到这个宏」时再回来对版本。\n\n## 初级\n\n每天用的东西，门槛都在 3.2 以前。打开 `package.json`，`vue` 大于等于 3.2 就能写下面这些。\n\n**计数和派生值，3.0 就有**\n\n```vue\n<script setup>\nimport { computed, ref } from 'vue';\nconst n = ref(2);\nconst double = computed(() => n.value * 2);\n<\/script>\n\n<template>\n  <p>{{ double }}</p>\n</template>\n```\n\n页面显示 4。`n` 改成 3，显示变成 6。\n\n**组件写在 `<script setup>` 里，3.2 起当正式推荐**\n\n3.0 时它还是实验语法。现在新文件直接用，顶层变量和 `import` 的组件自动出现在模板里，不用 `return`，也不用 `components: {}`。\n\n**向父组件声明 props，3.2 日常就用宏**\n\n```vue\n<script setup>\nconst props = defineProps({ title: String });\n<\/script>\n\n<template>\n  <h2>{{ props.title }}</h2>\n</template>\n```\n\n父组件写 `<Panel title=\"你好\" />`，标题是你好。`defineProps` 不用从 `vue` 导入。\n\n**同一个组件多个双向字段，3.0 就支持**\n\n```vue\n<script setup>\ndefineProps({ title: String });\nconst emit = defineEmits(['update:title']);\nfunction onInput(e) {\n  emit('update:title', e.target.value);\n}\n<\/script>\n```\n\n父组件可以写 `v-model:title=\"name\"`。`.sync` 不要再出现在新代码里。\n\n最常见的错：项目还锁在 3.2，却抄了 3.4 的 `defineModel`。编译器会报这个宏不存在。先看版本，3.2 就用手写的 `modelValue` 和 `update:modelValue`。\n\n## 中级\n\n真做表单页、并且依赖已经是 3.5 时，用 `defineModel` 和 props 解构，少写重复代码。仓库若还在 3.2 或 3.3，保持手写 props，不要为了少三行去开实验开关。\n\n```vue\n<script setup>\nconst model = defineModel({ default: '' });\nconst { label = '名称' } = defineProps({ label: String });\n<\/script>\n\n<template>\n  <label>\n    {{ label }}\n    <input v-model=\"model\" />\n  </label>\n</template>\n```\n\n父组件写 `<NameField v-model=\"name\" label=\"姓名\" />`，输入会改到父组件的 `name`。3.5 里解构出来的 `label` 仍会跟着 props 变。\n\n什么时候用：`vue` 已经是 3.5，团队也接受这套宏。什么时候别用：要兼容 3.4 及更早。那些版本里把 props 解构后，`label` 只是普通字符串，父组件再改标题，输入框旁边的字不会更新。同名简写 `:id`（等于 `:id=\"id\"`）也是 3.4 才有，旧模板别省写成这样。\n\n## 高级\n\n3.5 还有三个页面后期才用到的 API：`useTemplateRef`、`useId`、`onWatcherCleanup`。3.1 的 IE 收尾、3.3 的泛型组件和 `defineSlots`，绝大多数业务碰不到。\n\n```vue\n<script setup>\nimport { onMounted, useTemplateRef } from 'vue';\nconst input = useTemplateRef('input');\nonMounted(() => input.value?.focus());\n<\/script>\n\n<template>\n  <input ref=\"input\" />\n</template>\n```\n\n组件挂上页面后，这个输入框获得焦点。字符串 `'input'` 明确对应模板上的 `ref`。\n\n这些现在用不上也没关系。继续用 `ref` 和 `computed` 就能做完普通页面。3.5.x 补丁只修问题，不换这套写法。自定义元素 `defineCustomElement` 是把组件编成 Web Component，做后台页面时可以一直不碰。\n\n## 看完你应该能\n\n- 看着 `package.json` 里的版本，判断能不能用 `<script setup>`、`defineModel`、props 解构\n- 用 3.0 就有的 `ref` 写一个计数按钮\n- 用 `defineProps` 把父组件的 `title` 显示出来\n- 在 3.5 项目里写一个带 `label` 的 `defineModel` 输入框\n- 查到 `useTemplateRef` 属于 3.5，暂时不用也不影响交页面\n",Oe="# 2. 相对 Vue 2 的核心变化\n\n**版本：≥3.0（2020-09）。** `v-if`、`v-for`、`v-model`、`@click` 都还在。变的是应用怎么启动、组件能不能有多个根、插件注册在谁身上。\n\n响应式和组件通信的细节在后面几章。这里先把「项目入口和单文件组件」立住。\n\n## 入门\n\n一个 Vue 3 应用从 `createApp` 开始。你交给它根组件，再挂到页面上已有的一个节点。\n\n```vue\n<script>\nimport { createApp } from 'vue';\nimport App from './App.vue';\n\ncreateApp(App).mount('#app');\n<\/script>\n```\n\n`index.html` 里有 `<div id=\"app\"></div>` 时，这块区域会显示 `App.vue` 的模板。根组件里先写一个 `<h1>你好</h1>`，保存后刷新，页面上应出现「你好」。选择器写成 `#root`、HTML 里却只有 `#app` 时，这块会一直是空的。\n\n每个 `createApp` 都是一份独立的应用：组件、指令、插件互不影响。页面上要同时跑两套界面时，可以挂两个应用。\n\n这一层可以先不管：渲染函数 `h()`、JSX、自定义指令的钩子新名字、`globalProperties`。先让根组件出现在页面上。\n\n## 初级\n\n**一个组件可以有多个根节点**\n\nVue 2 要求模板最外层只有一个元素。3 里可以直接并列：\n\n```vue\n<template>\n  <header>标题</header>\n  <main>正文</main>\n</template>\n```\n\n浏览器里是「标题」和「正文」两块，中间没有多出来的包裹 `div`。这种多个根叫 Fragment。\n\n**单文件组件仍是模板 + 脚本 + 样式**\n\n新代码用 `<script setup>`。顶层的 `ref` 模板里直接用：\n\n```vue\n<script setup>\nimport { ref } from 'vue';\nconst n = ref(0);\n<\/script>\n\n<template>\n  <button @click=\"n++\">{{ n }}</button>\n</template>\n```\n\n每点一次，按钮上的数字加 1。Options API 的 `data()` 在 3 里还能跑，新文件不要再以它为默认写法。\n\n**路由和插件挂在这一份 app 上**\n\n```vue\n<script>\nimport { createApp } from 'vue';\nimport App from './App.vue';\nimport router from './router';\n\nconst app = createApp(App);\napp.use(router);\napp.mount('#app');\n<\/script>\n```\n\n只有这个应用里的组件能用这次装上的路由。再创建一个应用时，要自己再 `use` 一次。\n\n写入口时对照这张表：\n\n| Vue 2 | Vue 3 |\n| --- | --- |\n| `Vue.component` | `app.component` |\n| `Vue.directive` | `app.directive` |\n| `Vue.mixin` | `app.mixin`（能用，新代码少写） |\n| `Vue.use` | `app.use` |\n| `Vue.prototype.x` | `app.config.globalProperties.x` |\n| `Vue.config` | `app.config` |\n\n页面要拆掉时调用 `app.unmount()`，监听和组件会卸干净。`globalProperties` 只为了迁 Vue 2 挂在原型上的函数。新代码把工具函数单独 `import`。`<script setup>` 里没有 `this`，读不到原型上的字段。\n\n最常见的错：继续写 `new Vue({ render }).$mount('#app')` 或 `Vue.use(router)`。3 的包里没有这个全局单例，构建会报 `Vue is not defined`，或者路由没装上、地址一变就空白。\n\n## 中级\n\n真正的入口通常只做三件事：创建应用、装全站要用的插件、注册极少数全局组件，然后挂载。某个页面专用的表格仍在那个页面里 `import`。\n\n```vue\n<script>\nimport { createApp } from 'vue';\nimport App from './App.vue';\nimport router from './router';\nimport BaseButton from './BaseButton.vue';\n\nconst app = createApp(App);\napp.use(router);\napp.component('BaseButton', BaseButton);\napp.mount('#app');\n<\/script>\n```\n\n启动之后，任意模板都能写 `<BaseButton />`，路径变化交给 `router`。\n\n什么时候用全局注册：全站按钮、图标，以及路由这种插件。什么时候别用：只在一个列表页出现的筛选栏、弹层。全局组件只存在于你注册的那一份 app。另一个应用要再用，得再注册一次，入口文件也会越来越长。\n\n多根组件没有「那一个根 DOM」。你要聚焦某个输入框、或量某块的宽高时，给那个元素写 `ref`。不要假设组件实例上还有一个包住全部内容的 `$el`。\n\n例如关闭按钮写成 `<button ref=\"closeBtn\">`，在 `onMounted` 里调用 `closeBtn.value.focus()`。多根只是少了一层包裹，找元素的方式不变。\n\n## 高级\n\n渲染函数和自定义指令，做普通后台页时可以很晚再看。现在用不上也没关系。\n\n模板表达不了的结构，才从 `vue` 里导入 `h`，自己创建节点：\n\n```vue\n<script>\nimport { h } from 'vue';\n\nexport function renderOk() {\n  return h('button', '确定');\n}\n<\/script>\n```\n\n调用 `renderOk()` 得到一颗文字是「确定」的按钮虚拟节点。日常界面继续写 `<template>`。要写 JSX，再装 `@vitejs/plugin-vue-jsx`，不要先改构建。\n\n自定义指令的钩子改成了组件生命周期那套名字：`beforeMount`、`mounted`、`updated`、`unmounted`。下面这个指令在元素挂上页面时聚焦：\n\n```vue\n<script>\nexport const vFocus = {\n  mounted(el) {\n    el.focus();\n  },\n};\n<\/script>\n```\n\n模板写 `<input v-focus>`，输入框一出现就获得焦点。Vue 2 的 `inserted` 抄过来不会执行，输入框不会聚焦。等你要做「点击空白处关闭」时，再按 `mounted` 加监听、`unmounted` 移除。日常表单继续用 `@click` 即可。\n\n## 看完你应该能\n\n- 用 `createApp(App).mount('#app')` 把根组件挂到页面上\n- 写一个并列 `header` 和 `main`、外面不再包 `div` 的组件\n- 在入口用 `app.use` 装路由，而不是 `Vue.use`\n- 判断一个组件该 `app.component` 还是在使用处 `import`\n- 给要测量的那个元素单独写 `ref`，不依赖多根组件的 `$el`\n",ke="# 3. Proxy 响应式\n\n**版本：≥3.0。** Vue 3 用 `Proxy` 拦截对象的读写。你给对象加一个新字段，或按下标改数组，界面会更新。因为依赖 Proxy，官方构建不再支持 IE11。\n\n数据分两种放法：单个值用 `ref`，一整组字段用 `reactive`。模板会自动拆开 `ref`，脚本里要写 `.value`。\n\n## 入门\n\n`ref` 把一个值包成对象。你改的是 `.value`，Vue 通知用到它的模板重新渲染。\n\n```vue\n<script setup>\nimport { ref } from 'vue';\nconst n = ref(0);\n<\/script>\n\n<template>\n  <button @click=\"n++\">{{ n }}</button>\n</template>\n```\n\n点一次，按钮从 0 变成 1。模板里的 `n++` 会自动改 `n.value`，所以这里不用写 `.value`。\n\n脚本里如果写成 `console.log(n)`，看到的是一个带 `value` 的对象，不是数字 0。\n\n这一层可以先不管：`reactive`、`watch`、`shallowRef`、`readonly`。一个页面只有两三个数字时，全用 `ref` 就够。\n\n## 初级\n\n**脚本里改 ref，记得 `.value`**\n\n```vue\n<script setup>\nimport { ref } from 'vue';\nconst name = ref('Ada');\nfunction rename() {\n  name.value = 'Bo';\n}\n<\/script>\n\n<template>\n  <button @click=\"rename\">{{ name }}</button>\n</template>\n```\n\n点击后按钮文字变成 Bo。函数在脚本里，必须写 `name.value`。\n\n**一组字段用 `reactive`**\n\n```vue\n<script setup>\nimport { reactive } from 'vue';\nconst state = reactive({ count: 0, items: ['a'] });\nfunction add() {\n  state.count++;\n  state.items.push('b');\n  state.ok = true;\n}\n<\/script>\n```\n\n调用 `add` 之后，`count` 是 1，`items` 是 `['a','b']`，并且多了 `ok: true`。新字段和数组下标都不用 `Vue.set`。\n\n**由现有数据算出来的，用 `computed`**\n\n```vue\n<script setup>\nimport { computed, ref } from 'vue';\nconst n = ref(2);\nconst double = computed(() => n.value * 2);\n<\/script>\n\n<template>\n  <p>{{ double }}</p>\n</template>\n```\n\n页面显示 4。你只改 `n`，`double` 下次读取时会重算。不要把 `double.value = 9` 写在只读 computed 上，控制台会警告。\n\n**某个值变了要做副作用，用 `watch`**\n\n```vue\n<script setup>\nimport { ref, watch } from 'vue';\nconst keyword = ref('');\nwatch(keyword, (value) => {\n  console.log(value);\n});\n<\/script>\n```\n\n`keyword.value` 变成 `'vue'` 时，控制台打印 vue。只是把 `keyword` 显示出来，不必写 `watch`，模板自己会更新。\n\n`reactive` 返回的是原对象的代理，`reactive(obj) !== obj`。模板和脚本都要拿着这份代理，不要再去改原来的普通对象。\n\n最常见的错：把 `reactive` 解构后再改。\n\n```vue\n<script setup>\nimport { reactive } from 'vue';\nconst state = reactive({ count: 0 });\nlet { count } = state;\ncount++;\n<\/script>\n\n<template>\n  <p>{{ state.count }}</p>\n</template>\n```\n\n页面一直显示 0。`count` 是拆出来的普通数字，和代理无关。要改就写 `state.count++`。真的想拆开用，用 `toRefs(state)`，拿到的 `count` 才是 ref。\n\n## 中级\n\n列表页切换 id 时，用 `watch` 重新请求，并用 `ref` 接住结果。能由现有数据算出来的标题不要放进 `watch`。\n\n```vue\n<script setup>\nimport { ref, watch } from 'vue';\nconst props = defineProps({ id: String });\nconst title = ref('加载中');\nwatch(() => props.id, async (id) => {\n  const res = await fetch('/api/item/' + id);\n  title.value = (await res.json()).title;\n}, { immediate: true });\n<\/script>\n\n<template>\n  <h1>{{ title }}</h1>\n</template>\n```\n\n第一次渲染和之后每次 `id` 变化，都会请求，标题换成接口返回的 `title`。\n\n什么时候用：路由参数变了要发请求、输入停止后再搜索这种「变了就做一件事」。什么时候别用：`double = n * 2` 这种纯计算，用 `computed`。也别在回调里写 `keyword.value = keyword.value.trim()` 这种又改自己监听的源，容易连着触发。\n\n改完数据要立刻量 DOM（比如输入框高度），先 `import { nextTick } from 'vue'`，`await nextTick()` 再量。同一轮里的多次修改会合成一次 DOM 更新。\n\n## 高级\n\n整棵替换，和「这个对象来自图表库、不要深挖它」是后面才遇到的两件事。现在用不上也没关系。\n\n表单点重置时，换成一份新对象。这种场景用 `ref` 包住整棵数据，改 `.value`：\n\n```vue\n<script setup>\nimport { ref } from 'vue';\nconst form = ref({ name: 'Ada' });\nfunction reset() {\n  form.value = { name: '' };\n}\n<\/script>\n\n<template>\n  <p>{{ form.name }}</p>\n</template>\n```\n\n调用 `reset` 后，页面上的名字变成空字符串。如果写的是 `let form = reactive({ name: 'Ada' })`，再执行 `form = reactive({ name: '' })`，模板里仍是旧代理，名字还是 Ada。已经用了 `reactive` 又想覆盖字段时，用 `Object.assign(form, { name: '' })`。\n\n第三方实例（地图、图表）用 `shallowRef` 或 `markRaw`，Vue 只关心「引用换了没有」，不去代理它内部成百上千的字段：\n\n```vue\n<script setup>\nimport { shallowRef } from 'vue';\nconst chart = shallowRef(null);\nfunction setChart(instance) {\n  chart.value = instance;\n}\n<\/script>\n```\n\n`setChart` 之后，用到 `chart` 的地方会更新一次。你再改 `instance` 里面的私有字段，Vue 不会跟着渲染。`readonly` 用来把一份数据传给子组件只读查看。写业务页面时继续用 `ref` 即可。\n\n`watch` 的返回值是停止函数。3.5 还可以在回调里用 `onWatcherCleanup` 取消上一次请求。第一个项目先不要上这些。\n\n## 看完你应该能\n\n- 用 `ref` 做按钮计数，并说清脚本里为什么要 `.value`\n- 用 `reactive` 给对象加字段、给数组 `push`，并看到界面更新\n- 用 `computed` 显示双倍数字，而不是用 `watch` 去抄一份\n- 在 `id` 变化时 `watch` 一次请求，把结果写进 `ref`\n- 重置整份表单时替换 `ref.value`，避免把 `reactive` 变量重新赋值\n",Ae="# 4. Composition API\n\n**版本：≥3.0 稳定。** 同一件事用到的状态、请求、生命周期，放进一个函数里，而不是拆进 `data`、`methods`、`mounted` 三个格子。这个函数约定叫 composable，名字以 `use` 开头。\n\n新代码写在 `<script setup>` 里，直接调用这些函数。`export default { setup() {} }` 仍然能用，它没有 `this`，也不是现在的推荐入口。\n\n## 入门\n\ncomposable 就是一个普通函数：里面用 `ref`，把模板要用的东西 `return` 出去。\n\n```vue\n<script>\nimport { ref } from 'vue';\n\nexport function useCounter() {\n  const n = ref(0);\n  function add() {\n    n.value++;\n  }\n  return { n, add };\n}\n<\/script>\n```\n\n去掉外面的 `<script>` 标签，保存为 `composables/useCounter.js`。组件里写 `const { n, add } = useCounter()`，按钮 `@click=\"add\"`。点一次，`n` 从 0 变成 1。\n\n这一层可以先不管：`provide` / `inject`、`effectScope`、`getCurrentInstance`。一个功能只在一个组件里用时，甚至不必抽函数，把 `ref` 写在组件里就行。\n\n## 初级\n\n**在组件里用刚才的函数**\n\n```vue\n<script setup>\nimport { useCounter } from './useCounter';\nconst { n, add } = useCounter();\n<\/script>\n\n<template>\n  <button @click=\"add\">{{ n }}</button>\n</template>\n```\n\n每点一次，数字加 1。两个组件各自调用 `useCounter()`，数字互不影响，因为每次调用都有自己的 `ref`。\n\n**和 DOM 有关的事放进 `onMounted`**\n\n```vue\n<script setup>\nimport { onMounted, ref } from 'vue';\nconst width = ref(0);\nonMounted(() => {\n  width.value = window.innerWidth;\n});\n<\/script>\n```\n\n组件出现在页面上之后，`width` 变成当时的窗口宽度。在 `setup` 执行的那一刻，模板还没挂到文档上，所以量宽度不能写在函数体最外层。\n\n对照表（新代码用右边）：\n\n| 组件生命周期 | 在 setup 里 |\n| --- | --- |\n| `beforeCreate` / `created` | 函数体本身，不必写钩子 |\n| `beforeMount` / `mounted` | `onBeforeMount` / `onMounted` |\n| `beforeUpdate` / `updated` | `onBeforeUpdate` / `onUpdated` |\n| `beforeUnmount` / `unmounted` | `onBeforeUnmount` / `onUnmounted` |\n| `errorCaptured` | `onErrorCaptured` |\n| `activated` / `deactivated` | `onActivated` / `onDeactivated` |\n\nVue 2 的 `beforeDestroy` / `destroyed` 在 3 里改名为 `beforeUnmount` / `unmounted`。\n\n**离开页面时解开监听**\n\n```vue\n<script setup>\nimport { onMounted, onUnmounted, ref } from 'vue';\nconst x = ref(0);\nfunction move(e) {\n  x.value = e.pageX;\n}\nonMounted(() => window.addEventListener('mousemove', move));\nonUnmounted(() => window.removeEventListener('mousemove', move));\n<\/script>\n```\n\n鼠标移动时 `x` 变成横坐标。组件卸载后不再监听，避免离开页面还在改数据。\n\n**请求放在功能函数里，组件只拿结果**\n\n```vue\n<script>\nimport { onMounted, ref } from 'vue';\n\nexport function useTitle() {\n  const title = ref('');\n  onMounted(async () => {\n    const res = await fetch('/api/title');\n    title.value = (await res.json()).title;\n  });\n  return { title };\n}\n<\/script>\n```\n\n去掉 `<script>` 标签后放到 `composables/useTitle.js`。组件 `const { title } = useTitle()` 后，请求结束，`title` 显示接口里的字符串。`return` 里没有的函数，组件就调用不到。这是 composable 的接口，不要把内部临时变量也返回。\n\n最常见的错：把 `onMounted` 写进 `setTimeout`、`Promise.then` 或条件分支里，等异步回来才注册。那个时刻已经过了挂载，回调永远不会跑，你的请求或测量像「没写」。`onMounted` 必须在 setup 执行过程中同步调用。\n\n## 中级\n\n跨多层的配置（主题、当前登录用户）用 `provide` 放出去，子孙用 `inject` 接住。传 `ref`，子孙才会跟着变。只传给直接子组件的，用 props，不要用这套。\n\n父组件：\n\n```vue\n<script setup>\nimport { provide, ref } from 'vue';\nimport Panel from './Panel.vue';\nconst theme = ref('dark');\nprovide('theme', theme);\n<\/script>\n\n<template>\n  <button @click=\"theme = theme === 'dark' ? 'light' : 'dark'\">\n    {{ theme }}\n  </button>\n  <Panel />\n</template>\n```\n\n`Panel` 里 `const theme = inject('theme')`。父组件每点一次，按钮和 Panel 里的文字在 dark 和 light 之间切换。\n\n什么时候用：主题、语言、当前用户，很多层都要读，一层层 props 已经传烦了。什么时候别用：父子两层就能说清的标题、列表数据。`provide` 看不出数据从哪来，页面一小就难读。键以后可以换成 `Symbol`，避免和别的库撞名。整个应用都要的，用 `app.provide`。默认值写成 `inject('theme', ref('light'))`，父组件忘了提供时也不会是 `undefined`。\n\n`props` 在 3.5 之前不要解构，否则监听的是一份普通值。3.5 起编译器会把解构编译回 `props.xxx`，那是后面一章的事。\n\n## 高级\n\n`effectScope`（≥3.2）把一批 `watchEffect` 绑在一起，`stop()` 一次全部停下。写组件库、或在组件外面手动管理副作用时才用。业务页面现在用不上也没关系，组件卸载时 Vue 会自己停掉 setup 里的侦听器。\n\n```vue\n<script>\nimport { effectScope, ref, watchEffect } from 'vue';\n\nconst scope = effectScope();\nconst n = ref(0);\nscope.run(() => {\n  watchEffect(() => console.log(n.value));\n});\n<\/script>\n```\n\n`n.value++` 时控制台会打印新数字。调用 `scope.stop()` 之后再改 `n`，不再打印。\n\n另一件容易被滥用的事：`getCurrentInstance()`。它能摸到当前组件实例，用来读内部的 proxy。库的逃生舱可以偶尔用，业务代码不要用它代替 `props`、`emit` 和 `inject`。实例的形状不保证稳定，升级时容易碎。\n\n## 看完你应该能\n\n- 写一个 `useCounter`，在两个组件里各用一次，确认数字互不影响\n- 在 `onMounted` 里读取 `window.innerWidth` 并显示出来\n- 在 `onUnmounted` 里移除自己加上的 `mousemove` 监听\n- 用父组件 `provide` 一个 `theme` ref，子组件 `inject` 后跟着按钮变化\n- 把 `onMounted` 留在 setup 的同步位置，不放进 `setTimeout`\n",je="# 5. `<script setup>`\n\n**3.0 时是实验，≥3.2（2021-08）稳定，并成为官方推荐写法。** 它是编译器语法糖：`<script setup>` 顶层的变量、函数、`import` 会自动进入模板，不用 `return`，也不用写 `components: {}`。\n\n宏（`defineProps` 这类）由编译器注入，不要从 `vue` 导入。\n\n## 入门\n\n一个组件最少就是：导入要用的东西，声明状态，在模板里用。\n\n```vue\n<script setup>\nimport { ref } from 'vue';\nimport Foo from './Foo.vue';\nconst n = ref(0);\n<\/script>\n\n<template>\n  <Foo />\n  <button @click=\"n++\">{{ n }}</button>\n</template>\n```\n\n`Foo.vue` 里如果只有一行「你好」，页面上就是「你好」加上一颗从 0 开始的按钮。点按钮，数字加 1。`Foo` 没有登记到 `components` 里，模板也能用。\n\n这一层可以先不管：`defineEmits`、`defineExpose`、顶层 `await`、CSS 里的 `v-bind`。先让局部组件和本地状态出现在页面上。\n\n## 初级\n\n**props：父组件传进来的只读数据**\n\n```vue\n<script setup>\nconst props = defineProps({\n  title: { type: String, required: true },\n});\n<\/script>\n\n<template>\n  <h2>{{ props.title }}</h2>\n</template>\n```\n\n父组件写 `<Heading title=\"日报\" />`，页面显示日报。在脚本里读 `props.title`。3.5 之前不要写成 `const { title } = defineProps(...)`，那样会丢掉响应。\n\n**事件：子组件通知父组件**\n\n```vue\n<script setup>\nconst emit = defineEmits(['save']);\nfunction onClick() {\n  emit('save', 1);\n}\n<\/script>\n\n<template>\n  <button @click=\"onClick\">保存</button>\n</template>\n```\n\n父组件写 `<Editor @save=\"onSave\" />` 时，点击后 `onSave` 收到数字 1。没在 `defineEmits` 里声明的事件，可能掉到根节点上变成原生监听。\n\n**父组件要调用子组件的方法时，用 `defineExpose`**\n\n```vue\n<script setup>\nimport { ref } from 'vue';\nconst input = ref(null);\nfunction focus() {\n  input.value?.focus();\n}\ndefineExpose({ focus });\n<\/script>\n\n<template>\n  <input ref=\"input\" />\n</template>\n```\n\n默认情况下，父组件的 ref 拿不到 `focus`。写了 `defineExpose` 之后，父组件 `childRef.value.focus()` 才能让这个输入框聚焦。\n\n**类型写法（项目开了 TypeScript 再用）**\n\n```vue\n<script setup lang=\"ts\">\nconst props = defineProps<{ title: string }>();\nconst emit = defineEmits<{ save: [id: string] }>();\n<\/script>\n```\n\n`props.title` 是字符串。`emit('save', id)` 要求 `id` 也是字符串。≥3.3 可以把这个类型从别的文件 `import` 进来再交给 `defineProps`。\n\n最常见的错：从 `vue` 里 `import { defineProps }`。它不是运行时函数，导入要么报不存在，要么你绕过了编译器，模板和类型都对不上。删掉这行导入，直接调用即可。\n\n## 中级\n\n一个会交给别人用的输入条，通常同时要：收到标签、在用户确认时抛出当前文字、并允许父组件主动聚焦。三件事写在一个 `<script setup>` 里。\n\n```vue\n<script setup>\nimport { ref } from 'vue';\nconst props = defineProps({ label: String });\nconst emit = defineEmits(['save']);\nconst input = ref(null);\nconst text = ref('');\nfunction save() {\n  emit('save', text.value);\n}\nfunction focus() {\n  input.value?.focus();\n}\ndefineExpose({ focus });\n<\/script>\n```\n\n模板里用 `props.label`、`v-model=\"text\"` 和 `@click=\"save\"`。父组件监听 `@save` 能拿到输入文字；拿到组件 ref 后调用 `focus()`，光标进输入框。\n\n什么时候用：这个文件就是一个组件，状态只服务于这块模板。什么时候别用：同一段请求要在三个页面复用，把请求抽成 `useXxx`，组件里只保留 props 和 emit。不要为了「看起来像 Vue 2」再写一块 Options API 的 `export default` 去登记 `components`，`<script setup>` 里 `import` 过的组件已经可用。\n\n需要组件名（给 KeepAlive 的 `include`）时，3.3 起用 `defineOptions({ name: 'SearchBar' })`。更早的版本才额外加一块不带 `setup` 的 `<script>`。\n\n## 高级\n\n顶层 `await` 和 CSS `v-bind` 是后面才用到的两件事。现在用不上也没关系。\n\n`<script setup>` 最顶层可以直接 `await`。这个组件会变成异步组件，父级要用 `<Suspense>` 包住，否则父组件渲染时会警告，内容不出现。\n\n```vue\n<script setup>\nconst data = await fetch('/api/user').then((r) => r.json());\n<\/script>\n\n<template>\n  <p>{{ data.name }}</p>\n</template>\n```\n\n请求返回 `{ name: 'Ada' }` 时，段落显示 Ada。Vue 2.7 没有这套顶层 `await`。普通「进来再请求」继续用 `onMounted` 即可，不必为了少写一行钩子把整个页面变成异步组件。\n\n样式要跟某个 `ref` 走，用 CSS `v-bind`（≥3.2）：\n\n```vue\n<script setup>\nimport { ref } from 'vue';\nconst color = ref('red');\n<\/script>\n\n<style scoped>\n.el { color: v-bind(color); }\n</style>\n```\n\n`color.value = 'blue'` 之后，`.el` 的文字变成蓝色。编译器把它做成 CSS 变量。读插槽和透传属性时，用 `useSlots()`、`useAttrs()`，因为 `<script setup>` 没有 `setup(props, ctx)` 的第二个参数。\n\n## 看完你应该能\n\n- 新建一个 `<script setup>` 组件，引入子组件并在模板里直接使用\n- 用 `defineProps` 显示必填的 `title`\n- 用 `defineEmits` 在点击时把一个 id 传给父组件\n- 用 `defineExpose` 露出 `focus`，让父组件能聚焦输入框\n- 确认没有写 `import { defineProps } from 'vue'`\n",Me='# 6. 组件、v-model、内置组件\n\n组件之间只走几条路：父传 props，子用事件回话，父用 `v-model` 做双向，插槽把一块模板交给子组件摆放。弹层这类要贴在 `<body>` 上的，用内置的 `Teleport`。\n\n下面都按 `<script setup>` 写。≥3.4 的 `defineModel` 能缩短 `v-model`，下一章再收。这一章先把 3.0 就有的拼法写熟。\n\n## 入门\n\n子组件要被父组件 `v-model` 绑住时，约定是：prop 名叫 `modelValue`，改动时抛出 `update:modelValue`。\n\n```vue\n<script setup>\ndefineProps({ modelValue: String });\nconst emit = defineEmits([\'update:modelValue\']);\nfunction onInput(e) {\n  emit(\'update:modelValue\', e.target.value);\n}\n<\/script>\n\n<template>\n  <input :value="modelValue" @input="onInput" />\n</template>\n```\n\n父组件写 `<Field v-model="name" />`。用户输入 Ada，父组件的 `name` 变成 Ada。\n\n这一层可以先不管：多个 `v-model`、插槽、`Teleport`、`Suspense`。只有一个输入框时，上面这段就是全部。\n\n## 初级\n\n**先声明事件，避免漏到根节点**\n\n```vue\n<script setup>\nconst emit = defineEmits([\'save\']);\nfunction submit() {\n  emit(\'save\', \'ok\');\n}\n<\/script>\n\n<template>\n  <button @click="submit">保存</button>\n</template>\n```\n\n父组件 `@save` 收到 `\'ok\'`。声明过的事件不会进 `$attrs`，也就不会变成根 DOM 上的原生监听。\n\n**一个组件上可以有多个 v-model**\n\n```vue\n<script setup>\ndefineProps({ title: String, open: Boolean });\nconst emit = defineEmits([\'update:title\', \'update:open\']);\n<\/script>\n```\n\n父组件写 `v-model:title="name"` 和 `v-model:open="show"`，对应两对 prop 和 `update:` 事件。Vue 2 的 `.sync` 在这里不要再用。\n\n**默认插槽：父组件塞进来的内容**\n\n```vue\n<template>\n  <section>\n    <h3>卡片</h3>\n    <slot />\n  </section>\n</template>\n```\n\n父组件写 `<Card>正文</Card>` 时，页面是标题「卡片」加上「正文」。\n\n**带数据的插槽：子组件把一行数据交出去**\n\n```vue\n<script setup>\ndefineProps({ item: Object });\n<\/script>\n\n<template>\n  <slot name="row" :item="item">{{ item.name }}</slot>\n</template>\n```\n\n父组件可以用 `<template #row="{ item }">{{ item.name }}</template>` 自己决定怎么画。不写这个模板时，显示 `item.name`。\n\n最常见的错：自定义组件仍用 Vue 2 的 `value` + `input`。父组件写了 `v-model`，子组件却在听 `input`、读 `value`，输入框永远是空的，父组件变量也不变。3 的默认名字是 `modelValue` 和 `update:modelValue`。\n\n## 中级\n\n对话框要盖住整页，而且外层常常有 `overflow: hidden`。用 `Teleport` 把节点送到 `body` 下，数据仍然留在当前组件。\n\n```vue\n<script setup>\nimport { ref } from \'vue\';\nconst open = ref(false);\n<\/script>\n\n<template>\n  <button @click="open = true">打开</button>\n  <Teleport to="body">\n    <div v-if="open" class="modal">\n      <p>对话框</p>\n      <button @click="open = false">关闭</button>\n    </div>\n  </Teleport>\n</template>\n```\n\n点「打开」，`body` 末尾出现对话框；点「关闭」，对话框消失。`open` 还是这个组件自己的 `ref`。\n\n什么时候用：模态框、全屏菜单、要逃离裁剪的提示。什么时候别用：页面正文里的卡片和表单，它们就该留在父布局里。`Teleport` 只搬 DOM，不代替 props。`disabled` 设为 true 时，内容留在原处，用来做「移动端才传送」之类的开关。\n\n组件有多个根时，没有唯一节点可接收 class、id。把要落在哪个根上写清楚：`v-bind="$attrs"`。只有一个根时，没声明成 props 的属性会自动落在那个根上，一般不用管。`inheritAttrs: false` 可以关掉这份自动绑定，3.3 起放在 `defineOptions` 里。\n\n## 高级\n\n异步组件和长列表跳过更新，是页面已经慢了或要拆包时才用的。现在用不上也没关系。\n\n子组件 `<script setup>` 里有顶层 `await` 时，父级用 `Suspense` 给一个等待画面：\n\n```vue\n<template>\n  <Suspense>\n    <AsyncPage />\n    <template #fallback>加载中</template>\n  </Suspense>\n</template>\n```\n\n`AsyncPage` 还在请求时，页面显示「加载中」；请求结束，换成那个页面。请求抛错时，这里不会自动变成错误页，要在外层用 `onErrorCaptured` 接住。普通列表的加载态用 `v-if` 就够，不必包 `Suspense`。\n\n路由级组件想拆包，用 `defineAsyncComponent`：\n\n```vue\n<script setup>\nimport { defineAsyncComponent } from \'vue\';\nconst Book = defineAsyncComponent(() => import(\'./Book.vue\'));\n<\/script>\n\n<template>\n  <Book />\n</template>\n```\n\n第一次渲染 `Book` 时才去下载那份 JS。可以再配 `loadingComponent` 和 `errorComponent`。\n\n`v-memo`（≥3.2）写在大列表的一行上：`<div v-memo="[item.id, selected]">`。依赖数组没变时，这一行跳过更新。依赖写漏了，该变的文字会卡住。列表不到明显卡顿，不要加。\n\n`Transition`、`KeepAlive`、`<component :is="...">` 仍在。`KeepAlive` 的 `include` 认的是组件 `name`，用 `defineOptions({ name: \'UserList\' })` 写上，否则缓存对不上。\n\n## 看完你应该能\n\n- 写一个 `modelValue` 输入框，用父组件的 `v-model` 接住\n- 用 `defineEmits` 声明 `save`，确认它不会掉到根节点上\n- 写一个默认插槽卡片，并写一个把 `item` 交给父组件的具名插槽\n- 用 `Teleport to="body"` 做打开/关闭对话框\n- 说出多根组件要把 `$attrs` 绑到你指定的那个根上\n',Ne=`# 7. Vue 3.3 – 3.5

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
`,Fe="# 9. 从 Vue 2 迁到 Vue 3\n\n官方说明在 [v3-migration.vuejs.org](https://v3-migration.vuejs.org/)，批量替换可以看 `vue-codemod`。这一章只写会让 Vue 2 代码跑不起来、或跑起来行为变了的点。\n\n3 允许 Options API 和 `<script setup>` 待在同一个仓库里。升级当天要换的是入口、依赖和几处已经删除的 API，不是把每个 `data()` 重写一遍。\n\n## 入门\n\n先换启动方式。Vue 2 的全局 `Vue` 和 `new Vue().$mount` 在 3 里没有。一份应用用 `createApp` 创建，插件挂在这份应用上。\n\n```vue\n<script>\nimport { createApp } from 'vue';\nimport App from './App.vue';\nimport router from './router';\n\nconst app = createApp(App);\napp.use(router);\napp.mount('#app');\n<\/script>\n```\n\n页面挂到 `#app`，并且只有这个应用能用这次装上的路由。\n\n这一层可以先不管：过滤器怎么改、事件总线、函数式组件、`$children`。入口能起来之后，再按报错往下修。模板里的 `v-if`、`v-for`、`@click` 大多不用动。\n\n## 初级\n\n**自定义组件的 v-model 改名**\n\nVue 2 默认是 prop `value`、事件 `input`。3 默认是 `modelValue` 和 `update:modelValue`。\n\n```vue\n<script setup>\ndefineProps({ modelValue: String });\nconst emit = defineEmits(['update:modelValue']);\nfunction onInput(e) {\n  emit('update:modelValue', e.target.value);\n}\n<\/script>\n\n<template>\n  <input :value=\"modelValue\" @input=\"onInput\" />\n</template>\n```\n\n父组件的 `<Field v-model=\"name\" />` 又能写回 `name`。以前的 `.sync` 改成 `v-model:title` 这种带参数的写法。\n\n**生命周期改名**\n\n`beforeDestroy` 改成 `beforeUnmount`，`destroyed` 改成 `unmounted`。`<script setup>` 里写成：\n\n```vue\n<script setup>\nimport { onBeforeUnmount, onUnmounted } from 'vue';\nonBeforeUnmount(() => console.log('要卸载'));\nonUnmounted(() => console.log('已卸载'));\n<\/script>\n```\n\n组件从页面拿掉时，先打印「要卸载」，再打印「已卸载」。旧名字的钩子不会被调用，定时器就会残留。\n\n**过滤器和 `$set` 换成普通函数、直接赋值**\n\n```vue\n<script setup>\nimport { ref } from 'vue';\nconst price = ref(1999);\nconst state = ref({ tags: [] });\nfunction yuan(n) {\n  return '¥' + n;\n}\nfunction addTag() {\n  state.value.tags.push('新');\n}\n<\/script>\n\n<template>\n  <p>{{ yuan(price) }}</p>\n</template>\n```\n\n页面显示 ¥1999。`addTag` 之后数组里有「新」，界面会更新。不用 `Vue.set`，模板里也不再写 `{{ price | yuan }}`，过滤器已删除。\n\n**旧插槽属性换成 `v-slot`**\n\n`slot=\"header\"` 和 `slot-scope` 换成 `<template #header>`、`<template #row=\"{ item }\">`。2.6 就可以先改，和升级 Vue 3 分开做。\n\n必改对照（行为会直接变或直接报错）：\n\n| Vue 2 | Vue 3 |\n| --- | --- |\n| `new Vue().$mount` | `createApp(App).mount` |\n| `Vue.use(Router)` | `app.use(router)` |\n| 自定义 `v-model` 的 `value` / `input` | `modelValue` / `update:modelValue` |\n| `.sync` | `v-model:foo` |\n| `.native` | 删掉；用 `emits` 区分组件事件和原生事件 |\n| `$listeners` | 合并进 `$attrs`（含 `onXxx`） |\n| `$on` `$off` `$once` | 删除；跨组件通信用 props、Pinia 或 mitt |\n| `filters` | 函数或 `computed` |\n| `beforeDestroy` / `destroyed` | `beforeUnmount` / `unmounted` |\n| 指令 `inserted` / `unbind` | `mounted` / `unmounted` |\n| `Vue.set` / `$set` | 直接赋值 |\n| `slot` / `slot-scope` | `v-slot` |\n| `{ functional: true }` | 普通函数 `(props, { slots }) => ...` |\n| `$children` | 删除；用 provide 或模板 ref |\n| 同一节点 `v-if` + `v-for` | 明确禁止 |\n\n最常见的错：`v-if` 和 `v-for` 写在同一个标签上。Vue 2 里它「有时能跑」，只是优先级容易看错。Vue 3 直接编译报错，列表出不来。把 `v-for` 放在 `<template>` 或外层，`v-if` 放在内层元素上。\n\n## 中级\n\n一个旧的选项式表单组件，如果这段逻辑你正在改，就顺手收成 `<script setup>`。仓库里没人动的页面可以继续留 Options API，3 能跑。\n\n```vue\n<script setup>\nimport { computed, ref } from 'vue';\nconst props = defineProps({ modelValue: String });\nconst emit = defineEmits(['update:modelValue']);\nconst text = computed({\n  get: () => props.modelValue,\n  set: (v) => emit('update:modelValue', v),\n});\n<\/script>\n\n<template>\n  <input v-model=\"text\" />\n</template>\n```\n\n父组件 `<Field v-model=\"name\" />` 输入时，`name` 跟着变。这就是旧 `value` + `input` 的替代。\n\n什么时候用：这个文件本来就要改需求，或者它用了过滤器、`$on`、`.sync`，不改就不能编译。什么时候别用：为了「全仓库一种风格」在升级当天改完所有 `data()`。行为对齐、依赖升完就可以发版。Composition API 是可读性上的整理，不是 3 的强制门槛。\n\n建议节奏：\n\n1. 先升到 Vue 2.7，把插槽改成 `v-slot`，去掉过滤器和事件总线，能抽的 mixin 改成函数。\n2. 再换 Vue 3：入口改 `createApp`，`v-model` 改名，路由换 4，UI 库换对应的 Vue 3 版。\n3. 新文件用 `<script setup>`。旧的 Options 组件留着，两边可以互相引用。\n\n构建也要换配套，否则入口改了仍然起不来：\n\n- webpack + vue-loader 15：新项目用 Vite 和 `@vitejs/plugin-vue`\n- vue-router 3 换成 4，`new VueRouter` 换成 `createRouter`\n- vuex 3 换成 Pinia，或临时用 vuex 4\n- Element UI 换成 Element Plus\n\n## 高级\n\n事件总线和 `$children` 是老代码里藏得比较深的两处。业务已经能用 props 说清时，现在用不上替代方案也没关系。\n\nVue 2 里常见 `bus.$on` / `bus.$emit`。实例上的 `$on` 已经删除。两个组件确实不在一棵父子树上、又不值得进 Pinia 时，用一个很小的 mitt：\n\n```vue\n<script>\nimport mitt from 'mitt';\nexport const bus = mitt();\n<\/script>\n```\n\n发送方 `bus.emit('saved', id)`，接收方在 `onMounted` 里 `bus.on('saved', handler)`，并在 `onUnmounted` 里 `bus.off('saved', handler)`。只剩父子通信时，删掉总线，改回 props 和 emit。\n\n`$children` 也删除了。父组件要调用某个子组件的 `focus`，给那个子组件 `ref`，子组件用 `defineExpose` 露出方法。不要去遍历「所有子组件」来找。\n\n函数式组件 `{ functional: true }` 改成普通函数，参数是 props 和带 `slots` 的上下文。页面组件很少需要它。自定义指令如果还写着 `inserted`，改名为 `mounted`，否则指令不会执行。\n\n升级清单核对完、页面能完成主流程之后就可以停。剩下的 Options 组件等下次改到那个文件再动。\n\n## 看完你应该能\n\n- 把 `new Vue().$mount` 换成 `createApp`，并用 `app.use` 装上路由\n- 把自定义组件的 `value` / `input` 换成 `modelValue` / `update:modelValue`\n- 把 `beforeDestroy` 换成 `onBeforeUnmount`，把过滤器换成函数\n- 把写在同一节点上的 `v-if` 和 `v-for` 拆开，让列表重新编译通过\n- 决定哪个文件今天改成 `<script setup>`，哪个 Options 组件先留着\n",Ie=`# Vue 3

面向新项目，也面向从 Vue 2 升级。默认按 **Composition API + \`<script setup>\`** 写。Options API 在 3 里仍然正式支持，不是废弃；新文件不要把它当成推荐写法。

当前主线：**3.5.x**（2024-09 起，之后多为补丁）。文档：[vuejs.org](https://vuejs.org/) / [cn.vuejs.org](https://cn.vuejs.org/)。

本仓库前端是 React，这份 Vue 笔记放在博客教程里学习用。Vue 2 对照：[vue2](../vue2/README.md)。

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

下面四层是「读到哪一步，只要会什么」。后面的章先跳过，不会影响你把当前这一步做出来。

## 入门

只读第 1、2 章。你会创建应用，并用一个 \`ref\` 在按钮上计数。

\`\`\`vue
<script setup>
import { ref } from 'vue';
const n = ref(0);
<\/script>

<template>
  <button @click="n++">{{ n }}</button>
</template>
\`\`\`

点一下，按钮上的数字加 1。模板里写 \`n\`，不用写 \`n.value\`。

这一步可以先不管：Pinia、路由、Teleport、迁移表、3.4 以后的宏。版本表先知道「新项目按 3.5」即可。

## 初级

读第 3、4、5 章。每天写组件，只要会四件事：\`ref\` 存数据，\`computed\` 算展示，\`watch\` 盯变化，\`defineProps\` / \`defineEmits\` 和父组件通信。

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

这一步可以先不管：自己抽 composable、\`provide\`、\`defineModel\`。逻辑先写在当前组件里。

## 中级

读第 6、7 章。页面要拆组件：父组件拿数据，子组件用 \`v-model\` 改数据，弹层再用 \`Teleport\`。依赖是 3.4 及以上时，双向绑定用 \`defineModel\`。

\`\`\`vue
<script setup>
const model = defineModel({ default: '' });
<\/script>

<template>
  <input v-model="model" />
</template>
\`\`\`

父组件写 \`<Field v-model="name" />\` 后，输入会写回 \`name\`。

什么时候用：输入框、开关，这种「子组件改、父组件存」的字段。什么时候别用：纯展示用 props 即可；请求、路由先别塞进这个小组件。Suspense 和 \`v-memo\` 这一步不用。

## 高级

读第 8、9 章。新项目用 Vite 官方脚手架，路由用 Vue Router 4，跨页状态用 Pinia。只有旧仓库要升级时才看迁移清单。

\`\`\`vue
<script setup>
import { useRoute } from 'vue-router';
const route = useRoute();
<\/script>

<template>
  <p>{{ route.params.id }}</p>
</template>
\`\`\`

地址是 \`/p/3\` 时，段落里是 3。

Router 3、Vuex 3、Element UI 不能配 Vue 3。你现在不做升级的话，这些名字知道即可，用不上也没关系。

## 看完你应该能

- 按上面的表从第 1 篇读到第 9 篇，并说出每一篇在解决什么
- 做一个按钮计数页，并用 \`computed\` 显示双倍数字
- 写一个接收 \`title\`、点击后 \`emit\` 的子组件
- 用 \`defineModel\` 把输入框接回父组件的变量
- 新建项目时选 Router 4 和 Pinia，升级旧项目时再打开迁移篇
`,Le=`# 1. webpack 版本时间线

文档默认 webpack 5。读任何配置以前，先看它是 4 还是 5。本仓库应用不走这张表，用 Vite 8。

| 版本 | 时间 | 一句话 |
| --- | --- | --- |
| 1.x | 2012–2016 | CommonJS 打包、loader 雏形 |
| 2 / 3 | 2016–2017 | Tree shaking 起步、\`import()\` |
| **4.0** | 2018-02 | \`mode\`、\`splitChunks\` 取代 CommonsChunk、零配也能跑 |
| **5.0** | 2020-10 | **持久缓存**、Module Federation、更好的 tree shaking、WASM、不再内置 Node polyfill |
| 5.x 长期 | 2020–今 | 仍是 CRA、大量后台管理系统的基线 |
| 6 | 规划中 | 未作为本笔记默认 |

## 入门

先找 **4.0 / 2018-02** 和 **5.0 / 2020-10** 两行。4 开始有 \`mode\`，不写也能跑；5 是现在老项目的基线。1.x 到 3 只在特别老的仓库里出现，看到 \`CommonsChunkPlugin\` 就是 4 以前。

\`\`\`js
module.exports = {
  mode: 'production',
};
\`\`\`

\`mode\` 从 4 才有。它会打开压缩，并设置 \`process.env.NODE_ENV\`。没有这行的配置，多半还停在更早的版本。

## 初级

每天读老配置，用 4 和 5 的差别判断字段能不能留。

\`\`\`js
output: {
  filename: 'js/[name].[contenthash:8].js',
}
\`\`\`

\`[contenthash]\` 从 4 起用来做长缓存。内容变了 hash 才变，不要用会跟着每次构建乱变的名字。

\`\`\`js
optimization: {
  splitChunks: { chunks: 'all' },
}
\`\`\`

4 用 \`splitChunks\` 取代 CommonsChunk。还写着 \`CommonsChunkPlugin\` 的文件，要先按 4 的表头改，再谈优化。

**最常见的错：** 把 5 的写法和 4 的插件混在一份配置里。例如 5 已经内置 \`output.clean\`（5.20 起，用来代替 clean-webpack-plugin），4 却没有这个字段。先对上表的版本，再抄插件。

## 中级

真正维护一个 webpack 5 项目时，看 **5.0 / 2020-10** 那一行带来的三件事：持久缓存、联邦模块、去掉 Node polyfill。

4 会自动填 \`Buffer\`、\`process\`。5 去掉了。老库因此报找不到这些名字时，再补 fallback，不要把整套 Node polyfill 加回新代码。

\`\`\`js
module.exports = {
  resolve: {
    fallback: { buffer: false },
  },
};
\`\`\`

\`buffer: false\` 表示明确不垫这个 Node 模块。某个老库确实需要实现时，再换成对应的浏览器包，而不是打开全部 fallback。

和 5 对齐的周边版本：

| 包 | 对齐 |
| --- | --- |
| \`webpack-cli\` | 4/5 搭配 webpack 5 |
| \`webpack-dev-server\` | 4.x 配 webpack 5 |
| \`html-webpack-plugin\` | 5.x |
| \`babel-loader\` / \`ts-loader\` / \`css-loader\` | 跟 webpack 5 |
| \`mini-css-extract-plugin\` | 生产抽 CSS |
| Module Federation | **≥5.0** 内置 |

什么时候按这张表改：你在改 CRA、Vue CLI 或公司后台的 webpack 4/5。它们冻结之后，新的 SPA 用 Vite。什么时候别动：本仓库的 \`apps/*/vite.config.ts\`。这里没有 webpack 配置，不要为了「对齐 5」加一份。

Vue CLI / CRA 底层是 webpack 4/5。新项目转向 Vite，就是因为开发不必再整包打一遍。

## 高级

6 还在规划，不作为默认。联邦模块和磁盘缓存是 5 才需要细看的能力。现在只读本仓库的 Vite 配置，用不上也没关系。

\`\`\`js
module.exports = {
  cache: { type: 'filesystem' },
};
\`\`\`

这是 5 的持久缓存。二次构建会快很多。4 没有这个 \`type\`。Module Federation 也要 **≥5.0**，字段是 \`name\`、\`remotes\`、\`exposes\`、\`shared\`。本仓库微前端用 qiankun，不写这个插件。

## 看完你应该能

- 把一份老配置对上表里的 4 或 5，而不是按 webpack 6 来改。
- 指出 \`mode\`、\`splitChunks\`、\`contenthash\` 从 4 开始。
- 说明 5 不再内置 Node polyfill，以及 \`resolve.fallback\` 什么时候才写。
- 列出和 webpack 5 搭配的 cli、dev-server、html 插件。
- 说明本仓库新应用用 Vite，而这张表用来读旧项目。
`,Re="# 2. 核心概念\n\nwebpack 把项目看成一张模块依赖图：从 `entry` 出发，顺着 `import` 和 `require` 把文件收进来，用 loader 把非 JS 变成 JS，用 plugin 插进构建过程，最后写出 `output`。本仓库新应用不用这张图，开发服务器是 Vite。读老项目时按下面四层对。\n\n## 入门\n\n它是老的应用打包器，适合已经有 webpack 配置的 SPA。新页面用 Vite。打 npm 库用 Rollup 或 tsup。\n\n最小配置：\n\n```js\nmodule.exports = {\n  entry: './src/index.js',\n  output: { filename: 'bundle.js' },\n};\n```\n\n从 `src/index.js` 递归收集依赖，得到一个 `bundle.js`。\n\n一次构建可以顺着文件看完：\n\n1. 读 `entry` 指向的 `src/index.js`。\n2. 遇到 `import './app.css'`，用 `test` 配到 CSS 规则，loader 把它变成 JS 模块。\n3. 遇到图片，webpack 5 走 Asset Modules，发出文件，模块导出 URL。\n4. 遇到 `import()`，记成异步 chunk，不塞进主包。\n5. 插件在收尾时生成 HTML，并把这些文件名写进去。`HtmlWebpackPlugin` 做的就是这件事。\n6. `output.filename` 决定主文件叫什么。没有内容 hash 时，发版后浏览器可能一直用旧文件。\n\n开发时这条链也跑，结果先放在内存里，由 `webpack-dev-server` 提供，所以改一行也要等一轮打包。Vite 的开发服务器不走整包，本仓库因此用 Vite。读老配置时，先指出 entry、一条 rule、一个 plugin，再谈体积。\n\n图上的每个点是一个模块。`index.js` 引用 `App.js`，`App.js` 再引用 `Button.js`，webpack 都会跟进去。CSS、图片默认不是 JS，要先经过 loader，才能变成图上的模块。plugin 不负责「把 css 变 js」，它在编译开始、生成资源、写盘这些时机插入，例如 `HtmlWebpackPlugin` 生成 HTML，`DefinePlugin` 替换常量。\n\n和旁边几个工具的差别，读配置时够用即可：\n\n| 工具 | 典型场景 |\n| --- | --- |\n| webpack | SPA 应用、复杂 loader、联邦模块 |\n| Rollup | 库（ESM 输出干净） |\n| esbuild / Rolldown | 极快；Vite 开发、生产分别用过它们 |\n| Vite | 开发不打包源码，生产再打包（8 起用 Rolldown） |\n\n本仓库落在最后一行。你打开的如果是 `vite.config.ts`，就不要再找 `webpack.config.js`。\n\n## 初级\n\n每天在老项目里会碰到的是多入口、CSS loader、静态资源、副作用标记。\n\n**多页入口**\n\n```js\nentry: { main: './a.js', admin: './b.js' }\n```\n\n两个入口各打一份，页面之间不共用同一个 `bundle.js`。\n\n**CSS**\n\n```js\n{ test: /\\.css$/, use: ['style-loader', 'css-loader'] }\n```\n\n`use` 从右往左：先 `css-loader` 解析 `@import` 和 `url()`，再 `style-loader` 把样式插进页面。\n\n**图片**\n\n```js\n{ test: /\\.png$/, type: 'asset/resource' }\n```\n\nwebpack 5 用 Asset Modules 代替 `file-loader` 和 `url-loader`。匹配到的 png 会变成单独文件。\n\n**副作用**\n\n```js\nexport function used() {\n  return 1;\n}\n```\n\n只 `import { used }` 时，同文件里没用到的 ESM `export` 可以被 tree shaking 删掉。CommonJS 的 `require` 很难摇。包的 `package.json` 里 `sideEffects: false` 表示「导入即执行」的副作用可以忽略；CSS 文件不要误标成无副作用，否则样式会被摇掉。\n\n**最常见的错：** loader 顺序写反。写成 `['css-loader', 'style-loader']` 时，样式还没解析就被拿去注入，页面上看不到 CSS。数组右边那个先执行。\n\nTypeScript 用 `ts-loader` 或 `babel-loader`，同样放在 `module.rules` 里，不要和 CSS 那条 `test` 混成一个正则。\n\n开发时看页面，用的是 `webpack-dev-server`：文件在内存里提供，HMR 走 `module.hot`。接口转发写 `devServer.proxy`。React 的热更新要另加 Fast Refresh 插件，单靠 `module.hot` 不够。\n\n## 中级\n\n一个还能看懂的老 SPA 配置，控制在 15 行里。它把入口、长缓存文件名、生产模式和一条 CSS 规则放在一起。\n\n```js\nconst path = require('path');\n\nmodule.exports = {\n  mode: 'production',\n  entry: './src/index.js',\n  output: {\n    path: path.resolve(__dirname, 'dist'),\n    filename: 'js/[name].[contenthash:8].js',\n  },\n  module: {\n    rules: [{ test: /\\.css$/, use: ['style-loader', 'css-loader'] }],\n  },\n};\n```\n\n- `mode: 'production'`：webpack 4 起的开关。会压缩，并设置 `NODE_ENV`。开发调试改成 `development`。\n- `entry`：图的起点。多页就写成对象，不要再复制一份配置文件。\n- `path`：输出目录，必须是绝对路径。\n- `filename` 里的 `[contenthash:8]`：4 起用于长缓存，内容不变则名字不变。\n- `rules`：只写确实要转的文件类型。JS 若还要转语法，再加一条 `babel-loader`，不要塞进 CSS 这条。\n\n什么时候用：你在改已有的 webpack SPA，需要把入口、产物目录和 CSS 讲清楚。什么时候别动：本仓库的 Vite 应用。不要把这段翻译进 `vite.config.ts` 再留着一份 webpack。生产环境若已经用 `mini-css-extract-plugin` 把 CSS 抽成文件，就不要改回 `style-loader`，否则样式会重新塞进 JS。`sideEffects` 没有把 CSS 摇没之前，也不要改成 `treeshake` 相关的实验开关。\n\n`mode: 'production'` 已经会做压缩。没有测量数据时，不要再叠一层重复的压缩插件。\n\n## 高级\n\n手写插件是后面才需要的。loader 只转换某一种文件；插件监听整个编译。现在读配置能看懂 `HtmlWebpackPlugin` 就够了，自己写插件用不上也没关系。\n\n```js\nclass LogPlugin {\n  apply(compiler) {\n    compiler.hooks.done.tap('LogPlugin', () => {\n      console.log('webpack done');\n    });\n  }\n}\n```\n\n`apply` 拿到 `compiler`，在 `done` 时打一行日志。把它放进 `plugins: [new LogPlugin()]` 才会运行。这不是本仓库的文件。\n\n另一件后面才碰的事是多份 React。老项目里出现两个 React 副本时，用 `resolve.alias` 指到同一份，或在 Module Federation 的 `shared` 里做成单例。联邦本身是 webpack 5 的能力，本仓库微前端用 qiankun，不写 `ModuleFederationPlugin`。\n\n## 看完你应该能\n\n- 从 `entry` 出发，说出依赖图怎么收到 `output`。\n- 写一条从右到左的 CSS loader，并改正写反的顺序。\n- 用 `asset/resource` 处理 png，不再新加 `file-loader`。\n- 配一份带 `mode`、`contenthash` 的 15 行配置，并说明本仓库不落地这份文件。\n- 分清 loader 和 plugin，知道手写插件可以先不学。\n",ze="# 3. 配置与拆包\n\n概念那篇解决「字段是什么意思」。这篇解决老项目里真正会改的输出、拆包和缓存。本仓库没有 `webpack.config.js`，应用用 Vite。下面的文件名是 webpack 自己的配置名，不是本仓库的脚本。\n\n## 入门\n\n生产构建的最小文件是 `webpack.config.js`：\n\n```js\nconst path = require('path');\n\nmodule.exports = {\n  mode: 'production',\n  entry: './src/index.js',\n  output: {\n    path: path.resolve(__dirname, 'dist'),\n    filename: 'js/[name].[contenthash:8].js',\n    clean: true,\n  },\n};\n```\n\n执行 webpack 后，`dist` 里是带 8 位内容 hash 的 JS。`clean: true` 在 webpack 5.20 起内置，每次构建先清输出目录，用来代替 clean-webpack-plugin。\n\n配置想用 TypeScript 时，文件可以叫 `webpack.config.ts`，但要额外准备 ts-node 或 tsx 来加载。能用 JS 就先用 JS，少一件启动工具。\n\n## 初级\n\n每天会改的是文件名 hash、站点前缀、源码映射、磁盘缓存。\n\n**长缓存**\n\n```js\noutput: { filename: 'js/[name].[contenthash:8].js' }\n```\n\n内容不变，文件名就不变，浏览器可以继续用缓存。\n\n**站点前缀**\n\n```js\noutput: { publicPath: '/admin/' }\n```\n\n异步 chunk 和资源都从 `/admin/` 去拉。这是老项目的部署前缀；本仓库 Vite 应用用的是 `base`，例如 `/main/`。\n\n**开发源码映射**\n\n```js\ndevtool: 'eval-source-map'\n```\n\n开发时错误能对上源码。生产用 `hidden-source-map` 或关掉，避免把完整源码公开出去。\n\n**二次构建**\n\n```js\ncache: { type: 'filesystem' }\n```\n\nwebpack 5 把缓存写到磁盘，下次构建会快一截。4 没有这个 `type`。\n\n**最常见的错：** `publicPath` 少了子路径。HTML 能打开，网络里异步 chunk 请求的是站点根上的 `/js/...`，实际文件在 `/admin/js/...`，于是 404。先改 `publicPath`，不要先改路由代码。\n\n路由懒加载写在页面里，是一句动态 `import('./page.js')`，不写进 `webpack.config.js`。它会再产出一个异步块。这些块怎么合并，由下面的 `splitChunks` 决定。\n\n5 去掉了 Node polyfill。老库报 `Buffer` 或 `process` 缺失时，再写 `resolve.fallback`，不要默认垫一整套。loader 顺序仍然从右到左，CSS 不生效时先看 `use` 数组，这篇不再展开。\n\n## 中级\n\n包大了才拆。一份控制在 15 行内的配置，把输出前缀和默认拆包放在一起：\n\n```js\nconst path = require('path');\nmodule.exports = {\n  mode: 'production',\n  entry: './src/index.js',\n  output: {\n    path: path.resolve(__dirname, 'dist'),\n    filename: 'js/[name].[contenthash:8].js',\n    publicPath: '/admin/',\n    clean: true,\n  },\n  optimization: {\n    splitChunks: { chunks: 'all' },\n    runtimeChunk: 'single',\n  },\n};\n```\n\n- `splitChunks.chunks: 'all'`：同步、异步模块都参与拆分。webpack 4 起用它，代替 CommonsChunk。\n- `runtimeChunk: 'single'`：运行时单独成块，业务 hash 变化时，运行时的缓存更稳。\n- `publicPath`：和线上子路径一致。本地 `webpack-dev-server` 若页面在根上，开发配置里可以是 `/`，不要把生产前缀抄进开发却不看网络面板。\n- `clean`：只清 `output.path`，不要手删整个仓库。\n\n发版后看一次网络面板。文档先要 HTML，再要带 hash 的入口 JS。切到懒加载路由时，还应出现一个异步 JS，地址前缀是 `publicPath`。这个请求若打到域名根上，就是前缀错了。入口和依赖的 hash 每次一起变，再考虑已经写上的 `runtimeChunk`，不要先加很多分组。\n\n`cacheGroups` 是下一步才加的对象：`test` 匹配 `node_modules`，`name` 固定成 `vendor`，`chunks` 仍是 `all`。它把依赖再收成一个具名文件。\n\n什么时候用：老 webpack 应用的 vendor 已经大到每次发版都让用户重下，默认拆包不够。什么时候别动：默认 `splitChunks` 已经把大依赖拆开，就不要再加很多 `cacheGroups`，名字一多，缓存策略更难对。本仓库是 Vite，拆包写在 `build.rolldownOptions` 的 `manualChunks`，不要另起一份 webpack。新的 SPA 优先 Vite。库优先 Rollup、tsup 或 tsdown。\n\n只有公司脚手架锁死、或已经有一堆自定义 loader、或确实在用 Module Federation 时，才继续改 webpack。\n\n开发服务器不在这 15 行里。需要本地页面时再加 `devServer.proxy`，把 `/api` 转到本机接口。HMR 用 `module.hot`，React 还要 Fast Refresh 插件，只开 devServer 不会保住组件状态。\n\n生产和开发的 `publicPath` 经常不同。开发页面在网站根上时用 `/`，生产挂在子路径时用 `/admin/` 这种前缀。分成两份配置，或按环境变量分支，不要在生产构建里留着开发代理。\n\n多份 React 也是老项目的常见症状：页面上钩子报错，或样式错乱。先用 `resolve.alias` 把 `react` 和 `react-dom` 指到同一份物理路径。没有联邦时，不要为了这个去加 Module Federation。\n\n## 高级\n\n多个独立构建的应用要在运行时共享模块，才用 Module Federation，而且要 webpack **≥5**。本仓库微前端是 qiankun，不是联邦。现在用不上也没关系。\n\n```js\nnew ModuleFederationPlugin({\n  name: 'admin',\n  filename: 'remoteEntry.js',\n  exposes: { './Widget': './src/Widget.js' },\n  shared: { react: { singleton: true } },\n})\n```\n\n`name` 是这个应用的联邦名。`exposes` 把本地模块暴露出去。对方用 `remotes` 指向这里的 `remoteEntry.js`。`shared` 里的 `singleton` 让 React 只有一份，用来避免页面上挂两份 React。没有这个症状时，不要先把所有依赖都标成 singleton。\n\n另一件容易和联邦搅在一起的是 `resolve.alias`：不用联邦、只是打包进了两份 React 时，用 alias 指到同一份物理路径即可。不要为了消警告就引入联邦。\n\n源码映射也别和联邦混在一个问题上。开发用 `devtool: 'eval-source-map'`，栈能对上源码。生产用 `hidden-source-map`，或直接关掉。完整 sourcemap 公开出去，等于把源码也部署了。\n\n5 去掉 Node polyfill 之后，老库缺 `Buffer` 或 `process` 会在运行时才爆。那时再写 `resolve.fallback`，缺哪个补哪个。不要把一份网上的 polyfill 清单整段贴进每个项目。\n\n`output.clean` 只删输出目录。webpack 5.20 起内置这个字段，用来代替 clean-webpack-plugin。更早的 5 小版本没有它，要先对时间线再开。本仓库的页面不走 webpack，这些坑只在你打开老配置时用得上。\n\n配置能跑之后，先别继续加插件。多一个 loader 就多一次全量转换，老项目变慢常常是从这里开始的。\n\n## 看完你应该能\n\n- 写一份带 `contenthash` 和 `clean` 的 `webpack.config.js`。\n- 用 `publicPath` 解释异步 chunk 的 404，并改到正确的子路径。\n- 加上 `splitChunks` 和 `runtimeChunk`，并说出什么时候不要再加 `cacheGroups`。\n- 在业务代码里用 `import()` 拆出异步页面。\n- 认出联邦配置，并确认本仓库该看 qiankun 而不是 `ModuleFederationPlugin`。\n",Be=`# webpack

**定位：** 以应用为主的打包器，历史最久，配置最全，也最重。本仓库不用 webpack，应用开发用 Vite 8。学它是为了读老项目，看懂 loader、plugin，以及 Module Federation。

Webpack 是老的应用打包器。Rollup 打库。Rolldown 是 Rust 写的 Rollup 后继，Vite 8 用它做生产打包。tsup 是包在打包器上面的库打包命令。

官方：[webpack.js.org](https://webpack.js.org/)（文档默认 **5**）

| | 文档 |
| --- | --- |
| 1 | [版本时间线](./01-version-timeline.md) |
| 2 | [核心概念](./02-concepts.md) |
| 3 | [配置与拆包](./03-config.md) |

## 入门

先读时间线。这一步只要会认文档默认的 webpack 5：持久缓存、Module Federation、不再内置 Node polyfill，都是 5 的事。本仓库没有 webpack 配置要改。

\`\`\`bash
npx webpack --version
\`\`\`

在老项目里打印版本。看到 5.x，就按 5 的文档读 \`webpack.config.js\`，不要用 4 的 CommonsChunk 示例。

## 初级

再读[核心概念](./02-concepts.md)。这一步只要会顺着 \`entry\` 把依赖图画出来，并分清 loader 转文件、plugin 挂在构建过程上。

\`\`\`js
module.exports = {
  entry: './src/index.js',
  output: { filename: 'bundle.js' },
};
\`\`\`

从 \`src/index.js\` 递归收集 \`import\` / \`require\`，打出一个 \`bundle.js\`。

\`\`\`js
{ test: /\\.css$/, use: ['style-loader', 'css-loader'] }
\`\`\`

数组从右往左执行，先解析 CSS，再注入页面。

**最常见的错：** 把 loader 写成从左到右。样式不出现时，先交换这两项的位置。

## 中级

然后读[配置与拆包](./03-config.md)。这一步只要会看 \`output.publicPath\`、\`splitChunks\` 和 \`contenthash\`。老项目资源 404，先看 \`publicPath\`，不要先改业务代码。

\`\`\`js
splitChunks: { chunks: 'all' }
\`\`\`

把同步和异步模块都纳入拆包。webpack 4 起用它，用来代替更早的 CommonsChunk。什么时候用：老项目的包已经大到每次都让用户重下。什么时候别动：本仓库没有 webpack 配置，拆包在 Vite 的 \`manualChunks\`。

## 高级

Module Federation、手写 Plugin 类，留到你真的在维护微前端或公司脚手架时再看。本仓库微前端是 qiankun，不是联邦。现在用不上也没关系。

\`\`\`js
cache: { type: 'filesystem' }
\`\`\`

这是 webpack 5 的磁盘缓存，第二次构建会快一截。Vite 应用不用加这段。

## 看完你应该能

- 按上表读完三篇，并说明本仓库应用为什么不写 webpack 配置。
- 在老项目里指出 \`entry\`、\`output\`、一条 loader、一个 plugin。
- 把 CSS 的 loader 按从右到左的顺序放对。
- 用 \`publicPath\` 和 \`contenthash\` 解释线上 chunk 404 或缓存不更新。
- 认出 Module Federation 的 \`remotes\` / \`exposes\`，并知道本仓库走 qiankun。
`,Ve=[{key:`lang`,label:`语言与框架`,series:[`typescript`,`reactjs`,`react-source`,`vue2`,`vue3`]},{key:`build`,label:`构建与规范`,series:[`vite`,`webpack`,`rolldown`,`rollup`,`tsup`,`eslint`,`prettier`,`oxlint`,`oxfmt`]},{key:`ops`,label:`容器与编排`,series:[`docker`,`kubernetes`,`k3s`]}],He=Object.assign({"./docker/01-version-timeline.md":e,"./docker/02-concepts.md":t,"./docker/03-dockerfile-and-compose.md":n,"./docker/04-this-repo.md":r,"./docker/README.md":i,"./eslint/01-version-timeline.md":a,"./eslint/02-concepts.md":o,"./eslint/README.md":s,"./k3s/01-version-timeline.md":ee,"./k3s/02-what-and-why.md":te,"./k3s/03-install-and-ops.md":ne,"./k3s/04-this-repo.md":re,"./k3s/README.md":ie,"./kubernetes/01-version-timeline.md":c,"./kubernetes/02-concepts.md":l,"./kubernetes/03-workloads-and-network.md":u,"./kubernetes/04-this-repo.md":d,"./kubernetes/README.md":f,"./oxfmt/01-version-timeline.md":p,"./oxfmt/02-usage.md":m,"./oxfmt/README.md":h,"./oxlint/01-version-timeline.md":g,"./oxlint/02-usage.md":_,"./oxlint/README.md":v,"./prettier/01-version-timeline.md":y,"./prettier/02-usage.md":b,"./prettier/README.md":x,"./react-source/01-version-timeline.md":S,"./react-source/02-createElement-and-render.md":C,"./react-source/03-concurrent-and-fibers.md":w,"./react-source/04-commit-and-reconciliation.md":T,"./react-source/05-function-components-and-hooks.md":E,"./react-source/06-map-to-real-source.md":D,"./react-source/07-react-18-source.md":O,"./react-source/08-react-19-source.md":k,"./react-source/09-diff.md":A,"./react-source/10-state-update.md":j,"./react-source/README.md":M,"./reactjs/01-version-timeline.md":N,"./reactjs/02-core-ideas.md":P,"./reactjs/03-state-events-lists-forms.md":F,"./reactjs/04-hooks.md":I,"./reactjs/05-class-lifecycle.md":L,"./reactjs/06-composition-advanced.md":R,"./reactjs/07-react-18-concurrent.md":z,"./reactjs/08-react-19.md":B,"./reactjs/09-ecosystem.md":V,"./reactjs/README.md":H,"./rolldown/01-version-timeline.md":U,"./rolldown/02-concepts.md":W,"./rolldown/README.md":G,"./rollup/01-version-timeline.md":K,"./rollup/02-concepts.md":q,"./rollup/README.md":J,"./tsup/01-version-timeline.md":Y,"./tsup/02-usage.md":ae,"./tsup/README.md":oe,"./typescript/01-version-timeline.md":se,"./typescript/02-type-system.md":ce,"./typescript/03-compiler-and-project.md":le,"./typescript/04-this-repo.md":ue,"./typescript/05-ts-6-and-7.md":de,"./typescript/README.md":fe,"./vite/01-version-timeline.md":pe,"./vite/02-dev-and-build.md":me,"./vite/03-config-and-repo.md":he,"./vite/README.md":ge,"./vue2/01-version-timeline.md":_e,"./vue2/02-core-ideas.md":ve,"./vue2/03-options-api.md":ye,"./vue2/04-directives.md":be,"./vue2/05-components.md":xe,"./vue2/06-reactivity.md":Se,"./vue2/07-lifecycle-mixins.md":Ce,"./vue2/08-vue-2-7.md":we,"./vue2/09-ecosystem.md":Te,"./vue2/README.md":Ee,"./vue3/01-version-timeline.md":De,"./vue3/02-core-changes.md":Oe,"./vue3/03-reactivity.md":ke,"./vue3/04-composition-api.md":Ae,"./vue3/05-script-setup.md":je,"./vue3/06-components.md":Me,"./vue3/07-vue-3-3-to-3-5.md":Ne,"./vue3/08-ecosystem.md":Pe,"./vue3/09-migration-from-v2.md":Fe,"./vue3/README.md":Ie,"./webpack/01-version-timeline.md":Le,"./webpack/02-concepts.md":Re,"./webpack/03-config.md":ze,"./webpack/README.md":Be});function Ue(e){return e.replace(/从\s*0\s*到\s*1/g,``).replace(/\s{2,}/g,` `).trim()}function X(e,t){var n;return Ue(((n=e.match(/^#\s+(.+)$/m))==null||(n=n[1])==null?void 0:n.trim())||t)||t}function Z(e){return e.replace(/^(#{1,6}\s+.*?)\s*从\s*0\s*到\s*1\s*$/gm,`$1`)}function We(e){let t=e.replace(/^#\s+.+\n+/,``).split(/\n\s*\n/).map(e=>e.trim()).find(e=>e&&!e.startsWith(`#`)&&!e.startsWith(`|`)&&!e.startsWith("```"));return t?t.replace(/\[([^\]]+)\]\([^)]+\)/g,`$1`).replace(/[*_`]/g,``).replace(/\s+/g,` `).slice(0,140):`从 0 到 1 的入门教程。`}function Q(e){return e===`README`?``:e}function Ge(){let e=new Map;for(let[n,r]of Object.entries(He)){var t;let i=n.match(/^\.\/([^/]+)\/([^/]+)\.md$/);if(!i)continue;let[,a,o]=i,s=(t=e.get(a))==null?[]:t;s.push({id:o,title:X(r,o),markdown:Z(r)}),e.set(a,s)}return[...e.entries()].map(([e,t])=>{var n;t.sort((e,t)=>Q(e.id).localeCompare(Q(t.id)));let r=(n=t.find(e=>e.id===`README`))==null?t[0]:n;return{id:e,title:X(r.markdown,e),summary:We(r.markdown),chapters:t}}).sort((e,t)=>e.title.localeCompare(t.title,`zh`))}var Ke=Ge(),$=new Map(Ke.map(e=>[e.id,e]));function qe(e){return $.get(e)}function Je(e){return e.flatMap(e=>{let t=$.get(e);return t?[t]:[]})}function Ye(e,t){var n;let r=(n=t.split(`#`)[0])==null?void 0:n.trim(),i=t.includes(`#`)?t.slice(t.indexOf(`#`)):``;if(!r||/^(https?:|mailto:)/.test(r))return null;r.endsWith(`.md`)||(r=`${r.replace(/\/$/,``)}/README.md`);let a=[e];for(let e of r.split(`/`))!e||e===`.`||(e===`..`?a.pop():a.push(e));let o=a[0],s=a.at(-1);return!o||!s||!$.has(o)?null:`/blog/guide/${o}/${s.replace(/\.md$/,``)}${i}`}export{Je as i,qe as n,Ye as r,Ve as t};