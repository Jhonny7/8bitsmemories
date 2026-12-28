import assert from "node:assert/strict";
import test from "node:test";
import { initialState, mechanismActive, move } from "../engine";
import { solve } from "../solver";
import { validateLevel } from "../validation";
import {
  DELTAS,
  OPPOSITE,
  type Direction,
  type Entity,
  type Level,
} from "../types";

function fixture(entities: Entity[] = []): Level {
  return {
    schemaVersion: 1,
    id: 100,
    nameKey: "editor.customName",
    descriptionKey: "editor.customDescription",
    world: 1,
    theme: "garden",
    difficulty: 2,
    width: 7,
    height: 7,
    terrain: [
      "#######",
      "#.....#",
      "#.....#",
      "#.....#",
      "#.....#",
      "#.....#",
      "#######",
    ],
    start: { x: 3, y: 3 },
    exit: { x: 5, y: 5 },
    entities: [{ id: "cheese", type: "cheese", x: 5, y: 5 }, ...entities],
    objective: "collect_all_and_exit",
    rules: { allowUndo: false, allowPull: true },
    scoring: { optimalMoves: null, twoStarMoves: null },
    nextLevel: null,
  };
}

test("pulling retreats one tile in all directions and preserves the input", () => {
  for (const [direction, delta] of Object.entries(DELTAS)) {
    const level = fixture([
      { id: "box", type: "box", x: 3 - delta.x, y: 3 - delta.y },
    ]);
    const before = initialState(level);
    before.moves = 7;
    const copy = structuredClone(before);
    const turn = move(level, before, `pull:${direction as Direction}`);
    assert.equal(turn.moved, true);
    assert.deepEqual(turn.state.mouse, { x: 3 + delta.x, y: 3 + delta.y });
    assert.deepEqual(turn.state.boxes.box, { x: 3, y: 3 });
    assert.equal(turn.state.facing, OPPOSITE[direction as Direction]);
    assert.equal(turn.state.moves, 8);
    assert.ok(turn.frames.some((frame) => frame.cues.includes("box")));
    assert.deepEqual(before, copy);
  }
});

test("a crate wedged in a corner can be pulled out as a new turn", () => {
  const level = fixture([
    { id: "box", type: "box", x: 1, y: 1 },
    {
      id: "cat",
      type: "cat",
      x: 4,
      y: 4,
      route: [
        { x: 4, y: 4 },
        { x: 4, y: 5 },
      ],
    },
  ]);
  level.start = { x: 2, y: 1 };
  const state = initialState(level);
  assert.equal(move(level, state, "left").moved, false);
  const turn = move(level, state, "pull:right");
  assert.deepEqual(turn.state.boxes.box, { x: 2, y: 1 });
  assert.deepEqual(turn.state.mouse, { x: 3, y: 1 });
  assert.equal(turn.state.moves, 1);
  assert.equal(turn.state.cats.cat, 1);
});

test("invalid pulls preserve steps, crates, cats and frames", () => {
  for (const scenario of [
    "permission",
    "absent",
    "wall",
    "crate",
    "fragile",
    "gate",
    "door",
  ] as const) {
    const level = fixture([{ id: "box", type: "box", x: 2, y: 3 }]);
    if (scenario === "permission") level.rules.allowPull = false;
    if (scenario === "absent")
      level.entities = level.entities.filter((entity) => entity.id !== "box");
    if (scenario === "wall") level.terrain[3] = "#...#.#";
    if (scenario === "crate")
      level.entities.push({ id: "other", type: "box", x: 4, y: 3 });
    if (scenario === "fragile") level.terrain[3] = "#..f..#";
    if (scenario === "gate")
      level.entities.push({ id: "gate", type: "gate", x: 4, y: 3 });
    if (scenario === "door")
      level.entities.push({
        id: "door",
        type: "door",
        color: "red",
        x: 4,
        y: 3,
      });
    const before = initialState(level);
    const turn = move(level, before, "pull:right");
    assert.equal(turn.state, before, scenario);
    assert.equal(turn.moved, false, scenario);
    assert.deepEqual(turn.frames, [], scenario);
  }
  const level = fixture([{ id: "box", type: "box", x: 1, y: 1 }]);
  level.start = { x: 2, y: 1 };
  const before = initialState(level);
  before.status = "lost";
  assert.equal(move(level, before, "pull:right").state, before);
});

test("pulling replaces the mouse's weight on a plate without closing its gate", () => {
  const gate: Entity = { id: "gate", type: "gate", x: 5, y: 1 };
  const level = fixture([
    { id: "box", type: "box", x: 2, y: 3 },
    { id: "plate", type: "plate", x: 3, y: 3, targets: [gate.id] },
    gate,
  ]);
  const turn = move(level, initialState(level), "pull:right");
  assert.equal(mechanismActive(level, turn.state, gate), true);
  assert.ok(!turn.frames.some((frame) => frame.cues.includes("plate")));
  level.entities.find((entity) => entity.type === "plate")!.x = 2;
  const released = move(level, initialState(level), "pull:right");
  assert.equal(mechanismActive(level, released.state, gate), false);
  assert.ok(released.frames.some((frame) => frame.cues.includes("plate")));
});

test("pulling cannot leave a crate on a bridge that loses its power", () => {
  const level = fixture([
    { id: "box", type: "box", x: 2, y: 3 },
    { id: "plate", type: "plate", x: 2, y: 3, targets: ["bridge"] },
    { id: "bridge", type: "bridge", x: 3, y: 3 },
  ]);
  level.terrain[3] = "#..~..#";
  const before = initialState(level);
  assert.equal(move(level, before, "pull:right").state, before);
});

test("landing hazards and ice apply normally after a pull", () => {
  const level = fixture([
    { id: "box", type: "box", x: 2, y: 3 },
    { id: "trap", type: "trap", x: 4, y: 3 },
  ]);
  assert.equal(
    move(level, initialState(level), "pull:right").state.reason,
    "trap",
  );
  level.entities = level.entities.filter((entity) => entity.type !== "trap");
  level.terrain[3] = "#...i.#";
  const turn = move(level, initialState(level), "pull:right");
  assert.deepEqual(turn.state.mouse, { x: 5, y: 3 });
  assert.deepEqual(turn.state.boxes.box, { x: 3, y: 3 });
  assert.equal(turn.state.moves, 2);
});

test("solver and schema support a mission that requires pulling", () => {
  const level = fixture([
    { id: "box", type: "box", x: 1, y: 1 },
    { id: "plate", type: "plate", x: 3, y: 1, targets: ["gate"] },
    { id: "gate", type: "gate", x: 5, y: 4 },
  ]);
  level.start = { x: 2, y: 1 };
  level.terrain[5] = "#####.#";
  assert.equal(validateLevel(level).ok, true);
  const result = solve(level);
  assert.equal(result.status, "solved");
  assert.equal(result.steps, 7);
  assert.ok(result.solution.some((action) => action.startsWith("pull:")));
  let state = initialState(level);
  for (const action of result.solution)
    state = move(level, state, action).state;
  assert.equal(state.status, "won");
  level.rules.allowPull = false;
  assert.equal(solve(level).status, "impossible");
  assert.equal(
    validateLevel({ ...level, rules: { allowUndo: false, allowPull: "yes" } })
      .ok,
    false,
  );
});
