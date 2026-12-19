# 多态教学辅助工作站 · GitHub 项目调研汇总

> 调研日期：2026-12-13
> 调研方式：主代理首轮 6 方向检索 + 6 个子代理并行深挖（多模态教学前沿 / 作业批改评测 / 课件PPT与知识可视化 / 数字媒体AI创作 / 教学管理学情 / 多态DSH生态）
> 范围：均为 GitHub 开源项目，聚焦**功能层面**；star 为检索时快照估算，随时间变化，以 GitHub 实时页面为准
> 定位：这些项目是「多态教学辅助工作站」的**功能参考与可复用能力块**，本轮只做搜寻整理，不含开发

---

## 〇、核心结论（先看这个）

1. **"多态"在 GitHub 上有明确对应：DSH（DeepSeek Harness）插件/技能生态。** 那里已形成"运行时插件 → 学科垂直能力块 → 可移植 Agent Skill 集合 → MCP 教学工具集 → 教育发行版与市场"五层结构，与"多态教学辅助工作站"定位高度契合。建议工作站**沿用 DSH 的"一切皆插件 + 发行清单"组合方式**，而不是另起炉灶。
2. **工作站的能力拼图已齐全**，共 9 个功能域：工作台壳体与可插拔技能 / 备课教案 / 课件PPT与知识可视化 / 题库组卷 / 考试阅卷与作业批改 / 多模态互动课堂与AI教师 / 数字媒体AI创作 / 3D与数字人 / 教学管理学情与私有化知识库。
3. **两轮合计约 120+ 个新项目**，本文件已去重（OpenMAIC、DeepTutor、skill-instructional-design 等重复项已合并）。
4. **共性设计模式**（最值得抄的四条）：①结构化中间数据一次生成、多形态同源渲染；②生成后校验闭环（视觉审查 / 事实核查 / 契约校验 / 人在环门控）；③单一入口工具聚合多 action（模型负责内容、插件负责结构）；④本地优先 / 可私有化 / 引用溯源 / 数据不出机。

---

## 一、工作台壳体与可插拔技能生态（DSH 多态，最高优先级）

### 1.1 工作站原型 / 教育发行版（已确认，首轮）
| 项目 | 链接 | 核心功能 |
|---|---|---|
| dsh-edu-workbench | https://github.com/waowoo/dsh-edu-workbench | 12 页签教学工作台（今日/任务/座位/提问器/离堂条/课程表/请假/备课/命题/学情/班级/设置），10 教学技能 + 4 类 3D 课堂素材脚本，本地 SQLite，对话式登记请假/离堂条。**几乎就是工作站现成原型** |
| EduWork (ECNU) | https://github.com/ECNU/EduWork | 基于 DSH 的教育发行版，机构接入 + 插件/技能/桌面环境，学校定制不改 UI |
| teacher-workbench | https://github.com/deepseek-harness-java/teacher-workbench | Java 原生插件：学情热力图、错题归集、分层练习、教案初稿、作文批改要点 |
| IntSchool teacher workbench | https://github.com/Tiger20240331/Intschool | 单文件双语教师工作台：课表/出勤/风险分层/5E 教案模板 |
| dsh-project-based-learning | https://github.com/Kirisame1969/dsh-project-based-learning | 项目制教学教练，教学法与学科内容分离、领域导航可整体替换 |

### 1.2 教学模式开关类插件（可插拔教学引擎，新增）
| 项目 | 链接 | 核心功能 | 借鉴点 |
|---|---|---|---|
| dsh-teach-me · 教学模式 | https://github.com/Mieah108/dsh-teach-me | 循序教学/诊断起点；交互课程（公式·闪卡·时间线·图表）；客观题判分+开放题初评；学习档案跨会话续读；弹性核查（0~4 核查者）；可选 Remotion 渲染教学动画 | "会话模式+侧栏课堂+落盘档案"三件套，核查者数量可调，课程可导出离线单文件 |
| dsh-teaching-mode · 教师模式 | https://github.com/wbj19552259912-netizen/dsh-teaching-mode | /teaching on\|off；讲小知识点→出题→错因定位到层级→补题→出复习资料；v0.9 加"备课闸门"（没备课不许讲/出題）；状态按会话落盘 | 把教学法编码成注入每轮请求的"状态头" |
| dsh-edu-mode | https://github.com/1Vewton/dsh-edu | 三工具 edu_course / edu_notes / edu_quiz；五阶段：查权威源→讲解→笔记→出题→进度；课程文件落盘 | 工具设计极干净（纯判分函数 + ctx.fs 沙箱写入 + 会话日志），最佳"可插拔能力块"工程样板 |
| dsh-plugin-education | https://github.com/863683348/dsh-plugin-education | 单一 edu_kit 工具 8 个 action：lesson/quiz/rubric/flashcard/level/grade/studyplan/question/classstats；纯逻辑零依赖可单测 | 一个工具聚合多种"结构+校验"原子能力，模型负责内容、插件负责结构 |

