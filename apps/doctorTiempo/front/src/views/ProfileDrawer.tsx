import { useState } from "react";
import { Button, FormControl, InputLabel, MenuItem, Select, SwipeableDrawer, type SelectChangeEvent } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useAppContext } from "../context/AppContext";
import { supportedLanguages, type FontScale, type Language } from "../models/preferences";

type RemovalState = "idle" | "confirming" | "loading" | "error" | "success";

interface ProfileDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileDrawer({ open, onClose }: ProfileDrawerProps) {
  const { t } = useTranslation();
  const { preferences, setLanguage, setFontScale } = useAppContext();
  const [removalState, setRemovalState] = useState<RemovalState>("idle");

  function closeDrawer() {
    if (removalState !== "loading") setRemovalState("idle");
    onClose();
  }

  async function changeLanguage(event: SelectChangeEvent) {
    await setLanguage(event.target.value as Language);
  }

  function changeFontScale(event: SelectChangeEvent) {
    setFontScale(event.target.value as FontScale);
  }

  function confirmAccountRemoval() {
    setRemovalState("loading");
    window.setTimeout(() => setRemovalState("error"), 300);
  }

  return (
    <SwipeableDrawer
      anchor="bottom"
      open={open}
      onClose={closeDrawer}
      onOpen={() => undefined}
      PaperProps={{ className: "profile-drawer" }}
    >
      <div className="drawer-handle" aria-hidden="true" />
      <section className="profile-panel" aria-labelledby="profile-title">
        <h2 id="profile-title">{t("profile.title")}</h2>
        {removalState === "confirming" || removalState === "loading" ? (
          <div className="profile-confirmation">
            <p>{t(removalState === "loading" ? "profile.deleteLoading" : "profile.deleteConfirm")}</p>
            <div className="profile-actions">
              <Button onClick={() => setRemovalState("idle")} disabled={removalState === "loading"}>{t("common.cancel")}</Button>
              <Button color="error" variant="contained" onClick={confirmAccountRemoval} disabled={removalState === "loading"}>
                {t(removalState === "loading" ? "profile.deleteLoading" : "profile.deleteAccount")}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <FormControl fullWidth margin="normal">
              <InputLabel id="language-label">{t("profile.language")}</InputLabel>
              <Select labelId="language-label" value={preferences.language} label={t("profile.language")} onChange={changeLanguage}>
                {supportedLanguages.map((language) => (
                  <MenuItem key={language} value={language}>{t(`languages.${language}`)}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth margin="normal">
              <InputLabel id="font-scale-label">{t("profile.fontSize")}</InputLabel>
              <Select labelId="font-scale-label" value={preferences.fontScale} label={t("profile.fontSize")} onChange={changeFontScale}>
                <MenuItem value="small">{t("profile.fontSmall")}</MenuItem>
                <MenuItem value="medium">{t("profile.fontMedium")}</MenuItem>
                <MenuItem value="large">{t("profile.fontLarge")}</MenuItem>
              </Select>
            </FormControl>
            {removalState === "error" && <p className="profile-result" role="alert">{t("profile.deleteUnavailable")}</p>}
            {removalState === "success" && <p className="profile-result" role="status">{t("profile.deleteSuccess")}</p>}
            <Button color="error" onClick={() => setRemovalState("confirming")}>
              {t("profile.deleteAccount")}
            </Button>
          </>
        )}
      </section>
    </SwipeableDrawer>
  );
}
