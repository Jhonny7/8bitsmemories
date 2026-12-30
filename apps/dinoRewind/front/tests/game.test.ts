import "./catalog.test";
import "./environment.test";
import "./audio.test";
import "./aquatic-route.test";
import "./encounters.test";
import "./temporal-cycle.test";
import assert from "node:assert/strict";
import test from "node:test";
import { MISSIONS } from "../src/game/catalog";
import { dinoFrameForPose, enemyAnimationFrame, enemySpriteMotion } from "../src/game/pixelArt";
import { Simulation, intersects } from "../src/game/simulation";
import { enemyBounds, enemyVisual } from "../src/game/spriteCatalog";
import { backdropTiles, worldBackdropFrame, WORLD_BACKDROP_HEIGHT, WORLD_BACKDROP_WIDTH } from "../src/game/backdropCatalog";
import { canDeleteBuilderItem, deleteBuilderItem, moveBuilderItem, placeBuilderItem, resizeBuilderItem, type BuilderBrush } from "../src/models/missionMaker";
import type { Mission } from "../src/game/types";

function fixture(changes: Partial<Mission> = {}): Mission {
  return {
    ...structuredClone(MISSIONS[0]),
    width: 1000,
    playerStart: { x: 40, y: 228 },
    goal: { x: 900, y: 220 },
    timeLimit: 60,
    timeCap: 75,
    medalTime: 20,
    platforms: [{ id: "floor", x: 0, y: 240, w: 1000, h: 30, kind: "solid", surface: "rock" }],
    enemies: [],
    hazards: [],
    waters: [],
    airPockets: [],
    collectibles: [],
    switches: [],
    mechanisms: [],
    checkpoints: [],
    boss: null,
    chase: null,
    waterLevel: null,
    wind: 0,
    breathing: undefined,
    vines: [],
    gaps: [],
    movables: [],
    breakables: [],
    ...changes,
  };
}

function frames(simulation: Simulation, seconds: number): void {
  for (let i = 0; i < Math.ceil(seconds * 60); i++) simulation.advance(1 / 60);
}

test("world backdrops stay within atlas cells and mirror adjoining edges throughout scrolling", () => {
  for (const mission of MISSIONS) {
    const frame = worldBackdropFrame(mission.worldKey);
    assert.ok(Object.values(frame).every(Number.isInteger));
    assert.ok(frame.x > 0 && frame.y > 0 && frame.w > 0 && frame.h > 0);
    assert.ok(frame.x + frame.w < WORLD_BACKDROP_WIDTH);
    assert.ok(frame.y + frame.h < WORLD_BACKDROP_HEIGHT);
  }
  assert.deepEqual(worldBackdropFrame("ediacaran"), worldBackdropFrame("cambrian"));
  assert.notDeepEqual(worldBackdropFrame("cambrian"), worldBackdropFrame("carboniferous"));
  for (const camera of [0, 1, 479, 1000, 5333, 5334, 10666, 10667, 49999]) {
    const [left, right] = backdropTiles(camera);
    assert.ok(left.x <= 0 && left.x + 480 > 0);
    assert.equal(left.x + 480, right.x);
    assert.ok(right.x + 480 >= 480);
    assert.notEqual(left.mirrored, right.mirrored);
  }
  assert.equal(backdropTiles(5334)[0].mirrored, true);
  assert.equal(backdropTiles(10667)[0].mirrored, false);
});

test("Chrono pose animations stay inside the six-column sprite sheet and advance", () => {
  for (const pose of ["idle", "walk", "run", "jump", "swim", "attack", "hurt", "dead"]) {
    const observedFrames = new Set(Array.from({ length: 80 }, (_, index) => dinoFrameForPose(pose, index / 40)));
    assert.ok([...observedFrames].every((frame) => frame >= 0 && frame < 30));
    assert.ok(observedFrames.size > 1, `${pose} should animate over time`);
  }
  assert.equal(dinoFrameForPose("walk", 0), 6);
  assert.equal(dinoFrameForPose("run", 0), 12);
  assert.equal(dinoFrameForPose("attack", 0), 18);
  assert.equal(dinoFrameForPose("jump", 0), 24);
});

test("enemy animation advances through four real frames and respects reduced motion", () => {
  for (const kind of ["walker", "swimmer", "flyer", "charger", "jumper", "ambusher"] as const) {
    const observedFrames = new Set(Array.from({ length: 80 }, (_, index) => enemyAnimationFrame(kind, index / 40, 23, false)));
    assert.deepEqual([...observedFrames].sort(), [0, 1, 2, 3], `${kind} should advance through all sprite frames`);
    assert.equal(enemyAnimationFrame(kind, 0.4, 23, true), 0);
  }
});

