import assert from "node:assert/strict";
import test from "node:test";
import {
  MISSIONS,
  WORLDS,
  completeMission,
  isUnlocked,
  mergeProgress,
  missionById,
  validateMissionCatalog,
  worldById,
} from "../src/game/catalog";
import english from "../src/game/locales/en.json";
import spanish from "../src/game/locales/es.json";
import portuguese from "../src/game/locales/pt.json";
import german from "../src/game/locales/de.json";
import japanese from "../src/game/locales/ja.json";
import chinese from "../src/game/locales/zh.json";
import hindi from "../src/game/locales/hi.json";
import uiEnglish from "../src/i18n/en.json";
import uiSpanish from "../src/i18n/es.json";
import uiPortuguese from "../src/i18n/pt.json";
import uiGerman from "../src/i18n/de.json";
import uiJapanese from "../src/i18n/ja.json";
import uiChinese from "../src/i18n/zh.json";
import uiHindi from "../src/i18n/hi.json";
import { campaignMetrics } from "../src/models/campaignMetrics";
import type { CampaignProgress, GameResult, Mission, Rect } from "../src/game/types";

function result(overrides: Partial<GameResult> = {}): GameResult {
  return {
    missionId: 1,
    difficulty: "classic",
    won: true,
    reason: null,
    remainingMs: 40000,
    fossils: [],
    stars: 1,
    core: false,
    ...overrides,
  };
}

function horizontalGap(a: Rect, b: Rect): number {
  return Math.max(a.x - b.x - b.w, b.x - a.x - a.w, 0);
}

function hasStandingClearance(mission: Mission, x: number, floor: Rect): boolean {
  return !mission.platforms.some((platform) => platform.kind === "solid"
    && platform !== floor && x + 9 > platform.x && x - 9 < platform.x + platform.w
    && floor.y > platform.y && floor.y - 24 < platform.y + platform.h);
}

function reachablePlatforms(mission: Mission): { platforms: Rect[]; reached: Set<number> } {
  const platforms: Rect[] = [
    ...mission.platforms,
    ...mission.mechanisms.filter((entry) => entry.kind === "bridge"),
  ];
  const reached = new Set<number>();
  platforms.forEach((platform, index) => {
    if (platform.y === 240 && platform.x <= mission.playerStart.x
      && platform.x + platform.w >= mission.playerStart.x) reached.add(index);
  });
  let changed = true;
  while (changed) {
    changed = false;
    platforms.forEach((from, fromIndex) => {
      if (!reached.has(fromIndex)) return;
      platforms.forEach((to, toIndex) => {
        if (reached.has(toIndex)) return;
        const drop = to.y - from.y;
        const range = drop >= -43 ? 200 * (300 + Math.sqrt(90000 + 1800 * drop)) / 900 : -1;
        const canSwim = mission.waters.some((water) => horizontalGap(from, water) === 0
          && from.y >= water.y && horizontalGap(to, water) === 0 && to.y >= water.y - 38);
        if (horizontalGap(from, to) <= range - 8 || canSwim) {
          reached.add(toIndex);
          changed = true;
        }
      });
    });
  }
  return { platforms, reached };
}

test("catalog has the exact hundred-mission, thirteen-world distribution and guardians", () => {
  assert.deepEqual(validateMissionCatalog(MISSIONS), []);
  assert.equal(MISSIONS.length, 100);
  assert.equal(WORLDS.length, 13);
  assert.deepEqual(WORLDS.map((world) => world.count), [7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8]);
  assert.deepEqual(MISSIONS.filter((mission) => mission.boss).map((mission) => mission.id),
    [7, 14, 21, 28, 36, 44, 52, 60, 68, 76, 84, 92, 99]);
  for (const world of WORLDS) {
    const missions = MISSIONS.filter((mission) => mission.world === world.id);
    assert.equal(missions.length, world.count);
    assert.equal(missions[0].id, world.firstMission);
    assert.equal(missions.find((mission) => mission.boss)?.boss?.kind, world.boss);
  }
  assert.equal(missionById(100)?.boss, null);
  assert.equal(missionById(100)?.chase?.kind, "collapse");
  for (const id of [-1, 0, 1.5, 101, Number.NaN]) assert.equal(missionById(id), undefined);
  for (const id of [-1, 0, 1.5, 14, Number.NaN]) assert.equal(worldById(id), undefined);
});

