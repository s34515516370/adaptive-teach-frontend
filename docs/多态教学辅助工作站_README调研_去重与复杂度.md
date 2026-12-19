# 多态教学辅助工作站 · README 抓取、去重与复杂度评估

> 数据时间：2026-12-14　|　来源：`/Users/admin/Downloads/多态教学辅助工作站_GitHub项目调研汇总.md`（127 个 GitHub 仓库链接）

> 方法：9 个子代理按功能域并行抓取每个仓库的 README 原文与 GitHub 元数据（star/license/language/pushed_at/size/文件树），逐个阅读后按统一判据给出复杂度与可复用性评分；本文件在其上做功能域汇总、去重归并与复杂度分布。

## 〇、交付物位置


```
/Users/admin/Downloads/
├── 多态教学辅助工作站_README调研_去重与复杂度.md   ← 本文件（总表）
└── 多态教学工作站_README调研/
    ├── README/<owner>__<repo>.md       126 份 README 原文
    ├── meta/<owner>__<repo>.json       每个仓库的 star/license/语言/推送时间/体积
    ├── meta/_fetch_log.tsv             抓取状态日志
    └── summaries/01..09_*.md           9 份分组详评（每项含定位/核心功能/技术栈/复杂度理由/去重/可复用性/README 质量）
```

## 一、抓取结果（先看这个）

- **127 个仓库 → 126 份 README 抓取成功，1 个缺失**：`JehuYu/dsh-plugins` 仓库 404（用户存在但无此公开仓库），调研文档中的这条链接已失效。
- 原文中的重复条目已去重：`NusaAI/quizclap-mcp`（1.5 与 9.4 各出现一次）、`THU-MAIC/OpenMAIC`（3.4 与第六章各出现一次），本表只保留一处。
- 原文中只写了名字、没有链接因而未抓取的条目：`edulab`（DSH 内置 3D 素材技能，已并入 dsh-edu-workbench 描述）、CourseReel 同类（Reynold97/MOOC、eduVID、courseify、media-scripter）、`vivian571/OpenMAIC`（已注明为同一项目）。
- **复杂度分布**（126 份可读 README）：低 25　中 55　高 46　— 低复杂度共 25 个，都是单文件/纯提示词/轻脚本，改改就能嵌进工作站。
- **可复用性分布**：高 53　中 58　低 15。
- star 为 2026-12-14 抓取快照；调研文档中原有的 star 估算（如 Toonflow ~22.9k、DeepTutor 数千~上万、CogVideo ~6-7k）已按实时值校正。

### 1.1 去重归并结论（必须先处理的 12 条）

