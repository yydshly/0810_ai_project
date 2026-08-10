# 首章研究免费资源清单 v0.6

状态：V0.6 运行资源已登记；外部来源文件/资源包仍为 9 项，仓库保留 6 个最小可再分发运行文件；项目内 AI 生成 D 层资产为 1

更新日期：2026-08-10

适用政策：[《山河志》外部资源政策](../governance/resource-policy-cn.md)

资源根目录：`F:\codex_resources\shanhe-zhi\`

## 1. 最小需求判断

当前任务仍处于 G3-P，并已形成《字在轮上》V0.6“双模式朝代地图—史料行政关系—章节地点—可玩切片”试玩台。[D-015](../governance/decision-log-cn.md)批准的一张 AI 生成图继续只作 P00 的 D 层艺术背景；[D-016](../governance/decision-log-cn.md)批准一幅 1294 年元代 CC BY 4.0 参考绘图与两套 Kenney CC0 素材的最小运行子集；[D-017](../governance/decision-log-cn.md)批准 Natural Earth Public Domain 与 Wikidata CC0 数据构成的离线 WGS84 主地图；[D-018](../governance/decision-log-cn.md)再批准依据《元史》审核的行政关系层及两个新增 Wikidata CC0 现代锚点 JSON；[D-019](../governance/decision-log-cn.md)批准从既有 1294 SVG 白名单派生本地交互内联矢量。该派生 JS 继承原作者与 CC BY 4.0 许可链，不构成新的外部来源或下载。运行时只读取仓库内静态文件，不联网，也不调用生成服务。

真实地理主数据只证明现代经纬度空间关系；现代省界与杭州、宣城、旌德代表点不是元代边界或 1298 年官署/县治。新增关系层只证明《元史》可核的行政隶属，节点连线不是边界、道路、距离、行程或水陆路线。1294 SVG 及其交互派生物只是非 GIS、无 CRS 的历史参考绘图；两个游戏图集全部为 D 层视觉抽象。它们都不是 1298 年精确疆界、旌德县城、书坊、人物或服饰复原。

因此本里程碑：

- 已下载并登记外部来源文件/资源包：9 项（3 个 Natural Earth GeoJSON、3 个 Wikidata 固定修订 JSON、1 幅历史参考 SVG、2 个游戏素材包）；
- 外部资源完整留存：原始地图数据、历史参考绘图、2 个压缩包及其完整解压内容均位于 `F:\codex_resources\shanhe-zhi\`；
- 仓库中的最小外部运行文件：6 个（1 个派生 WGS84 数据 JS、1 个派生史料关系 JS、1 个 1294 父 SVG、1 个由该 SVG 派生的交互 JS、2 个 PNG 图集），均允许预定再分发用途；
- 已登记项目内 AI 生成 D 层资产：1；
- 已安装外部工具：0；
- 已登记项目内 AI 背景 SHA-256：`e5ae5fc1e01b68ea4500457cc191e0961b5a845ab4fce096ba52c86be35f6dfe`；地图原始文件、派生数据和运行图集的完整 SHA-256 见[地图来源记录](../../prototypes/wang-zhen-g3p/assets/maps/PROVENANCE.md)与[游戏素材来源记录](../../prototypes/wang-zhen-g3p/assets/game/PROVENANCE.md)；
- 允许的下一步：执行双人规则复算、五人事实/推演理解测试、AI 越界测试和计时走查；1298 历史边界 GIS 的三来源门禁已经失败关闭，新增地图图层、素材、生成、图生 3D、Blender、Unity 或公开发布前必须另立决定。

## 2. 研究引用登记

| ID | 来源 | 版本/日期 | 许可 | 用途 | 商业再分发 | 本地路径/校验和 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| REF-001 | [ICOMOS 都江堰申报评估](https://whc.unesco.org/document/151499) | 1999/2000；访问于 2026-08-10 | 未见开放许可 | 系统位置、组成与功能的研究引用 | 否/未获授权 | N/A / N/A | research-only |
| REF-002 | [《晚清都江堰大修事件及其论争探赜》](https://zhwl.cbpt.cnki.net/portal/journal/portal/client/paper/802711a496ec5efc0d46bcf1bf1f0d03) | 2018；访问于 2026-08-10 | 版权保留/未标开放许可 | 工期、角色线索、经费与争议研究 | 否 | N/A / N/A | research-only |
| REF-003 | [《四川省志·都江堰志》介绍](https://scdfz.sc.gov.cn/scfzg/zssjk/scsz/dylsz18401985/content_3637) | 页面访问于 2026-08-10 | 未标开放许可 | 地方志与管理制度研究入口 | 否/未获授权 | N/A / N/A | research-only |
| REF-004 | [《皇朝经世文续编》都江堰堤工材料](https://ctext.org/wiki.pl?chapter=960470&if=gb&remap=gb) | 晚清古籍；页面访问于 2026-08-10 | 古籍原文公版；数字化页面许可待核 | 原始争议材料定位 | 条件不明 | N/A / N/A | research-only |
| REF-005 | [《四川省志·水利志》相关章节（官方数字方志 PDF）](https://www.scdfz.org.cn/upload/main/contentmanage/article/file/201702082128595413.pdf) | 官方数字文献；链接核查于 2026-08-10，直链访问不稳定 | 未标开放许可 | 渠首工程节点、初期官员与工役线索交叉核对 | 否/未获授权 | N/A / N/A | research-only；未下载 |
| REF-006 | [《都江堰志》人物篇相关章节（官方数字方志 PDF）](https://www.scsqw.cn/Upload/main/ContentManage/Article/File/201701102114205869.pdf) | 官方数字文献；链接核查于 2026-08-10，直链访问不稳定 | 未标开放许可 | 丁宝桢条目、渠首节点和参与者回顾 | 否/未获授权 | N/A / N/A | research-only；未下载 |
| REF-007 | [光绪《增修灌县志·艺文志》数字文本](https://www.shidianguji.com/book/7500938707109675018/chapter/1lgzdk1t6rv3i) | 清代地方志；页面核查于 2026-08-10 | 古籍原文公版；数字化页面许可待核 | 初修/续修人员分期线索 | 条件不明 | N/A / N/A | research-only；未下载 |
| REF-008 | [《丁文诚公奏稿》卷十八数字文本](https://ctext.org/wiki.pl?chapter=965942&if=gb&remap=gb) | 晚清奏稿；页面核查于 2026-08-10 | 古籍原文公版；数字化页面许可待核 | 鱼嘴、分水与地方呈文的原始材料定位 | 条件不明 | N/A / N/A | research-only；未下载 |
| REF-009 | [国家档案局：《里耶秦简》名录申报书](https://www.saac.gov.cn/mowcn/cn/6sbs/202512/2ff404ba00dc424ba385e7e754fa890d.shtml) | 页面访问于 2026-08-10 | 未标开放许可 | 出土地点、时段、档案性质与馆藏信息 | 否/未获授权 | N/A / N/A | research-only；未下载 |
| REF-010 | [凌文超：《黄盖治县：从吴简看〈吴书〉中的县政》](https://www11.ihp.sinica.edu.tw/storage/w2_file/4534mqqmFAx.pdf) | 2020；页面核查于 2026-08-10 | 学术论文版权保留 | 8-1511 释文定位与秦代县廷文书关系 | 否 | N/A / N/A | research-only；未下载 |
| REF-011 | [刘自稳：《秦代地方行政文书的形态——以里耶秦简为中心》](https://lhpqk.sdu.edu.cn/CN/Y2022/V0/I5/59) | 2022；页面访问于 2026-08-10 | 未标开放再分发许可 | 单独简、组合文书和存档形态 | 否/未获授权 | N/A / N/A | research-only；未下载 |
| REF-012 | [高村武幸：Origins of Official Documents in the Personal Letter Format in Ancient Chinese Administration](https://www.isc.meiji.ac.jp/~asian_studies/vol3/pdf/no15-takamura.pdf) | 2021；页面核查于 2026-08-10 | 明治大学文艺学部版权；未授开放再分发许可 | 8-1511、8-0645 正背面转录、释义及形态/功能分类交叉核对 | 否 | N/A / N/A | research-only；未下载 |
| REF-013 | [青木俊介：里耶秦简 J1⑧1517 的形成过程与“某手”含义札记](https://www.aa.tufs.ac.jp/~Ejina/note/note22%28Aoki%29.pdf) | 页面核查于 2026-08-10 | 未标开放再分发许可 | 8-1511 关键句与“感手”作为书写/经办责任标记的边界 | 否/未获授权 | N/A / N/A | research-only；未下载 |
| REF-014 | [东京外国语大学：8-0645 读下注释](https://www.aa.tufs.ac.jp/~Ejina/DBexp/03/Liya-yomikudashi/8-0645a%3Db.html) | 页面核查于 2026-08-10 | 未标开放再分发许可 | 同日贰春乡来文、史邛送达与“感半”校释 | 否/未获授权 | N/A / N/A | research-only；未下载 |
| REF-015 | [鲁家亮：《里耶秦简所见秦迁陵县的令史》](https://cccp.uchicago.edu/ChicagoWuhan2014/CWC2014/%E9%B2%81%E5%AE%B6%E4%BA%AE_%E9%87%8C%E8%80%B6%E7%A7%A6%E7%AE%80%E6%89%80%E8%A7%81%E7%A7%A6%E8%BF%81%E9%99%B5%E5%8E%BF%E7%9A%84%E4%BB%A4%E5%8F%B201.pdf) | 会议论文；页面核查于 2026-08-10 | 未标开放再分发许可 | 8-1510 收文、启开与转办程序对照 | 否/未获授权 | N/A / N/A | research-only；未下载 |
| REF-016 | [东京外国语大学：8-0768“应书”札记](https://www.aa.tufs.ac.jp/~Ejina/note/note21%28Hafner%29.html) | 页面核查于 2026-08-10 | 未标开放再分发许可 | 一牒上呈、行/手尾注及“应书”不可跨事项套用的边界 | 否/未获授权 | N/A / N/A | research-only；未下载 |
| REF-017 | [KCI：里耶秦简系列分析所见秦代县吏日常行政](https://www.kci.go.kr/kciportal/landing/article.kci?arti_id=ART003208688) | 2025；页面核查于 2026-08-10 | CC BY 3.0；第三方图版、整理本引文不当然开放 | 感、邛系列关系与县吏调度研究；许可对照 | 条件允许 | N/A / N/A | compatible research text；未下载 |
| REF-018 | [王勇、赵偌楠：《里耶秦简所见秦迁陵县内外交通》](https://skxb.jsu.edu.cn/CN/10.13438/j.cnki.jdxb.2025.06.004) | 2025；页面核查于 2026-08-10 | 页面版权保留，未标开放再分发许可 | 8-0645→8-1511 程序链与路线推断边界 | 否/未获授权 | N/A / N/A | research-only；未下载 |
| REF-019 | [中科院自然科学史研究所：徐光启《粪壅规则》整理](https://agri-history.ihns.ac.cn/books/xgq%27s%20fygz.htm) | 现代整理；页面核查于 2026-08-10 | 古代原文公版；现代断句、辨字与注释未标开放许可 | 核对 1616/1617 年天津稻作、施肥与未决因果 | 现代整理否/未获授权 | N/A / N/A | research-only；未下载 |
| REF-020 | [中科院自然科学史研究所：徐光启](https://agri-history.ihns.ac.cn/agriculturists/xgq.htm) | 页面核查于 2026-08-10 | 未标开放再分发许可 | 人物身份、天津活动和文本背景交叉核对 | 否/未获授权 | N/A / N/A | research-only；未下载 |
| REF-021 | [维基文库固定版本：《王祯农书》卷二十二](https://zh.wikisource.org/w/index.php?title=%E7%8E%8B%E7%A6%8E%E8%BE%B2%E6%9B%B8/%E5%8D%B7%E4%BA%8C%E5%8D%81%E4%BA%8C&oldid=1378116) | 固定版本核查于 2026-08-10 | 古代原作公版；站点贡献层 CC BY-SA 4.0 | 木/锡、检字转轮、试印结果与王祯自述的导航/交叉核对 | 条件允许；直接采用转录须署名、链接许可、标改并相同方式共享 | N/A / N/A | conditional text reference；未下载 |
| REF-022 | [中国国家博物馆：《〈农书〉》](https://www.chnmuseum.cn/zp/zpml/gjwxbt/202203/t20220301_254053.shtml) | 2022-03-01；页面核查于 2026-08-10 | [版权声明](https://www.chnmuseum.cn/shxg/bqsm/201901/t20190102_37015.shtml)未授权商业复用 | 王祯任职、技术内容和旌德试印权威二手核对 | 否/未获书面授权 | N/A / N/A | research-only；未下载 |
| REF-023 | [中国社会科学网：《王祯》](https://www.cssn.cn/zjzg/fzdj/202210/t20221027_5554409.shtml) | 2022-10-27；页面核查于 2026-08-10 | 页面转载自中国方志网；[网站声明](https://www.cssn.cn/wzsm/)未授权复制/改作 | 1298 年试印、《旌德县志》已佚与生平核对 | 否/权利链未清 | N/A / N/A | research-only；未下载 |
| REF-024 | [日本国立公文书馆数字档案：《農書》元数据](https://www.digital.archives.go.jp/file/1083466) | 明嘉靖九年（1530）山东布政司刊本；6 册、37 集；条目核查于 2026-08-10 | **仅元数据明确为 CC0 1.0** | 请求号、版本、册次、公开状态和稳定 URI | 是；元数据按 CC0 | N/A / N/A | compatible metadata；未下载 |
| REF-025 | [朱琰《陶说》卷一所录《陶冶图说》](https://zh.wikisource.org/zh-hans/%E9%99%B6%E8%AA%AA/%E5%8D%B7%E4%B8%80) | 1774；页面核查于 2026-08-10 | 古代原作公版；站点转录为 CC BY-SA 4.0 | 唐英候选的一般工艺与结果关系核对 | 条件允许，须署名并履行相同方式共享义务 | N/A / N/A | compatible text candidate；未下载 |
| REF-026 | [余佩瑾：〈陶冶图册〉所见乾隆皇帝的理想官窑](https://www.npm.gov.tw/NewChineseArtDownload.ashx?bid=3823) | 2013；页面核查于 2026-08-10 | 论文及其中第三方图版未标开放复用许可 | 奏呈时间、理想化流程与批次事件边界 | 否/未获授权 | N/A / N/A | research-only；未下载 |
| REF-027 | [故宫博物院：唐英](https://www.dpm.org.cn/lemmas/239362.html) | 页面核查于 2026-08-10 | 未标开放再分发许可 | 唐英任职、著述与督陶权限核对 | 否/未获授权 | N/A / N/A | research-only；未下载 |
| REF-028 | [中科院自然科学史研究所：王祯《农书》版本研究活动纪要](https://agri-history.ihns.ac.cn/news/watabe20101027.htm) | 页面核查于 2026-08-10 | 未标开放再分发许可 | 元刻已佚、嘉靖本/四库本系统与插图版本差异研究入口 | 否/未获授权 | N/A / N/A | research-only；未下载 |
| REF-029 | [《元史》卷六十二·地理五](https://zh.wikisource.org/wiki/%E5%85%83%E5%8F%B2_%28%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC%29/%E5%8D%B7062) | 古代原作；页面核查于 2026-08-10 | 古代原文公版；页面贡献层许可按站点规则 | 江浙等处行中书省、宁国路、宣城倚郭及旌德县隶属关系定位；项目只保存短释义，不复制长段转录 | 古代原文可用；页面贡献文本须另行履行站点许可 | N/A / N/A | compatible historical reference；未下载 |
| MEDIA-002 | [Wikimedia Commons：里耶秦简邮书封检照片](https://commons.wikimedia.org/wiki/File:Liye_Qing_Slips,_containing_%22A_set_of_envelopes_were_delivered_from_Dongting_Commandery_to_Qianling_county%22.jpg) | 文件页核查于 2026-08-10 | CC BY 4.0；须署名、链接许可并标记修改 | 简牍/封检视觉参考；不得冒充 8-1511 原件 | yes | N/A / N/A | compatible candidate；未下载 |
| MEDIA-003 | [日本国立公文书馆：《農書5》数字化图像](https://www.digital.archives.go.jp/img/4220601) | 册次 0005；相关内容在线定位于查看器图像 79–85；核查于 2026-08-10 | [馆方自定义开放复用条款](https://www.digital.archives.go.jp/secondary-use)：营利/非营利可复制、改编、再分发，无需申请；**不是 CC0 图像** | 未来档案教程可能使用的最小古籍页段；须登记图像序号/叶码、来源与修改 | yes；custom open terms，第三方权利由使用者处理 | N/A / N/A | compatible candidate；未下载 |
| MEDIA-004 | 项目内 AI 生成图 `WZ-VIS-SCN-001`；[来源记录](../../prototypes/wang-zhen-g3p/assets/PROVENANCE.md) | 1672×941；2,104,941 bytes；2026-08-10 | 用户明确授权纳入本项目；生成参数未完整保留，不推导第三方再利用许可 | 仅作 P00 的 D 层档案/活字氛围背景；不是史实证据 | 仅本项目当前用途已授权；其他用途未评估 | `prototypes/wang-zhen-g3p/assets/wz-d-archive-workbench-hero-v01.png` / `e5ae5fc1...f6dfe` | approved-for-V0.2；V0.6 沿用；不作 A/B、图像训练或文物复原 |

`REF-*` 与尚未批准的 `MEDIA-002/003` 只用于事实核对和引用，不会把 PDF、页面图片或长篇全文装入产品；`MEDIA-004` 仅按已登记的项目内 D 层用途运行。

## 3. 已批准的 V0.6 运行资源

以下资源由 D-016、D-017、D-018、D-019 窄授权。完整来源或完整素材包留在 F 盘固定资源目录；仓库只复制或构建离线试玩所必需、许可允许再分发的最小文件。V0.6 没有新增外部下载，新增的交互 JS 由既有 1294 SVG 派生。逐文件记录另见[地图来源记录](../../prototypes/wang-zhen-g3p/assets/maps/PROVENANCE.md)和[游戏素材来源记录](../../prototypes/wang-zhen-g3p/assets/game/PROVENANCE.md)。

| ID | 来源与版本 | 许可 | 层级与用途 | 商业再分发 | 外部主副本/来源包与 SHA-256 | 仓库最小运行文件与 SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| WZ-GEO-CHINA-WGS84-01 | [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) Admin-0/1 v5.1.1、Rivers v5.0.0；[Wikidata Q1198008](https://www.wikidata.org/wiki/Q1198008) 固定修订 2439098613 | Natural Earth Public Domain；Wikidata CC0 1.0 | 现代真实地理参照：WGS84 中国陆地、32 个现代省级几何、149 条主要河流与现代旌德代表点；不作元代边界 | 是 | 4 个原始文件位于 `F:\codex_resources\shanhe-zhi\sources\maps\`；SHA-256 依次为 `a13bf5f...5372`、`22d0e3ad...2fb5`、`bb854a90...905a`、`22bc9b04...2d98` | `prototypes/wang-zhen-g3p/assets/maps/china-geography-wgs84.js`；345,813 bytes；`3b89bb904823385c1b308ba6b66fd549a66948a6a5f8fe43f9f92d13de774262`；由 `tools/build-geodata.py` 可复建 |
| WZ-HIST-YUAN-1298-REL-01 | [《元史》卷六十二·地理五](https://zh.wikisource.org/wiki/%E5%85%83%E5%8F%B2_%28%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC%29/%E5%8D%B7062)；[Wikidata Q4970](https://www.wikidata.org/wiki/Q4970) 修订 2526611755、[Q360942](https://www.wikidata.org/wiki/Q360942) 修订 2529121288，并沿用 Q1198008 修订 2439098613 | 古代原文公版；项目自写短释义；Wikidata CC0 1.0 | A/B 证据关系：江浙等处行中书省 → 宁国路 → 旌德县；杭州、宣城、旌德坐标只作现代锚点；关系线非边界、非道路、非距离、非行程 | 是（仅派生关系语义与 CC0 坐标；不复制页面长段转录） | 新增 `F:\codex_resources\shanhe-zhi\sources\maps\wikidata\history-anchors\2026-08-10\Q4970.json`，126,567 bytes，`41aaf1aa17b510161d7c08059f3f49e0b7cb91c2f59a3c83c87a2bdfd6e22e33`；`Q360942.json`，34,550 bytes，`63ec59551daaa904bab6a2f14423998fa80c3b0e6e07367ea9f97be6d0e38e92`；旌德沿用 `22bc9b04...2d98` | `prototypes/wang-zhen-g3p/assets/maps/yuan-admin-relations-1298.js`；3,295 bytes；`41bff3a4fa456c7e4953a98f013146dab08022fbce40640d88c5e5c6f556e967`；由 `tools/build-yuan-admin-relations.py` 可复建 |
| WZ-MAP-YUAN-1294-01 | [Wikimedia Commons：*China, administrative divisions - en - colored (1294)*](https://commons.wikimedia.org/wiki/File:China,_administrative_divisions_-_en_-_colored_(1294).svg)；DannamEmpire；2025-04-15 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；须署名、链接许可并说明修改 | 1294 历史参考绘图的审计父文件；非 GIS、无 CRS、不驱动定位、不作精确疆界或地方测绘 | 是，须履行署名条件 | `F:\codex_resources\shanhe-zhi\maps\yuan-1294\china-administrative-divisions-1294.svg`；1,120,146 bytes；`ae8f141774024bdc2f4319f2dc11a8fc7ec4309b2cec30a17828a02f335b77c3` | `prototypes/wang-zhen-g3p/assets/maps/yuan-1294-administrative-map.svg`；未修改；同 SHA-256 |
| WZ-MAP-YUAN-1294-INTERACTIVE-01 | 派生自上项 `WZ-MAP-YUAN-1294-01`；不新增外部来源或下载 | 继承 DannamEmpire / [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；须署名、链接许可并说明白名单化与交互叠层改动 | V0.6 `元代地图`模式的交互内联 SVG；可平移、缩放和点选独立史料关系热点；非 GIS、无 CRS、非 1298 精确边界 | 是，须履行署名条件 | 直接使用上项已登记父文件；无新增外部主副本 | `prototypes/wang-zhen-g3p/assets/maps/yuan-1294-interactive-vector.js`；1,121,446 bytes；`6115e3608f859addd714abd23d16d945c8dcfbf5daed030fe12c65b5a00a06d6`；由 `tools/build-yuan-interactive-vector.mjs` 固定父哈希并白名单复建 |
| KENNEY-TINY-TOWN-1.1 | [Kenney：Tiny Town](https://kenney.nl/assets/tiny-town)；1.1；下载于 2026-08-10 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)；无需署名，本项目仍保留来源 | D 层地点图块；地面、道路、树木、房屋和道具仅作通用游戏表达 | 是 | `F:\codex_resources\shanhe-zhi\sources\visual\kenney_tiny-town_1.1.zip` 及同名完整解压目录；182,243 bytes；`9768692dccff1d706408a5aedd6ca4f6cd1409506cbc84cb2f862919764be977` | `prototypes/wang-zhen-g3p/assets/game/tiny-town-1.1/tilemap_packed.png`；5,042 bytes；`3a54d99ecde790d4fdea207a3644cf130fc56fa838f1beb1507c185a95b8e902` |
| KENNEY-ROGUELIKE-CHARACTERS-2.0 | [Kenney：Roguelike Characters](https://kenney.nl/assets/roguelike-characters)；2.0；下载于 2026-08-10 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)；无需署名，本项目仍保留来源 | D 层可移动角色图集；人物与服饰仅作通用游戏表达 | 是 | `F:\codex_resources\shanhe-zhi\sources\visual\kenney_roguelike-characters_2.0.zip` 及同名完整解压目录；63,243 bytes；`05c4c0af7326584cfffbbb196571eb9e102981d2033e90e225c5ba8da8771284` | `prototypes/wang-zhen-g3p/assets/game/roguelike-characters-2.0/roguelikeChar_transparent.png`；11,137 bytes；`771d51ca84b2c5b412027ba80c6a6b8a98bb5a983b2c58ac4f0ccf08ae4d10f2` |

这些素材是“真实发布且许可可核验的游戏资源”，不是“真实历史影像”。任何改色、裁切、替换或新增文件都必须登记派生关系和新哈希。

### 3.1 其余可复用数据/素材候选

以下项目尚未下载，也未批准进入产品。

| ID | 来源 | 版本/日期 | 许可与官方说明 | 可能用途 | 商业再分发 | 当前判断 | 本地路径/校验和 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DATA-002 | [OpenStreetMap](https://www.openstreetmap.org/copyright) | 持续更新；许可页访问于 2026-08-10 | ODbL 1.0；需要署名，数据库衍生和再分发义务需评估 | 现代道路、水系和地点的空间参考 | conditional | 不是历史证据；具体裁剪、署名、数据库隔离和中国地图合规未评估前不下载 | N/A / N/A |
| MEDIA-001 | [Wikimedia Commons 复用规则](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia/licenses) | 单文件版本各异；规则页访问于 2026-08-10 | 每个文件独立许可；只考虑 Public Domain、CC0、CC BY 或经评估的 CC BY-SA | 遗产现状参考图、通用材料/工具参考 | conditional | 尚未选具体文件；必须逐文件记录作者、许可、原始来源和修改 | N/A / N/A |

## 4. 明确缺口

当前没有确认兼容的免费来源可直接支持以下内容：

| 缺口 | 为什么重要 | 当前处理 |
| --- | --- | --- |
| 1877–1878 年具体支渠与受水聚落地图 | 决定最小历史空间和人物活动范围 | 不用现代 OSM 渠线代替；继续找地方志、渠志或馆藏目录 |
| 大修工段、材料、工具与运输的可复用图像 | 决定场景与交互对象 | 不从旅游博客或无许可图片抓取；先补史料，再找逐项开放许可图 |
| 晚清普通堰工、水户或基层记录者的生活资料 | 决定主视角与 AI 信息边界 | 不生成虚构小传；继续找社会史、档案或地方制度研究 |
| 可证明当时农时、作物与用水关系的地方材料 | 决定“一季”的地方后果 | 不用现代农业手册或泛四川资料倒填 |
| 历史环境音、方言与音乐来源 | 未来音频方向 | 当前完全不需要；不下载、不模仿真实私人语音 |
| 8-1511/8-0645 原件或整理本开放图版 | 决定主简外观是否能进入产品 | 未找到开放许可；不截图、裁切、描摹、AI 改图或以他简冒充 |
| 8-1511 准确尺寸、材质、残损与正背面细节 | 决定是否能做文物形制交互 | 公开文字不足；不从通用秦简外形推断，候选 D 的形制玩法阻断 |
| “水火败亡者课”附件、字段、数值和判定规则 | 决定是否存在可证的判断与结果 | 幸存材料未提供；禁止生成灾情、税役、救济、处罚或责任分支 |
| 8-1511 最终受文机关、路线与秦代县廷布局 | 决定历史空间和行送表现 | 主简未载且无兼容复原资料；只可做原创无比例拓扑，不画路线或衙署平面 |
| 嘉靖本〈造活字印书法〉与跋的传统叶码 | 决定未来档案教程的精确古籍引用 | 已定位册次 0005、查看器图像 79–85，但查看器未给传统叶码；候选已失败，不为此下载图像 |
| 两项技术比较是否属于 1298 年王祯可呈现的现场选择 | 决定候选 E 是可玩历史还是知识题 | G2-E 已确认均为单向优选/规定工序，失败关闭；不得虚构会议、对照实验或双路后果 |
| 旌德试印工匠姓名、作坊位置与《旌德县志》页面 | 决定人物和空间是否可具象 | 现有材料无具名工匠，县志已佚；不命名、不复原、不生成伪页面 |
| 可商业再分发且可核验到 1298 年的元代行政边界 GIS | 决定朝代地图能否显示可计算的历史边界 | 三来源门禁已失败关闭：[`aourednik/historical-basemaps`](https://github.com/aourednik/historical-basemaps)只有世界级政权概略且权利链/精度不足；[`OpenHistoricalMap China`](https://wiki.openstreetmap.org/wiki/Open_Historical_Map/Projects/China)未找到可核验的元代内部边界覆盖；[`AtlasPI`](https://github.com/Soil911/AtlasPI)没有可闭合本章关系的元代内部几何，且上游几何来源与许可仍须逐项核验。三者均未下载；V0.6 的《元史》关系层与 1294 交互绘图不能闭合此缺口，绝不以现代省界、节点连线、无 CRS 绘图或 AI 推测补画元代疆界 |

## 5. 后续下载触发条件

D-016、D-017、D-018 明列的下载已经完成并登记；D-019 只生成既有 SVG 的许可继承派生文件，没有新增下载。此后只有同时满足以下条件才允许新增下载：

1. 证据表明确指出某个具体缺口；
2. 资源能直接关闭该缺口，而不是“以后可能用到”；
3. 来源与许可允许预定用途，商业再分发状态已记录；
4. 已确定最小文件/裁剪范围、预计大小和资源根目录内路径；
5. 下载后立即计算 SHA-256，并在本清单新增稳定条目。

若条件不满足，保持 `N/A`，记录缺口即可。
