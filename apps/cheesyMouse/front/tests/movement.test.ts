import assert from "node:assert/strict";
import test from "node:test";
import { SequentialMovement } from "../src/presenters/SequentialMovement";
import {
  JoystickPresenter,
  joystickOffset,
} from "../src/presenters/JoystickPresenter";
import type { Direction } from "../../shared/types";

const tick = () => new Promise((resolve) => setImmediate(resolve));

test("held movement waits for each step, steers to the latest source and releases independently", async () => {
  const calls: Direction[] = [];
  const finish: Array<(value: boolean) => void> = [];
  const movement = new SequentialMovement((direction) => {
    calls.push(direction);
    return new Promise((resolve) => finish.push(resolve));
  });
  movement.set("keyboard", "right");
  movement.set("keyboard", "right");
  assert.deepEqual(calls, ["right"]);
  movement.set("joystick", "down");
  finish.shift()!(true);
  await tick();
  assert.deepEqual(calls, ["right", "down"]);
  movement.set("joystick", null);
  finish.shift()!(true);
  await tick();
  assert.deepEqual(calls, ["right", "down", "right"]);
  movement.set("keyboard", null);
  finish.shift()!(true);
  await tick();
  assert.equal(calls.length, 3);
});

test("clearing and restarting input never overlaps pending steps", async () => {
  const calls: Direction[] = [];
  const finish: Array<(value: boolean) => void> = [];
  const movement = new SequentialMovement((direction) => {
    calls.push(direction);
    return new Promise((resolve) => finish.push(resolve));
  });
  movement.set("key", "right");
  movement.clear();
  movement.set("key", "left");
  assert.deepEqual(calls, ["right"]);
  finish.shift()!(true);
  await tick();
  assert.deepEqual(calls, ["right", "left"]);
  movement.clear();
  finish.shift()!(true);
  await tick();
  assert.equal(calls.length, 2);
});

test("blocked movement backs off and releasing prevents another attempt", async () => {
  let attempts = 0;
  const movement = new SequentialMovement(async () => {
    attempts++;
    return false;
  });
  movement.set("key", "up");
  await tick();
  assert.equal(attempts, 1);
  movement.clear();
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.equal(attempts, 1);
});

test("joystick uses Dino radius and deadzone with four-direction snapping", () => {
  assert.equal(joystickOffset(5, 0).direction, null);
  assert.equal(joystickOffset(6, 0).direction, "right");
  assert.equal(joystickOffset(-12, 4).direction, "left");
  assert.equal(joystickOffset(4, -12).direction, "up");
  const diagonal = joystickOffset(100, 110);
  assert.equal(diagonal.direction, "down");
  assert.ok(
    Math.abs(Math.hypot(diagonal.offset.x, diagonal.offset.y) - 44) < 0.001,
  );
  assert.equal(joystickOffset(Infinity, 1).direction, null);
});

test("joystick holds one pointer and resets on release or cancellation", () => {
  const calls: Array<[string, Direction | null]> = [];
  const joystick = new JoystickPresenter((source, direction) =>
    calls.push([source, direction]),
  );
  assert.equal(joystick.begin(7, { x: 140, y: 100 }, { x: 100, y: 100 }), true);
  assert.deepEqual(calls.at(-1), ["joystick:7", "right"]);
  assert.equal(joystick.begin(8, { x: 0, y: 0 }, { x: 0, y: 0 }), false);
  joystick.release(8);
  assert.equal(joystick.snapshot().active, true);
  joystick.move(7, { x: 100, y: 140 });
  assert.deepEqual(calls.at(-1), ["joystick:7", "down"]);
  joystick.reset();
  assert.deepEqual(calls.at(-1), ["joystick:7", null]);
  assert.deepEqual(joystick.snapshot(), {
    active: false,
    offset: { x: 0, y: 0 },
  });
});

test("single-step preference completes one attempt without repeating held input", async () => {
  const directions: string[] = [];
  const movement = new SequentialMovement(
    async (direction) => {
      directions.push(direction);
      return true;
    },
    () => false,
  );
  movement.set("joystick", "right");
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.deepEqual(directions, ["right"]);
  movement.set("joystick", null);
  movement.set("joystick", "right");
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.deepEqual(directions, ["right", "right"]);
});
