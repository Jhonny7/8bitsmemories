import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  SwipeableDrawer,
  type SelectChangeEvent,
} from "@mui/material";
import { useAppContext } from "../context/AppContext";
import { supportedLocales, type FontScale, type HapticsMode, type Locale } from "../models/game";

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
}

type RemovalState = "idle" | "confirming" | "loading" | "error" | "success";

export function SettingsDrawer({ open, onClose }: SettingsDrawerProps) {
  const { t } = useTranslation();
  const { save, setLocale, setHapticsMode, setFontScale } = useAppContext();
  const [removalState, setRemovalState] = useState<RemovalState>("idle");

  if (!save) return null;

  const closeDrawer = () => {
    if (removalState !== "loading") setRemovalState("idle");
    onClose();
  };

  const confirmRemoval = () => {
    setRemovalState("loading");
    window.setTimeout(() => setRemovalState("error"), 300);
  };

  return (
    <SwipeableDrawer
      anchor="bottom"
      open={open}
      onClose={closeDrawer}
      onOpen={() => undefined}
      PaperProps={{ className: "app-drawer" }}
    >
      <div className="drawer-handle" aria-hidden="true" />
      <section className="drawer-panel" aria-labelledby="settings-title">
        <h2 id="settings-title">{t("settings.title")}</h2>

        <FormControl fullWidth margin="normal">
          <InputLabel id="language-label">{t("settings.language")}</InputLabel>
          <Select
            labelId="language-label"
            value={save.locale}
            label={t("settings.language")}
            onChange={(event: SelectChangeEvent) => {
              void setLocale(event.target.value as Locale);
            }}
          >
            {supportedLocales.map((locale) => (
              <MenuItem key={locale} value={locale}>{t(`languages.${locale}`)}</MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl fullWidth margin="normal">
          <InputLabel id="haptics-label">{t("settings.haptics.label")}</InputLabel>
          <Select
            labelId="haptics-label"
            value={save.hapticsMode}
            label={t("settings.haptics.label")}
            onChange={(event: SelectChangeEvent) => {
              void setHapticsMode(event.target.value as HapticsMode);
            }}
          >
            <MenuItem value="off">{t("settings.haptics.mode.off")}</MenuItem>
            <MenuItem value="low">{t("settings.haptics.mode.low")}</MenuItem>
            <MenuItem value="normal">{t("settings.haptics.mode.normal")}</MenuItem>
          </Select>
        </FormControl>
        <p className="drawer-note">{t("settings.haptics.battery")}</p>

        <FormControl fullWidth margin="normal">
          <InputLabel id="font-scale-label">{t("settings.fontSize")}</InputLabel>
          <Select
            labelId="font-scale-label"
            value={save.fontScale}
            label={t("settings.fontSize")}
            onChange={(event: SelectChangeEvent) => {
              void setFontScale(event.target.value as FontScale);
            }}
          >
            <MenuItem value="small">{t("settings.fontSmall")}</MenuItem>
            <MenuItem value="medium">{t("settings.fontMedium")}</MenuItem>
            <MenuItem value="large">{t("settings.fontLarge")}</MenuItem>
          </Select>
        </FormControl>

        <div className="drawer-section">
          {removalState === "confirming" || removalState === "loading" ? (
            <div className="drawer-confirmation">
              <p>{t(removalState === "loading" ? "settings.deleteLoading" : "settings.deleteConfirm")}</p>
              <div className="drawer-actions">
                <Button
                  onClick={() => setRemovalState("idle")}
                  disabled={removalState === "loading"}
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  color="error"
                  variant="contained"
                  onClick={confirmRemoval}
                  disabled={removalState === "loading"}
                >
                  {t(removalState === "loading" ? "settings.deleteLoading" : "settings.deleteAccount")}
                </Button>
              </div>
            </div>
          ) : (
            <>
              {removalState === "error" && (
                <p className="drawer-result" role="alert">{t("settings.deleteUnavailable")}</p>
              )}
              {removalState === "success" && (
                <p className="drawer-result" role="status">{t("settings.deleteSuccess")}</p>
              )}
              <Button color="error" onClick={() => setRemovalState("confirming")}>
                {t("settings.deleteAccount")}
              </Button>
            </>
          )}
        </div>

        <Button variant="outlined" fullWidth onClick={closeDrawer}>
          {t("settings.close")}
        </Button>
      </section>
    </SwipeableDrawer>
  );
}
