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

const source = Object.fromEntries(
  Object.entries(files).map(([name, file]) => [name, fs.readFileSync(file, "utf8")]),
);
const combined = Object.values(source).join("\n");

new vm.Script(source.model, { filename: "model.js" });
new vm.Script(source.app, { filename: "app.js" });
new vm.Script(source.eraMapData, { filename: "game/era-map-data.js" });
new vm.Script(source.eraMap, { filename: "game/era-map.js" });
new vm.Script(source.worldData, { filename: "game/world-data.js" });
new vm.Script(source.game2d, { filename: "game/game-2d.js" });

const eraMapData = require(files.eraMapData);
const eraMap = require(files.eraMap);
const worldApi = require(files.worldData);
const game2d = require(files.game2d);

assert.equal(model.VERSIONS.paperPrototype, "WZ-PAPER-0.1");
assert.equal(model.VERSIONS.prototype, "WZ-WEB-0.3");
assert.equal(model.VERSIONS.visualExperience, "WZ-VISUAL-0.3");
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
assert.equal(mapManifest.assets.length, 1, "地图清单应只包含一个运行时底图");
const mapRecord = mapManifest.assets[0];
assert.equal(mapRecord.asset_id, "WZ-MAP-YUAN-1294-01");
assert.equal(mapRecord.path, "yuan-1294-administrative-map.svg");
assert.equal(mapRecord.license, "CC BY 4.0");
assert.equal(mapRecord.commercial_redistribution, true);
assert.equal(mapRecord.modification, true);
assert.match(mapRecord.license_url, /creativecommons\.org\/licenses\/by\/4\.0/);
assert.equal(mapRecord.truth_layer, "B reference map with D navigation overlay");
const mapAsset = path.join(here, "assets", "maps", mapRecord.path);
const mapBytes = verifyRecordedAsset(
  mapAsset,
  mapRecord,
  {
    bytes: 1120146,
    sha256: "ae8f141774024bdc2f4319f2dc11a8fc7ec4309b2cec30a17828a02f335b77c3",
  },
  "元代地图 SVG",
);
const mapSvg = mapBytes.toString("utf8");
assert.match(mapSvg, /<svg\b/i, "地图文件不是 SVG");
assert.doesNotMatch(mapSvg, /<script\b|javascript:/i, "地图 SVG 含可执行脚本");
for (const marker of [
  mapRecord.asset_id,
  "CC BY 4.0",
  mapRecord.sha256,
  "1,120,146 bytes",
  "1294 元代行政区划参考图",
  "不等于 1298 年精确疆界",
]) {
  assert.ok(source.mapProvenance.includes(marker), `地图来源记录缺少：${marker}`);
}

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

assert.equal(eraMapData.MAP.id, "WZ-MAP-YUAN-1294-01");
assert.equal(eraMapData.MAP.chapterYear, 1298);
assert.equal(eraMapData.MAP.path, "assets/maps/yuan-1294-administrative-map.svg");
assert.equal(eraMapData.MAP.license, "CC BY 4.0");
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
assert.ok(eraMapData.STAGES.every((stage) => stage.scale > 0));
assert.equal(typeof eraMap.mount, "function", "地图必须导出 mount API");
for (const marker of [
  "focusStage",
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
  "B｜1294 元代行政区划参考图",
  "D｜章节定位叠层·非历史坐标",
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
assert.match(source.html, /<script src="game\/era-map-data\.js" defer><\/script>/);
assert.match(source.html, /<script src="game\/era-map\.js" defer><\/script>/);
assert.match(source.html, /<script src="game\/world-data\.js" defer><\/script>/);
assert.match(source.html, /<script src="game\/game-2d\.js" defer><\/script>/);
assert.match(source.html, /<script src="app\.js" defer><\/script>/);
const expectedScriptOrder = [
  'src="model.js"',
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
assert.match(source.eraMapCss, /\.era-map__viewport/);
assert.match(source.game2dCss, /\.town-game__canvas/);
assert.match(source.app, /window\.ShanheEraMap\.mount/);
assert.match(source.app, /window\.ShanheTownGame\.mount/);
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
  /https?:\/\//i,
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
  source.eraMapData,
  source.eraMap,
  source.worldData,
  source.game2d,
  source.app,
].join("\n");
for (const pattern of forbiddenPatterns) {
  assert.ok(!pattern.test(runtimeSource), `发现禁止的外部或持久化能力：${pattern}`);
}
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
console.log("时代地图：元代四级定位、CC BY 4.0 来源记录与 SVG 哈希通过");
console.log("游戏资源：2/2 CC0 PNG、许可清单与哈希通过");
console.log("地点探索：Canvas 移动/碰撞、4/4 近距触发与规则隔离通过");
console.log("网络/依赖：未发现外链、网络 API、持久化存储或模块依赖");
