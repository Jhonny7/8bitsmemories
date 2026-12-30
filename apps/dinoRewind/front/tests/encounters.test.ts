import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { MISSIONS } from "../src/game/catalog";
import { Simulation } from "../src/game/simulation";
import type { Boss, Mission } from "../src/game/types";

type Encounter = NonNullable<Boss["roar"]>["environment"];

function fixture(environment: Encounter = "ground", changes: Partial<Mission> = {}): Mission {
  const aquatic = environment === "aquatic";
  return {
    ...structuredClone(MISSIONS[0]),
    width: 1000,
    groundY: 240,
    playerStart: { x: 160, y: aquatic ? 140 : environment === "canopy" ? 148 : 228 },
    goal: { x: 950, y: 228 },
    timeLimit: 90,
    timeCap: 100,
    medalTime: 20,
    wind: 0,
    chase: null,
    waterLevel: null,
    breathing: undefined,
    platforms: [
      { id: "floor", x: 0, y: 240, w: 1000, h: 30, kind: "solid", surface: environment === "ice" ? "ice" : "rock" },
      ...(environment === "canopy" ? [{ id: "perch", x: 0, y: 160, w: 1000, h: 12, kind: "oneWay" as const, surface: "wood" as const }] : []),
    ],
    waters: aquatic ? [{ x: 0, y: -24, w: 1000, h: 294, currentX: 0, currentY: 0 }] : [],
    airPockets: aquatic ? [{ x: 0, y: 0, w: 1000, h: 270 }] : [],
    enemies: [],
    hazards: [],
    collectibles: [],
    checkpoints: [{ x: 120, y: aquatic ? 140 : 228 }],
    switches: [],
    mechanisms: [],
    movables: [],
    breakables: [],
    vines: [],
    gaps: [],
    decorations: [],
    power: "slow",
    powers: ["slow"],
    boss: {
      kind: aquatic ? "anomalocaris" : environment === "ice" ? "smilodon" : "allosaurus",
      x: 300,
      y: aquatic ? 140 : 228,
      health: 12,
      arenaStart: 100,
      arenaEnd: 800,
      period: 4.8,
      switchIds: [],
      roar: { environment, range: 220, verticalTolerance: aquatic ? 28 : 140, hits: 3, minimumHeight: 40 },
    },
    ...changes,
  };
}

function frames(simulation: Simulation, seconds: number): void {
  for (let index = 0; index < Math.ceil(seconds * 60); index++) simulation.advance(1 / 60);
}

function opening(simulation: Simulation): void {
  simulation.player.invulnerable = 100;
  for (let frame = 0; frame < 15 * 60; frame++) {
    simulation.advance(1 / 60);
    if (simulation.snapshot().boss?.phase === "recover") return;
  }
  assert.fail("guardian did not expose a recovery window");
}

function align(simulation: Simulation, environment: Encounter, distance = 54): void {
  assert.ok(simulation.boss);
  simulation.player.x = simulation.boss.x - distance;
  simulation.player.y = environment === "aquatic" ? simulation.boss.y : environment === "canopy" ? 148 : 228;
  simulation.player.vx = 0;
  simulation.player.vy = 0;
  simulation.player.facing = 1;
}

test("every authored era has an animated regional guardian and a checkpoint immediately before the encounter", () => {
  assert.equal(MISSIONS.length, 16);
  const kinds = new Set();
  for (const mission of MISSIONS) {
    assert.ok(mission.boss, `${mission.id}: missing guardian`);
    assert.ok(mission.boss.roar, `${mission.id}: missing roar encounter`);
    kinds.add(mission.boss.kind);
    const trigger = mission.boss.arenaStart - 110;
    assert.ok(mission.checkpoints.some((point) => point.x <= trigger && trigger - point.x <= 360), `${mission.id}: checkpoint must precede the encounter`);
    assert.ok(["aquatic", "ground", "canopy", "ice"].includes(mission.boss.roar.environment));
    assert.ok(mission.boss.roar.range > 0 && mission.boss.roar.hits >= 2);
    const species = mission.boss.kind === "orthocone" ? "orthoceratida" : mission.boss.kind;
    const sprite = readFileSync(resolve("public/assets/enemies", mission.worldKey, `${species}.png`));
    assert.equal(sprite.readUInt32BE(16), 1280, `${mission.id}: guardian requires four sprite frames`);
    assert.equal(sprite.readUInt32BE(20), 192, `${mission.id}: invalid regional sprite height`);
    const simulation = new Simulation(mission);
    assert.ok(simulation.boss);
    assert.equal(simulation.boss.encounter, mission.boss.roar.environment);
    assert.equal(simulation.boss.active, false);
  }
  assert.equal(kinds.size, 16);
  assert.equal(MISSIONS.filter((mission) => mission.boss?.core !== false).length, 13);
});

