# web · 前端工作区

本目录是两个 React SPA 与共享前端库的 npm workspaces 根。运行方式、仓库范围与文档导航见上级 [README](../README.md)。

## 一、Workspace

| 目录 | 包名 | 作用 |
|---|---|---|
| `kb-web/` | `kb-web` | 教师/学生知识库工作台；端口 5173 |
| `admin-web/` | `admin-web` | 平台/租户管理后台；端口 5174 |
| `shared/` | `@edu-kb/shared` | 共享组件、OIDC、API 客户端、hooks、类型与浏览器侧技能引擎 |
| `scripts/` | — | `copy-ocr-assets.mjs` 等构建脚本 |
| `deploy/nginx/` | — | 两个 SPA 的静态托管配置，供 Dockerfile 使用 |

## 二、运行时链路

```text
Browser
  └─ AppBootstrap
       ├─ GET ${VITE_GATEWAY_URL}/v1/config
       ├─ OIDC (authority = config.oidc_issuer)
       └─ ApiProvider / QueryClient / TenantProvider
            └─ 页面 hooks → fetch / SSE
```

- `VITE_GATEWAY_URL` 默认 `http://localhost:8080`；
- `GET /v1/config` 返回 `oidc_issuer`、`oidc_scope`、`mock`、`version` 等运行时字段；
- `kb-web` 与 `admin-web` 的 OIDC client id 分别为 `kb-web` / `admin-web`；
- gateway 不在本仓库；未启动时首屏显示“无法连接网关”，不会使用静默 mock。

## 三、本地开发

```bash
npm ci
npm run dev:kb
npm run dev:admin
```

环境变量放在 `web/.env.local`，可从 [`.env.example`](.env.example) 复制：

```dotenv
VITE_GATEWAY_URL=http://localhost:8080
```

修改后需重启 Vite。

## 四、检查与构建

```bash
npm run typecheck
npm run test
npm run build
```

- `typecheck` 对两个 SPA 执行 `tsc --noEmit`；
- `test` 使用 Vitest 跑共享引擎与组件测试；
- `build` 先复制 OCR 运行时资产，再分别构建两个 SPA。

构建产物为 `kb-web/dist` 与 `admin-web/dist`，不提交。

## 五、OCR 与 3D 资产

- `kb-web/public/tesseract/` 在 `npm install` 后由 `scripts/copy-ocr-assets.mjs` 从 `tesseract.js`、`tesseract.js-core` 与 `@tesseract.js-data/*` 复制生成，已加入 `.gitignore`；
- 浏览器只在教师使用 OCR 相关技能时加载这些资产；
- `kb-web/public/models/sample-lab.glb` 是 3D 实验的轻量样例资产，保留在仓库中。

## 六、Docker

在仓库根执行：

```bash
docker build -f web/kb-web/Dockerfile web
docker build -f web/admin-web/Dockerfile web
```

Dockerfile 以 `web/` 为 build context，静态 nginx 配置位于 `web/deploy/nginx/`。镜像只提供 SPA 与静态文件，不包含 gateway。

## 七、排障

| 现象 | 检查 |
|---|---|
| “无法连接网关” | `VITE_GATEWAY_URL` 是否可达；gateway 是否提供 `/v1/config` |
| 登录循环/回调失败 | OIDC issuer、client id、redirect URI `${origin}/callback` 是否在 IdP 注册 |
| OCR 资产缺失 | 先执行 `npm ci`，再运行 `predev`/`prebuild` 或直接 `node scripts/copy-ocr-assets.mjs` |
| 构建 OOM | 用 Node 22；避免在低内存环境并行构建两个 SPA |
