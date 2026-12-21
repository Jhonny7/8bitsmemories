import { MISSIONS, validateMissionCatalog } from "../game/catalog";
import type { Mission } from "../game/types";

const STORAGE_KEY = "dino-rewind.maker-drafts.v1";

export type MissionDraft = {
  missionId: number;
  mission: Mission;
  updatedAt: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeDraft(value: unknown): MissionDraft | null {
  if (!isRecord(value) || !Number.isInteger(value.missionId) || Number(value.missionId) < 1 || Number(value.missionId) > MISSIONS.length
    || !isRecord(value.mission) || !Number.isFinite(value.updatedAt)) return null;
  const missionId = Number(value.missionId);
  const mission = value.mission as unknown as Mission;
  const candidate = [...MISSIONS];
  candidate[missionId - 1] = mission;
  if (validateMissionCatalog(candidate).length) return null;
  return { missionId, mission, updatedAt: Number(value.updatedAt) };
}

export function loadMissionDrafts(): MissionDraft[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.map(normalizeDraft).filter((draft): draft is MissionDraft => draft !== null);
  } catch {
    return [];
  }
}

export function saveMissionDraft(draft: MissionDraft): boolean {
  const valid = normalizeDraft(draft);
  if (!valid) return false;
  try {
    const drafts = loadMissionDrafts().filter((entry) => entry.missionId !== valid.missionId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...drafts, valid].sort((a, b) => a.missionId - b.missionId)));
    return true;
  } catch {
    return false;
  }
}

export function createMissionDraft(missionId: number): MissionDraft | null {
  const mission = MISSIONS.find((entry) => entry.id === missionId);
  if (!mission) return null;
  return { missionId, mission: structuredClone(mission), updatedAt: Date.now() };
}
