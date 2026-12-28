import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { boxMoveLowerBound } from "../box-puzzle";
import type { Level } from "../types";

async function opening(): Promise<Level> {
  return JSON.parse(
    await readFile(
      new URL("../../front/public/levels/level_001.json", import.meta.url),
      "utf8",
    ),
  );
}

test("box analysis respects pull permission and board boundaries", async () => {
  const level = await opening();
  level.width = 7;
  level.height = 7;
  level.rules.allowPull = false;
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
  assert.equal(boxMoveLowerBound(level), 3);
  level.entities[0].x = 1;
  level.entities[0].y = 1;
  assert.equal(boxMoveLowerBound(level), null);
  level.rules.allowPull = true;
  assert.equal(boxMoveLowerBound(level), 6);
  level.terrain = Array.from({ length: 7 }, () => ".......");
  level.entities[0].x = 0;
  level.entities[0].y = 3;
  level.entities[1].x = 2;
  assert.equal(boxMoveLowerBound(level), 2);
});

test("opening allows recovery while retaining two crate placement goals", async () => {
  const level = await opening();
  assert.equal(level.rules.allowPull, true);
  const plates = level.entities.filter((entity) => entity.type === "plate");
  const boxes = level.entities.filter((entity) => entity.type === "box");
  assert.equal(boxes.length, 2);
  assert.equal(plates.length, 2);
  assert.ok(boxMoveLowerBound(level)! >= 6);
});
