import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { minimumBoxPushes } from "../box-puzzle";
import { initialState, move } from "../engine";
import { DELTAS, type Direction, type Level } from "../types";

async function opening(): Promise<Level> {
  return JSON.parse(
    await readFile(
      new URL("../../front/public/levels/level_001.json", import.meta.url),
      "utf8",
    ),
  );
}

test("box lower bound counts pushes independently of walking and rejects corner deadlocks", async () => {
  const level = await opening();
  level.width = 7;
  level.height = 7;
  level.terrain = [
    "#######",
    "#.....#",
    "#.....#",
    "#.....#",
    "#.....#",
    "#.....#",
    "#######",
  ];
  level.start = { x: 1, y: 3 };
  level.entities = [
    { id: "box", type: "box", x: 2, y: 3 },
    { id: "plate", type: "plate", x: 5, y: 3, targets: [] },
  ];
  assert.equal(minimumBoxPushes(level), 3);
  level.entities[0].x = 1;
  level.entities[0].y = 1;
  assert.equal(minimumBoxPushes(level), null);
  level.terrain = Array.from({ length: 7 }, () => ".......");
  level.entities[0].x = 0;
  level.entities[0].y = 3;
  level.entities[1].x = 2;
  assert.equal(minimumBoxPushes(level), null);
});

test("opening requires both crates to move and exposes irreversible wrong pushes", async () => {
  const level = await opening();
  const plates = level.entities.filter((entity) => entity.type === "plate");
  const boxes = level.entities.filter((entity) => entity.type === "box");
  assert.equal(boxes.length, 2);
  assert.equal(plates.length, 2);
  for (const box of boxes) {
    assert.ok(
      plates.every(
        (plate) => Math.abs(plate.x - box.x) + Math.abs(plate.y - box.y) >= 3,
      ),
    );
  }
  assert.ok(minimumBoxPushes(level)! >= 10);
  const candidates = [{ level, pushes: 0 }];
  const visited = new Set<string>();
  let wrongPushes = 0;
  while (candidates.length && !wrongPushes) {
    const candidate = candidates.shift()!;
    const current = candidate.level;
    const occupied = current.entities.filter((entity) => entity.type === "box");
    const signature = JSON.stringify([current.start, occupied]);
    if (visited.has(signature)) continue;
    visited.add(signature);
    const reached = new Set<string>();
    const pending = [current.start];
    while (pending.length && !wrongPushes) {
      const point = pending.pop()!;
      const key = `${point.x},${point.y}`;
      if (reached.has(key)) continue;
      reached.add(key);
      for (const [direction, offset] of Object.entries(DELTAS)) {
        const next = { x: point.x + offset.x, y: point.y + offset.y };
        if (
          !current.terrain[next.y]?.[next.x] ||
          current.terrain[next.y][next.x] === "#"
        )
          continue;
        if (occupied.some((box) => box.x === next.x && box.y === next.y)) {
          const state = initialState(current);
          state.mouse = point;
          const turn = move(current, state, direction as Direction, false);
          if (!turn.moved) continue;
          const changed = structuredClone(current);
          changed.start = turn.state.mouse;
          changed.entities = changed.entities.map((entity) =>
            entity.type === "box"
              ? { ...entity, ...turn.state.boxes[entity.id] }
              : entity,
          );
          if (minimumBoxPushes(changed) === null) wrongPushes++;
          else if (candidate.pushes < 2)
            candidates.push({ level: changed, pushes: candidate.pushes + 1 });
        } else pending.push(next);
      }
    }
  }
  assert.ok(
    wrongPushes >= 1,
    "A careless push must be able to block the opening puzzle permanently",
  );
});
