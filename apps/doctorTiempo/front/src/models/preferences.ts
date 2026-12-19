export const supportedLanguages = ["es", "en", "pt", "de", "ja", "zh", "hi"] as const;

export type Language = (typeof supportedLanguages)[number];
export type FontScale = "small" | "medium" | "large";

export interface Preferences {
  language: Language;
  fontScale: FontScale;
}