| 类型 | 涉及仓库 | 处理建议 |
|---|---|---|
| fork 仓库 | ryonWang/3d-courseware、wzk2025/BodyVista、obj2012/LiveTalking、wangroot/awesome-ai-drama、pigracing/wrong-notebook、wesleykid/SurveyKing、brantshin/awesome-dsh-plugin、ggb6070/question-bank-paper-builder | 都是 0★ 的个人 fork，**不要当独立项目看**。分别改用上游：liangdabiao/3d-courseware（31★）、FreedomIntelligence/BodyVista（211★）、lipku/LiveTalking（约 1.2 万★）、DU8866-nice/awesome-ai-drama、margrop/wrong-notebook（779★）、javahuang/SurveyKing（约 4k★）；bra…/ggb… 上游亦 0★，思路可看不宜直接用 |
| 已改名/已迁移 | Halleck45/OpenPronounce → OpenPronounce/OpenPronounce；THUDM/CogVideo → zai-org；zhenshukeji/zhenyouxue → cloud-TA | 引用链接以新地址为准；CogVideo 约 13 个月未更新、LTX-Video 自标 Legacy，选型时按「停止维护」计 |
| 原文重复条目 | NusaAI/quizclap-mcp、THU-MAIC/OpenMAIC | 各只保留一处；quizclap-mcp 实际仅公开 MCP schema，服务本身闭源托管，不能自部署 |
| 同题多投·教师工作台壳体 | waowoo/dsh-edu-workbench、deepseek-harness-java/teacher-workbench、chan1988lee/classroom-workbench | 三选一：**主推 dsh-edu-workbench**（MIT、零运行时依赖、自带 SQLite+侧栏）。另两个只借鉴：classroom-workbench 是非商业许可，teacher-workbench 是预置演示数据 |
| 同题多投·教学模式引擎 | Mieah108/dsh-teach-me、wbj19552259912-netizen/dsh-teaching-mode、1Vewton/dsh-edu、863683348/dsh-plugin-education、Kirisame1969/dsh-project-based-learning | 都在向会话注入教学协议/工具；**工程范式主推 dsh-plugin-education**（单工具多 action），流程最全的是 dsh-teach-me，最轻的是 teaching-mode / dsh-edu |
| 同题多投·可编辑 PPT | yeasy/AutoPPT、hugohe3/ppt-master、icip-cas/PPTAgent、yeyuandi/AIPPT | **生成主推 AutoPPT**（原生可编辑 pptx + 版式中间模型），**质检主推 PPTAgent**（视觉审查 + PPTEval 维度）；PPTAgent 主分支已裁成 Skill 形态，论文版要回退 tag；AIPPT 为 HTML 截图中转的轻路线可参照 |
| 同题多投·AI 教学过程 | HKUDS/DeepTutor、THU-MAIC/OpenMAIC、Mieah108/dsh-teach-me、betulaltunyuva/learnlens-ai、free1101/socratic-tutor、Hi-sia/socratic-ai-tutor | DeepTutor 做运行时底座，OpenMAIC 做多形态输出范式；苏格拉底辅导两者（free1101 / Hi-sia）重叠，可合并只取其「防答案机器 + 行为测试」规范 |
| 同题多投·作文批改 | Alewn666/essay-grader、ZhenXiang6/SAD-essay-grading-system、justin-0101/AutoCorrection-V3.0-0407、zxq623/Automated-essay-scoring-… | **主推 essay-grader**（最小依赖、Flask 无数据库）；其余三个是训练/异步队列级重工程，且分别缺许可或缺权重 |
| 同题多投·学情分析 | maxingan2412/MathInsight、JaikChen/Grade-Analysis-Assistant、SAY-5/gradeview、davidzhu233-art/Learning-Trace-Platform-Demo、Tiger20240331/Intschool | **数学学科模型看 MathInsight 但注意 CC BY-NC-ND 禁商用**；通用成绩分析看 Grade-Analysis-Assistant / gradeview；Intschool 强绑定学校系统且在产活跃，可作工程范本 |
| 同题多投·LMS/教务 | edusoho/edusoho、PlayEdu/playedu、paideia-lms/Paideia-legacy-、su469843/docker-liook、zhenshukeji/zhenyouxue、joyapple/DD-CLASS、fengbinghui/oisys | **轻量私有化首选 docker-liook**（MIT、单容器）与 **DD-CLASS**（Apache-2.0、三角色权限）；EduSoho 商用要授权、云朵 AGPL，OISYS/Paideia 偏旧 |
| 同题多投·数字人/3D 教师 | virtual-teacher、LiveTalking、ai_teacher、avatar_teacher、3D-ai-school-threejs、Digital_Human_API、AINOBI、3d-courseware、sciencelab3d、BodyVista、navidix-webgl-labs | 3D 交互课件主推 3d-courseware（MIT 级限制少）与 sciencelab3d；数字人主推 virtual-teacher（有知识库+中文文档），实时授课才需 LiveTalking；其余为原型/停更，归并参考 |
| 同题多投·AI 影视创作 | Toonflow-app、waoowaoo、ArcReel、novelvids、aid-studio、ViMax、KomaSlate | **学生端工作台主推 Toonflow-app（MIT）**，框架看 ViMax，可控可追溯范式看 KomaSlate（DSH 原生）；ArcReel 是 AGPL、waoowaoo 自 v0.5 起 Elastic License 2.0，均不可闭源自由用 |

### 1.2 许可与真实性风险（落地前必查）

- **无许可证或 GitHub 未识别（43 个）**：表中标 `无声明` 或 `不明确*` 的仓库，默认按「保留所有权利」理解，代码不可直接复制进发行版。典型：deepseek-harness-java/teacher-workbench、AhmedAliDL/Course-Generator、linics/edu-toolkit、csdava/DeepStudy、free1101/socratic-tutor、baiyi-dea/RAG-Studio、fengbinghui/oisys 等。
- **README 自称 MIT 但仓库没有 LICENSE 文件**：tanghua-git/skill-instructional-design、schwert0501/everything-to-mindmap、liusai0820/mindmap-skill、justin-0101/AutoCorrection-V3.0-0407、IT21252990/SAAT、xeronsh/KomaSlate、youngzs/ai-teacher、Jily18/jy-ai-study、theringsofsaturn/3D-ai-school-threejs —— 以仓库实际文件为准。
- **强传染性/商用受限**：AGPL——baicai-edu、solaireepda、OpenPronounce、ArcReel、AINOBI、Hydro、zhenyouxue、Paideia、jnhu76/exam、24kchengYe/human-skill-tree；GPL——judge0、JPlag、hustoj(GPL-2.0)、desigator、pyvideotrans、SecRandom；非商业——magicjacky/k12-lesson-studio（PolyForm NC）、MathInsight（CC BY-NC-ND）、chan1988lee/classroom-workbench（非商业）、5iehomecc/AI-GGB-Sketch（仅学习）；商业授权/非 OSI——edusoho、waooAI/waoowaoo（Elastic 2.0）、PlayEdu 附加须知。
- **README 与实际不符**：zxq623 声称含权重与 notebook 实际缺失；justin-0101 与 zxq623 等无许可文件；`brantshin/awesome-dsh-plugin` 元数据标 fork 但 0★；`YZDame/headteacher-skill` 元数据亦标 fork（README 自述为原创技能包，引用前核对）。