test("enemy sprite motion changes by animation time for each behavior", () => {
  for (const kind of ["walker", "swimmer", "flyer", "charger", "jumper", "ambusher"] as const) {
    const firstFrame = enemySpriteMotion(kind, 0, 23);
    const laterFrame = enemySpriteMotion(kind, 0.2, 23);
    assert.notDeepEqual(laterFrame, firstFrame, `${kind} should show motion`);
  }
});

test("patrolling enemies move and ranged enemies launch their configured projectile", () => {
  const simulation = new Simulation(fixture({
    enemies: [
      { id: "walker-1", species: "allosaurus", kind: "walker", x: 240, y: 228, patrol: 80, speed: 50, period: 3 },
      { id: "shooter-1", species: "allosaurus", kind: "ambusher", x: 180, y: 228, patrol: 60, speed: 50, period: 3, attack: { projectile: "fossil", period: 0.4, speed: 100 } },
    ],
  }));
  const initialWalkerX = simulation.enemies[0].x;
  frames(simulation, 0.5);
  assert.notEqual(simulation.enemies[0].x, initialWalkerX);
  assert.ok(simulation.snapshot().projectiles.some((projectile) => projectile.kind === "fossil"));
});

test("configured charger groups keep their direction while crossing the level", () => {
  const make = (chargeDirection: -1 | 1) => new Simulation(fixture({
    playerStart: { x: 40, y: 228 },
    enemies: [{ id: `maker-enemy-12345678901234567890-${chargeDirection}`, species: "allosaurus", kind: "charger", x: 400, y: 228, patrol: 48, speed: 72, period: 4, chargeDirection }],
  }));
  const rightward = make(1);
  const leftward = make(-1);
  const initialX = 400;
  frames(rightward, 1.2);
  frames(leftward, 1.2);
  assert.ok(rightward.enemies[0].x > initialX);
  assert.ok(leftward.enemies[0].x < initialX);
  assert.equal(rightward.enemies[0].facing, 1);
  assert.equal(leftward.enemies[0].facing, -1);
});

test("the simulation is deterministic at the fixed timestep across rendering rates", () => {
  const a = new Simulation(fixture());
  const b = new Simulation(fixture());
  a.command({ type: "axis", value: 1 });
  b.command({ type: "axis", value: 1 });
  for (let i = 0; i < 120; i++) a.advance(1 / 60);
  for (let i = 0; i < 60; i++) b.advance(1 / 30);
  assert.equal(a.player.x, b.player.x);
  assert.equal(a.remaining, b.remaining);
});

test("run builds naturally, stops without ice, and never tunnels through solid walls", () => {
  const mission = fixture();
  mission.platforms.push({ id: "wall", x: 300, y: 120, w: 20, h: 120, kind: "solid", surface: "rock" });
  const simulation = new Simulation(mission);
  simulation.command({ type: "axis", value: 1 });
  frames(simulation, 3);
  assert.equal(simulation.player.x, 291);
  assert.equal(simulation.player.health, 3);
  simulation.command({ type: "axis", value: 0 });
  frames(simulation, 0.5);
  assert.equal(simulation.player.vx, 0);
});

test("a held jump rises higher than a tap and returns to the same floor", () => {
  const short = new Simulation(fixture());
  const long = new Simulation(fixture());
  frames(short, 0.05);
  frames(long, 0.05);
  short.command({ type: "jump", active: true });
  long.command({ type: "jump", active: true });
  frames(short, 0.05);
  frames(long, 0.05);
  short.command({ type: "jump", active: false });
  let shortPeak = 228;
  let longPeak = 228;
  for (let i = 0; i < 45; i++) {
    short.advance(1 / 60);
    long.advance(1 / 60);
    shortPeak = Math.min(shortPeak, short.player.y);
    longPeak = Math.min(longPeak, long.player.y);
  }
  assert.ok(longPeak < shortPeak - 20);
  frames(long, 0.4);
  assert.equal(long.player.grounded, true);
});

test("a jump pressed just before landing is buffered and executes on contact", () => {
  const simulation = new Simulation(fixture());
  frames(simulation, 0.05);
  simulation.command({ type: "jump", active: true });
  frames(simulation, 0.25);
  simulation.command({ type: "jump", active: false });
  for (let i = 0; i < 90 && !(simulation.player.y > 214 && simulation.player.vy > 0); i++) simulation.advance(1 / 60);
  assert.equal(simulation.player.grounded, false);
  simulation.command({ type: "jump", active: true });
  frames(simulation, 0.12);
  assert.ok(simulation.player.vy < 0);
});

