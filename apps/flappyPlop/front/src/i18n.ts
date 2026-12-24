import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import es from "./i18n/es.json";
import en from "./i18n/en.json";
import pt from "./i18n/pt.json";
import de from "./i18n/de.json";
import ja from "./i18n/ja.json";
import zh from "./i18n/zh.json";
import hi from "./i18n/hi.json";
import { loadPreferences } from "./services/storage";

void i18n.use(initReactI18next).init({
  resources: { es: { translation: es }, en: { translation: en }, pt: { translation: pt }, de: { translation: de }, ja: { translation: ja }, zh: { translation: zh }, hi: { translation: hi } },
  lng: loadPreferences().language,
  fallbackLng: "en",
  keySeparator: false,
  interpolation: { escapeValue: false }
});

export default i18n;
