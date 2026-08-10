(function (root, factory) {
  "use strict";
  const data = root.ShanheEraMapData || (typeof require === "function" ? require("./era-map-data.js") : null);
  const api = factory(root, data);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ShanheEraMap = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root, data) {
  "use strict";

  if (!data || !data.MAP || !data.STAGES) throw new Error("ShanheEraMap requires era-map-data.js.");

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function mount(rootElement, options) {
    if (!rootElement || !rootElement.ownerDocument) throw new TypeError("ShanheEraMap.mount needs a DOM element.");
    const opts = options || {};
    const document = rootElement.ownerDocument;
    let stageIndex = 0;
    let scale = 1;
    let panX = 0;
    let panY = 0;
    let dragging = false;
    let pointerId = null;
    let previousX = 0;
    let previousY = 0;
    let destroyed = false;

    rootElement.textContent = "";
    rootElement.innerHTML =
      '<section class="era-map" aria-label="元代章节地图定位">' +
        '<div class="era-map__toolbar">' +
          '<div><span class="era-map__truth era-map__truth--b">B｜1294 元代行政区划参考图</span>' +
          '<span class="era-map__truth era-map__truth--d">D｜章节定位叠层·非历史坐标</span></div>' +
          '<div class="era-map__zoom" aria-label="地图缩放">' +
            '<button type="button" data-map-action="zoom-out" aria-label="缩小地图">−</button>' +
            '<button type="button" data-map-action="reset">复位</button>' +
            '<button type="button" data-map-action="zoom-in" aria-label="放大地图">＋</button>' +
          '</div>' +
        '</div>' +
        '<div class="era-map__viewport" data-map-viewport tabindex="0" aria-label="1294 元代行政区划参考图；可滚轮缩放或拖动">' +
          '<div class="era-map__image-layer" data-map-layer>' +
            '<img src="' + data.MAP.path + '" alt="1294 年元代行政区划开放参考图">' +
            '<div class="era-map__locator" data-map-locator aria-hidden="true"><span></span></div>' +
          '</div>' +
          '<div class="era-map__chapter-card" data-map-card>' +
            '<span>章节年份 1298</span><strong>元代天下</strong><small>从朝代地图逐级定位</small>' +
          '</div>' +
          '<div class="era-map__attribution">DannamEmpire · CC BY 4.0 · 1294 reference</div>' +
        '</div>' +
        '<nav class="era-map__route" aria-label="章节定位层级" data-map-route></nav>' +
        '<div class="era-map__footer">' +
          '<p><b>使用边界：</b>这是相近年份的现代开放绘图。聚焦圆环只作章节导航，不能读取 1298 年精确县界、坐标、道路或距离。</p>' +
          '<button class="era-map__enter" type="button" data-map-action="enter" hidden>进入旌德地点切片</button>' +
        '</div>' +
      '</section>';

    const viewport = rootElement.querySelector("[data-map-viewport]");
    const layer = rootElement.querySelector("[data-map-layer]");
    const locator = rootElement.querySelector("[data-map-locator]");
    const card = rootElement.querySelector("[data-map-card]");
    const route = rootElement.querySelector("[data-map-route]");
    const enter = rootElement.querySelector('[data-map-action="enter"]');

    route.innerHTML = data.STAGES.map(function (stage, index) {
      return '<button type="button" data-map-stage="' + index + '"><span>' + (index + 1) + '</span><b>' + stage.label + '</b><small>' + stage.detail + '</small></button>';
    }).join("");

    function applyTransform() {
      if (destroyed) return;
      layer.style.transform = "translate3d(" + panX.toFixed(1) + "px," + panY.toFixed(1) + "px,0) scale(" + scale.toFixed(3) + ")";
    }

    function focusStage(index, announce) {
      stageIndex = clamp(index, 0, data.STAGES.length - 1);
      const stage = data.STAGES[stageIndex];
      const width = viewport.clientWidth || 900;
      const height = viewport.clientHeight || 560;
      scale = stage.scale;
      panX = (0.5 - stage.x) * width * scale;
      panY = (0.5 - stage.y) * height * scale;
      locator.style.left = (stage.x * 100).toFixed(1) + "%";
      locator.style.top = (stage.y * 100).toFixed(1) + "%";
      locator.classList.toggle("is-overview", stageIndex === 0);
      card.innerHTML = '<span>章节年份 1298</span><strong>' + stage.label + '</strong><small>' + stage.detail + '</small>';
      route.querySelectorAll("button").forEach(function (button, buttonIndex) {
        const active = buttonIndex === stageIndex;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-current", active ? "step" : "false");
      });
      enter.hidden = stageIndex !== data.STAGES.length - 1;
      applyTransform();
      if (announce) card.setAttribute("aria-live", "polite");
    }

    function zoom(delta) {
      scale = clamp(scale + delta, 0.85, 5.2);
      applyTransform();
    }

    function wheel(event) {
      event.preventDefault();
      zoom(event.deltaY > 0 ? -0.18 : 0.18);
    }

    function pointerDown(event) {
      dragging = true;
      pointerId = event.pointerId;
      previousX = event.clientX;
      previousY = event.clientY;
      viewport.classList.add("is-dragging");
      if (viewport.setPointerCapture) viewport.setPointerCapture(pointerId);
    }

    function pointerMove(event) {
      if (!dragging || event.pointerId !== pointerId) return;
      panX += event.clientX - previousX;
      panY += event.clientY - previousY;
      previousX = event.clientX;
      previousY = event.clientY;
      applyTransform();
    }

    function pointerUp(event) {
      if (!dragging || event.pointerId !== pointerId) return;
      dragging = false;
      viewport.classList.remove("is-dragging");
      if (viewport.releasePointerCapture) viewport.releasePointerCapture(pointerId);
      pointerId = null;
    }

    function keyDown(event) {
      const distance = event.shiftKey ? 42 : 20;
      if (event.key === "ArrowLeft") panX += distance;
      else if (event.key === "ArrowRight") panX -= distance;
      else if (event.key === "ArrowUp") panY += distance;
      else if (event.key === "ArrowDown") panY -= distance;
      else if (event.key === "+" || event.key === "=") zoom(0.18);
      else if (event.key === "-") zoom(-0.18);
      else return;
      event.preventDefault();
      applyTransform();
    }

    function click(event) {
      const stageButton = event.target.closest("[data-map-stage]");
      if (stageButton) {
        focusStage(Number(stageButton.dataset.mapStage), true);
        return;
      }
      const actionButton = event.target.closest("[data-map-action]");
      if (!actionButton) return;
      const action = actionButton.dataset.mapAction;
      if (action === "zoom-in") zoom(0.25);
      if (action === "zoom-out") zoom(-0.25);
      if (action === "reset") focusStage(0, true);
      if (action === "enter" && typeof opts.onReadyToEnter === "function") opts.onReadyToEnter({ mapId: data.MAP.id, stageId: data.STAGES[stageIndex].id });
    }

    function resize() {
      focusStage(stageIndex, false);
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      viewport.removeEventListener("wheel", wheel);
      viewport.removeEventListener("pointerdown", pointerDown);
      viewport.removeEventListener("pointermove", pointerMove);
      viewport.removeEventListener("pointerup", pointerUp);
      viewport.removeEventListener("pointercancel", pointerUp);
      viewport.removeEventListener("keydown", keyDown);
      rootElement.removeEventListener("click", click);
      root.removeEventListener("resize", resize);
      rootElement.dataset.mapDestroyed = "true";
    }

    viewport.addEventListener("wheel", wheel, { passive: false });
    viewport.addEventListener("pointerdown", pointerDown);
    viewport.addEventListener("pointermove", pointerMove);
    viewport.addEventListener("pointerup", pointerUp);
    viewport.addEventListener("pointercancel", pointerUp);
    viewport.addEventListener("keydown", keyDown);
    rootElement.addEventListener("click", click);
    root.addEventListener("resize", resize);
    focusStage(0, false);
    rootElement.dataset.mapReady = "true";

    return Object.freeze({
      destroy: destroy,
      focusStage: function (id) {
        const index = data.STAGES.findIndex(function (stage) { return stage.id === id; });
        if (index < 0) throw new RangeError("Unknown era map stage: " + id);
        focusStage(index, true);
      },
      getState: function () {
        return { mapId: data.MAP.id, stageId: data.STAGES[stageIndex].id, scale: scale };
      },
    });
  }

  return Object.freeze({ mount: mount });
});
