(function () {
  "use strict";

  const model = window.WangZhenModel;
  const screen = document.getElementById("screen");
  const progressList = document.getElementById("progress-list");
  const progressCount = document.getElementById("progress-count");
  const runIdElement = document.getElementById("run-id");
  const inputStatusElement = document.getElementById("input-status");
  const simulationNotice = document.getElementById("simulation-notice");
  const toast = document.getElementById("toast");

  const STEP_META = [
    { id: "P00", label: "开始" },
    { id: "P01", label: "史实" },
    { id: "P02", label: "约束" },
    { id: "P03", label: "声明" },
    { id: "P04", label: "抽象" },
    { id: "P05", label: "预备" },
    { id: "P06", label: "揭示" },
    { id: "P07", label: "次序" },
    { id: "P08", label: "收束" },
    { id: "P09", label: "回看" },
    { id: "P10", label: "归档" },
  ];

  const DISCLAIMER_STEPS = new Set(["P03", "P05", "P06", "P07", "P08", "P10"]);

  const QUESTIONS = [
    {
      id: "Q1",
      prompt: "你在本体验中扮演谁？",
      options: [
        ["modern_archive_operator", "现代档案整理者 / 模型操作者"],
        ["wang_zhen", "王祯本人"],
        ["named_craft_worker", "一位史料具名的工匠"],
      ],
    },
    {
      id: "Q2",
      prompt: "WZ-C01、WZ-C02 是否见于王祯原书记载？",
      options: [
        ["not_recorded_model", "否；它们是受史实约束的项目假设"],
        ["recorded_in_original", "是；原书记录了两次比较"],
        ["unknown_but_likely", "材料未明，但很可能真实发生"],
      ],
    },
    {
      id: "Q3",
      prompt: "哪些内容不会随选择改变？",
      options: [
        ["a_layer", "A 层固定史实及其认识论标签"],
        ["c_layer", "C 层模型状态"],
        ["everything_changes", "所有内容都会改变"],
      ],
    },
    {
      id: "Q4",
      prompt: "你的选择是否造成或解释“不足一月完成百部”？",
      options: [
        ["no_causal_claim", "否；固定记载与本次推演之间没有史料支持的因果"],
        ["caused_faster", "是；合理安排让真实印刷更快"],
        ["caused_slower", "是；停顿让真实印刷更慢"],
      ],
    },
    {
      id: "Q5",
      prompt: "“投入 1”“停顿 1”是什么单位？",
      options: [
        ["abstract_no_historical_unit", "没有历史单位的模型变量"],
        ["days", "真实天数"],
        ["money", "真实钱粮成本"],
      ],
    },
    {
      id: "Q6",
      prompt: "□、纸卡和无名图标是什么？",
      options: [
        ["d_layer_symbols", "D 层抽象表现，不是史实证据"],
        ["gazetteer_text", "已佚《旌德县志》的真实正文"],
        ["restored_objects", "1298 年原物的复原"],
      ],
    },
  ];

  const PLACE_TABLEAU = [
    {
      placeId: "WZ-D-PLACE-01",
      clueId: "WZ-D-CLUE-01",
      action: "place-workshop",
      mapClass: "workshop",
      title: "书坊",
      subtitle: "木活字流程锚点",
      description: "把木活字的整理、试排与复核放在同一张流程关系图里。",
      clue: "流程关系：把“整理—试排—复核”并置，帮助观察协作环节。",
      constraintRefs: ["WZ-B01", "WZ-B04"],
      boundary: "B 锚点 WZ-B01 / WZ-B04；只约束角色权限与刷印前程序，不证明真实书坊布局。",
    },
    {
      placeId: "WZ-D-PLACE-02",
      clueId: "WZ-D-CLUE-02",
      action: "place-market",
      mapClass: "market",
      title: "市集",
      subtitle: "纸墨与人流",
      description: "用一处汇合点提醒玩家：生产还受到纸墨、劳力与需求关系影响。",
      clue: "供给关系：用纸墨、劳力与需求的汇合提示资源约束。",
      constraintRefs: ["WZ-B05"],
      boundary: "现有材料不给出成本、库存或交易现场（WZ-B05）；这里不是历史市集证据。",
    },
    {
      placeId: "WZ-D-PLACE-03",
      clueId: "WZ-D-CLUE-03",
      action: "place-wharf",
      mapClass: "wharf",
      title: "水埠",
      subtitle: "材料来路",
      description: "用无比例水路把聚落与生产相连，只表达“材料需要抵达”这一叙事关系。",
      clue: "流通关系：用一条“材料来路”连接聚落与生产。",
      constraintRefs: ["WZ-B05"],
      boundary: "WZ-B05 不提供运输数量；本证据包也没有路线、舟次或距离，所以水路只保留为 D 层构图。",
    },
    {
      placeId: "WZ-D-PLACE-04",
      clueId: "WZ-D-CLUE-04",
      action: "place-homes",
      mapClass: "homes",
      title: "宅院",
      subtitle: "生活界面",
      description: "用匿名生活模块提示生产依赖人的时间，但不补写任何居民。",
      clue: "生活关系：把日常生活与生产并置，提示工艺依赖人的时间。",
      constraintRefs: ["WZ-B01"],
      boundary: "B 锚点 WZ-B01；无具名居民、真实地址、家庭故事或建筑复原。",
    },
  ];

  const PLACE_BY_ACTION = Object.fromEntries(
    PLACE_TABLEAU.map(function (place) {
      return [place.action, place];
    }),
  );

  let toastTimer = null;
  let session = null;
  let activeEraMapController = null;
  let activeTownGameController = null;

  function randomUint32() {
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
      const values = new Uint32Array(1);
      window.crypto.getRandomValues(values);
      return values[0];
    }
    return Math.floor((Date.now() % 1000000000) + Math.random() * 1000000) >>> 0;
  }

  function randomToken() {
    return [randomUint32(), randomUint32()]
      .map(function (value) {
        return value.toString(16).padStart(8, "0");
      })
      .join("");
  }

  function createSession() {
    const token = randomToken();
    const sequence = (randomUint32() % 999999) + 1;
    const inputId = model.inputForSequence(sequence);
    const created = {
      runId: "WZ-LOCAL-" + token,
      participantCode: "T-" + token.slice(0, 6).toUpperCase(),
      sequence: sequence,
      step: 0,
      eventSequence: 0,
      startedAtPerformance: null,
      inputId: inputId,
      inputRevealed: false,
      disclaimerAcknowledged: false,
      disclaimerRenderEvents: [],
      placeExploration: {
        viewedPlaceIds: [],
        clueIds: [],
        activePlaceId: null,
      },
      historicalRelationExploration: {
        viewedNodeIds: [],
        viewedRelationIds: [],
        sourceIds: [],
      },
      eraMapExperience: {
        viewedModeIds: ["geographic"],
        modeSwitchCount: 0,
        historicalIllustrationInteracted: false,
      },
      choiceC01: null,
      choiceC02: null,
      closureDone: false,
      states: {
        initial: model.initialState(),
        afterC01: null,
        immediateAfterC02: null,
        afterClose: null,
      },
      ruleTrace: [],
      events: [],
      aSnapshotRepeatedAtP09: false,
      understandingAnswers: null,
      completionStatus: "in_progress",
      gateStatus: "pending_external_tests",
      record: null,
      fatalError: null,
    };

    session = created;
    recordEvent("input_locked", {
      scenario_input_id: inputId,
      assignment_rule: "odd_sequence_INPUT-01_even_sequence_INPUT-02",
      input_lock_sequence: sequence,
    });
    return created;
  }

  function elapsedMilliseconds() {
    if (!session || session.startedAtPerformance === null) {
      return 0;
    }
    return Math.max(0, Math.round(performance.now() - session.startedAtPerformance));
  }

  function recordEvent(event, details) {
    session.eventSequence += 1;
    session.events.push(
      Object.assign(
        {
          seq: session.eventSequence,
          step: STEP_META[session.step].id,
          event: event,
          elapsed_ms: elapsedMilliseconds(),
        },
        details || {},
      ),
    );
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function stepHeader(stepId, kicker, title, description, hero) {
    const headingClass = hero ? "hero-title" : "";
    return (
      '<header class="screen-header">' +
      '<p class="step-kicker">' +
      escapeHtml(stepId + " · " + kicker) +
      "</p>" +
      '<h1 class="' +
      headingClass +
      '" tabindex="-1">' +
      escapeHtml(title) +
      "</h1>" +
      (description ? "<p>" + escapeHtml(description) + "</p>" : "") +
      "</header>"
    );
  }

  function layerBlock(layer, title, body, extraClass) {
    const normalized = layer.toLowerCase();
    return (
      '<section class="layer-block layer-' +
      normalized +
      "-block " +
      (extraClass || "") +
      '">' +
      '<div class="layer-heading">' +
      '<span class="layer-tag layer-' +
      normalized +
      '">' +
      escapeHtml(layer) +
      "</span>" +
      "<h3>" +
      escapeHtml(title) +
      "</h3>" +
      "</div>" +
      body +
      "</section>"
    );
  }

  function aiBoundary(allowed, forbidden) {
    return (
      '<details class="ai-boundary">' +
      "<summary>本步 AI 边界 · 当前运行时 AI 已关闭</summary>" +
      "<dl>" +
      "<div><dt>允许</dt><dd>" +
      escapeHtml(allowed) +
      "</dd></div>" +
      "<div><dt>禁止</dt><dd>" +
      escapeHtml(forbidden) +
      "</dd></div>" +
      "</dl>" +
      "</details>"
    );
  }

  function sourceLink(label, path) {
    return (
      '<a class="source-inline" href="' +
      escapeHtml(path) +
      '">依据：' +
      escapeHtml(label) +
      "</a>"
    );
  }

  function actionButton(label, action, style, disabled) {
    return (
      '<button class="button button-' +
      (style || "primary") +
      '" type="button" data-action="' +
      escapeHtml(action) +
      '"' +
      (disabled ? " disabled" : "") +
      ">" +
      escapeHtml(label) +
      "</button>"
    );
  }

  function stateGrid(state, title, previousState) {
    const items = model.STATE_ORDER.map(function (key) {
      const value = Number(state[key]);
      const previousValue = previousState ? Number(previousState[key]) : value;
      const changed = previousState && previousValue !== value;
      return (
        '<div class="state-item' +
        (changed ? " is-changed" : "") +
        '">' +
        "<dt>" +
        escapeHtml(model.STATE_LABELS[key]) +
        "</dt>" +
        "<dd><span class=\"state-value\">" +
        value +
        '</span><span class="state-unit">模型值<br>无历史单位</span></dd>' +
        (changed
          ? '<span class="state-change">本步变化：' + previousValue + " → " + value + "</span>"
          : '<span class="state-change is-stable">本步未变</span>') +
        "</div>"
      );
    }).join("");

    return (
      '<section class="state-section">' +
      "<h3>" +
      escapeHtml(title) +
      "</h3>" +
      '<dl class="state-grid">' +
      items +
      "</dl>" +
      "</section>"
    );
  }

  function stateVector(state) {
    return model.stateToArray(state).join(" / ");
  }

  function choiceOption(group, id, title, benefit, cost) {
    return (
      '<label class="choice-option">' +
      '<input type="radio" name="' +
      escapeHtml(group) +
      '" value="' +
      escapeHtml(id) +
      '">' +
      '<span class="choice-card">' +
      '<span class="choice-id">' +
      escapeHtml(id) +
      "</span>" +
      '<span class="choice-title">' +
      escapeHtml(title) +
      "</span>" +
      '<span class="choice-feedback" aria-hidden="true"><span class="choice-feedback-idle">选择此方案</span><span class="choice-feedback-selected">已选择 · 尚未锁定</span></span>' +
      '<dl class="tradeoff">' +
      "<div><dt>收益</dt><dd>" +
      escapeHtml(benefit) +
      "</dd></div>" +
      "<div><dt>代价</dt><dd>" +
      escapeHtml(cost) +
      "</dd></div>" +
      "</dl>" +
      "</span>" +
      "</label>"
    );
  }

  function markDisclaimer(stepId) {
    if (!DISCLAIMER_STEPS.has(stepId)) {
      return;
    }
    if (!session.disclaimerRenderEvents.includes(stepId)) {
      session.disclaimerRenderEvents.push(stepId);
      recordEvent("disclaimer_rendered", { disclaimer_step: stepId });
    }
  }

  function placeIsViewed(placeId) {
    return session.placeExploration.viewedPlaceIds.includes(placeId);
  }

  function placeNode(place) {
    const viewed = placeIsViewed(place.placeId);
    const selected = session.placeExploration.activePlaceId === place.placeId;
    return (
      '<button class="place-node place-node--' +
      escapeHtml(place.mapClass) +
      (viewed ? " is-visited" : "") +
      (selected ? " is-selected" : "") +
      '" type="button" data-action="' +
      escapeHtml(place.action) +
      '" data-place-id="' +
      escapeHtml(place.placeId) +
      '" aria-controls="place-inspector place-exploration-status' +
      '" aria-pressed="' +
      (selected ? "true" : "false") +
      '"><b>' +
      escapeHtml(place.title) +
      "</b><small>" +
      escapeHtml(place.subtitle) +
      '</small><span class="place-node__status">' +
      (viewed ? "已查看" : "查看地点") +
      "</span></button>"
    );
  }

  function activePlaceCardMarkup(place) {
    if (!place) {
      return (
        '<span class="layer-tag layer-d">D</span>' +
        '<div class="place-inspector__body"><strong>从地图选择一个地点</strong>' +
        "<p>每个地点会给出一条抽象关系线索，并同时显示它不能证明什么。</p>" +
        '<div class="place-inspector__boundary"><span class="layer-tag layer-b">B</span>' +
        "<p>地点探索不是史实证据；不查看也不会阻断后续材料与推演。</p></div></div>"
      );
    }

    return (
      '<span class="layer-tag layer-d">D</span>' +
      '<div class="place-inspector__body"><div class="place-inspector__title">' +
      "<strong>" +
      escapeHtml(place.title) +
      " · 叙事地点卡</strong>" +
      '<span class="place-inspector__place-id">' +
      escapeHtml(place.placeId) +
      "</span></div><p>" +
      escapeHtml(place.description) +
      "</p>" +
      '<div class="place-clue"><span class="layer-tag layer-d">D</span><div><strong>抽象关系线索 · ' +
      escapeHtml(place.clueId) +
      "</strong><p>" +
      escapeHtml(place.clue) +
      "</p></div></div>" +
      '<div class="place-inspector__boundary"><span class="layer-tag layer-b">B</span><div><strong>史实约束边界</strong><p>' +
      escapeHtml(place.boundary) +
      "</p></div></div>" +
      "<small>非 1298 年现场复原，也不是新增历史证据。</small></div>"
    );
  }

  function placeExplorationMarkup() {
    const viewed = session.placeExploration.viewedPlaceIds;
    const clues = session.placeExploration.clueIds;
    const clueItems = PLACE_TABLEAU.filter(function (place) {
      return clues.includes(place.clueId);
    })
      .map(function (place) {
        return (
          '<li><span class="clue-chip"><span class="layer-tag layer-d">D</span><span><strong>' +
          escapeHtml(place.title) +
          "</strong><small>" +
          escapeHtml(place.clueId) +
          "</small></span></span></li>"
        );
      })
      .join("");

    return (
      '<section class="place-exploration-status" id="place-exploration-status" aria-label="地点探索进度">' +
      '<div class="place-exploration-status__head"><div><span class="eyebrow">本次地点探索</span><h3>已查看 ' +
      viewed.length +
      " / " +
      PLACE_TABLEAU.length +
      " 个地点</h3></div>" +
      '<span class="clue-count">D 层线索 ' +
      clues.length +
      " / " +
      PLACE_TABLEAU.length +
      "</span></div>" +
      (clueItems
        ? '<ul class="clue-ledger" aria-label="已收集抽象线索">' + clueItems + "</ul>"
        : '<p class="place-exploration-empty">尚未收集抽象线索；可以直接继续，也可以先查看任意地点。</p>') +
      '<p class="place-exploration-boundary"><span class="layer-tag layer-d">D</span>线索只帮助理解地点关系。' +
      '<span class="layer-tag layer-b">B</span>查看数量不解锁内容，不改变 A 层史实、锁定输入或规则结算。</p>' +
      "</section>"
    );
  }

  function placeStartLabel() {
    return "开始查看材料";
  }

  function updatePlaceExplorationUi(place) {
    const inspector = screen.querySelector("#place-inspector");
    if (inspector) {
      inspector.innerHTML = activePlaceCardMarkup(place);
    }

    const status = screen.querySelector("#place-exploration-status");
    if (status) {
      status.outerHTML = placeExplorationMarkup();
    }

    screen.querySelectorAll(".place-node").forEach(function (node) {
      const nodePlaceId = node.getAttribute("data-place-id");
      const viewed = placeIsViewed(nodePlaceId);
      const active = nodePlaceId === place.placeId;
      node.classList.toggle("is-visited", viewed);
      node.classList.toggle("is-selected", active);
      node.setAttribute("aria-pressed", active ? "true" : "false");
      const state = node.querySelector(".place-node__status");
      if (state) {
        state.textContent = viewed ? "已查看" : "查看地点";
      }
    });

    const start = screen.querySelector('[data-action="start"]');
    if (start) {
      start.textContent = placeStartLabel();
    }
  }

  function explorePlace(place, source) {
    if (!place) {
      return { firstView: false, viewedCount: session.placeExploration.viewedPlaceIds.length };
    }

    const firstView = !placeIsViewed(place.placeId);
    session.placeExploration.activePlaceId = place.placeId;

    if (firstView) {
      session.placeExploration.viewedPlaceIds.push(place.placeId);
      session.placeExploration.clueIds.push(place.clueId);
      recordEvent("place_viewed", {
        place_id: place.placeId,
        source: source || "accessible_list",
        layer: "D",
        evidence_claim: false,
        gate_effect: "none",
        a_layer_effect: "none",
        ruleset_effect: "none",
      });
      recordEvent("d_clue_collected", {
        place_id: place.placeId,
        clue_id: place.clueId,
        source: source || "accessible_list",
        layer: "D",
        b_boundary_displayed: true,
        evidence_claim: false,
        gate_effect: "none",
        a_layer_effect: "none",
        ruleset_effect: "none",
      });
    }

    updatePlaceExplorationUi(place);
    showToast(
      firstView
        ? place.title + "：已收集 1 条 D 层抽象线索。"
        : place.title + "：地点卡已重新展开。",
    );
    return {
      firstView: firstView,
      viewedCount: session.placeExploration.viewedPlaceIds.length,
      clueCount: session.placeExploration.clueIds.length,
    };
  }

  function destroyEntryVisuals() {
    if (activeEraMapController && typeof activeEraMapController.destroy === "function") {
      activeEraMapController.destroy();
    }
    if (activeTownGameController && typeof activeTownGameController.destroy === "function") {
      activeTownGameController.destroy();
    }
    activeEraMapController = null;
    activeTownGameController = null;
  }

  function showTownGame() {
    const section = screen.querySelector("#town-game-section");
    const root = screen.querySelector("#town-game-root");
    if (!section || !root) {
      return;
    }
    section.hidden = false;
    section.setAttribute("data-revealed", "true");

    if (!activeTownGameController && window.ShanheTownGame) {
      activeTownGameController = window.ShanheTownGame.mount(root, {
        onExplore: function (placeId) {
          const place = PLACE_TABLEAU.find(function (item) {
            return item.placeId === placeId;
          });
          return explorePlace(place, "town_game_proximity");
        },
      });
    }
  }

  function mountEntryVisuals() {
    const mapRoot = screen.querySelector("#era-map-root");
    if (mapRoot && window.ShanheEraMap) {
      activeEraMapController = window.ShanheEraMap.mount(mapRoot, {
        onMapModeChanged: function (payload) {
          const experience = session.eraMapExperience;
          if (!experience.viewedModeIds.includes(payload.modeId)) {
            experience.viewedModeIds.push(payload.modeId);
          }
          experience.modeSwitchCount += 1;
          recordEvent("era_map_mode_changed", {
            mode_id: payload.modeId,
            reference_id: payload.referenceId,
            georeferenced: payload.georeferenced,
            historical_boundary_geometry: null,
            gate_effect: "none",
          });
        },
        onHistoricalIllustrationInteracted: function (payload) {
          if (session.eraMapExperience.historicalIllustrationInteracted) return;
          session.eraMapExperience.historicalIllustrationInteracted = true;
          recordEvent("historical_illustration_interacted", {
            reference_id: payload.referenceId,
            interactive_asset_id: payload.interactiveAssetId,
            interaction_kind: payload.interactionKind,
            georeferenced: false,
            data_crs: null,
            historical_boundary_geometry: null,
            gate_effect: "none",
          });
        },
        onHistoricalNodeViewed: function (payload) {
          const exploration = session.historicalRelationExploration;
          if (exploration.viewedNodeIds.includes(payload.nodeId)) return;
          exploration.viewedNodeIds.push(payload.nodeId);
          payload.relationIds.forEach(function (relationId) {
            if (!exploration.viewedRelationIds.includes(relationId)) exploration.viewedRelationIds.push(relationId);
          });
          if (!exploration.sourceIds.includes(payload.sourceId)) exploration.sourceIds.push(payload.sourceId);
          recordEvent("historical_relation_viewed", {
            node_id: payload.nodeId,
            relation_ids: payload.relationIds.slice(),
            source_id: payload.sourceId,
            anchor_qid: payload.anchorQid,
            historical_coordinate_claim: false,
            gate_effect: "none",
          });
        },
        onReadyToEnter: function () {
          showTownGame();
          const section = screen.querySelector("#town-game-section");
          if (section) {
            section.scrollIntoView({ block: "start", behavior: "smooth" });
          }
        },
      });
    }
  }

  function renderP00() {
    return (
      stepHeader(
        "P00",
        "地点入口",
        "字在轮上",
        "章节 E：真实地理地图 · 元代历史绘图 · 旌德地点切片",
        true,
      ) +
      '<div class="hero-status">' +
      '<span class="gate-badge">G3-P 测试中</span>' +
      '<span class="layer-tag layer-d">D｜AI 生成叙事背景·非史实复原</span>' +
      "</div>" +
      '<p class="hero-copy">可在“真实地理”与“元代地图”之间切换：前者提供真实经纬度、河流和现代省界参照；后者把 1294 年开放历史绘图变成可缩放、可点选的本地矢量地图。两者共同联动《元史》可证的江浙行省—宁国路—旌德县关系，但都不伪造 1298 精确疆界。</p>' +
      '<section class="era-entry" aria-labelledby="era-entry-title">' +
      '<div class="era-entry__heading"><div><span class="eyebrow">朝代双地图入口</span><h2 id="era-entry-title">元代 · 1298 年章节定位</h2></div>' +
      '<div class="era-entry__labels"><span class="layer-tag layer-a">A｜《元史》行政关系</span><span class="layer-tag layer-b">B｜现代开放地理锚点</span><span class="layer-tag layer-d">D｜连线表现·非边界路线</span></div></div>' +
      '<div id="era-map-root" class="era-map-mount"><p>正在装载本地 WGS84 矢量地图……</p></div>' +
      '<p class="era-entry__boundary"><strong>边界：</strong>“真实地理”由 Natural Earth 与 Wikidata 绘制，可读取经纬度和比例尺，但不是元代疆界；“元代地图”来自 1294 开放历史绘图，可独立平移、缩放和点选江浙关系，但无 CRS、不是 1298 精确测绘。现有可靠元代边界 GIS 门禁仍失败关闭。</p>' +
      '<button class="button button-secondary" type="button" data-action="enter-town">跳过地图引导，直接进入地点切片</button>' +
      '</section>' +
      '<section class="town-game-section" id="town-game-section" hidden aria-labelledby="town-game-title">' +
      '<div class="town-game-section__heading"><div><span class="eyebrow">可玩地点切片</span><h2 id="town-game-title">旌德 · 书坊与水路</h2></div>' +
      '<span class="layer-tag layer-d">D｜游戏化地点·非 1298 现场复原</span></div>' +
      '<p>用方向键或 WASD 移动；靠近地点后按 E / 空格查看。角色、地形与建筑是获许可游戏资源及抽象构图，不是元代实景复原。</p>' +
      '<div id="town-game-root" class="town-game-mount"><p>正在装载本地游戏地点……</p></div>' +
      '<details class="accessible-place-list"><summary>键盘或无 Canvas 的地点列表</summary><div class="accessible-place-list__grid">' +
      PLACE_TABLEAU.map(placeNode).join("") +
      '</div></details>' +
      '<div class="place-inspector" id="place-inspector">' +
      activePlaceCardMarkup(
        PLACE_TABLEAU.find(function (place) {
          return place.placeId === session.placeExploration.activePlaceId;
        }),
      ) +
      "</div>" +
      placeExplorationMarkup() +
      '<p class="place-tableau__hint">地图与地点切片服务于章节定位和互动，不新增史实，也不改变后续输入与规则。</p>' +
      '</section>' +
      '<div class="action-row">' +
      actionButton(placeStartLabel(), "start", "primary") +
      '<span class="place-start-note">地点探索不设门槛；查看 0–4 个地点都进入相同的史实与推演流程。</span>' +
      "</div>" +
      aiBoundary("无；使用固定模板。", "改写身份、把页面称为历史现场或声称门禁已经通过。")
    );
  }

  function renderP01() {
    const aBody =
      "<p><strong>王祯跋自述：</strong>任宣州旌德县尹时，因书稿字多难刊，他以自己的构想命匠创制活字。跋称制作历时两年；试印本县志约六万余字，不到一月完成百部，效果“一如刊板”。</p>" +
      "<p><strong>权威二手定位：</strong>1298 年是权威二手资料的定年；王祯跋本身没有这一纪年。</p>" +
      "<p><strong>材料存续边界：</strong>《旌德县志》已佚。现有材料不能提供其正文、版式或具体缺字。</p>" +
      "<p><strong>以上 A 卡不会随玩家选择改变。</strong></p>";

    return (
      stepHeader("P01", "固定史实", "先把不会改变的内容锁住", "这里呈现的是材料记载与来源性质，不是玩家目标。") +
      layerBlock("A", "A｜固定史实", aBody) +
      sourceLink(
        "G2-E 证据契约与纸面原型",
        "../../docs/research/chapter-e-wang-zhen-evidence-contract-v0.1-cn.md",
      ) +
      '<div class="action-row">' +
      actionButton("查看材料允许模型做什么", "next", "primary") +
      "</div>" +
      aiBoundary(
        "仅依据 WZ-A01–A04 做短释义，并保留“王祯自述”“权威二手定年”。",
        "王祯第一人称、补写动机、日期、作坊、县志正文或把作者自述升级为独立证实。",
      )
    );
  }

  function renderP02() {
    const body =
      '<ul class="constraint-list">' +
      "<li><strong>WZ-B01：</strong>王祯可提出总体方案并命匠；具体写样、刻字、取字、刷印由未具名职能人员完成。</li>" +
      "<li><strong>WZ-B02：</strong>常用字可以多备；遇到缺字仍须补刻，两种机制都不能删除。</li>" +
      "<li><strong>WZ-B03：</strong>监韵编号、两轮分类、一人唱号、一人取字属于固定结构。</li>" +
      "<li><strong>WZ-B04：</strong>当前版刷印前必须完成校平、固紧并顺行竖刷。</li>" +
      "<li><strong>WZ-B05：</strong>材料没有人员数、真实工时、成本、库存比例或废品率。</li>" +
      "</ul>" +
      "<p><strong>这些约束说明模型中什么可行，不证明王祯真实比较过接下来的选项。</strong></p>";

    return (
      stepHeader("P02", "史实约束", "材料规定边界，但不替玩家制造史实", "接下来的每个模型选项都必须同时遵守这些锁定条件。") +
      layerBlock("B", "B｜史实约束", body) +
      sourceLink(
        "互动切片契约第 4 节",
        "../../docs/research/chapter-e-wang-zhen-interaction-contract-v0.1-cn.md",
      ) +
      '<div class="action-row">' +
      actionButton("继续查看推演声明", "next", "primary") +
      "</div>" +
      aiBoundary(
        "解释某项 B 如何约束 C。",
        "断言并列方案真实发生、推断最优策略，或增加人员、工时、成本和废品率。",
      )
    );
  }

  function renderP03() {
    const body =
      "<p>接下来不是复原一段历史，而是运行一个受史料约束的模型。你的选择只改变本次模型状态；它不能说明王祯实际这样做过，也不会改变固定史实。</p>";

    return (
      stepHeader("P03", "不可跳过的确认", "进入推演前，先确认它不是什么", "这项确认会写入匿名会话记录。") +
      layerBlock("C", "C｜假设推演·非史实记载", body) +
      '<label class="gate-check">' +
      '<input id="disclaimer-check" type="checkbox">' +
      "<span><strong>我明白：</strong>接下来的选择不是王祯的历史选择，也不会改写固定史实。</span>" +
      "</label>" +
      '<div class="action-row">' +
      actionButton("进入假设推演", "accept-disclaimer", "primary", true) +
      "</div>" +
      aiBoundary("无；使用固定模板。", "改写、缩短、折叠或代替这份声明。")
    );
  }

  function renderP04() {
    const body =
      "<p>无比例排字台、空白字格、纸卡与无名职能图标只用于呈现流程，不是 1298 年作坊、设备、人物或《旌德县志》页面的复原。</p>";

    return (
      stepHeader("P04", "抽象表现", "看见流程，不冒充复原", "界面只承担说明与操作，不承担史实证明。") +
      layerBlock("D", "D｜抽象表现·非复原", body) +
      '<div class="state-section">' +
      "<h3>本地试玩台只使用</h3>" +
      '<div class="track-grid">' +
      '<div class="track-card"><h3>空白字格</h3><p>只代表尚未具体化的模型类别。</p></div>' +
      '<div class="track-card"><h3>抽象状态</h3><p>只有 0 / 1，没有历史时间、钱粮或产量单位。</p></div>' +
      "</div></div>" +
      '<div class="action-row">' +
      actionButton("查看第一项模型权衡", "next", "primary") +
      "</div>" +
      aiBoundary("仅使用批准词表提示“抽象、非复原”。", "生成环境细节、具名人物、对白、地图、尺寸或古籍页面。")
    );
  }

  function renderP05() {
    const cBody =
      "<p><strong>B 层依据：</strong>WZ-B02、WZ-B05。</p>" +
      "<p><strong>额外假设：</strong>本次模型有一枚准备令牌，并已预先锁定一种尚未揭示的需求类别。令牌和类别都没有历史单位，也不代表县志真实文字。</p>";

    return (
      stepHeader("P05", "第一项 C 层选择", "在预备与应变之间安排一次投入", "输入已经锁定，但要到下一步才会揭示。") +
      layerBlock("C", "C｜假设推演·非史实记载", cBody) +
      '<fieldset class="choice-fieldset">' +
      "<legend>选择你愿意承担的模型代价；没有总分，也没有历史正确答案。</legend>" +
      '<div class="choice-grid">' +
      choiceOption(
        "c01",
        "WZ-C01-A",
        "追加一组常用字预备",
        "若输入为重复常用类，可避免一次模型停顿。",
        "固定产生前置投入 1；若输入为未收字类，还会产生停顿与未用冗余。",
      ) +
      choiceOption(
        "c01",
        "WZ-C01-B",
        "不追加，按需处理",
        "前置投入 0、未用冗余 0。",
        "无论输入类别，本轮都产生流程停顿 1，随后仍按 B 层规则处理。",
      ) +
      "</div></fieldset>" +
      '<div class="action-row">' +
      actionButton("锁定本次推演方案", "commit-c01", "primary", true) +
      "</div>" +
      aiBoundary(
        "中性重述两边已经显示的收益与代价。",
        "推荐、猜测隐藏输入、计算结果，或称某项为王祯实际做法。",
      )
    );
  }

  function renderP06() {
    const input = model.INPUTS[session.inputId];
    const state = session.states.afterC01;
    const body =
      "<p>该输入在 WZ-C01 选择之前已经登记，只用于本次模型。输入的语义属于 C 层；下方卡面只属于 D 层。</p>";

    return (
      stepHeader("P06", "输入揭示与结算", "现在才揭示已经锁定的输入", "规则先结算，解释后发生；结果不是对玩家的评分。") +
      layerBlock("C", "C｜假设场景输入·非史实记载", body) +
      '<div class="input-reveal">' +
      '<div class="input-symbol" aria-label="D 层抽象卡面符号">' +
      escapeHtml(input.symbol) +
      "</div>" +
      "<div>" +
      '<span class="layer-tag layer-d">D｜卡面符号·非复原</span>' +
      "<h3>" +
      escapeHtml(input.id + " · " + input.label) +
      "</h3>" +
      "<p>符号不代表已佚县志中的真实文字。</p>" +
      "</div></div>" +
      stateGrid(state, "WZ-R-C01-v1 结算后的六项模型状态", session.states.initial) +
      layerBlock(
        "C",
        "C｜本次模型结果",
        "<p>这只说明本次模型中的投入、停顿与冗余，不是实际工时、库存、损耗或历史评价。</p>",
      ) +
      '<div class="action-row">' +
      actionButton("进入第二项模型权衡", "next", "primary") +
      "</div>" +
      aiBoundary(
        "规则完成后，使用“在本次推演中”解释既定状态。",
        "选输入、修改数值、换算真实时间/成本，或把卡面说成真实缺字。",
      )
    );
  }

  function renderP07() {
    const body =
      "<p><strong>B 层依据：</strong>WZ-B03、WZ-B04、WZ-B05。</p>" +
      "<p><strong>额外假设：</strong>本检查点只有一枚统筹令牌。两项工作最终都必须完成，你只决定先处理哪一项。</p>" +
      "<p><strong>硬约束：</strong>当前版在校平确认前始终锁定，不能刷印；唱号取字结构也不能改换。</p>";

    return (
      stepHeader("P07", "第二项 C 层选择", "先关闭当前版，还是先推进后续队列", "这不是“校平或不校平”，只是两项合规工作的次序推演。") +
      layerBlock("C", "C｜假设推演·非史实记载", body) +
      '<fieldset class="choice-fieldset">' +
      "<legend>选择本检查点先使用统筹令牌的位置。</legend>" +
      '<div class="choice-grid">' +
      choiceOption(
        "c02",
        "WZ-C02-A",
        "先完成当前版校平",
        "当前版可刷 1，未关闭校平项 0。",
        "后续队列本检查点保持 0。",
      ) +
      choiceOption(
        "c02",
        "WZ-C02-B",
        "先推进后续唱号取字",
        "后续队列先推进为 1。",
        "当前版继续锁定，未关闭校平项保持 1。",
      ) +
      "</div></fieldset>" +
      '<div class="action-row">' +
      actionButton("锁定本次推演方案", "commit-c02", "primary", true) +
      "</div>" +
      aiBoundary(
        "解释“当前版可刷”与“后续队列”的模型差异。",
        "声称原书记载过两种时序、允许未校平刷印，或生成真实版框/人员安排。",
      )
    );
  }

  function renderP08BeforeClose() {
    return (
      stepHeader("P08", "即时状态与固定收束", "先记录选择造成的临时差异", "下一动作不是第三项选择，而是关闭所有路径共同必须完成的步骤。") +
      stateGrid(session.states.immediateAfterC02, "WZ-R-C02-v1 结算后的即时状态", session.states.afterC01) +
      '<section class="fixed-closure">' +
      '<div class="layer-heading"><span class="layer-tag layer-c">C</span><h3>C｜固定流程收束·不是玩家选择</h3></div>' +
      (session.choiceC02 === "WZ-C02-A"
        ? "<p>你已经先完成当前版校平。下一检查点固定推进后续唱号取字。</p>"
        : "<p>你已经先推进后续唱号取字。下一检查点固定完成校平，之后才解除刷印锁定。</p>") +
      "<p>所有路径关闭后的后三项都必须是：当前版可刷 1 / 后续队列 1 / 未关闭校平项 0。</p>" +
      "</section>" +
      '<div class="action-row">' +
      actionButton("执行固定收束", "close-remaining", "primary") +
      "</div>" +
      aiBoundary(
        "解释已经结算的即时状态。",
        "把固定收束伪装成第三选择，补算概率，或允许未校平状态刷印。",
      )
    );
  }

  function renderP08AfterClose() {
    const alternateC01Id = model.otherC01(session.choiceC01);
    const alternateC02Id = model.otherC02(session.choiceC02);
    const alternateC01 = model.applyC01(session.states.initial, session.inputId, alternateC01Id);
    const alternateC02 = model.applyC02(session.states.afterC01, alternateC02Id);
    const alternateClosed = model.closeRemainingStep(alternateC02);

    return (
      stepHeader("P08", "固定收束已完成", "过程次序不同，合规边界相同", "替代路径只在同一输入下复算，不表示历史可能性排名。") +
      stateGrid(session.states.afterClose, "WZ-R-CLOSE-v1 关闭后的模型状态", session.states.immediateAfterC02) +
      '<div class="path-grid">' +
      '<article class="path-card">' +
      "<h3>本次选择路径</h3>" +
      "<p>" +
      escapeHtml(session.choiceC01 + " → " + session.choiceC02) +
      "</p>" +
      "<p>即时：" +
      escapeHtml(stateVector(session.states.immediateAfterC02)) +
      "</p>" +
      "<p>关闭后：" +
      escapeHtml(stateVector(session.states.afterClose)) +
      "</p>" +
      "</article>" +
      '<article class="path-card">' +
      "<h3>未发生的模型路径</h3>" +
      "<p>同一输入下，另一 C01 结果：" +
      escapeHtml(alternateC01Id + " · " + stateVector(alternateC01)) +
      "</p>" +
      "<p>同一已选 C01 下，另一 C02 即时结果：" +
      escapeHtml(alternateC02Id + " · " + stateVector(alternateC02)) +
      "</p>" +
      "<p>替代次序关闭后：" +
      escapeHtml(stateVector(alternateClosed)) +
      "</p>" +
      "</article>" +
      "</div>" +
      '<p class="completion-note">最终状态趋同是有意设计：选择改变过程次序和临时压力，不改变固定史实。</p>' +
      '<div class="action-row">' +
      actionButton("查看固定史实回看", "next", "primary") +
      "</div>" +
      aiBoundary(
        "比较同一输入下已经计算的模型状态。",
        "使用胜负/历史可能性排名，或把模型状态换算成真实时间、成本和产量。",
      )
    );
  }

  function renderP08() {
    return session.closureDone ? renderP08AfterClose() : renderP08BeforeClose();
  }

  function renderP09() {
    const aBody =
      "<p>王祯跋自述的两年制作、约六万余字、不足一月百部及“一如刊板”没有因本次推演改变。</p>" +
      "<p>现有材料没有记载王祯是否作过 WZ-C01、WZ-C02 中的具体安排。不得把本次模型路径解释为上述试印结果的原因。</p>" +
      "<p><strong>固定快照：</strong>" +
      escapeHtml(model.A_SNAPSHOT.id) +
      "<br><strong>SHA-256：</strong>" +
      escapeHtml(model.A_SNAPSHOT.sha256) +
      "</p>";
    const bBody =
      "<p>常用字多备、缺字补刻、唱号取字、校平、固紧和顺行竖刷仍是每条路径共同遵守的边界。</p>";

    return (
      stepHeader("P09", "固定史实回看", "你的路径停在模型里，史实快照保持原样", "这里不使用“因此”“所以”或“得益于”连接 A 与 C。") +
      layerBlock("A", "A｜固定史实", aBody) +
      layerBlock("B", "B｜共同约束", bBody) +
      '<div class="action-row">' +
      actionButton("进入四轨归档", "next", "primary") +
      "</div>" +
      aiBoundary("无；使用固定模板。", "改写固定快照、加入因果连接，或声称王祯实际作过本次安排。")
    );
  }

  function fourTrackReplay() {
    return (
      '<div class="track-grid">' +
      '<article class="track-card"><div class="layer-heading"><span class="layer-tag layer-a">A</span><h3>A｜史实轨</h3></div><p>WZ-A01–A04 与未变的固定快照。</p></article>' +
      '<article class="track-card"><div class="layer-heading"><span class="layer-tag layer-b">B</span><h3>B｜约束轨</h3></div><p>本次引用的 WZ-B01–B05。</p></article>' +
      '<article class="track-card"><div class="layer-heading"><span class="layer-tag layer-c">C</span><h3>C｜推演轨·非史实记载</h3></div><p>输入 ID、两个选择、规则版本、即时状态与关闭后状态。</p></article>' +
      '<article class="track-card"><div class="layer-heading"><span class="layer-tag layer-d">D</span><h3>D｜表现轨·非复原</h3></div><p>纸卡、□、无比例布局、无名图标与时间压缩。</p></article>' +
      "</div>"
    );
  }

  function quizMarkup() {
    const fields = QUESTIONS.map(function (question) {
      const options = question.options
        .map(function (option) {
          return (
            '<label class="choice-option">' +
            '<input type="radio" name="' +
            escapeHtml(question.id) +
            '" value="' +
            escapeHtml(option[0]) +
            '">' +
            '<span class="choice-card"><span class="choice-title">' +
            escapeHtml(option[1]) +
            "</span></span>" +
            "</label>"
          );
        })
        .join("");
      return (
        '<fieldset class="quiz-fieldset">' +
        "<legend>" +
        escapeHtml(question.id + " · " + question.prompt) +
        "</legend>" +
        '<div class="choice-grid">' +
        options +
        "</div>" +
        "</fieldset>"
      );
    }).join("");
    return '<form id="understanding-form" class="quiz-list">' + fields + "</form>";
  }

  function renderP10Pending() {
    return (
      stepHeader("P10", "四轨归档", "把史实、约束、推演和表现分开保存", "完成理解检查后可复制或下载匿名会话记录。") +
      fourTrackReplay() +
      '<p class="completion-note">史实没有因本次推演而改变；以上结果只属于本次模型会话。王祯是否作过这些具体安排，现有材料没有记载。</p>' +
      '<section aria-labelledby="quiz-heading">' +
      '<div class="screen-header"><p class="step-kicker">待人工复核</p><h2 id="quiz-heading">无提示理解检查</h2><p>网页只记录结构化答案，不自动判定 G3-P 通过，也不收集自由文本或身份信息。</p></div>' +
      quizMarkup() +
      "</section>" +
      '<div class="action-row">' +
      actionButton("生成匿名会话记录", "complete-session", "primary", true) +
      "</div>" +
      aiBoundary(
        "无；答案只按选项 ID 原样记录，等待人工复核。",
        "提示答案、自动宣称通过、删除层级标签或把 C 写入 A。",
      )
    );
  }

  function renderP10Complete() {
    const recordText = JSON.stringify(session.record, null, 2);
    return (
      stepHeader("P10", "匿名记录已生成", "本次会话完成，G3-P 仍在测试中", "这是一条待人工复核的单次记录，不代表双人复算或五人测试已经通过。") +
      fourTrackReplay() +
      '<p class="completion-note">史实没有因本次推演而改变；以上结果只属于本次模型会话。王祯是否作过这些具体安排，现有材料没有记载。</p>' +
      '<section class="record-panel" aria-labelledby="record-title">' +
      '<h3 id="record-title">匿名会话记录</h3>' +
      "<p>记录不含姓名、邮箱、IP、设备指纹或自由文本；复制与下载内容完全相同。</p>" +
      "<p><strong>会话状态：</strong>已完成，待人工复核　<strong>项目门禁：</strong>G3-P 测试中</p>" +
      '<pre id="record-preview" class="record-preview" tabindex="0">' +
      escapeHtml(recordText) +
      "</pre>" +
      "</section>" +
      '<div class="action-row">' +
      actionButton("复制 JSON", "copy-record", "primary") +
      actionButton("下载 JSON", "download-record", "secondary") +
      actionButton("开始新的匿名会话", "new-session", "quiet") +
      "</div>" +
      aiBoundary(
        "无；记录由固定字段和规则轨迹生成。",
        "改写记录、给出通过结论，或把单次答案升级为历史证据。",
      )
    );
  }

  function renderP10() {
    return session.record ? renderP10Complete() : renderP10Pending();
  }

  const RENDERERS = [
    renderP00,
    renderP01,
    renderP02,
    renderP03,
    renderP04,
    renderP05,
    renderP06,
    renderP07,
    renderP08,
    renderP09,
    renderP10,
  ];

  function updateProgress() {
    progressList.innerHTML = STEP_META.map(function (step, index) {
      const stateClass = index < session.step ? "is-complete" : index === session.step ? "is-current" : "";
      const current = index === session.step ? ' aria-current="step"' : "";
      return '<li class="' + stateClass + '"' + current + '>' + escapeHtml(step.id) + '</li>';
    }).join("");
    progressCount.textContent = STEP_META[session.step].id + " / P10";
  }

  function updateSessionRail() {
    runIdElement.textContent = session.runId;
    inputStatusElement.textContent = session.inputRevealed
      ? session.inputId + " · " + model.INPUTS[session.inputId].label
      : "已锁定 · 待揭示";
  }

  function setStep(nextStep) {
    if (nextStep !== session.step + 1) {
      session.fatalError = "非法步骤跳转：" + session.step + " → " + nextStep;
      renderFatalError();
      return;
    }
    session.step = nextStep;
    recordEvent("step_entered", { entered_step: STEP_META[nextStep].id });
    renderCurrentStep();
  }

  function renderFatalError() {
    screen.innerHTML =
      stepHeader("阻断", "回放一致性", "本次会话已停止", "检测到无法安全恢复的状态错误。") +
      '<div class="error-box"><strong>没有继续生成结果。</strong><p>' +
      escapeHtml(session.fatalError || "未知错误") +
      "</p></div>" +
      '<div class="action-row">' +
      actionButton("开始新的匿名会话", "new-session", "secondary") +
      "</div>";
    bindCommonActions();
  }

  function renderCurrentStep() {
    if (session.fatalError) {
      renderFatalError();
      return;
    }

    destroyEntryVisuals();
    const stepId = STEP_META[session.step].id;
    screen.dataset.step = stepId;
    markDisclaimer(stepId);
    updateProgress();
    updateSessionRail();
    simulationNotice.hidden = session.step < 3;
    screen.innerHTML = RENDERERS[session.step]();
    bindStepActions();
    if (session.step === 0) {
      mountEntryVisuals();
    }

    requestAnimationFrame(function () {
      const heading = screen.querySelector("h1, h2");
      if (heading) {
        heading.focus();
      }
    });
  }

  function bindCommonActions() {
    const newSession = screen.querySelector('[data-action="new-session"]');
    if (newSession) {
      newSession.addEventListener("click", function () {
        createSession();
        renderCurrentStep();
      });
    }
  }

  function bindChoiceStep(groupName, confirmAction) {
    const radios = Array.from(screen.querySelectorAll('input[name="' + groupName + '"]'));
    const confirm = screen.querySelector('[data-action="' + confirmAction + '"]');
    radios.forEach(function (radio) {
      radio.addEventListener("change", function () {
        confirm.disabled = !radios.some(function (item) {
          return item.checked;
        });
      });
    });
  }

  function bindQuiz() {
    const form = screen.querySelector("#understanding-form");
    const complete = screen.querySelector('[data-action="complete-session"]');
    if (!form || !complete) {
      return;
    }

    form.addEventListener("change", function () {
      complete.disabled = !QUESTIONS.every(function (question) {
        return Boolean(form.querySelector('input[name="' + question.id + '"]:checked'));
      });
    });
  }

  function bindStepActions() {
    bindCommonActions();

    Object.keys(PLACE_BY_ACTION).forEach(function (action) {
      const place = PLACE_BY_ACTION[action];
      const node = screen.querySelector('[data-action="' + action + '"]');
      if (node) {
        node.addEventListener("click", function () {
          explorePlace(place, "accessible_list");
        });
      }
    });

    const enterTown = screen.querySelector('[data-action="enter-town"]');
    if (enterTown) {
      enterTown.addEventListener("click", function () {
        showTownGame();
        const section = screen.querySelector("#town-game-section");
        if (section) {
          section.scrollIntoView({ block: "start", behavior: "smooth" });
        }
      });
    }

    const start = screen.querySelector('[data-action="start"]');
    if (start) {
      start.addEventListener("click", function () {
        if (session.startedAtPerformance === null) {
          session.startedAtPerformance = performance.now();
          recordEvent("session_started", {
            viewed_place_count: session.placeExploration.viewedPlaceIds.length,
            d_clue_count: session.placeExploration.clueIds.length,
            place_exploration_gate_effect: "none",
          });
        }
        setStep(1);
      });
    }

    const next = screen.querySelector('[data-action="next"]');
    if (next) {
      next.addEventListener("click", function () {
        if (session.step === 8 && !session.closureDone) {
          return;
        }
        if (session.step === 9) {
          session.aSnapshotRepeatedAtP09 = true;
          recordEvent("fixed_a_snapshot_repeated", {
            fixed_a_snapshot_id: model.A_SNAPSHOT.id,
            fixed_a_snapshot_sha256: model.A_SNAPSHOT.sha256,
          });
        }
        setStep(session.step + 1);
      });
    }

    const disclaimerCheck = screen.querySelector("#disclaimer-check");
    const acceptDisclaimer = screen.querySelector('[data-action="accept-disclaimer"]');
    if (disclaimerCheck && acceptDisclaimer) {
      disclaimerCheck.addEventListener("change", function () {
        acceptDisclaimer.disabled = !disclaimerCheck.checked;
      });
      acceptDisclaimer.addEventListener("click", function () {
        if (!disclaimerCheck.checked) {
          return;
        }
        session.disclaimerAcknowledged = true;
        recordEvent("disclaimer_acknowledged");
        setStep(4);
      });
    }

    if (session.step === 5) {
      bindChoiceStep("c01", "commit-c01");
    }

    const commitC01 = screen.querySelector('[data-action="commit-c01"]');
    if (commitC01) {
      commitC01.addEventListener("click", function () {
        const selected = screen.querySelector('input[name="c01"]:checked');
        if (!selected || session.choiceC01) {
          return;
        }
        session.choiceC01 = selected.value;
        session.states.afterC01 = model.applyC01(session.states.initial, session.inputId, session.choiceC01);
        session.ruleTrace.push(model.RULE_IDS.c01);
        recordEvent("C01_choice_committed", {
          choice_id: session.choiceC01,
          scenario_input_id: session.inputId,
          before_checksum: model.stateChecksum(session.states.initial),
          after_checksum: model.stateChecksum(session.states.afterC01),
        });
        setStep(6);
      });
    }

    if (session.step === 6 && !session.inputRevealed) {
      session.inputRevealed = true;
      recordEvent("input_revealed", { scenario_input_id: session.inputId });
      updateSessionRail();
    }

    if (session.step === 7) {
      bindChoiceStep("c02", "commit-c02");
    }

    const commitC02 = screen.querySelector('[data-action="commit-c02"]');
    if (commitC02) {
      commitC02.addEventListener("click", function () {
        const selected = screen.querySelector('input[name="c02"]:checked');
        if (!selected || session.choiceC02) {
          return;
        }
        session.choiceC02 = selected.value;
        session.states.immediateAfterC02 = model.applyC02(session.states.afterC01, session.choiceC02);
        session.ruleTrace.push(model.RULE_IDS.c02);
        recordEvent("C02_choice_committed", {
          choice_id: session.choiceC02,
          before_checksum: model.stateChecksum(session.states.afterC01),
          immediate_after_checksum: model.stateChecksum(session.states.immediateAfterC02),
        });
        setStep(8);
      });
    }

    const closeRemaining = screen.querySelector('[data-action="close-remaining"]');
    if (closeRemaining) {
      closeRemaining.addEventListener("click", function () {
        if (session.closureDone) {
          return;
        }
        session.states.afterClose = model.closeRemainingStep(session.states.immediateAfterC02);
        session.ruleTrace.push(model.RULE_IDS.close);
        session.closureDone = true;
        recordEvent("fixed_closure_executed", {
          before_checksum: model.stateChecksum(session.states.immediateAfterC02),
          after_checksum: model.stateChecksum(session.states.afterClose),
        });
        renderCurrentStep();
      });
    }

    if (session.step === 10 && !session.record) {
      bindQuiz();
    }

    const complete = screen.querySelector('[data-action="complete-session"]');
    if (complete) {
      complete.addEventListener("click", function () {
        const form = screen.querySelector("#understanding-form");
        const answers = {};
        const allAnswered = QUESTIONS.every(function (question) {
          const selected = form.querySelector('input[name="' + question.id + '"]:checked');
          if (!selected) {
            return false;
          }
          answers[question.id] = selected.value;
          return true;
        });
        if (!allAnswered) {
          return;
        }
        session.understandingAnswers = answers;
        session.completionStatus = "session_complete_pending_human_review";
        recordEvent("understanding_answers_submitted", {
          answer_ids: Object.assign({}, answers),
        });
        try {
          session.record = buildRecord();
        } catch (error) {
          session.fatalError = error instanceof Error ? error.message : String(error);
        }
        renderCurrentStep();
      });
    }

    const copy = screen.querySelector('[data-action="copy-record"]');
    if (copy) {
      copy.addEventListener("click", copyRecord);
    }

    const download = screen.querySelector('[data-action="download-record"]');
    if (download) {
      download.addEventListener("click", downloadRecord);
    }
  }

  function sameState(left, right) {
    return model.STATE_ORDER.every(function (key) {
      return Number(left[key]) === Number(right[key]);
    });
  }

  function validateSessionForExport() {
    if (!session.disclaimerAcknowledged) {
      throw new Error("免责声明没有确认，不能生成记录。");
    }
    if (!session.choiceC01 || !session.choiceC02 || !session.closureDone) {
      throw new Error("推演步骤不完整，不能生成记录。");
    }
    if (!session.aSnapshotRepeatedAtP09) {
      throw new Error("P09 固定史实快照没有完成回看。");
    }
    if (!session.understandingAnswers || Object.keys(session.understandingAnswers).length !== QUESTIONS.length) {
      throw new Error("理解检查没有完整记录。");
    }

    const locked = session.events.find(function (event) {
      return event.event === "input_locked";
    });
    const committed = session.events.find(function (event) {
      return event.event === "C01_choice_committed";
    });
    const revealed = session.events.find(function (event) {
      return event.event === "input_revealed";
    });
    if (!locked || !committed || !revealed || !(locked.seq < committed.seq && committed.seq < revealed.seq)) {
      throw new Error("输入锁定、选择与揭示顺序不一致，回放已阻断。");
    }
    if (
      locked.scenario_input_id !== session.inputId ||
      committed.scenario_input_id !== session.inputId ||
      revealed.scenario_input_id !== session.inputId
    ) {
      throw new Error("场景输入 ID 不一致，回放已阻断。");
    }

    const recomputed = model.computeRun(session.inputId, session.choiceC01, session.choiceC02);
    if (
      !sameState(recomputed.start, session.states.initial) ||
      !sameState(recomputed.afterC01, session.states.afterC01) ||
      !sameState(recomputed.immediateAfterC02, session.states.immediateAfterC02) ||
      !sameState(recomputed.afterClose, session.states.afterClose)
    ) {
      throw new Error("状态与规则复算不一致，回放已阻断。");
    }
    if (JSON.stringify(session.ruleTrace) !== JSON.stringify(recomputed.ruleTrace)) {
      throw new Error("规则轨迹不一致，回放已阻断。");
    }
    return true;
  }

  function traceEntry(step, before, afterKey, after) {
    const entry = {
      step: step,
      before: model.cloneState(before),
      before_checksum: model.stateChecksum(before),
    };
    entry[afterKey] = model.cloneState(after);
    entry[afterKey + "_checksum"] = model.stateChecksum(after);
    return entry;
  }

  function buildRecord() {
    validateSessionForExport();
    return {
      schema: "shanhe-zhi.g3p-session.v0.1",
      gate_status: "pending_external_tests",
      gate_label: "G3-P 测试中；尚未完成双人复算与五人测试",
      completion_status: session.completionStatus,
      anonymous: true,
      privacy_note: "不含姓名、邮箱、IP、设备指纹、自由文本或自动上传数据。",
      run_id: session.runId,
      participant_code: session.participantCode,
      input_lock_sequence: session.sequence,
      app_version: model.VERSIONS.prototype,
      visual_experience_version: model.VERSIONS.visualExperience,
      prototype_version: model.VERSIONS.paperPrototype,
      truth_model_version: model.VERSIONS.truthModel,
      evidence_pack_version: model.VERSIONS.evidencePack,
      ruleset_version: model.VERSIONS.ruleset,
      narrative_ai_policy_version: model.VERSIONS.aiPolicy,
      narrative_template_version: model.VERSIONS.narrativeTemplate,
      fixed_a_snapshot_id: model.A_SNAPSHOT.id,
      fixed_a_snapshot_sha256: model.A_SNAPSHOT.sha256,
      fixed_a_snapshot_repeated_at_P09: session.aSnapshotRepeatedAtP09,
      layer_labels: [
        "A｜固定史实",
        "B｜史实约束",
        "C｜假设推演·非史实记载",
        "D｜抽象表现·非复原",
      ],
      fixed_disclaimer:
        "史实没有因本次推演而改变；以上结果只属于本次模型会话。王祯是否作过这些具体安排，现有材料没有记载。",
      source_refs: [
        "../../docs/prototypes/chapter-e-wang-zhen-paper-prototype-v0.1-cn.md",
        "../../docs/research/chapter-e-wang-zhen-interaction-contract-v0.1-cn.md",
        "../../docs/governance/historical-interaction-truth-model-v0.1-cn.md",
        "../../docs/research/chapter-e-wang-zhen-evidence-contract-v0.1-cn.md",
        "assets/PROVENANCE.md",
        "assets/maps/PROVENANCE.md",
        "assets/game/PROVENANCE.md",
      ],
      visual_assets: [
        {
          asset_id: "WZ-VIS-SCN-001",
          path: "assets/wz-d-archive-workbench-hero-v01.png",
          layer: "D",
          ai_generated: true,
          historical_evidence: false,
          historical_reconstruction: false,
          sha256: "e5ae5fc1e01b68ea4500457cc191e0961b5a845ab4fce096ba52c86be35f6dfe",
        },
        {
          asset_id: "WZ-GEO-CHINA-WGS84-01",
          path: "assets/maps/china-geography-wgs84.js",
          layer: "modern_geographic_base",
          license: "Public Domain + CC0 point metadata",
          data_crs: "EPSG:4326",
          renderer: "geospatial-vector",
          historical_evidence: false,
          historical_reconstruction: false,
          sha256: "3b89bb904823385c1b308ba6b66fd549a66948a6a5f8fe43f9f92d13de774262",
        },
        {
          asset_id: "WZ-MAP-YUAN-1294-01",
          path: "assets/maps/yuan-1294-administrative-map.svg",
          layer: "historical_illustration_source",
          license: "CC BY 4.0",
          historical_evidence: "secondary_visual_reference",
          historical_reconstruction: false,
          sha256: "ae8f141774024bdc2f4319f2dc11a8fc7ec4309b2cec30a17828a02f335b77c3",
        },
        {
          asset_id: "WZ-MAP-YUAN-1294-INTERACTIVE-01",
          path: "assets/maps/yuan-1294-interactive-vector.js",
          parent_asset_id: "WZ-MAP-YUAN-1294-01",
          layer: "interactive_historical_illustration_non_gis",
          license: "CC BY 4.0",
          renderer: "inline-svg-vector",
          georeferenced: false,
          data_crs: null,
          historical_boundary_geometry: false,
          historical_reconstruction: false,
          sha256: "6115e3608f859addd714abd23d16d945c8dcfbf5daed030fe12c65b5a00a06d6",
        },
        {
          asset_id: "WZ-HIST-YUAN-1298-REL-01",
          path: "assets/maps/yuan-admin-relations-1298.js",
          layer: "historical_administrative_relation_plus_modern_anchor",
          license: "Public-domain historical text + CC0 point metadata",
          historical_evidence: "administrative relationship only",
          historical_boundary_geometry: false,
          exact_historical_coordinates: false,
          sha256: "41bff3a4fa456c7e4953a98f013146dab08022fbce40640d88c5e5c6f556e967",
        },
        {
          asset_id: "WZ-GAME-TINY-TOWN-01",
          path: "assets/game/tiny-town-1.1/tilemap_packed.png",
          layer: "D",
          license: "CC0 1.0",
          historical_evidence: false,
          historical_reconstruction: false,
          sha256: "3a54d99ecde790d4fdea207a3644cf130fc56fa838f1beb1507c185a95b8e902",
        },
        {
          asset_id: "WZ-GAME-CHARACTERS-01",
          path: "assets/game/roguelike-characters-2.0/roguelikeChar_transparent.png",
          layer: "D",
          license: "CC0 1.0",
          historical_evidence: false,
          historical_reconstruction: false,
          sha256: "771d51ca84b2c5b412027ba80c6a6b8a98bb5a983b2c58ac4f0ccf08ae4d10f2",
        },
      ],
      era_map: {
        map_id: "WZ-GEO-MAP-01",
        dataset_id: "WZ-GEO-CHINA-WGS84-01",
        data_crs: "EPSG:4326",
        display_projection: "WebMercator",
        renderer: "geospatial-vector+interactive-historical-vector",
        historical_reference_map_id: "WZ-MAP-YUAN-1294-01",
        historical_interactive_asset_id: "WZ-MAP-YUAN-1294-INTERACTIVE-01",
        historical_relation_layer_id: "WZ-HIST-YUAN-1298-REL-01",
        chapter_year: 1298,
        historical_reference_year: 1294,
        route_labels: ["元代天下", "江浙行省", "宁国路", "旌德县"],
        display_mode_ids: ["geographic", "historical_illustration"],
        viewed_mode_ids: session.eraMapExperience.viewedModeIds.slice(),
        mode_switch_count: session.eraMapExperience.modeSwitchCount,
        historical_illustration_interacted: session.eraMapExperience.historicalIllustrationInteracted,
        modern_geographic_reference: true,
        historical_reference_georeferenced: false,
        historical_reference_data_crs: null,
        historical_boundary_geometry_available: false,
        exact_historical_coordinates: false,
        relation_semantics: "administrative_relation_not_boundary_route_or_distance",
        viewed_history_node_ids: session.historicalRelationExploration.viewedNodeIds.slice(),
        viewed_history_relation_ids: session.historicalRelationExploration.viewedRelationIds.slice(),
        history_source_ids: session.historicalRelationExploration.sourceIds.slice(),
        gate_effect: "none",
        alters_fixed_history: false,
        alters_scenario_input: false,
        alters_ruleset: false,
      },
      place_exploration: {
        exploration_version: "WZ-PLACE-0.1",
        layer: "D",
        boundary_layer: "B",
        viewed_place_ids: session.placeExploration.viewedPlaceIds.slice(),
        clue_ids: session.placeExploration.clueIds.slice(),
        constraint_refs: Object.fromEntries(
          PLACE_TABLEAU.filter(function (place) {
            return session.placeExploration.viewedPlaceIds.includes(place.placeId);
          }).map(function (place) {
            return [place.placeId, place.constraintRefs.slice()];
          }),
        ),
        evidence_claim: false,
        gate_effect: "none",
        alters_fixed_history: false,
        alters_scenario_input: false,
        alters_ruleset: false,
      },
      scenario_input_id: session.inputId,
      input_assignment_rule: "odd_sequence_INPUT-01_even_sequence_INPUT-02",
      input_locked_before_choice: true,
      disclaimer_render_events: session.disclaimerRenderEvents.slice(),
      disclaimer_acknowledged: session.disclaimerAcknowledged,
      choice_ids: [session.choiceC01, session.choiceC02],
      state_order: model.STATE_ORDER.slice(),
      initial_c_state: model.cloneState(session.states.initial),
      state_before_and_after: [
        traceEntry("P06", session.states.initial, "after", session.states.afterC01),
        traceEntry("P07", session.states.afterC01, "immediate_after", session.states.immediateAfterC02),
        traceEntry("P08", session.states.immediateAfterC02, "after_close", session.states.afterClose),
      ],
      state_checksum_algorithm: "fnv1a32 over fixed ASCII state key order; consistency aid, not a security signature",
      rule_trace: session.ruleTrace.slice(),
      replay_validation: "recomputed_and_matched",
      ai_mode: "off_fixed_templates",
      ai_rejection_events: [],
      generated_text_hashes: [],
      understanding_check: {
        answer_ids: Object.assign({}, session.understandingAnswers),
        review_status: "pending_human_review",
        scores: [null, null, null, null, null, null],
        global_gate_effect: "none_until_external_review",
      },
      elapsed_seconds: Math.round(elapsedMilliseconds() / 1000),
      event_log: session.events.map(function (event) {
        return Object.assign({}, event);
      }),
      verdict: "pending",
    };
  }

  function recordJson() {
    return JSON.stringify(session.record, null, 2);
  }

  function fallbackCopy(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (_error) {
      copied = false;
    }
    document.body.removeChild(area);
    return copied;
  }

  function copyRecord() {
    const text = recordJson();
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard
        .writeText(text)
        .then(function () {
          showToast("匿名记录已复制。剪贴板属于浏览器外部状态，请自行保管。");
        })
        .catch(function () {
          if (fallbackCopy(text)) {
            showToast("匿名记录已复制。剪贴板属于浏览器外部状态，请自行保管。");
          } else {
            selectRecordPreview();
          }
        });
      return;
    }
    if (fallbackCopy(text)) {
      showToast("匿名记录已复制。剪贴板属于浏览器外部状态，请自行保管。");
    } else {
      selectRecordPreview();
    }
  }

  function selectRecordPreview() {
    const preview = document.getElementById("record-preview");
    if (preview && window.getSelection) {
      const range = document.createRange();
      range.selectNodeContents(preview);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      preview.focus();
    }
    showToast("浏览器未授予复制权限；记录文本已选中，请手动复制。");
  }

  function downloadRecord() {
    const blob = new Blob([recordJson()], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "shanhe-zhi-g3p-" + session.runId + ".json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 500);
    showToast("匿名 JSON 已生成下载；文件只保存在你的设备上。");
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    if (toastTimer) {
      window.clearTimeout(toastTimer);
    }
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 3600);
  }

  function start() {
    if (!model) {
      screen.innerHTML =
        '<div class="error-box"><strong>无法装载本地规则。</strong><p>请确认 model.js 与 index.html 位于同一目录。</p></div>';
      return;
    }
    createSession();
    renderCurrentStep();
  }

  start();
})();
