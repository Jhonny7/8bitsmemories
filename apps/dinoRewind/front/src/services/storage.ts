import { defaultPreferences, validateAccount, validatePreferences, validateProgress, type SavedProfile } from "../models/profile";
import { mergeProgress } from "../game/catalog";
import { createTemporalCycle, validateTemporalCycle } from "../models/temporalCycle";

const KEY = "dino-rewind.profile.v1";
const INTRO_VIDEO_HIDDEN_KEY = "dino-rewind.intro-video-hidden.v1";
const HIDDEN_STORIES_KEY = "dino-rewind.hidden-stories.v1";

export function hasHiddenStory(storyId: string): boolean {
  try {
    const value = JSON.parse(localStorage.getItem(HIDDEN_STORIES_KEY) || "[]");
    return Array.isArray(value) && value.includes(storyId);
  } catch {
    return false;
  }
}

export function hideStory(storyId: string): void {
  try {
    const value = JSON.parse(localStorage.getItem(HIDDEN_STORIES_KEY) || "[]");
    const hidden = Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
    if (!hidden.includes(storyId)) hidden.push(storyId);
    localStorage.setItem(HIDDEN_STORIES_KEY, JSON.stringify(hidden));
  } catch {
    return;
  }
}

export function hasHiddenIntroVideo(): boolean {
  try {
    return localStorage.getItem(INTRO_VIDEO_HIDDEN_KEY) === "true";
  } catch {
    return false;
  }
}

export function hideIntroVideo(): void {
  try {
    localStorage.setItem(INTRO_VIDEO_HIDDEN_KEY, "true");
  } catch {
    return;
  }
}

export function loadProfile(): SavedProfile {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || "null");
    if (value?.version === 1) return {
      version: 1,
      progress: mergeProgress({}, validateProgress(value.progress)),
      preferences: validatePreferences(value.preferences),
      account: validateAccount(value.account),
      temporalCycle: validateTemporalCycle(value.temporalCycle)
    };
  } catch {
    return { version: 1, progress: {}, preferences: defaultPreferences(), account: null, temporalCycle: createTemporalCycle() };
  }
  return { version: 1, progress: {}, preferences: defaultPreferences(), account: null, temporalCycle: createTemporalCycle() };
}

export function saveProfile(profile: SavedProfile): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}
