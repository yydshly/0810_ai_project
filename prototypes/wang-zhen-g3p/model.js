(function (root, factory) {
  "use strict";

  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.WangZhenModel = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const VERSIONS = Object.freeze({
    prototype: "WZ-WEB-0.4",
    visualExperience: "WZ-VISUAL-0.4",
    paperPrototype: "WZ-PAPER-0.1",
    truthModel: "SHZ-TRUTH-0.1",
    evidencePack: "WZ-G2E-0.1",
    ruleset: "WZ-RULESET-0.1",
    aiPolicy: "WZ-AI-0.1",
    narrativeTemplate: "WZ-TEMPLATE-0.1",
  });

  const A_SNAPSHOT = Object.freeze({
    id: "WZ-A-SNAPSHOT-0.1",
    sha256: "9a3f193df1d713c1a74db8aa8eeae30008b1807cdb2d8de867b7bd5d7a529734",
    canonical:
      "WZ-A01=王祯跋自述任宣州旌德县尹时，因书稿字多难刊，以自己的构想命匠创制活字。|WZ-A02=王祯跋称制作历时两年；试印本县志约六万余字，不到一月完成百部，效果“一如刊板”。|WZ-A03=1298年为权威二手定年，跋本身未载该纪年。|WZ-A04=《旌德县志》已佚。",
  });

  const INPUTS = Object.freeze({
    "WZ-INPUT-01": Object.freeze({
      id: "WZ-INPUT-01",
      label: "重复常用类",
      symbol: "常",
    }),
    "WZ-INPUT-02": Object.freeze({
      id: "WZ-INPUT-02",
      label: "未收字类",
      symbol: "□",
    }),
  });

  const C01_CHOICES = Object.freeze({
    "WZ-C01-A": "追加一组常用字预备",
    "WZ-C01-B": "不追加，按需处理",
  });

  const C02_CHOICES = Object.freeze({
    "WZ-C02-A": "先完成当前版校平",
    "WZ-C02-B": "先推进后续唱号取字",
  });

  const RULE_IDS = Object.freeze({
    c01: "WZ-R-C01-v1",
    c02: "WZ-R-C02-v1",
    close: "WZ-R-CLOSE-v1",
  });

  const STATE_ORDER = Object.freeze([
    "upfrontInvestment",
    "processPause",
    "unusedRedundancy",
    "currentFormPrintable",
    "nextQueue",
    "openLevelingItem",
  ]);

  const STATE_LABELS = Object.freeze({
    upfrontInvestment: "前置投入",
    processPause: "流程停顿",
    unusedRedundancy: "未用冗余",
    currentFormPrintable: "当前版可刷",
    nextQueue: "后续队列",
    openLevelingItem: "未关闭校平项",
  });

  const C01_MATRIX = Object.freeze({
    "WZ-INPUT-01": Object.freeze({
      "WZ-C01-A": Object.freeze([1, 0, 0]),
      "WZ-C01-B": Object.freeze([0, 1, 0]),
    }),
    "WZ-INPUT-02": Object.freeze({
      "WZ-C01-A": Object.freeze([1, 1, 1]),
      "WZ-C01-B": Object.freeze([0, 1, 0]),
    }),
  });

  function initialState() {
    return {
      upfrontInvestment: 0,
      processPause: 0,
      unusedRedundancy: 0,
      currentFormPrintable: 0,
      nextQueue: 0,
      openLevelingItem: 1,
    };
  }

  function cloneState(state) {
    return STATE_ORDER.reduce(function (copy, key) {
      copy[key] = Number(state[key]);
      return copy;
    }, {});
  }

  function assertKnown(collection, key, label) {
    if (!Object.prototype.hasOwnProperty.call(collection, key)) {
      throw new Error("未知" + label + "：" + String(key));
    }
  }

  function applyC01(state, inputId, choiceId) {
    assertKnown(INPUTS, inputId, "场景输入");
    assertKnown(C01_CHOICES, choiceId, "WZ-C01 选择");

    const next = cloneState(state);
    const values = C01_MATRIX[inputId][choiceId];
    next.upfrontInvestment = values[0];
    next.processPause = values[1];
    next.unusedRedundancy = values[2];
    return next;
  }

  function applyC02(state, choiceId) {
    assertKnown(C02_CHOICES, choiceId, "WZ-C02 选择");

    const next = cloneState(state);
    if (choiceId === "WZ-C02-A") {
      next.currentFormPrintable = 1;
      next.nextQueue = 0;
      next.openLevelingItem = 0;
    } else {
      next.currentFormPrintable = 0;
      next.nextQueue = 1;
      next.openLevelingItem = 1;
    }
    return next;
  }

  function closeRemainingStep(state) {
    const next = cloneState(state);
    next.currentFormPrintable = 1;
    next.nextQueue = 1;
    next.openLevelingItem = 0;
    return next;
  }

  function otherC01(choiceId) {
    assertKnown(C01_CHOICES, choiceId, "WZ-C01 选择");
    return choiceId === "WZ-C01-A" ? "WZ-C01-B" : "WZ-C01-A";
  }

  function otherC02(choiceId) {
    assertKnown(C02_CHOICES, choiceId, "WZ-C02 选择");
    return choiceId === "WZ-C02-A" ? "WZ-C02-B" : "WZ-C02-A";
  }

  function inputForSequence(sequence) {
    const normalized = Math.max(1, Math.floor(Number(sequence) || 1));
    return normalized % 2 === 1 ? "WZ-INPUT-01" : "WZ-INPUT-02";
  }

  function stateToArray(state) {
    return STATE_ORDER.map(function (key) {
      return Number(state[key]);
    });
  }

  function stableStateString(state) {
    return STATE_ORDER.map(function (key) {
      return key + "=" + Number(state[key]);
    }).join("|");
  }

  function fnv1a32(text) {
    let hash = 0x811c9dc5;
    const value = String(text);
    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
  }

  function stateChecksum(state) {
    return "fnv1a32:" + fnv1a32(stableStateString(state));
  }

  function computeRun(inputId, c01ChoiceId, c02ChoiceId) {
    const start = initialState();
    const afterC01 = applyC01(start, inputId, c01ChoiceId);
    const immediateAfterC02 = applyC02(afterC01, c02ChoiceId);
    const afterClose = closeRemainingStep(immediateAfterC02);
    return {
      start: start,
      afterC01: afterC01,
      immediateAfterC02: immediateAfterC02,
      afterClose: afterClose,
      ruleTrace: [RULE_IDS.c01, RULE_IDS.c02, RULE_IDS.close],
    };
  }

  return Object.freeze({
    VERSIONS: VERSIONS,
    A_SNAPSHOT: A_SNAPSHOT,
    INPUTS: INPUTS,
    C01_CHOICES: C01_CHOICES,
    C02_CHOICES: C02_CHOICES,
    RULE_IDS: RULE_IDS,
    STATE_ORDER: STATE_ORDER,
    STATE_LABELS: STATE_LABELS,
    C01_MATRIX: C01_MATRIX,
    initialState: initialState,
    cloneState: cloneState,
    applyC01: applyC01,
    applyC02: applyC02,
    closeRemainingStep: closeRemainingStep,
    otherC01: otherC01,
    otherC02: otherC02,
    inputForSequence: inputForSequence,
    stateToArray: stateToArray,
    stableStateString: stableStateString,
    stateChecksum: stateChecksum,
    computeRun: computeRun,
  });
});
