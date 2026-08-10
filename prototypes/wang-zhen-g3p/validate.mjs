import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const model = require(path.join(here, "model.js"));

const files = {
  html: path.join(here, "index.html"),
  css: path.join(here, "styles.css"),
  model: path.join(here, "model.js"),
  app: path.join(here, "app.js"),
  geoData: path.join(here, "assets", "maps", "china-geography-wgs84.js"),
  historyData: path.join(here, "assets", "maps", "yuan-admin-relations-1298.js"),
  historicalVector: path.join(here, "assets", "maps", "yuan-1294-interactive-vector.js"),
  eraMapData: path.join(here, "game", "era-map-data.js"),
  eraMap: path.join(here, "game", "era-map.js"),
  worldData: path.join(here, "game", "world-data.js"),
  game2d: path.join(here, "game", "game-2d.js"),
  eraMapCss: path.join(here, "game", "era-map.css"),
  game2dCss: path.join(here, "game", "game-2d.css"),
  game2dTest: path.join(here, "game", "game-2d-test.mjs"),
  readme: path.join(here, "README.md"),
  provenance: path.join(here, "assets", "PROVENANCE.md"),
  mapManifest: path.join(here, "assets", "maps", "asset-manifest.json"),
  mapProvenance: path.join(here, "assets", "maps", "PROVENANCE.md"),
  gameManifest: path.join(here, "assets", "game", "asset-manifest.json"),
  gameProvenance: path.join(here, "assets", "game", "PROVENANCE.md"),
  gameLicense: path.join(here, "assets", "game", "LICENSE.md"),
};

const heroAsset = path.join(here, "assets", "wz-d-archive-workbench-hero-v01.png");
const qaV06Asset = path.join(here, "qa", "v06-yuan-interactive-map.png");

const source = Object.fromEntries(
  Object.entries(files).map(([name, file]) => [name, fs.readFileSync(file, "utf8")]),
);
const combined = Object.values(source).join("\n");

new vm.Script(source.model, { filename: "model.js" });
new vm.Script(source.app, { filename: "app.js" });
new vm.Script(source.geoData, { filename: "assets/maps/china-geography-wgs84.js" });
new vm.Script(source.historyData, { filename: "assets/maps/yuan-admin-relations-1298.js" });
new vm.Script(source.historicalVector, { filename: "assets/maps/yuan-1294-interactive-vector.js" });
new vm.Script(source.eraMapData, { filename: "game/era-map-data.js" });
new vm.Script(source.eraMap, { filename: "game/era-map.js" });
new vm.Script(source.worldData, { filename: "game/world-data.js" });
new vm.Script(source.game2d, { filename: "game/game-2d.js" });

const geoDataContext = vm.createContext({});
new vm.Script(source.geoData, { filename: "assets/maps/china-geography-wgs84.js" }).runInContext(geoDataContext);
const geoData = JSON.parse(JSON.stringify(geoDataContext.ShanheGeoData));
const historyDataContext = vm.createContext({});
new vm.Script(source.historyData, { filename: "assets/maps/yuan-admin-relations-1298.js" }).runInContext(historyDataContext);
const historyData = JSON.parse(JSON.stringify(historyDataContext.ShanheYuanAdminRelations));
const historicalVectorContext = vm.createContext({});
new vm.Script(source.historicalVector, { filename: "assets/maps/yuan-1294-interactive-vector.js" }).runInContext(historicalVectorContext);
const historicalVector = historicalVectorContext.ShanheYuan1294Vector;
const eraMapData = require(files.eraMapData);
const eraMap = require(files.eraMap);
const worldApi = require(files.worldData);
const game2d = require(files.game2d);

assert.equal(model.VERSIONS.paperPrototype, "WZ-PAPER-0.1");
assert.equal(model.VERSIONS.prototype, "WZ-WEB-0.6");
assert.equal(model.VERSIONS.visualExperience, "WZ-VISUAL-0.6");
assert.equal(model.VERSIONS.truthModel, "SHZ-TRUTH-0.1");
assert.equal(model.VERSIONS.evidencePack, "WZ-G2E-0.1");
assert.equal(model.VERSIONS.ruleset, "WZ-RULESET-0.1");

const snapshotHash = crypto.createHash("sha256").update(model.A_SNAPSHOT.canonical, "utf8").digest("hex");
assert.equal(snapshotHash, model.A_SNAPSHOT.sha256, "A 快照 SHA-256 不一致");

assert.ok(fs.existsSync(heroAsset), "V0.2 D 层背景图不存在");
const heroBytes = fs.readFileSync(heroAsset);
assert.equal(heroBytes.length, 2104941, "D 层背景图大小与来源记录不一致");
assert.deepEqual(Array.from(heroBytes.subarray(0, 8)), [137, 80, 78, 71, 13, 10, 26, 10]);
assert.equal(
  crypto.createHash("sha256").update(heroBytes).digest("hex"),
  "e5ae5fc1e01b68ea4500457cc191e0961b5a845ab4fce096ba52c86be35f6dfe",
  "D 层背景图 SHA-256 与来源记录不一致",
);
const qaV06Bytes = fs.readFileSync(qaV06Asset);
assert.ok(qaV06Bytes.length > 50000, "V0.6 浏览器截图异常或缺失");
assert.deepEqual(Array.from(qaV06Bytes.subarray(0, 8)), [137, 80, 78, 71, 13, 10, 26, 10]);
for (const marker of [
  "WZ-VIS-SCN-001",
  "ai_generated",
  "historical_evidence",
  "historical_reconstruction",
  "似字纹理",
]) {
  assert.ok(source.provenance.includes(marker), `来源记录缺少：${marker}`);
}

function fileSha256(bytes) {
  return crypto.createHash("sha256").update(bytes).digest("hex");
}

function verifyRecordedAsset(file, record, expected, label) {
  assert.ok(fs.existsSync(file), `${label}不存在：${file}`);
  const bytes = fs.readFileSync(file);
  const digest = fileSha256(bytes);
  assert.equal(record.bytes, expected.bytes, `${label}清单大小不是已审计值`);
  assert.equal(record.sha256, expected.sha256, `${label}清单 SHA-256 不是已审计值`);
  assert.equal(bytes.length, record.bytes, `${label}实际大小与清单不一致`);
  assert.equal(digest, record.sha256, `${label}实际 SHA-256 与清单不一致`);
  return bytes;
}

