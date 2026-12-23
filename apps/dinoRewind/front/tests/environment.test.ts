import assert from "node:assert/strict";
import test from "node:test";
import { MISSIONS, validateMissionCatalog } from "../src/game/catalog";
import { decorationKindsForWorld, supportsVines } from "../src/game/environment";
import { ENVIRONMENT_ATLAS, platformPatches } from "../src/game/environmentSprites";
import { Simulation } from "../src/game/simulation";
import { decorationOverGap, splitAtGaps, terrainPlatforms, vinePoint } from "../src/game/terrain";
import { placeBuilderItem, moveBuilderItem, resizeBuilderItem, deleteBuilderItem, type BuilderBrush } from "../src/models/missionMaker";
import type { Mission } from "../src/game/types";

function fixture(changes: Partial<Mission> = {}): Mission {
  return {
    ...structuredClone(MISSIONS[8]),
    width: 1000,
    playerStart: { x: 40, y: 228 },
    goal: { x: 950, y: 220 },
    platforms: [{ id: "floor", x: 0, y: 240, w: 1000, h: 30, kind: "solid", surface: "rock" }],
    enemies: [], hazards: [], waters: [], airPockets: [], collectibles: [], switches: [], mechanisms: [],
    checkpoints: [], vines: [], gaps: [], decorations: [], movables: [], breakables: [],
    timeLimit: 60, boss: null, chase: null, waterLevel: null, wind: 0,
    ...changes,
  };
}

function frames(simulation: Simulation, seconds: number) {
  for (let i = 0; i < Math.round(seconds * 60); i++) simulation.advance(1 / 60);
}

const brush: BuilderBrush = {
  tool: "gap", widthTiles: 4, platformKind: "oneWay", surface: "rock", enemySpecies: "allosaurus",
  enemyKind: "walker", chargeDirection: 1, projectile: "", decorationKind: "fern",
};

test("damage emits one haptic event per received hit, respects immunity and includes shield absorption", () => {
  const sim = new Simulation(fixture({ enemies: [{ id: "e1", species: "allosaurus", x: 40, y: 228, kind: "walker", speed: 0, patrol: 0, period: 4 }] }));
  frames(sim, 0.1);
  assert.equal(sim.drainDamageEvents(), 1);
  assert.equal(sim.drainDamageEvents(), 0);
  frames(sim, 0.8);
  assert.equal(sim.drainDamageEvents(), 0);
  sim.player.shield = true;
  const health = sim.player.health;
  frames(sim, 0.6);
  assert.equal(sim.drainDamageEvents(), 1);
  assert.equal(sim.player.health, health);
  assert.equal(sim.player.shield, false);
});

test("clouds disappear after three seconds of accumulated standing time and ignore time spent off them", () => {
  const sim = new Simulation(fixture({
    playerStart: { x: 40, y: 128 },
    platforms: [...fixture().platforms, { id: "cloud", x: 0, y: 140, w: 120, h: 18, kind: "cloud", surface: "rock" }],
  }));
  frames(sim, 2);
  assert.equal(sim.broken.has("cloud"), false);
  const contact = sim.snapshot().cloudContact.cloud;
  assert.ok(contact > 1.9 && contact <= 2.001);
  sim.player.x = 200;
  frames(sim, 1);
  assert.equal(sim.snapshot().cloudContact.cloud, contact);
  sim.player.x = 40;
  sim.player.y = 128;
  sim.player.vy = 0;
  frames(sim, 0.9);
  assert.equal(sim.broken.has("cloud"), false);
  frames(sim, 0.2);
  assert.equal(sim.broken.has("cloud"), true);
  assert.ok(!sim.snapshot().platforms.some((platform) => platform.id === "cloud"));
});

test("cloud contact uses real seconds while temporal slowdown only changes environmental motion", () => {
  const sim = new Simulation(fixture({
    playerStart: { x: 40, y: 128 }, power: "slow",
    platforms: [{ id: "cloud", x: 0, y: 140, w: 120, h: 18, kind: "cloud", surface: "rock" }],
  }));
  sim.command({ type: "power", active: true });
  frames(sim, 2.9);
  assert.ok(sim.environmentTime < 1);
  assert.equal(sim.broken.has("cloud"), false);
  frames(sim, 0.2);
  assert.equal(sim.broken.has("cloud"), true);
});