test("time expiry beats portal overlap and difficulty has independent time margins", () => {
  const mission = fixture({ goal: { x: 40, y: 228 }, timeLimit: 1 / 60 });
  const simulation = new Simulation(mission);
  simulation.advance(1 / 60);
  assert.equal(simulation.phase, "lost");
  assert.equal(simulation.reason, "time");
  assert.equal(simulation.result().stars, 0);
  assert.ok(new Simulation(fixture(), "adventure").remaining > new Simulation(fixture(), "classic").remaining);
  assert.ok(new Simulation(fixture(), "expert").remaining < new Simulation(fixture(), "classic").remaining);
});

test("not advancing freezes world and timer, clearing input prevents stuck movement", () => {
  const simulation = new Simulation(fixture());
  simulation.command({ type: "axis", value: 1 });
  frames(simulation, 0.2);
  const paused = simulation.snapshot();
  simulation.clearInput();
  assert.equal(simulation.elapsed, paused.elapsed);
  assert.equal(simulation.player.x, paused.player.x);
  frames(simulation, 0.4);
  assert.equal(simulation.player.vx, 0);
});

test("fossils, time pickups and switches are collected once and respect the cap", () => {
  const simulation = new Simulation(fixture({
    timeCap: 61,
    collectibles: [
      { id: "f1", kind: "fossil", x: 40, y: 228 },
      { id: "clock", kind: "clock10", x: 40, y: 228 },
    ],
    switches: [{ id: "s1", kind: "touch", x: 30, y: 215, w: 20, h: 25 }],
  }));
  frames(simulation, 0.1);
  assert.equal(simulation.snapshot().fossils, 1);
  assert.equal(simulation.collected.size, 2);
  assert.equal(simulation.activated.size, 1);
  assert.ok(simulation.remaining <= 61 && simulation.remaining > 60);
  frames(simulation, 1);
  assert.equal(simulation.snapshot().fossils, 1);
  assert.ok(simulation.remaining < 61);
});

test("unactivated gates prevent exit and a touch switch opens the shared mechanism", () => {
  const mission = fixture({
    switches: [{ id: "s1", kind: "touch", x: 100, y: 216, w: 20, h: 24 }],
    mechanisms: [{ id: "g1", kind: "gate", x: 300, y: 130, w: 18, h: 110, switchIds: ["s1"] }],
  });
  const simulation = new Simulation(mission);
  simulation.command({ type: "axis", value: 1 });
  frames(simulation, 3);
  assert.ok(simulation.activated.has("s1"));
  assert.ok(simulation.player.x > 300);
});

test("moving platforms carry the hero and crumbling platforms disappear after their delay", () => {
  const mission = fixture({
    playerStart: { x: 70, y: 168 },
    platforms: [{ id: "lift", x: 40, y: 180, w: 100, h: 12, kind: "moving", surface: "wood", motion: { axis: "x", distance: 30, period: 4, phase: 0 } }],
  });
  const simulation = new Simulation(mission);
  frames(simulation, 0.5);
  assert.ok(simulation.player.x > 75);
  assert.equal(simulation.player.grounded, true);
  const crumbling = new Simulation(fixture({ platforms: [{ id: "weak", x: 0, y: 240, w: 1000, h: 12, kind: "crumble", surface: "rock", delay: 0.2 }] }));
  frames(crumbling, 0.3);
  assert.ok(crumbling.broken.has("weak"));
  frames(crumbling, 0.5);
  assert.equal(crumbling.phase, "lost");
  assert.equal(crumbling.reason, "fall");
});

test("damage has invulnerability and a shield absorbs exactly one strike", () => {
  const simulation = new Simulation(fixture({
    collectibles: [{ id: "shield", kind: "shield", x: 40, y: 228 }],
    hazards: [{ id: "spike", kind: "spikes", x: 20, y: 226, w: 50, h: 14, period: 1, phase: 0 }],
  }));
  frames(simulation, 0.2);
  assert.equal(simulation.player.health, 3);
  assert.equal(simulation.player.shield, false);
  frames(simulation, 1.4);
  assert.equal(simulation.player.health, 2);
});

