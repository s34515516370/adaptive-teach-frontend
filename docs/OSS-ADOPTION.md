# OSS 采用与许可矩阵（ADR-1023）

> 日期：2026-12-16 ｜ 口径：**可分发的直接依赖只用 MIT / Apache-2.0**（传递依赖允许 BSD/ISC/0BSD/PostgreSQL License）。
> 例外项（MPL/AGPL/GPL）只能作为**本地运维工具或独立外部服务**，不得链接进产物、不得随代码分发，且必须单列说明。
> 本文件是本仓库第三方依赖与前端 OSS 选型的许可依据；主仓库的 `FUNCTION-OSS-ADAPTATION.md` 与 `PLUGIN-REGISTRY-AUDIT.md` 不在本导出仓库。新增依赖必须先改本表。

## 一、可直接依赖（MIT）

| 组件 | 用途 | 许可 |
|---|---|---|
| `antd` / `@ant-design/pro-components` | 前端组件/表格/表单 | MIT |
| `cmdk` | 全局搜索命令面板 | MIT |
| `@assistant-ui/react` | 问答线程原语 | MIT |
| `@uppy/core` / `@uppy/dashboard` / `@uppy/aws-s3` | 上传队列与 multipart | MIT |
| `@tiptap/react` / `@hocuspocus/server` | 富文本与协同（可选） | MIT（Comments/Collaboration 付费扩展不引入） |
| `pptxgenjs` | 客户端 PPTX（未选模板时直接从零生成） | MIT |
| `docx` | 客户端 DOCX | MIT |
| `fflate` | ZIP 打包 | MIT |
| `three` / `@react-three/fiber` / `@react-three/drei` | 3D 渲染 | MIT |
| `mp4-muxer` | 浏览器 MP4 封装 | MIT |
| `recharts` | 图表 | MIT |
| `mermaid` | 流程图/知识图 | MIT |
| `katex` | 数学公式 | MIT |
| `zod` | Schema 校验 | MIT |
| `@tesseract.js-data/chi_sim` | 浏览器 OCR 中文语言数据（自托管） | MIT |
| `@tesseract.js-data/eng` | 浏览器 OCR 英文语言数据（自托管） | MIT |
| `survey-core` / `survey-react-ui` | 互动题/投票 | MIT |
| `ml-matrix` | 客户端 Rasch/IRT | MIT |
| `react-pdf` | PDF 预览 | MIT |
| `LibreChat` / `chatbot-ui` | 会话交互参照（只借交互，不整体部署） | MIT |
| `one-api` | Provider/Token 表单参照 | MIT |
| `Svix` | WebHook 投递模型参照 | MIT |
| `chi` | Go 路由/中间件参照 | MIT |
| `sony/gobreaker` | 熔断 | MIT |
| `watermill` | Go 事件库 | MIT |
| `golang-migrate/migrate` | 迁移 | MIT |
| `pdfplumber` / `python-docx` / `openpyxl` | 解析 | MIT |
| `python-pptx` | 服务端模板渲染（template-python：打开租户模板、按版式写入 DeckSpec、保留母版/主题） | MIT |
| `python-multipart` | template-python 接收 multipart 模板与 spec | Apache-2.0 |
| `mammoth` | DOCX → HTML 结构化解析（表格/标题保留） | BSD-2-Clause |
| `filippo.io/age` | Go `credentialRef=age:/path` 解密（仅 model-gateway 链接） | BSD-3-Clause |
| `LlamaIndex` | 分块/评测参照 | MIT |
| `promptfoo` | 红队/回归 | MIT |
| `go-ldap` | LDAP 客户端 | MIT |
| `Tantivy` | BM25 参照 | MIT |
| `FastAPI` / `uvicorn` | 现有 Python 服务 | MIT/BSD |
| `vitest` | 前端引擎单测（devDependency） | MIT |

## 二、可直接依赖（Apache-2.0）

