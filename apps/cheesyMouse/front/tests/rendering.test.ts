import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { characterClip, frameAt, objectClip } from "../src/rendering/sprites";
import { reactionDuration, travelDuration } from "../src/rendering/timing";
import { initialState } from "../../shared/engine";
import type { Frame, Level } from "../../shared/types";

function png(name: string) {
  const data = readFileSync(
    new URL(`../public/art/sprites/${name}.png`, import.meta.url),
  );
  assert.equal(data.subarray(1, 4).toString(), "PNG");
  return {
    width: data.readUInt32BE(16),
    height: data.readUInt32BE(20),
    colorType: data[25],
  };
}

test("original character and item atlases contain real PNG pixels and alpha", () => {
  for (const name of ["mouse", "cat", "items"]) {
    const image = png(name);
    assert.ok(image.width >= 1024);
    assert.equal(image.width, image.height);
    assert.equal(image.colorType, 6);
  }
  for (const name of ["terrain", "worlds"]) assert.ok(png(name).width >= 1024);
});

test("directional walks use distinct drawn rows and clips advance registered frames", () => {
  const rows = new Set(
    ["down", "up", "left", "right"].map(
      (direction) => characterClip("mouse", direction as "down", "walk").row,
    ),
  );
  assert.equal(rows.size, 4);
  const idle = characterClip("mouse", "down");
  assert.equal(frameAt(idle, 0), 0);
  assert.equal(frameAt(idle, 220), 1);
  assert.equal(frameAt(idle, 500, true), 0);
  const key = objectClip("key", "green");
  assert.equal(frameAt(key, 0), 4);
  assert.equal(frameAt(key, 200), 5);
  assert.equal(frameAt(key, 800), 4);
  const pickup = characterClip("mouse", "down", "cheese");
  assert.equal(frameAt(pickup, 10000), pickup.column + pickup.count - 1);
});

test("mechanisms select the correct state and opening uses actual four-frame animation", () => {
  assert.notEqual(
    objectClip("switch", "red", true).column,
    objectClip("switch", "red", false).column,
  );
  assert.notEqual(
    objectClip("plate", "red", true).column,
    objectClip("plate", "red", false).column,
  );
  assert.equal(objectClip("door", "blue", false, true).count, 4);
  assert.equal(objectClip("door", "blue", false, true).loop, false);
  assert.equal(objectClip("box", "red", true, true).count, 4);
});

test("mechanisms play atlas frames forward and backward", () => {
  for (const type of ["switch", "plate", "bridge"]) {
    const forward = objectClip(type, "red", true, true);
    const reverse = objectClip(type, "red", false, true, true);
    assert.equal(frameAt(forward, 0), forward.column);
    assert.equal(frameAt(forward, 450), forward.column + 3);
    assert.equal(frameAt(reverse, 0), reverse.column + 3);
    assert.equal(frameAt(reverse, 450), reverse.column);
  }
});

test("hazard reactions finish before defeat and movement waits for one tile", () => {
  const level: Level = JSON.parse(
    readFileSync(
      new URL("../public/levels/level_001.json", import.meta.url),
      "utf8",
    ),
  );
  const before = initialState(level);
  const after = structuredClone(before);
  after.mouse.x++;
  after.moves++;
  assert.equal(travelDuration(before, after, 150, false), 150);
  assert.equal(travelDuration(before, before, 150, false), 0);
  assert.equal(travelDuration(before, after, 150, true), 35);
  for (const [reason, duration] of Object.entries({
    trap: 850,
    cat: 1100,
    fall: 1050,
    loop: 700,
  })) {
    const frame = {
      state: { ...after, status: "lost", reason },
      cues: ["lose", reason],
    } as Frame;
    assert.equal(reactionDuration(frame, false), duration);
    assert.equal(reactionDuration(frame, true), 200);
    const clip = characterClip("mouse", "right", reason);
    assert.ok(clip.count > 1);
    assert.equal(clip.loop, false);
  }
});