test("every campaign enemy damages on contact, including enemies in old harmless drafts", () => {
  for (const mission of MISSIONS) {
    for (const enemy of mission.enemies) {
      assert.equal("harmless" in enemy, false);
      const simulation = new Simulation(fixture({
        enemies: [{ ...enemy, x: 40, y: 228, speed: 0, patrol: 0, attack: undefined }],
      }));
      simulation.enemies[0].phaseOffset = 0;
      frames(simulation, 0.05);
      assert.equal(simulation.player.health, 2, `${mission.id}/${enemy.species}`);
    }
  }
  const legacyEnemy = { ...MISSIONS[0].enemies[0], x: 40, y: 228, speed: 0, patrol: 0, harmless: true };
  const legacy = new Simulation(fixture({ enemies: [legacyEnemy] }));
  legacy.player.shield = true;
  frames(legacy, 0.05);
  assert.equal(legacy.player.health, 3);
  assert.equal(legacy.player.shield, false);
  frames(legacy, 0.5);
  assert.equal(legacy.player.health, 3);
  frames(legacy, 0.9);
  assert.equal(legacy.player.health, 2);
  const attackable = new Simulation(fixture({ enemies: [{ ...legacyEnemy, x: 60 }] }));
  attackable.command({ type: "attack", active: true });
  frames(attackable, 0.05);
  assert.equal(attackable.enemies[0].alive, false);
});

test("swimming responds to stroke and current; air pockets restore oxygen", () => {
  const mission = fixture({
    waters: [{ x: 0, y: 60, w: 1000, h: 180, currentX: 20, currentY: 0 }],
  });
  const simulation = new Simulation(mission);
  frames(simulation, 1);
  assert.equal(simulation.player.swimming, true);
  assert.ok(simulation.player.x > 40);
  assert.ok(simulation.oxygen < 12);
  simulation.command({ type: "jump", active: true });
  frames(simulation, 0.2);
  assert.ok(simulation.player.y < 220);
  const pocket = new Simulation({ ...mission, airPockets: [{ x: 0, y: 200, w: 1000, h: 40 }] });
  frames(pocket, 1);
  assert.equal(pocket.oxygen, 12);
});

test("underwater movement sinks naturally and requires another press for another stroke", () => {
  const mission = fixture({
    playerStart: { x: 80, y: 160 },
    platforms: [{ id: "floor", x: 0, y: 264, w: 1000, h: 6, kind: "solid", surface: "sand" }],
    waters: [{ x: 0, y: 20, w: 1000, h: 244, currentX: 0, currentY: 0 }],
  });
  const sinking = new Simulation(mission);
  frames(sinking, 0.4);
  assert.equal(sinking.player.swimming, true);
  assert.equal(sinking.player.pose, "swim");
  assert.ok(sinking.player.y > mission.playerStart.y);
  assert.ok(sinking.player.vy > 0);

  const held = new Simulation(mission);
  const tapped = new Simulation(mission);
  for (const simulation of [held, tapped]) {
    simulation.command({ type: "jump", active: true });
    frames(simulation, 0.1);
  }
  tapped.command({ type: "jump", active: false });
  frames(held, 1.9);
  frames(tapped, 1.9);
  assert.equal(held.player.y, tapped.player.y, "holding swim must not repeat strokes");
  assert.ok(held.player.vy > 0, "the character should sink after the stroke expires");
  tapped.command({ type: "jump", active: true });
  frames(tapped, 0.1);
  assert.ok(tapped.player.vy < 0, "a fresh press must produce another upward stroke");
});

test("one swim stroke rises gently and repeated clicks do not stack upward speed", () => {
  const mission = fixture({
    playerStart: { x: 80, y: 180 },
    platforms: [],
    waters: [{ x: 0, y: 20, w: 1000, h: 250, currentX: 0, currentY: 0 }],
  });
  const simulation = new Simulation(mission);
  simulation.command({ type: "jump", active: true });
  frames(simulation, 1 / 60);
  simulation.command({ type: "jump", active: false });
  let highest = simulation.player.y;
  for (let frame = 0; frame < 89; frame++) {
    frames(simulation, 1 / 60);
    highest = Math.min(highest, simulation.player.y);
  }
  const rise = mission.playerStart.y - highest;
  assert.ok(rise >= 24 && rise <= 42, `single stroke rose ${rise} pixels`);
  assert.ok(simulation.player.vy > 0);
  const repeated = new Simulation(mission);
  for (let press = 0; press < 12; press++) {
    repeated.command({ type: "jump", active: true });
    frames(repeated, 1 / 60);
    assert.ok(repeated.player.vy >= -85 && repeated.player.vy < 0);
    repeated.command({ type: "jump", active: false });
    frames(repeated, 1 / 60);
  }
});

