(function (root, factory) {
  "use strict";
  const metadata = root.ShanheEraMapData || (typeof require === "function" ? require("./era-map-data.js") : null);
  const geodata = root.ShanheGeoData || null;
  const historyData = root.ShanheYuanAdminRelations || null;
  const historicalVector = root.ShanheYuan1294Vector || null;
  const api = factory(root, metadata, geodata, historyData, historicalVector);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ShanheEraMap = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root, metadata, geodata, historyData, historicalVector) {
  "use strict";

  if (!metadata || !metadata.MAP || !metadata.STAGES) {
    throw new Error("ShanheEraMap requires era-map-data.js.");
  }

  const EARTH_CIRCUMFERENCE_METERS = 40075016.686;
  const TILE_SIZE = 256;
  const MAX_LATITUDE = 85.05112878;

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function longitudeToWorld(longitude) {
    return (longitude + 180) / 360;
  }

  function latitudeToWorld(latitude) {
    const bounded = clamp(latitude, -MAX_LATITUDE, MAX_LATITUDE);
    const radians = (bounded * Math.PI) / 180;
    return (1 - Math.log(Math.tan(radians) + 1 / Math.cos(radians)) / Math.PI) / 2;
  }

  function worldToLongitude(value) {
    return value * 360 - 180;
  }

  function worldToLatitude(value) {
    const radians = Math.atan(Math.sinh(Math.PI * (1 - 2 * value)));
    return (radians * 180) / Math.PI;
  }

  function formatCoordinate(longitude, latitude) {
    const eastWest = longitude >= 0 ? "东经" : "西经";
    const northSouth = latitude >= 0 ? "北纬" : "南纬";
    return eastWest + " " + Math.abs(longitude).toFixed(4) + "° · " + northSouth + " " + Math.abs(latitude).toFixed(4) + "°";
  }

  function niceDistance(value) {
    const power = Math.pow(10, Math.floor(Math.log10(value)));
    const normalized = value / power;
    if (normalized >= 5) return 5 * power;
    if (normalized >= 2) return 2 * power;
    return power;
  }

  function mount(rootElement, options) {
    if (!rootElement || !rootElement.ownerDocument) {
      throw new TypeError("ShanheEraMap.mount needs a DOM element.");
    }
    if (!geodata || geodata.dataCrs !== "EPSG:4326") {
      rootElement.innerHTML = '<div class="geo-map__error" role="alert">真实经纬度地图数据未能载入；未回退为历史插图。</div>';
      rootElement.dataset.mapReady = "false";
      return Object.freeze({
        destroy: function () {},
        getState: function () { return { renderer: "blocked", reason: "missing_geodata" }; },
      });
    }

    const opts = options || {};
    const document = rootElement.ownerDocument;
    const defaultLayers = metadata.DEFAULT_LAYERS || {};
    const layers = {
      graticule: defaultLayers.graticule !== false,
      rivers: defaultLayers.rivers !== false,
      modernProvinces: defaultLayers.modernProvinces !== false,
      historicalRelations: Boolean(historyData) && defaultLayers.historicalRelations !== false,
    };
    let stageIndex = 0;
    let center = metadata.STAGES[0].center.slice();
    let zoom = metadata.STAGES[0].zoom;
    let mapMode = "geographic";
    const historicalVectorView = { zoom: 1, panX: 0, panY: 0 };
    let historicalIllustrationInteracted = false;
    let stageChangedWhileHistorical = false;
    let dragging = false;
    let pointerId = null;
    let previousPoint = null;
    let destroyed = false;
    let renderFrame = 0;
    let canvasWidth = 900;
    let canvasHeight = 540;
    let selectedHistoryNodeId = null;
    const viewedHistoryNodeIds = new Set();

    rootElement.textContent = "";
    rootElement.innerHTML =
      '<section class="geo-map" aria-label="元代章节双地图入口">' +
        '<div class="geo-map__toolbar">' +
          '<div class="geo-map__truths">' +
            '<span class="geo-map__truth geo-map__truth--geo">地理基底｜真实 WGS84 矢量</span>' +
            '<span class="geo-map__truth geo-map__truth--history">元代绘图｜1294 开放矢量·非 GIS</span>' +
          '</div>' +
          '<div class="geo-map__modes" role="group" aria-label="地图模式">' +
            '<button type="button" data-map-mode="geographic" aria-pressed="true"><span>真实地理</span><small>WGS84</small></button>' +
            '<button type="button" data-map-mode="historical_illustration" aria-pressed="false"><span>元代地图</span><small>1294 绘图</small></button>' +
          '</div>' +
          '<div class="geo-map__zoom" aria-label="地图缩放">' +
            '<button type="button" data-map-action="zoom-out" aria-label="缩小地图">−</button>' +
            '<button type="button" data-map-action="reset">复位</button>' +
            '<button type="button" data-map-action="zoom-in" aria-label="放大地图">＋</button>' +
          '</div>' +
        '</div>' +
        '<div class="geo-map__body">' +
          '<div class="geo-map__viewport" data-map-viewport tabindex="0" aria-label="真实经纬度地图；可拖动、滚轮缩放或用方向键移动">' +
            '<canvas data-map-canvas role="img" aria-label="Natural Earth 中国地理矢量、现代省界、主要河流与现代旌德参照点"></canvas>' +
            '<div class="geo-map__history-overlay" data-history-overlay aria-label="元代史料关系节点"></div>' +
            '<div class="geo-map__historical-layer" data-historical-layer hidden aria-label="1294 元代历史参考矢量绘图；非 GIS、无坐标系">' +
              '<div class="geo-map__historical-transform" data-historical-transform>' +
                '<div class="geo-map__historical-vector" data-historical-vector></div>' +
              '</div>' +
              '<div class="geo-map__historical-badges"><b>元代｜参考年份 1294</b><span>章节年份 1298</span><em>非 GIS｜无 CRS｜非精确边界</em></div>' +
              '<div class="geo-map__historical-readout" data-historical-readout>历史绘图视图 · 1.00×</div>' +
              '<div class="geo-map__historical-attribution">DannamEmpire · 2025 · CC BY 4.0｜项目新增交互叠层</div>' +
            '</div>' +
            '<div class="geo-map__chapter-card" data-map-card>' +
              '<span>章节年份 1298</span><strong>元代天下</strong><small>真实地理基底 · 历史边界待证</small>' +
            '</div>' +
            '<div class="geo-map__gap" data-map-gap><b>未绘制元代边界</b><span>没有获准再分发的可靠 1298 GIS 几何</span></div>' +
            '<div class="geo-map__coordinate" data-map-coordinate>中心坐标载入中</div>' +
            '<div class="geo-map__scale" aria-label="地图比例尺"><span data-map-scale-line></span><b data-map-scale-label>—</b></div>' +
            '<div class="geo-map__attribution">现代地理：Natural Earth · PD｜旌德点：Wikidata · CC0</div>' +
          '</div>' +
          '<aside class="geo-map__side" aria-label="地图图层与来源">' +
            '<div class="geo-map__layer-controls" data-geographic-only><h3>真实地图图层</h3>' +
              '<label><input type="checkbox" data-map-layer-toggle="graticule" checked> 经纬网</label>' +
              '<label><input type="checkbox" data-map-layer-toggle="rivers" checked> 主要河流</label>' +
              '<label><input type="checkbox" data-map-layer-toggle="modernProvinces" checked> 现代省界参照</label>' +
              '<label><input type="checkbox" data-map-layer-toggle="historicalRelations"' + (layers.historicalRelations ? ' checked' : '') + '> 元代史料关系节点</label>' +
            '</div>' +
            '<dl class="geo-map__facts" data-geographic-only>' +
              '<div><dt>坐标系</dt><dd>WGS84 / EPSG:4326</dd></div>' +
              '<div><dt>显示投影</dt><dd>Web Mercator</dd></div>' +
              '<div><dt>历史边界</dt><dd>未绘制（资料/授权缺口）</dd></div>' +
            '</dl>' +
            '<section class="geo-map__illustration-facts" data-historical-only hidden>' +
              '<h3>历史绘图边界</h3>' +
              '<dl><div><dt>参考年份</dt><dd>1294（章节年份为 1298）</dd></div><div><dt>数据性质</dt><dd>现代历史绘图；非 GIS、无 CRS</dd></div><div><dt>允许用途</dt><dd>观察、缩放、点选独立史料关系</dd></div></dl>' +
              '<p>图中轮廓不用于计算经纬度、面积、距离、路线或 1298 精确疆界。</p>' +
            '</section>' +
            '<section class="geo-map__history-panel" aria-labelledby="history-panel-title">' +
              '<div class="geo-map__history-panel-heading"><h3 id="history-panel-title">A/B｜元代行政关系</h3><span>非边界/路线</span></div>' +
              '<div class="geo-map__history-list" data-history-list></div>' +
              '<article class="geo-map__history-card" data-history-card aria-live="polite"></article>' +
            '</section>' +
            '<details class="geo-map__reference">' +
              '<summary>1294 历史绘图来源与使用边界</summary>' +
              '<p><i>China, administrative divisions - en - colored (1294)</i>，DannamEmpire，2025；Wikimedia Commons，CC BY 4.0。项目把原 SVG 白名单化为本地交互矢量，加入平移、缩放和独立标注叠层；作者及 Wikimedia Commons 不为本项目背书。</p>' +
              '<a href="assets/maps/PROVENANCE.md">查看完整来源、许可与变更记录</a>' +
            '</details>' +
          '</aside>' +
        '</div>' +
        '<nav class="geo-map__route" aria-label="章节历史行政关系" data-map-route></nav>' +
        '<div class="geo-map__footer">' +
          '<p data-map-explainer><b>怎么读：</b>海岸线、省界、河流与坐标来自真实开放地理数据；“元代天下—江浙行省—宁国路—旌德县”是史料关系导航，不代表地图已掌握 1298 精确疆界。</p>' +
          '<button class="geo-map__enter" type="button" data-map-action="enter" hidden>进入旌德地点切片</button>' +
        '</div>' +
      '</section>';

    const viewport = rootElement.querySelector("[data-map-viewport]");
    const canvas = rootElement.querySelector("[data-map-canvas]");
    const context = canvas.getContext("2d");
    const historicalLayer = rootElement.querySelector("[data-historical-layer]");
    const historicalTransform = rootElement.querySelector("[data-historical-transform]");
    const historicalVectorHost = rootElement.querySelector("[data-historical-vector]");
    const historicalReadout = rootElement.querySelector("[data-historical-readout]");
    const coordinateReadout = rootElement.querySelector("[data-map-coordinate]");
    const scaleLine = rootElement.querySelector("[data-map-scale-line]");
    const scaleLabel = rootElement.querySelector("[data-map-scale-label]");
    const card = rootElement.querySelector("[data-map-card]");
    const gap = rootElement.querySelector("[data-map-gap]");
    const explainer = rootElement.querySelector("[data-map-explainer]");
    const route = rootElement.querySelector("[data-map-route]");
    const enter = rootElement.querySelector('[data-map-action="enter"]');
    const historyOverlay = rootElement.querySelector("[data-history-overlay]");
    const historyList = rootElement.querySelector("[data-history-list]");
    const historyCard = rootElement.querySelector("[data-history-card]");
    const jingdePlace = geodata.places.find(function (place) {
      return place.id === "WZ-GEO-PLACE-JINGDE-MODERN-01";
    });

    if (historicalVector && historicalVector.svgMarkup) {
      historicalVectorHost.innerHTML = historicalVector.svgMarkup;
      const inlineHistoricalSvg = historicalVectorHost.querySelector("svg");
      if (inlineHistoricalSvg) {
        inlineHistoricalSvg.removeAttribute("aria-hidden");
        inlineHistoricalSvg.removeAttribute("focusable");
        inlineHistoricalSvg.setAttribute("role", "group");
        inlineHistoricalSvg.setAttribute("aria-label", "1294 元代历史参考矢量绘图；图内热点为独立史料关系叠层");
        const svgNamespace = inlineHistoricalSvg.namespaceURI;
        const hotspot = document.createElementNS(svgNamespace, "g");
        hotspot.setAttribute("class", "geo-map__historical-svg-hotspot");
        hotspot.setAttribute("transform", "translate(690 556)");
        hotspot.setAttribute("role", "button");
        hotspot.setAttribute("tabindex", "0");
        hotspot.setAttribute("aria-label", "在历史绘图上查看江浙行省史料关系；不表示精确图上坐标");
        hotspot.setAttribute("data-history-node", "WZ-HIST-NODE-JIANGZHE");
        hotspot.setAttribute("data-historical-vector-hotspot", "jiangzhe");
        const marker = document.createElementNS(svgNamespace, "circle");
        marker.setAttribute("r", "13");
        marker.setAttribute("class", "geo-map__historical-svg-marker");
        const labelBackground = document.createElementNS(svgNamespace, "rect");
        labelBackground.setAttribute("x", "20");
        labelBackground.setAttribute("y", "-21");
        labelBackground.setAttribute("width", "134");
        labelBackground.setAttribute("height", "42");
        labelBackground.setAttribute("rx", "8");
        labelBackground.setAttribute("class", "geo-map__historical-svg-label-bg");
        const label = document.createElementNS(svgNamespace, "text");
        label.setAttribute("x", "31");
        label.setAttribute("y", "-3");
        label.setAttribute("class", "geo-map__historical-svg-label");
        label.textContent = "江浙行省";
        const note = document.createElementNS(svgNamespace, "text");
        note.setAttribute("x", "31");
        note.setAttribute("y", "13");
        note.setAttribute("class", "geo-map__historical-svg-note");
        note.textContent = "点选可证关系 · 非坐标";
        hotspot.append(marker, labelBackground, label, note);
        inlineHistoricalSvg.appendChild(hotspot);
      }
    } else {
      historicalVectorHost.innerHTML = '<p class="geo-map__historical-error" role="alert">历史绘图未能载入；真实地理地图仍可使用。</p>';
    }

    route.innerHTML = metadata.STAGES.map(function (stage, index) {
      return '<button type="button" data-map-stage="' + index + '"><span>' + (index + 1) + '</span><b>' + stage.label + '</b><small>' + stage.detail + '</small></button>';
    }).join("");

    if (historyData) {
      historyOverlay.innerHTML =
        '<button type="button" class="geo-map__history-cluster" data-history-cluster aria-label="查看三项元代史料关系节点"><b>3</b><span>元代关系节点</span></button>' +
        historyData.nodes.map(function (node) {
          return '<button type="button" class="geo-map__history-node" data-history-node="' + node.id + '" aria-label="查看' + node.label + '史料关系"><span aria-hidden="true"></span><b>' + node.label + '</b></button>';
        }).join("");
      historyList.innerHTML = historyData.nodes.map(function (node) {
        return '<button type="button" data-history-node="' + node.id + '"><b>' + node.label + '</b><small>' + node.modernAnchor.label + '｜现代锚点</small></button>';
      }).join("");
    }

    function notifyHistoricalIllustrationInteraction(kind) {
      if (historicalIllustrationInteracted) return;
      historicalIllustrationInteracted = true;
      if (typeof opts.onHistoricalIllustrationInteracted === "function") {
        opts.onHistoricalIllustrationInteracted({
          referenceId: metadata.MAP.historicalReference.id,
          interactiveAssetId: metadata.MAP.historicalReference.interactiveId,
          interactionKind: kind,
          georeferenced: false,
          dataCrs: null,
          historicalBoundaryGeometry: null,
          gateEffect: "none",
        });
      }
    }

    function clampHistoricalVectorPan() {
      const rectangle = viewport.getBoundingClientRect();
      const maxX = Math.max(0, ((historicalVectorView.zoom - 1) * rectangle.width) / 2);
      const maxY = Math.max(0, ((historicalVectorView.zoom - 1) * rectangle.height) / 2);
      historicalVectorView.panX = clamp(historicalVectorView.panX, -maxX, maxX);
      historicalVectorView.panY = clamp(historicalVectorView.panY, -maxY, maxY);
    }

    function renderHistoricalVectorTransform() {
      clampHistoricalVectorPan();
      historicalTransform.style.transform =
        "translate3d(" + historicalVectorView.panX.toFixed(1) + "px," + historicalVectorView.panY.toFixed(1) + "px,0) scale(" + historicalVectorView.zoom.toFixed(3) + ")";
      historicalReadout.textContent =
        "历史绘图视图 · " + historicalVectorView.zoom.toFixed(2) + "× · 非 GIS / 无 CRS";
    }

    function zoomHistoricalVectorAt(delta, x, y) {
      const rectangle = viewport.getBoundingClientRect();
      const anchorX = typeof x === "number" ? x : rectangle.width / 2;
      const anchorY = typeof y === "number" ? y : rectangle.height / 2;
      const offsetX = anchorX - rectangle.width / 2;
      const offsetY = anchorY - rectangle.height / 2;
      const previousZoom = historicalVectorView.zoom;
      const nextZoom = clamp(previousZoom + delta, 1, 3.5);
      const ratio = nextZoom / previousZoom;
      historicalVectorView.panX = offsetX - (offsetX - historicalVectorView.panX) * ratio;
      historicalVectorView.panY = offsetY - (offsetY - historicalVectorView.panY) * ratio;
      historicalVectorView.zoom = nextZoom;
      renderHistoricalVectorTransform();
      notifyHistoricalIllustrationInteraction("zoom_or_pan");
    }

    function resetHistoricalVectorView(announce) {
      historicalVectorView.zoom = 1;
      historicalVectorView.panX = 0;
      historicalVectorView.panY = 0;
      renderHistoricalVectorTransform();
      if (announce) notifyHistoricalIllustrationInteraction("reset");
    }

    function syncMapModeUi() {
      const historicalMode = mapMode === "historical_illustration";
      canvas.hidden = historicalMode;
      historyOverlay.hidden = historicalMode;
      historicalLayer.hidden = !historicalMode;
      coordinateReadout.hidden = historicalMode;
      scaleLine.parentElement.hidden = historicalMode;
      rootElement.querySelector(".geo-map__attribution").hidden = historicalMode;
      rootElement.querySelectorAll("[data-geographic-only]").forEach(function (element) {
        element.hidden = historicalMode;
      });
      rootElement.querySelectorAll("[data-historical-only]").forEach(function (element) {
        element.hidden = !historicalMode;
      });
      rootElement.querySelectorAll("[data-map-mode]").forEach(function (button) {
        const active = button.dataset.mapMode === mapMode;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
      viewport.setAttribute(
        "aria-label",
        historicalMode
          ? "1294 元代历史参考矢量绘图；非 GIS。可拖动、滚轮缩放或用方向键移动"
          : "真实经纬度地图；可拖动、滚轮缩放或用方向键移动",
      );
      if (historicalMode) {
        gap.innerHTML = "<b>历史绘图不是精确疆界</b><span>1294 参考年 · 章节为 1298 · 无 CRS</span>";
        explainer.innerHTML = "<b>怎么读：</b>这是 2025 年制作、CC BY 4.0 开放许可的 1294 元代历史绘图。可缩放、拖动并联动可证行政关系，但图形不提供精确经纬度、距离、路线或 1298 边界。";
        renderHistoricalVectorTransform();
      } else {
        gap.innerHTML = "<b>未绘制元代边界</b><span>没有获准再分发的可靠 1298 GIS 几何</span>";
        explainer.innerHTML = "<b>怎么读：</b>海岸线、省界、河流与坐标来自真实开放地理数据；“元代天下—江浙行省—宁国路—旌德县”是史料关系导航，不代表地图已掌握 1298 精确疆界。";
        requestDraw();
      }
    }

    function setMapMode(mode, announce) {
      if (mode !== "geographic" && mode !== "historical_illustration") {
        throw new RangeError("Unknown map mode: " + mode);
      }
      const previousMode = mapMode;
      const changed = previousMode !== mode;
      mapMode = mode;
      rootElement.dataset.activeMapMode = mapMode;
      syncMapModeUi();
      if (mapMode === "geographic" && previousMode === "historical_illustration" && stageChangedWhileHistorical) {
        const stage = metadata.STAGES[stageIndex];
        setView(stage.center, stage.zoom);
        stageChangedWhileHistorical = false;
      }
      renderStageCard(metadata.STAGES[stageIndex]);
      if (changed && announce && typeof opts.onMapModeChanged === "function") {
        opts.onMapModeChanged({
          modeId: mapMode,
          referenceId: mapMode === "historical_illustration" ? metadata.MAP.historicalReference.id : null,
          georeferenced: mapMode === "geographic",
          historicalBoundaryGeometry: null,
          gateEffect: "none",
        });
      }
    }

    function worldSize() {
      return TILE_SIZE * Math.pow(2, zoom);
    }

    function project(longitude, latitude) {
      const size = worldSize();
      return [
        (longitudeToWorld(longitude) - longitudeToWorld(center[0])) * size + canvasWidth / 2,
        (latitudeToWorld(latitude) - latitudeToWorld(center[1])) * size + canvasHeight / 2,
      ];
    }

    function unproject(x, y) {
      const size = worldSize();
      const worldX = longitudeToWorld(center[0]) + (x - canvasWidth / 2) / size;
      const worldY = latitudeToWorld(center[1]) + (y - canvasHeight / 2) / size;
      return [worldToLongitude(worldX), worldToLatitude(worldY)];
    }

    function beginLine(coordinates) {
      coordinates.forEach(function (coordinate, index) {
        const point = project(coordinate[0], coordinate[1]);
        if (index === 0) context.moveTo(point[0], point[1]);
        else context.lineTo(point[0], point[1]);
      });
    }

    function traceGeometry(geometry) {
      if (geometry.type === "LineString") {
        beginLine(geometry.coordinates);
      } else if (geometry.type === "MultiLineString") {
        geometry.coordinates.forEach(beginLine);
      } else if (geometry.type === "Polygon") {
        geometry.coordinates.forEach(function (ring) {
          beginLine(ring);
          context.closePath();
        });
      } else if (geometry.type === "MultiPolygon") {
        geometry.coordinates.forEach(function (polygon) {
          polygon.forEach(function (ring) {
            beginLine(ring);
            context.closePath();
          });
        });
      }
    }

    function visibleBounds() {
      const northWest = unproject(0, 0);
      const southEast = unproject(canvasWidth, canvasHeight);
      return {
        west: northWest[0],
        north: northWest[1],
        east: southEast[0],
        south: southEast[1],
      };
    }

    function graticuleStep() {
      if (zoom < 4) return 20;
      if (zoom < 5.5) return 5;
      if (zoom < 7.5) return 1;
      return 0.25;
    }

    function drawGraticule() {
      if (!layers.graticule) return;
      const bounds = visibleBounds();
      const step = graticuleStep();
      const minimumLongitude = Math.floor(bounds.west / step) * step;
      const maximumLongitude = Math.ceil(bounds.east / step) * step;
      const minimumLatitude = Math.max(-80, Math.floor(bounds.south / step) * step);
      const maximumLatitude = Math.min(80, Math.ceil(bounds.north / step) * step);
      context.save();
      context.strokeStyle = "rgba(131, 156, 160, 0.26)";
      context.lineWidth = 1;
      context.setLineDash([3, 5]);
      context.beginPath();
      for (let longitude = minimumLongitude; longitude <= maximumLongitude + step / 2; longitude += step) {
        const top = project(longitude, maximumLatitude);
        const bottom = project(longitude, minimumLatitude);
        context.moveTo(top[0], top[1]);
        context.lineTo(bottom[0], bottom[1]);
      }
      for (let latitude = minimumLatitude; latitude <= maximumLatitude + step / 2; latitude += step) {
        const left = project(minimumLongitude, latitude);
        const right = project(maximumLongitude, latitude);
        context.moveTo(left[0], left[1]);
        context.lineTo(right[0], right[1]);
      }
      context.stroke();
      context.restore();
    }

    function drawLand() {
      context.save();
      context.beginPath();
      traceGeometry(geodata.chinaLand);
      context.fillStyle = "#263d3b";
      context.strokeStyle = "#a5b9a5";
      context.lineWidth = Math.max(1, Math.min(2.2, zoom / 4));
      context.fill("evenodd");
      context.stroke();
      context.restore();
    }

    function drawModernProvinces() {
      if (!layers.modernProvinces || zoom < 3.8) return;
      context.save();
      context.strokeStyle = "rgba(225, 233, 213, 0.48)";
      context.lineWidth = 0.8;
      context.beginPath();
      geodata.modernProvinces.forEach(function (province) {
        traceGeometry(province.geometry);
      });
      context.stroke();
      if (zoom >= 5.8) {
        context.font = "600 11px system-ui, sans-serif";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillStyle = "rgba(239, 238, 215, 0.8)";
        geodata.modernProvinces.forEach(function (province) {
          const point = project(province.label[0], province.label[1]);
          if (point[0] > 25 && point[0] < canvasWidth - 25 && point[1] > 25 && point[1] < canvasHeight - 25) {
            context.fillText(province.name.replace(/省$|市$|自治区$/g, ""), point[0], point[1]);
          }
        });
      }
      context.restore();
    }

    function drawRivers() {
      if (!layers.rivers || zoom < 4.2) return;
      context.save();
      context.strokeStyle = "rgba(104, 184, 206, 0.78)";
      context.lineCap = "round";
      context.lineJoin = "round";
      geodata.rivers.forEach(function (river) {
        if (zoom < 5.4 && river.rank > 4) return;
        context.lineWidth = Math.max(0.65, 1.75 - river.rank * 0.12);
        context.beginPath();
        traceGeometry(river.geometry);
        context.stroke();
      });
      context.restore();
    }

    function historyNodeById(id) {
      if (!historyData) return null;
      return historyData.nodes.find(function (node) { return node.id === id; }) || null;
    }

    function renderHistoryCard(node) {
      if (!historyData || !node) {
        historyCard.innerHTML =
          '<p><b>选择一个关系节点</b></p>' +
          '<p>节点主张来自《元史·地理五》；地图位置只是现代城市或县域代表点。</p>' +
          '<small>连线不表示边界、道路、距离或真实行程。</small>';
        return;
      }
      historyCard.innerHTML =
        '<span class="geo-map__history-source">史料所载｜' + node.sourceId + '</span>' +
        '<h4>' + node.formalLabel + '</h4>' +
        '<p>' + node.claim + '</p>' +
        '<dl><div><dt>现代锚点</dt><dd>' + node.modernAnchor.label + ' · ' + formatCoordinate(node.modernAnchor.coordinates[0], node.modernAnchor.coordinates[1]) + '</dd></div>' +
        '<div><dt>坐标边界</dt><dd>' + node.modernAnchor.note + '</dd></div></dl>' +
        '<a href="assets/maps/PROVENANCE.md">查看来源与许可记录</a>' +
        '<small>关系线不是边界、道路、距离或历史行程。</small>';
    }

    function syncHistoryControls() {
      if (!historyData) return;
      rootElement.querySelectorAll("[data-history-node]").forEach(function (button) {
        const active = button.dataset.historyNode === selectedHistoryNodeId;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }

    function syncHistoryOverlay() {
      if (!historyData) return;
      const visible = layers.historicalRelations;
      const cluster = historyOverlay.querySelector("[data-history-cluster]");
      const nodeButtons = Array.from(historyOverlay.querySelectorAll("[data-history-node]"));
      if (!visible) {
        cluster.hidden = true;
        nodeButtons.forEach(function (button) { button.hidden = true; });
        return;
      }
      if (zoom < 4.7) {
        const average = historyData.nodes.reduce(function (result, node) {
          result[0] += node.modernAnchor.coordinates[0] / historyData.nodes.length;
          result[1] += node.modernAnchor.coordinates[1] / historyData.nodes.length;
          return result;
        }, [0, 0]);
        const point = project(average[0], average[1]);
        cluster.hidden = point[0] < -50 || point[0] > canvasWidth + 50 || point[1] < -50 || point[1] > canvasHeight + 50;
        cluster.style.left = point[0] + "px";
        cluster.style.top = point[1] + "px";
        nodeButtons.forEach(function (button) { button.hidden = true; });
        return;
      }
      cluster.hidden = true;
      nodeButtons.forEach(function (button) {
        const node = historyNodeById(button.dataset.historyNode);
        const point = project(node.modernAnchor.coordinates[0], node.modernAnchor.coordinates[1]);
        button.hidden = point[0] < -70 || point[0] > canvasWidth + 70 || point[1] < -45 || point[1] > canvasHeight + 45;
        button.style.left = point[0] + "px";
        button.style.top = point[1] + "px";
      });
    }

    function drawHistoricalRelations() {
      if (!historyData || !layers.historicalRelations || zoom < 4.7) return;
      context.save();
      context.lineCap = "round";
      historyData.relations.forEach(function (relation) {
        const from = historyNodeById(relation.from);
        const to = historyNodeById(relation.to);
        const fromPoint = project(from.modernAnchor.coordinates[0], from.modernAnchor.coordinates[1]);
        const toPoint = project(to.modernAnchor.coordinates[0], to.modernAnchor.coordinates[1]);
        context.beginPath();
        context.moveTo(fromPoint[0], fromPoint[1]);
        context.lineTo(toPoint[0], toPoint[1]);
        context.strokeStyle = "rgba(7, 15, 18, 0.78)";
        context.lineWidth = 6;
        context.setLineDash([]);
        context.stroke();
        context.beginPath();
        context.moveTo(fromPoint[0], fromPoint[1]);
        context.lineTo(toPoint[0], toPoint[1]);
        context.strokeStyle = "rgba(255, 204, 102, 0.9)";
        context.lineWidth = 2;
        context.setLineDash([8, 7]);
        context.stroke();
        if (zoom >= 6.1) {
          const midpointX = (fromPoint[0] + toPoint[0]) / 2;
          const midpointY = (fromPoint[1] + toPoint[1]) / 2;
          context.font = "700 10px system-ui, sans-serif";
          context.textAlign = "center";
          context.textBaseline = "bottom";
          context.fillStyle = "#ffe8aa";
          context.fillText("行政隶属 · 非路线", midpointX, midpointY - 6);
        }
      });
      context.restore();
    }

    function drawJingdePoint() {
      if (!jingdePlace || zoom < 4.3 || layers.historicalRelations) return;
      const point = project(jingdePlace.coordinates[0], jingdePlace.coordinates[1]);
      if (point[0] < -30 || point[0] > canvasWidth + 30 || point[1] < -30 || point[1] > canvasHeight + 30) return;
      context.save();
      context.beginPath();
      context.arc(point[0], point[1], zoom >= 7 ? 8 : 5, 0, Math.PI * 2);
      context.fillStyle = "#ffd46c";
      context.shadowColor = "rgba(255, 212, 108, 0.85)";
      context.shadowBlur = 14;
      context.fill();
      context.shadowBlur = 0;
      context.strokeStyle = "#17272c";
      context.lineWidth = 2;
      context.stroke();
      if (zoom >= 6.2) {
        context.font = "700 12px system-ui, sans-serif";
        context.textAlign = "left";
        context.textBaseline = "middle";
        context.fillStyle = "#fff2bd";
        context.fillText("现代旌德参照点", point[0] + 13, point[1] - 1);
      }
      context.restore();
    }

    function updateScale() {
      const metersPerPixel = Math.cos((center[1] * Math.PI) / 180) * EARTH_CIRCUMFERENCE_METERS / worldSize();
      const distance = niceDistance(metersPerPixel * 120);
      const pixelWidth = clamp(distance / metersPerPixel, 55, 170);
      scaleLine.style.width = pixelWidth.toFixed(1) + "px";
      scaleLabel.textContent = distance >= 1000 ? (distance / 1000).toLocaleString("zh-CN") + " km" : distance.toLocaleString("zh-CN") + " m";
    }

    function resizeCanvas() {
      const rectangle = viewport.getBoundingClientRect();
      canvasWidth = Math.max(320, Math.round(rectangle.width || 900));
      canvasHeight = Math.max(360, Math.round(rectangle.height || 540));
      const ratio = clamp(root.devicePixelRatio || 1, 1, 2);
      canvas.width = Math.round(canvasWidth * ratio);
      canvas.height = Math.round(canvasHeight * ratio);
      canvas.style.width = canvasWidth + "px";
      canvas.style.height = canvasHeight + "px";
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function draw() {
      if (destroyed) return;
      renderFrame = 0;
      resizeCanvas();
      if (mapMode === "historical_illustration") {
        renderHistoricalVectorTransform();
        return;
      }
      context.clearRect(0, 0, canvasWidth, canvasHeight);
      const ocean = context.createLinearGradient(0, 0, 0, canvasHeight);
      ocean.addColorStop(0, "#142b36");
      ocean.addColorStop(1, "#0a1b23");
      context.fillStyle = ocean;
      context.fillRect(0, 0, canvasWidth, canvasHeight);
      drawGraticule();
      drawLand();
      drawRivers();
      drawModernProvinces();
      drawHistoricalRelations();
      drawJingdePoint();
      syncHistoryOverlay();
      coordinateReadout.textContent = "地图中心 · " + formatCoordinate(center[0], center[1]) + " · Z" + zoom.toFixed(2);
      updateScale();
    }

    function requestDraw() {
      if (destroyed || renderFrame) return;
      renderFrame = root.requestAnimationFrame(draw);
    }

    function setView(nextCenter, nextZoom) {
      center = [
        clamp(nextCenter[0], -179.9, 179.9),
        clamp(nextCenter[1], -MAX_LATITUDE, MAX_LATITUDE),
      ];
      zoom = clamp(nextZoom, 2.6, 10.5);
      requestDraw();
    }

    function renderStageCard(stage) {
      card.innerHTML =
        '<span>章节年份 1298 · ' + (mapMode === "geographic" ? "真实地理" : "历史绘图") + '</span>' +
        '<strong>' + stage.label + '</strong><small>' +
        (mapMode === "geographic" ? stage.detail : "史料关系选择 · 不推断图上精确位置") + '</small>';
    }

    function focusStage(index, announce) {
      const nextStageIndex = clamp(index, 0, metadata.STAGES.length - 1);
      if (mapMode === "historical_illustration" && nextStageIndex !== stageIndex) {
        stageChangedWhileHistorical = true;
      }
      stageIndex = nextStageIndex;
      const stage = metadata.STAGES[stageIndex];
      const historyNode = stage.historyNodeId ? historyNodeById(stage.historyNodeId) : null;
      selectedHistoryNodeId = historyNode ? historyNode.id : null;
      if (mapMode === "geographic") setView(stage.center, stage.zoom);
      renderStageCard(stage);
      route.querySelectorAll("button").forEach(function (button, buttonIndex) {
        const active = buttonIndex === stageIndex;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-current", active ? "step" : "false");
      });
      enter.hidden = stageIndex !== metadata.STAGES.length - 1;
      renderHistoryCard(historyNode);
      syncHistoryControls();
      if (announce && historyNode && !viewedHistoryNodeIds.has(historyNode.id)) {
        viewedHistoryNodeIds.add(historyNode.id);
        if (typeof opts.onHistoricalNodeViewed === "function") {
          opts.onHistoricalNodeViewed({
            nodeId: historyNode.id,
            relationIds: historyData.relations.filter(function (relation) {
              return relation.from === historyNode.id || relation.to === historyNode.id;
            }).map(function (relation) { return relation.id; }),
            sourceId: historyNode.sourceId,
            anchorQid: historyNode.modernAnchor.qid,
            historicalCoordinateClaim: false,
            gateEffect: "none",
          });
        }
      }
      if (announce) card.setAttribute("aria-live", "polite");
    }

    function zoomAt(delta, x, y) {
      const anchorX = typeof x === "number" ? x : canvasWidth / 2;
      const anchorY = typeof y === "number" ? y : canvasHeight / 2;
      const anchor = unproject(anchorX, anchorY);
      const nextZoom = clamp(zoom + delta, 2.6, 10.5);
      const nextSize = TILE_SIZE * Math.pow(2, nextZoom);
      const centerWorldX = longitudeToWorld(anchor[0]) - (anchorX - canvasWidth / 2) / nextSize;
      const centerWorldY = latitudeToWorld(anchor[1]) - (anchorY - canvasHeight / 2) / nextSize;
      setView([worldToLongitude(centerWorldX), worldToLatitude(centerWorldY)], nextZoom);
    }

    function wheel(event) {
      event.preventDefault();
      const rectangle = viewport.getBoundingClientRect();
      if (mapMode === "historical_illustration") {
        zoomHistoricalVectorAt(event.deltaY > 0 ? -0.2 : 0.2, event.clientX - rectangle.left, event.clientY - rectangle.top);
      } else {
        zoomAt(event.deltaY > 0 ? -0.25 : 0.25, event.clientX - rectangle.left, event.clientY - rectangle.top);
      }
    }

    function pointerDown(event) {
      if (event.target.closest("[data-history-node], [data-history-cluster]")) return;
      dragging = true;
      pointerId = event.pointerId;
      previousPoint = [event.clientX, event.clientY];
      viewport.classList.add("is-dragging");
      if (viewport.setPointerCapture) viewport.setPointerCapture(pointerId);
    }

    function pointerMove(event) {
      const rectangle = viewport.getBoundingClientRect();
      if (!dragging || event.pointerId !== pointerId) {
        if (mapMode === "geographic") {
          const location = unproject(event.clientX - rectangle.left, event.clientY - rectangle.top);
          coordinateReadout.textContent = formatCoordinate(location[0], location[1]) + " · 指针位置";
        }
        return;
      }
      const deltaX = event.clientX - previousPoint[0];
      const deltaY = event.clientY - previousPoint[1];
      previousPoint = [event.clientX, event.clientY];
      if (mapMode === "historical_illustration") {
        historicalVectorView.panX += deltaX;
        historicalVectorView.panY += deltaY;
        renderHistoricalVectorTransform();
        notifyHistoricalIllustrationInteraction("zoom_or_pan");
        return;
      }
      const size = worldSize();
      const centerWorldX = longitudeToWorld(center[0]) - deltaX / size;
      const centerWorldY = latitudeToWorld(center[1]) - deltaY / size;
      setView([worldToLongitude(centerWorldX), worldToLatitude(centerWorldY)], zoom);
    }

    function pointerUp(event) {
      if (!dragging || event.pointerId !== pointerId) return;
      dragging = false;
      viewport.classList.remove("is-dragging");
      if (viewport.releasePointerCapture) viewport.releasePointerCapture(pointerId);
      pointerId = null;
      previousPoint = null;
    }

    function pointerLeave() {
      if (!dragging && mapMode === "geographic") {
        coordinateReadout.textContent = "地图中心 · " + formatCoordinate(center[0], center[1]) + " · Z" + zoom.toFixed(2);
      }
    }

    function keyDown(event) {
      const historicalHotspot = event.target.closest && event.target.closest("[data-historical-vector-hotspot]");
      if (historicalHotspot && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        const nextStageIndex = metadata.STAGES.findIndex(function (stage) {
          return stage.historyNodeId === historicalHotspot.dataset.historyNode;
        });
        if (nextStageIndex >= 0) {
          focusStage(nextStageIndex, true);
          notifyHistoricalIllustrationInteraction("relationship_selection");
        }
        return;
      }
      const distance = event.shiftKey ? 72 : 36;
      if (mapMode === "historical_illustration") {
        if (event.key === "ArrowLeft") historicalVectorView.panX -= distance;
        else if (event.key === "ArrowRight") historicalVectorView.panX += distance;
        else if (event.key === "ArrowUp") historicalVectorView.panY -= distance;
        else if (event.key === "ArrowDown") historicalVectorView.panY += distance;
        else if (event.key === "+" || event.key === "=") {
          zoomHistoricalVectorAt(0.2);
          event.preventDefault();
          return;
        } else if (event.key === "-") {
          zoomHistoricalVectorAt(-0.2);
          event.preventDefault();
          return;
        } else return;
        event.preventDefault();
        renderHistoricalVectorTransform();
        notifyHistoricalIllustrationInteraction("keyboard_pan");
        return;
      }
      const size = worldSize();
      let centerWorldX = longitudeToWorld(center[0]);
      let centerWorldY = latitudeToWorld(center[1]);
      if (event.key === "ArrowLeft") centerWorldX -= distance / size;
      else if (event.key === "ArrowRight") centerWorldX += distance / size;
      else if (event.key === "ArrowUp") centerWorldY -= distance / size;
      else if (event.key === "ArrowDown") centerWorldY += distance / size;
      else if (event.key === "+" || event.key === "=") {
        zoomAt(0.25);
        event.preventDefault();
        return;
      } else if (event.key === "-") {
        zoomAt(-0.25);
        event.preventDefault();
        return;
      } else return;
      event.preventDefault();
      setView([worldToLongitude(centerWorldX), worldToLatitude(centerWorldY)], zoom);
    }

    function change(event) {
      const toggle = event.target.closest("[data-map-layer-toggle]");
      if (!toggle) return;
      layers[toggle.dataset.mapLayerToggle] = toggle.checked;
      requestDraw();
    }

    function click(event) {
      const modeButton = event.target.closest("button[data-map-mode]");
      if (modeButton) {
        setMapMode(modeButton.dataset.mapMode, true);
        return;
      }
      const historyCluster = event.target.closest("[data-history-cluster]");
      if (historyCluster) {
        focusStage(1, true);
        return;
      }
      const historyNodeButton = event.target.closest("[data-history-node]");
      if (historyNodeButton) {
        const nodeId = historyNodeButton.dataset.historyNode;
        const nextStageIndex = metadata.STAGES.findIndex(function (stage) { return stage.historyNodeId === nodeId; });
        if (nextStageIndex >= 0) {
          focusStage(nextStageIndex, true);
          if (mapMode === "historical_illustration") notifyHistoricalIllustrationInteraction("relationship_selection");
        }
        return;
      }
      const stageButton = event.target.closest("[data-map-stage]");
      if (stageButton) {
        focusStage(Number(stageButton.dataset.mapStage), true);
        return;
      }
      const actionButton = event.target.closest("[data-map-action]");
      if (!actionButton) return;
      const action = actionButton.dataset.mapAction;
      if (action === "zoom-in") {
        if (mapMode === "historical_illustration") zoomHistoricalVectorAt(0.3);
        else zoomAt(0.35);
      }
      if (action === "zoom-out") {
        if (mapMode === "historical_illustration") zoomHistoricalVectorAt(-0.3);
        else zoomAt(-0.35);
      }
      if (action === "reset") {
        if (mapMode === "historical_illustration") resetHistoricalVectorView(true);
        else focusStage(0, true);
      }
      if (action === "enter" && typeof opts.onReadyToEnter === "function") {
        opts.onReadyToEnter({
          mapId: metadata.MAP.id,
          datasetId: geodata.datasetId,
          dataCrs: geodata.dataCrs,
          stageId: metadata.STAGES[stageIndex].id,
          historicalBoundaryGeometry: false,
          historicalRelationLayerId: historyData ? historyData.datasetId : null,
          viewedHistoryNodeIds: Array.from(viewedHistoryNodeIds),
          activeMapMode: mapMode,
          historicalIllustrationInteracted: historicalIllustrationInteracted,
        });
      }
    }

    function resize() {
      requestDraw();
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      if (renderFrame) root.cancelAnimationFrame(renderFrame);
      viewport.removeEventListener("wheel", wheel);
      viewport.removeEventListener("pointerdown", pointerDown);
      viewport.removeEventListener("pointermove", pointerMove);
      viewport.removeEventListener("pointerup", pointerUp);
      viewport.removeEventListener("pointercancel", pointerUp);
      viewport.removeEventListener("pointerleave", pointerLeave);
      viewport.removeEventListener("keydown", keyDown);
      rootElement.removeEventListener("click", click);
      rootElement.removeEventListener("change", change);
      root.removeEventListener("resize", resize);
      rootElement.dataset.mapDestroyed = "true";
    }

    viewport.addEventListener("wheel", wheel, { passive: false });
    viewport.addEventListener("pointerdown", pointerDown);
    viewport.addEventListener("pointermove", pointerMove);
    viewport.addEventListener("pointerup", pointerUp);
    viewport.addEventListener("pointercancel", pointerUp);
    viewport.addEventListener("pointerleave", pointerLeave);
    viewport.addEventListener("keydown", keyDown);
    rootElement.addEventListener("click", click);
    rootElement.addEventListener("change", change);
    root.addEventListener("resize", resize);
    setMapMode("geographic", false);
    focusStage(0, false);
    requestDraw();
    rootElement.dataset.mapReady = "true";
    rootElement.dataset.mapRenderer = "geospatial-vector+interactive-historical-vector";

    return Object.freeze({
      destroy: destroy,
      focusStage: function (id) {
        const index = metadata.STAGES.findIndex(function (stage) { return stage.id === id; });
        if (index < 0) throw new RangeError("Unknown era map stage: " + id);
        focusStage(index, true);
      },
      setMode: function (id) {
        setMapMode(id, true);
      },
      getState: function () {
        return {
          mapId: metadata.MAP.id,
          datasetId: geodata.datasetId,
          renderer: "geospatial-vector+interactive-historical-vector",
          activeMode: mapMode,
          displayModeIds: ["geographic", "historical_illustration"],
          dataCrs: geodata.dataCrs,
          displayProjection: geodata.displayProjection,
          center: center.slice(),
          zoom: zoom,
          stageId: metadata.STAGES[stageIndex].id,
          visibleLayerIds: Object.keys(layers).filter(function (key) { return layers[key]; }),
          historicalBoundaryGeometry: false,
          historicalRelationLayerId: historyData ? historyData.datasetId : null,
          historicalRelationCount: historyData ? historyData.relations.length : 0,
          selectedHistoryNodeId: selectedHistoryNodeId,
          viewedHistoryNodeIds: Array.from(viewedHistoryNodeIds),
          exactHistoricalCoordinates: false,
          historicalReferenceId: metadata.MAP.historicalReference.id,
          historicalInteractiveAssetId: metadata.MAP.historicalReference.interactiveId,
          historicalReferenceYear: metadata.MAP.historicalReference.referenceYear,
          historicalReferenceGeoreferenced: false,
          historicalReferenceDataCrs: null,
          historicalVectorView: {
            zoom: historicalVectorView.zoom,
            panX: historicalVectorView.panX,
            panY: historicalVectorView.panY,
          },
          historicalIllustrationInteracted: historicalIllustrationInteracted,
        };
      },
    });
  }

  return Object.freeze({
    mount: mount,
    projectWorld: function (longitude, latitude) {
      return [longitudeToWorld(longitude), latitudeToWorld(latitude)];
    },
    unprojectWorld: function (x, y) {
      return [worldToLongitude(x), worldToLatitude(y)];
    },
  });
});
