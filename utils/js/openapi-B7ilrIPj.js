import{o as e}from"./rolldown-runtime-DgVTculB.js";import{J as t,K as n,O as r,Q as i,W as a,_t as o,ct as s,ht as c,lt as l,mt as u,pt as d,q as f,st as p}from"./vendor-BazwMFS_.js";import{i as m,t as h}from"./react-vendor-8PjfL6L4.js";var g=e(m(),1),_=h();c();function v({code:e,title:t}){let n=(0,g.useCallback)(u(function*(){try{yield navigator.clipboard.writeText(e),i.success(`已复制`)}catch(e){i.error(`复制失败`)}}),[e]);return(0,_.jsxs)(`div`,{className:`openapi-demo__code-block`,children:[(0,_.jsxs)(`div`,{className:`openapi-demo__code-head`,children:[t?(0,_.jsx)(a.Text,{type:`secondary`,children:t}):(0,_.jsx)(`span`,{}),(0,_.jsx)(l,{size:`small`,onClick:()=>void n(),children:`复制`})]}),(0,_.jsx)(`pre`,{className:`openapi-demo__pre`,children:e})]})}var y=`api/api-server/index.yaml`,b=`packages/openapi/openapi.config.ts`,x=`packages/openapi/package.json`,S=`// ${b}
import { defineConfig } from 'openapi-axios-sdk/config';

/** generate.mjs 会把 api/api-server/index.yaml 整理成 gen/.spec/api-server.yaml */
export default defineConfig({
  apiDir: 'gen/.spec',
  outDir: 'gen',
  gitignore: false,
  verbose: false,
});`,C=[{where:`仓库根`,command:`pnpm run generate`,desc:`Turbo 调度 @packages/openapi#generate；改 api/api-server/ 或 openapi.config.ts 后手动执行`},{where:`仓库根`,command:`pnpm exec turbo run generate --filter=@packages/openapi`,desc:`仅生成 OpenAPI SDK，不跑其它包`},{where:`packages/openapi`,command:`pnpm run generate`,desc:`执行 generate.mjs：整理 index.yaml 后调用 openapi-gen（须在 packages/openapi 目录下）`},{where:`packages/openapi`,command:`pnpm run typecheck`,desc:`对 gen/ 与包内 TS 做 tsc --noEmit（需已 generate）`},{where:`任意子应用`,command:`pnpm exec turbo run dev --filter=utils...`,desc:`dev/build 依赖 ^generate，启动前会自动先跑本包 generate（见 turbo.json）`}],w=[`本仓库是一个 pnpm workspace + Turborepo 的 Monorepo：多个前端子应用（apps/console/*）与共享包（packages/*）在同一仓库内协作开发。`,`接口契约在 api/api-server/index.yaml，模块文件在同目录。由共享包 @packages/openapi 调用 openapi-axios-sdk 的 openapi-gen 生成 Axios SDK，各子应用通过 workspace 依赖引用，避免每个 app 各自维护一份生成逻辑。`,`后端 api-server 实现 api/api-server/index.yaml 中的路由：本地用 Deno + Hono，生产跑在 Cloudflare Workers。本演示页对应该文档与 OpenApiApiServer 工厂，不涉及文件上传或服务端 codegen。`],T=`private/                          # Monorepo 根（pnpm workspace）
├── api/                          # ★ OpenAPI / Swagger 文档（输入）
│   └── api-server/
│       ├── index.yaml            #     汇总导出；生成 OpenApiApiServer
│       ├── stock.yaml
│       ├── visit.yaml
│       ├── admin.yaml
│       ├── agent.yaml
│       └── common/error.yaml
├── packages/
│   └── openapi/                  # ★ @packages/openapi
│       ├── openapi.config.ts     #     ★ 生成配置（packages/openapi/openapi.config.ts）
│       ├── package.json          #     ★ scripts: generate / typecheck
│       └── gen/                  #     ★ 生成产物（gitignore，pnpm generate 后才有）
│           ├── index.ts          #         聚合 OpenApiApiServer 工厂
│           └── api-server-gen/   #         单 spec：sdk.gen.ts、types.ts
├── apps/console/             # 站点微前端子应用（Vite + qiankun）
│   ├── main/                     #     基座，注册子应用
│   ├── utils/                    #     本工具箱；stockServer 使用 OpenApiApiServer
│   ├── blog/                     #     从 0 到 1 教程（登录后读 api-server）
│   ├── login/                    #     登录走 OpenApiApiServer.adminLogin
│   ├── admin/                    #     访客列表走 OpenApiApiServer
│   └── agent/                    #     对话走 /agent/gate 与 /agent/chat
├── backend/
│   ├── api-server/               #     本地 Deno，生产 Cloudflare Workers
│   └── bot-server/               #     企业微信定时通知
├── turbo.json                    #     dev/build 依赖 ^generate
├── pnpm-workspace.yaml
└── package.json                  #     根脚本：pnpm run generate`,E=[{path:`api/api-server/index.yaml`,desc:`OpenAPI 3 汇总导出；generate 后工厂名为 OpenApiApiServer`},{path:`api/api-server/`,desc:`模块文件为 stock.yaml、visit.yaml、admin.yaml、agent.yaml`},{path:b,desc:`openapi-gen 配置文件；defineConfig 指定 apiDir=gen/.spec、outDir=gen（路径相对 packages/openapi）`},{path:x,desc:`包脚本：generate → node ./generate.mjs；typecheck → tsc`},{path:`packages/openapi/gen/`,desc:`生成代码目录；修改 yaml 后执行 pnpm run generate 更新`},{path:`packages/openapi/gen/index.ts`,desc:`统一导出各 spec 的 OpenApi<Name> 工厂`},{path:`packages/openapi/gen/*-gen-types`,desc:`仅类型的子路径导出，如 @packages/openapi/api-server-gen-types`},{path:`turbo.json`,desc:`globalDependencies 含 api/**/*.yaml；dev/build 前自动跑 ^generate`},{path:`backend/api-server/`,desc:`实现 api/api-server/index.yaml 的后端服务（与 SDK 的 BASE 对应）`}],D=[{path:`apps/console/utils/src/api/stock_server.ts`,desc:`OpenApiApiServer + api-server-gen-types（持仓成本工具）`},{path:`apps/console/blog/src/api/guides.ts`,desc:`OpenApiApiServer.adminGuides（登录后读取教程目录和正文）`},{path:`apps/console/login/src/api/admin_auth.ts`,desc:`OpenApiApiServer.adminLogin`},{path:`apps/console/admin/src/api/admin_auth.ts`,desc:`OpenApiApiServer 访客列表与城市刷新`},{path:`apps/console/agent/src/api/index.ts`,desc:`OpenApiApiServer 领取门牌并代理流式对话`},{path:`apps/console/main/src/api/visit_server.ts`,desc:`OpenApiApiServer 访问统计`}],O=`OpenApiApiServer`,k=`https://api-server.promise-zb.workers.dev`,A=[{title:`编写 OpenAPI 文档`,desc:`在仓库 \`${y}\` 维护路径、operationId 和 schema，模块写在同目录 yaml。`},{title:`配置生成`,desc:`编辑 \`${b}\`（\`defineConfig\`，\`apiDir\` → \`gen/.spec\`，\`outDir\` → \`gen/\`）。`},{title:`执行生成`,desc:"仓库根 `pnpm run generate`，或在 `packages/openapi` 下 `pnpm run generate`（见本页「命令说明」）。"},{title:`业务中初始化 SDK`,desc:`从 \`@packages/openapi\` 导入 \`${O}\`，传入 BASE、鉴权等。`},{title:`调用生成的方法`,desc:"方法名与 YAML 中 `operationId` 一致，如 `getStockList`、`createStock`。"}],j=`import { OpenApiApiServer } from '@packages/openapi';

/** 与 apps/console/utils/src/api/stock_server.ts 相同写法 */
export const apiServer = OpenApiApiServer({
  BASE:
    import.meta.env.VITE_API_SERVER_BASE?.trim() ||
    '${k}',
  WITH_CREDENTIALS: true,
  errorHandling: { reporter: () => {}, debounceMs: 200 },
});`,M=`import type { CreateStockRequest, StockListPage } from '@packages/openapi/api-server-gen-types';
import { apiServer } from './apiServer';

function apiMessage(result: unknown): string | undefined {
  const body = result as { error?: { message?: unknown }; response?: { data?: { message?: unknown } } };
  const message = body.error?.message ?? body.response?.data?.message;
  return typeof message === 'string' && message.trim() ? message : undefined;
}

export async function getStockList(params?: {
  page?: number;
  pageSize?: number;
  stock_code?: string;
}): Promise<StockListPage> {
  const response = await apiServer.getStockList({ query: params });
  if (response.data == null) {
    throw new Error(apiMessage(response) || '加载记录列表失败');
  }
  return response.data;
}

export async function createStock(body: CreateStockRequest) {
  const response = await apiServer.createStock({ body });
  if (response.data == null) {
    throw new Error(apiMessage(response) || '保存记录失败');
  }
  return response.data;
}`,N=[{tag:`Stock`,operationId:`getStockList`,method:`GET`,path:`/getStockList`,summary:`持仓成本记录分页列表（可按 stock_code 筛选）`,callSnippet:`const { data } = await apiServer.getStockList({
  query: { page: 1, pageSize: 10, stock_code: '159231' },
});
// data: StockListPage`},{tag:`Stock`,operationId:`getStock`,method:`GET`,path:`/getStock`,summary:`按 id 获取单条持仓记录`,callSnippet:`const { data } = await apiServer.getStock({
  query: { id: 1 },
});
// data: StockRecord`},{tag:`Stock`,operationId:`createStock`,method:`POST`,path:`/createStock`,summary:`新增持仓成本记录（end_cost 由服务端计算）`,callSnippet:`const { data } = await apiServer.createStock({
  body: {
    stock_code: '159231',
    stock_name: '通用航空ETF华宝',
    init_cost: 1.042,
    init_num: 1100,
    add_cost: 1.007,
    add_num: 1000,
    commission: 5,
  },
});
// data: StockRecord`},{tag:`Stock`,operationId:`deleteStock`,method:`POST`,path:`/deleteStock`,summary:`删除持仓成本记录`,callSnippet:`const { data } = await apiServer.deleteStock({
  body: { id: 1 },
});
// data: { ok: true, id: number }`},{tag:`Visit`,operationId:`getVisitTotal`,method:`GET`,path:`/getVisitTotal`,summary:`网站总访问次数（不计数，初始 987）`,callSnippet:`const { data } = await apiServer.getVisitTotal();
// data: { total: number }`},{tag:`Visit`,operationId:`recordVisit`,method:`POST`,path:`/recordVisit`,summary:`记录一次访问（服务端取 IP，总数与该 IP 次数各 +1）`,callSnippet:`const { data } = await apiServer.recordVisit();
// data: { total: number }`},{tag:`Visit`,operationId:`recordAppView`,method:`POST`,path:`/recordAppView`,summary:`记下该 IP 查看过的应用（不增加访问次数）`,callSnippet:`const { data } = await apiServer.recordAppView({
  body: { app: 'resume' },
});
// data: { recorded: boolean }`},{tag:`Admin`,operationId:`adminLogin`,method:`POST`,path:`/admin/login`,summary:`管理后台登录（不访问数据库）`,callSnippet:`const { data } = await apiServer.adminLogin({
  body: { username: 'admin', password: '***' },
});
// data: { token: string, expiresAt: string }`},{tag:`Admin`,operationId:`adminVisitors`,method:`GET`,path:`/admin/visitors`,summary:`访客列表（需 Bearer 令牌）`,callSnippet:`const { data } = await apiServer.adminVisitors();
// data: { total, ip_count, visitors: [{ ip, city, apps, hit_count, first_seen_at, last_seen_at }] }`}];function P(){return(0,_.jsxs)(`div`,{className:`openapi-demo__stack`,children:[(0,_.jsx)(p,{title:`Monorepo 概览`,size:`small`,children:w.map(e=>(0,_.jsx)(a.Paragraph,{type:`secondary`,className:`openapi-demo__para`,children:e},e))}),(0,_.jsxs)(p,{title:`配置文件 openapi.config.ts`,size:`small`,extra:(0,_.jsx)(a.Text,{code:!0,children:b}),children:[(0,_.jsxs)(a.Paragraph,{type:`secondary`,className:`openapi-demo__para`,children:[`生成 CLI `,(0,_.jsx)(a.Text,{code:!0,children:`openapi-gen`}),` 读取的配置文件，位于`,` `,(0,_.jsx)(a.Text,{strong:!0,children:`packages/openapi`}),` 包根目录（非仓库根、非各子应用内）。 修改`,` `,(0,_.jsx)(a.Text,{code:!0,children:`apiDir`}),` / `,(0,_.jsx)(a.Text,{code:!0,children:`outDir`}),` 后需重新执行 generate。`]}),(0,_.jsx)(v,{code:S,title:b})]}),(0,_.jsxs)(p,{title:`package.json 命令`,size:`small`,extra:(0,_.jsx)(a.Text,{code:!0,children:x}),children:[(0,_.jsxs)(a.Paragraph,{type:`secondary`,className:`openapi-demo__para`,children:[`包内 scripts 通过 `,(0,_.jsx)(a.Text,{code:!0,children:`-c ./openapi.config.ts`}),` 指定配置；仓库根`,` `,(0,_.jsx)(a.Text,{code:!0,children:`package.json`}),` 的 `,(0,_.jsx)(a.Text,{code:!0,children:`generate`}),` 经 Turbo 转调本包。`]}),(0,_.jsx)(f,{rowKey:e=>`${e.where}-${e.command}`,size:`small`,pagination:!1,columns:[{title:`执行位置`,dataIndex:`where`,width:140},{title:`命令`,dataIndex:`command`,width:320,render:e=>(0,_.jsx)(a.Text,{code:!0,children:e})},{title:`说明`,dataIndex:`desc`}],dataSource:C,scroll:{x:720}})]}),(0,_.jsxs)(p,{title:`OpenAPI 相关目录（精简）`,size:`small`,children:[(0,_.jsx)(v,{code:T,title:`目录树`}),(0,_.jsx)(a.Paragraph,{type:`secondary`,className:`openapi-demo__tree-hint`,children:`标记 ★ 的路径与 openapi-axios-sdk 生成、消费直接相关；gen/ 由 pnpm run generate 产出，通常不提交 Git。`})]}),(0,_.jsx)(p,{title:`关键文件说明`,size:`small`,children:(0,_.jsx)(f,{rowKey:`path`,size:`small`,pagination:!1,columns:[{title:`路径`,dataIndex:`path`,width:300,render:e=>(0,_.jsx)(a.Text,{code:!0,children:e})},{title:`说明`,dataIndex:`desc`}],dataSource:E,scroll:{x:560}})}),(0,_.jsx)(p,{title:`子应用中的引用示例`,size:`small`,children:(0,_.jsx)(`ul`,{className:`openapi-demo__consumer-list`,children:D.map(e=>(0,_.jsxs)(`li`,{children:[(0,_.jsx)(a.Text,{code:!0,children:e.path}),(0,_.jsxs)(a.Text,{type:`secondary`,children:[` — `,e.desc]})]},e.path))})})]})}var F={GET:`blue`,POST:`green`};function I(){return(0,_.jsx)(`div`,{className:`utils-page openapi-demo`,children:(0,_.jsxs)(`div`,{className:`utils-page__inner`,children:[(0,_.jsxs)(a.Title,{level:4,className:`utils-page__title`,children:[(0,_.jsx)(r,{className:`openapi-demo__title-icon`}),`OpenAPI SDK 使用说明`]}),(0,_.jsxs)(a.Paragraph,{type:`secondary`,className:`utils-page__subtitle`,children:[`基于本仓库 `,(0,_.jsx)(a.Text,{code:!0,children:y}),` 与`,` `,(0,_.jsx)(a.Text,{code:!0,children:`openapi-axios-sdk`}),` 生成的`,` `,(0,_.jsx)(a.Text,{code:!0,children:O}),`。本页仅展示代码示例，不会发起真实请求。`]}),(0,_.jsx)(o,{type:`info`,showIcon:!0,className:`openapi-demo__alert`,title:`文档与代码同步方式`,description:(0,_.jsxs)(_.Fragment,{children:[`修改 YAML 后执行 `,(0,_.jsx)(a.Text,{code:!0,children:`pnpm run generate`}),`，业务代码从`,` `,(0,_.jsx)(a.Text,{code:!0,children:`@packages/openapi`}),` 导入。生产环境 BASE 默认为`,` `,(0,_.jsx)(a.Text,{code:!0,children:k}),`，本地可在`,` `,(0,_.jsx)(a.Text,{code:!0,children:`apps/console/utils/.env.local`}),` 设置`,` `,(0,_.jsx)(a.Text,{code:!0,children:`VITE_API_SERVER_BASE`}),`。`]})}),(0,_.jsx)(s,{className:`openapi-demo__tabs`,items:[{key:`project`,label:`项目说明`,children:(0,_.jsx)(P,{})},{key:`workflow`,label:`接入步骤`,children:(0,_.jsx)(p,{children:(0,_.jsx)(t,{direction:`vertical`,size:`small`,current:-1,items:A.map(e=>({title:e.title,description:e.desc}))})})},{key:`sdk`,label:`SDK 示例`,children:(0,_.jsxs)(`div`,{className:`openapi-demo__stack`,children:[(0,_.jsx)(p,{title:`1. 初始化客户端`,size:`small`,children:(0,_.jsx)(v,{code:j,title:`OpenApiApiServer`})}),(0,_.jsxs)(p,{title:`2. 调用处处理空 data`,size:`small`,children:[(0,_.jsxs)(a.Paragraph,{type:`secondary`,children:[`生成方法默认不抛 HTTP 错误。调用处直接读 `,(0,_.jsx)(a.Text,{code:!0,children:`data`}),`；只有同一文件里多处复用时，才参考`,` `,(0,_.jsx)(a.Text,{code:!0,children:`apps/console/utils/src/api/stock_server.ts`}),`。`]}),(0,_.jsx)(v,{code:M,title:`stock_server.ts`})]})]})},{key:`ops`,label:`接口与调用示例`,children:(0,_.jsxs)(`div`,{className:`openapi-demo__stack`,children:[(0,_.jsx)(p,{title:`接口一览`,size:`small`,children:(0,_.jsx)(f,{rowKey:`operationId`,size:`small`,pagination:!1,columns:[{title:`模块`,dataIndex:`tag`,width:72,render:e=>(0,_.jsx)(n,{children:e})},{title:`方法`,dataIndex:`method`,width:72,render:e=>(0,_.jsx)(n,{color:F[e],children:e})},{title:`路径`,dataIndex:`path`,width:140,ellipsis:!0},{title:`operationId`,dataIndex:`operationId`,width:120},{title:`说明`,dataIndex:`summary`,ellipsis:!0}],dataSource:N,scroll:{x:640}})}),(0,_.jsx)(p,{title:`按 operationId 调用（复制即用）`,size:`small`,children:(0,_.jsx)(d,{accordion:!0,items:N.map(e=>({key:e.operationId,label:(0,_.jsxs)(`span`,{className:`openapi-demo__collapse-label`,children:[(0,_.jsx)(n,{color:F[e.method],children:e.method}),(0,_.jsx)(a.Text,{code:!0,children:e.path}),(0,_.jsxs)(a.Text,{type:`secondary`,children:[` — `,e.summary]})]}),children:(0,_.jsx)(v,{code:`// 假定已执行：const apiServer = OpenApiApiServer({ ... });\n\n${e.callSnippet}`,title:e.operationId})}))})})]})}]})]})})}export{I as default};