test("oxygen depends on the head being submerged and does not refill from a pocket below it", () => {
  const mission = fixture({
    playerStart: { x: 80, y: 46 },
    waters: [{ x: 0, y: 40, w: 1000, h: 200, currentX: 0, currentY: 0 }],
  });
  const surfaced = new Simulation(mission);
  surfaced.oxygen = 6;
  surfaced.advance(1 / 60);
  assert.equal(surfaced.player.swimming, true);
  assert.ok(surfaced.oxygen > 6, "the head above the surface must replenish air");

  const submerged = new Simulation({ ...mission, playerStart: { x: 80, y: 100 } });
  submerged.oxygen = 6;
  submerged.advance(1 / 60);
  assert.ok(submerged.oxygen < 6);

  const pocketBelowHead = new Simulation({
    ...mission,
    playerStart: { x: 80, y: 100 },
    airPockets: [{ x: 60, y: 100, w: 40, h: 24 }],
  });
  pocketBelowHead.oxygen = 6;
  pocketBelowHead.advance(1 / 60);
  assert.ok(pocketBelowHead.oxygen < 6, "touching air with the body must not replenish air");

  const breathing = new Simulation({
    ...mission,
    playerStart: { x: 80, y: 100 },
    airPockets: [{ x: 60, y: 78, w: 40, h: 24 }],
  });
  breathing.oxygen = 6;
  breathing.advance(1 / 60);
  assert.ok(breathing.oxygen > 6);
});

test("exhausting underwater oxygen removes health and an aquatic checkpoint restores breathing", () => {
  const simulation = new Simulation(fixture({
    playerStart: { x: 80, y: 140 },
    waters: [{ x: 0, y: 20, w: 1000, h: 220, currentX: 0, currentY: 0 }],
    checkpoints: [{ x: 100, y: 140 }],
  }));
  simulation.oxygen = 0.01;
  frames(simulation, 0.1);
  assert.equal(simulation.player.health, 2);
  assert.equal(simulation.checkpoint, 1);
  assert.equal(simulation.player.grounded, false);
  simulation.phase = "lost";
  simulation.reason = "health";
  simulation.player.health = 0;
  simulation.oxygen = 0;
  assert.equal(simulation.resumeCheckpoint(), true);
  assert.equal(simulation.player.health, simulation.player.maxHealth);
  assert.equal(simulation.oxygen, 12);
  assert.equal(simulation.player.x, 100);
  assert.equal(simulation.player.y, 140);
});

test("mission breathing settings control capacity, refill speed and checkpoint restoration", () => {
  const simulation = new Simulation(fixture({
    playerStart: { x: 80, y: 140 },
    waters: [{ x: 0, y: -24, w: 1000, h: 294, currentX: 0, currentY: 0 }],
    airPockets: [{ x: 60, y: 115, w: 60, h: 60 }],
    checkpoints: [{ x: 80, y: 140 }],
    breathing: { capacity: 8, refillRate: 2 },
  }));
  assert.equal(simulation.oxygen, 8);
  assert.equal(simulation.snapshot().maxOxygen, 8);
  simulation.oxygen = 3;
  frames(simulation, 0.5);
  assert.ok(Math.abs(simulation.oxygen - 4) < 0.05);
  simulation.player.x = 160;
  const before = simulation.oxygen;
  frames(simulation, 0.5);
  assert.ok(Math.abs(simulation.oxygen - before + 0.5) < 0.05);
  simulation.phase = "lost";
  simulation.reason = "health";
  simulation.oxygen = 0;
  assert.equal(simulation.resumeCheckpoint(), true);
  assert.equal(simulation.oxygen, 8);
});

test("long pursuit missions retry from a checkpoint with the chase behind and the clock preserved", () => {
  const simulation = new Simulation(fixture({
    playerStart: { x: 160, y: 228 },
    checkpoints: [{ x: 160, y: 228 }],
    chase: { kind: "collapse", speed: 80, startDelay: 1 },
  }));
  frames(simulation, 6);
  assert.equal(simulation.reason, "chase");
  const remaining = simulation.remaining;
  assert.equal(simulation.resumeCheckpoint(), true);
  assert.equal(simulation.player.x, 160);
  assert.equal(simulation.remaining, remaining);
  assert.ok(simulation.snapshot().chaseX < simulation.player.x - 100);
  frames(simulation, 0.5);
  assert.equal(simulation.phase, "playing");
  simulation.phase = "lost";
  simulation.remaining = 0;
  assert.equal(simulation.resumeCheckpoint(), false);
});

test("species sizes and collision bounds preserve large animals and feet alignment", () => {
  const tyrannosaur = enemyVisual("trex");
  const mammoth = enemyVisual("mammuthus");
  const bear = enemyVisual("brown_bear");
  assert.ok(tyrannosaur.h > mammoth.h && mammoth.h > bear.h);
  assert.equal(tyrannosaur.tilesHigh, 3);
  assert.equal(mammoth.tilesHigh, 2);
  assert.equal(bear.tilesHigh, 1);
  const terrestrial = enemyBounds({ x: 100, y: 228, species: "mammuthus", kind: "walker" });
  const aquatic = enemyBounds({ x: 100, y: 140, species: "dunkleosteus", kind: "swimmer" });
  assert.equal(terrestrial.y + terrestrial.h, 240);
  assert.equal(aquatic.y + aquatic.h / 2, 140);
  assert.ok(terrestrial.w > 0 && terrestrial.h > 0 && aquatic.w > 0 && aquatic.h > 0);
});

