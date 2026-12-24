import assert from "node:assert/strict";
import test from "node:test";
import { applyInput, BIRDS, createMatch, finishMatch, SCENARIOS, snapshot, stepMatch, upgradedStats } from "../index";
import type { MatchState } from "../index";

function ready(): MatchState {
  const state = createMatch(173, "mexico", [
    { id: "a", alias: "Ada", birdId: "pigeon" },
    { id: "b", alias: "Lin", birdId: "pigeon" },
  ]);
  stepMatch(state, 3000);
  return state;
}

function target(state: MatchState, feeder = false): void {
  state.npcs = [{ id: 1000, x: 240, y: 437, vx: 0, type: 0, feeder, hitBy: null, hitAt: -10000, radius: 19 }];
  state.food = [];
  state.projectiles = [{ id: 2000, playerId: "a", x: 240, y: 400, vx: 0, vy: 650 }];
  state.players[0].shots = 1;
}

test("countdown lasts three seconds and competitive time lasts exactly fifty seconds", () => {
  const state = createMatch(10, "mexico", [{ id: "a", alias: "Ada", birdId: "pigeon" }]);
  assert.equal(state.players[0].energy, 0);
  stepMatch(state, 2980);
  assert.equal(state.phase, "countdown");
  assert.equal(applyInput(state, "a", { seq: 1, action: "flap" }), false);
  stepMatch(state, 20);
  assert.equal(state.phase, "playing");
  assert.equal(state.timeMs, 0);
  stepMatch(state, 49980);
  assert.equal(state.phase, "playing");
  assert.equal(state.remainingMs, 20);
  stepMatch(state, 20);
  assert.equal(state.phase, "finished");
  assert.equal(state.timeMs, 50000);
  assert.equal(state.remainingMs, 0);
  const result = snapshot(state);
  stepMatch(state, 1000);
  assert.deepEqual(snapshot(state), result);
});

test("seeded simulation converges across different render or timer intervals", () => {
  const a = ready();
  const b = ready();
  for (let index = 0; index < 600; index++) stepMatch(a, 20);
  for (let index = 0; index < 120; index++) stepMatch(b, 100);
  assert.deepEqual(snapshot(a), snapshot(b));
  assert.ok(a.food.length < 40);
  assert.ok(a.npcs.length < 20);
});

test("empty energy, unknown players, malformed sequences and action flooding are rejected", () => {
  const state = ready();
  assert.equal(applyInput(state, "a", { seq: 1, action: "plop" }), false);
  assert.equal(applyInput(state, "outsider", { seq: 1, action: "flap" }), false);
  assert.equal(applyInput(state, "a", { seq: Number.NaN, action: "flap" }), false);
  assert.equal(applyInput(state, "a", { seq: 2, action: "flap" }), true);
  assert.equal(applyInput(state, "a", { seq: 2, action: "flap" }), false);
  assert.equal(applyInput(state, "a", { seq: 3, action: "flap" }), false);
  const impulse = state.players[0].vy;
  assert.equal(applyInput(state, "a", { seq: 1000000001, action: "flap" }), false);
  assert.equal(state.players[0].vy, impulse);
  assert.equal(state.projectiles.length, 0);
});

test("food is individually collectible by both players and energy caps at capacity", () => {
  const state = ready();
  state.food = [{ id: 1000, x: 240, y: 240, type: 7, value: 1000, takenBy: [] }];
  stepMatch(state, 20);
  assert.deepEqual(state.food[0].takenBy, ["a", "b"]);
  assert.equal(state.players[0].energy, 100);
  assert.equal(state.players[1].energy, 100);
  assert.equal(state.players[0].foodConsumed, 1);
  stepMatch(state, 20);
  assert.equal(state.players[0].foodConsumed, 1);
  assert.equal(applyInput(state, "a", { seq: 1, action: "plop" }), true);
  assert.equal(state.players[0].energy, 0);
  assert.equal(applyInput(state, "a", { seq: 2, action: "plop" }), false);
});

test("a shared NPC awards one valid hit to the first projectile only", () => {
  const state = ready();
  target(state);
  state.projectiles.push({ id: 2001, playerId: "b", x: 240, y: 400, vx: 0, vy: 650 });
  state.players[1].shots = 1;
  stepMatch(state, 20);
  assert.equal(state.players[0].hits, 1);
  assert.equal(state.players[1].hits, 0);
  assert.equal(state.players[1].misses, 1);
  assert.equal(state.npcs[0].hitBy, "a");
  assert.equal(state.players[0].bestCombo, 1);
});