test("every guardian can be defeated by timed roars and only historical guardians yield the thirteen cores", () => {
  for (const mission of MISSIONS) {
    const guardian = mission.boss!;
    const environment = guardian.roar!.environment;
    for (const difficulty of ["classic", "expert"] as const) {
      const trial = structuredClone(mission);
      trial.enemies = [];
      trial.hazards = [];
      trial.chase = null;
      trial.playerStart = { x: guardian.arenaStart, y: environment === "aquatic" ? guardian.y : trial.groundY - 12 };
      const simulation = new Simulation(trial, difficulty);
      simulation.player.invulnerable = 1000;
      let hits = 0;
      for (let frame = 0; frame < 80 * 60 && simulation.boss!.health > 0; frame++) {
        simulation.command({ type: "roar", active: false });
        if (simulation.boss!.phase === "recover" && simulation.roarCooldown === 0) {
          simulation.player.x = simulation.boss!.x - 54;
          simulation.player.y = environment === "aquatic" ? simulation.boss!.y : trial.groundY - 12;
          if (environment === "canopy") {
            const perch = trial.platforms.filter((platform) => platform.id.startsWith("guardian-echo-perch"))
              .sort((a, b) => Math.abs(a.x + a.w / 2 - simulation.boss!.x) - Math.abs(b.x + b.w / 2 - simulation.boss!.x))[0];
            assert.ok(perch, `${mission.id}: missing arena perch`);
            simulation.player.x = perch.x + perch.w / 2;
            simulation.player.y = perch.y - 12;
          }
          simulation.player.vx = 0;
          simulation.player.vy = 0;
          simulation.player.facing = simulation.boss!.x < simulation.player.x ? -1 : 1;
          simulation.command({ type: "roar", active: true });
          hits++;
        }
        simulation.advance(1 / 60);
      }
      assert.equal(simulation.boss!.health, 0, `${mission.id}/${difficulty}: guardian did not yield`);
      assert.ok(hits >= guardian.roar!.hits, `${mission.id}: too few required roars`);
      for (const item of trial.switches) simulation.activated.add(item.id);
      simulation.player.x = trial.goal.x;
      simulation.player.y = trial.goal.y;
      simulation.advance(1 / 60);
      assert.equal(simulation.result().won, true, `${mission.id}/${difficulty}: portal remained closed`);
      assert.equal(simulation.result().core, guardian.core !== false);
    }
  }
});

test("guardian recovery accepts the roar in all four environments while ordinary bites do not defeat it", () => {
  for (const environment of ["aquatic", "ground", "canopy", "ice"] as const) {
    const simulation = new Simulation(fixture(environment));
    opening(simulation);
    align(simulation, environment, 40);
    const initial = simulation.boss!.health;
    simulation.command({ type: "attack", active: true });
    simulation.advance(1 / 60);
    assert.equal(simulation.boss!.health, initial, `${environment}: bite damaged the guardian`);
    simulation.command({ type: "attack", active: false });
    align(simulation, environment);
    simulation.command({ type: "roar", active: true });
    simulation.advance(1 / 60);
    assert.ok(simulation.boss!.health < initial, `${environment}: valid roar did not damage the guardian`);
    assert.ok(simulation.snapshot().roar > 0);
    assert.ok(simulation.snapshot().roarCooldown > 0);
  }
});