## 二、分功能列表总表

列说明：**★** 为 2026-12-14 快照；**复杂度** 低＝单文件/纯提示词/轻脚本，几乎无重依赖；中＝需跑一个服务或依赖数据库/模型 API/中等代码量；高＝多服务/多容器/需 GPU 大模型/重前端。**可复用** 为对该工作站的借鉴价值。去重判定见「备注」。

### 一、工作台壳体与可插拔技能生态（最高优先级）

#### 1.1 工作站原型 / 教育发行版（5）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `waowoo/dsh-edu-workbench` | 0 | MIT | 中 | 高 | **主推·壳体原型**（与 classroom-workbench 日常事务面重叠，二选一） |
| `ECNU/EduWork` | 505 | MulanPSL-2.0 | 高 | 高 | 保留·唯一 DSH 教育发行版，偏重，借鉴为主 |
| `deepseek-harness-java/teacher-workbench` | 2 | 无声明 | 中 | 中 | 重叠→工作台类；预置演示数据，借鉴工具契约 |
| `Tiger20240331/Intschool` | 0 | MIT | 中 | 低 | 独立·强绑定学校 IntSchool 系统 |
| `Kirisame1969/dsh-project-based-learning` | 4 | MIT | 低 | 中 | 独立·项目制教学教练，极轻 |

#### 1.2 教学模式开关类插件（4）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `Mieah108/dsh-teach-me` | 1 | BSD-3 | 中 | 高 | 重叠群·教学模式引擎中功能最全（含档案/核查者/Remotion） |
| `wbj19552259912-netizen/dsh-teaching-mode` | 2 | MIT | 低 | 中 | 重叠群·状态头注入，极轻，可并入任一引擎 |
| `1Vewton/dsh-edu` | 3 | MIT | 低 | 中 | 重叠群·三工具极简工程样板 |
| `863683348/dsh-plugin-education` | 0 | MIT | 低 | 高 | 重叠群·单工具多 action 样板（推荐工程范式） |

#### 1.3 学科 / 学段垂直能力块（4）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `xiaoyuanwang220/geoteacher_preset` | 4 | MIT | 中 | 高 | 独立·高中地理垂直能力块范本 |
| `gengyabc/baicai-edu` | 3 | 不明确* | 中 | 中 | 独立·小学多包拆分；**AGPL-3.0-or-later** |
| `3250mingxiang-maker/zujuan` | 1 | MIT | 中 | 中 | 独立·外部组卷网封装，**第三方抓取合规风险** |
| `JehuYu/dsh-plugins` | — | 无声明 | ? | ? | **缺失**：仓库 404（仅调研文档提及） |

#### 1.4 Agent Skill 集合形态（5）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `YujxZJCN/teaching-skills` | 53 | MIT | 中 | 高 | **主推**·高校教师全生命周期技能套件 |
| `YZDame/ta-skills` | 0 | Apache-2.0 | 中 | 中 | 独立·LaTeX 助教技能包 |
| `YZDame/headteacher-skill` | 10 | MIT | 中 | 中 | 独立·班主任技能包（与工作台壳体事务面重叠） |
| `ichangting/taotao-skills` | 32 | 不明确* | 中 | 高 | 独立·一线教师 12 技能（K12 教案/课件） |
| `mattpocock/skills` | 346,746 | MIT | 低 | 中 | 保留·TEACH 技能上游源头，通用非教育专用 |

#### 1.5 MCP 教学工具集与生态基础设施（6）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `heshengtao/exameow` | 136 | Apache-2.0 | 高 | 高 | 独立·28 个 MCP 考试工具，重工程 |
| `NusaAI/quizclap-mcp` | 0 | MIT | 低 | 中 | **重复**（1.5 与 9.4）；仅公开 schema，服务闭源托管 |
| `24kchengYe/human-skill-tree` | 613 | 不明确* | 高 | 高 | 清单类·教育 Agent Skill/MCP 全景，做缺口规划用 |
| `dsh-market/dsh-market` | 14,694 | MIT | 高 | 中 | 清单/市场类·插件分发索引 |
| `brantshin/awesome-dsh-plugin` | 0 | CC0-1.0 | 低 | 中 | 清单类·fork → 以上游为准 |
| `Lincyaw/presmium` | 2 | Apache-2.0 | 高 | 高 | 独立·DSH 教育发行版范本，体量约 615MB，重 |

