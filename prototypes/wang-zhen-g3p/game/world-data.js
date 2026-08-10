(function (root, factory) {
  "use strict";

  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.ShanheTownWorld = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const COLS = 40;
  const ROWS = 24;
  const TILE_SIZE = 48;
  const TERRAIN = Object.freeze({
    GROUND: 0,
    WATER: 1,
    BUILDING: 2,
    FENCE: 3,
    BOUNDARY: 4,
  });

  function matrix(fill) {
    return Array.from({ length: ROWS }, function () {
      return Array(COLS).fill(fill);
    });
  }

  function fillRect(target, x, y, width, height, value) {
    for (let row = y; row < y + height; row += 1) {
      for (let col = x; col < x + width; col += 1) {
        if (row >= 0 && row < ROWS && col >= 0 && col < COLS) {
          target[row][col] = value;
        }
      }
    }
  }

  const terrain = matrix(TERRAIN.GROUND);

  // 有边界的地点沙盘。所有几何均为 D 层可玩抽象，不宣称复原 1298 年旌德。
  for (let x = 0; x < COLS; x += 1) {
    terrain[0][x] = TERRAIN.BOUNDARY;
    terrain[ROWS - 1][x] = TERRAIN.BOUNDARY;
  }
  for (let y = 0; y < ROWS; y += 1) {
    terrain[y][0] = TERRAIN.BOUNDARY;
    terrain[y][COLS - 1] = TERRAIN.BOUNDARY;
  }

  // 河道贯穿南北；第 9–11 行为可通行木桥。
  for (let y = 1; y < ROWS - 1; y += 1) {
    if (y < 9 || y > 11) {
      fillRect(terrain, 18, y, 3, 1, TERRAIN.WATER);
    }
  }

  const buildings = [
    { id: "workshop", label: "书坊", x: 4, y: 3, width: 7, height: 4, roof: "ochre" },
    { id: "market", label: "市集", x: 12, y: 10, width: 5, height: 3, roof: "red" },
    { id: "homes", label: "宅院", x: 29, y: 4, width: 6, height: 4, roof: "slate" },
    { id: "wharf_store", label: "水埠货棚", x: 24, y: 17, width: 5, height: 4, roof: "ochre" },
  ];
  buildings.forEach(function (building) {
    fillRect(
      terrain,
      building.x,
      building.y,
      building.width,
      building.height,
      TERRAIN.BUILDING,
    );
  });

  // 围栏保留明确缺口，不形成不可达区域。
  for (let x = 2; x <= 15; x += 1) {
    if (x !== 8 && x !== 9) terrain[16][x] = TERRAIN.FENCE;
  }
  for (let y = 12; y <= 20; y += 1) {
    if (y !== 15 && y !== 16) terrain[y][36] = TERRAIN.FENCE;
  }

  const collision = terrain.map(function (row) {
    return row.map(function (cell) {
      return cell === TERRAIN.GROUND ? 0 : 1;
    });
  });

  const roads = Object.freeze([
    { x: 2, y: 8, width: 16, height: 2 },
    { x: 18, y: 9, width: 3, height: 3, bridge: true },
    { x: 21, y: 9, width: 16, height: 2 },
    { x: 7, y: 7, width: 2, height: 9 },
    { x: 14, y: 13, width: 2, height: 8 },
    { x: 22, y: 10, width: 2, height: 10 },
    { x: 30, y: 8, width: 2, height: 9 },
  ]);

  const fields = Object.freeze([
    { x: 2, y: 18, width: 10, height: 4, crop: "rice" },
    { x: 26, y: 12, width: 9, height: 4, crop: "mulberry" },
  ]);

  function trigger(placeId, clueId, kind, label, tileX, tileY, prompt) {
    return Object.freeze({
      placeId: placeId,
      clueId: clueId,
      kind: kind,
      label: label,
      tileX: tileX,
      tileY: tileY,
      x: (tileX + 0.5) * TILE_SIZE,
      y: (tileY + 0.5) * TILE_SIZE,
      radius: 78,
      prompt: prompt,
    });
  }

  const triggers = Object.freeze([
    trigger("WZ-D-PLACE-01", "WZ-D-CLUE-01", "workshop", "书坊", 8, 7, "查看活字工序关系"),
    trigger("WZ-D-PLACE-02", "WZ-D-CLUE-02", "market", "市集", 14, 13, "观察纸墨与人力关系"),
    trigger("WZ-D-PLACE-03", "WZ-D-CLUE-03", "wharf", "水埠", 22, 18, "记录材料来路"),
    trigger("WZ-D-PLACE-04", "WZ-D-CLUE-04", "homes", "宅院", 31, 8, "观察生产与日常的边界"),
  ]);

  const start = Object.freeze({
    tileX: 8,
    tileY: 8,
    x: 8.5 * TILE_SIZE,
    y: 8.5 * TILE_SIZE,
  });

  // 由宿主把 assets/game/asset-manifest.json 的同名字段内联后传入；
  // 经典脚本与 file:// 运行模式下不使用 fetch。
  const ASSET_MANIFEST_PATH = "assets/game/asset-manifest.json";
  const DEFAULT_ASSET_MANIFEST = Object.freeze({
    source: ASSET_MANIFEST_PATH,
    atlases: Object.freeze({
      town: Object.freeze({
        path: "assets/game/tiny-town-1.1/tilemap_packed.png",
        tileSize: 16,
        margin: 0,
        columns: 12,
      }),
      characters: Object.freeze({
        path: "assets/game/roguelike-characters-2.0/roguelikeChar_transparent.png",
        tileSize: 16,
        margin: 1,
        columns: 54,
      }),
    }),
    // Tiny Town 是通用 CC0 图集；下列裁切只作 D 层视觉构件，不是元代实物复原。
    frames: Object.freeze({
      ground: Object.freeze({ atlas: "town", col: 0, row: 0 }),
      road: Object.freeze({ atlas: "town", col: 1, row: 1 }),
      water: Object.freeze({ atlas: "town", col: 0, row: 3 }),
      bridge: Object.freeze({ atlas: "town", col: 10, row: 2 }),
      tree: Object.freeze({ atlas: "town", col: 2, row: 0, cols: 2, rows: 3 }),
      roofBlue: Object.freeze({ atlas: "town", col: 0, row: 3 }),
      roofRed: Object.freeze({ atlas: "town", col: 5, row: 3 }),
      wall: Object.freeze({ atlas: "town", col: 0, row: 5 }),
      door: Object.freeze({ atlas: "town", col: 1, row: 5 }),
      player: Object.freeze({ atlas: "characters", col: 0, row: 5 }),
    }),
  });

  const WORLD = Object.freeze({
    id: "WZ-D-TOWN-SLICE-01",
    title: "章节 E：书坊与水路",
    subtitle: "D 层地点视觉沙盘 · 非 1298 年地点复原",
    cols: COLS,
    rows: ROWS,
    tileSize: TILE_SIZE,
    width: COLS * TILE_SIZE,
    height: ROWS * TILE_SIZE,
    terrain: terrain,
    collision: collision,
    roads: roads,
    fields: fields,
    buildings: Object.freeze(buildings),
    triggers: triggers,
    start: start,
  });

  return Object.freeze({
    TERRAIN: TERRAIN,
    WORLD: WORLD,
    ASSET_MANIFEST_PATH: ASSET_MANIFEST_PATH,
    DEFAULT_ASSET_MANIFEST: DEFAULT_ASSET_MANIFEST,
  });
});
