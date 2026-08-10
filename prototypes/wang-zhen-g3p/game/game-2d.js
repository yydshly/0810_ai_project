(function (root, factory) {
  "use strict";

  const worldApi =
    root.ShanheTownWorld ||
    (typeof require === "function" ? require("./world-data.js") : null);
  const api = factory(root, worldApi);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.ShanheTownGame = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root, worldApi) {
  "use strict";

  if (!worldApi || !worldApi.WORLD) {
    throw new Error("ShanheTownGame requires game/world-data.js to load first.");
  }

  const VIEW_WIDTH = 960;
  const VIEW_HEIGHT = 540;
  const PLAYER_RADIUS = 14;
  const PLAYER_SPEED = 182;
  const INTERACT_KEYS = new Set(["KeyE", "Space"]);
  const MOVEMENT_KEYS = Object.freeze({
    ArrowUp: [0, -1],
    KeyW: [0, -1],
    ArrowDown: [0, 1],
    KeyS: [0, 1],
    ArrowLeft: [-1, 0],
    KeyA: [-1, 0],
    ArrowRight: [1, 0],
    KeyD: [1, 0],
  });

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function tileKey(x, y) {
    return x + "," + y;
  }

  function tileIsBlocked(world, tileX, tileY) {
    if (tileX < 0 || tileY < 0 || tileX >= world.cols || tileY >= world.rows) {
      return true;
    }
    return world.collision[tileY][tileX] === 1;
  }

  function canOccupy(world, x, y, radius) {
    const r = typeof radius === "number" ? radius : PLAYER_RADIUS;
    const samples = [
      [0, 0],
      [-r, -r],
      [r, -r],
      [-r, r],
      [r, r],
      [0, -r],
      [r, 0],
      [0, r],
      [-r, 0],
    ];
    return samples.every(function (sample) {
      const tileX = Math.floor((x + sample[0]) / world.tileSize);
      const tileY = Math.floor((y + sample[1]) / world.tileSize);
      return !tileIsBlocked(world, tileX, tileY);
    });
  }

  function attemptMove(world, position, dx, dy, radius) {
    let x = position.x;
    let y = position.y;
    if (dx !== 0 && canOccupy(world, x + dx, y, radius)) x += dx;
    if (dy !== 0 && canOccupy(world, x, y + dy, radius)) y += dy;
    return { x: x, y: y };
  }

  function reachableTileKeys(world, start) {
    const startX = typeof start.tileX === "number" ? start.tileX : Math.floor(start.x / world.tileSize);
    const startY = typeof start.tileY === "number" ? start.tileY : Math.floor(start.y / world.tileSize);
    if (tileIsBlocked(world, startX, startY)) return new Set();

    const visited = new Set([tileKey(startX, startY)]);
    const queue = [[startX, startY]];
    let cursor = 0;
    while (cursor < queue.length) {
      const current = queue[cursor];
      cursor += 1;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (direction) {
        const nextX = current[0] + direction[0];
        const nextY = current[1] + direction[1];
        const key = tileKey(nextX, nextY);
        if (!visited.has(key) && !tileIsBlocked(world, nextX, nextY)) {
          visited.add(key);
          queue.push([nextX, nextY]);
        }
      });
    }
    return visited;
  }

  function distanceSquared(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy;
  }

  function nearestTrigger(world, position) {
    let nearest = null;
    let nearestDistance = Infinity;
    world.triggers.forEach(function (trigger) {
      const squared = distanceSquared(position, trigger);
      if (squared <= trigger.radius * trigger.radius && squared < nearestDistance) {
        nearest = trigger;
        nearestDistance = squared;
      }
    });
    return nearest;
  }

  function applyVisit(visitedPlaceIds, placeId) {
    const next = new Set(visitedPlaceIds || []);
    const firstVisit = !next.has(placeId);
    next.add(placeId);
    return Object.freeze({
      firstVisit: firstVisit,
      visitedPlaceIds: Array.from(next),
      count: next.size,
    });
  }

  function isSafeLocalAssetPath(path) {
    return (
      typeof path === "string" &&
      path.length > 0 &&
      !/^(?:[a-z]+:|\/\/|\/|\\)/i.test(path) &&
      !/(?:^|[\\/])\.\.(?:[\\/]|$)/.test(path)
    );
  }

  function flattenAssetManifest(manifest) {
    const records = [];
    const source = manifest || {};
    Object.keys(source.atlases || {}).forEach(function (key) {
      const atlas = source.atlases[key];
      records.push({ key: "atlases." + key, path: atlas && atlas.path });
    });
    Object.keys(source.terrain || {}).forEach(function (key) {
      records.push({ key: "terrain." + key, path: source.terrain[key] });
    });
    (source.playerWalk || []).forEach(function (path, index) {
      records.push({ key: "playerWalk." + index, path: path });
    });
    Object.keys(source.props || {}).forEach(function (key) {
      records.push({ key: "props." + key, path: source.props[key] });
    });
    return records.filter(function (record) {
      return isSafeLocalAssetPath(record.path);
    });
  }

  function createAssetStore(manifest, onChange) {
    const store = {
      records: flattenAssetManifest(manifest),
      images: Object.create(null),
      loaded: 0,
      failed: 0,
      pending: 0,
    };
    if (typeof root.Image !== "function") return store;

    store.pending = store.records.length;
    store.records.forEach(function (record) {
      const image = new root.Image();
      image.decoding = "async";
      image.onload = function () {
        store.images[record.key] = image;
        store.loaded += 1;
        store.pending -= 1;
        onChange();
      };
      image.onerror = function () {
        store.failed += 1;
        store.pending -= 1;
        onChange();
      };
      image.src = record.path;
    });
    return store;
  }

  function roundedRect(context, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.closePath();
  }

  function mount(rootElement, options) {
    const opts = options || {};
    if (!rootElement || typeof rootElement.appendChild !== "function") {
      throw new TypeError("ShanheTownGame.mount(root, options) needs a DOM element.");
    }
    if (!rootElement.ownerDocument) {
      throw new TypeError("ShanheTownGame can only mount in a browser document.");
    }

    const document = rootElement.ownerDocument;
    const world = opts.world || worldApi.WORLD;
    const assetManifest =
      opts.assetManifest ||
      root.SHANHE_GAME_ASSET_MANIFEST ||
      worldApi.DEFAULT_ASSET_MANIFEST;

    rootElement.textContent = "";
    rootElement.classList.add("shanhe-town-game-host");
    rootElement.innerHTML =
      '<section class="shanhe-town-game" aria-label="章节 E 可玩地点沙盘">' +
        '<header class="town-game__header">' +
          '<div><span class="truth-chip truth-chip--d">D 层可玩抽象</span>' +
          '<strong>书坊与水路 · 地点切片</strong></div>' +
          '<span class="town-game__asset-state" data-game-asset-state>检查本地资源…</span>' +
        '</header>' +
        '<div class="town-game__stage">' +
          '<canvas class="town-game__canvas" width="960" height="540" tabindex="0" ' +
            'aria-label="可移动的顶视角地点。使用方向键或 WASD 移动，靠近地点后按 E 或空格互动。"></canvas>' +
          '<div class="town-game__corner-label"><b>D</b> 非 1298 年地点复原</div>' +
          '<div class="town-game__prompt" data-game-prompt aria-live="polite">点击画面后使用 WASD / 方向键移动</div>' +
          '<div class="town-game__toast" data-game-toast aria-live="polite"></div>' +
        '</div>' +
        '<footer class="town-game__hud">' +
          '<div class="town-game__instructions"><kbd>WASD</kbd><span>移动</span><kbd>E</kbd><span>查看地点</span></div>' +
          '<div class="town-game__progress"><span>地点线索</span><b data-game-count>0 / 4</b>' +
            '<div class="town-game__pips" data-game-pips></div></div>' +
          '<button class="town-game__interact" type="button" data-game-interact disabled>靠近地点后查看</button>' +
        '</footer>' +
        '<div class="town-game__touch" aria-label="触屏移动控制">' +
          '<button type="button" data-move="up" aria-label="向上">↑</button>' +
          '<button type="button" data-move="left" aria-label="向左">←</button>' +
          '<button type="button" data-move="down" aria-label="向下">↓</button>' +
          '<button type="button" data-move="right" aria-label="向右">→</button>' +
        '</div>' +
      '</section>';

    const canvas = rootElement.querySelector(".town-game__canvas");
    const context = canvas.getContext("2d");
    const promptElement = rootElement.querySelector("[data-game-prompt]");
    const toastElement = rootElement.querySelector("[data-game-toast]");
    const countElement = rootElement.querySelector("[data-game-count]");
    const pipsElement = rootElement.querySelector("[data-game-pips]");
    const interactButton = rootElement.querySelector("[data-game-interact]");
    const assetStateElement = rootElement.querySelector("[data-game-asset-state]");

    pipsElement.innerHTML = world.triggers
      .map(function (trigger) {
        return '<i data-place-id="' + trigger.placeId + '" title="' + trigger.label + '"></i>';
      })
      .join("");

    const state = {
      destroyed: false,
      player: { x: world.start.x, y: world.start.y },
      camera: { x: 0, y: 0 },
      keys: new Set(),
      visited: new Set(),
      nearest: null,
      moving: false,
      facing: "down",
      walkTime: 0,
      elapsed: 0,
      lastFrame: 0,
      toastUntil: 0,
      frameHandle: 0,
      inputUsed: false,
    };

    let assets = null;
    function updateAssetState() {
      if (!assets) return;
      if (assets.loaded > 0) {
        assetStateElement.textContent = "本地授权 PNG " + assets.loaded + " / " + assets.records.length;
        assetStateElement.classList.add("has-assets");
        rootElement.dataset.assetMode = "local-png";
      } else if (assets.pending === 0) {
        assetStateElement.textContent = "D 层矢量占位 · 本地 PNG 未接入";
        assetStateElement.classList.remove("has-assets");
        rootElement.dataset.assetMode = "d-fallback";
      } else {
        assetStateElement.textContent = "载入本地授权资源…";
      }
    }
    assets = createAssetStore(assetManifest, updateAssetState);
    updateAssetState();

    function imageFor(key) {
      return assets.images[key] || null;
    }

    function atlasFrame(name) {
      const frame = assetManifest.frames && assetManifest.frames[name];
      const atlas = frame && assetManifest.atlases && assetManifest.atlases[frame.atlas];
      const image = frame && imageFor("atlases." + frame.atlas);
      if (!frame || !atlas || !image) return null;
      const tileSize = atlas.tileSize || 16;
      const margin = atlas.margin || 0;
      return {
        image: image,
        sourceX: frame.col * (tileSize + margin),
        sourceY: frame.row * (tileSize + margin),
        sourceWidth: (frame.cols || 1) * tileSize + ((frame.cols || 1) - 1) * margin,
        sourceHeight: (frame.rows || 1) * tileSize + ((frame.rows || 1) - 1) * margin,
      };
    }

    function drawAtlasFrame(name, x, y, width, height) {
      const frame = atlasFrame(name);
      if (!frame) return false;
      context.save();
      context.imageSmoothingEnabled = false;
      context.drawImage(
        frame.image,
        frame.sourceX,
        frame.sourceY,
        frame.sourceWidth,
        frame.sourceHeight,
        x,
        y,
        width,
        height,
      );
      context.restore();
      return true;
    }

    function drawRepeatedAtlasFrame(name, x, y, width, height, tileSize) {
      if (!atlasFrame(name)) return false;
      const size = tileSize || world.tileSize;
      for (let offsetY = 0; offsetY < height; offsetY += size) {
        for (let offsetX = 0; offsetX < width; offsetX += size) {
          drawAtlasFrame(
            name,
            x + offsetX,
            y + offsetY,
            Math.min(size, width - offsetX),
            Math.min(size, height - offsetY),
          );
        }
      }
      return true;
    }

    function worldToScreenX(x) {
      return Math.round(x - state.camera.x);
    }

    function worldToScreenY(y) {
      return Math.round(y - state.camera.y);
    }

    function drawRepeatedImage(image, x, y, width, height, tileSize) {
      if (!image) return false;
      const size = tileSize || world.tileSize;
      for (let offsetY = 0; offsetY < height; offsetY += size) {
        for (let offsetX = 0; offsetX < width; offsetX += size) {
          context.drawImage(
            image,
            x + offsetX,
            y + offsetY,
            Math.min(size, width - offsetX),
            Math.min(size, height - offsetY),
          );
        }
      }
      return true;
    }

    function drawBaseTile(cell, screenX, screenY, tileX, tileY, time) {
      const size = world.tileSize;
      if (cell === worldApi.TERRAIN.WATER) {
        const hasWaterTexture =
          drawAtlasFrame("water", screenX, screenY, size, size) ||
          drawRepeatedImage(imageFor("terrain.water"), screenX, screenY, size, size, size);
        if (!hasWaterTexture) {
          context.fillStyle = (tileX + tileY) % 2 ? "#315f6c" : "#2c6873";
          context.fillRect(screenX, screenY, size + 1, size + 1);
        } else {
          context.fillStyle = "rgba(30, 103, 119, .62)";
          context.fillRect(screenX, screenY, size + 1, size + 1);
        }
        context.strokeStyle = "rgba(196, 229, 218, .38)";
        context.lineWidth = 2;
        const wave = Math.sin(time * 0.002 + tileY * 0.7) * 4;
        context.beginPath();
        context.moveTo(screenX + 5, screenY + 16 + wave);
        context.quadraticCurveTo(screenX + 24, screenY + 10 - wave, screenX + 43, screenY + 17 + wave);
        context.stroke();
        return;
      }

      if (
        !drawAtlasFrame("ground", screenX, screenY, size, size) &&
        !drawRepeatedImage(imageFor("terrain.ground"), screenX, screenY, size, size, size)
      ) {
        context.fillStyle = (tileX + tileY) % 2 ? "#78855a" : "#82905e";
        context.fillRect(screenX, screenY, size + 1, size + 1);
        if ((tileX * 7 + tileY * 11) % 13 === 0) {
          context.fillStyle = "rgba(229, 212, 147, .35)";
          context.fillRect(screenX + 8, screenY + 12, 3, 8);
        }
      }
    }

    function drawFields() {
      world.fields.forEach(function (field) {
        const x = worldToScreenX(field.x * world.tileSize);
        const y = worldToScreenY(field.y * world.tileSize);
        const width = field.width * world.tileSize;
        const height = field.height * world.tileSize;
        context.save();
        context.fillStyle = field.crop === "rice" ? "rgba(173, 174, 85, .78)" : "rgba(74, 111, 68, .78)";
        context.fillRect(x, y, width, height);
        context.strokeStyle = "rgba(244, 226, 152, .42)";
        context.lineWidth = 2;
        for (let offset = 12; offset < width; offset += 22) {
          context.beginPath();
          context.moveTo(x + offset, y + 5);
          context.lineTo(x + offset, y + height - 5);
          context.stroke();
        }
        context.restore();
      });
    }

    function drawRoads() {
      world.roads.forEach(function (road) {
        const x = worldToScreenX(road.x * world.tileSize);
        const y = worldToScreenY(road.y * world.tileSize);
        const width = road.width * world.tileSize;
        const height = road.height * world.tileSize;
        const key = road.bridge ? "terrain.bridge" : "terrain.road";
        const frameName = road.bridge ? "bridge" : "road";
        if (
          !drawRepeatedAtlasFrame(frameName, x, y, width, height, world.tileSize) &&
          !drawRepeatedImage(imageFor(key), x, y, width, height, world.tileSize)
        ) {
          context.fillStyle = road.bridge ? "#8a5e32" : "rgba(174, 151, 101, .88)";
          context.fillRect(x, y, width, height);
          if (road.bridge) {
            context.strokeStyle = "rgba(45, 30, 18, .55)";
            context.lineWidth = 3;
            for (let offset = 5; offset < width; offset += 18) {
              context.beginPath();
              context.moveTo(x + offset, y);
              context.lineTo(x + offset, y + height);
              context.stroke();
            }
          }
        }
      });
    }

    function drawTrees() {
      [
        [2.2, 2.1], [13.8, 3.4], [15.3, 6.1], [24.8, 4.2],
        [37.0, 8.0], [3.0, 14.0], [33.8, 18.0], [11.0, 21.0],
      ].forEach(function (position) {
        const x = worldToScreenX(position[0] * world.tileSize);
        const y = worldToScreenY(position[1] * world.tileSize);
        if (!drawAtlasFrame("tree", x - 24, y - 64, 64, 96)) {
          context.fillStyle = "#354a35";
          context.beginPath();
          context.arc(x, y - 20, 24, 0, Math.PI * 2);
          context.fill();
        }
      });
    }

    function drawFence(tileX, tileY) {
      const x = worldToScreenX(tileX * world.tileSize);
      const y = worldToScreenY(tileY * world.tileSize);
      context.strokeStyle = "#584429";
      context.lineWidth = 5;
      context.beginPath();
      context.moveTo(x + 3, y + 17);
      context.lineTo(x + world.tileSize - 3, y + 17);
      context.moveTo(x + 3, y + 34);
      context.lineTo(x + world.tileSize - 3, y + 34);
      context.stroke();
      context.fillStyle = "#745735";
      context.fillRect(x + 7, y + 7, 6, 36);
      context.fillRect(x + world.tileSize - 13, y + 7, 6, 36);
    }

    function drawBuildings() {
      world.buildings.forEach(function (building) {
        const x = worldToScreenX(building.x * world.tileSize);
        const y = worldToScreenY(building.y * world.tileSize);
        const width = building.width * world.tileSize;
        const height = building.height * world.tileSize;
        const image = imageFor("props." + (building.id === "wharf_store" ? "wharf" : building.id));
        if (image) {
          context.drawImage(image, x, y, width, height);
        } else {
          const roof = building.roof === "red" ? "#7c4233" : building.roof === "slate" ? "#435552" : "#8a6134";
          context.fillStyle = "rgba(25, 28, 22, .22)";
          context.fillRect(x + 12, y + 14, width, height);
          context.fillStyle = "#d3bc86";
          context.fillRect(x + 8, y + 22, width - 16, height - 27);
          context.save();
          context.globalAlpha = 0.72;
          drawRepeatedAtlasFrame("wall", x + 8, y + 24, width - 16, height - 31, world.tileSize);
          context.restore();
          context.fillStyle = roof;
          context.beginPath();
          context.moveTo(x - 9, y + 28);
          context.lineTo(x + width / 2, y - 8);
          context.lineTo(x + width + 9, y + 28);
          context.closePath();
          context.fill();
          context.save();
          context.globalAlpha = 0.86;
          drawRepeatedAtlasFrame(
            building.roof === "red" ? "roofRed" : "roofBlue",
            x + 4,
            y + 4,
            width - 8,
            42,
            world.tileSize,
          );
          context.restore();
          context.strokeStyle = "rgba(246, 223, 160, .28)";
          context.lineWidth = 3;
          for (let stripe = 16; stripe < width; stripe += 24) {
            context.beginPath();
            context.moveTo(x + stripe, y + 17);
            context.lineTo(x + stripe + 14, y + 5);
            context.stroke();
          }
          context.fillStyle = "#3f3224";
          context.fillRect(x + width / 2 - 14, y + height - 54, 28, 49);
          drawAtlasFrame("door", x + width / 2 - 18, y + height - 53, 36, 48);
        }
        context.save();
        context.font = "700 16px system-ui, sans-serif";
        context.textAlign = "center";
        context.fillStyle = "#fff4cf";
        context.strokeStyle = "rgba(27, 28, 22, .86)";
        context.lineWidth = 5;
        context.strokeText(building.label, x + width / 2, y - 14);
        context.fillText(building.label, x + width / 2, y - 14);
        context.restore();
      });
    }

    function drawTriggers(time) {
      world.triggers.forEach(function (trigger) {
        const x = worldToScreenX(trigger.x);
        const y = worldToScreenY(trigger.y);
        const visited = state.visited.has(trigger.placeId);
        const active = state.nearest && state.nearest.placeId === trigger.placeId;
        const pulse = 1 + Math.sin(time * 0.005 + trigger.tileX) * 0.08;
        context.save();
        context.translate(x, y);
        context.scale(pulse, pulse);
        context.fillStyle = visited ? "rgba(150, 213, 178, .2)" : "rgba(255, 213, 112, .22)";
        context.strokeStyle = active ? "#fff1a8" : visited ? "#9ed7b8" : "#e7bd62";
        context.lineWidth = active ? 5 : 3;
        context.beginPath();
        context.arc(0, 0, active ? 30 : 23, 0, Math.PI * 2);
        context.fill();
        context.stroke();
        context.fillStyle = visited ? "#b9e1c8" : "#ffe49a";
        context.font = "800 13px system-ui, sans-serif";
        context.textAlign = "center";
        context.fillText(visited ? "已记录" : trigger.label, 0, -34);
        context.restore();
      });
    }

    function drawPlayer(time) {
      const x = worldToScreenX(state.player.x);
      const y = worldToScreenY(state.player.y);
      const phase = state.moving ? Math.floor(state.walkTime / 0.14) % 2 : 0;
      const frames = [imageFor("playerWalk.0"), imageFor("playerWalk.1")].filter(Boolean);
      const frame = frames.length > 0 ? frames[phase % frames.length] : null;
      const atlasPlayer = atlasFrame("player");
      const bob = state.moving ? (phase === 0 ? -2 : 2) : Math.sin(time * 0.002) * 0.8;
      const lean = state.moving ? (phase === 0 ? -0.045 : 0.045) : 0;

      context.save();
      context.translate(x, y + bob);
      context.rotate(lean);
      context.fillStyle = "rgba(17, 23, 19, .28)";
      context.beginPath();
      context.ellipse(0, 18 - bob, 18, 8, 0, 0, Math.PI * 2);
      context.fill();
      if (atlasPlayer) {
        // 角色图集提供静帧；交替位移与倾斜是明确的 D 层程序步态。
        const squash = state.moving ? (phase === 0 ? 0.94 : 1.04) : 1;
        context.scale(state.facing === "left" ? -1 : 1, squash);
        context.imageSmoothingEnabled = false;
        context.drawImage(
          atlasPlayer.image,
          atlasPlayer.sourceX,
          atlasPlayer.sourceY,
          atlasPlayer.sourceWidth,
          atlasPlayer.sourceHeight,
          -24,
          -34,
          48,
          48,
        );
      } else if (frame) {
        // 若素材仅含单张静帧，交替缩放/倾斜属于 D 层程序步态，不称为素材原生帧。
        const squash = frames.length > 1 || !state.moving ? 1 : phase === 0 ? 0.96 : 1.04;
        context.scale(1, squash);
        context.drawImage(frame, -23, -38, 46, 58);
      } else {
        const legOffset = state.moving ? (phase === 0 ? -5 : 5) : 0;
        context.strokeStyle = "#38291f";
        context.lineWidth = 7;
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(-5, 9);
        context.lineTo(-7 + legOffset, 24);
        context.moveTo(5, 9);
        context.lineTo(7 - legOffset, 24);
        context.stroke();
        context.fillStyle = "#d5c08b";
        roundedRect(context, -14, -19, 28, 34, 9);
        context.fill();
        context.fillStyle = "#3d554b";
        context.fillRect(-13, -5, 26, 18);
        context.fillStyle = "#c89c69";
        context.beginPath();
        context.arc(0, -25, 11, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#3a2d25";
        context.beginPath();
        context.arc(0, -29, 12, Math.PI, 0);
        context.fill();
      }
      context.restore();
    }

    function drawBoundaryVignette() {
      const gradient = context.createRadialGradient(
        VIEW_WIDTH / 2,
        VIEW_HEIGHT / 2,
        VIEW_HEIGHT * 0.28,
        VIEW_WIDTH / 2,
        VIEW_HEIGHT / 2,
        VIEW_WIDTH * 0.68,
      );
      gradient.addColorStop(0, "rgba(18, 20, 17, 0)");
      gradient.addColorStop(1, "rgba(11, 14, 12, .48)");
      context.fillStyle = gradient;
      context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    }

    function render(time) {
      context.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      context.fillStyle = "#68734f";
      context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

      const minTileX = clamp(Math.floor(state.camera.x / world.tileSize) - 1, 0, world.cols - 1);
      const maxTileX = clamp(Math.ceil((state.camera.x + VIEW_WIDTH) / world.tileSize) + 1, 0, world.cols - 1);
      const minTileY = clamp(Math.floor(state.camera.y / world.tileSize) - 1, 0, world.rows - 1);
      const maxTileY = clamp(Math.ceil((state.camera.y + VIEW_HEIGHT) / world.tileSize) + 1, 0, world.rows - 1);
      for (let tileY = minTileY; tileY <= maxTileY; tileY += 1) {
        for (let tileX = minTileX; tileX <= maxTileX; tileX += 1) {
          drawBaseTile(
            world.terrain[tileY][tileX],
            worldToScreenX(tileX * world.tileSize),
            worldToScreenY(tileY * world.tileSize),
            tileX,
            tileY,
            time,
          );
        }
      }
      drawFields();
      drawRoads();
      drawTrees();
      for (let tileY = minTileY; tileY <= maxTileY; tileY += 1) {
        for (let tileX = minTileX; tileX <= maxTileX; tileX += 1) {
          if (world.terrain[tileY][tileX] === worldApi.TERRAIN.FENCE) drawFence(tileX, tileY);
        }
      }
      drawBuildings();
      drawTriggers(time);
      drawPlayer(time);
      drawBoundaryVignette();
    }

    function updateHud() {
      rootElement.dataset.playerX = state.player.x.toFixed(1);
      rootElement.dataset.playerY = state.player.y.toFixed(1);
      rootElement.dataset.nearPlaceId = state.nearest ? state.nearest.placeId : "";
      const trigger = state.nearest;
      if (trigger) {
        promptElement.textContent =
          (state.visited.has(trigger.placeId) ? "已记录 · " : "按 E 查看 · ") +
          trigger.label + "：" + trigger.prompt;
        promptElement.classList.add("is-active");
        interactButton.disabled = false;
        interactButton.textContent = state.visited.has(trigger.placeId) ? "再次查看 " + trigger.label : "查看 " + trigger.label;
      } else {
        promptElement.textContent = state.inputUsed
          ? "沿道路靠近发光地点"
          : "点击画面后使用 WASD / 方向键移动";
        promptElement.classList.remove("is-active");
        interactButton.disabled = true;
        interactButton.textContent = "靠近地点后查看";
      }
      countElement.textContent = state.visited.size + " / " + world.triggers.length;
      pipsElement.querySelectorAll("i").forEach(function (pip) {
        pip.classList.toggle("is-collected", state.visited.has(pip.dataset.placeId));
      });
    }

    function showToast(text, duration) {
      toastElement.textContent = text;
      toastElement.classList.add("is-visible");
      state.toastUntil = state.elapsed + (duration || 2.2);
    }

    function interact() {
      if (state.destroyed) return false;
      const trigger = state.nearest || nearestTrigger(world, state.player);
      if (!trigger) {
        showToast("请先靠近一个发光地点。", 1.5);
        return false;
      }
      const result = applyVisit(state.visited, trigger.placeId);
      state.visited = new Set(result.visitedPlaceIds);
      if (result.firstVisit) {
        showToast("已记录 D 层地点线索：" + trigger.label, 2.4);
        if (typeof opts.onExplore === "function") {
          opts.onExplore(trigger.placeId, {
            firstVisit: true,
            clueId: trigger.clueId,
            visitedPlaceIds: result.visitedPlaceIds.slice(),
          });
        }
      } else {
        showToast(trigger.label + "已记录；不会重复增加线索。", 1.9);
      }
      updateHud();
      return result.firstVisit;
    }

    function movementVector() {
      let x = 0;
      let y = 0;
      state.keys.forEach(function (code) {
        const direction = MOVEMENT_KEYS[code];
        if (direction) {
          x += direction[0];
          y += direction[1];
        }
      });
      if (x !== 0 && y !== 0) {
        const diagonal = Math.SQRT1_2;
        x *= diagonal;
        y *= diagonal;
      }
      return { x: x, y: y };
    }

    function update(delta) {
      const movement = movementVector();
      state.moving = movement.x !== 0 || movement.y !== 0;
      if (state.moving) {
        state.inputUsed = true;
        const next = attemptMove(
          world,
          state.player,
          movement.x * PLAYER_SPEED * delta,
          movement.y * PLAYER_SPEED * delta,
          PLAYER_RADIUS,
        );
        state.player.x = next.x;
        state.player.y = next.y;
        state.walkTime += delta;
        if (Math.abs(movement.x) > Math.abs(movement.y)) {
          state.facing = movement.x > 0 ? "right" : "left";
        } else {
          state.facing = movement.y > 0 ? "down" : "up";
        }
      }

      const targetCameraX = clamp(state.player.x - VIEW_WIDTH / 2, 0, Math.max(0, world.width - VIEW_WIDTH));
      const targetCameraY = clamp(state.player.y - VIEW_HEIGHT / 2, 0, Math.max(0, world.height - VIEW_HEIGHT));
      const follow = 1 - Math.pow(0.001, delta);
      state.camera.x += (targetCameraX - state.camera.x) * follow;
      state.camera.y += (targetCameraY - state.camera.y) * follow;
      state.nearest = nearestTrigger(world, state.player);
      if (state.toastUntil > 0 && state.elapsed >= state.toastUntil) {
        toastElement.classList.remove("is-visible");
        state.toastUntil = 0;
      }
      updateHud();
    }

    function frame(timestamp) {
      if (state.destroyed) return;
      if (!state.lastFrame) state.lastFrame = timestamp;
      const delta = clamp((timestamp - state.lastFrame) / 1000, 0, 0.04);
      state.lastFrame = timestamp;
      state.elapsed += delta;
      update(delta);
      render(timestamp);
      state.frameHandle = root.requestAnimationFrame(frame);
    }

    function keyDown(event) {
      if (MOVEMENT_KEYS[event.code]) {
        state.keys.add(event.code);
        event.preventDefault();
      } else if (INTERACT_KEYS.has(event.code)) {
        if (!event.repeat) interact();
        event.preventDefault();
      }
    }

    function keyUp(event) {
      if (MOVEMENT_KEYS[event.code]) {
        state.keys.delete(event.code);
        event.preventDefault();
      }
    }

    function loseFocus() {
      state.keys.clear();
    }

    function focus() {
      canvas.focus({ preventScroll: true });
    }

    function getState() {
      return Object.freeze({
        destroyed: state.destroyed,
        player: Object.freeze({ x: state.player.x, y: state.player.y }),
        camera: Object.freeze({ x: state.camera.x, y: state.camera.y }),
        visitedPlaceIds: Object.freeze(Array.from(state.visited)),
        nearestPlaceId: state.nearest ? state.nearest.placeId : null,
        assetMode: rootElement.dataset.assetMode || "loading",
        loadedAssetCount: assets.loaded,
      });
    }

    function destroy() {
      if (state.destroyed) return;
      state.destroyed = true;
      state.keys.clear();
      if (state.frameHandle) root.cancelAnimationFrame(state.frameHandle);
      canvas.removeEventListener("keydown", keyDown);
      canvas.removeEventListener("keyup", keyUp);
      canvas.removeEventListener("pointerdown", focus);
      root.removeEventListener("keyup", keyUp);
      root.removeEventListener("blur", loseFocus);
      interactButton.removeEventListener("click", interact);
      touchBindings.forEach(function (binding) {
        binding.button.removeEventListener("pointerdown", binding.down);
        binding.button.removeEventListener("pointerup", binding.up);
        binding.button.removeEventListener("pointercancel", binding.up);
        binding.button.removeEventListener("pointerleave", binding.up);
      });
      rootElement.dataset.gameDestroyed = "true";
      promptElement.textContent = "地点切片已暂停";
    }

    canvas.addEventListener("keydown", keyDown);
    canvas.addEventListener("keyup", keyUp);
    canvas.addEventListener("pointerdown", focus);
    root.addEventListener("keyup", keyUp);
    root.addEventListener("blur", loseFocus);
    interactButton.addEventListener("click", interact);

    const touchDirectionCodes = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" };
    const touchBindings = Array.from(rootElement.querySelectorAll("[data-move]")).map(function (button) {
      const code = touchDirectionCodes[button.dataset.move];
      const down = function (event) {
        event.preventDefault();
        state.keys.add(code);
        focus();
      };
      const up = function (event) {
        event.preventDefault();
        state.keys.delete(code);
      };
      button.addEventListener("pointerdown", down);
      button.addEventListener("pointerup", up);
      button.addEventListener("pointercancel", up);
      button.addEventListener("pointerleave", up);
      return { button: button, down: down, up: up };
    });

    state.camera.x = clamp(state.player.x - VIEW_WIDTH / 2, 0, Math.max(0, world.width - VIEW_WIDTH));
    state.camera.y = clamp(state.player.y - VIEW_HEIGHT / 2, 0, Math.max(0, world.height - VIEW_HEIGHT));
    updateHud();
    render(0);
    rootElement.dataset.gameReady = "true";
    state.frameHandle = root.requestAnimationFrame(frame);
    if (typeof opts.onReady === "function") opts.onReady(getState());

    return Object.freeze({
      destroy: destroy,
      focus: focus,
      getState: getState,
      interact: interact,
    });
  }

  return Object.freeze({
    mount: mount,
    testing: Object.freeze({
      tileKey: tileKey,
      tileIsBlocked: tileIsBlocked,
      canOccupy: canOccupy,
      attemptMove: attemptMove,
      reachableTileKeys: reachableTileKeys,
      nearestTrigger: nearestTrigger,
      applyVisit: applyVisit,
      flattenAssetManifest: flattenAssetManifest,
    }),
  });
});
