(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ShanheEraMapData = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MAP = Object.freeze({
    id: "WZ-MAP-YUAN-1294-01",
    title: "1294 元代行政区划参考图",
    chapterYear: 1298,
    path: "assets/maps/yuan-1294-administrative-map.svg",
    license: "CC BY 4.0",
    provenancePath: "assets/maps/PROVENANCE.md",
  });

  const STAGES = Object.freeze([
    Object.freeze({ id: "yuan", label: "元代天下", detail: "1294 行政区划参考", scale: 1, x: 0.5, y: 0.5 }),
    Object.freeze({ id: "jiangzhe", label: "江浙行省", detail: "章节所属区域", scale: 1.8, x: 0.74, y: 0.66 }),
    Object.freeze({ id: "ningguo", label: "宁国路", detail: "旌德县上级区划", scale: 2.8, x: 0.73, y: 0.63 }),
    Object.freeze({ id: "jingde", label: "旌德县", detail: "1298 章节地点", scale: 4, x: 0.735, y: 0.64 }),
  ]);

  return Object.freeze({ MAP: MAP, STAGES: STAGES });
});