const mapManifest = JSON.parse(source.mapManifest);
assert.equal(mapManifest.schema_version, "1.0");
assert.equal(mapManifest.assets.length, 4, "地图清单应包含真实地理、元代关系、历史参考原图与交互派生矢量四项");
const geoRecord = mapManifest.assets.find((record) => record.asset_id === "WZ-GEO-CHINA-WGS84-01");
const historyRecord = mapManifest.assets.find((record) => record.asset_id === "WZ-HIST-YUAN-1298-REL-01");
const referenceMapRecord = mapManifest.assets.find((record) => record.asset_id === "WZ-MAP-YUAN-1294-01");
const interactiveMapRecord = mapManifest.assets.find((record) => record.asset_id === "WZ-MAP-YUAN-1294-INTERACTIVE-01");
assert.ok(geoRecord, "地图清单缺少 WGS84 真实地理主数据");
assert.ok(historyRecord, "地图清单缺少 1298 元代行政关系数据");
assert.ok(referenceMapRecord, "地图清单缺少 1294 历史参考绘图");
assert.ok(interactiveMapRecord, "地图清单缺少 1294 交互派生矢量");
assert.equal(geoRecord.path, "china-geography-wgs84.js");
assert.equal(geoRecord.commercial_redistribution, true);
assert.equal(geoRecord.modification, true);
assert.equal(geoRecord.data_crs, "EPSG:4326");
assert.equal(geoRecord.display_projection, "WebMercator");
assert.equal(geoRecord.historical_boundary_geometry, false);
assert.equal(geoRecord.truth_layer, "modern geographic reference; not historical boundary evidence");
assert.equal(geoRecord.sources.length, 2, "真实地理主数据应记录 Natural Earth 与 Wikidata 两类来源");
assert.deepEqual(
  geoRecord.sources.map((record) => record.license),
  ["Public Domain", "CC0 1.0"],
);
assert.equal(geoRecord.external_sources.length, 4, "真实地理主数据应记录四项外部原始来源与哈希");
assert.ok(geoRecord.external_sources.every((record) => /^[a-f0-9]{64}$/.test(record.sha256)));
verifyRecordedAsset(
  files.geoData,
  geoRecord,
  {
    bytes: 345813,
    sha256: "3b89bb904823385c1b308ba6b66fd549a66948a6a5f8fe43f9f92d13de774262",
  },
  "中国 WGS84 地理数据",
);

assert.equal(historyRecord.path, "yuan-admin-relations-1298.js");
assert.equal(historyRecord.commercial_redistribution, true);
assert.equal(historyRecord.modification, true);
assert.equal(historyRecord.data_crs, "EPSG:4326 for modern anchors only");
assert.equal(historyRecord.truth_layer, "historical administrative relationship plus modern geographic anchor");
assert.equal(historyRecord.historical_boundary_geometry, false);
assert.equal(historyRecord.spatial_relations_are_routes, false);
assert.equal(historyRecord.sources.length, 2, "元代关系数据应记录《元史》与 Wikidata 两类来源");
assert.equal(historyRecord.sources[0].name, "Yuan shi, volume 62, Geography V");
assert.match(historyRecord.sources[0].source_page, /zh\.wikisource\.org\/wiki\/.+%E5%8D%B7062/);
assert.deepEqual(historyRecord.sources[1].entities, ["Q4970", "Q360942", "Q1198008"]);
assert.equal(historyRecord.sources[1].license, "CC0 1.0");
const expectedHistoryExternalSources = [
  {
    qid: "Q4970",
    revision: 2526611755,
    sha256: "41aaf1aa17b510161d7c08059f3f49e0b7cb91c2f59a3c83c87a2bdfd6e22e33",
  },
  {
    qid: "Q360942",
    revision: 2529121288,
    sha256: "63ec59551daaa904bab6a2f14423998fa80c3b0e6e07367ea9f97be6d0e38e92",
  },
  {
    qid: "Q1198008",
    revision: 2439098613,
    sha256: "22bc9b0424899ee19d54ae9ef5497c39d7b2c58955d618040c5dffedf45e2d98",
  },
];
assert.equal(historyRecord.external_sources.length, expectedHistoryExternalSources.length);
historyRecord.external_sources.forEach((record, index) => {
  const expected = expectedHistoryExternalSources[index];
  assert.ok(record.path.includes(expected.qid), `元代关系来源路径缺少 ${expected.qid}`);
  assert.equal(record.revision, expected.revision, `${expected.qid} 修订号不一致`);
  assert.equal(record.sha256, expected.sha256, `${expected.qid} 来源 SHA-256 不一致`);
});
verifyRecordedAsset(
  files.historyData,
  historyRecord,
  {
    bytes: 3295,
    sha256: "41bff3a4fa456c7e4953a98f013146dab08022fbce40640d88c5e5c6f556e967",
  },
  "元代行政关系数据",
);

assert.equal(referenceMapRecord.path, "yuan-1294-administrative-map.svg");
assert.equal(referenceMapRecord.license, "CC BY 4.0");
assert.equal(referenceMapRecord.commercial_redistribution, true);
assert.equal(referenceMapRecord.modification, true);
assert.match(referenceMapRecord.license_url, /creativecommons\.org\/licenses\/by\/4\.0/);
assert.equal(referenceMapRecord.truth_layer, "secondary historical illustration source; not GIS and not exact 1298 boundary evidence");
const referenceMapAsset = path.join(here, "assets", "maps", referenceMapRecord.path);
const mapBytes = verifyRecordedAsset(
  referenceMapAsset,
  referenceMapRecord,
  {
    bytes: 1120146,
    sha256: "ae8f141774024bdc2f4319f2dc11a8fc7ec4309b2cec30a17828a02f335b77c3",
  },
  "元代地图 SVG",
);
const mapSvg = mapBytes.toString("utf8");
assert.match(mapSvg, /<svg\b/i, "地图文件不是 SVG");
assert.doesNotMatch(mapSvg, /<script\b|javascript:/i, "地图 SVG 含可执行脚本");

assert.equal(interactiveMapRecord.path, "yuan-1294-interactive-vector.js");
assert.equal(interactiveMapRecord.parent_asset_id, referenceMapRecord.asset_id);
assert.equal(interactiveMapRecord.parent_sha256, referenceMapRecord.sha256);
assert.equal(interactiveMapRecord.license, "CC BY 4.0");
assert.equal(interactiveMapRecord.commercial_redistribution, true);
assert.equal(interactiveMapRecord.modification, true);
assert.equal(interactiveMapRecord.georeferenced, false);
assert.equal(interactiveMapRecord.data_crs, null);
assert.equal(interactiveMapRecord.historical_boundary_geometry, false);
assert.equal(interactiveMapRecord.overlay_drives_state, false);
verifyRecordedAsset(
  files.historicalVector,
  interactiveMapRecord,
  {
    bytes: 1121446,
    sha256: "6115e3608f859addd714abd23d16d945c8dcfbf5daed030fe12c65b5a00a06d6",
  },
  "1294 交互派生矢量",
);
assert.equal(historicalVector.id, interactiveMapRecord.asset_id);
assert.equal(historicalVector.parentId, referenceMapRecord.asset_id);
assert.equal(historicalVector.parentSha256, referenceMapRecord.sha256);
assert.equal(historicalVector.referenceYear, 1294);
assert.equal(historicalVector.chapterYear, 1298);
assert.equal(historicalVector.georeferenced, false);
assert.equal(historicalVector.dataCrs, null);
assert.equal(historicalVector.historicalBoundaryGeometry, null);
assert.match(historicalVector.svgMarkup, /<svg\b[^>]*viewBox="0 0 928 720"/);
assert.equal((historicalVector.svgMarkup.match(/<path\b/g) || []).length, 23);
assert.equal((historicalVector.svgMarkup.match(/<text\b/g) || []).length, 17);
assert.match(historicalVector.svgMarkup, /id="wz-yuan-1294-clip0"/);
assert.doesNotMatch(
  historicalVector.svgMarkup,
  /<script\b|<image\b|<foreignObject\b|<use\b|\son[a-z]+\s*=|javascript:|(?:xlink:)?href\s*=/i,
  "交互派生矢量含未审计能力",
);
for (const marker of [
  geoRecord.asset_id,
  geoRecord.sha256,
  "WGS84 / EPSG:4326",
  "Web Mercator",
  "32 个现代省级多边形",
  "149 条主要河流",
  "不是截图或图片缩放",
  referenceMapRecord.asset_id,
  "CC BY 4.0",
  referenceMapRecord.sha256,
  "1,120,146 bytes",
  "1294 元代行政区划参考绘图",
  "不等于 1298 年精确疆界",
  interactiveMapRecord.asset_id,
  interactiveMapRecord.sha256,
  "1,121,446 bytes",
  "交互派生矢量",
  "不是把一张位图放大",
]) {
  assert.ok(source.mapProvenance.includes(marker), `地图来源记录缺少：${marker}`);
}
for (const marker of [
  historyRecord.asset_id,
  historyRecord.sha256,
  "3,295 bytes",
  "《元史》卷六十二·地理五",
  "Q4970",
  "Q360942",
  "Q1198008",
  "绝不表示边界、道路、距离、行程或水陆路线",
]) {
  assert.ok(source.mapProvenance.includes(marker), `元代关系来源记录缺少：${marker}`);
}

