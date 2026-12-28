import type { Level } from "../../../shared/types";
import { stars } from "../../../shared/engine";

export const LANGUAGES = ["en", "es", "pt", "de", "ja", "zh", "hi"] as const;
export type Language = (typeof LANGUAGES)[number];
export interface Settings {
  language: Language;
  music: number;
  effects: number;
  muted: boolean;
  vibration: boolean;
  reducedEffects: boolean;
  animationSpeed: number;
  fontSize: number;
  controls: "both" | "joystick" | "swipe";
  singleStep: boolean;
}
export interface LevelResult {
  stars: number;
  bestSteps: number | null;
  previousBestMoves?: number;
  previousCampaignSteps?: number;
}
export interface Progress {
  version: 2;
  campaign: 3;
  settings: Settings;
  results: Record<number, LevelResult>;
  unlocked: number[];
  lastLevel: number;
  statistics: {
    attempts: number;
    steps: number;
    wins: number;
    previousMoves?: number;
  };
}
export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export const browserStorage: StoragePort = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};
const SAVE_KEY = "cheesy-mouse.save.v1";
const BACKUP_KEY = "cheesy-mouse.backup.v1";
const finite = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= min &&
  value <= max;
const count = (value: unknown): value is number =>
  finite(value, 0, Number.MAX_SAFE_INTEGER) && Number.isInteger(value);
const record = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

export function defaultProgress(deviceLanguage = "en"): Progress {
  const language = deviceLanguage.split("-")[0].toLowerCase() as Language;
  return {
    version: 2,
    campaign: 3,
    settings: {
      language: LANGUAGES.includes(language) ? language : "en",
      music: 0.25,
      effects: 0.5,
      muted: false,
      vibration: false,
      reducedEffects: false,
      animationSpeed: 150,
      fontSize: 1,
      controls: "both",
      singleStep: false,
    },
    results: {},
    unlocked: [1],
    lastLevel: 1,
    statistics: { attempts: 0, steps: 0, wins: 0 },
  };
}

export function decodeProgress(raw: string | null): Progress | null {
  if (!raw || raw.length > 1000000) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (
      !record(value) ||
      ![1, 2].includes(Number(value.version)) ||
      !record(value.settings) ||
      !record(value.results) ||
      !record(value.statistics)
    )
      return null;
    const legacy = value.version === 1;
    if (value.version !== 1 && value.version !== 2) return null;
    const settings = value.settings;
    if (
      !LANGUAGES.includes(settings.language as Language) ||
      (settings.singleStep !== undefined &&
        typeof settings.singleStep !== "boolean") ||
      !finite(settings.music, 0, 1) ||
      !finite(settings.effects, 0, 1) ||
      !finite(settings.animationSpeed, 60, 350) ||
      !finite(settings.fontSize, 0.85, 1.3) ||
      !(
        legacy ? ["both", "dpad", "swipe"] : ["both", "joystick", "swipe"]
      ).includes(String(settings.controls)) ||
      ["muted", "vibration", "reducedEffects"].some(
        (key) => typeof settings[key] !== "boolean",
      )
    )
      return null;
    if (
      !Array.isArray(value.unlocked) ||
      !value.unlocked.includes(1) ||
      value.unlocked.some((id) => !count(id) || id < 1 || id > 1000000) ||
      !count(value.lastLevel) ||
      !value.unlocked.includes(value.lastLevel)
    )
      return null;
    const results: Progress["results"] = {};
    for (const [id, result] of Object.entries(value.results)) {
      if (
        !/^\d+$/.test(id) ||
        Number(id) < 1 ||
        Number(id) > 1000000 ||
        !record(result) ||
        !count(result.stars) ||
        result.stars < 1 ||
        result.stars > 3
      )
        return null;
      if (legacy) {
        if (!count(result.bestMoves) || result.bestMoves < 1) return null;
        results[Number(id)] = {
          stars: result.stars,
          bestSteps: null,
          previousBestMoves: result.bestMoves,
        };
      } else {
        if (
          result.bestSteps !== null &&
          (!count(result.bestSteps) || result.bestSteps < 1)
        )
          return null;
        if (
          result.previousCampaignSteps !== undefined &&
          (!count(result.previousCampaignSteps) ||
            result.previousCampaignSteps < 1)
        )
          return null;
        if (
          result.previousBestMoves !== undefined &&
          (!count(result.previousBestMoves) || result.previousBestMoves < 1)
        )
          return null;
        results[Number(id)] = {
          stars: result.stars,
          bestSteps:
            value.campaign === 3 ? (result.bestSteps as number | null) : null,
          ...(value.campaign !== 3 && result.bestSteps !== null
            ? { previousCampaignSteps: result.bestSteps as number }
            : result.previousCampaignSteps !== undefined
              ? {
                  previousCampaignSteps: result.previousCampaignSteps as number,
                }
              : {}),
          ...(result.previousBestMoves !== undefined
            ? { previousBestMoves: result.previousBestMoves as number }
            : {}),
        };
      }
    }
    const statistics = value.statistics;
    if (
      ["attempts", "wins", legacy ? "moves" : "steps"].some(
        (key) => !count(statistics[key]),
      )
    )
      return null;
    if (
      !legacy &&
      statistics.previousMoves !== undefined &&
      !count(statistics.previousMoves)
    )
      return null;
    return {
      version: 2,
      campaign: 3,
      settings: {
        ...settings,
        singleStep: settings.singleStep ?? false,
        controls: settings.controls === "dpad" ? "joystick" : settings.controls,
      } as unknown as Settings,
      results,
      unlocked: value.unlocked as number[],
      lastLevel: value.lastLevel,
      statistics: {
        attempts: statistics.attempts as number,
        wins: statistics.wins as number,
        steps: legacy ? 0 : (statistics.steps as number),
        ...(legacy
          ? { previousMoves: statistics.moves as number }
          : statistics.previousMoves !== undefined
            ? { previousMoves: statistics.previousMoves as number }
            : {}),
      },
    };
  } catch {
    return null;
  }
}

export function loadProgress(
  storage: StoragePort,
  language: string,
): { progress: Progress; recovered: boolean } {
  try {
    const current = storage.getItem(SAVE_KEY);
    const decoded = decodeProgress(current);
    if (decoded) return { progress: decoded, recovered: false };
    const backup = decodeProgress(storage.getItem(BACKUP_KEY));
    return {
      progress: backup ?? defaultProgress(language),
      recovered: Boolean(current),
    };
  } catch {
    return { progress: defaultProgress(language), recovered: true };
  }
}

export function saveProgress(
  storage: StoragePort,
  progress: Progress,
): boolean {
  try {
    const current = storage.getItem(SAVE_KEY);
    if (decodeProgress(current)) storage.setItem(BACKUP_KEY, current!);
    storage.setItem(SAVE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function completeLevel(
  progress: Progress,
  level: Level,
  steps: number,
): Progress {
  const next = structuredClone(progress);
  const previous = next.results[level.id];
  next.results[level.id] = {
    ...previous,
    stars: Math.max(previous?.stars ?? 0, stars(level, steps)),
    bestSteps: Math.min(previous?.bestSteps ?? Infinity, steps),
  };
  if (level.nextLevel !== null && !next.unlocked.includes(level.nextLevel))
    next.unlocked.push(level.nextLevel);
  next.lastLevel = level.nextLevel ?? level.id;
  next.statistics.wins++;
  return next;
}

export const totalStars = (progress: Progress) =>
  Object.values(progress.results).reduce(
    (sum, result) => sum + result.stars,
    0,
  );