test("visual mission editing places and resizes pieces without mutating the campaign", () => {
  const mission = structuredClone(MISSIONS[0]);
  const before = JSON.stringify(mission);
  const brush: BuilderBrush = {
    tool: "platform",
    platformKind: "oneWay",
    surface: "sand",
    widthTiles: 4,
    enemySpecies: "dickinsonia",
    enemyKind: "swimmer",
    chargeDirection: 1,
    projectile: "",
    decorationKind: "algae",
  };
  const placed = placeBuilderItem(mission, brush, { x: 240, y: 168 });
  assert.ok(placed.selected);
  const platform = placed.mission.platforms.at(-1)!;
  assert.equal(platform.w, 96);
  assert.equal(platform.kind, "oneWay");
  const widened = resizeBuilderItem(placed.mission, placed.selected, 192, 12);
  assert.equal(widened.platforms.at(-1)?.w, 192);
  const moved = moveBuilderItem(widened, placed.selected, { x: 288, y: 144 });
  assert.equal(moved.platforms.at(-1)?.x, 288);
  assert.equal(moved.platforms.at(-1)?.y, 144);
  const removed = deleteBuilderItem(moved, placed.selected);
  assert.equal(removed.platforms.length, mission.platforms.length);
  assert.equal(JSON.stringify(mission), before);
  const uniqueFauna = { ...mission, enemies: mission.enemies.filter((enemy, index, enemies) => enemies.findIndex((entry) => entry.species === enemy.species) === index) };
  assert.equal(canDeleteBuilderItem(uniqueFauna, { type: "enemy", index: 0 }), false);

  for (const tool of ["water", "air", "decoration", "hazard", "enemy", "checkpoint"] as const) {
    const next = placeBuilderItem(mission, { ...brush, tool }, { x: 240, y: 168 });
    assert.equal(next.selected?.type, tool);
    assert.equal(JSON.stringify(mission), before);
  }
});

test("Maker checkpoints require stable support or water before insertion and movement", () => {
  const mission = fixture({
    platforms: [{ id: "ledge", x: 0, y: 180, w: 240, h: 12, kind: "oneWay", surface: "rock" }],
    waters: [{ x: 500, y: 60, w: 300, h: 210, currentX: 0, currentY: 0 }],
    checkpoints: [{ x: 120, y: 168 }],
  });
  const brush: BuilderBrush = {
    tool: "checkpoint", platformKind: "solid", surface: "rock", widthTiles: 4,
    enemySpecies: "dickinsonia", enemyKind: "swimmer", chargeDirection: 1, projectile: "", decorationKind: "algae",
  };
  const unsupported = { x: 360, y: 120 };
  const rejected = placeBuilderItem(mission, brush, unsupported);
  assert.equal(rejected.mission, mission);
  assert.equal(rejected.selected, null);
  assert.equal(moveBuilderItem(mission, { type: "checkpoint", index: 0 }, unsupported), mission);
  const onLedge = placeBuilderItem(mission, brush, { x: 180, y: 120 });
  assert.deepEqual(onLedge.mission.checkpoints.at(-1), { x: 180, y: 168 });
  const inWater = placeBuilderItem(mission, brush, { x: 600, y: 120 });
  assert.deepEqual(inWater.mission.checkpoints.at(-1), { x: 600, y: 120 });
  assert.equal(mission.checkpoints.length, 1);
});

test("slowdown changes environment speed without slowing down the mission clock", () => {
  const simulation = new Simulation(fixture({ power: "slow" }));
  simulation.command({ type: "power", active: true });
  frames(simulation, 1);
  assert.ok(simulation.environmentTime < 0.4);
  assert.ok(simulation.remaining < 59.01);
  assert.ok(simulation.energy < 1);
  assert.ok(simulation.powerCooldown > 0);
});

test("boss mechanisms remove forty percent health and cannot skip the fight", () => {
  const simulation = new Simulation(fixture({
    goal: { x: 40, y: 228 },
    boss: { kind: "anomalocaris", x: 700, y: 180, health: 6, arenaStart: 500, arenaEnd: 800, period: 4, switchIds: ["s1", "s2"] },
    switches: [
      { id: "s1", kind: "touch", x: 35, y: 215, w: 15, h: 25 },
      { id: "s2", kind: "attack", x: 55, y: 215, w: 15, h: 25 },
    ],
  }));
  frames(simulation, 0.1);
  assert.equal(simulation.phase, "playing");
  simulation.command({ type: "attack", active: true });
  frames(simulation, 0.1);
  assert.ok(Math.abs(simulation.boss!.health - 3.6) < 0.001);
  assert.equal(simulation.phase, "playing");
  assert.equal(simulation.result().core, false);
});

