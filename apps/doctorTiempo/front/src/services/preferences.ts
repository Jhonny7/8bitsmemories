import { supportedLanguages, type FontScale, type Language, type Preferences } from "../models/preferences";

const storageKey = "doctor-tiempo.preferences.v1";
const fontScales: FontScale[] = ["small", "medium", "large"];

function detectLanguage(): Language {
  const browserLanguages = navigator.languages?.length ? navigator.languages : [navigator.language];

  for (const browserLanguage of browserLanguages) {
    const language = browserLanguage.toLowerCase().split("-")[0];
    if (supportedLanguages.includes(language as Language)) return language as Language;
  }

  return "en";
}

export function loadPreferences(): Preferences {
  const fallback: Preferences = { language: detectLanguage(), fontScale: "medium" };

  try {
    const stored = localStorage.getItem(storageKey);
    if (!stored) return fallback;

    const parsed: unknown = JSON.parse(stored);
    if (!parsed || typeof parsed !== "object") return fallback;

    const candidate = parsed as Partial<Preferences>;
    return {
      language: supportedLanguages.includes(candidate.language as Language) ? candidate.language as Language : fallback.language,
      fontScale: fontScales.includes(candidate.fontScale as FontScale) ? candidate.fontScale as FontScale : fallback.fontScale,
    };
  } catch {
    return fallback;
  }
}

export function savePreferences(preferences: Preferences): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(preferences));
  } catch {
    return;
  }
}

export function applyFontScale(fontScale: FontScale): void {
  const scale = { small: "0.9", medium: "1", large: "1.15" }[fontScale];
  document.documentElement.style.setProperty("--font-scale", scale);
}