### 1.3 学科/学段垂直能力块（新增）
| 项目 | 链接 | 核心功能 |
|---|---|---|
| geoteacher_preset (GeoSparkAI) | https://github.com/xiaoyuanwang220/geoteacher_preset | 高中地理：8 工具链（geo_taxonomy/search/solve/judge/explain 等）+ 162 节点三级考点库 + 7 省真题；"隔离盲做→逐问核验→教学化讲题"三段式；教学设计/学习材料/课堂观察三件套 HTML+DOCX |
| baicai-edu · 白菜教育 | https://github.com/gengyabc/baicai-edu | 小学：7 个 npm 包按"共享底座+学科包+学段包+教具包"拆分（learn/math-common/math-primary-low/high/math-board/chinese-reading/english） |
| zujuan · 组卷网选题插件 | https://github.com/3250mingxiang-maker/zujuan | 16 工具把外部题库网站封装成标准工具集：登录→按知识点选题→抓答案解析→导出教师版/学生版讲义（HTML/PDF/Word/MD）。*仅借鉴架构，注意第三方站点抓取合规* |
| JehuYu/dsh-plugins | https://github.com/JehuYu/dsh-plugins | 一个仓库多插件"能力块货架"：阅卷工作台 / 授课进度 / 三视图工作台 / 小题成绩分析 |

### 1.4 Agent Skill 集合形态（跨 harness 可移植，新增）
| 项目 | 链接 | 核心功能 |
|---|---|---|
| teaching-skills · 高校教师教学技能套件 | https://github.com/YujxZJCN/teaching-skills | 15 技能/90 模式/38 个 /ts-* 命令，覆盖设计→构建→评估→实施→反思→改进；course-designer/lesson-builder/assessment-architect/submission-auditor/teaching-pipeline 编排器 + 门控 + Course Passport 数据模型 |
| ta-skills · 教师AI助教技能包 | https://github.com/YZDame/ta-skills | 5 技能（板书试卷数字化 / LaTeX 讲义 / OCR / 几何图形生成校验 / 竞赛解题），以 LaTeX 串起多技能，跨 Codex/Claude/WorkBuddy/DSH 复用 |
| headteacher-skill · 班主任技能包 | https://github.com/YZDame/headteacher-skill | 5 业务技能 + 3 后端适配（飞书/Notion/Obsidian）；统一数据协议（entity_type/revision/dry_run/tombstone） |
| ichangting/taotao-skills | https://github.com/ichangting/taotao-skills | 一线教师 12 个教学技能（备课三份 Word / 课件生成 / 整本书阅读 / 中考备考 / 教研写作等），首轮已确认 |
| mattpocock/skills | https://github.com/mattpocock/skills | TEACH 教学技能源头，38 技能集，"小而可组合、可自行修改" |

### 1.5 MCP 教学工具集与生态基础设施（新增）
| 项目 | 链接 | 核心功能 |
|---|---|---|
| exameow · 过了喵 | https://github.com/heshengtao/exameow | 28 个 MCP 工具（解析/出题/判分/讲解/导出/题库/错题/next_question 连续陪练/考试发布），三端 MCP 端点 + CLI + Skill，本地免密 |
| quizclap-mcp | https://github.com/NusaAI/quizclap-mcp | 26 工具：课堂实时测验/投票/词云/匿名问答/闭卷监考/课件同步/Moodle 互通/课后分析（难度·区分度·KR-20·CLO 达成度）；机器可读规范便于智能体发现 |
| human-skill-tree · 教育AI landscape | https://github.com/24kchengYe/human-skill-tree/blob/HEAD/docs/landscape.md | 教育 Agent Skills 与 MCP 全景清单 + "尚无技能的空白机会"，用来规划工作站还缺哪些能力块 |
| dsh-market / awesome-dsh-plugin | https://github.com/dsh-market/dsh-market · https://github.com/brantshin/awesome-dsh-plugin | DSH 插件市场与精选索引；format-1 索引源分发。工作站应沿用"发行清单"而非另起炉灶 |
| Lincyaw/presmium | https://github.com/Lincyaw/presmium | 面向不懂代码教师的备课/演示发行版，核心离开模型与 dsh 也能工作，多产物（网站/幻灯片/notebook/视频）。"教学 workstation 作为 dsh 定制发行版"的直接范本 |

---

## 二、备课与教案生成

| 项目 | 链接 | 核心功能 |
|---|---|---|
| lesson-plan-assistant | https://github.com/longkinght/lesson-plan-assistant | 教学设计做成结构化数据，同源生成可编辑教案 DOCX + 知识图谱 MD + 离线课程看板 HTML；脚本做契约校验/渲染/一致性验收；学校 Word 模板通道。**"结构化数据→多形态同源渲染"最契合多态定位** |
| Course-Generator (CourseGen) | https://github.com/AhmedAliDL/Course-Generator | PDF 书/课程大纲→结构化教案+幻灯片+逐页讲稿+带旁白 MP4+可提问 AI 讲师+pptx，约 45 个 Python 模块（FAISS/SpeechT5/Whisper/MoviePy） |
| k12-lesson-studio | https://github.com/magicjacky/k12-lesson-studio | 中小学全学科，教材 PDF 一句话跑通教案+可编辑 PPT+Three.js 3D 演示视频+断网互动 PK 网页+红笔解析试卷+错题卡；包体<0.9MB |
| skill-instructional-design | https://github.com/tanghua-git/skill-instructional-design | 中小学公开课教学设计，"问课"问题链驱动，9 智能体，ICAP/布鲁姆/ABCD 目标，标准 Word 排版引擎 |
| lesson-plan-skill | https://github.com/Dragon-01-you/lesson-plan-skill | Claude Code 智能教案生成器，5 分钟出完整教案，布鲁姆分类法 |
| linics/edu-toolkit | https://github.com/linics/edu-toolkit | 小学 Agent Skill：教材课标→教学设计 + 双页分层作业（A/B 卷）+ 教师答案，不绑定特定模型 |
| Ddlandyelv/lesson_app | https://github.com/Ddlandyelv/lesson_app | 上传作品图片，Qwen-VL/Kimi-VL 分析→自动生成教案，Word/PDF 双导出（多模态输入路径） |

