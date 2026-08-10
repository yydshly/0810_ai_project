import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const worldApi = require("./world-data.js");
const gameApi = require("./game-2d.js");

const world = worldApi.WORLD;
const test = gameApi.testing;
const prototypeRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

assert.equal(world.cols, 40, "world must have 40 columns");
assert.equal(world.rows, 24, "world must have 24 rows");
assert.equal(world.width, 1920, "world width must be 1920 px");
assert.equal(world.height, 1152, "world height must be 1152 px");
assert.equal(world.collision.length, 24, "collision matrix row count");
assert.ok(world.collision.every((row) => row.length === 40), "collision matrix column count");

assert.equal(test.tileIsBlocked(world, 18, 6), true, "river blocks movement");
assert.equal(test.tileIsBlocked(world, 19, 10), false, "bridge opening is walkable");
assert.equal(test.tileIsBlocked(world, 6, 4), true, "workshop footprint blocks movement");
assert.equal(test.tileIsBlocked(world, 4, 16), true, "fence blocks movement");
assert.equal(test.tileIsBlocked(world, 8, 16), false, "fence gap remains walkable");
assert.equal(test.tileIsBlocked(world, -1, 4), true, "outside world is blocked");

const reachable = test.reachableTileKeys(world, world.start);
for (const trigger of world.triggers) {
  assert.ok(
    reachable.has(test.tileKey(trigger.tileX, trigger.tileY)),
    `${trigger.placeId} (${trigger.label}) must be reachable from spawn`,
  );
  assert.equal(
    test.canOccupy(world, trigger.x, trigger.y, 14),
    true,
    `${trigger.placeId} interaction tile must fit the player`,
  );
}

const riverLeft = { x: 18 * world.tileSize - 16, y: 6.5 * world.tileSize };
const attemptedCrossing = test.attemptMove(world, riverLeft, 30, 0, 14);
assert.equal(attemptedCrossing.x, riverLeft.x, "player cannot move through river collision");
assert.equal(attemptedCrossing.y, riverLeft.y, "blocked horizontal move preserves y");

const firstTrigger = world.triggers[0];
assert.equal(
  test.nearestTrigger(world, { x: firstTrigger.x, y: firstTrigger.y }).placeId,
  firstTrigger.placeId,
  "proximity finds the matching trigger",
);
assert.equal(
  test.nearestTrigger(world, world.start).placeId,
  firstTrigger.placeId,
  "spawn deliberately begins near the workshop so the first interaction is immediately visible",
);

const firstVisit = test.applyVisit([], firstTrigger.placeId);
assert.equal(firstVisit.firstVisit, true, "first interaction collects a clue");
assert.equal(firstVisit.count, 1, "first interaction increments count");
const repeatedVisit = test.applyVisit(firstVisit.visitedPlaceIds, firstTrigger.placeId);
assert.equal(repeatedVisit.firstVisit, false, "repeat interaction is detected");
assert.equal(repeatedVisit.count, 1, "repeat interaction never increments count");

const manifestRecords = test.flattenAssetManifest({
  terrain: { ground: "assets/game/tiles/ground.png", bad: "https://example.com/bad.png" },
  playerWalk: ["assets/game/characters/walk-0.png", "../outside.png"],
  props: { workshop: "assets/game/props/workshop.png" },
});
assert.deepEqual(
  manifestRecords.map((record) => record.key),
  ["terrain.ground", "playerWalk.0", "props.workshop"],
  "runtime only accepts local in-repository asset paths",
);

const runtimeAssets = test.flattenAssetManifest(worldApi.DEFAULT_ASSET_MANIFEST);
assert.deepEqual(
  runtimeAssets.map((record) => record.key),
  ["atlases.town", "atlases.characters"],
  "default runtime preloads the two governed CC0 atlases directly",
);
for (const record of runtimeAssets) {
  assert.ok(existsSync(resolve(prototypeRoot, record.path)), `${record.path} must exist locally`);
}

assert.equal(typeof gameApi.mount, "function", "stable mount API is exported");

console.log(
  `game-2d: PASS (${reachable.size} walkable tiles; ${world.triggers.length} reachable triggers; repeat-safe)`,
);
