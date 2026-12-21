import { supportedLocales, type Locale } from "../models/game";

export function detectDeviceLocale(): Locale {
  if (typeof navigator === "undefined") return "en";
  const candidates = navigator.languages?.length ? navigator.languages : [navigator.language];

  for (const candidate of candidates) {
    if (!candidate) continue;
    const normalized = candidate.toLowerCase();
    const base = normalized.split("-")[0];
    const exact = supportedLocales.find((locale) => locale === normalized);
    if (exact) return exact;
    const partial = supportedLocales.find((locale) => locale === base);
    if (partial) return partial;
  }

  return "en";
}

export function applyDocumentLocale(locale: Locale): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = locale;
}