---

## 三、课件 / PPT / 知识可视化

### 3.1 一键生成可编辑 PPT
| 项目 | 链接 | 核心功能 | 借鉴点 |
|---|---|---|---|
| yeasy/AutoPPT | https://github.com/yeasy/AutoPPT | 主题/大纲/模板→原生可编辑 .pptx；SlidePlan/DeckSpec 版式中间模型；企业模板复用、单页 regenerate/remix；多 provider + 离线模式 | 原生可编辑 + 版式中间模型 + 单页重生成，课件生成核心引擎 |
| ppt-master | https://github.com/hugohe3/ppt-master | PDF/DOCX/URL/MD/粘贴文字→可编辑 pptx，模板/主题/讲稿/动画/旁白，Agent Skill 形态 | 多格式材料入口 + 模板化输出 |
| PPTAgent (中科院) | https://github.com/icip-cas/PPTAgent | 反射式 PPT 智能体，分析参考 PPT 提取版式 schema→大纲→迭代编辑；多模态视觉审查；PPTEval 三维评估（内容/设计/连贯性）；EMNLP2025/ACL2026 论文 | **视觉审查闭环 + 质量评估维度，课件自动质检** |
| AIPPT (yeyuandi) | https://github.com/yeyuandi/AIPPT | Word/文本/MD→大纲 JSON→HTML 幻灯片→Playwright 截图→合并 pptx；CLI+Web 向导；可插拔 Ollama/DeepSeek | HTML 做版式中转 + 逐页截图的轻量路线 |

### 3.2 知识图谱 / 思维导图
| 项目 | 链接 | 核心功能 |
|---|---|---|
| everything-to-mindmap | https://github.com/schwert0501/everything-to-mindmap | 文字/文档→结构化 JSON + 确定性 SVG/PNG 思维导图；信息密度分档（15-100 节点）；跨文档关系带证据 |
| mindgen | https://github.com/sanand0/mindgen | LLM→交互式层级知识图谱，D3.js 拖拽折叠，实时流式生成 |
| mindmap-skill | https://github.com/liusai0820/mindmap-skill | 图片/文档→XMind（可编辑）/PNG/Markdown 三格式同源输出，Claude Skill 形态 |
| Graphify | https://github.com/Graphify-Labs/graphify | 任意文件夹（代码/文档/PDF/图片/音视频）编译成可查询知识图（非向量 RAG），tree-sitter 全本地零 LLM，输出 graph.json/交互 graph.html |
| Graphify-Labs 同类：sanand0/mindgen、Sudhirkumar6009/MindMapAI（多智能体→思维导图/流程图/时间线多图类型） |

### 3.3 微课脚本 / 教学动画视频
| 项目 | 链接 | 核心功能 |
|---|---|---|
| coursereel | https://github.com/4R5T/coursereel | 教材/幻灯片→3Blue1Brown 风格动画讲解视频；每个视频是一个 JS 模块驱动确定性 SVG 引擎；多智能体流水线+事实核查+TTS/Whisper 质检；断点续跑 |
| CourseReel 同类：Reynold97/MOOC（PDF→带讲师对白分镜故事板）、eduVID（多 provider 媒体编排）、courseify（课程规划→视频脚本→多平台导出）、media-scripter（微课口播体+分镜+字幕三位一体） |

### 3.4 学科插图与可视化
| 项目 | 链接 | 核心功能 |
|---|---|---|
| stem-illustration-skill | https://github.com/liangdabiao/stem-illustration-skill | STEM 教学插图，24 场景模板/6 学科/4 风格，统一生图脚本 + 学术诚信保护（规避 AI 画错箭头/文字） |
| CanvasAnvil | https://github.com/CodingFeng101/CanvasAnvil | AI 图表/流程图生成器 + 无限画布，可写回可编辑 .drawio，自托管 drawio 替代 |
| AI-GGB-Sketch | https://github.com/5iehomecc/AI-GGB-Sketch | 文字/题目图片→AI 生成 GeoGebra 命令绘制动态几何图形，纯前端 |
| OpenMAIC | https://github.com/THU-MAIC/OpenMAIC | 主题/文档→互动课堂：幻灯片+测验+互动仿真+PBL；AI 教师/同学多智能体+白板同屏；3D 可视化/仿真/小游戏/思维导图/在线编程；多模态输入+本地模型 provider+导出 PPTX/离线 HTML/MP4。**"多态"集大成参考**（另有 vivian571/OpenMAIC 同名搜索结果，实为同一项目的变体入口，已合并） |

---

## 四、题库 · 组卷 · 试卷生成

