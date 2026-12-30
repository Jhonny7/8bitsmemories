import type { CampaignProgress, Difficulty } from "../game/types";
import type { TemporalCycle } from "./temporalCycle";

export const LANGUAGES = ["es", "en", "pt", "de", "ja", "zh", "hi"] as const;
export type Language = typeof LANGUAGES[number];
export type Preferences = {
  language: Language;
  fontSize: number;
  buttonScale: number;
  music: number;
  effects: number;
  vibration: boolean;
  difficulty: Difficulty;
};
export type Account = { id: string; alias: string; token: string };
export type SavedProfile = { version: 1; progress: CampaignProgress; preferences: Preferences; account: Account | null; temporalCycle: TemporalCycle };
export type Screen = "boot" | "introVideo" | "introVideoTransition" | "title" | "menu" | "playing";
export type Sheet = "missions" | "museum" | "settings" | "profile" | "help" | "pause" | "result" | "delete" | "maker" | "story" | null;
export type SyncState = "local" | "syncing" | "synced" | "offline";

export function detectLanguage(): Language {
  const candidate = typeof navigator === "undefined" ? "en" : navigator.language.split("-")[0];
  return LANGUAGES.includes(candidate as Language) ? candidate as Language : "en";
}

export const defaultPreferences = (): Preferences => ({
  language: detectLanguage(),
  fontSize: 1,
  buttonScale: 1,
  music: 0.35,
  effects: 0.65,
  vibration: true,
  difficulty: "classic"
});

export function validateProgress(input: unknown): CampaignProgress {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const result: CampaignProgress = {};
  for (const [id, record] of Object.entries(input)) {
    if (!/^(?:[1-9]|[1-9][0-9]|100|10[1-9]|11[0-6])$/.test(id) || !record || typeof record !== "object") continue;
    for (const difficulty of ["adventure", "classic", "expert"] as const) {
      const value = (record as Record<string, unknown>)[difficulty];
      if (!value || typeof value !== "object") continue;
      const data = value as Record<string, unknown>;
      if (!Number.isInteger(data.stars) || Number(data.stars) < 0 || Number(data.stars) > 3) continue;
      if (typeof data.bestRemainingMs !== "number" || !Number.isFinite(data.bestRemainingMs) || data.bestRemainingMs < 0) continue;
      if (!Array.isArray(data.fossils) || !data.fossils.every((item) => typeof item === "string" && item.length <= 80)) continue;
      result[id] ??= {};
      result[id][difficulty] = {
        stars: Number(data.stars),
        bestRemainingMs: Math.min(Math.round(data.bestRemainingMs), 3600000),
        fossils: [...new Set(data.fossils as string[])].filter((id) => ["f1", "f2", "f3"].includes(id)).sort(),
        core: data.core === true
      };
    }
  }
  return result;
}

export function validateAccount(input: unknown): Account | null {
  if (!input || typeof input !== "object") return null;
  const data = input as Record<string, unknown>;
  if (typeof data.id !== "string" || typeof data.alias !== "string" || typeof data.token !== "string") return null;
  if (!/^[A-Za-z0-9_.-]{3,20}$/.test(data.alias) || !/^[a-f0-9]{64}$/.test(data.token)) return null;
  return { id: data.id, alias: data.alias, token: data.token };
}

export function validatePreferences(input: unknown): Preferences {
  const defaults = defaultPreferences();
  if (!input || typeof input !== "object") return defaults;
  const value = input as Record<string, unknown>;
  for (const key of ["fontSize", "buttonScale", "music", "effects"] as const) {
    const number = value[key];
    if (typeof number === "number" && Number.isFinite(number)) {
      defaults[key] = Math.max(key === "fontSize" || key === "buttonScale" ? 0.8 : 0, Math.min(key === "fontSize" || key === "buttonScale" ? 1.4 : 1, number));
    }
  }
  if (LANGUAGES.includes(value.language as Language)) defaults.language = value.language as Language;
  if (["adventure", "classic", "expert"].includes(String(value.difficulty))) defaults.difficulty = value.difficulty as Difficulty;
  if (typeof value.vibration === "boolean") defaults.vibration = value.vibration;
  return defaults;
}