assert.equal(geoData.schemaVersion, "1.0");
assert.equal(geoData.datasetId, "WZ-GEO-CHINA-WGS84-01");
assert.equal(geoData.dataCrs, "EPSG:4326");
assert.equal(geoData.displayProjection, "WebMercator");
assert.deepEqual(geoData.bounds, [72, 16, 136, 55]);
assert.equal(geoData.historicalBoundary.year, 1298);
assert.equal(geoData.historicalBoundary.geometryAvailable, false, "不得伪造 1298 元代边界 GIS");
assert.match(geoData.historicalBoundary.reason, /No verified commercially redistributable Yuan boundary GIS/);
assert.equal(geoData.chinaLand.type, "MultiPolygon");
assert.equal(geoData.modernProvinces.length, 32, "真实地理数据必须包含 32 个现代省级要素");
assert.equal(new Set(geoData.modernProvinces.map((province) => province.name)).size, 32, "现代省级要素名称必须唯一");
assert.ok(geoData.modernProvinces.every((province) => province.geometry && province.label.length === 2));
assert.equal(geoData.rivers.length, 149, "真实地理数据必须包含 149 条河流要素");
assert.ok(geoData.rivers.every((river) => river.geometry && Number.isFinite(river.rank)));
assert.equal(geoData.places.length, 1, "当前真实地图只能包含已审计的现代旌德参照点");
assert.deepEqual(geoData.places[0], {
  id: "WZ-GEO-PLACE-JINGDE-MODERN-01",
  name: "现代旌德县代表点",
  coordinates: [118.53795, 30.2928],
  sourceId: "Wikidata Q1198008/P625",
  historicalClaim: false,
  historicalSite: false,
});

let geographicCoordinateCount = 0;
function verifyWgs84Coordinates(value, label) {
  if (!Array.isArray(value)) return;
  if (value.length >= 2 && typeof value[0] === "number" && typeof value[1] === "number") {
    assert.ok(Number.isFinite(value[0]) && value[0] >= -180 && value[0] <= 180, `${label} 经度越界`);
    assert.ok(Number.isFinite(value[1]) && value[1] >= -90 && value[1] <= 90, `${label} 纬度越界`);
    geographicCoordinateCount += 1;
    return;
  }
  value.forEach((item) => verifyWgs84Coordinates(item, label));
}
verifyWgs84Coordinates(geoData.chinaLand.coordinates, "中国陆地");
geoData.modernProvinces.forEach((province) => {
  verifyWgs84Coordinates(province.geometry.coordinates, `现代省级要素 ${province.name}`);
  verifyWgs84Coordinates(province.label, `现代省级标签 ${province.name}`);
});
geoData.rivers.forEach((river, index) => verifyWgs84Coordinates(river.geometry.coordinates, `河流 ${index + 1}`));
geoData.places.forEach((place) => verifyWgs84Coordinates(place.coordinates, `地点 ${place.id}`));
assert.ok(geographicCoordinateCount > 1000, "WGS84 地理数据坐标数量异常");

assert.equal(historyData.schemaVersion, "1.0");
assert.equal(historyData.datasetId, "WZ-HIST-YUAN-1298-REL-01");
assert.equal(historyData.chapterYear, 1298);
assert.equal(historyData.historicalBoundaryGeometry, null, "元代关系数据不得包含历史边界几何");
assert.equal(historyData.spatialRelationsAreRoutes, false, "行政关系不得解释为地图路线");
assert.deepEqual(
  historyData.source,
  {
    id: "WZ-SRC-YUANSHI-062",
    title: "《元史》卷六十二·地理五",
    url: "https://zh.wikisource.org/wiki/%E5%85%83%E5%8F%B2_%28%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC%29/%E5%8D%B7062",
    claimMode: "primary historical text via public-domain transcription",
    locators: {
      jiangzhe: "卷62地理五：江浙等处行中书省；杭州路条记行省治于杭州",
      ningguo: "卷62地理五：宁国路条",
      jingde: "卷62地理五：宁国路领县六，列旌德",
    },
  },
  "元代关系数据的《元史》来源或定位发生漂移",
);
assert.equal(historyData.nodes.length, 3, "元代关系层必须恰有三个证据节点");
assert.equal(historyData.relations.length, 2, "元代关系层必须恰有两条行政关系");
assert.equal(new Set(historyData.nodes.map((node) => node.id)).size, 3, "元代关系节点 ID 必须唯一");
assert.equal(new Set(historyData.relations.map((relation) => relation.id)).size, 2, "元代关系 ID 必须唯一");

const expectedHistoryNodes = [
  {
    id: "WZ-HIST-NODE-JIANGZHE",
    label: "江浙行省",
    parentId: null,
    locatorKey: "jiangzhe",
    qid: "Q4970",
    revision: 2526611755,
    coordinates: [120.1675, 30.25],
    coordinateReferences: 1,
  },
  {
    id: "WZ-HIST-NODE-NINGGUO",
    label: "宁国路",
    parentId: "WZ-HIST-NODE-JIANGZHE",
    locatorKey: "ningguo",
    qid: "Q360942",
    revision: 2529121288,
    coordinates: [118.75178, 30.94751],
    coordinateReferences: 0,
  },
  {
    id: "WZ-HIST-NODE-JINGDE",
    label: "旌德县",
    parentId: "WZ-HIST-NODE-NINGGUO",
    locatorKey: "jingde",
    qid: "Q1198008",
    revision: 2439098613,
    coordinates: [118.53795, 30.2928],
    coordinateReferences: 0,
  },
];
historyData.nodes.forEach((node, index) => {
  const expected = expectedHistoryNodes[index];
  assert.equal(node.id, expected.id);
  assert.equal(node.label, expected.label);
  assert.equal(node.parentId, expected.parentId);
  assert.equal(node.locatorKey, expected.locatorKey);
  assert.equal(node.sourceId, historyData.source.id, `${node.id} 来源 ID 不一致`);
  assert.ok(node.claim && node.claim.includes("《元史·地理五》"), `${node.id} 缺少可核史料主张`);
  assert.ok(historyData.source.locators[node.locatorKey], `${node.id} 缺少《元史》定位语`);
  assert.ok(node.modernAnchor && typeof node.modernAnchor === "object", `${node.id} 缺少现代锚点`);
  assert.equal(node.modernAnchor.qid, expected.qid, `${node.id} 锚点 QID 不一致`);
  assert.equal(node.modernAnchor.wikidataRevision, expected.revision, `${node.id} 锚点修订号不一致`);
  assert.deepEqual(node.modernAnchor.coordinates, expected.coordinates, `${node.id} 锚点坐标不一致`);
  assert.equal(node.modernAnchor.coordinateReferences, expected.coordinateReferences);
  assert.equal(node.modernAnchor.scope, "modern representative point");
  assert.equal(node.modernAnchor.notHistoricalCoordinate, true, `${node.id} 不得声称现代锚点是历史坐标`);
  assert.match(node.modernAnchor.note, /不是.*(?:精确|历史|1298年)/, `${node.id} 缺少历史坐标否认说明`);
  verifyWgs84Coordinates(node.modernAnchor.coordinates, `元代关系现代锚点 ${node.id}`);
});