| 项目 | 链接 | 核心功能 |
|---|---|---|
| SolEdu (SolaireEPDA) | https://github.com/zijian-optics/solaireepda | 六大模块：试卷编译 ExamCompiler（学生版/教师版 PDF）、题库管理 KnowledgeForge（YAML/ZIP 交换包）、知识图谱 AxiomGraph、学情分析 EduAnalysis、教育绘图 PrimeBrush、AI 助手 Solaire；闭环"备课→组卷→考试→分析→改进"；Web+Windows(Tauri) |
| gygy-open/question-bank | https://github.com/topics/question-bank | AI 原生题库+组卷，Word/MD/图片智能导入、LaTeX、MCP |
| exam-question-generator | https://github.com/bigmouseyan/exam-question-generator | 考纲→题库→程序化验算→组卷导出，"AI 生成+程序算数"避免口算出错；覆盖行测/CFA/基金 |
| dq-questionbank-core | https://github.com/wzsisshadiao-crypto/dq-questionbank-core | 本地优先可视化题库，来源文档→Word 试卷完整工作流，LaTeX/DOCX/PDF，插件发现与稳定 API |
| question-bank-paper-builder | https://github.com/ggb6070/question-bank-paper-builder | 试卷/答案/解析整理成结构化题库，按题型/难度/知识点随机组卷，本地 MathJax + Chromium 导 A4 PDF |
| SurveyKing | https://github.com/wesleykid/SurveyKing | 自托管问卷/考试/题库练习三合一，AI 建表单，随机组卷自动判分，错题本，内置 H2 可迁 MySQL，Docker 一分钟启动 |

---

## 五、考试 · 阅卷 · 作业批改 · 评测

### 5.1 阅卷 / 主观题评分（首轮已确认）
| 项目 | 链接 | 核心功能 |
|---|---|---|
| paper-grading-assistant (GradeFlow) | https://github.com/jianshengchuanchaun/paper-grading-assistant | 本地浏览器阅卷，结构化评分规则、并排原卷复核、待复核队列、成绩导出、IndexedDB 自动保存 |
| grading-exam · AI 阅卷助手 | https://github.com/umbra-w/grading-exam | 桌面端 100% 本地，多模态视觉大模型；红笔痕迹合成（✓/✗/得分徽章/总分双圈），批注 PDF + Excel 双导出；网阅平台辅助 + 试运行不自动提交；截图提取评分细则 |
| zhupiAI | https://github.com/Qnh233/zhupiAI | 主观题结构化评分、人工复核队列、学情分析、多卷批量 |
| ExamGrader | https://github.com/CCU-Bioinformatics-Lab/ExamGrader | 手写 PDF 逐题评分报告、多学生分卷、学生答案提示词攻击识别 |
| exam-deep-seek | https://github.com/WDMoonMoonBird/exam-deep-seek | 编程作业判题：客观题自动判分 + 代码题 AI 批改，Vue3+Express+MySQL+DeepSeek，MIT 可自部署 |
| AI-Based-Exam-Evaluation-System | https://github.com/Anurag-Basuri/AI-Based-Exam-Evaluation-System | LangGraph 智能体从教材生成考试 + strict-RAG 主观题判分，微服务架构 |

### 5.2 作文 / 剧本批改（新增）
| 项目 | 链接 | 核心功能 |
|---|---|---|
| essay-grader | https://github.com/Alewn666/essay-grader | 拍照/拖拽上传 OCR→按中考 60 分标准给总分/档次/逐段批注/修改全文/提分建议；流式改写可中断、追问；仅依赖 Flask 无数据库，双击即用。**最小依赖本地化，适合剧本/图片作业批改克隆** |
| SAD-essay-grading-system | https://github.com/ZhenXiang6/SAD-essay-grading-system | 自训练 ResNet18 中文手写 OCR + 稿纸格线切割；Gemini 语义修正；RAG"作文小家教"；React+Supabase |
| AutoCorrection-V3.0 | https://github.com/justin-0101/AutoCorrection-V3.0-0407 | AI 多维评分+点评+改进；批量异步 Celery 队列 + Prometheus 监控；DashScope/DeepSeek 双 API |
| Automated-AES | https://github.com/zxq623/Automated-essay-scoring-based-on-deep-learning | RoBERTa+MLP 回归评分，Flask-RESTful+Streamlit，批量 CSV，SQLite 历史，原文件归档（端到端离线 AES） |

### 5.3 口语 / 发音评测（新增）
| 项目 | 链接 | 核心功能 |
|---|---|---|
| OpenPronounce | https://github.com/Halleck45/OpenPronounce | 音素级发音评分（overall/accuracy/fluency/prosody 四分）；指出错词与实际音素；Wav2Vec2 CPU 可跑，Web demo + HTTP API(Docker)；6 语言，Pearson 0.85；AGPL-3.0。**本地自托管、声纹不出校，契合私有化听说评测** |
| edtech-pronunciation-api | https://github.com/ganeshpawar95/edtech-pronunciation-api | 离线 FastAPI，Whisper ASR + eSpeak-NG 音素对齐，VAD 流利度，逐词 JSON 反馈，全本地 |
| pronunciation-service | https://github.com/dris1153/pronunciation-service | HuBERT phone-CTC(ONNX INT8)+学习型打分器，REST 返回 accuracy/completeness/fluency/prosody，Apache-2.0 |
| ielts-speaking-kit | https://github.com/ZiOstudio/ielts-speaking-kit | 录音→Whisper→音素诊断→复盘全本地；"诚实边界"设计（标注评分何时不可信）值得引入 |

