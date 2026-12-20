import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import i18n from "../i18n";
import type { FontScale, HapticsMode, Locale, SaveState } from "../models/game";
import { gameBridge } from "../services/gameBridge";
import { setHapticsMode as applyHapticsMode } from "../services/hapticsService";
import { applyDocumentLocale } from "../services/locale";
import { applyFontScale } from "../services/preferences";
import { loadSave, resetSave, saveState } from "../services/saveService";

interface AppContextValue {
  save: SaveState | null;
  setLocale: (locale: Locale) => Promise<void>;
  setHapticsMode: (mode: HapticsMode) => Promise<void>;
  setFontScale: (fontScale: FontScale) => Promise<void>;
  resetProgress: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: PropsWithChildren) {
  const [save, setSave] = useState<SaveState | null>(null);

  useEffect(() => {
    let active = true;
    void loadSave().then(async (loaded) => {
      if (!active) return;
      setSave(loaded);
      applyHapticsMode(loaded.hapticsMode);
      applyFontScale(loaded.fontScale);
      applyDocumentLocale(loaded.locale);
      if (i18n.language !== loaded.locale) {
        await i18n.changeLanguage(loaded.locale);
      }
      document.title = i18n.t("app.title");
    });

    const unsubscribe = gameBridge.on("saveUpdated", (updated) => {
      if (!active) return;
      setSave(updated);
      applyHapticsMode(updated.hapticsMode);
      applyFontScale(updated.fontScale);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const persist = useCallback(async (updated: SaveState): Promise<void> => {
    setSave(updated);
    await saveState(updated);
    gameBridge.emit("saveUpdated", updated);
  }, []);

  const value = useMemo<AppContextValue>(() => ({
    save,
    async setLocale(locale) {
      await i18n.changeLanguage(locale);
      applyDocumentLocale(locale);
      document.title = i18n.t("app.title");
      if (save) {
        await persist({ ...save, locale });
      }
      gameBridge.emit("localeChanged", locale);
    },
    async setHapticsMode(mode) {
      applyHapticsMode(mode);
      if (save) {
        await persist({ ...save, hapticsMode: mode });
      }
    },
    async setFontScale(fontScale) {
      applyFontScale(fontScale);
      if (save) {
        await persist({ ...save, fontScale });
      }
    },
    async resetProgress() {
      const fresh = await resetSave(save?.locale);
      setSave(fresh);
      gameBridge.emit("saveUpdated", fresh);
    },
  }), [save, persist]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error("AppProvider is required");
  return context;
}