const historyNodeIds = new Set(historyData.nodes.map((node) => node.id));
historyData.relations.forEach((relation) => {
  assert.ok(historyNodeIds.has(relation.from), `${relation.id} 起点不存在`);
  assert.ok(historyNodeIds.has(relation.to), `${relation.id} 终点不存在`);
  assert.notEqual(relation.from, relation.to, `${relation.id} 不得自环`);
  assert.equal(relation.kind, "administrative containment");
  assert.equal(relation.nonSpatial, true, `${relation.id} 必须标为非空间关系`);
  assert.equal(relation.notBoundary, true, `${relation.id} 必须明确不是边界`);
  assert.equal(relation.notRoute, true, `${relation.id} 必须明确不是路线`);
  assert.equal(relation.notDistance, true, `${relation.id} 必须明确不是距离`);
  for (const forbiddenKey of ["geometry", "coordinates", "bbox", "boundaryPath", "boundary", "route", "distance", "distanceKm", "length"]) {
    assert.ok(!(forbiddenKey in relation), `${relation.id} 不得包含空间/边界/路线/距离字段：${forbiddenKey}`);
  }
});
assert.deepEqual(
  historyData.relations.map((relation) => [relation.from, relation.to]),
  [
    ["WZ-HIST-NODE-JIANGZHE", "WZ-HIST-NODE-NINGGUO"],
    ["WZ-HIST-NODE-NINGGUO", "WZ-HIST-NODE-JINGDE"],
  ],
  "元代行政关系链发生漂移",
);
const serializedHistoryData = JSON.stringify(historyData);
assert.doesNotMatch(serializedHistoryData, /"type":"(?:Polygon|MultiPolygon)"/, "元代关系数据不得包含边界多边形");
assert.doesNotMatch(serializedHistoryData, /"(?:bbox|boundaryPath)"\s*:/, "元代关系数据不得包含边界范围或路径");
for (const warning of ["历史关系线不是道路、行程或边界。", "本数据不提供元代行政边界几何。"]) {
  assert.ok(historyData.warnings.includes(warning), `元代关系数据缺少警示：${warning}`);
}

assert.equal(typeof eraMap.projectWorld, "function", "地图必须导出 Web Mercator 投影 API");
assert.equal(typeof eraMap.unprojectWorld, "function", "地图必须导出 Web Mercator 反投影 API");
for (const coordinate of [[0, 0], [118.53795, 30.2928], [72, 55], [136, 16]]) {
  const projected = eraMap.projectWorld(coordinate[0], coordinate[1]);
  const restored = eraMap.unprojectWorld(projected[0], projected[1]);
  assert.ok(Math.abs(restored[0] - coordinate[0]) < 1e-9, `投影往返经度漂移：${coordinate}`);
  assert.ok(Math.abs(restored[1] - coordinate[1]) < 1e-9, `投影往返纬度漂移：${coordinate}`);
}
assert.notEqual(eraMap.projectWorld(0, 45)[1], 0.375, "纬度映射不得退化为等距图片坐标");

const gameManifest = JSON.parse(source.gameManifest);
assert.equal(gameManifest.schema_version, "1.0");
assert.equal(gameManifest.asset_scope, "chapter-e-canvas-2d-runtime-minimum");
assert.equal(gameManifest.truth_boundary.layer, "D");
assert.equal(gameManifest.truth_boundary.historical_evidence, false);
assert.equal(gameManifest.truth_boundary.historical_reconstruction, false);
assert.equal(gameManifest.packages.length, 2, "游戏素材清单应只包含两个经许可的最小运行时包");

const expectedGameAssets = new Map([
  [
    "tiny-town-1.1/tilemap_packed.png",
    {
      packageId: "kenney-tiny-town-1.1",
      version: "1.1",
      bytes: 5042,
      sha256: "3a54d99ecde790d4fdea207a3644cf130fc56fa838f1beb1507c185a95b8e902",
    },
  ],
  [
    "roguelike-characters-2.0/roguelikeChar_transparent.png",
    {
      packageId: "kenney-roguelike-characters-2.0",
      version: "2.0",
      bytes: 11137,
      sha256: "771d51ca84b2c5b412027ba80c6a6b8a98bb5a983b2c58ac4f0ccf08ae4d10f2",
    },
  ],
]);

let verifiedGameAssetCount = 0;
for (const assetPackage of gameManifest.packages) {
  assert.equal(assetPackage.creator, "Kenney");
  assert.equal(assetPackage.license.spdx_like_id, "CC0-1.0");
  assert.equal(assetPackage.license.commercial_use, true);
  assert.equal(assetPackage.license.redistribution, true);
  assert.equal(assetPackage.license.attribution_required, false);
  assert.match(assetPackage.license.url, /creativecommons\.org\/publicdomain\/zero\/1\.0/);
  assert.equal(assetPackage.runtime_files.length, 1, `${assetPackage.id} 应只提交一个运行时 PNG`);
  for (const record of assetPackage.runtime_files) {
    const expected = expectedGameAssets.get(record.path);
    assert.ok(expected, `出现未审计的游戏运行时资源：${record.path}`);
    assert.equal(assetPackage.id, expected.packageId);
    assert.equal(assetPackage.version, expected.version);
    const bytes = verifyRecordedAsset(
      path.join(here, "assets", "game", record.path),
      record,
      expected,
      `游戏 PNG ${record.path}`,
    );
    assert.deepEqual(Array.from(bytes.subarray(0, 8)), [137, 80, 78, 71, 13, 10, 26, 10]);
    verifiedGameAssetCount += 1;
  }
}
assert.equal(verifiedGameAssetCount, 2, "必须恰好验证两个游戏运行时 PNG");
for (const marker of [
  "Canvas 2D",
  "tilemap_packed.png",
  "roguelikeChar_transparent.png",
  "historical_evidence",
  "historical_reconstruction",
]) {
  assert.ok(source.gameProvenance.includes(marker), `游戏来源记录缺少：${marker}`);
}
for (const marker of ["CC0 1.0", "Tiny Town 1.1", "Roguelike Characters 2.0", "商业项目"]) {
  assert.ok(source.gameLicense.includes(marker), `游戏许可记录缺少：${marker}`);
}