### 5.4 编程作业判题 OJ（新增）
| 项目 | 链接 | 核心功能 |
|---|---|---|
| judge0 | https://github.com/judge0/judge0 | 在线代码执行事实标准，60+ 语言，安全沙箱 isolate，REST API + 回调，Docker 一键。GPL-3.0 |
| Hydro | https://github.com/hydro-dev/Hydro | 高性能 OJ（vj5），mixed-judge，题目/比赛/排行榜/评测队列完整，TypeScript/Node/MongoDB |
| hustoj | https://github.com/zhblue/hustoj | 轻量成熟 OJ，PHP/C++/MySQL，国内教学广泛使用 |

### 5.5 作业提交 / 作品评阅（新增，与本项目最相关）
| 项目 | 链接 | 核心功能 | 借鉴点 |
|---|---|---|---|
| desigator | https://github.com/destrosvet/desigator | 设计教育评阅工作区，围绕"视觉作品"；评阅界面直接预览图片/PDF/浏览器视频/GLB 3D 模型；区分过程稿与最终提交，反馈与作品上下文绑定；数据自主、隐私分级发布 | **强烈推荐：几乎就是多态工作站的"多模态作品评阅"原型** |
| ClassDrive | https://github.com/wuerzh/ClassDrive | 面向课堂/机房实训的局域网文件与作业管理平台：资料分发、班级空间、作业发布、增量提交、批改、未交统计、提交包归档；Go+Vue3+SQLite 单机部署 | **高度契合数字媒体实训/局域网私有化，视频/图片/剧本作业提交的理想本地底座** |
| ai-xuewei (AI学委) | https://github.com/FelixGoh06/ai-xuewei | 学生提交/预览/撤回；管理端科目/作业/班级/截止时间/命名模板/后缀限制/免交名单；评分评语、查重、审计日志；内置 Skill 用 API 管作业 | 覆盖"收作业"全部痛点（Cloudflare 部署，私有化需换本地对象存储） |
| SAAT | https://github.com/IT21252990/SAAT | LLM 评估代码/报告/视频/viva 多类型作业；GitHub 仓库集成 + 逐行代码审查 + commit 团队贡献评估 | "代码在 GitHub、资产私有化"模式高度吻合 |

### 5.6 互评 / 查重 / 错题归因（新增）
| 项目 | 链接 | 核心功能 |
|---|---|---|
| expertiza | https://github.com/expertiza/expertiza | 成熟作业互评平台，学生提交并互评文章/代码/网站，rubric 量表机制，NSF 支持 |
| antiplag | https://github.com/fanghon/antiplag | **唯一覆盖图片作业查重**的开源方案，代码/文档文本/图片三者相似度检查 |
| JPlag | https://github.com/jplag/JPlag | 源码查重与串谋检测，多语言，star 2k |
| wrong-notebook | https://github.com/pigracing/wrong-notebook | AI 错题本：拍照识题+知识点标签+难度评级+举一反三+组卷打印+掌握度跟踪 |

---

## 六、多模态互动课堂与 AI 教师（教学运行时）

| 项目 | 链接 | 核心功能 |
|---|---|---|
| DeepTutor (HKUDS) | https://github.com/HKUDS/DeepTutor | Chat/深度解题/测验/研究/数学动画/可视化/沉浸式视频学习共享上下文；多引擎 RAG（LlamaIndex/GraphRAG/LightRAG/PageIndex）；L1 traces/L2 facts/L3 synthesis 分层可审计记忆 + Persona；视频时间戳辅导、Living Book、Anki 导出、15 渠道 TutorBot。star 数千~上万（检索估算有分歧） |
| OpenMAIC | https://github.com/THU-MAIC/OpenMAIC | 见 3.4，多形态集大成 |
| Omni-Edu | https://github.com/haolpku/Omni-Edu | 面向 K12 的 4B/9B/27B 教育模型族（BF16/FP8/GGUF 全尺寸）；学科解题、课程对齐、诊断推理、教学脚手架四大能力；9 个教育基准，27B 教学分 72.05；SDK + 开源 SFT/RL 数据集。**可私有化教育基座** |
| ai-teacher (youngzs) | https://github.com/youngzs/ai-teacher | C/Python 编程课 AutoGen 六智能体协作；建构主义+最近发展区+苏格拉底式渐进反馈；多维代码分析+学生画像 |
| JY-Study | https://github.com/Jily18/jy-ai-study | 若依框架多模态辅导：AI朗读(通义听悟)+生图(万相)+AI视频(VideoRetalk)+对话(千问)+AI试题(扣子)；数字人对话+大模型双入口；用户端/管理端/知识库/模型管理。**与原方案数字媒体实训高度同构** |
| DeepStudy | https://github.com/csdava/DeepStudy | Django 一站式多模态教学管理：文本/图像/语音融合；学习路径推荐、错题诊断、教案生成、试题生成、学习报告、班级互动 |
| LearnLens AI | https://github.com/betulaltunyuva/learnlens-ai | 学生自有 PDF/PPT/视频统一知识库，答案精确到页/幻灯片/视频时间戳；无答案时"诚实拒答"；自适应测验难度升降 + 二次校验；EMA 掌握度 + 误解诊断 + RAGAS 评测。**可信 AI 答疑规范** |
| socratic-tutor | https://github.com/free1101/socratic-tutor | 本地运行默认离线可验收的苏格拉底家教；认知/行为/情感/元认知/情境五维画像 + 6 策略自进化；人在环挂起续跑；等式答案 100% 走 sympy 零模型调用、判"对"强制二次复核；PWA+FastAPI+SSE |
| socratic-ai-tutor (启思) | https://github.com/Hi-sia/socratic-ai-tutor | "Guide First, Answer Later"防答案机器；追问→提示→诊断→解锁递进；10 个行为测试场景评测"产品行为"而非仅答案对错。**把"保护思考过程"做成可评测行为** |
| QuestionSeeker 问探 | https://github.com/tonycug/QuestionSeeker | 错题学习多模态输入；五代理（Expert/Socrates/Feynman/Similar/Summary）+LangGraph；苏格拉底追问+费曼语音复述+相似题巩固；OpenMemory MCP 长时记忆 |
| Qin-path 知途 | https://github.com/wen-xiner/Qin-path | BKT/DKT/SAKT 三知识追踪模型同口径对比；结合前置依赖规划下一步；每条推荐给可核查依据。**可解释自适应学习路径** |