test("catalog rejects malformed geometry, missing shapes, fauna, clocks and mechanism references", () => {
  assert.ok(validateMissionCatalog(null).length > 0);
  assert.ok(validateMissionCatalog([]).length > 0);
  const mutations: ((missions: Mission[]) => void)[] = [
    (missions) => { missions[0].id = 2; },
    (missions) => { missions[0].world = 7; },
    (missions) => { missions[0].timeLimit = 0; },
    (missions) => { missions[0].timeCap = 1; },
    (missions) => { missions[0].goal.x = Number.NaN; },
    (missions) => { missions[0].platforms[0].w = -10; },
    (missions) => { missions[0].collectibles.pop(); missions[0].collectibles[0].id = "f2"; },
    (missions) => { missions[1].enemies[0].species = "trex"; },
    (missions) => { missions[4].mechanisms[0].switchIds = ["missing"]; },
    (missions) => { missions[6].boss = null; },
    (missions) => { missions[0].ageMa = 66; },
    (missions) => { missions[0].waters = undefined as unknown as Mission["waters"]; },
    (missions) => { missions[0].powers = ["bubble", "bubble"]; },
    (missions) => { missions[0].powers = ["bubble", "flight" as never]; },
    (missions) => { missions[0].powers = ["slow"]; },
    (missions) => { missions[0].movables = [{ id: "m1", x: -5, y: 0, w: 10, h: 10 }]; },
    (missions) => { missions[0].breakables = [{ id: "b1", kind: "crate", x: 0, y: 0, w: 10, h: 10 }, { id: "b1", kind: "rock", x: 20, y: 0, w: 10, h: 10 }]; },
    (missions) => { missions[0].breakables = [{ id: "b1", kind: "tree" as never, x: 0, y: 0, w: 10, h: 10 }]; },
  ];
  for (const mutate of mutations) {
    const missions = structuredClone(MISSIONS);
    mutate(missions);
    assert.ok(validateMissionCatalog(missions).length > 0);
  }
});

test("all three fossils, switches, portals and checkpoints have statically reachable support", () => {
  for (const mission of MISSIONS) {
    const { platforms, reached } = reachablePlatforms(mission);
    for (const fossil of mission.collectibles.filter((entry) => entry.kind === "fossil")) {
      assert.ok(platforms.some((platform, index) => reached.has(index)
        && fossil.x >= platform.x - 10 && fossil.x <= platform.x + platform.w + 10
        && platform.y - fossil.y >= 0 && platform.y - fossil.y <= 30
        && hasStandingClearance(mission, fossil.x, platform)), `${mission.id}/${fossil.id}`);
    }
    for (const entry of mission.switches) {
      const centerX = entry.x + entry.w / 2;
      assert.ok(platforms.some((platform, index) => reached.has(index)
        && centerX >= platform.x - 12 && centerX <= platform.x + platform.w + 12
        && platform.y - entry.y - entry.h >= -8 && platform.y - entry.y - entry.h <= 10
        && hasStandingClearance(mission, centerX, platform)), `${mission.id}/${entry.id}`);
    }
    for (const position of [mission.goal, ...mission.checkpoints]) {
      assert.ok(platforms.some((platform, index) => reached.has(index)
        && position.x >= platform.x + 8 && position.x <= platform.x + platform.w - 8
        && platform.y === 240), `${mission.id}/safe-exit-or-checkpoint`);
    }
    for (const mechanism of mission.mechanisms) {
      for (const id of mechanism.switchIds) {
        const entry = mission.switches.find((candidate) => candidate.id === id);
        assert.ok(entry && entry.x < mechanism.x, `${mission.id}/${mechanism.id}/${id}`);
      }
    }
  }
});