const c01Expected = {
  "WZ-INPUT-01/WZ-C01-A": [1, 0, 0, 0, 0, 1],
  "WZ-INPUT-01/WZ-C01-B": [0, 1, 0, 0, 0, 1],
  "WZ-INPUT-02/WZ-C01-A": [1, 1, 1, 0, 0, 1],
  "WZ-INPUT-02/WZ-C01-B": [0, 1, 0, 0, 0, 1],
};

for (const inputId of Object.keys(model.INPUTS)) {
  for (const choiceId of Object.keys(model.C01_CHOICES)) {
    const state = model.applyC01(model.initialState(), inputId, choiceId);
    assert.deepEqual(model.stateToArray(state), c01Expected[`${inputId}/${choiceId}`]);
  }
}

for (const inputId of Object.keys(model.INPUTS)) {
  for (const c01ChoiceId of Object.keys(model.C01_CHOICES)) {
    for (const c02ChoiceId of Object.keys(model.C02_CHOICES)) {
      const run = model.computeRun(inputId, c01ChoiceId, c02ChoiceId);
      const afterC01 = model.stateToArray(run.afterC01);
      const immediate = model.stateToArray(run.immediateAfterC02);
      const closed = model.stateToArray(run.afterClose);

      assert.deepEqual(immediate.slice(0, 3), afterC01.slice(0, 3), "C02 改写了 C01 前三项");
      assert.deepEqual(closed.slice(0, 3), afterC01.slice(0, 3), "固定收束改写了 C01 前三项");
      assert.deepEqual(
        immediate.slice(3),
        c02ChoiceId === "WZ-C02-A" ? [1, 0, 0] : [0, 1, 1],
      );
      assert.deepEqual(closed.slice(3), [1, 1, 0]);
      assert.deepEqual(run.ruleTrace, ["WZ-R-C01-v1", "WZ-R-C02-v1", "WZ-R-CLOSE-v1"]);
    }
  }
}

const pathA = model.computeRun("WZ-INPUT-01", "WZ-C01-A", "WZ-C02-A");
assert.deepEqual(model.stateToArray(pathA.afterC01), [1, 0, 0, 0, 0, 1]);
assert.deepEqual(model.stateToArray(pathA.immediateAfterC02), [1, 0, 0, 1, 0, 0]);
assert.deepEqual(model.stateToArray(pathA.afterClose), [1, 0, 0, 1, 1, 0]);

const pathB = model.computeRun("WZ-INPUT-02", "WZ-C01-B", "WZ-C02-B");
assert.deepEqual(model.stateToArray(pathB.afterC01), [0, 1, 0, 0, 0, 1]);
assert.deepEqual(model.stateToArray(pathB.immediateAfterC02), [0, 1, 0, 0, 1, 1]);
assert.deepEqual(model.stateToArray(pathB.afterClose), [0, 1, 0, 1, 1, 0]);

assert.throws(() => model.applyC01(model.initialState(), "BAD-INPUT", "WZ-C01-A"));
assert.throws(() => model.applyC01(model.initialState(), "WZ-INPUT-01", "BAD-C01"));
assert.throws(() => model.applyC02(model.initialState(), "BAD-C02"));

assert.equal(eraMapData.MAP.id, "WZ-GEO-MAP-01");
assert.equal(eraMapData.MAP.chapterYear, 1298);
assert.equal(eraMapData.MAP.baseDatasetId, "WZ-GEO-CHINA-WGS84-01");
assert.equal(eraMapData.MAP.dataCrs, "EPSG:4326");
assert.equal(eraMapData.MAP.displayProjection, "WebMercator");
assert.equal(eraMapData.MAP.historicalReference.id, "WZ-MAP-YUAN-1294-01");
assert.equal(eraMapData.MAP.historicalReference.interactiveId, "WZ-MAP-YUAN-1294-INTERACTIVE-01");
assert.equal(eraMapData.MAP.historicalReference.path, "assets/maps/yuan-1294-administrative-map.svg");
assert.equal(eraMapData.MAP.historicalReference.modeId, "historical_illustration");
assert.equal(eraMapData.MAP.historicalReference.referenceYear, 1294);
assert.equal(eraMapData.MAP.historicalReference.chapterYear, 1298);
assert.equal(eraMapData.MAP.historicalReference.author, "DannamEmpire");
assert.equal(eraMapData.MAP.historicalReference.license, "CC BY 4.0");
assert.equal(eraMapData.MAP.historicalReference.georeferenced, false);
assert.equal(eraMapData.MAP.historicalReference.dataCrs, null);
assert.equal(eraMapData.MAP.historicalReference.historicalBoundaryGeometry, null);
assert.deepEqual(
  eraMapData.STAGES.map((stage) => stage.id),
  ["yuan", "jiangzhe", "ningguo", "jingde"],
  "元代地图必须保留四级定位 ID",
);
assert.deepEqual(
  eraMapData.STAGES.map((stage) => stage.label),
  ["元代天下", "江浙行省", "宁国路", "旌德县"],
  "元代地图必须保留四级中文定位",
);
assert.ok(eraMapData.STAGES.every((stage) => stage.zoom > 0));
assert.ok(eraMapData.STAGES.every((stage) => (
  Array.isArray(stage.center) &&
  stage.center.length === 2 &&
  stage.center[0] >= -180 && stage.center[0] <= 180 &&
  stage.center[1] >= -90 && stage.center[1] <= 90
)));
assert.equal(eraMapData.STAGES.at(-1).locationMode, "modern_reference_point");
assert.deepEqual(
  eraMapData.STAGES.map((stage) => stage.historyNodeId),
  [null, "WZ-HIST-NODE-JIANGZHE", "WZ-HIST-NODE-NINGGUO", "WZ-HIST-NODE-JINGDE"],
  "四级导航与三项史料关系节点映射不一致",
);
assert.deepEqual(
  eraMapData.DEFAULT_LAYERS,
  { graticule: true, rivers: true, modernProvinces: true, historicalRelations: true },
);
assert.equal(typeof eraMap.mount, "function", "地图必须导出 mount API");
for (const marker of [
  "focusStage",
  "project",
  "unproject",
  "drawLand",
  "drawRivers",
  "drawModernProvinces",
  "drawHistoricalRelations",
  "data-history-overlay",
  "data-history-list",
  "data-history-card",
  "data-map-mode",
  "historical_illustration",
  "data-historical-vector",
  "data-historical-vector-hotspot",
  "renderHistoricalVectorTransform",
  "zoomHistoricalVectorAt",
  "setMapMode",
  "onMapModeChanged",
  "onHistoricalIllustrationInteracted",
  "非 GIS｜无 CRS｜非精确边界",
  "DannamEmpire · 2025 · CC BY 4.0",
  'data-map-layer-toggle="historicalRelations"',
  "onHistoricalNodeViewed",
  "data-map-stage",
  "data-map-action=\"enter\"",
  "onReadyToEnter",
  "destroy",
]) {
  assert.ok(source.eraMap.includes(marker), `地图交互缺少：${marker}`);
}

