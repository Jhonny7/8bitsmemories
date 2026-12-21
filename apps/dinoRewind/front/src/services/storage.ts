import { defaultPreferences, validateAccount, validatePreferences, validateProgress, type SavedProfile } from "../models/profile";
import { mergeProgress } from "../game/catalog";

const KEY = "dino-rewind.profile.v1";

export function loadProfile(): SavedProfile {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || "null");
    if (value?.version === 1) return {
      version: 1,
      progress: mergeProgress({}, validateProgress(value.progress)),
      preferences: validatePreferences(value.preferences),
      account: validateAccount(value.account)
    };
  } catch {
    return { version: 1, progress: {}, preferences: defaultPreferences(), account: null };
  }
  return { version: 1, progress: {}, preferences: defaultPreferences(), account: null };
}

export function saveProfile(profile: SavedProfile): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}
