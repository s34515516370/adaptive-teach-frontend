# 多态教学辅助工作站 · 前端与设计文档

> **一句话定义**：多态教学辅助工作站的公开前端与设计文档仓库——包含知识库工作台、管理后台、共享前端库，以及完整的产品、架构、实施与决策文档；后端服务、契约与集群部署不在本仓库。

| 项 | 内容 |
|---|---|
| 前端版本 | `web` workspace v0.5.0 |
| 文档基线 | L1–L5 v1.2（2026-12-19） |
| 技术栈 | React 19 + TypeScript + Vite 6 + Ant Design 5 + TanStack Query + OIDC |
| 许可证 | Apache-2.0（见 [`LICENSE`](LICENSE) 与 [`NOTICE`](NOTICE)） |

---

## 一、仓库范围

本仓库只发布两类内容：

1. **可构建的前端代码**：`web/kb-web`、`web/admin-web`、`web/shared` 与构建脚本；
2. **设计文档**：`docs/` 中的核心产品、架构、实施、风险决策与调研摘要。

完整平台由 Go/Rust/Python 后端、OpenAPI/protobuf 契约、K8s/Helm、plan/tools 与内部执行台账组成；这些内容**不在本仓库**。前端通过 HTTP 与 SSE 调用外部 gateway，接口语义以 `docs/L3-服务与接口规范.md` 为准。

---

## 二、目录结构

```text
.
├── web/
│   ├── kb-web/          # 教师/学生知识库工作台，开发端口 5173
│   ├── admin-web/       # 平台/租户管理后台，开发端口 5174
│   ├── shared/          # UI 组件、API 客户端、OIDC、类型与技能引擎
│   ├── scripts/         # OCR 运行时资产复制等构建脚本
│   ├── deploy/nginx/    # 两个 SPA 的静态托管配置
│   ├── package.json     # npm workspaces 根
│   └── package-lock.json
├── docs/                # 核心设计、实施、决策与调研文档
├── .github/workflows/   # 前端 CI
├── LICENSE
└── NOTICE
```

### 2.1 两个应用

| 应用 | 页面 | 说明 |
|---|---|---|
| `kb-web` | 概览、文档库、检索、问答、教学能力、作品、设置 | 知识库检索、RAG 问答、课程资料与技能工作台 |
| `admin-web` | 租户、用户与角色、模型与槽位、配额、审计、文档、摄取任务、教学能力、开放平台 | 平台与租户管理 |

`shared` 提供 `AppBootstrap`、OIDC 登录、租户上下文、API 客户端、数据请求 hooks、统一 UI 组件，以及 DOCX/XLSX/PPTX/3D/OCR/视频等浏览器侧技能引擎。

---

## 三、快速开始

要求 **Node.js 22+** 与 **npm 10+**。所有命令在 `web/` 下执行：

```bash
cd web
npm ci
npm run dev:kb      # http://localhost:5173
npm run dev:admin   # http://localhost:5174
```

### 3.1 Gateway 与 OIDC 前置

前端启动时会请求 `GET ${VITE_GATEWAY_URL}/v1/config`，并据此初始化 OIDC：

- `VITE_GATEWAY_URL` 默认 `http://localhost:8080`；
- `kb-web` 与 `admin-web` 分别使用 client id `kb-web` / `admin-web`；
- gateway 未启动时，首屏会显示“无法连接网关”，这是预期错误态，不会静默使用 mock 数据。

本地覆盖：

```bash
cd web
cp .env.example .env.local
# 修改 VITE_GATEWAY_URL 后重启 vite
```

### 3.2 构建与检查

```bash
cd web
npm run typecheck
npm run test
npm run build
```

构建产物位于 `web/kb-web/dist` 与 `web/admin-web/dist`；这两个目录与 `node_modules` 均被 `.gitignore` 排除。

### 3.3 Docker

两个应用的 Dockerfile 均以 `web/` 为 build context，静态 nginx 配置随 `web/deploy/nginx` 一起提供：

```bash
docker build -f web/kb-web/Dockerfile web
docker build -f web/admin-web/Dockerfile web
```

---

## 四、文档导航

| 层 | 文档 |
|---|---|
| 索引 | [`docs/README.md`](docs/README.md) |
| L1 战略 | [`L1-项目章程.md`](docs/L1-项目章程.md) |
| L2 产品 | [`L2-产品需求规格.md`](docs/L2-产品需求规格.md) |
| L3 架构 | [`L3-系统架构.md`](docs/L3-系统架构.md)、[`L3-服务与接口规范.md`](docs/L3-服务与接口规范.md)、[`L3-数据资产与合规.md`](docs/L3-数据资产与合规.md) |
| L4 实施 | [`L4-实施路线图.md`](docs/L4-实施路线图.md)、[`L4-工程实现计划.md`](docs/L4-工程实现计划.md)、[`L4-运维与安全.md`](docs/L4-运维与安全.md) |
| L5 记录 | [`L5-风险与决策记录.md`](docs/L5-风险与决策记录.md) |
| 采用与调研 | [`OSS-ADOPTION.md`](docs/OSS-ADOPTION.md)、[`能力服务注册表`](docs/多态教学辅助工作站_能力服务注册表.md)、[`教学流程总表`](docs/教学流程总表_课前课中课后.md)、[`GitHub 项目调研汇总`](docs/多态教学辅助工作站_GitHub项目调研汇总.md)、[`README 调研`](docs/多态教学辅助工作站_README调研_去重与复杂度.md) |

> 文档描述的是完整平台；其中出现的 `edu-kb/`、`plan/`、`tools/` 等路径属于主仓库，不能在本仓库解析。前端对应的接口语义以 L3 服务与接口规范为准。

---

## 五、与完整平台的关系

```text
外部 gateway（不在本仓库）
        ▲ HTTP / SSE
        │
  web/kb-web  web/admin-web
        │
      web/shared
```

本仓库是前端与文档的发布快照，不包含后端实现。若需要运行完整链路（上传、摄取、检索、RAG、技能运行），需要另行提供 gateway、OIDC、对象存储与检索服务。

---

## 六、安全与数据

- 不提交 `.env`、token、私钥、证书或本地数据库；
- 前端不持久化模型密钥；模型访问统一经 gateway；
- 文档中的 `docs/L3-数据资产与合规.md` 规定租户隔离、审计与留存约束；
- 发现安全问题请通过仓库 Issue 私下联系维护者，不要在公开 Issue 中粘贴密钥或租户数据。

---

## 七、许可证

本项目以 **Apache License 2.0** 发布。第三方前端依赖的许可与归属见 [`NOTICE`](NOTICE)、`web/package-lock.json` 与 `docs/OSS-ADOPTION.md`。
