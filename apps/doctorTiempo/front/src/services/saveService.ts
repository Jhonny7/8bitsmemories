import { Preferences } from "@capacitor/preferences";
import { allArtifacts, worldPackVersion, worlds } from "../data/worlds";
import {
  supportedLocales,
  type ArtifactState,
  type FontScale,
  type HapticsMode,
  type Locale,
  type SaveState,
} from "../models/game";
import { detectDeviceLocale } from "./locale";

const storageKey = "ocho-bits-memories.save.v1";
const backupKey = "ocho-bits-memories.save.v1.backup";
const hapticsModes: HapticsMode[] = ["off", "low", "normal"];
const fontScales: FontScale[] = ["small", "medium", "large"];
const artifactStates: ArtifactState[] = ["undiscovered", "tracked", "quest_active", "recovered"];

export function createDefaultSave(locale: Locale = detectDeviceLocale()): SaveState {
  const artifactsState: Record<string, ArtifactState> = {};
  for (const artifact of allArtifacts) {
    artifactsState[artifact.id] = "undiscovered";
  }

  const packVersions: Record<string, number> = {};
  for (const world of worlds) {
    packVersions[String(world.id)] = worldPackVersion;
  }

  return {
    version: 1,
    prologueCompleted: false,
    activeWorld: 1,
    activeMission: 1,
    checkpoints: {},
    artifactsState,
    anomalyAlbumEntries: [],
    completedMissions: [],
    closedWorlds: [],
    packVersions,
    hapticsMode: "normal",
    locale,
    fontScale: "medium",
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeSave(value: unknown): SaveState {
  const fallback = createDefaultSave();
  if (!isRecord(value)) return fallback;

  const locale = supportedLocales.includes(value.locale as Locale) ? (value.locale as Locale) : fallback.locale;
  const hapticsMode = hapticsModes.includes(value.hapticsMode as HapticsMode)
    ? (value.hapticsMode as HapticsMode)
    : fallback.hapticsMode;
  const fontScale = fontScales.includes(value.fontScale as FontScale)
    ? (value.fontScale as FontScale)
    : fallback.fontScale;

  const artifactsState: Record<string, ArtifactState> = { ...fallback.artifactsState };
  if (isRecord(value.artifactsState)) {
    for (const artifact of allArtifacts) {
      const candidate = value.artifactsState[artifact.id];
      if (artifactStates.includes(candidate as ArtifactState)) {
        artifactsState[artifact.id] = candidate as ArtifactState;
      }
    }
  }

  const anomalyAlbumEntries = Array.isArray(value.anomalyAlbumEntries)
    ? value.anomalyAlbumEntries.filter((entry): entry is string => typeof entry === "string")
    : [];

  const completedMissions = Array.isArray(value.completedMissions)
    ? value.completedMissions.filter((entry): entry is string => typeof entry === "string")
    : [];

  const closedWorlds = Array.isArray(value.closedWorlds)
    ? value.closedWorlds.filter((entry): entry is number => typeof entry === "number")
    : [];

  const checkpoints: Record<string, number> = {};
  if (isRecord(value.checkpoints)) {
    for (const [key, checkpoint] of Object.entries(value.checkpoints)) {
      if (typeof checkpoint === "number" && Number.isFinite(checkpoint)) {
        checkpoints[key] = checkpoint;
      }
    }
  }

  const packVersions: Record<string, number> = { ...fallback.packVersions };
  if (isRecord(value.packVersions)) {
    for (const [key, version] of Object.entries(value.packVersions)) {
      if (typeof version === "number" && Number.isFinite(version)) {
        packVersions[key] = version;
      }
    }
  }

  const activeWorld = typeof value.activeWorld === "number" && value.activeWorld >= 1 && value.activeWorld <= 5
    ? value.activeWorld
    : fallback.activeWorld;
  const activeMission = typeof value.activeMission === "number" && value.activeMission >= 1 && value.activeMission <= 4
    ? value.activeMission
    : fallback.activeMission;

  return {
    version: 1,
    prologueCompleted: Boolean(value.prologueCompleted),
    activeWorld,
    activeMission,
    checkpoints,
    artifactsState,
    anomalyAlbumEntries,
    completedMissions,
    closedWorlds,
    packVersions,
    hapticsMode,
    locale,
    fontScale,
  };
}

async function readStoredValue(key: string): Promise<string | null> {
  try {
    const result = await Preferences.get({ key });
    if (result.value) return result.value;
  } catch {
    return null;
  }
  return null;
}

function readLocalStorageValue(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parseStoredSave(raw: string | null): SaveState | null {
  if (!raw) return null;
  try {
    return normalizeSave(JSON.parse(raw));
  } catch {
    return null;
  }
}

export async function loadSave(): Promise<SaveState> {
  const primary = parseStoredSave(await readStoredValue(storageKey));
  if (primary) return primary;

  const backup = parseStoredSave(readLocalStorageValue(backupKey));
  if (backup) return backup;

  return createDefaultSave();
}

async function persistSave(save: SaveState): Promise<void> {
  const serialized = JSON.stringify(save);
  try {
    localStorage.setItem(backupKey, serialized);
  } catch {
    void 0;
  }
  try {
    await Preferences.set({ key: storageKey, value: serialized });
  } catch {
    return;
  }
}

let pendingWrite: Promise<void> = Promise.resolve();

export function saveState(save: SaveState): Promise<void> {
  pendingWrite = pendingWrite.then(() => persistSave(save)).catch(() => undefined);
  return pendingWrite;
}

export async function resetSave(locale: Locale = detectDeviceLocale()): Promise<SaveState> {
  const fresh = createDefaultSave(locale);
  await saveState(fresh);
  return fresh;
}

export function setArtifactState(save: SaveState, artifactId: string, state: ArtifactState): SaveState {
  const artifactsState = { ...save.artifactsState, [artifactId]: state };
  const anomalyAlbumEntries = state === "recovered" && !save.anomalyAlbumEntries.includes(artifactId)
    ? [...save.anomalyAlbumEntries, artifactId]
    : save.anomalyAlbumEntries;
  return { ...save, artifactsState, anomalyAlbumEntries };
}

export function markMissionCompleted(save: SaveState, worldId: number, missionNumber: number): SaveState {
  const id = `${worldId}-${missionNumber}`;
  const completedMissions = save.completedMissions.includes(id)
    ? save.completedMissions
    : [...save.completedMissions, id];
  const nextMission = Math.min(4, missionNumber + 1);
  const nextWorld = missionNumber === 4 ? Math.min(5, worldId + 1) : worldId;
  const nextActiveMission = missionNumber === 4 ? 1 : nextMission;
  return {
    ...save,
    completedMissions,
    activeWorld: nextWorld,
    activeMission: nextActiveMission,
  };
}