const world = worldApi.WORLD;
assert.equal(world.cols, 40);
assert.equal(world.rows, 24);
assert.equal(world.collision.length, world.rows);
assert.ok(world.collision.every((row) => row.length === world.cols));
assert.deepEqual(
  world.triggers.map((trigger) => trigger.placeId),
  ["WZ-D-PLACE-01", "WZ-D-PLACE-02", "WZ-D-PLACE-03", "WZ-D-PLACE-04"],
  "可玩地点必须保留四个近距触发器",
);
assert.equal(typeof game2d.mount, "function", "Canvas 游戏必须导出 mount API");
for (const api of [
  "tileIsBlocked",
  "canOccupy",
  "attemptMove",
  "reachableTileKeys",
  "nearestTrigger",
  "applyVisit",
  "flattenAssetManifest",
]) {
  assert.equal(typeof game2d.testing[api], "function", `Canvas 测试 API 缺少：${api}`);
}
assert.equal(game2d.testing.tileIsBlocked(world, 18, 6), true, "河道碰撞失效");
assert.equal(game2d.testing.tileIsBlocked(world, 19, 10), false, "桥面应可通行");
const reachableTiles = game2d.testing.reachableTileKeys(world, world.start);
for (const trigger of world.triggers) {
  assert.ok(
    reachableTiles.has(game2d.testing.tileKey(trigger.tileX, trigger.tileY)),
    `${trigger.placeId} 无法从出生点抵达`,
  );
}
const firstTrigger = world.triggers[0];
assert.equal(
  game2d.testing.nearestTrigger(world, { x: firstTrigger.x, y: firstTrigger.y }).placeId,
  firstTrigger.placeId,
  "近距触发器识别失效",
);
const firstVisit = game2d.testing.applyVisit([], firstTrigger.placeId);
const repeatVisit = game2d.testing.applyVisit(firstVisit.visitedPlaceIds, firstTrigger.placeId);
assert.equal(firstVisit.firstVisit, true);
assert.equal(repeatVisit.firstVisit, false);
assert.equal(repeatVisit.count, 1, "重复触发不得增加线索");
for (const marker of [
  "attemptMove",
  "reachableTileKeys",
  "nearestTrigger",
  "applyVisit",
  "repeat interaction never increments count",
  "default runtime preloads the two governed CC0 atlases directly",
]) {
  assert.ok(source.game2dTest.includes(marker), `game-2d 专项测试缺少：${marker}`);
}

for (let step = 0; step <= 10; step += 1) {
  const id = `P${String(step).padStart(2, "0")}`;
  assert.ok(combined.includes(id), `缺少 ${id}`);
}

for (const label of [
  "A｜固定史实",
  "B｜史实约束",
  "C｜假设推演·非史实记载",
  "D｜抽象表现·非复原",
  "D｜AI 生成叙事背景·非史实复原",
  "地理基底｜真实 WGS84 矢量",
  "真实经纬度地图",
  "WGS84 / EPSG:4326",
  "Web Mercator",
  "现代省界参照",
  "元代史料关系节点",
  "A/B｜元代行政关系",
  "非边界/路线",
  "元代地图",
  "1294 开放矢量·非 GIS",
  "非 GIS｜无 CRS｜非精确边界",
  "历史绘图不是精确疆界",
  "未绘制元代边界",
  "可玩地点切片",
  "D 层可玩抽象",
  "不是史实证据",
  "G3-P 测试中",
  "尚未完成双人复算与五人测试",
  "verdict: pending",
]) {
  assert.ok(combined.includes(label), `缺少固定标识：${label}`);
}

for (const field of [
  "input_locked_before_choice",
  "disclaimer_render_events",
  "choice_ids",
  "state_before_and_after",
  "rule_trace",
  "fixed_a_snapshot_sha256",
  "understanding_check",
  "pending_external_tests",
  "visual_assets",
  "historical_relation_layer_id",
  "viewed_history_node_ids",
  "viewed_history_relation_ids",
  "history_source_ids",
  "relation_semantics",
  "historical_interactive_asset_id",
  "display_mode_ids",
  "viewed_mode_ids",
  "mode_switch_count",
  "historical_illustration_interacted",
  "historical_reference_georeferenced",
  "place_exploration",
  "exploration_version",
  "constraint_refs",
  "alters_fixed_history",
  "alters_scenario_input",
  "alters_ruleset",
]) {
  assert.ok(source.app.includes(field), `匿名记录缺少字段：${field}`);
}