### 二、备课与教案生成

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `longkinght/lesson-plan-assistant` | 1 | MIT | 中 | 高 | **主推**·结构化一次生成、DOCX/MD/离线看板同源渲染 |
| `AhmedAliDL/Course-Generator` | 0 | 无声明 | 高 | 中 | 独立·PDF→教案+PPT+讲稿+MP4 重流水线 |
| `magicjacky/k12-lesson-studio` | 1 | 不明确* | 中 | 中 | 重叠·K12 全学科打包；**PolyForm 非商业** |
| `tanghua-git/skill-instructional-design` | 4 | 无声明 | 低 | 高 | 重叠·公开课问题链教学设计；README 称 MIT 但无 LICENSE |
| `Dragon-01-you/lesson-plan-skill` | 5 | MIT | 低 | 高 | 重叠·轻量教案 Skill，MIT |
| `linics/edu-toolkit` | 1 | 无声明 | 低 | 高 | 重叠·小学分层作业（A/B 卷）；无许可 |
| `Ddlandyelv/lesson_app` | 1 | MIT | 中 | 中 | 独立·作品图片→多模态分析→教案，独特输入路径 |

### 三、课件 / PPT / 知识可视化

#### 3.1 一键生成可编辑 PPT（4）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `yeasy/AutoPPT` | 2 | Apache-2.0 | 中 | 高 | **主推**·原生可编辑 pptx 引擎（SlidePlan/DeckSpec） |
| `hugohe3/ppt-master` | 84,531 | MIT | 中 | 高 | 重叠·多格式材料入口（README 体积巨大，含大量模板/图标） |
| `icip-cas/PPTAgent` | 5,316 | MIT | 中 | 高 | **主推质检**·视觉审查+PPTEval；主分支已裁为轻量 Skill 形态 |
| `yeyuandi/AIPPT` | 2 | MIT | 中 | 中 | 重叠·HTML 中转+截图合并的轻量路线 |

#### 3.2 知识图谱 / 思维导图（4）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `schwert0501/everything-to-mindmap` | 0 | 无声明 | 低 | 高 | 保留·确定性 SVG/PNG 导图（README 称 MIT 但无 LICENSE 文件） |
| `sanand0/mindgen` | 0 | MIT | 低 | 低 | 低星原型·D3 交互知识图谱，参考即可 |
| `liusai0820/mindmap-skill` | 2 | 无声明 | 低 | 低 | **不可开箱**·缺依赖 lib 代码且硬编码作者本机路径，归并掉 |
| `Graphify-Labs/graphify` | 160,757 | Apache-2.0 | 中 | 中 | 独立·文件夹编译为可查询知识图，与导图不同赛道 |

#### 3.3 微课脚本 / 教学动画视频（1）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `4R5T/coursereel` | 2 | MIT | 中 | 高 | 独立·3B1B 风格动画讲解视频流水线 |

#### 3.4 学科插图与可视化（4）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `liangdabiao/stem-illustration-skill` | 165 | 无声明 | 低 | 中 | 独立·STEM 教学插图模板库（24 场景） |
| `CodingFeng101/CanvasAnvil` | 929 | MIT | 高 | 高 | 独立·图表/流程图→可写回 .drawio，重前端 |
| `5iehomecc/AI-GGB-Sketch` | 4 | 无声明 | 低 | 中 | 独立·文字→GeoGebra 动态几何，纯前端极轻；仅学习用途声明 |
| `THU-MAIC/OpenMAIC` | 47,227 | MIT | 高 | 高 | **主推·多态集大成**（原文在 3.4 与第六章重复，只计一次） |

### 四、题库 · 组卷 · 试卷生成

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `zijian-optics/solaireepda` | 94 | AGPL-3.0 | 高 | 高 | **主推**·题库+组卷+图谱+学情闭环；**AGPL-3.0**，体重 |
| `bigmouseyan/exam-question-generator` | 0 | MIT | 中 | 中 | 独立·程序化验算防口算错误 |
| `wzsisshadiao-crypto/dq-questionbank-core` | 6 | Apache-2.0 | 中 | 高 | **主推轻量**·本地题库 schema/导入导出/Word 发布，Apache-2.0 |
| `ggb6070/question-bank-paper-builder` | 0 | 无声明 | 低 | 中 | fork（上游亦 0 star）+无许可；思路可借鉴，不直接复用 |
| `wesleykid/SurveyKing` | 0 | MIT | 高 | 中 | **fork**（0★）→ 上游 javahuang/SurveyKing（约 4k★）才是正主 |