---

## 七、数字媒体 AI 创作（短剧 / 分镜 / 生视频 / 剪辑，对应原方案实训主线）

### 7.1 端到端创作工作台（学生端创作工具）
| 项目 | 链接 | star 估算 | 核心功能 |
|---|---|---|---|
| Toonflow-app | https://github.com/HBAI-Ltd/Toonflow-app | ~22.9k | 无限画布编排剧本/角色/场景资产、智能分镜、图像与视频生成；三层 Agent + 可视化工作流；3D 白模预演搭景排机位；本地部署自选模型，MCP 插件扩展；MIT |
| waoowaoo | https://github.com/waooAI/waoowaoo | ~14.9k | 工业级全流程 AI 影视生产，短片到真人 live-action，Hollywood 标准工作流 |
| ArcReel | https://github.com/ArcReel/ArcReel | ~7.6k | 小说/剧本→角色/场景/道具→分镜→视频→剪映草稿；跨镜头一致性、多供应商费用追踪；Docker/ffmpeg 自部署 |
| NovelVids (猫影短剧) | https://github.com/Anning01/novelvids | ~1-2k | 小说一键转剧本（跨集"故事记忆"）；角色三视图/换装；重制工坊上传参考视频自动拆镜头节奏、换角复刻爆款；多轨剪辑+24 款字幕；Docker 本地部署。MIT |
| aid-studio | https://github.com/shijue-aid/aid-studio | ~2k | AI 漫剧/短剧/电影创作：剧本、角色场景、智能分镜、图/视频生成、配音、一键成片；无限画布+导演台+预演台 |

### 7.2 分镜 / 剧本→视频多智能体框架
| 项目 | 链接 | 核心功能 |
|---|---|---|
| ViMax (HKUDS) | https://github.com/HKUDS/ViMax | 导演/编剧/制片/生成一体，Idea2Video/Script2Video/Novel2Video 四模式；跨镜头携带角色参考保一致性；镜头并行渲染后合成；Web UI 可按镜头改 prompt 重生成。MIT。**适合讲 AI 创作流水线与多智能体协作** |
| KomaSlate | https://github.com/xeronsh/KomaSlate | 本地优先非破坏性 AI 短片工作台：单镜精修+多版本快照、锁镜保护+A/B 对比+一键回退、导出剪映草稿+FCPXML；12 工具 MCP+3 Skill+人工审批卡片；四项能力 dryRun 零成本模拟。**"可控可追溯 AI 创作"教学范式** |

### 7.3 本地生视频底座
| 项目 | 链接 | star 估算 | 核心功能 |
|---|---|---|---|
| Wan2.2 (阿里万相) | https://github.com/Wan-Video/Wan2.2 | ~18.9k | 开源大规模视频生成，文生+图生视频，社区工作流/LoRA 丰富。**生视频实训主力本地模型** |
| LTX-Video | https://github.com/Lightricks/LTX-Video | ~11.5k | 实时视频生成（5 秒视频约 5 秒出、30FPS），Apache-2.0，迭代改 prompt 快，课堂即时反馈好 |
| CogVideoX (智谱/清华) | https://github.com/THUDM/CogVideo | ~6-7k | 文生/图生视频/视频续写，中文提示词友好，适合中文教学 |

### 7.4 AI 后期（剪辑 / 字幕 / 配音）
| 项目 | 链接 | 核心功能 |
|---|---|---|
| NarratoAI | https://github.com/linyqh/NarratoAI | 影视解说/纪录片/短剧混剪：LLM 写稿→抽帧视觉理解→ffmpeg 自动剪辑→多 TTS 配音→字幕→导出剪映草稿；Streamlit 本地网页+整合包+Docker；三类流水线。MIT |
| pyvideotrans | https://github.com/jianchang512/pyvideotrans | 视频翻译配音：保留原片时长，逐句翻译替换中文配音，集成语音识别/合成/字幕。适合"传播与策划"外语视频本地化实训 |

### 7.5 索引资源（选型参考）
- awesome-ai-drama https://github.com/wangroot/awesome-ai-drama （AI 短剧全流程工具大全）
- awesome-ai-short-drama https://github.com/PAMPAS-Lab/awesome-ai-short-drama （含 star/许可/核验日期）
- awesome-ai-media-cn https://github.com/JuneYaooo/awesome-ai-media-cn （AI 视频制作工具精选，每周更新）

