# 章节地图来源：现代地理基底与元代参考绘图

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

## `WZ-MAP-YUAN-1294-01`

- 文件：`yuan-1294-administrative-map.svg`。
- 题名：*China, administrative divisions - en - colored (1294)*。
- 作者：DannamEmpire；创建日期：2025-04-15。
- 来源：[Wikimedia Commons 文件页](https://commons.wikimedia.org/wiki/File:China,_administrative_divisions_-_en_-_colored_(1294).svg)。
- 许可：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；允许商业再分发与改作，须署名、链接许可并说明改动。
- 本地文件未修改；V0.4 仅把它保留在折叠的“历史参考绘图（非 GIS）”区域，不再把它作为主地图或叠加定位层。
- 文件大小：1,120,146 bytes。
- SHA-256：`ae8f141774024bdc2f4319f2dc11a8fc7ec4309b2cec30a17828a02f335b77c3`。
- 外部主副本：`F:\codex_resources\shanhe-zhi\maps\yuan-1294\china-administrative-divisions-1294.svg`。

## 使用边界

该图是一幅 2025 年制作的元代行政区划开放绘图；文件页还说明其参考了 1330 年元代行政区划图。项目把它用作“1294 元代行政区划参考绘图”。章节年份为 1298 年，因此它只提供相近时代的宏观视觉背景，不等于 1298 年精确疆界、官方测绘或地方路线证据。

界面中的“元代天下 → 江浙行省 → 宁国路 → 旌德县”文字层级依据项目已核材料；V0.4 的镜头中心只服务于从全国到皖南、再到现代旌德代表点的导航，不能用来读取历史坐标、县界、道路、距离或建筑位置。项目没有复制或再分发 CHGIS 的受限几何数据。