### 五、考试 · 阅卷 · 作业批改 · 评测

#### 5.1 阅卷 / 主观题评分（6）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `jianshengchuanchaun/paper-grading-assistant` | 2 | MIT | 中 | 高 | **主推**·浏览器端 rubric 阅卷+人工复核队列，MIT |
| `umbra-w/grading-exam` | 1 | MIT | 高 | 中 | 独立·桌面端本地多模态批改+红笔痕迹合成 |
| `Qnh233/zhupiAI` | 2 | MIT | 中 | 高 | **主推轻量**·三级分流+HITL 复核，MIT |
| `CCU-Bioinformatics-Lab/ExamGrader` | 6 | MIT | 中 | 高 | 独立·手写 PDF 逐题评分+提示词注入识别 |
| `WDMoonMoonBird/exam-deep-seek` | 1 | MIT | 高 | 中 | 重叠重工程；「LLM 造尺+确定性量尺」思路值得抄 |
| `Anurag-Basuri/AI-Based-Exam-Evaluation-System` | 17 | MIT | 高 | 中 | 重叠·LangGraph 出题+strict-RAG 判分，微服务偏重 |

#### 5.2 作文 / 剧本批改（4）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `Alewn666/essay-grader` | 0 | MIT | 中 | 高 | **主推**·最小依赖本地作文批改（Flask 无 DB） |
| `ZhenXiang6/SAD-essay-grading-system` | 0 | 无声明 | 高 | 低 | 重叠·自训练手写 OCR，需 Supabase；无许可 |
| `justin-0101/AutoCorrection-V3.0-0407` | 4 | 无声明 | 高 | 低 | 重叠·Celery 异步重工程；README 称 MIT 但无 LICENSE。 |
| `zxq623/Automated-essay-scoring-based-on-deep-learning` | 1 | 无声明 | 中 | 低 | 重叠·离线 AES；README 声称的权重/notebook 实际缺失 |

#### 5.3 口语 / 发音评测（4）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `Halleck45/OpenPronounce` | 276 | AGPL-3.0 | 中 | 高 | **主推**·音素级四维评分；**AGPL-3.0**；已改名 OpenPronounce/OpenPronounce |
| `ganeshpawar95/edtech-pronunciation-api` | 1 | 无声明 | 中 | 低 | 重叠·离线轻量 FastAPI；无许可声明 |
| `dris1153/pronunciation-service` | 0 | Apache-2.0 | 中 | 高 | 独立·ONNX INT8 轻量推理服务，Apache-2.0 |
| `ZiOstudio/ielts-speaking-kit` | 0 | MIT | 中 | 高 | 重叠·雅思口语工作流；「诚实边界」设计可借鉴 |

#### 5.4 编程作业判题 OJ（3）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `judge0/judge0` | 4,538 | GPL-3.0 | 高 | 高 | **主推执行底座**·事实标准沙箱；**GPL-3.0** |
| `hydro-dev/Hydro` | 7,360 | AGPL-3.0 | 高 | 中 | 重叠·完整 OJ 平台（题库/比赛/评测队列），重 |
| `zhblue/hustoj` | 3,839 | GPL-2.0 | 高 | 中 | 重叠·传统轻量 OJ；**GPL-2.0** |

#### 5.5 作业提交 / 作品评阅（4）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `destrosvet/desigator` | 0 | GPL-3.0 | 高 | 高 | **主推**·多模态作品评阅原型（图/PDF/视频/GLB）；**GPL-3.0** |
| `wuerzh/ClassDrive` | 1 | MIT | 中 | 高 | **主推**·局域网作业收交底座，Go 单机；MIT。 |
| `FelixGoh06/ai-xuewei` | 2 | 无声明 | 中 | 中 | 重叠·作业收交管理（Cloudflare 部署）；**无许可证** |
| `IT21252990/SAAT` | 0 | 无声明 | 高 | 低 | 重叠·LLM 评代码/报告/视频+viva；无许可元数据 |

#### 5.6 互评 / 查重 / 错题归因（4）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `expertiza/expertiza` | 195 | MIT | 高 | 中 | 独立·成熟互评平台（Ruby on Rails），重 |
| `fanghon/antiplag` | 411 | Apache-2.0 | 中 | 中 | 独立·唯一覆盖图片作业查重的开源方案，Apache-2.0 |
| `jplag/JPlag` | 2,044 | GPL-3.0 | 中 | 高 | 独立·源码查重/串谋检测；**GPL-3.0** |
| `pigracing/wrong-notebook` | 0 | MIT | 高 | 高 | **fork**（0★）→ 上游 margrop/wrong-notebook（约 779★） |