| 组件 | 用途 | 许可 |
|---|---|---|
| `@tremor/react` | 仪表盘图表 | Apache-2.0 | 评估后不采用：v3 组件依赖 Tailwind 预设，与现有 antd/CSS 变量主题冲突；A1 保留自研 `UsageBars`，A4 图表再评估 |
| `fuse.js` / `flexsearch` / `Searchkit` | 本地/分面检索 UI | Apache-2.0 |
| `diff-match-patch` | 版本差异 | Apache-2.0 |
| `docx-preview` | DOCX 预览 | Apache-2.0 |
| `xlsx`（SheetJS CE） | XLSX 读写 | Apache-2.0 |
| `tesseract.js` | 浏览器 OCR | Apache-2.0 |
| `@dimforge/rapier3d-compat`（Rapier WASM） | 浏览器 3D 物理（tc-22） | Apache-2.0 |
| `@react-three/rapier`（Rapier） | 物理（备选，未采用） | Apache-2.0（包许可以 npm 为准） |
| `Apache Tika` | 文档解析（server 模式） | Apache-2.0 |
| `PaddleOCR` / `tesseract` | OCR | Apache-2.0 |
| `Haystack` / `RAGAS` / `NeMo Guardrails` / `Guardrails AI` | RAG/护栏/评测 | Apache-2.0 |
| `Casbin` / `OpenFGA` / `Casdoor` | 授权模型/参照 | Apache-2.0 |
| `Keycloak` | OIDC/SAML/LDAP | Apache-2.0 |
| `OpenSearch` / `Milvus` / `Vespa` | 检索/向量/混合排序参照 | Apache-2.0 |
| `OpenTelemetry` / `Prometheus` / `Perses` | 可观测 | Apache-2.0 |
| `Kafka` / `Debezium` / `Dagster` | 事件/outbox/编排 | Apache-2.0 |
| `OPA` / `Kyverno` / `Trivy` / `Syft` / `cosign` | 策略/扫描/签名 | Apache-2.0 |
| `APISIX` / `Kong` | 网关插件参照 | Apache-2.0 |
| `Superset` / `Airflow` | 仪表盘/任务交互参照（不部署） | Apache-2.0 |
| `FileBrowser` | 回收站/分享交互参照（已归档） | Apache-2.0 |
| `AutoPPT` / `PPTAgent` / `OpenMAIC` / `DeepTutor` | SlidePlan/质检/课程包/辅导参照 | Apache-2.0 / MIT |

## 二·补、内置模板资产（可分发的第三方 `.pptx`）

> 仅收录许可明确允许商用、再分发与修改的模板；来源与署名同时写入 `edu-kb/services/skills-go/deck_templates/NOTICE.md`。

| 资产 | 来源 | 许可 | 署名 / 改动 |
|---|---|---|---|
| `oss-mck-editorial.pptx` | https://github.com/likaku/Mck-ppt-design-skill | Apache-2.0 | Copyright 2024-2026 Kaku Li；未改文件，运行时由 `template-python` 渲染副本 |
| `oss-inner-chapter.pptx` | https://github.com/tristan-mcinnis/pptx-from-layouts-skill | MIT | Copyright (c) 2026 Tristan；未改文件，运行时渲染副本 |

- 排除口径：README 声明非商用或许可不明、仅含演示占位、无标题/正文占位符、超过 20 MiB 的候选；检索与被拒记录见 `edu-kb/deliverables/2026-12-17/模板渲染验收报告.md`。

## 三、传递依赖白名单（不直接引入）

`PostgreSQL License`（pgvector）、`BSD-2-Clause`（mammoth）、`BSD-3-Clause`（`golang.org/x/time/rate`、`age`、`crewjam/saml`）、`ISC`、`0BSD`、`CC0`（仅元数据/清单，不引代码）。

## 四、例外项（不得分发/链接）

| 组件 | 许可 | 允许的使用方式 | 替代 |
|---|---|---|---|
| MinIO | AGPL-3.0 | 仅作为独立对象存储服务由运维部署，不分发、不修改 | **SeaweedFS（Apache-2.0）** |
| Grafana | AGPL-3.0 | 仅本地运维可视化，不打进产物 | Perses（Apache-2.0） |
| Loki | AGPL-3.0 | 仅本地日志，不分发 | Vector + 文件/对象存储（Apache-2.0） |
| SOPS | MPL-2.0 | 仅密钥文件加密工具，不链接进服务 | `age`（BSD-3）+ env/file `credentialRef` |
| OpenBao（Vault 替代） | MPL-2.0 | 仅部署级密钥服务，不链接 | `age` + K8s Secret（本地等价） |
| ClamAV | GPL-2.0 | 仅独立扫描服务（进程隔离），不链接、不分发 | YARA（BSD-3）规则扫描 |

## 五、明确禁用（许可红线）

| 项目 | 许可/原因 |
|---|---|
| SolaireEPDA、ArcReel、OpenPronounce、Judge0、JPlag、Hydro、LiveTalking 上游部分、EduSoho | AGPL/GPL/商业授权，只可借鉴交互/数据形状，不引代码 |
| MathInsight | CC BY-NC-ND 4.0，禁商用禁演绎，不引代码/数据 |
| k12-lesson-studio、classroom-workbench | PolyForm/非商业，禁用 |
| LiteLLM、Coqui TTS、Remotion、Marp/Slidev/reveal.js 作为 PPTX 方案 | 许可不明或非目标方案，禁用 |
| TripoSR、SadTalker、Wav2Lip、GPT-SoVITS、Hunyuan3D | 权重许可不明/非 MIT，禁用 |
| OFQBank 题库/图谱相关内容 | 项目边界，禁用 |

## 六、维护规则

1. 新增直接依赖：先在本表登记（名称/版本/许可/用途），再改 `package.json`/`go.mod`/`requirements.txt`。
2. `node scripts/check-licenses.mjs` 在 CI/批次收尾执行；未知包告警、禁用包失败。
3. 例外项必须在部署文档与证据中标注“非分发依赖”。
4. 每季度复核一次上游许可变化（R-119）。
