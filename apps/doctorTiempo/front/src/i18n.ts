import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { detectDeviceLocale } from "./services/locale";
import de from "./i18n/de.json";
import en from "./i18n/en.json";
import es from "./i18n/es.json";
import fr from "./i18n/fr.json";
import hi from "./i18n/hi.json";
import it from "./i18n/it.json";
import ja from "./i18n/ja.json";
import pt from "./i18n/pt.json";
import zh from "./i18n/zh.json";

void i18n.use(initReactI18next).init({
  resources: {
    de: { translation: de },
    en: { translation: en },
    es: { translation: es },
    fr: { translation: fr },
    hi: { translation: hi },
    it: { translation: it },
    ja: { translation: ja },
    pt: { translation: pt },
    zh: { translation: zh },
  },
  lng: detectDeviceLocale(),
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export default i18n;