### 六、多模态互动课堂与 AI 教师（教学运行时）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `HKUDS/DeepTutor` | 67,358 | Apache-2.0 | 高 | 高 | **主推**·AI 教师运行时（多引擎RAG/分层记忆/Persona），Apache-2.0 |
| `haolpku/Omni-Edu` | 1,797 | Apache-2.0 | 高 | 中 | 独立·可私有化教育基座模型族（4B/9B/27B），需 GPU |
| `youngzs/ai-teacher` | 0 | 无声明 | 高 | 中 | 独立·编程课六智能体；README 立项文档简陋但仓库多服务 |
| `Jily18/jy-ai-study` | 1 | 不明确* | 高 | 低 | 重叠·若依+多模态（朗读/生图/视频/数字人），License 识别为 NOASSERTION |
| `csdava/DeepStudy` | 1 | 无声明 | 中 | 中 | 重叠·Django 一站式多模态教学管理；无许可 |
| `betulaltunyuva/learnlens-ai` | 0 | MIT | 中 | 高 | 独立·可信答疑规范（页码/时间戳溯源+诚实拒答+二次校验） |
| `free1101/socratic-tutor` | 0 | 无声明 | 中 | 高 | 独立·本地离线苏格拉底家教，教育属性最强；无许可 |
| `Hi-sia/socratic-ai-tutor` | 1 | 无声明 | 低 | 中 | 重叠→可与 free1101 合并采用；「防答案机器」行为测试可借鉴 |
| `tonycug/QuestionSeeker` | 5 | 无声明 | 中 | 中 | 独立·错题五代理（苏格拉底+费曼+相似题） |
| `wen-xiner/Qin-path` | 0 | 无声明 | 中 | 高 | 独立·BKT/DKT/SAKT 三模型对比+可解释路径推荐 |

### 七、数字媒体 AI 创作

#### 7.1 端到端创作工作台（5）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `HBAI-Ltd/Toonflow-app` | 24,456 | MIT | 高 | 中 | **主推**·学生端 AI 创作工作台，MIT |
| `waooAI/waoowaoo` | 15,100 | 不明确* | 高 | 中 | 重叠·工业影视生产；**自 v0.5 起 Elastic License 2.0**，非 OSI 开源 |
| `ArcReel/ArcReel` | 7,596 | AGPL-3.0 | 高 | 高 | 重叠·剧本→分镜→视频→剪映草稿；**AGPL-3.0** |
| `Anning01/novelvids` | 419 | MIT | 高 | 中 | 重叠·小说转短剧（重制工坊/多轨剪辑） |
| `shijue-aid/aid-studio` | 2,055 | MIT | 高 | 中 | 重叠·漫剧短剧创作（Java 后端偏重） |

#### 7.2 分镜 / 剧本→视频多智能体框架（2）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `HKUDS/ViMax` | 13,446 | MIT | 中 | 高 | **主推**·分镜/剧本→视频多智能体框架，MIT |
| `xeronsh/KomaSlate` | 414 | 无声明 | 中 | 高 | 独立·DSH 原生可控可追溯创作（dryRun/审批/版本）；MIT 仅徽章声明 |

#### 7.3 本地生视频底座（3）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `Wan-Video/Wan2.2` | 19,853 | Apache-2.0 | 高 | 中 | **主推本地生视频底座**·TI2V-5B 单卡 24GB 可跑 720P |
| `Lightricks/LTX-Video` | 11,693 | Apache-2.0 | 高 | 中 | 备选·已标 Legacy，不再活跃 |
| `THUDM/CogVideo` | 13,372 | Apache-2.0 | 高 | 中 | 重叠·已重定向 zai-org，约 13 个月未更新，中文提示词友好 |

#### 7.4 AI 后期（剪辑 / 字幕 / 配音）（2）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `linyqh/NarratoAI` | 12,099 | MIT | 中 | 中 | **主推**·LLM 写稿→ffmpeg 剪辑→TTS→字幕→剪映草稿，MIT |
| `jianchang512/pyvideotrans` | 20,080 | GPL-3.0 | 中 | 高 | 独立·视频翻译配音本地化，GPL-3.0 |

#### 7.5 索引资源（选型参考）（3）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `wangroot/awesome-ai-drama` | 0 | CC0-1.0 | 低 | 中 | 清单类·**fork** → 上游 DU8866-nice/awesome-ai-drama |
| `PAMPAS-Lab/awesome-ai-short-drama` | 48 | 无声明 | 低 | 中 | 清单类·短剧工具索引（含 star/许可/核验日期） |
| `JuneYaooo/awesome-ai-media-cn` | 469 | 无声明 | 低 | 中 | 清单类·AI 视频工具精选，CC0（元数据未识别） |

