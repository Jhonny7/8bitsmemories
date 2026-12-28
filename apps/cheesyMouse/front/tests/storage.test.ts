import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  completeLevel,
  decodeProgress,
  defaultProgress,
  loadProgress,
  saveProgress,
  totalStars,
  type StoragePort,
} from "../src/models/storage";
import type { Level } from "../../shared/types";

class MemoryStorage implements StoragePort {
  items = new Map<string, string>();
  getItem(key: string) {
    return this.items.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.items.set(key, value);
  }
}
const level: Level = JSON.parse(
  readFileSync(
    new URL("../public/levels/level_001.json", import.meta.url),
    "utf8",
  ),
);

test("preferences detect supported languages and fall back to English", () => {
  assert.equal(defaultProgress("es-MX").settings.language, "es");
  assert.equal(defaultProgress("ja-JP").settings.language, "ja");
  assert.equal(defaultProgress("fr-FR").settings.language, "en");
});

test("winning unlocks the next level and never reduces an existing record", () => {
  const optimum = level.scoring.optimalMoves!;
  const slow = level.scoring.twoStarMoves! + 1;
  const first = completeLevel(defaultProgress(), level, slow);
  assert.deepEqual(first.unlocked, [1, 2]);
  assert.equal(first.results[1].stars, 1);
  const perfect = completeLevel(first, level, optimum);
  assert.equal(perfect.results[1].stars, 3);
  assert.equal(perfect.results[1].bestSteps, optimum);
  const slower = completeLevel(perfect, level, slow + 10);
  assert.deepEqual(slower.results[1], perfect.results[1]);
  assert.equal(totalStars(slower), 3);
  assert.equal(slower.statistics.wins, 3);
  assert.equal(first.results[1].bestSteps, slow);
});

test("preferences, font size, progress and statistics survive a reload", () => {
  const storage = new MemoryStorage();
  const progress = completeLevel(defaultProgress("es"), level, 4);
  progress.settings.fontSize = 1.25;
  progress.settings.controls = "swipe";
  progress.settings.music = 0.1;
  progress.settings.reducedEffects = true;
  assert.equal(saveProgress(storage, progress), true);
  assert.deepEqual(loadProgress(storage, "en").progress, progress);
});

test("corrupted primary storage recovers the last valid backup", () => {
  const storage = new MemoryStorage();
  const before = defaultProgress();
  saveProgress(storage, before);
  saveProgress(storage, completeLevel(before, level, 4));
  storage.items.set("cheesy-mouse.save.v1", "{broken");
  const recovered = loadProgress(storage, "en");
  assert.equal(recovered.recovered, true);
  assert.deepEqual(recovered.progress, before);
});

test("blocked storage and invalid saves fail gracefully", () => {
  const storage: StoragePort = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
  };
  assert.equal(saveProgress(storage, defaultProgress()), false);
  assert.equal(loadProgress(storage, "en").recovered, true);
  for (const raw of [
    "null",
    "{}",
    "{",
    JSON.stringify({ ...defaultProgress(), version: 999 }),
    JSON.stringify({ ...defaultProgress(), unlocked: [] }),
    JSON.stringify({
      ...defaultProgress(),
      results: { 1: { stars: 9, bestMoves: -1 } },
    }),
    JSON.stringify({
      ...defaultProgress(),
      settings: { ...defaultProgress().settings, fontSize: 100 },
    }),
  ]) {
    assert.equal(decodeProgress(raw), null);
  }
});

test("v1 records migrate without mixing action counts with step records", () => {
  const legacy = {
    ...defaultProgress("es"),
    version: 1,
    settings: { ...defaultProgress("es").settings, controls: "dpad" },
    unlocked: [1, 2, 3],
    lastLevel: 3,
    results: { 1: { stars: 3, bestMoves: 2 } },
    statistics: { attempts: 12, moves: 40, wins: 2 },
  };
  const migrated = decodeProgress(JSON.stringify(legacy))!;
  assert.equal(migrated.version, 2);
  assert.deepEqual(migrated.unlocked, [1, 2, 3]);
  assert.equal(migrated.lastLevel, 3);
  assert.equal(migrated.settings.controls, "joystick");
  assert.equal(migrated.settings.language, "es");
  assert.deepEqual(migrated.results[1], {
    stars: 3,
    bestSteps: null,
    previousBestMoves: 2,
  });
  assert.deepEqual(migrated.statistics, {
    attempts: 12,
    steps: 0,
    wins: 2,
    previousMoves: 40,
  });
  const replayed = completeLevel(migrated, level, 8);
  assert.deepEqual(replayed.results[1], {
    stars: 3,
    bestSteps: 8,
    previousBestMoves: 2,
  });
  assert.deepEqual(decodeProgress(JSON.stringify(replayed)), replayed);
});

test("campaign revision preserves unlocks and stars while archiving obsolete step records", () => {
  const old = { ...defaultProgress(), campaign: 1 };
  old.unlocked = [1, 2, 3];
  old.lastLevel = 3;
  old.results[1] = { stars: 3, bestSteps: 4 };
  const migrated = decodeProgress(JSON.stringify(old))!;
  assert.equal(migrated.campaign, 2);
  assert.deepEqual(migrated.unlocked, [1, 2, 3]);
  assert.deepEqual(migrated.results[1], {
    stars: 3,
    bestSteps: null,
    previousCampaignSteps: 4,
  });
  assert.deepEqual(decodeProgress(JSON.stringify(migrated)), migrated);
});
