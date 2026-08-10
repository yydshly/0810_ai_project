(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ShanheEraMapData = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MAP = Object.freeze({
    id: "WZ-GEO-MAP-01",
    title: "《字在轮上》真实经纬度地图",
    chapterYear: 1298,
    baseDatasetId: "WZ-GEO-CHINA-WGS84-01",
    dataCrs: "EPSG:4326",
    displayProjection: "WebMercator",
    provenancePath: "assets/maps/PROVENANCE.md",
    historicalReference: Object.freeze({
      id: "WZ-MAP-YUAN-1294-01",
      interactiveId: "WZ-MAP-YUAN-1294-INTERACTIVE-01",
      path: "assets/maps/yuan-1294-administrative-map.svg",
      label: "1294 元代行政区划参考绘图",
      modeId: "historical_illustration",
      referenceYear: 1294,
      chapterYear: 1298,
      author: "DannamEmpire",
      authoredYear: 2025,
      license: "CC BY 4.0",
      licenseDocumentPath: "assets/maps/PROVENANCE.md",
      georeferenced: false,
      dataCrs: null,
      historicalBoundaryGeometry: null,
    }),
  });

  const STAGES = Object.freeze([
    Object.freeze({
      id: "yuan",
      label: "元代天下",
      detail: "真实经纬度基底；元代疆界待证",
      center: Object.freeze([105.0, 35.0]),
      zoom: 3.15,
      locationMode: "historical_relation",
      historyNodeId: null,
    }),
    Object.freeze({
      id: "jiangzhe",
      label: "江浙行省",
      detail: "《元史》关系；现代杭州锚点",
      center: Object.freeze([120.1675, 30.25]),
      zoom: 5.6,
      locationMode: "modern_geographic_anchor",
      historyNodeId: "WZ-HIST-NODE-JIANGZHE",
    }),
    Object.freeze({
      id: "ningguo",
      label: "宁国路",
      detail: "《元史》关系；现代宣城锚点",
      center: Object.freeze([118.75178, 30.94751]),
      zoom: 6.75,
      locationMode: "modern_geographic_anchor",
      historyNodeId: "WZ-HIST-NODE-NINGGUO",
    }),
    Object.freeze({
      id: "jingde",
      label: "旌德县",
      detail: "现代旌德代表点；非 1298 县治坐标",
      center: Object.freeze([118.53795, 30.2928]),
      zoom: 8.2,
      locationMode: "modern_reference_point",
      historyNodeId: "WZ-HIST-NODE-JINGDE",
    }),
  ]);

  const DEFAULT_LAYERS = Object.freeze({
    graticule: true,
    rivers: true,
    modernProvinces: true,
    historicalRelations: true,
  });

  return Object.freeze({ MAP: MAP, STAGES: STAGES, DEFAULT_LAYERS: DEFAULT_LAYERS });
});