test("Chrono bites a vine, climbs, follows its swing and jumps free without immediate reattachment", () => {
  const vine = { id: "v1", x: 140, y: 20, length: 180, amplitude: 32, period: 4, phase: 0 };
  const sim = new Simulation(fixture({ playerStart: { x: 128, y: 180 }, vines: [vine] }));
  sim.command({ type: "attack", active: true });
  frames(sim, 1 / 60);
  assert.equal(sim.snapshot().attachedVine, "v1");
  assert.equal(sim.player.pose, "climb");
  sim.command({ type: "attack", active: false });
  const y = sim.player.y;
  sim.command({ type: "vertical", value: -1 });
  frames(sim, 0.4);
  assert.ok(sim.player.y < y - 20);
  sim.command({ type: "vertical", value: 0 });
  const x = sim.player.x;
  frames(sim, 0.4);
  assert.ok(Math.abs(sim.player.x - x) > 2);
  const mouth = { x: sim.player.x + sim.player.facing * 12, y: sim.player.y - 7 };
  const distance = Math.hypot(mouth.x - vine.x, mouth.y - vine.y);
  const grip = vinePoint(vine, sim.environmentTime, distance);
  assert.ok(Math.hypot(mouth.x - grip.x, mouth.y - grip.y) < 0.01);
  sim.command({ type: "jump", active: true });
  frames(sim, 1 / 60);
  assert.equal(sim.snapshot().attachedVine, null);
  assert.ok(sim.player.vy < -200);
  sim.command({ type: "vertical", value: -1 });
  frames(sim, 0.2);
  assert.equal(sim.snapshot().attachedVine, null);
});

test("gaps carve the same ground and water in the simulation without removing elevated bridges", () => {
  const gap = { id: "hole", x: 100, w: 100 };
  const mission = fixture({ gaps: [gap], waters: [{ x: 0, y: 180, w: 1000, h: 90, currentX: 0, currentY: 0 }] });
  assert.equal(decorationOverGap(mission, { id: "plant", kind: "bush", x: 140, y: 216, w: 24, h: 24 }), true);
  assert.equal(decorationOverGap(mission, { id: "plant", kind: "bush", x: 20, y: 216, w: 24, h: 24 }), false);
  assert.deepEqual(terrainPlatforms(mission).map(({ x, w }) => ({ x, w })), [{ x: 0, w: 100 }, { x: 200, w: 800 }]);
  const falling = new Simulation({ ...mission, playerStart: { x: 150, y: 228 } });
  frames(falling, 0.7);
  assert.equal(falling.reason, "fall");
  assert.equal(falling.player.swimming, false);
  const supported = new Simulation(fixture({ gaps: [gap] }));
  frames(supported, 0.3);
  supported.player.x = 250;
  frames(supported, 0.1);
  assert.equal(supported.player.x, 250);
  assert.equal(supported.player.grounded, true);
  const bridge = { ...mission.platforms[0], id: "bridge", x: 80, y: 180, w: 160, kind: "oneWay" as const };
  assert.ok(terrainPlatforms({ ...mission, platforms: [bridge] }).some((platform) => platform.w === 160));
  assert.deepEqual(splitAtGaps({ x: 20, y: 0, w: 40, h: 20 }, [{ id: "a", x: 0, w: 80 }]), []);
});

test("Maker gaps preserve safe points and support move, resize and delete without editing campaign ground", () => {
  const mission = fixture();
  const result = placeBuilderItem(mission, brush, { x: 240, y: 240 });
  assert.equal(result.mission.platforms[0].w, 1000);
  assert.equal(result.mission.gaps?.[0].w, 96);
  const selected = result.selected!;
  assert.equal(moveBuilderItem(result.mission, selected, { x: 20, y: 0 }), result.mission);
  assert.equal(placeBuilderItem(mission, brush, { x: 20, y: 240 }).mission, mission);
  const resized = resizeBuilderItem(result.mission, selected, 120, 30);
  assert.equal(resized.gaps?.[0].w, 120);
  assert.equal(deleteBuilderItem(resized, selected).gaps?.length, 0);
  assert.equal(moveBuilderItem(result.mission, { type: "start", index: 0 }, { x: 260, y: 228 }), result.mission);
});