assert.match(source.html, /<html lang="zh-CN">/);
assert.match(source.html, /<meta charset="utf-8">/);
assert.match(source.html, /name="viewport"/);
assert.match(source.html, /<link rel="stylesheet" href="game\/era-map\.css">/);
assert.match(source.html, /<link rel="stylesheet" href="game\/game-2d\.css">/);
assert.match(source.html, /<script src="model\.js" defer><\/script>/);
assert.match(source.html, /<script src="assets\/maps\/china-geography-wgs84\.js" defer><\/script>/);
assert.match(source.html, /<script src="assets\/maps\/yuan-admin-relations-1298\.js" defer><\/script>/);
assert.match(source.html, /<script src="assets\/maps\/yuan-1294-interactive-vector\.js" defer><\/script>/);
assert.match(source.html, /<script src="game\/era-map-data\.js" defer><\/script>/);
assert.match(source.html, /<script src="game\/era-map\.js" defer><\/script>/);
assert.match(source.html, /<script src="game\/world-data\.js" defer><\/script>/);
assert.match(source.html, /<script src="game\/game-2d\.js" defer><\/script>/);
assert.match(source.html, /<script src="app\.js" defer><\/script>/);
const expectedScriptOrder = [
  'src="model.js"',
  'src="assets/maps/china-geography-wgs84.js"',
  'src="assets/maps/yuan-admin-relations-1298.js"',
  'src="assets/maps/yuan-1294-interactive-vector.js"',
  'src="game/era-map-data.js"',
  'src="game/era-map.js"',
  'src="game/world-data.js"',
  'src="game/game-2d.js"',
  'src="app.js"',
];
let previousScriptIndex = -1;
for (const scriptMarker of expectedScriptOrder) {
  const scriptIndex = source.html.indexOf(scriptMarker);
  assert.ok(scriptIndex > previousScriptIndex, `脚本顺序错误或缺少：${scriptMarker}`);
  previousScriptIndex = scriptIndex;
}
assert.match(source.css, /screen\[data-step="P00"\]/);
assert.match(source.css, /wz-d-archive-workbench-hero-v01\.png/);
assert.match(source.eraMapCss, /\.geo-map__viewport/);
assert.match(source.game2dCss, /\.town-game__canvas/);
assert.match(source.app, /window\.ShanheEraMap\.mount/);
assert.match(source.app, /window\.ShanheTownGame\.mount/);
assert.match(source.eraMap, /<canvas data-map-canvas\b/, "真实地图主视口必须由 Canvas 渲染");
assert.doesNotMatch(source.eraMap, /<img[^>]+data-map-canvas\b/i, "真实地图主视口不得退化为图片");
assert.match(source.eraMap, /data-map-mode="geographic"[^>]+aria-pressed="true"/, "缺少默认真实地理模式");
assert.match(source.eraMap, /data-map-mode="historical_illustration"[^>]+aria-pressed="false"/, "缺少独立元代历史绘图模式");
assert.match(source.eraMap, /data-historical-vector/, "历史绘图模式缺少内联矢量容器");
assert.match(source.eraMap, /historicalVectorHost\.innerHTML = historicalVector\.svgMarkup/, "历史绘图未使用审计后的 SVG 路径");
assert.match(source.eraMap, /data-historical-vector-hotspot/, "历史绘图缺少江浙关系热点");
assert.match(source.eraMap, /data-historical-only hidden/, "历史绘图边界说明必须独立于真实地理图层");
assert.doesNotMatch(source.eraMap, /<img[^>]+(?:historical|yuan-1294)/i, "交互历史绘图不得退化为 img 缩放");
assert.match(source.eraMap, /1294 元代历史参考矢量绘图；非 GIS、无坐标系/);
assert.match(source.eraMap, /非 GIS｜无 CRS｜非精确边界/);
assert.match(source.eraMap, /DannamEmpire · 2025 · CC BY 4\.0/);
assert.match(source.eraMap, /作者及 Wikimedia Commons 不为本项目背书/);
assert.doesNotMatch(source.app, /<img[^>]+(?:era-map|data-map-viewport)/i, "P00 主地图不得由 app.js 直接输出图片");
assert.match(source.eraMap, /data-map-layer-toggle="historicalRelations"/, "地图缺少元代关系图层开关");
assert.match(source.eraMap, /data-history-overlay[^>]*aria-label="元代史料关系节点"/, "地图缺少可访问的史料节点覆盖层");
assert.match(source.eraMap, /data-history-node=/, "地图缺少可点击史料节点");
assert.match(source.eraMap, /data-history-list/, "地图缺少键盘可访问的史料节点列表");
assert.match(source.eraMap, /data-history-card aria-live="polite"/, "地图缺少史料关系卡片或礼貌播报");
assert.match(source.eraMap, /史料所载｜/, "史料关系卡片缺少来源性质标识");
assert.match(source.eraMap, /<dt>现代锚点<\/dt>/, "史料关系卡片缺少现代锚点");
assert.match(source.eraMap, /<dt>坐标边界<\/dt>/, "史料关系卡片缺少历史坐标边界");
assert.match(source.eraMapCss, /\.geo-map__history-node/);
assert.match(source.eraMapCss, /\.geo-map__history-card/);
assert.match(source.app, /onHistoricalNodeViewed:\s*function \(payload\)/, "应用未接收史料节点查看回调");
const historyCallbackStart = source.app.indexOf("onHistoricalNodeViewed: function (payload)");
const historyCallbackEnd = source.app.indexOf("onReadyToEnter: function", historyCallbackStart);
assert.ok(historyCallbackStart >= 0 && historyCallbackEnd > historyCallbackStart, "无法定位史料节点回调边界");
const historyCallback = source.app.slice(historyCallbackStart, historyCallbackEnd);
for (const marker of [
  "historicalRelationExploration",
  "viewedNodeIds",
  "viewedRelationIds",
  "sourceIds",
  'recordEvent("historical_relation_viewed"',
  'historical_coordinate_claim: false',
  'gate_effect: "none"',
]) {
  assert.ok(historyCallback.includes(marker), `史料节点回调缺少：${marker}`);
}
for (const forbiddenMutation of [
  "session.states",
  "session.ruleTrace",
  "session.inputId",
  "session.choiceC01",
  "session.choiceC02",
  "model.applyC01",
  "model.applyC02",
  "model.closeRemainingStep",
]) {
  assert.ok(!historyCallback.includes(forbiddenMutation), `史料节点查看不得修改规则态：${forbiddenMutation}`);
}
const mapModeCallbackStart = source.app.indexOf("onMapModeChanged: function (payload)");
const mapModeCallbackEnd = source.app.indexOf("onHistoricalNodeViewed: function", mapModeCallbackStart);
assert.ok(mapModeCallbackStart >= 0 && mapModeCallbackEnd > mapModeCallbackStart, "无法定位地图模式回调边界");
const mapModeCallbacks = source.app.slice(mapModeCallbackStart, mapModeCallbackEnd);
for (const marker of [
  "eraMapExperience",
  "viewedModeIds",
  "modeSwitchCount",
  "historicalIllustrationInteracted",
  'recordEvent("era_map_mode_changed"',
  'recordEvent("historical_illustration_interacted"',
  'historical_boundary_geometry: null',
  'gate_effect: "none"',
]) {
  assert.ok(mapModeCallbacks.includes(marker), `地图模式回调缺少：${marker}`);
}
for (const forbiddenMutation of [
  "session.states",
  "session.ruleTrace",
  "session.inputId",
  "session.choiceC01",
  "session.choiceC02",
  "model.applyC01",
  "model.applyC02",
  "model.closeRemainingStep",
]) {
  assert.ok(!mapModeCallbacks.includes(forbiddenMutation), `地图模式不得修改规则态：${forbiddenMutation}`);
}
assert.ok(!source.model.includes("WZ-HIST-NODE-"), "史料地图节点不得进入 C 层规则模型");
const eraMapExportStart = source.app.indexOf("era_map: {");
const eraMapExportEnd = source.app.indexOf("place_exploration: {", eraMapExportStart);
assert.ok(eraMapExportStart >= 0 && eraMapExportEnd > eraMapExportStart, "无法定位匿名记录地图字段");
const eraMapExport = source.app.slice(eraMapExportStart, eraMapExportEnd);
for (const marker of [
  'historical_relation_layer_id: "WZ-HIST-YUAN-1298-REL-01"',
  'historical_interactive_asset_id: "WZ-MAP-YUAN-1294-INTERACTIVE-01"',
  'display_mode_ids: ["geographic", "historical_illustration"]',
  "viewed_mode_ids",
  "mode_switch_count",
  "historical_illustration_interacted",
  "historical_reference_georeferenced: false",
  "historical_reference_data_crs: null",
  'relation_semantics: "administrative_relation_not_boundary_route_or_distance"',
  "viewed_history_node_ids",
  "viewed_history_relation_ids",
  "history_source_ids",
  'gate_effect: "none"',
  "alters_fixed_history: false",
  "alters_scenario_input: false",
  "alters_ruleset: false",
]) {
  assert.ok(eraMapExport.includes(marker), `匿名地图记录缺少边界字段：${marker}`);
}
assert.ok(source.app.includes(historyRecord.sha256), "匿名资产记录缺少元代关系数据 SHA-256");
assert.ok(source.app.includes(interactiveMapRecord.sha256), "匿名资产记录缺少交互历史矢量 SHA-256");
assert.match(source.app, /const PLACE_TABLEAU = \[/);
assert.match(source.app, /PLACE_TABLEAU\.map\(placeNode\)/);
assert.match(source.app, /Object\.keys\(PLACE_BY_ACTION\)/);
const configuredPlaceIds = Array.from(
  source.app.matchAll(/placeId: "(WZ-D-PLACE-\d{2})"/g),
  (match) => match[1],
);
const configuredClueIds = Array.from(
  source.app.matchAll(/clueId: "(WZ-D-CLUE-\d{2})"/g),
  (match) => match[1],
);
assert.deepEqual(configuredPlaceIds, ["WZ-D-PLACE-01", "WZ-D-PLACE-02", "WZ-D-PLACE-03", "WZ-D-PLACE-04"]);
assert.deepEqual(configuredClueIds, ["WZ-D-CLUE-01", "WZ-D-CLUE-02", "WZ-D-CLUE-03", "WZ-D-CLUE-04"]);
assert.equal(new Set(configuredPlaceIds).size, 4, "地点 ID 必须唯一");
assert.equal(new Set(configuredClueIds).size, 4, "线索 ID 必须唯一");
for (let index = 1; index <= 4; index += 1) {
  const suffix = String(index).padStart(2, "0");
  assert.ok(source.app.includes(`WZ-D-PLACE-${suffix}`), `缺少地点 ID：WZ-D-PLACE-${suffix}`);
  assert.ok(source.app.includes(`WZ-D-CLUE-${suffix}`), `缺少线索 ID：WZ-D-CLUE-${suffix}`);
}
for (const mapClass of ["workshop", "market", "wharf", "homes"]) {
  assert.ok(source.app.includes(`mapClass: "${mapClass}"`), `地点清单缺少 mapClass：${mapClass}`);
  assert.match(source.css, new RegExp(`\\.place-node--${mapClass}\\b`));
}
assert.match(source.app, /constraintRefs: \["WZ-B01", "WZ-B04"\]/);
assert.match(source.app, /constraintRefs: \["WZ-B05"\]/);
assert.match(source.app, /constraintRefs: \["WZ-B01"\]/);
for (const marker of [
  'layer: "D"',
  'boundary_layer: "B"',
  'evidence_claim: false',
  'gate_effect: "none"',
  'a_layer_effect: "none"',
  'ruleset_effect: "none"',
]) {
  assert.ok(source.app.includes(marker), `地点探索缺少边界字段：${marker}`);
}
assert.ok(!source.model.includes("WZ-D-PLACE-"), "地点探索不得进入规则模型");
assert.ok(!source.model.includes("WZ-D-CLUE-"), "抽象线索不得进入规则模型");
assert.ok(!source.app.includes('recordEvent("place_reopened"'), "重复打开地点不得扩大匿名事件记录");
const explorationHandler = source.app.slice(
  source.app.indexOf("Object.keys(PLACE_BY_ACTION)"),
  source.app.indexOf("const start =", source.app.indexOf("Object.keys(PLACE_BY_ACTION)")),
);
for (const forbiddenMutation of [
  "session.states",
  "session.ruleTrace",
  "session.inputId",
  "session.choiceC01",
  "session.choiceC02",
  "model.applyC01",
  "model.applyC02",
  "model.closeRemainingStep",
]) {
  assert.ok(!explorationHandler.includes(forbiddenMutation), `地点探索不得修改规则态：${forbiddenMutation}`);
}
assert.ok(!source.app.includes('place-tableau__map" aria-hidden="true"'), "地点按钮不得放在 aria-hidden 容器中");
assert.ok(!/animationend|transitionend/.test(source.app), "业务结算不得依赖动画结束事件");
assert.match(source.css, /prefers-reduced-motion:\s*reduce/);

const forbiddenPatterns = [
  /\bfetch\s*\(/,
  /XMLHttpRequest/,
  /WebSocket/,
  /EventSource/,
  /sendBeacon/,
  /localStorage/,
  /sessionStorage/,
  /indexedDB/,
  /serviceWorker/,
  /type=["']module["']/i,
  /\bimport\s*\(/,
];

const runtimeSource = [
  source.html,
  source.css,
  source.eraMapCss,
  source.game2dCss,
  source.model,
  source.geoData,
  source.historyData,
  source.historicalVector,
  source.eraMapData,
  source.eraMap,
  source.worldData,
  source.game2d,
  source.app,
].join("\n");
for (const pattern of forbiddenPatterns) {
  assert.ok(!pattern.test(runtimeSource), `发现禁止的外部或持久化能力：${pattern}`);
}
const runtimeSourceWithoutEmbeddedProvenance = [
  source.html,
  source.css,
  source.eraMapCss,
  source.game2dCss,
  source.model,
  source.eraMapData,
  source.eraMap,
  source.worldData,
  source.game2d,
  source.app,
].join("\n");
assert.ok(!/https?:\/\//i.test(runtimeSourceWithoutEmbeddedProvenance), "运行界面源码不得请求或链接外部资源");
assert.deepEqual(
  Array.from(source.historicalVector.matchAll(/https?:\/\/[^"\\]+/g), (match) => match[0]),
  ["http://www.w3.org/2000/svg"],
  "交互历史矢量只能保留 SVG 命名空间，不得包含运行时外链",
);
assert.deepEqual(
  Array.from(source.geoData.matchAll(/https?:\/\/[^"\\]+/g), (match) => match[0]),
  ["https://www.naturalearthdata.com/", "https://www.wikidata.org/wiki/Q1198008"],
  "地理数据只能内嵌已审计来源 URL，不得包含运行时外链",
);
assert.deepEqual(
  Array.from(source.historyData.matchAll(/https?:\/\/[^"\\]+/g), (match) => match[0]),
  [historyData.source.url],
  "元代关系数据只能内嵌已审计的《元史》来源 URL，不得包含运行时外链",
);
assert.ok(!runtimeSource.includes("�"), "运行源码含 UTF-8 替换字符");

const linkPattern = /(?:src|href)="([^"]+)"/g;
for (const match of source.html.matchAll(linkPattern)) {
  const target = match[1];
  if (target.startsWith("#")) {
    continue;
  }
  const resolved = path.resolve(here, decodeURIComponent(target));
  assert.ok(fs.existsSync(resolved), `相对资源不存在：${target}`);
}

for (const stylesheetName of ["css", "eraMapCss", "game2dCss"]) {
  const stylesheet = source[stylesheetName];
  const stylesheetDirectory = path.dirname(files[stylesheetName]);
  for (const match of stylesheet.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    const target = match[1];
    if (target.startsWith("data:")) {
      continue;
    }
    const resolved = path.resolve(stylesheetDirectory, decodeURIComponent(target));
    assert.ok(fs.existsSync(resolved), `CSS 相对资源不存在：${target}`);
  }
}

console.log("规则矩阵：8/8 组合通过");
console.log("必测路径：P-A、P-B 通过");
console.log("固定史实：A 快照 SHA-256 通过");
console.log("静态边界：P00–P10、四层标签、匿名记录与相对资源通过");
console.log("真实地图：WGS84 坐标、Web Mercator 往返、32 省/149 河流与 Canvas 主视口通过");
console.log("元代关系：3 节点/2 关系、《元史》来源、现代锚点与无边界语义通过");
console.log("元代绘图：CC BY 4.0 原图、白名单交互矢量与双模式边界通过");
console.log("游戏资源：2/2 CC0 PNG、许可清单与哈希通过");
console.log("地点探索：Canvas 移动/碰撞、4/4 近距触发与规则隔离通过");
console.log("网络/依赖：未发现外链、网络 API、持久化存储或模块依赖");
