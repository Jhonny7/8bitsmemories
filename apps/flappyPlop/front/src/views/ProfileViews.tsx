import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { LANGUAGES, type Language } from "../models/domain";
import { useGame } from "../context/GameContext";
import { GameIcon } from "../components/GameIcon";
import { PixelBird } from "../components/PixelBird";
import { getPrivacyOptionsRequired, showPrivacyOptions } from "../services/ads";

export function PreferencesView() {
  const game = useGame();
  const { t } = useTranslation();
  const preferences = game.preferences;
  const [privacyOptionsRequired, setPrivacyOptionsRequired] = useState(false);
  const [privacyOptionsBusy, setPrivacyOptionsBusy] = useState(false);
  const [privacyOptionsError, setPrivacyOptionsError] = useState(false);

  useEffect(() => {
    if (!game.nativePlatform) return;
    let active = true;
    void getPrivacyOptionsRequired()
      .then((required) => { if (active) setPrivacyOptionsRequired(required); })
      .catch(() => { if (active) setPrivacyOptionsError(true); });
    return () => { active = false; };
  }, [game.nativePlatform]);

  return <div className="preference-fields">
    <label className="field"><span>{t("settings.language")}</span><select value={preferences.language} onChange={(event) => game.changePreferences({ language: event.target.value as Language })}>{LANGUAGES.map((language) => <option key={language} value={language}>{t(`languages.${language}`)}</option>)}</select></label>
    <label className="field"><span>{t("settings.fontSize")}</span><select value={preferences.fontSize} onChange={(event) => game.changePreferences({ fontSize: Number(event.target.value) })}><option value={1}>{t("settings.normal")}</option><option value={1.15}>{t("settings.large")}</option><option value={1.3}>{t("settings.larger")}</option></select></label>
    <label className="field volume-field"><span>{t("settings.effects")}<strong>{t("common.percent", { value: Math.round(preferences.soundVolume * 100) })}</strong></span><input type="range" min={0} max={1} step={0.05} value={preferences.soundVolume} onChange={(event) => game.changePreferences({ soundVolume: Number(event.target.value) })} /></label>
    <label className="field volume-field"><span>{t("settings.music")}<strong>{t("common.percent", { value: Math.round(preferences.musicVolume * 100) })}</strong></span><input type="range" min={0} max={1} step={0.05} value={preferences.musicVolume} onChange={(event) => game.changePreferences({ musicVolume: Number(event.target.value) })} /></label>
    <label className="toggle-field"><span>{t("settings.vibration")}</span><input type="checkbox" checked={preferences.vibration} onChange={(event) => game.changePreferences({ vibration: event.target.checked })} /><span>{t(preferences.vibration ? "settings.on" : "settings.off")}</span></label>
    {privacyOptionsRequired && <button className="button button-secondary" disabled={privacyOptionsBusy} onClick={() => {
      setPrivacyOptionsBusy(true);
      setPrivacyOptionsError(false);
      void showPrivacyOptions()
        .then(setPrivacyOptionsRequired)
        .catch(() => setPrivacyOptionsError(true))
        .finally(() => setPrivacyOptionsBusy(false));
    }}>{t(privacyOptionsBusy ? "common.loading" : "settings.privacyOptions")}</button>}
    {privacyOptionsError && <p className="field-hint message-error" role="alert">{t("errors.ADS_CONSENT_REQUIRED")}</p>}
    <p className="field-hint">{t("settings.saved")}</p><p className="field-hint">{t("settings.audioHint")}</p>
  </div>;
}

export function ProfileView() {
  const game = useGame();
  const { t } = useTranslation();
  const profile = game.profile;
  return <>
    <div className="passport-header"><PixelBird id={game.selectedBird} large /><div><h3>{profile?.alias || game.session?.player.alias || game.session?.player.username || t("auth.alias")}</h3><span>{t("common.level", { level: profile?.level || 1 })}</span></div></div>
    {!game.session ? <>
      <p className="drawer-intro">{t("auth.description")}</p>
      <form className="alias-form" onSubmit={(event) => { event.preventDefault(); void game.register(); }}>
        <label className="field"><span>{t("auth.alias")}</span><input value={game.aliasDraft} onChange={(event) => game.setAliasDraft(event.target.value)} maxLength={20} autoComplete="nickname" placeholder={t("auth.placeholder")} aria-describedby="alias-status" /></label>
        <p id="alias-status" className={`alias-status alias-${game.aliasStatus}`} aria-live="polite">{t(`auth.${game.aliasStatus}`)}</p>
        <p className="field-hint">{t("auth.rule")}</p>
        <button type="submit" className="button button-primary" disabled={game.busy || game.aliasStatus !== "available"}>{t(game.busy ? "common.loading" : "auth.create")}</button>
      </form>
      <p className="field-hint">{t("auth.privacy")}</p>
      <details className="restore-section"><summary>{t("auth.restore")}</summary><label className="field"><span>{t("auth.token")}</span><textarea autoComplete="off" spellCheck={false} value={game.restoreToken} onChange={(event) => game.setRestoreToken(event.target.value)} /></label><button className="button button-secondary" disabled={game.busy || !game.restoreToken.trim()} onClick={() => void game.restore()}>{t("auth.restoreAction")}</button></details>
    </> : <>
      {!profile ? <button className="button button-secondary" onClick={game.retryProfile} disabled={game.busy}><GameIcon name="sync" />{t("common.retry")}</button> : <div className="profile-stat-grid">{([
        ["rating", profile.rating], ["wins", profile.wins], ["losses", profile.losses], ["draws", profile.draws], ["matches", profile.matchesPlayed], ["hits", profile.totalHits], ["best", profile.bestScore], ["combo", profile.bestCombo], ["xp", profile.experience]
      ] as const).map(([key, value]) => <div key={key}><strong>{value}</strong><span>{t(`stats.${key}`)}</span></div>)}</div>}
      <div className="backup-section"><button className="button button-secondary" onClick={game.backup}><GameIcon name={game.nativePlatform ? "content_copy" : "download"} />{t(game.nativePlatform ? "profile.backupCopy" : "profile.backup")}</button><p className="field-hint">{t("profile.backupHint")}</p></div>
    </>}
    <div className="section-divider" />
    <PreferencesView />
    {game.session && <button className="button button-danger" onClick={() => game.openSheet("delete")}><GameIcon name="delete_forever" />{t("profile.delete")}</button>}
  </>;
}

export function DeleteView() {
  const game = useGame();
  const { t } = useTranslation();
  return <><p className="drawer-intro">{t("profile.deleteWarning")}</p><div className="sheet-actions"><button className="button button-secondary" disabled={game.busy} onClick={game.closeSheet}>{t("common.cancel")}</button><button className="button button-danger" disabled={game.busy} onClick={() => void game.deleteAccount()}>{t(game.busy ? "common.loading" : "profile.delete")}</button></div></>;
}
