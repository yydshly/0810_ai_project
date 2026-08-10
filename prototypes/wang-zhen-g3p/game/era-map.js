(function (root, factory) {
  "use strict";
  const metadata = root.ShanheEraMapData || (typeof require === "function" ? require("./era-map-data.js") : null);
  const geodata = root.ShanheGeoData || null;
  const historyData = root.ShanheYuanAdminRelations || null;
  const api = factory(root, metadata, geodata, historyData);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ShanheEraMap = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root, metadata, geodata, historyData) {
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
      '<section class="geo-map" aria-label="元代章节真实经纬度地图入口">' +
        '<div class="geo-map__toolbar">' +
          '<div class="geo-map__truths">' +
            '<span class="geo-map__truth geo-map__truth--geo">地理基底｜真实 WGS84 矢量</span>' +
            '<span class="geo-map__truth geo-map__truth--history">历史层｜1298 边界数据缺口</span>' +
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
            '<div class="geo-map__chapter-card" data-map-card>' +
              '<span>章节年份 1298</span><strong>元代天下</strong><small>真实地理基底 · 历史边界待证</small>' +
            '</div>' +
            '<div class="geo-map__gap"><b>未绘制元代边界</b><span>没有获准再分发的可靠 1298 GIS 几何</span></div>' +
            '<div class="geo-map__coordinate" data-map-coordinate>中心坐标载入中</div>' +
            '<div class="geo-map__scale" aria-label="地图比例尺"><span data-map-scale-line></span><b data-map-scale-label>—</b></div>' +
            '<div class="geo-map__attribution">现代地理：Natural Earth · PD｜旌德点：Wikidata · CC0</div>' +
          '</div>' +
          '<aside class="geo-map__side" aria-label="地图图层与来源">' +
            '<div class="geo-map__layer-controls"><h3>真实地图图层</h3>' +
              '<label><input type="checkbox" data-map-layer-toggle="graticule" checked> 经纬网</label>' +
              '<label><input type="checkbox" data-map-layer-toggle="rivers" checked> 主要河流</label>' +
              '<label><input type="checkbox" data-map-layer-toggle="modernProvinces" checked> 现代省界参照</label>' +
              '<label><input type="checkbox" data-map-layer-toggle="historicalRelations"' + (layers.historicalRelations ? ' checked' : '') + '> 元代史料关系节点</label>' +
            '</div>' +
            '<dl class="geo-map__facts">' +
              '<div><dt>坐标系</dt><dd>WGS84 / EPSG:4326</dd></div>' +
              '<div><dt>显示投影</dt><dd>Web Mercator</dd></div>' +
              '<div><dt>历史边界</dt><dd>未绘制（资料/授权缺口）</dd></div>' +
            '</dl>' +
            '<section class="geo-map__history-panel" aria-labelledby="history-panel-title">' +
              '<div class="geo-map__history-panel-heading"><h3 id="history-panel-title">A/B｜元代行政关系</h3><span>非边界/路线</span></div>' +
              '<div class="geo-map__history-list" data-history-list></div>' +
              '<article class="geo-map__history-card" data-history-card aria-live="polite"></article>' +
            '</section>' +
            '<details class="geo-map__reference">' +
              '<summary>查看 1294 历史参考绘图（非 GIS）</summary>' +
              '<img src="' + metadata.MAP.historicalReference.path + '" alt="1294 元代行政区划参考绘图缩略图">' +
              '<p>该图没有地理坐标系，只作为可选历史图解；不会叠加或驱动主地图。</p>' +
            '</details>' +
          '</aside>' +
        '</div>' +
        '<nav class="geo-map__route" aria-label="章节历史行政关系" data-map-route></nav>' +
        '<div class="geo-map__footer">' +
          '<p><b>怎么读：</b>海岸线、省界、河流与坐标来自真实开放地理数据；“元代天下—江浙行省—宁国路—旌德县”是史料关系导航，不代表地图已掌握 1298 精确疆界。</p>' +
          '<button class="geo-map__enter" type="button" data-map-action="enter" hidden>进入旌德地点切片</button>' +
        '</div>' +
      '</section>';

    const viewport = rootElement.querySelector("[data-map-viewport]");
    const canvas = rootElement.querySelector("[data-map-canvas]");
    const context = canvas.getContext("2d");
    const coordinateReadout = rootElement.querySelector("[data-map-coordinate]");
    const scaleLine = rootElement.querySelector("[data-map-scale-line]");
    const scaleLabel = rootElement.querySelector("[data-map-scale-label]");
    const card = rootElement.querySelector("[data-map-card]");
    const route = rootElement.querySelector("[data-map-route]");
    const enter = rootElement.querySelector('[data-map-action="enter"]');
    const historyOverlay = rootElement.querySelector("[data-history-overlay]");
    const historyList = rootElement.querySelector("[data-history-list]");
    const historyCard = rootElement.querySelector("[data-history-card]");
    const jingdePlace = geodata.places.find(function (place) {
      return place.id === "WZ-GEO-PLACE-JINGDE-MODERN-01";
    });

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
      historyList.querySelectorAll("[data-history-node]").forEach(function (button) {
        const active = button.dataset.historyNode === selectedHistoryNodeId;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
      historyOverlay.querySelectorAll("[data-history-node]").forEach(function (button) {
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

    function focusStage(index, announce) {
      stageIndex = clamp(index, 0, metadata.STAGES.length - 1);
      const stage = metadata.STAGES[stageIndex];
      const historyNode = stage.historyNodeId ? historyNodeById(stage.historyNodeId) : null;
      selectedHistoryNodeId = historyNode ? historyNode.id : null;
      setView(stage.center, stage.zoom);
      card.innerHTML = '<span>章节年份 1298</span><strong>' + stage.label + '</strong><small>' + stage.detail + '</small>';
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
      zoomAt(event.deltaY > 0 ? -0.25 : 0.25, event.clientX - rectangle.left, event.clientY - rectangle.top);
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
        const location = unproject(event.clientX - rectangle.left, event.clientY - rectangle.top);
        coordinateReadout.textContent = formatCoordinate(location[0], location[1]) + " · 指针位置";
        return;
      }
      const size = worldSize();
      const deltaX = event.clientX - previousPoint[0];
      const deltaY = event.clientY - previousPoint[1];
      const centerWorldX = longitudeToWorld(center[0]) - deltaX / size;
      const centerWorldY = latitudeToWorld(center[1]) - deltaY / size;
      previousPoint = [event.clientX, event.clientY];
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
      if (!dragging) coordinateReadout.textContent = "地图中心 · " + formatCoordinate(center[0], center[1]) + " · Z" + zoom.toFixed(2);
    }

    function keyDown(event) {
      const distance = event.shiftKey ? 72 : 36;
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
      const historyCluster = event.target.closest("[data-history-cluster]");
      if (historyCluster) {
        focusStage(1, true);
        return;
      }
      const historyNodeButton = event.target.closest("[data-history-node]");
      if (historyNodeButton) {
        const nodeId = historyNodeButton.dataset.historyNode;
        const nextStageIndex = metadata.STAGES.findIndex(function (stage) { return stage.historyNodeId === nodeId; });
        if (nextStageIndex >= 0) focusStage(nextStageIndex, true);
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
      if (action === "zoom-in") zoomAt(0.35);
      if (action === "zoom-out") zoomAt(-0.35);
      if (action === "reset") focusStage(0, true);
      if (action === "enter" && typeof opts.onReadyToEnter === "function") {
        opts.onReadyToEnter({
          mapId: metadata.MAP.id,
          datasetId: geodata.datasetId,
          dataCrs: geodata.dataCrs,
          stageId: metadata.STAGES[stageIndex].id,
          historicalBoundaryGeometry: false,
          historicalRelationLayerId: historyData ? historyData.datasetId : null,
          viewedHistoryNodeIds: Array.from(viewedHistoryNodeIds),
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
    focusStage(0, false);
    requestDraw();
    rootElement.dataset.mapReady = "true";
    rootElement.dataset.mapRenderer = "geospatial-vector";

    return Object.freeze({
      destroy: destroy,
      focusStage: function (id) {
        const index = metadata.STAGES.findIndex(function (stage) { return stage.id === id; });
        if (index < 0) throw new RangeError("Unknown era map stage: " + id);
        focusStage(index, true);
      },
      getState: function () {
        return {
          mapId: metadata.MAP.id,
          datasetId: geodata.datasetId,
          renderer: "geospatial-vector",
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