---

## 八、3D / 虚拟仿真 / 数字人（多态输出）

| 项目 | 链接 | 核心功能 |
|---|---|---|
| 3d-courseware | https://github.com/ryonWang/3d-courseware | 单文件 HTML + three.js 交互科学课件（数理化生地），3D 实验台+步骤条+仪表盘联动，54 门课件方法论 |
| sciencelab3d | https://github.com/rudra496/sciencelab3d | 40+ 虚拟实验（物理化学生物），Next.js+Three.js |
| BodyVista | https://github.com/wzk2025/BodyVista | 三维解剖生理教学平台，可部署 GitHub Pages |
| navidix-webgl-labs | https://github.com/NavidixStudio/navidix-webgl-labs | 7 个零构建 3D WebGL 科学实验，真实方程驱动 |
| virtual-teacher | https://github.com/Amaz1ngTom/virtual-teacher | 可配置角色+独立知识库，RAG/联网路由、本地 ASR、Qwen TTS + FLOAT 说话视频生成 |
| AINOBI | https://github.com/GeekAcaCompany/AINOBI | 课件创作/播放/数字人组件化，Node.js 一条命令运行 |
| LiveTalking | https://github.com/obj2012/LiveTalking | 实时流式数字人，声音克隆、打断、多并发，明确支持在线教育数字分身授课 |
| ai_teacher (Utkarshraj5758) | https://github.com/Utkarshraj5758/ai_teacher | 3D 数字人跑完整教学闭环（讲→问→评估→诊断→换类比重讲） |
| avatar_teacher | https://github.com/navyagupta01/avatar_teacher | Three.js/R3F 3D 虚拟教师，Coqui TTS + Rhubarb 口型同步，Whisper 语音输入 |
| 3D-ai-school-threejs | https://github.com/theringsofsaturn/3D-ai-school-threejs | Blender 3D 教室 + Mixamo 动画 AI 教师，语音识别+TTS 对话，低成本 Web 3D 教学场景 |
| Digital_Human_API | https://github.com/xaio6/Digital_Human_API | 数字人+PPT 生成微课视频 API，SadTalker + VITS 语音克隆 + Wav2Lip，可指定某页 PPT 出现数字人 |
| DSH 内置 3D 素材技能 | edulab（Apache-2.0） | edu-solid-geometry 立体几何 / edu-analytic-geometry 圆锥曲线 / edu-chem-reaction 化学反应微观 / edu-math-book 互动习题册——已集成进 dsh-edu-workbench |

---

## 九、教学管理 · 学情 · 权限 · 私有化知识库

### 9.1 LMS / 教学平台（多老师多班级 + 权限分级）
| 项目 | 链接 | 核心功能 |
|---|---|---|
| EduSoho 网校 | https://github.com/edusoho/edusoho | 私有化部署在线教学平台，课程章节编排图文/音视频/直播，班级学员管理、进度跟踪、题库试卷作业考试批阅，多端 |
| PlayEdu | https://github.com/PlayEdu/playedu | 100% 开源企业培训，Java+SpringBoot3+React18；部门/学员管理、视频私有化存储、Docker 一键部署；企业版含考试/防挂机/企微钉钉飞书 |
| Paideia LMS | https://github.com/paideia-lms/Paideia-legacy- | 单可执行文件 LMS，课程管理+RBAC，内置版本控制与变更追踪，可从 Moodle/Canvas 导入，REST API |
| CourseHub (docker-liook) | https://github.com/su469843/docker-liook | Vue3+Go 自托管课程平台，老师独立教学中心+多角色，错题本、课程群聊、单容器纯 Go，存储可切本地/S3/WebDAV |

### 9.2 学情分析 / 成绩诊断
| 项目 | 链接 | 核心功能 |
|---|---|---|
| MathInsight 数鉴 | https://github.com/maxingan2412/MathInsight | 高考真题库+Rasch 能力-难度联合建模；14 板块/6 素养掌握度+班内百分位、错因分布、走势、提升建议；最近发展区(60%-85%)推题、梯度组卷；离线网页。**注意 CC BY-NC-ND 禁商用禁演绎** |
| Grade-Analysis-Assistant | https://github.com/JaikChen/Grade-Analysis-Assistant | Pandas+Sklearn+Vue3；临界生雷达（距及格线 5 分内预警）、实力-波动四象限、Z-Score 标准分多班横向对比、成长画像 |
| Learning Trace Platform | https://github.com/davidzhu233-art/Learning-Trace-Platform-Demo | CSV 答题数据→学情看板，教师/学生双视角，LLM 个性化反馈 |
| GradeView | https://github.com/SAY-5/gradeview/ | Postgres 侧聚合 running mastery/百分位/struggle ranking，D3 可视化下钻技能卡点，Docker Compose |