test("roaring before recovery, beyond range or facing away does not damage a guardian", () => {
  const beforeOpening = new Simulation(fixture());
  beforeOpening.player.invulnerable = 100;
  align(beforeOpening, "ground");
  const initial = beforeOpening.boss!.health;
  beforeOpening.command({ type: "roar", active: true });
  beforeOpening.advance(1 / 60);
  assert.equal(beforeOpening.boss!.health, initial);
  for (const wrongPosition of ["distance", "direction"] as const) {
    const simulation = new Simulation(fixture());
    opening(simulation);
    align(simulation, "ground", wrongPosition === "distance" ? 250 : 54);
    if (wrongPosition === "distance") {
      simulation.player.x = simulation.boss!.x + 250;
      simulation.player.facing = -1;
    }
    if (wrongPosition === "direction") simulation.player.facing = -1;
    simulation.command({ type: "roar", active: true });
    simulation.advance(1 / 60);
    assert.equal(simulation.boss!.health, initial, wrongPosition);
  }
});

test("roar openings respect swimming depth, elevated canopy positions and stable ice footing", () => {
  for (const environment of ["aquatic", "ground", "canopy", "ice"] as const) {
    const simulation = new Simulation(fixture(environment));
    opening(simulation);
    align(simulation, environment);
    const initial = simulation.boss!.health;
    if (environment === "aquatic") simulation.player.y = simulation.boss!.y - 65;
    if (environment === "canopy") simulation.player.y = 228;
    if (environment === "ground") simulation.player.y = 180;
    if (environment === "ice") simulation.player.vx = 120;
    simulation.command({ type: "roar", active: true });
    simulation.advance(1 / 60);
    assert.equal(simulation.boss!.health, initial, `${environment}: environmental condition was ignored`);
  }
});

test("holding roar through its cooldown cannot inflict another guardian hit", () => {
  const simulation = new Simulation(fixture());
  opening(simulation);
  align(simulation, "ground");
  simulation.command({ type: "roar", active: true });
  simulation.advance(1 / 60);
  const afterFirst = simulation.boss!.health;
  const maximum = simulation.boss!.maxHealth;
  assert.ok(afterFirst < maximum);
  frames(simulation, 12);
  assert.equal(simulation.boss!.health, afterFirst);
});

test("arena resonance switches create an opening without replacing the required roar hits", () => {
  const mission = fixture("ground", {
    playerStart: { x: 200, y: 228 },
    switches: [{ id: "resonance", kind: "touch", x: 180, y: 212, w: 40, h: 28 }],
  });
  mission.boss!.switchIds = ["resonance"];
  const simulation = new Simulation(mission);
  simulation.player.invulnerable = 100;
  const initial = simulation.boss!.health;
  frames(simulation, 0.1);
  assert.ok(simulation.activated.has("resonance"));
  assert.equal(simulation.boss!.health, initial);
  assert.equal(simulation.snapshot().boss?.phase, "recover");
});

test("the global anomaly clock persists through checkpoint recovery and ignores local clock pickups", () => {
  const simulation = new Simulation(fixture("ground", {
    boss: null,
    playerStart: { x: 120, y: 228 },
    collectibles: [{ id: "clock", kind: "clock10", x: 120, y: 228 }],
  }), "classic", 100);
  simulation.advance(1 / 60);
  assert.ok(simulation.remaining > 90);
  assert.ok(simulation.snapshot().globalRemaining! < 100);
  const globalBeforePause = simulation.snapshot().globalRemaining;
  simulation.advance(0);
  assert.equal(simulation.snapshot().globalRemaining, globalBeforePause);
  simulation.phase = "lost";
  simulation.reason = "health";
  assert.equal(simulation.resumeCheckpoint(), true);
  assert.equal(simulation.snapshot().globalRemaining, globalBeforePause);
  frames(simulation, 0.5);
  assert.ok(simulation.snapshot().globalRemaining! < globalBeforePause! - 0.45);
});

test("anomaly expiry beats a simultaneous portal victory and prevents checkpoint resurrection", () => {
  const simulation = new Simulation(fixture("ground", {
    boss: null,
    playerStart: { x: 120, y: 228 },
    goal: { x: 120, y: 228 },
  }), "classic", 0.001);
  simulation.checkpoint = 1;
  simulation.advance(1 / 60);
  assert.equal(simulation.phase, "lost");
  assert.equal(simulation.reason, "anomaly");
  assert.equal(simulation.snapshot().globalRemaining, 0);
  assert.equal(simulation.resumeCheckpoint(), false);
  const isolated = new Simulation(fixture());
  assert.equal(isolated.snapshot().globalRemaining, null);
});
