import birds from "./data/birds.json";
import scenarios from "./data/scenarios.json";
import type { BirdDefinition, BirdStats, ScenarioDefinition, UpgradeStat, Upgrades } from "./types";

export const BIRDS: readonly BirdDefinition[] = birds;
export const SCENARIOS: readonly ScenarioDefinition[] = scenarios;
export const UPGRADE_STATS: readonly UpgradeStat[] = ["flap", "speed", "stability", "glide", "digestion", "capacity", "maneuver", "windResistance"];
export const STAT_KEYS = UPGRADE_STATS;
export const MATCH_DURATION_MS = 50000;
export const COUNTDOWN_MS = 3000;
export const TICK_MS = 20;
export const WORLD_WIDTH = 960;
export const WORLD_HEIGHT = 540;
export const GROUND_Y = 460;
export const SCROLL_SPEED = 180;
export const MAX_UPGRADE_LEVEL = 5;

export function birdById(id: string): BirdDefinition {
  const bird = BIRDS.find((entry) => entry.id === id);
  if (!bird) throw new Error("BIRD_INVALID");
  return bird;
}

export function scenarioById(id: string): ScenarioDefinition {
  const scenario = SCENARIOS.find((entry) => entry.id === id);
  if (!scenario) throw new Error("SCENARIO_INVALID");
  return scenario;
}

export function normalizeUpgrades(upgrades: Upgrades = {}): Upgrades {
  const result: Upgrades = {};
  for (const stat of UPGRADE_STATS) {
    const level = upgrades[stat] ?? 0;
    if (!Number.isInteger(level) || level < 0 || level > MAX_UPGRADE_LEVEL) throw new Error("UPGRADE_INVALID");
    result[stat] = level;
  }
  return result;
}

export function upgradedStats(birdId: string, upgrades: Upgrades = {}): BirdStats {
  const base = birdById(birdId).stats;
  const levels = normalizeUpgrades(upgrades);
  return {
    flap: base.flap * (1 + levels.flap! * 0.025),
    speed: base.speed * (1 + levels.speed! * 0.012),
    stability: Math.min(1, base.stability + levels.stability! * 0.04),
    glide: Math.min(0.62, base.glide + levels.glide! * 0.025),
    digestion: base.digestion * (1 + levels.digestion! * 0.04),
    capacity: Math.min(3, base.capacity + Math.floor(levels.capacity! / 3)),
    maneuver: Math.min(1.2, base.maneuver + levels.maneuver! * 0.04),
    windResistance: Math.min(0.98, base.windResistance + levels.windResistance! * 0.035),
  };
}

export function birdPower(upgrades: Upgrades = {}): number {
  return Object.values(normalizeUpgrades(upgrades)).reduce((total, level) => total + level, 0);
}
