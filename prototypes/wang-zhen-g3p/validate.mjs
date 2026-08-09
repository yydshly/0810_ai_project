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
  readme: path.join(here, "README.md"),
};

const source = Object.fromEntries(
  Object.entries(files).map(([name, file]) => [name, fs.readFileSync(file, "utf8")]),
);
const combined = Object.values(source).join("\n");

new vm.Script(source.model, { filename: "model.js" });
new vm.Script(source.app, { filename: "app.js" });

assert.equal(model.VERSIONS.paperPrototype, "WZ-PAPER-0.1");
assert.equal(model.VERSIONS.truthModel, "SHZ-TRUTH-0.1");
assert.equal(model.VERSIONS.evidencePack, "WZ-G2E-0.1");
assert.equal(model.VERSIONS.ruleset, "WZ-RULESET-0.1");

const snapshotHash = crypto.createHash("sha256").update(model.A_SNAPSHOT.canonical, "utf8").digest("hex");
assert.equal(snapshotHash, model.A_SNAPSHOT.sha256, "A 快照 SHA-256 不一致");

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

for (let step = 0; step <= 10; step += 1) {
  const id = `P${String(step).padStart(2, "0")}`;
  assert.ok(combined.includes(id), `缺少 ${id}`);
}

for (const label of [
  "A｜固定史实",
  "B｜史实约束",
  "C｜假设推演·非史实记载",
  "D｜抽象表现·非复原",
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
]) {
  assert.ok(source.app.includes(field), `匿名记录缺少字段：${field}`);
}

assert.match(source.html, /<html lang="zh-CN">/);
assert.match(source.html, /<meta charset="utf-8">/);
assert.match(source.html, /name="viewport"/);
assert.match(source.html, /<script src="model\.js" defer><\/script>/);
assert.match(source.html, /<script src="app\.js" defer><\/script>/);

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

const runtimeSource = [source.html, source.css, source.model, source.app].join("\n");
for (const pattern of forbiddenPatterns) {
  assert.ok(!pattern.test(runtimeSource), `发现禁止的外部或持久化能力：${pattern}`);
}

const linkPattern = /(?:src|href)="([^"]+)"/g;
for (const match of source.html.matchAll(linkPattern)) {
  const target = match[1];
  if (target.startsWith("#")) {
    continue;
  }
  const resolved = path.resolve(here, decodeURIComponent(target));
  assert.ok(fs.existsSync(resolved), `相对资源不存在：${target}`);
}

console.log("规则矩阵：8/8 组合通过");
console.log("必测路径：P-A、P-B 通过");
console.log("固定史实：A 快照 SHA-256 通过");
console.log("静态边界：P00–P10、四层标签、匿名记录与相对资源通过");
console.log("网络/依赖：未发现外链、网络 API、持久化存储或模块依赖");