test("Maker water can move above the stage and submerge the player without a surface to breathe", () => {
  const mission = fixture({ waters: [{ x: 0, y: 60, w: 1000, h: 210, currentX: 0, currentY: -65 }] });
  const submerged = moveBuilderItem(mission, { type: "water", index: 0 }, { x: 0, y: -30 });
  assert.equal(submerged.waters[0].y, -30);
  assert.equal(submerged.waters[0].h, 300);
  assert.equal(submerged.waters[0].y + submerged.waters[0].h, 270);

  const simulation = new Simulation(submerged);
  simulation.player.y = 20;
  simulation.player.vy = -80;
  simulation.oxygen = 6;
  frames(simulation, 0.2);
  assert.equal(simulation.player.swimming, true);
  assert.equal(simulation.player.y, 12, "upward movement and current must stop at the top of the visible play area");
  assert.ok(simulation.oxygen < 6, "remaining against the water surface must not restore oxygen");

  const missions = structuredClone(MISSIONS);
  missions[0].waters = [{ x: 0, y: -30, w: missions[0].width, h: 300, currentX: 0, currentY: 0 }];
  assert.ok(!validateMissionCatalog(missions).some((issue) => issue.includes("waters")));
});

test("Maker and imported catalogs reject vines, clouds and plants in incompatible periods", () => {
  assert.equal(supportsVines(1), false);
  assert.equal(supportsVines(9), true);
  assert.ok(!decorationKindsForWorld(9).includes("grass"));
  assert.ok(decorationKindsForWorld(14).includes("grass"));
  const aquatic = fixture({ world: 1 });
  for (const change of [{ tool: "vine" as const }, { tool: "platform" as const, platformKind: "cloud" as const }, { tool: "decoration" as const, decorationKind: "grass" as const }]) {
    assert.equal(placeBuilderItem(aquatic, { ...brush, ...change }, { x: 240, y: 60 }).mission, aquatic);
  }
  const missions = structuredClone(MISSIONS);
  missions[0].vines = [{ id: "invalid", x: 240, y: 30, length: 100, amplitude: 20, period: 4, phase: 0 }];
  assert.ok(validateMissionCatalog(missions).some((issue) => issue.includes("vines")));
  delete missions[0].vines;
  missions[0].platforms[0].kind = "cloud";
  assert.ok(validateMissionCatalog(missions).some((issue) => issue.includes("platforms")));
  const atBottom = placeBuilderItem(fixture(), { ...brush, tool: "vine" }, { x: 240, y: 269 });
  assert.ok(atBottom.mission.vines!.at(-1)!.y + atBottom.mission.vines!.at(-1)!.length <= 270);
});

test("Maker places a three-enemy charger group in its configured direction", () => {
  const mission = fixture();
  const rightward = placeBuilderItem(mission, {
    ...brush,
    tool: "enemy",
    enemySpecies: "allosaurus",
    enemyKind: "charger",
    chargeDirection: 1,
  }, { x: 400, y: 228 });
  const group = rightward.mission.enemies.slice(-3);
  assert.equal(group.length, 3);
  assert.deepEqual(group.map((enemy) => enemy.chargeDirection), [1, 1, 1]);
  assert.ok(group[0].x < group[1].x && group[1].x < group[2].x);

  const leftward = placeBuilderItem(mission, {
    ...brush,
    tool: "enemy",
    enemySpecies: "allosaurus",
    enemyKind: "charger",
    chargeDirection: -1,
  }, { x: 400, y: 228 });
  const leftGroup = leftward.mission.enemies.slice(-3);
  assert.deepEqual(leftGroup.map((enemy) => enemy.chargeDirection), [-1, -1, -1]);
  assert.ok(leftGroup[0].x > leftGroup[1].x && leftGroup[1].x > leftGroup[2].x);
});

test("sprite patches cover resized platforms without extending beyond target or atlas frames", () => {
  for (const key of ["rock", "flatRock", "cloud", "ice"] as const) {
    for (const size of [{ w: 25, h: 12 }, { w: 377, h: 57 }, { w: 1200, h: 30 }]) {
      const bounds = { x: 23, y: 190, ...size };
      const patches = platformPatches(key, bounds);
      const frame = ENVIRONMENT_ATLAS.frames[key];
      const area = patches.reduce((sum, patch) => sum + patch.target.w * patch.target.h, 0);
      assert.ok(Math.abs(area - bounds.w * bounds.h) < 0.01);
      for (const { source, target } of patches) {
        assert.ok(source.x >= frame.x && source.x + source.w <= frame.x + frame.w + 0.001);
        assert.ok(source.y >= frame.y && source.y + source.h <= frame.y + frame.h + 0.001);
        assert.ok(target.x >= bounds.x && target.x + target.w <= bounds.x + bounds.w + 0.001);
        assert.ok(target.y >= bounds.y && target.y + target.h <= bounds.y + bounds.h + 0.001);
      }
    }
  }
});
