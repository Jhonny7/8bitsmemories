import { createContext, useContext, useMemo, useState, type PropsWithChildren } from "react";
import i18n from "../i18n";
import { loadPreferences, savePreferences, applyFontScale } from "../services/preferences";
import type { FontScale, Language, Preferences } from "../models/preferences";

interface AppContextValue {
  preferences: Preferences;
  setLanguage: (language: Language) => Promise<void>;
  setFontScale: (fontScale: FontScale) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: PropsWithChildren) {
  const [preferences, setPreferences] = useState(loadPreferences);

  const value = useMemo<AppContextValue>(() => ({
    preferences,
    async setLanguage(language) {
      await i18n.changeLanguage(language);
      document.documentElement.lang = language;
      const updated = { ...preferences, language };
      savePreferences(updated);
      setPreferences(updated);
    },
    setFontScale(fontScale) {
      applyFontScale(fontScale);
      const updated = { ...preferences, fontScale };
      savePreferences(updated);
      setPreferences(updated);
    },
  }), [preferences]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error("AppProvider is required");
  return context;
}