### 八、3D / 虚拟仿真 / 数字人

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `ryonWang/3d-courseware` | 0 | 无声明 | 低 | 高 | **fork**（0★）→ 上游 liangdabiao/3d-courseware（31★） |
| `rudra496/sciencelab3d` | 32 | MIT | 中 | 中 | 独立·40+ 虚拟实验，Next.js+Three.js，MIT |
| `wzk2025/BodyVista` | 0 | MIT | 中 | 中 | **fork** → 上游 FreedomIntelligence/BodyVista（211★） |
| `NavidixStudio/navidix-webgl-labs` | 0 | MIT | 低 | 中 | 独立·7 个零构建 3D 实验，极轻 |
| `Amaz1ngTom/virtual-teacher` | 1 | MIT | 高 | 高 | 独立·可配置角色+知识库数字人；需 Qwen Key 与 FLOAT GPU |
| `GeekAcaCompany/AINOBI` | 0 | AGPL-3.0 | 高 | 中 | 独立·组件化课件/播放/数字人；**AGPL-3.0** |
| `obj2012/LiveTalking` | 0 | Apache-2.0 | 高 | 中 | **fork** → 上游 lipku/LiveTalking（约 1.2 万★） |
| `Utkarshraj5758/ai_teacher` | 0 | 无声明 | 中 | 中 | 重叠·3D 数字人教学闭环原型，无许可 |
| `navyagupta01/avatar_teacher` | 0 | 无声明 | 中 | 低 | 重叠·Three.js 虚拟教师+口型同步，无许可 |
| `theringsofsaturn/3D-ai-school-threejs` | 23 | 无声明 | 中 | 低 | 重叠·3D 教室+Mixamo，约两年半未更新 |
| `xaio6/Digital_Human_API` | 113 | MIT | 高 | 高 | 独立·PPT+数字人微课 API；需 ≥6GB 显存，2025 起停更 |

### 九、教学管理 · 学情 · 权限 · 私有化知识库

#### 9.1 LMS / 教学平台（4）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `edusoho/edusoho` | 1,868 | 无声明 | 高 | 低 | 主推重型 LMS；**商用须商业授权** |
| `PlayEdu/playedu` | 3,333 | Apache-2.0 | 高 | 低 | 重叠·企业培训 LMS（考务在商业版），Apache-2.0 附加使用须知 |
| `paideia-lms/Paideia-legacy-` | 51 | AGPL-3.0 | 高 | 低 | 重叠·单可执行 LMS（legacy 线），**AGPL-3.0** |
| `su469843/docker-liook` | 3 | MIT | 中 | 高 | **主推轻量**·单容器课程平台（作业/错题本/口语评分），MIT |

#### 9.2 学情分析 / 成绩诊断（4）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `maxingan2412/MathInsight` | 342 | 不明确* | 中 | 高 | **主推学情模型**·Rasch 建模+最近发展区推题；**CC BY-NC-ND 禁商用禁演绎** |
| `JaikChen/Grade-Analysis-Assistant` | 0 | 无声明 | 中 | 中 | 重叠·临界生雷达/四象限/Z-Score，仅学习交流声明 |
| `davidzhu233-art/Learning-Trace-Platform-Demo` | 1 | 无声明 | 低 | 低 | 重叠·演示级学情看板，单文件 |
| `SAY-5/gradeview` | 0 | MIT | 中 | 中 | 重叠·Postgres 侧聚合掌握度+下钻，MIT |

#### 9.3 班级 / 教务 / 考勤 / 权限（4）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `zhenshukeji/zhenyouxue` | 18 | AGPL-3.0 | 高 | 高 | 重叠·云朵教务社区版（商业版裁剪）；**AGPL-3.0**；已改名 cloud-TA |
| `joyapple/DD-CLASS` | 6 | Apache-2.0 | 中 | 高 | **主推轻量**·三角色+班级访问控制+操作日志，Apache-2.0 |
| `chan1988lee/classroom-workbench` | 2 | 不明确* | 低 | 中 | 重叠·单文件班主任工作台；**非商业许可**；与 dsh-edu-workbench 重叠 |
| `fengbinghui/oisys` | 0 | 无声明 | 中 | 中 | 重叠·SpringBoot+Vue2 教务，无许可 |

#### 9.4 考试 / 作业管理 + 私有化（1）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `jnhu76/exam` | 0 | AGPL-3.0 | 高 | 高 | 独立·完全离线考试全链路（组卷→监考→判分→发布）；**AGPL-3.0**，140MB 重，0★早期 |

