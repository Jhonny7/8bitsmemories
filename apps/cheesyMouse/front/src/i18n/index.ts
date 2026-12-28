import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./en.json";
import es from "./es.json";
import pt from "./pt.json";
import de from "./de.json";
import ja from "./ja.json";
import zh from "./zh.json";
import hi from "./hi.json";

i18n.use(initReactI18next).init({
  resources: Object.fromEntries(
    Object.entries({ en, es, pt, de, ja, zh, hi }).map(
      ([language, translation]) => [language, { translation }],
    ),
  ),
  lng: navigator.language.split("-")[0],
  supportedLngs: ["en", "es", "pt", "de", "ja", "zh", "hi"],
  fallbackLng: "en",
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
