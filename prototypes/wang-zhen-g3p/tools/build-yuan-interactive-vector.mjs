import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const prototypeRoot = path.resolve(here, "..");
const sourcePath = path.join(prototypeRoot, "assets", "maps", "yuan-1294-administrative-map.svg");
const outputPath = path.join(prototypeRoot, "assets", "maps", "yuan-1294-interactive-vector.js");
const expectedSourceSha256 = "ae8f141774024bdc2f4319f2dc11a8fc7ec4309b2cec30a17828a02f335b77c3";

const source = fs.readFileSync(sourcePath, "utf8");
const sourceSha256 = crypto.createHash("sha256").update(Buffer.from(source, "utf8")).digest("hex");
assert.equal(sourceSha256, expectedSourceSha256, "1294 SVG changed; run a new license and security review first");

const forbiddenPatterns = [
  /<!DOCTYPE/i,
  /<!ENTITY/i,
  /<script\b/i,
  /<foreignObject\b/i,
  /<image\b/i,
  /<use\b/i,
  /<style\b/i,
  /\son[a-z]+\s*=/i,
  /javascript:/i,
  /data:/i,
  /(?:xlink:)?href\s*=/i,
  /url\((?!#clip0\))/i,
];
for (const pattern of forbiddenPatterns) {
  assert.ok(!pattern.test(source), `1294 SVG contains a forbidden construct: ${pattern}`);
}

const allowedElements = new Set(["svg", "defs", "clippath", "rect", "g", "path", "text"]);
const elementNames = Array.from(source.matchAll(/<\/?([A-Za-z][\w:-]*)\b/g), (match) => match[1].toLowerCase());
for (const elementName of elementNames) {
  assert.ok(allowedElements.has(elementName), `1294 SVG contains an unreviewed element: ${elementName}`);
}
assert.equal((source.match(/<path\b/g) || []).length, 23, "1294 SVG path count changed");
assert.equal((source.match(/<text\b/g) || []).length, 17, "1294 SVG text count changed");

let sanitized = source
  .replace(/\sxmlns:xlink="[^"]*"/, "")
  .replace(/id="clip0"/g, 'id="wz-yuan-1294-clip0"')
  .replace(/url\(#clip0\)/g, "url(#wz-yuan-1294-clip0)")
  .replace(/^<svg\s+([^>]+)>/, function (_match, attributes) {
    const retained = attributes
      .replace(/\s(?:width|height|overflow)="[^"]*"/g, "")
      .trim();
    return '<svg ' + retained + ' viewBox="0 0 928 720" preserveAspectRatio="xMidYMid meet" role="presentation" aria-hidden="true" focusable="false" data-derived-asset="WZ-MAP-YUAN-1294-INTERACTIVE-01">';
  });

assert.match(sanitized, /viewBox="0 0 928 720"/);
assert.match(sanitized, /id="wz-yuan-1294-clip0"/);
assert.ok(!sanitized.includes('id="clip0"'));

const payload = [
  "(function (root) {",
  '  "use strict";',
  "  root.ShanheYuan1294Vector = Object.freeze({",
  '    id: "WZ-MAP-YUAN-1294-INTERACTIVE-01",',
  '    parentId: "WZ-MAP-YUAN-1294-01",',
  `    parentSha256: "${expectedSourceSha256}",`,
  "    referenceYear: 1294,",
  "    chapterYear: 1298,",
  '    author: "DannamEmpire",',
  '    license: "CC BY 4.0",',
  "    georeferenced: false,",
  "    dataCrs: null,",
  "    historicalBoundaryGeometry: null,",
  '    changeStatement: "Sanitized inline vector, prefixed clip id, added viewBox and interactive project overlays; source geometry and labels retained.",',
  `    svgMarkup: ${JSON.stringify(sanitized)},`,
  "  });",
  "})(typeof globalThis !== \"undefined\" ? globalThis : this);",
  "",
].join("\n");

fs.writeFileSync(outputPath, payload, "utf8");
const outputBytes = fs.readFileSync(outputPath);
console.log(`generated ${path.relative(prototypeRoot, outputPath)} (${outputBytes.length} bytes)`);
console.log(`sha256 ${crypto.createHash("sha256").update(outputBytes).digest("hex")}`);
