# 《山河志》设计探索工作区

《山河志》是一个面向中国历史、地理与社会系统的 AI 驱动互动体验构想。玩家以现代人的知识边界进入历史现场，在不改写宏观史实的前提下，通过观察、调查、协作和有限的地方选择，理解土地、农业、水利、城市、贸易、生产技术、迁徙与社会秩序如何共同塑造普通人的生活。

## 当前阶段

**状态：G2 历史证据表（设计探索）。**

本工作区目前只用于确定产品目标、历史完整性规则、章节结构和首个可玩垂直切片的历史证据。当前不包含游戏引擎项目、程序代码、外部数据、模型、音频、图片或市场资源。

当前已将现代档案整理者、具体历史人物视角、地图—现场—档案循环和事实/选择边界整理为可评审的故事圣经 v0.1；这项叙事基线不构成首章选择，也不推进实现阶段。

首章已由 [D-005](docs/governance/decision-log-cn.md) 选为：**晚清 1877–1878 年都江堰大修窗口中的川西灌区地方水利章节**。当前只完成研究范围选择；具体支渠、聚落、章内人物和玩法尚未获准。

开始实现前必须完成的下一项门禁是：**建立并审阅首章历史证据表。** 在固定事实、争议、合理推演、玩法抽象、最小地图范围和人物信息边界通过评审前，不进入制作阶段。

## 设计文档

- [故事圣经 v0.1](docs/story-bible-v0.1-cn.md)
- [产品愿景与历史完整性](docs/product-vision-cn.md)
- [章节模板与长线主题](docs/chapter-system-cn.md)
- [首个垂直切片决策框架](docs/vertical-slice-decision-cn.md)
- [首章候选同口径评估 v1](docs/research/first-chapter-evaluation-v1-cn.md)
- [第一章历史证据表 v0.1](docs/research/chapter-01-evidence-table-v0.1-cn.md)

## 项目治理

- [项目章程](docs/governance/project-charter-cn.md)
- [决策日志与初始决定](docs/governance/decision-log-cn.md)
- [门禁路线图](docs/governance/roadmap-cn.md)
- [Git 工作流政策](docs/governance/git-workflow-cn.md)
- [外部资源政策](docs/governance/resource-policy-cn.md)
- [第一章免费资源清单](docs/resources/free-resource-inventory-cn.md)

## 设计边界

- 以民生、环境、生产、制度与社会协作为核心，不设计军事玩法。
- AI 用于人物反应、叙事组织和系统解释，不拥有修改固定史实的权限。
- 明确区分已证实史实、学术争议、合理推演和纯玩法抽象。
- 玩家影响地方过程、关系和个人结果，不凭单次选择改写朝代兴亡或重大历史结局。
- 每章都要能通过地图与档案回看来源、选择、后果和未确定性。