test("entering an arena starts the boss cycle safely regardless of traversal time", () => {
  const simulation = new Simulation(fixture({
    boss: { kind: "smilodon", x: 700, y: 228, health: 8, arenaStart: 500, arenaEnd: 800, period: 4, switchIds: [] },
  }));
  frames(simulation, 10.8);
  assert.equal(simulation.boss?.active, false);
  simulation.player.x = 500;
  simulation.player.invulnerable = 100;
  frames(simulation, 0.1);
  assert.equal(simulation.boss?.phase, "idle");
  assert.equal(simulation.snapshot().projectiles.length, 0);
  frames(simulation, 1);
  assert.equal(simulation.boss?.phase, "warning");
  const facing = simulation.boss!.facing;
  simulation.player.x = 790;
  frames(simulation, 0.2);
  assert.equal(simulation.boss?.phase, "warning");
  assert.equal(simulation.boss?.facing, facing);
  assert.ok(simulation.boss!.phaseProgress > 0);
  frames(simulation, 0.6);
  assert.equal(simulation.boss?.phase, "attack");
  assert.equal(simulation.boss?.facing, facing);
  assert.ok(simulation.snapshot().projectiles.length > 0);
});

test("boss health scales with difficulty and a held attack cannot erase its health", () => {
  const mission = fixture({
    boss: { kind: "trex", x: 700, y: 228, health: 8, arenaStart: 500, arenaEnd: 800, period: 4, switchIds: [] },
  });
  assert.equal(new Simulation(mission, "adventure").boss?.maxHealth, 7);
  assert.equal(new Simulation(mission, "classic").boss?.maxHealth, 8);
  assert.equal(new Simulation(mission, "expert").boss?.maxHealth, 10);
  const simulation = new Simulation(mission);
  simulation.player.x = 500;
  simulation.player.invulnerable = 100;
  frames(simulation, 3);
  assert.equal(simulation.boss?.phase, "recover");
  simulation.player.x = simulation.boss!.x - 22;
  simulation.player.facing = 1;
  simulation.command({ type: "attack", active: true });
  frames(simulation, 0.1);
  const healthAfterOneHit = simulation.boss!.health;
  assert.equal(healthAfterOneHit, 7);
  assert.ok(simulation.boss!.hurt > 0);
  frames(simulation, 0.6);
  assert.equal(simulation.boss!.health, healthAfterOneHit);
});

test("every boss species warns, attacks, moves and exposes a recovery window within its arena", () => {
  const kinds = ["anomalocaris", "orthocone", "pterygotus", "dunkleosteus", "arthropleura", "inostrancevia", "postosuchus", "allosaurus", "utahraptor", "trex", "gastornis", "kelenken", "smilodon"] as const;
  for (const kind of kinds) {
    const mission = fixture({
      boss: { kind, x: 700, y: 228, health: 8, arenaStart: 500, arenaEnd: 800, period: 4, switchIds: [] },
    });
    const before = JSON.stringify(mission);
    const simulation = new Simulation(mission);
    simulation.player.x = 500;
    simulation.player.invulnerable = 100;
    const phases = new Set<string>();
    let moved = false;
    for (let frame = 0; frame < 480; frame++) {
      simulation.advance(1 / 60);
      const boss = simulation.boss!;
      if (boss.phase === "attack") assert.ok(phases.has("warning"), kind);
      phases.add(boss.phase);
      moved ||= Math.abs(boss.x - mission.boss!.x) > 30;
      assert.ok(boss.x >= 520 && boss.x <= 780, kind);
      assert.ok(Number.isFinite(boss.y) && boss.phaseProgress >= 0 && boss.phaseProgress <= 1, kind);
    }
    assert.ok(phases.has("attack") && phases.has("recover") && moved, kind);
    assert.equal(simulation.boss?.health, 8, kind);
    assert.equal(JSON.stringify(mission), before, kind);
  }
});