test("missions use distinct spatial compositions, compulsory traversal and all major environments", () => {
  const geometry = MISSIONS.map((mission) => JSON.stringify(mission.platforms.map(({ x, y, w, h, kind }) => ({ x, y, w, h, kind }))));
  assert.equal(new Set(geometry).size, 100);
  assert.equal(new Set(MISSIONS.map((mission) => mission.design)).size, 100);
  const withFloorGaps = MISSIONS.filter((mission) => !mission.platforms.some((platform) =>
    platform.y === 240 && platform.x === 0 && platform.w === mission.width));
  assert.ok(withFloorGaps.length >= 85);
  for (const kind of ["moving", "crumble"]) {
    assert.ok(MISSIONS.some((mission) => mission.platforms.some((platform) => platform.kind === kind)));
  }
  for (const surface of ["mud", "ice", "wood"]) {
    assert.ok(MISSIONS.some((mission) => mission.platforms.some((platform) => platform.surface === surface)));
  }
  for (const kind of ["wave", "collapse", "fire", "avalanche"]) assert.ok(MISSIONS.some((mission) => mission.chase?.kind === kind));
  for (const kind of ["spikes", "gas", "falling", "lava", "geyser"]) {
    assert.ok(MISSIONS.some((mission) => mission.hazards.some((hazard) => hazard.kind === kind)));
  }
  const fernBridge = missionById(55)!;
  assert.equal(fernBridge.timeLimit, 90);
  assert.equal(fernBridge.medalTime, 20);
  assert.ok(fernBridge.design.includes("predator-shortcut"));
  assert.ok(fernBridge.collectibles.some((entry) => entry.kind === "clock5" && entry.y < 180));
});

test("Spanish and English resolve every world, mission and native species key", () => {
  for (const locale of [english, spanish]) {
    for (const mission of MISSIONS) {
      const entry = locale.missions[`m${mission.id}` as keyof typeof locale.missions];
      assert.ok(entry?.name && entry?.objective);
      for (const enemy of mission.enemies) assert.ok(locale.species[enemy.species as keyof typeof locale.species]);
    }
    for (const world of WORLDS) {
      const entry = locale.worlds[`w${world.id}` as keyof typeof locale.worlds];
      assert.ok(entry?.name && entry?.era && entry?.age);
      assert.ok(locale.species[world.boss as keyof typeof locale.species]);
    }
  }
  assert.equal(spanish.missions.m1.name, "La grieta azul");
  assert.equal(spanish.missions.m100.name, "El último segundo");
});

test("completion awards stars from the winning attempt and keeps difficulty records independent", () => {
  const initial: CampaignProgress = {};
  const first = completeMission(initial, result({ fossils: ["f1", "f1", "invalid"], stars: 3 }));
  assert.deepEqual(initial, {});
  assert.equal(first["1"].classic?.stars, 2);
  assert.deepEqual(first["1"].classic?.fossils, ["f1"]);
  assert.equal(first["1"].expert, undefined);
  assert.equal(isUnlocked(first, 2, "classic"), true);
  assert.equal(isUnlocked(first, 2, "expert"), false);
  assert.equal(isUnlocked(first, 101, "classic"), false);
  const second = completeMission(first, result({ remainingMs: 10000, fossils: ["f2", "f3"] }));
  assert.equal(second["1"].classic?.stars, 2);
  assert.deepEqual(second["1"].classic?.fossils, ["f1", "f2", "f3"]);
  assert.equal(second["1"].classic?.bestRemainingMs, 40000);
  const third = completeMission(second, result({ fossils: ["f1", "f2", "f3"] }));
  assert.equal(third["1"].classic?.stars, 3);
  assert.equal(third["1"].classic?.core, false);
});

test("losses, exhausted clocks and invalid identities cannot complete a mission", () => {
  const initial: CampaignProgress = {};
  for (const overrides of [
    { won: false }, { remainingMs: 0 }, { remainingMs: Number.NaN },
    { reason: "time" as const }, { missionId: 0 }, { missionId: 101 },
    { missionId: 7 }, { remainingMs: 0.5 },
  ]) assert.equal(completeMission(initial, result(overrides)), initial);
  const boss = completeMission(initial, result({ missionId: 7, core: true }));
  assert.equal(boss["7"].classic?.core, true);
  assert.equal(isUnlocked(boss, 8, "classic"), true);
  const fakeCore = completeMission(initial, result({ missionId: 1, core: true }));
  assert.equal(fakeCore["1"].classic?.core, false);
});