#### 9.5 私有化 RAG 教学知识库（2）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `razeltech/EduRAG` | 0 | MIT | 高 | 高 | **主推**·气隙私有化 RAG（BM25+ONNX 混合检索+引用溯源+三角色），MIT |
| `baiyi-dea/RAG-Studio` | 1 | 无声明 | 高 | 中 | 重叠·本地 Ollama+ChromaDB RAG，轻量；无许可 |

#### 9.6 课堂互动 / 随机点名（2）

| 项目 | ★ | 许可 | 复杂度 | 可复用 | 去重判定 / 备注 |
|---|---:|---|---|---|---|
| `eastyou/classpick` | 0 | MIT | 低 | 高 | **主推轻量**·零依赖随机点名/分组 CLI，MIT |
| `SECTL/SecRandom` | 172 | GPL-3.0 | 高 | 中 | 重叠·图形化抽取互动（点名/抽奖/动态权重），GPL-3.0，体量 189MB |

> `不明确*` = GitHub 未识别到标准许可证或为 NOASSERTION，具体声明见 `summaries/` 对应条目。

## 三、复杂度分层速查（按「上手成本」重排）

**低复杂度（25 个，可直接嵌入/改写的轻能力块）**

`Kirisame1969/dsh-project-based-learning`、`wbj19552259912-netizen/dsh-teaching-mode`、`1Vewton/dsh-edu`、`863683348/dsh-plugin-education`、`mattpocock/skills`、`NusaAI/quizclap-mcp`、`brantshin/awesome-dsh-plugin`、`tanghua-git/skill-instructional-design`、`Dragon-01-you/lesson-plan-skill`、`linics/edu-toolkit`、`schwert0501/everything-to-mindmap`、`sanand0/mindgen`、`liusai0820/mindmap-skill`、`liangdabiao/stem-illustration-skill`、`5iehomecc/AI-GGB-Sketch`、`ggb6070/question-bank-paper-builder`、`Hi-sia/socratic-ai-tutor`、`davidzhu233-art/Learning-Trace-Platform-Demo`、`ryonWang/3d-courseware`、`NavidixStudio/navidix-webgl-labs`、`chan1988lee/classroom-workbench`、`eastyou/classpick`、`wangroot/awesome-ai-drama`、`PAMPAS-Lab/awesome-ai-short-drama`、`JuneYaooo/awesome-ai-media-cn`

**高复杂度（46 个，作为架构范本或独立部署，不要塞进壳体）** 主要三类：①大模型/GPU 底座（Wan2.2、LTX-Video、CogVideo、Omni-Edu、FLOAT 类数字人）；②完整平台（EduWork、presmium、edusoho、playedu、paideia-lms、Hydro、hustoj、expertiza、Toonflow-app/waoowaoo/ArcReel/aid-studio、jnhu76/exam、zhenyouxue、SurveyKing 等）；③多服务重型流水线（Course-Generator、exam-deep-seek、AI-Based-Exam-Evaluation-System、SAD-essay-grading-system、AutoCorrection、EduRAG 等）。其余详见表。

## 四、给工作站的落地建议（一句话版）

1. **壳体**：`dsh-edu-workbench`（MIT、零运行时依赖、SQLite+侧栏）+ `ECNU/EduWork` 的插件拆分/机构接入/关埋点策略；沿用 DSH「一切皆插件 + 发行清单」。
2. **教学核心**：备课 `lesson-plan-assistant`（结构化一次生成、多形态同源渲染）；课件 `AutoPPT` 生成 + `PPTAgent` 视觉质检；题库组卷 `dq-questionbank-core` 轻量起步、要闭环再看 `solaireepda`（AGPL）；艺术化输出 `OpenMAIC`/`DeepTutor` 做范本。
3. **最贴合原方案的实训链路**：学生端创作 `Toonflow-app` + 底层 `Wan2.2`、后期 `NarratoAI`；作品评阅 `desigator`（GPL）+ 局域网收交 `ClassDrive`（MIT）。
4. **第一梯队先装**：`dsh-edu-workbench`、`teaching-skills`、`dsh-plugin-education`、`dsh-edu`、`OpenMAIC`、`lesson-plan-assistant`、`AutoPPT`、`PPTAgent`、`dq-questionbank-core`、`essay-grader`、`desigator`、`ClassDrive`、`Toonflow-app`、`3d-courseware`（上游）、`Wan2.2`。
5. **避开**：`JehuYu/dsh-plugins`（404）、`mindmap-skill`（缺核心代码）、`3250mingxiang-maker/zujuan`（第三方站点抓取合规）、`wesleykid/SurveyKing` 等 fork 仓库（用上游）；不要直接复制任何标「无声明/不明确」的代码。