test("difficulty sets player health and checkpoint retry restores the run", () => {
  assert.equal(new Simulation(fixture(), "adventure").player.maxHealth, 4);
  assert.equal(new Simulation(fixture(), "classic").player.maxHealth, 3);
  assert.equal(new Simulation(fixture(), "expert").player.maxHealth, 2);
  const simulation = new Simulation(fixture({
    playerStart: { x: 80, y: 228 },
    checkpoints: [{ x: 100, y: 228 }],
    hazards: [{ id: "spike", kind: "spikes", x: 150, y: 226, w: 20, h: 14, period: 1, phase: 0 }],
  }));
  frames(simulation, 0.3);
  assert.equal(simulation.snapshot().checkpoint, 1);
  simulation.player.health = 1;
  simulation.player.invulnerable = 0;
  simulation.command({ type: "axis", value: 1 });
  frames(simulation, 0.7);
  assert.equal(simulation.phase, "lost");
  assert.equal(simulation.reason, "health");
  assert.equal(simulation.resumeCheckpoint(), true);
  assert.equal(simulation.phase, "playing");
  assert.equal(simulation.player.x, 100);
  assert.equal(simulation.player.health, 3);
  assert.equal(simulation.snapshot().checkpoint, 1);
});

test("facing determines bite or tail, breakables block and shatter, and shots stay directional", () => {
  const block = fixture({
    playerStart: { x: 40, y: 228 },
    breakables: [{ id: "crate", kind: "crate", x: 60, y: 216, w: 24, h: 24 }],
  });
  const simulation = new Simulation(block);
  simulation.command({ type: "axis", value: 1 });
  frames(simulation, 0.5);
  assert.equal(simulation.player.x, 51);
  assert.equal(simulation.broken.has("crate"), false);
  simulation.command({ type: "axis", value: 0 });
  simulation.command({ type: "attack", active: true });
  simulation.advance(1 / 60);
  assert.equal(simulation.player.attackKind, "bite");
  assert.equal(simulation.broken.has("crate"), true);
  simulation.command({ type: "attack", active: false });
  simulation.command({ type: "axis", value: 1 });
  frames(simulation, 1);
  assert.ok(simulation.player.x > 100);

  const behind = new Simulation(fixture({
    breakables: [{ id: "rock", kind: "rock", x: 8, y: 216, w: 24, h: 24 }],
  }));
  frames(behind, 0.05);
  behind.command({ type: "attack", active: true });
  behind.advance(1 / 60);
  assert.equal(behind.player.attackKind, "bite");
  assert.equal(behind.broken.has("rock"), false);
  behind.command({ type: "attack", active: false });
  frames(behind, 0.5);
  behind.command({ type: "axis", value: 1 });
  behind.command({ type: "attack", active: true });
  behind.advance(1 / 60);
  assert.equal(behind.player.attackKind, "tail");
  assert.equal(behind.broken.has("rock"), true);
});

test("pressure switches activate under the player or a pushed movable", () => {
  const playerSwitch = new Simulation(fixture({
    switches: [{ id: "pressure", kind: "pressure", x: 80, y: 215, w: 20, h: 25 }],
  }));
  playerSwitch.command({ type: "axis", value: 1 });
  frames(playerSwitch, 0.5);
  assert.equal(playerSwitch.activated.has("pressure"), true);

  const movableSwitch = new Simulation(fixture({
    playerStart: { x: 70, y: 228 },
    switches: [{ id: "pressure", kind: "pressure", x: 140, y: 215, w: 20, h: 25 }],
    movables: [{ id: "block", x: 112, y: 216, w: 24, h: 24 }],
  }));
  movableSwitch.command({ type: "axis", value: 1 });
  frames(movableSwitch, 0.5);
  assert.equal(movableSwitch.activated.has("pressure"), true);
  assert.ok(movableSwitch.player.x < 140);
});

test("power selection changes the active temporal power before use", () => {
  const simulation = new Simulation(fixture({
    power: "bubble",
    powers: ["bubble", "dash"],
  }));
  assert.equal(simulation.snapshot().power, "bubble");
  simulation.command({ type: "selectPower", value: "dash" });
  assert.equal(simulation.snapshot().power, "dash");
  simulation.command({ type: "power", active: true });
  simulation.advance(1 / 60);
  assert.ok(simulation.snapshot().powerActive > 0);
  assert.ok(simulation.snapshot().powerCooldown > 0);
});

test("every authored level initializes and runs without invalid physics or mutation of the JSON", () => {
  for (const mission of MISSIONS) {
    const before = JSON.stringify(mission);
    const simulation = new Simulation(mission);
    frames(simulation, 0.5);
    const snapshot = simulation.snapshot();
    assert.ok(Number.isFinite(snapshot.player.x) && Number.isFinite(snapshot.player.y), String(mission.id));
    assert.equal(snapshot.phase, "playing", `${mission.id} must have a safe entry`);
    assert.equal(JSON.stringify(mission), before);
  }
  assert.equal(intersects({ x: 0, y: 0, w: 10, h: 10 }, { x: 11, y: 0, w: 10, h: 10 }), false);
});