test("cloud and local progress merge by maxima and collection union without mutating either source", () => {
  const a = completeMission({}, result({ fossils: ["f1"], remainingMs: 40000 }));
  const b = completeMission({}, result({ fossils: ["f2", "f3"], remainingMs: 10000 }));
  const aBefore = structuredClone(a);
  const bBefore = structuredClone(b);
  const merged = mergeProgress(a, b);
  assert.deepEqual(merged, mergeProgress(b, a));
  assert.deepEqual(merged, mergeProgress(merged, merged));
  assert.equal(merged["1"].classic?.stars, 2);
  assert.equal(merged["1"].classic?.bestRemainingMs, 40000);
  assert.deepEqual(merged["1"].classic?.fossils, ["f1", "f2", "f3"]);
  assert.deepEqual(a, aBefore);
  assert.deepEqual(b, bBefore);
});

test("all seven languages share the full UI and story key set", () => {
  const flatten = (value: unknown, prefix = ""): string[] => {
    if (value === null || typeof value !== "object" || Array.isArray(value)) return [prefix];
    return Object.entries(value as Record<string, unknown>)
      .flatMap(([key, entry]) => flatten(entry, prefix ? `${prefix}.${key}` : key));
  };
  const gameLocales = [english, spanish, portuguese, german, japanese, chinese, hindi];
  const uiLocales = [uiEnglish, uiSpanish, uiPortuguese, uiGerman, uiJapanese, uiChinese, uiHindi];
  const baseGame = flatten(english).sort();
  const baseUi = flatten(uiEnglish).sort();
  for (const locale of gameLocales) {
    assert.deepEqual(flatten(locale).sort(), baseGame);
    for (let id = 1; id <= 13; id++) assert.ok((locale.story as Record<string, string>)[`w${id}`], `story w${id}`);
  }
  for (const locale of uiLocales) assert.deepEqual(flatten(locale).sort(), baseUi);
  for (const key of [
    "game.oxygen", "game.boss", "game.selectPower", "game.powers.bubble",
    "result.ending", "result.secret", "result.best", "result.checkpoint",
    "campaign.best", "campaign.acts.1.title", "campaign.acts.3.subtitle",
    "museum.speciesLabel", "museum.locationLabel", "museum.dietLabel", "museum.traitsLabel",
    "museum.location.13", "museum.diet.11", "museum.traits.13",
    "help.combat", "help.assist",
  ]) assert.ok(flatten(uiEnglish).includes(key), key);
  for (const world of WORLDS) {
    assert.ok(uiEnglish.museum.location[String(world.id) as keyof typeof uiEnglish.museum.location]);
    assert.ok(uiEnglish.museum.diet[String(world.id) as keyof typeof uiEnglish.museum.diet]);
    assert.ok(uiEnglish.museum.traits[String(world.id) as keyof typeof uiEnglish.museum.traits]);
  }
});

test("campaign metrics count perfect cores separately from recovered cores", () => {
  const progress: CampaignProgress = {
    "1": { classic: { stars: 3, bestRemainingMs: 40000, fossils: ["f1", "f2", "f3"], core: true } },
    "2": { classic: { stars: 2, bestRemainingMs: 30000, fossils: ["f1", "f2"], core: true } },
    "3": { classic: { stars: 1, bestRemainingMs: 20000, fossils: [], core: false } },
  };
  assert.deepEqual(campaignMetrics(progress, "classic"), { completed: 3, stars: 6, fossils: 5, cores: 2, perfectCores: 1 });
  assert.deepEqual(campaignMetrics(progress, "expert"), { completed: 0, stars: 0, fossils: 0, cores: 0, perfectCores: 0 });
});
