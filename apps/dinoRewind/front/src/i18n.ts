import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { loadProfile } from "./services/storage";

const ui = import.meta.glob<{ default: Record<string, unknown> }>("./i18n/*.json", { eager: true });
const campaign = import.meta.glob<{ default: Record<string, unknown> }>("./game/locales/*.json", { eager: true });
const resources = Object.fromEntries(["es", "en", "pt", "de", "ja", "zh", "hi"].map((language) => [language, {
  translation: { ...ui[`./i18n/${language}.json`]?.default, ...campaign[`./game/locales/${language}.json`]?.default }
}]));

void i18n.use(initReactI18next).init({
  resources,
  lng: loadProfile().preferences.language,
  fallbackLng: "en",
  interpolation: { escapeValue: false },
  returnNull: false
});

export default i18n;
