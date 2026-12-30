import assert from "node:assert/strict";
import test from "node:test";
import { createTemporalCycle, formatCycleTime, rewindTemporalCycle, updateTemporalCycle, validateTemporalCycle } from "../src/models/temporalCycle";
import { loadProfile, saveProfile } from "../src/services/storage";

test("temporal cycle settings validate old saves and malformed countdowns", () => {
  assert.deepEqual(createTemporalCycle(), { remaining: 4320, cycle: 1 });
  for (const value of [null, undefined, [], "invalid", { remaining: Number.NaN, cycle: -1 }]) {
    assert.deepEqual(validateTemporalCycle(value), createTemporalCycle());
  }
  assert.deepEqual(validateTemporalCycle({ remaining: -10, cycle: 4 }), { remaining: 0, cycle: 4 });
  assert.deepEqual(validateTemporalCycle({ remaining: 9000, cycle: 1.2 }), createTemporalCycle());
  assert.deepEqual(validateTemporalCycle({ remaining: 3120.25, cycle: 3 }), { remaining: 3120.25, cycle: 3 });
});

test("mission changes and retries cannot refill the persistent global countdown", () => {
  const initial = createTemporalCycle();
  const afterMission = updateTemporalCycle(initial, 3900.5);
  assert.deepEqual(initial, { remaining: 4320, cycle: 1 });
  assert.deepEqual(afterMission, { remaining: 3900.5, cycle: 1 });
  assert.equal(updateTemporalCycle(afterMission, 4320), afterMission);
  assert.equal(updateTemporalCycle(afterMission, Number.NaN), afterMission);
  assert.equal(updateTemporalCycle(afterMission, Infinity), afterMission);
  assert.equal(rewindTemporalCycle(afterMission), afterMission);
  const exhausted = updateTemporalCycle(afterMission, -1);
  assert.deepEqual(exhausted, { remaining: 0, cycle: 1 });
  assert.deepEqual(rewindTemporalCycle(exhausted), { remaining: 4320, cycle: 2 });
  assert.equal(exhausted.remaining, 0);
});

test("global time formatting is stable at minute boundaries and exhaustion", () => {
  assert.equal(formatCycleTime(4320), "72:00");
  assert.equal(formatCycleTime(60.01), "01:01");
  assert.equal(formatCycleTime(60), "01:00");
  assert.equal(formatCycleTime(0.01), "00:01");
  assert.equal(formatCycleTime(-10), "00:00");
  assert.equal(formatCycleTime(Number.NaN), "00:00");
});

test("local profile migration persists an exhausted cycle and rewinds without removing campaign records", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const entries = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => entries.set(key, value),
  } });
  try {
    entries.set("dino-rewind.profile.v1", JSON.stringify({
      version: 1,
      progress: { "102": { classic: { stars: 3, bestRemainingMs: 120000, fossils: ["f1", "f2", "f3"], core: true } } },
      preferences: { language: "es", music: 0.2 },
      account: null,
    }));
    const legacy = loadProfile();
    assert.deepEqual(legacy.temporalCycle, createTemporalCycle());
    const exhausted = { ...legacy, temporalCycle: { remaining: 0, cycle: 5 } };
    assert.equal(saveProfile(exhausted), true);
    assert.deepEqual(loadProfile().temporalCycle, exhausted.temporalCycle);
    const rewound = { ...exhausted, temporalCycle: rewindTemporalCycle(exhausted.temporalCycle) };
    assert.equal(saveProfile(rewound), true);
    const restored = loadProfile();
    assert.deepEqual(restored.temporalCycle, { remaining: 4320, cycle: 6 });
    assert.deepEqual(restored.progress, legacy.progress);
    assert.deepEqual(restored.preferences, legacy.preferences);
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
