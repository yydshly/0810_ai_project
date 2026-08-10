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
      path: "assets/maps/yuan-1294-administrative-map.svg",
      label: "1294 元代行政区划参考绘图",
      georeferenced: false,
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
    }),
    Object.freeze({
      id: "jiangzhe",
      label: "江浙行省",
      detail: "历史行政关系；不绘伪精确边界",
      center: Object.freeze([119.0, 29.3]),
      zoom: 4.8,
      locationMode: "historical_relation",
    }),
    Object.freeze({
      id: "ningguo",
      label: "宁国路",
      detail: "皖南现代地理参照",
      center: Object.freeze([118.75, 30.75]),
      zoom: 6.75,
      locationMode: "modern_geographic_context",
    }),
    Object.freeze({
      id: "jingde",
      label: "旌德县",
      detail: "现代旌德代表点；非 1298 县治坐标",
      center: Object.freeze([118.53795, 30.2928]),
      zoom: 8.2,
      locationMode: "modern_reference_point",
    }),
  ]);

  const DEFAULT_LAYERS = Object.freeze({
    graticule: true,
    rivers: true,
    modernProvinces: true,
  });

  return Object.freeze({ MAP: MAP, STAGES: STAGES, DEFAULT_LAYERS: DEFAULT_LAYERS });
});
