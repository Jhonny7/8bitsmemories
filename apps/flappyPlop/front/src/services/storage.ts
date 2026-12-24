import { LANGUAGES, type Language, type Preferences, type Session } from "../models/domain";

const PREFIX = "flappy-plop-";

function read(key: string): string | null {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export function save(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadPreferences(): Preferences {
  const candidate = navigator.language.split("-")[0] as Language;
  const defaults: Preferences = {
    language: LANGUAGES.includes(candidate) ? candidate : "en",
    fontSize: 1,
    soundVolume: 0.75,
    musicVolume: 0.35,
    vibration: true
  };
  try {
    const raw = JSON.parse(read("preferences") || "null") as Partial<Preferences> | null;
    if (!raw) return defaults;
    return {
      language: LANGUAGES.includes(raw.language as Language) ? raw.language as Language : defaults.language,
      fontSize: [0.9, 1, 1.15, 1.3].includes(raw.fontSize ?? 0) ? raw.fontSize! : 1,
      soundVolume: typeof raw.soundVolume === "number" ? Math.max(0, Math.min(1, raw.soundVolume)) : defaults.soundVolume,
      musicVolume: typeof raw.musicVolume === "number" ? Math.max(0, Math.min(1, raw.musicVolume)) : defaults.musicVolume,
      vibration: typeof raw.vibration === "boolean" ? raw.vibration : true
    };
  } catch {
    return defaults;
  }
}

export function loadSession(): Session | null {
  try {
    const value = JSON.parse(read("session") || "null") as Session | null;
    return value?.token && value.player?.id ? value : null;
  } catch {
    return null;
  }
}

export function anonymousUuid(): string {
  const existing = read("uuid");
  try {
    const parsed = existing ? JSON.parse(existing) as unknown : null;
    if (typeof parsed === "string" && /^[a-f0-9-]{36}$/i.test(parsed)) return parsed;
  } catch {
    save("uuid", null);
  }
  const uuid = crypto.randomUUID();
  save("uuid", uuid);
  return uuid;
}

export type RecoveryCredential = { uuid: string; alias: string };

export function loadCredential(): RecoveryCredential | null {
  try {
    const value = JSON.parse(read("credential") || "null") as RecoveryCredential | null;
    return value && /^[a-f0-9-]{36}$/i.test(value.uuid) && /^[A-Za-z0-9_.-]{3,20}$/.test(value.alias) ? value : null;
  } catch {
    return null;
  }
}

export function saveCredential(credential: RecoveryCredential): boolean {
  return save("uuid", credential.uuid) && save("credential", credential);
}

export function clearSession(): void {
  try {
    localStorage.removeItem(PREFIX + "session");
    localStorage.removeItem(PREFIX + "uuid");
    localStorage.removeItem(PREFIX + "credential");
  } catch {
    return;
  }
}
