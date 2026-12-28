import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  initialState,
  mechanismActive,
  move,
  stars,
  stateKey,
} from "../engine";
import { parseLevel, validateLevel } from "../validation";
import { solve } from "../solver";
import { minimumBoxPushes } from "../box-puzzle";
import { COLORS, type Direction, type Entity, type Level } from "../types";

function fixture(entities: Entity[] = []): Level {
  return {
    schemaVersion: 1,
    id: 100,
    nameKey: "editor.customName",
    descriptionKey: "editor.customDescription",
    world: 1,
    theme: "garden",
    difficulty: 1,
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
    start: { x: 1, y: 1 },
    exit: { x: 5, y: 5 },
    entities: [{ id: "cheese", type: "cheese", x: 5, y: 1 }, ...entities],
    rules: { allowUndo: true },
    objective: "collect_all_and_exit",
    scoring: { optimalMoves: 8, twoStarMoves: 12 },
    nextLevel: null,
  };
}

test("all four directions move precisely one tile and preserve the previous state", () => {
  for (const [direction, expected] of Object.entries({
    up: { x: 3, y: 2 },
    down: { x: 3, y: 4 },
    left: { x: 2, y: 3 },
    right: { x: 4, y: 3 },
  })) {
    const level = fixture();
    level.start = { x: 3, y: 3 };
    const previous = initialState(level);
    const copy = structuredClone(previous);
    const turn = move(level, previous, direction as Direction);
    assert.deepEqual(turn.state.mouse, expected);
    assert.equal(turn.state.moves, 1);
    assert.equal(turn.state.facing, direction);
    assert.deepEqual(previous, copy);
  }
});

