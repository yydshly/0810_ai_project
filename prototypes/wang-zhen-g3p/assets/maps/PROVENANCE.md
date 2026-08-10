# 章节地图来源：现代地理基底、元代史料关系与参考绘图

## `WZ-GEO-CHINA-WGS84-01`（主地图）

- 运行文件：`china-geography-wgs84.js`；345,813 bytes；SHA-256：`3b89bb904823385c1b308ba6b66fd549a66948a6a5f8fe43f9f92d13de774262`。
- 坐标：WGS84 / EPSG:4326；界面使用 Web Mercator 投影。主视口以 Canvas 从经纬度实时投影，不是截图或图片缩放。
- 构成：Natural Earth 中国国界（China POV）、32 个现代省级多边形、149 条主要河流，以及 Wikidata 的现代旌德县代表点。
- 构建：`tools/build-geodata.py` 校验固定来源哈希，筛选中国相关要素，并以保守容差简化、五位小数取整；完整原始数据不提交仓库。

Natural Earth 来源：

- [Natural Earth 10m Admin-0 Countries](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/) v5.1.1，中国视角版本；原文件 SHA-256 `a13bf5f310fde87bc0a5f994f8ce9bd706cc198d8ee37d221e61c2546b945372`。
- [Natural Earth 10m Admin-1 States/Provinces](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/) v5.1.1；原文件 SHA-256 `22d0e3ad85eb3e27f17cabf8ba2d50e554fbc27a87796ff891d958185da62fb5`。
- [Natural Earth 10m Rivers + Lake Centerlines](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/) v5.0.0；原文件 SHA-256 `bb854a900ecbd3b408df46d5e16e3e0f974ba55993f9d8b5c26e855273c0905a`。
- [Natural Earth 使用条款](https://www.naturalearthdata.com/about/terms-of-use/)将全部地图数据置于 Public Domain，允许修改、电子传播和商业使用。

旌德代表点来源：

- [Wikidata Q1198008](https://www.wikidata.org/wiki/Q1198008) 固定修订 `2439098613` 的 `P625`；结构化数据为 CC0 1.0；原 JSON SHA-256 `22bc9b0424899ee19d54ae9ef5497c39d7b2c58955d618040c5dffedf45e2d98`。
- 该坐标在 Wikidata 中没有外部引用，且描述的是现代旌德县行政实体。因此界面只称“现代旌德县代表点”，不能称 1298 年县治、书坊或王祯活动精确坐标。

原始文件统一保存于 `F:\codex_resources\shanhe-zhi\sources\maps\`。Natural Earth 是现代制图数据，省界是现代省界；它们提供真实地理坐标和空间关系，但不是元代行政边界。当前没有获准商业再分发、且已核验到 1298 年的元代边界 GIS 数据，因此主地图明确显示该缺口，不用现代省界补画元代疆界。

## `WZ-HIST-YUAN-1298-REL-01`（元代史料关系节点）

- 运行文件：`yuan-admin-relations-1298.js`；3,295 bytes；SHA-256：`41bff3a4fa456c7e4953a98f013146dab08022fbce40640d88c5e5c6f556e967`。
- 构建：`tools/build-yuan-admin-relations.py` 校验三个固定 Wikidata JSON 的哈希，提取现代代表点，并把项目审核后的史料关系与边界声明写入运行数据。
- 历史来源：[《元史》卷六十二·地理五](https://zh.wikisource.org/wiki/%E5%85%83%E5%8F%B2_%28%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC%29/%E5%8D%B7062)。古代原文本身为公版；项目只保存自己的短释义与定位，不复制现代页面长段转录。
- 可确认关系：江浙等处行中书省治于杭州；宁国路列于该卷的江浙行省体系；宣城为宁国路倚郭县；旌德为宁国路所领六县之一。
- 运行表现：`江浙行省 → 宁国路 → 旌德县` 的虚线只表示行政隶属关系，绝不表示边界、道路、距离、行程或水陆路线。

现代锚点：

- 杭州：[Wikidata Q4970](https://www.wikidata.org/wiki/Q4970) 修订 `2526611755`；`120.1675°E, 30.25°N`；JSON 126,567 bytes；SHA-256 `41aaf1aa17b510161d7c08059f3f49e0b7cb91c2f59a3c83c87a2bdfd6e22e33`。
- 宣城：[Wikidata Q360942](https://www.wikidata.org/wiki/Q360942) 修订 `2529121288`；`118.75178°E, 30.94751°N`；JSON 34,550 bytes；SHA-256 `63ec59551daaa904bab6a2f14423998fa80c3b0e6e07367ea9f97be6d0e38e92`。
- 旌德：沿用 Q1198008 修订 `2439098613`；`118.53795°E, 30.2928°N`。
- Wikidata 结构化数据为 CC0 1.0。上述坐标描述现代实体；杭州坐标带一个来源记录，宣城和旌德坐标在当前修订中无外部来源记录。因此三者都只作现代地理锚点，不能称为元代省署、路署、县治或王祯作坊的精确位置。

杭州、宣城原始 JSON 位于 `F:\codex_resources\shanhe-zhi\sources\maps\wikidata\history-anchors\2026-08-10\`；旌德 JSON 沿用既有固定目录。运行数据不含历史多边形、路线几何或距离结论。

## `WZ-MAP-YUAN-1294-01`

- 文件：`yuan-1294-administrative-map.svg`。
- 题名：*China, administrative divisions - en - colored (1294)*。
- 作者：DannamEmpire；创建日期：2025-04-15。
- 来源：[Wikimedia Commons 文件页](https://commons.wikimedia.org/wiki/File:China,_administrative_divisions_-_en_-_colored_(1294).svg)。
- 许可：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；允许商业再分发与改作，须署名、链接许可并说明改动。
- 本地原文件未修改；V0.6 把它作为下述交互派生资产的审计父文件，不直接承担运行时定位或计算。
- 文件大小：1,120,146 bytes。
- SHA-256：`ae8f141774024bdc2f4319f2dc11a8fc7ec4309b2cec30a17828a02f335b77c3`。
- 外部主副本：`F:\codex_resources\shanhe-zhi\maps\yuan-1294\china-administrative-divisions-1294.svg`。

## `WZ-MAP-YUAN-1294-INTERACTIVE-01`（交互派生矢量）

- 运行文件：`yuan-1294-interactive-vector.js`；1,121,446 bytes；SHA-256：`6115e3608f859addd714abd23d16d945c8dcfbf5daed030fe12c65b5a00a06d6`。
- 父资产：`WZ-MAP-YUAN-1294-01`，父文件 SHA-256 如上；继续适用 DannamEmpire / CC BY 4.0 署名链。
- 构建脚本：`prototypes/wang-zhen-g3p/tools/build-yuan-interactive-vector.mjs`。脚本首先固定校验父文件哈希，然后白名单保留 `svg/defs/clipPath/rect/g/path/text`，拒绝脚本、事件属性、外部链接、嵌入图片、`foreignObject`、`use`、DOCTYPE 与 ENTITY。
- 变更：为内部裁切 ID 加项目前缀，增加 `viewBox` 与展示型可访问属性，并包装为本地经典脚本；原几何和英文地名标签保留。运行时加轻微饱和度/棕色调/对比度滤镜，并另加“江浙行省”关系热点；热点主张来自 `WZ-HIST-YUAN-1298-REL-01`，不是从底图轮廓推断。
- 运行方式：浏览器以内联 SVG 路径渲染，可独立平移、缩放和键盘操作；不是把一张位图放大，也不访问网络。
- 固定边界：`georeferenced=false`、`data_crs=null`、`historical_boundary_geometry=false`；底图轮廓不参与经纬度、面积、距离、路线、命中归属或 C 层规则计算。
- 可见署名：交互视图常驻显示作者、制作年与 CC BY 4.0；来源面板保留原题名、Commons 来源、改动说明和“不背书”声明。

## 使用边界

该图是一幅 2025 年制作的元代行政区划开放绘图；文件页还说明其参考了 1330 年元代行政区划图。项目把它用作“1294 元代行政区划参考绘图”。章节年份为 1298 年，因此它只提供相近时代的宏观视觉背景，不等于 1298 年精确疆界、官方测绘或地方路线证据。

界面中的“元代天下 → 江浙行省 → 宁国路 → 旌德县”文字层级依据上述《元史》条目；V0.6 把真实 WGS84 地图与 1294 历史绘图拆成两个明确模式。前者的镜头中心只服务于从全国到现代杭州、宣城和旌德代表点的导航；后者只服务于朝代视觉与史料关系点选。两者都不能用来读取元代精确坐标、县界、道路、距离或建筑位置。项目没有复制或再分发 CHGIS 的受限几何数据。