### 9.3 班级 / 教务 / 考勤 / 权限
| 项目 | 链接 | 核心功能 |
|---|---|---|
| 云朵教务社区版 | https://github.com/zhenshukeji/zhenyouxue | SpringBoot+Vue 教培教务；班级管理、学员分配、教师班级权限隔离、角色菜单权限；排课/点名扣课/课消流水/请假；Docker Compose。**注意 AGPL-3.0** |
| DD-CLASS | https://github.com/joyapple/DD-CLASS | FastAPI+Vue3；JWT + 三角色（管理员/班主任/任课教师）+ 班级访问控制 + 操作日志；学生档案批量导入、成绩录入薄弱分析；考勤日历、积分龙虎榜 |
| 班主任工作台 | https://github.com/chan1988lee/classroom-workbench | 单文件 900KB HTML，零安装零联网，localStorage；可点击教室座位点出勤/请假/随机点名/拖拽座位图；成绩趋势、学生档案；AI 助手模板对接任意 OpenAI 兼容接口（含本地 Ollama），Key 只存本机。**本地优先极致形态，注意非商业许可** |
| OISYS | https://github.com/fengbinghui/oisys | SpringBoot+Vue2+ElementUI；学生/班级/课程管理、考勤点名、RBAC 用户-角色-菜单 + 登录日志审计 |

### 9.4 考试 / 作业管理 + 私有化
| 项目 | 链接 | 核心功能 |
|---|---|---|
| Exam | https://github.com/jnhu76/exam | 局域网/本地单租户自托管考试，无云无外部 API 无遥测；组卷→发布→客观题判分+人工阅卷→成绩发布；开卷/严格监考；恢复/审计/day-2 运维，Docker Compose。**完全离线全链路** |
| quizclap-mcp | https://github.com/NusaAI/quizclap-mcp | 见 1.5，课堂实时测验+课后分析 |

### 9.5 私有化 RAG 教学知识库
| 项目 | 链接 | 核心功能 |
|---|---|---|
| EduRAG | https://github.com/razeltech/EduRAG/ | 校园级"气隙"私有化 RAG，100% 本地零云零遥测；多格式摄入+OCR，BM25+ONNX 混合检索+RRF 重排；答案精确引用来源（文档/页码）抑制幻觉；教师/学生/管理员三角色门户；一机多客户端 LAN 部署。**高度吻合私有化知识库+权限分级** |
| RAG-Studio | https://github.com/baiyi-dea/RAG-Studio | 本地 RAG 问答，知识库/向量/会话全存本地；文档上传、多轮对话、流式回答、参考来源；本地 Ollama+ChromaDB，Docker 一键 |

### 9.6 课堂互动 / 随机点名
| 项目 | 链接 | 核心功能 |
|---|---|---|
| classpick | https://github.com/eastyou/classpick | 课堂随机点名与分组 CLI，零依赖不联网；真随机+"一轮不重复"、请假排除、随机分组、可复现种子；39 单测 |
| SecRandom | https://github.com/SECTL/SecRandom | 课堂抽取互动工具（GPLv3），点名/闪抽/抽奖；动态权重针对性关照、多名单、结果可验证、xlsx 导入、课表联动 |

---

## 十、优先复用清单（做工作站时先装这几个）

**第一梯队（壳体 + 核心引擎）**
1. `dsh-edu-workbench` — 现成工作台壳体，先跑通看板/备课/命题/学情
2. `teaching-skills` — 高校教师全生命周期技能套件，直接搬技能划分与流水线
3. `dsh-edu-mode` / `dsh-plugin-education` — 单工具聚合多 action 的可插拔能力块工程样板
4. `OpenMAIC` — 多形态输出（课件+测验+互动仿真+PBL）的架构范本

**第二梯队（教学核心能力）**
5. `lesson-plan-assistant` — 结构化数据一次生成、教案/知识图谱/看板多形态同源渲染
6. `PPTAgent` / `AutoPPT` — 可编辑课件生成 + 视觉审查质检闭环
7. `SolEdu` — 题库/组卷/知识图谱/学情一体化闭环
8. `desigator` + `ClassDrive` — 多模态作品评阅 + 局域网私有化作业收交（**与原方案最贴合**）

**第三梯队（多态输出与创作）**
9. `Toonflow-app` / `ViMax` / `KomaSlate` — 学生端 AI 创作工作台 + 可控可追溯创作范式
10. `Wan2.2` / `CogVideoX` / `LTX-Video` — 本地生图生视频底座
11. `3d-courseware` + edulab 3D 素材技能 — 3D 交互课件
12. `virtual-teacher` / `LiveTalking` — 数字人多态输出

---

## 十一、许可与风险提示（落地前必查）

- **AGPL-3.0（传染性，网络服务需开源）**：SolEdu、OpenPronounce、云朵教务；闭源商用需评估
- **GPL-3.0**：judge0、SecRandom；**GPLv3**：desigator
- **CC BY-NC-ND（禁商用/禁演绎）**：MathInsight；**非商业许可**：班主任工作台
- **第三方站点抓取合规**：zujuan（组卷网）仅借鉴架构，勿直接抓取
- **论文/闭源限制**：部分项目仓库声明限制修改版再分发（首轮阅卷调研中已发现类似项），复用前逐一核对 LICENSE
- **密钥与数据**：优先选本地 Ollama / 环境变量读 Key 的项目，契合原方案"密钥不入库、资产本地私有化"

---

> 说明：本文件为功能调研汇总，star 与仓库状态为 2026-12-13 检索快照，个别仓库（如 JehuYu/dsh-plugins）主页一度 404，链接以 GitHub 搜索结果为准；落地选型前请逐一打开仓库核对实时状态与许可证。
