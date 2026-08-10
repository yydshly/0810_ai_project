# 《山河志》设计探索工作区

《山河志》是一个面向中国历史、地理与社会系统的 AI 驱动互动体验构想。玩家以现代人的知识边界进入历史现场，在不改写宏观史实的前提下，通过观察、调查、协作和有限的地方选择，理解土地、农业、水利、城市、贸易、生产技术、迁徙与社会秩序如何共同塑造普通人的生活。

## 当前阶段

**状态：G3-P 进行中；《字在轮上》V0.3“朝代地图—章节地点—可玩切片”试玩台已可直接打开，独立验收尚未完成。**

本工作区目前用于产品目标、历史完整性、章节证据与 G3-P 测试工具。试玩台保持不联网、无外部运行依赖的静态 HTML/CSS/JS，不包含游戏引擎、外部数据服务或音频。V0.3 在 V0.2 背景与地点沙盘基础上，加入一幅 1294 年元代行政区划 CC BY 4.0 参考图，以及 Kenney Tiny Town 1.1、Roguelike Characters 2.0 两套 CC0 素材的最小运行子集，用于可移动、可碰撞、可近距互动的 2D 地点体验。

等待真人测试期间，[D-014](docs/governance/decision-log-cn.md)先冻结视觉生产预备；随后 [D-015](docs/governance/decision-log-cn.md)按用户明确授权，只把一张 AI 生成艺术背景与 D 层“书坊—水路—小镇横截面”沙盘接入 V0.2。[D-016](docs/governance/decision-log-cn.md)再按用户“对应朝代有对应朝代地图、使用真实游戏资源”的明确要求，窄授权上述元代参考图与两个 CC0 素材包的最小运行集进入 V0.3。地图底图属于 B 层时代参考，聚焦位置属于 D 层导航；人物、建筑和地景素材全部属于 D 层游戏抽象，均不构成 1298 年精确疆界、地点或现场复原。完整上游包只留在 `F:\codex_resources\shanhe-zhi\`，来源、许可与哈希见[免费资源清单](docs/resources/free-resource-inventory-cn.md)。这项可见升级不改变 G3-P 待真人验收状态，也不批准引擎、三维或发布。

当前已将现代档案整理者、具体历史人物视角、地图—现场—档案循环和事实/选择边界整理为可评审的故事圣经 v0.1；这项叙事基线不构成首章选择，也不推进实现阶段。

晚清 1877–1878 年都江堰大修因 P0 缺口未能进入可玩制作，现完整保留为《山河志》档案/研究线。首个可玩章节的证据研究优先位曾由 [D-008](docs/governance/decision-log-cn.md) 改选为：**秦始皇二十九年迁陵县廷令史感处理“水火败亡者课”一牒**。

[G2-D 证据契约](docs/research/chapter-d-liye-evidence-contract-v0.1-cn.md)确认：8-1511 主干释文稳定，8-0645 能与其构成高置信程序链，史料也能支持“收/启—上/送”两个线性步骤；但缺失的附件、字段和判定规则无法支撑两个有内容、有不同历史后果的玩家选择。候选 D 因此由 [D-009](docs/governance/decision-log-cn.md) 失败关闭，并与都江堰一样保留为档案/研究线。

[R2 首章策略重选 v1](docs/research/r2-first-chapter-strategy-v1-cn.md)已正式分离 **60–90 秒档案教程** 与 **3–5 分钟可玩历史章节**。都江堰与里耶可回访，但教程的线性证据操作不计为历史选择。王祯木活字曾以 4.4/5 窄通过研究准入，随后[G2-E 证据契约](docs/research/chapter-e-wang-zhen-evidence-contract-v0.1-cn.md)确认：原文、版本、工序和试印总结果可以核对，但木/锡、人工/转轮都是单向优选，其余方案只是互补或规定工序，不能形成两项具有真实权衡和独立历史后果的选择。候选 E 因此由 [D-011](docs/governance/decision-log-cn.md) 失败关闭，不生成 G3 前置场景契约，并保留为技术档案/研究线。

[D-012](docs/governance/decision-log-cn.md)随后重校产品真实性模型：A 固定史实与 B 史实约束保持可引用、不可改写；玩家选择只在持续标明“非史实记载”的 C 假设推演层运行；时间、空间和人物表现属于 D 抽象层，不得冒充复原。G2-E 的史料结论没有被推翻，但王祯情境可以在新模型下成为[《字在轮上》纸面互动切片候选](docs/research/chapter-e-wang-zhen-interaction-contract-v0.1-cn.md)。目前已经形成[可由他人逐步执行的 G3-P 纸面原型](docs/prototypes/chapter-e-wang-zhen-paper-prototype-v0.1-cn.md)，并由 [D-013](docs/governance/decision-log-cn.md) 授权转为零依赖本地测试工具；这项授权不等于 G3-P 通过或批准正式章节制作。

## 本地试玩

- [直接打开《字在轮上》V0.3 元代地图与地点试玩台](prototypes/wang-zhen-g3p/index.html)
- [本地运行与验证说明](prototypes/wang-zhen-g3p/README.md)

## 设计文档

- [故事圣经 v0.1](docs/story-bible-v0.1-cn.md)
- [产品愿景与历史完整性](docs/product-vision-cn.md)
- [章节模板与长线主题](docs/chapter-system-cn.md)
- [首个垂直切片决策框架](docs/vertical-slice-decision-cn.md)
- [首章候选同口径评估 v1](docs/research/first-chapter-evaluation-v1-cn.md)
- [第一章历史证据表 v0.1](docs/research/chapter-01-evidence-table-v0.1-cn.md)
- [第一章“事实—叙事—玩法”场景契约 v0.1](docs/research/chapter-01-scene-contract-v0.1-cn.md)
- [首个可玩章节可证性重选 v1](docs/research/first-playable-chapter-reselection-v1-cn.md)
- [候选 D 里耶文书 G2-D 证据契约 v0.1](docs/research/chapter-d-liye-evidence-contract-v0.1-cn.md)
- [R2 首章策略重选 v1](docs/research/r2-first-chapter-strategy-v1-cn.md)
- [候选 E 王祯木活字 G2-E 证据契约 v0.1](docs/research/chapter-e-wang-zhen-evidence-contract-v0.1-cn.md)
- [王祯《字在轮上》互动切片契约 v0.1](docs/research/chapter-e-wang-zhen-interaction-contract-v0.1-cn.md)
- [王祯《字在轮上》G3-P 纸面互动原型 v0.1](docs/prototypes/chapter-e-wang-zhen-paper-prototype-v0.1-cn.md)
- [《字在轮上》视觉方向与 AI 资产工作流规范 v0.1](docs/visual/chapter-e-visual-direction-and-asset-workflow-v0.1-cn.md)
- [《字在轮上》AI 视觉提示词库 v0.1](docs/visual/chapter-e-ai-visual-prompt-library-v0.1-cn.md)
- [《字在轮上》视觉生产与 AI 资产工作流 v0.1](docs/production/chapter-e-visual-production-spec-v0.1-cn.md)

## 项目治理

- [项目章程](docs/governance/project-charter-cn.md)
- [历史互动真实性模型 v0.1](docs/governance/historical-interaction-truth-model-v0.1-cn.md)
- [决策日志与初始决定](docs/governance/decision-log-cn.md)
- [门禁路线图](docs/governance/roadmap-cn.md)
- [Git 工作流政策](docs/governance/git-workflow-cn.md)
- [外部资源政策](docs/governance/resource-policy-cn.md)
- [首章研究免费资源清单](docs/resources/free-resource-inventory-cn.md)

## 设计边界

- 以民生、环境、生产、制度与社会协作为核心，不设计军事玩法。
- AI 用于人物反应、叙事组织和系统解释，不拥有修改固定史实的权限。
- 明确区分 A 固定史实、B 史实约束、C 假设推演和 D 叙事/美术抽象；C/D 永不回写史实。
- 玩家影响地方过程、关系和个人结果，不凭单次选择改写朝代兴亡或重大历史结局。
- 每章都要能通过地图与档案回看来源、选择、后果和未确定性。