test("blocked actions do not advance moves, cats or any automatic mechanism", () => {
  const level = fixture([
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
  const state = initialState(level);
  const turn = move(level, state, "up");
  assert.equal(turn.moved, false);
  assert.equal(turn.state, state);
  assert.deepEqual(turn.frames, []);
});

test("jump crosses exactly one gap, skips its contents and preserves input", () => {
  const level = fixture([
    { id: "skipped", type: "cheese", x: 2, y: 1 },
    { id: "trap", type: "trap", x: 2, y: 1 },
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
  level.rules.allowJump = true;
  level.terrain[1] = "#.~...#";
  const previous = initialState(level);
  const copy = structuredClone(previous);
  assert.equal(move(level, previous, "right").moved, false);
  const turn = move(level, previous, "jump:right");
  assert.deepEqual(turn.state.mouse, { x: 3, y: 1 });
  assert.equal(turn.state.moves, 2);
  assert.equal(turn.state.status, "playing");
  assert.ok(turn.state.remaining.includes("skipped"));
  assert.equal(turn.state.cats.cat, 1);
  assert.deepEqual(previous, copy);
});

test("jump respects level permission, bounds, walls, gates, doors and boxes", () => {
  const level = fixture();
  const state = initialState(level);
  assert.equal(move(level, state, "jump:right").state, state);
  level.rules.allowJump = true;
  assert.equal(move(level, state, "jump:left").state, state);
  for (const x of [2, 3]) {
    const wall = structuredClone(level);
    wall.terrain[1] =
      wall.terrain[1].slice(0, x) + "#" + wall.terrain[1].slice(x + 1);
    assert.equal(move(wall, state, "jump:right").state, state);
    for (const type of ["box", "gate", "door"] as const) {
      const obstacle = fixture([
        { id: "obstacle", type, x, y: 1, color: "red" },
      ]);
      obstacle.rules.allowJump = true;
      const before = initialState(obstacle);
      assert.equal(move(obstacle, before, "jump:right").state, before);
    }
  }
});

test("landing resolves hazards, collection, fragile departure and forced movement", () => {
  const level = fixture([{ id: "landing", type: "cheese", x: 3, y: 1 }]);
  level.rules.allowJump = true;
  level.terrain[1] = "#f~i..#";
  const turn = move(level, initialState(level), "jump:right");
  assert.deepEqual(turn.state.mouse, { x: 4, y: 1 });
  assert.equal(turn.state.moves, 3);
  assert.deepEqual(turn.state.broken, [8]);
  assert.ok(!turn.state.remaining.includes("landing"));
  level.entities.push({ id: "trap", type: "trap", x: 3, y: 1 });
  assert.equal(
    move(level, initialState(level), "jump:right").state.reason,
    "trap",
  );
  level.entities.pop();
  level.terrain[1] = "#f~~..#";
  assert.equal(move(level, initialState(level), "jump:right").moved, false);
});

test("solver and imported jump rules use the same exact action transitions", () => {
  const level = fixture();
  level.terrain = [
    "#######",
    "#.~...#",
    "#####.#",
    "#####.#",
    "#####.#",
    "#####.#",
    "#######",
  ];
  level.rules.allowJump = true;
  const validation = validateLevel(level);
  assert.equal(validation.ok, true, JSON.stringify(validation.issues));
  const result = solve(level);
  assert.equal(result.status, "solved");
  assert.ok(result.solution.includes("jump:right"));
  let state = initialState(level);
  for (const action of result.solution)
    state = move(level, state, action).state;
  assert.equal(state.status, "won");
  assert.equal(state.moves, result.steps);
  assert.equal(
    validateLevel({ ...level, rules: { allowUndo: false, allowJump: "yes" } })
      .ok,
    false,
  );
  level.rules.allowJump = false;
  assert.equal(solve(level).status, "impossible");
});

test("all cheese is required, exit is present but locked until the last pickup", () => {
  const level = fixture();
  level.exit = { x: 2, y: 1 };
  let state = move(level, initialState(level), "right").state;
  assert.equal(state.status, "playing");
  for (let i = 0; i < 3; i++) state = move(level, state, "right").state;
  assert.deepEqual(state.remaining, []);
  for (let i = 0; i < 3; i++) state = move(level, state, "left").state;
  assert.equal(state.status, "won");
  assert.equal(move(level, state, "right").moved, false);
});

for (const color of COLORS) {
  test(`${color} keys are collected automatically, consumed exactly once and doors stay open`, () => {
    const level = fixture([
      { id: "key", type: "key", x: 2, y: 1, color },
      { id: "door", type: "door", x: 3, y: 1, color },
    ]);
    let state = move(level, initialState(level), "right").state;
    assert.equal(state.inventory[color], 1);
    state = move(level, state, "right").state;
    assert.equal(state.inventory[color], 0);
    assert.deepEqual(state.opened, ["door"]);
    state = move(level, state, "left").state;
    assert.equal(state.inventory[color], 0);
    state = move(level, state, "right").state;
    assert.equal(state.moves, 4);
  });
}

test("a closed door blocks a mouse without its key", () => {
  const level = fixture([
    { id: "door", type: "door", x: 2, y: 1, color: "red" },
  ]);
  assert.equal(move(level, initialState(level), "right").moved, false);
});

test("boxes push one tile, cannot be pulled, stacked or pushed through walls", () => {
  const level = fixture([{ id: "box", type: "box", x: 2, y: 1 }]);
  let state = move(level, initialState(level), "right").state;
  assert.deepEqual(state.boxes.box, { x: 3, y: 1 });
  state = move(level, state, "left").state;
  assert.deepEqual(state.boxes.box, { x: 3, y: 1 });
  state = move(level, state, "right").state;
  state = move(level, state, "right").state;
  state = move(level, state, "right").state;
  assert.equal(move(level, state, "right").moved, false);
  const two = fixture([
    { id: "one", type: "box", x: 2, y: 1 },
    { id: "two", type: "box", x: 3, y: 1 },
  ]);
  assert.equal(move(two, initialState(two), "right").moved, false);
});

test("a box cannot be pushed twice during one automatic ice action", () => {
  const level = fixture([{ id: "box", type: "box", x: 2, y: 1 }]);
  level.terrain[1] = "#.iii.#";
  const state = move(level, initialState(level), "right").state;
  assert.deepEqual(state.boxes.box, { x: 3, y: 1 });
  assert.deepEqual(state.mouse, { x: 2, y: 1 });
});

test("fragile ground breaks only after a successful departure and preserves its input", () => {
  const level = fixture();
  level.terrain[1] = "#.f...#";
  const entered = move(level, initialState(level), "right").state;
  assert.deepEqual(entered.broken, []);
  assert.equal(move(level, entered, "up").moved, false);
  const left = move(level, entered, "right").state;
  assert.deepEqual(left.broken, [9]);
  assert.equal(move(level, left, "left").moved, false);
  assert.deepEqual(entered.broken, []);
});

test("ice collects layered cheese and counts every traversed cell", () => {
  const level = fixture([{ id: "on_ice", type: "cheese", x: 3, y: 1 }]);
  level.terrain[1] = "#.iii.#";
  const turn = move(level, initialState(level), "right");
  assert.deepEqual(turn.state.mouse, { x: 5, y: 1 });
  assert.equal(turn.state.remaining.length, 0);
  assert.equal(turn.state.moves, 4);
  assert.equal(
    turn.frames.filter((frame) => frame.cues.includes("move")).length,
    4,
  );
  assert.ok(turn.frames.some((frame) => frame.cues.includes("ice")));
  assert.deepEqual(
    move(level, initialState(level), "right", false).state,
    turn.state,
  );
});

test("arrows force direction and directional loops terminate deterministically", () => {
  const level = fixture();
  level.terrain[1] = "#.>v..#";
  level.terrain[2] = "#.^<..#";
  const turn = move(level, initialState(level), "right");
  assert.equal(turn.state.reason, "loop");
  assert.equal(turn.state.status, "lost");
  assert.ok(turn.frames.length < 100);
  assert.deepEqual(turn, move(level, initialState(level), "right"));
});

test("switches toggle gates, bridges and trap inversion, including initial state", () => {
  const level = fixture([
    {
      id: "switch",
      type: "switch",
      x: 2,
      y: 1,
      targets: ["gate", "bridge", "trap"],
    },
    { id: "gate", type: "gate", x: 3, y: 1 },
    { id: "bridge", type: "bridge", x: 4, y: 1 },
    { id: "trap", type: "trap", x: 3, y: 2 },
  ]);
  level.terrain[1] = "#...~.#";
  let state = initialState(level);
  assert.equal(mechanismActive(level, state, level.entities[4]), true);
  state = move(level, state, "right").state;
  assert.equal(mechanismActive(level, state, level.entities[2]), true);
  assert.equal(mechanismActive(level, state, level.entities[3]), true);
  assert.equal(mechanismActive(level, state, level.entities[4]), false);
  state = move(level, state, "left").state;
  state = move(level, state, "right").state;
  assert.equal(mechanismActive(level, state, level.entities[2]), false);
  level.entities[1].active = true;
  assert.equal(initialState(level).switches.includes("switch"), true);
});

test("pressure plates respond to the mouse and to boxes, including activation sound", () => {
  const level = fixture([
    { id: "plate", type: "plate", x: 3, y: 1, targets: ["gate"] },
    { id: "gate", type: "gate", x: 4, y: 2 },
    { id: "box", type: "box", x: 2, y: 1 },
  ]);
  const turn = move(level, initialState(level), "right");
  assert.ok(turn.frames.some((frame) => frame.cues.includes("plate")));
  assert.equal(mechanismActive(level, turn.state, level.entities[2]), true);
  let state = move(level, turn.state, "right").state;
  assert.equal(mechanismActive(level, state, level.entities[2]), true);
  state = move(level, state, "down").state;
  assert.equal(mechanismActive(level, state, level.entities[2]), false);
});

test("a bridge cannot be entered without power and loss follows power disappearing underneath", () => {
  const level = fixture([
    { id: "plate", type: "plate", x: 2, y: 1, targets: ["bridge"] },
    { id: "bridge", type: "bridge", x: 3, y: 1 },
  ]);
  level.terrain[1] = "#..~..#";
  let state = move(level, initialState(level), "right").state;
  state = move(level, state, "right").state;
  assert.equal(state.reason, "fall");
});

test("two-way and one-way portals teleport once without a bounce loop", () => {
  for (const reciprocal of [false, true]) {
    const level = fixture([
      { id: "a", type: "portal", x: 2, y: 1, target: "b" },
      {
        id: "b",
        type: "portal",
        x: 4,
        y: 4,
        ...(reciprocal ? { target: "a" } : {}),
      },
    ]);
    const turn = move(level, initialState(level), "right");
    assert.deepEqual(turn.state.mouse, { x: 4, y: 4 });
    assert.equal(turn.state.moves, 1);
    assert.ok(turn.frames.length < 5);
  }
});

test("traps are active by default, and lost turns preserve their input state", () => {
  const level = fixture([{ id: "trap", type: "trap", x: 2, y: 1 }]);
  const before = initialState(level);
  const turn = move(level, before, "right");
  assert.equal(turn.state.reason, "trap");
  assert.equal(turn.state.status, "lost");
  assert.equal(before.status, "playing");
  assert.deepEqual(before.mouse, level.start);
});

test("cats advance by valid turns, catch on their next square and cannot use the mouse’s key", () => {
  const level = fixture([
    {
      id: "cat",
      type: "cat",
      x: 3,
      y: 1,
      route: [
        { x: 3, y: 1 },
        { x: 2, y: 1 },
      ],
    },
  ]);
  assert.equal(move(level, initialState(level), "right").state.reason, "cat");
  const doorLevel = fixture([
    {
      id: "cat",
      type: "cat",
      x: 4,
      y: 3,
      route: [
        { x: 4, y: 3 },
        { x: 4, y: 4 },
      ],
    },
    { id: "door", type: "door", x: 4, y: 4, color: "red" },
  ]);
  const state = initialState(doorLevel);
  state.inventory.red = 1;
  assert.equal(move(doorLevel, state, "right").state.cats.cat, 0);
});

test("star thresholds are based on certified step counts", () => {
  const level = fixture();
  assert.equal(stars(level, 8), 3);
  assert.equal(stars(level, 9), 2);
  assert.equal(stars(level, 12), 2);
  assert.equal(stars(level, 13), 1);
  level.scoring = { optimalMoves: null, twoStarMoves: null };
  assert.equal(stars(level, 8), 1);
});

test("solver proves the shortest route and clearly separates impossible from indeterminate", () => {
  const level = fixture();
  const result = solve(level);
  assert.equal(result.status, "solved");
  assert.equal(result.solution.length, 8);
  level.entities.push({ id: "door", type: "door", x: 2, y: 1, color: "red" });
  level.terrain = [
    "#######",
    "#.....#",
    "#######",
    "#.....#",
    "#.....#",
    "#.....#",
    "#######",
  ];
  assert.equal(solve(level).status, "impossible");
  assert.equal(solve(fixture(), { maxStates: 1 }).status, "indeterminate");
  assert.equal(solve(fixture(), { maxMs: 0 }).status, "indeterminate");
});

test("malformed, duplicate, unsafe, incompatible, unlinked and inaccessible input is rejected safely", () => {
  assert.equal(validateLevel(fixture()).ok, true);
  const cases: unknown[] = [
    null,
    [],
    "",
    {},
    { ...fixture(), width: 1 },
    { ...fixture(), terrain: ["oops"] },
    { ...fixture(), start: { x: -1, y: 1 } },
    { ...fixture(), nextLevel: 100 },
    fixture([{ id: "cheese", type: "box", x: 3, y: 3 }]),
    fixture([{ id: "portal", type: "portal", x: 2, y: 2, target: "missing" }]),
    fixture([{ id: "door", type: "door", x: 2, y: 2, color: "red" }]),
    fixture([
      { id: "switch", type: "switch", x: 2, y: 2, targets: ["missing"] },
    ]),
    fixture([{ id: "box", type: "box", x: 5, y: 1 }]),
    fixture([{ id: "trap", type: "trap", x: 1, y: 1 }]),
    fixture([
      {
        id: "cat",
        type: "cat",
        x: 2,
        y: 2,
        route: [
          { x: 2, y: 2 },
          { x: 4, y: 4 },
        ],
      },
    ]),
  ];
  for (const value of cases)
    assert.equal(validateLevel(value).ok, false, JSON.stringify(value));
  assert.equal(parseLevel("{").ok, false);
  assert.equal(parseLevel(" ".repeat(100001)).ok, false);
  const unreachable = fixture();
  unreachable.terrain[1] = "#...#.#";
  unreachable.terrain[2] = "#...###";
  const result = validateLevel(unreachable);
  assert.equal(result.ok, false);
  assert.ok(result.issues.some((issue) => issue.code === "unreachable"));
  const roundtrip = parseLevel(JSON.stringify(fixture()));
  assert.equal(roundtrip.ok, true);
  if (roundtrip.ok) assert.deepEqual(roundtrip.level, fixture());
});

test("all 30 standalone levels have proven optima, deterministic replay and roundtrip JSON", async () => {
  const directory = new URL("../../front/public/levels/", import.meta.url);
  const catalog = JSON.parse(
    await readFile(new URL("index.json", directory), "utf8"),
  );
  const solutions = JSON.parse(
    await readFile(new URL("solutions.json", directory), "utf8"),
  );
  assert.equal(catalog.length, 30);
  assert.equal(
    new Set(catalog.map((entry: { id: number }) => entry.id)).size,
    30,
  );
  const fingerprints = new Set<string>();
  for (const entry of catalog) {
    const validation = parseLevel(
      await readFile(new URL(entry.file, directory), "utf8"),
    );
    assert.equal(
      validation.ok,
      true,
      `Level ${entry.id}: ${JSON.stringify(validation.issues)}`,
    );
    if (!validation.ok) continue;
    const level = validation.level;
    assert.equal(level.nextLevel, entry.id === 30 ? null : entry.id + 1);
    const result = solve(level, { maxStates: 180000, maxMs: 25000 });
    assert.equal(result.status, "solved", `Level ${level.id}`);
    assert.equal(result.steps, level.scoring.optimalMoves);
    assert.deepEqual(result.solution, solutions[entry.id].solution);
    let state = initialState(level);
    const cues = new Set<string>();
    for (const direction of result.solution) {
      const turn = move(level, state, direction);
      assert.equal(turn.moved, true);
      turn.frames.forEach((frame) =>
        frame.cues.forEach((cue) => cues.add(cue)),
      );
      assert.equal(
        stateKey(turn.state),
        stateKey(move(level, state, direction, false).state),
      );
      state = turn.state;
    }
    assert.equal(state.status, "won");
    assert.equal(level.rules.allowUndo, false);
    assert.ok(
      level.entities
        .filter((entity) => entity.type === "plate")
        .every((plate) =>
          Object.values(state.boxes).some(
            (box) => box.x === plate.x && box.y === plate.y,
          ),
        ),
      `Level ${level.id} must finish with both plates weighted by crates`,
    );
    assert.equal(
      level.entities.filter((entity) => entity.type === "box").length,
      2,
    );
    assert.equal(
      level.entities.filter((entity) => entity.type === "plate").length,
      2,
    );
    const minimumPushes = minimumBoxPushes(level);
    assert.ok(
      minimumPushes !== null &&
        minimumPushes >= 10 + Math.floor((level.id - 1) / 10),
      `Level ${level.id}: ${minimumPushes} relaxed pushes`,
    );
    if (level.rules.allowJump)
      assert.ok(result.solution.some((action) => action.startsWith("jump:")));
    if (level.entities.some((entity) => entity.type === "box")) {
      assert.ok(cues.has("box"));
      assert.ok(cues.has("plate"));
    }
    assert.equal(stars(level, state.moves), 3);
    fingerprints.add(
      JSON.stringify([
        level.terrain,
        level.entities.filter((entity) => entity.type !== "cheese"),
      ]),
    );
  }
  assert.equal(fingerprints.size, 30);
});

test("weighted solver prefers four walking steps over a single ten-step automatic input", () => {
  const level = fixture();
  level.terrain = [
    "#######",
    "#.....#",
    "#i###^#",
    "#v###^#",
    "#>>>>^#",
    "#######",
    "#######",
  ];
  level.exit = { x: 5, y: 1 };
  const automatic = move(level, initialState(level), "down");
  assert.equal(automatic.state.status, "won");
  assert.equal(automatic.state.moves, 10);
  const result = solve(level);
  assert.equal(result.status, "solved");
  assert.equal(result.steps, 4);
  assert.deepEqual(result.solution, ["right", "right", "right", "right"]);
});

test("each hazard emits its own cue and loss once", () => {
  const trap = fixture([{ id: "trap", type: "trap", x: 2, y: 1 }]);
  const turn = move(trap, initialState(trap), "right");
  const cues = turn.frames.flatMap((frame) => frame.cues);
  assert.ok(cues.includes("trap"));
  assert.equal(cues.filter((cue) => cue === "lose").length, 1);
});
