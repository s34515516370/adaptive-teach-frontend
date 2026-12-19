# AGENTS.md · 前端与文档仓库

本仓库是多态教学辅助工作站的公开**前端 + 设计文档**仓库；`CLAUDE.md` 指向本文件。

## 一、范围

- **唯一代码区**：`web/`，包含 `kb-web`、`admin-web` 与 `shared` 三个 npm workspace。
- **唯一事实源**：`docs/`，核心产品、架构、接口、数据、实施与决策文档。
- **不包含**：Go/Rust/Python 后端、`contracts/`、K8s/Helm、`plan/`、`tools/`、内部台账与 audit 草稿。不要把这些内容加进本仓库。
- 后端服务通过外部 gateway 提供；前端只依赖 HTTP 与 SSE。

## 二、改动前阅读

| 要查/要改 | 先读 |
|---|---|
| 前端结构、命令、环境变量 | `web/README.md` |
| 产品范围与 FR | `docs/L2-产品需求规格.md` |
| 前端调用的 API/SSE 语义 | `docs/L3-服务与接口规范.md` |
| 数据隔离、审计、隐私 | `docs/L3-数据资产与合规.md` |
| 取舍与风险 | `docs/L5-风险与决策记录.md` |
| 第三方依赖许可 | `docs/OSS-ADOPTION.md`、`NOTICE` |

## 三、完成标准

在 `web/` 下依次通过：

```bash
npm run typecheck
npm run test
npm run build
```

改动 API 客户端或页面时，同步检查 `shared/src/types.ts`、`shared/src/api/client.ts` 与对应 hooks；不要新增静默 mock。新增依赖前先核对 `docs/OSS-ADOPTION.md` 的许可白名单。

## 四、硬约束

- 租户只来自 token claim；前端不得自报 `tenant_id` 作为授权依据（只作查询上下文）。
- 不提交 `.env`、token、私钥、证书、数据库或租户数据；密钥只经 gateway/credentialRef。
- 不引入后端代码、契约生成物或部署清单；`web/deploy/nginx` 仅用于 SPA 静态托管。
- 不提交 `node_modules`、`dist`、`web/kb-web/public/tesseract` 或 `*.tsbuildinfo`。
- 文档以引用为主：写 FR ID、服务名、章节号、ADR/风险 ID，不复制需求正文。

## 五、许可证

Apache-2.0。新增文件默认沿用仓库根 `LICENSE`；第三方代码必须保留其原始许可与归属，并更新 `NOTICE`/`docs/OSS-ADOPTION.md`（如适用）。