test("feeders and previously hit people cannot award points", () => {
  const feeder = ready();
  target(feeder, true);
  stepMatch(feeder, 20);
  assert.equal(feeder.players[0].hits, 0);
  assert.equal(feeder.players[0].misses, 1);
  const repeated = ready();
  target(repeated);
  repeated.npcs[0].hitBy = "a";
  stepMatch(repeated, 20);
  assert.equal(repeated.players[0].hits, 0);
});

test("results use valid hits exclusively, retain ties and cannot be replaced", () => {
  const state = ready();
  state.players[0].shots = 100;
  state.players[1].hits = 1;
  finishMatch(state);
  assert.equal(state.winnerId, "b");
  finishMatch(state, "b");
  assert.equal(state.winnerId, "b");
  const tie = ready();
  tie.players[0].hits = 3;
  tie.players[1].hits = 3;
  finishMatch(tie);
  assert.equal(tie.winnerId, null);
});

test("a forfeit records the opponent as winner and blocks further inputs", () => {
  const state = ready();
  state.players[0].hits = 20;
  finishMatch(state, "a");
  assert.equal(state.winnerId, "b");
  assert.equal(state.terminationReason, "forfeit");
  assert.equal(applyInput(state, "b", { seq: 1, action: "flap" }), false);
});

test("obstacles stun temporarily without eliminating the bird", () => {
  const state = ready();
  state.obstacles = [{ id: 4000, x: 220, y: 200, width: 70, height: 100, type: 0 }];
  stepMatch(state, 20);
  assert.equal(state.phase, "playing");
  assert.equal(state.players[0].animation, "stunned");
  assert.ok(state.players[0].stunnedUntil > state.timeMs);
  assert.equal(applyInput(state, "a", { seq: 1, action: "flap" }), false);
  state.obstacles = [];
  stepMatch(state, 600);
  assert.equal(applyInput(state, "a", { seq: 2, action: "flap" }), true);
});

test("all ten birds and scenarios run to completion with finite, bounded positions", () => {
  assert.equal(BIRDS.length, 10);
  assert.equal(SCENARIOS.length, 10);
  for (let index = 0; index < 10; index++) {
    const state = createMatch(index + 1, SCENARIOS[index].id, [{ id: "a", alias: "Ada", birdId: BIRDS[index].id }]);
    stepMatch(state, 53000);
    assert.equal(state.phase, "finished");
    assert.ok(Number.isFinite(state.players[0].x));
    assert.ok(state.players[0].y >= 62 && state.players[0].y <= 405);
  }
  assert.notEqual(BIRDS[0].gravity, BIRDS[1].gravity);
  assert.notEqual(SCENARIOS[0].npcSpeed, SCENARIOS[9].npcSpeed);
});

test("upgrade levels are bounded and affect their owning physics stats", () => {
  assert.throws(() => upgradedStats("pigeon", { flap: 6 }), /UPGRADE_INVALID/);
  assert.throws(() => upgradedStats("pigeon", { flap: -1 }), /UPGRADE_INVALID/);
  assert.throws(() => upgradedStats("pigeon", { flap: 0.5 }), /UPGRADE_INVALID/);
  const base = upgradedStats("pigeon");
  const improved = upgradedStats("pigeon", { flap: 5, speed: 5, capacity: 5, windResistance: 5 });
  assert.ok(improved.flap > base.flap);
  assert.ok(improved.speed > base.speed);
  assert.equal(improved.capacity, 2);
  assert.ok(improved.windResistance > base.windResistance);
});

test("snapshot is detached, serializable and excludes internal generator state", () => {
  const state = ready();
  const view = snapshot(state);
  view.players[0].energy = 999;
  assert.equal(state.players[0].energy, 0);
  assert.equal("randomState" in view, false);
  assert.doesNotThrow(() => JSON.stringify(view));
  assert.throws(() => stepMatch(state, Number.NaN), /DELTA_INVALID/);
  assert.throws(() => stepMatch(state, -1), /DELTA_INVALID/);
});
