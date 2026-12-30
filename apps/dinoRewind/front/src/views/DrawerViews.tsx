import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useGame } from "../context/GameContext";
import { isUnlocked, MISSIONS, WORLDS, missionById, progressForMission } from "../game/catalog";
import { LANGUAGES, type Language } from "../models/profile";
import type { Difficulty } from "../game/types";
import { GameIcon } from "../components/GameIcon";

const CAMPAIGN_ACTS = [
  { id: 1, worlds: [1, 2, 3, 4] },
  { id: 2, worlds: [5, 6, 7, 8] },
  { id: 3, worlds: [9, 10, 11, 12] },
  { id: 4, worlds: [13, 14, 15, 16] },
] as const;

export function CampaignView() {
  const game = useGame();
  const { t } = useTranslation();
  const difficulty = game.profile.preferences.difficulty;
  return <div className="campaign-view">
    <p className="muted">{t("campaign.subtitle")}</p>
    <DifficultySelector />
    {CAMPAIGN_ACTS.map((act) => <section className="campaign-act" key={act.id}>
      <header className="act-header"><span className="chapter-badge">{act.id}</span><div><h2>{t(`campaign.acts.${act.id}.title`)}</h2><p className="muted">{t(`campaign.acts.${act.id}.subtitle`)}</p></div></header>
      {act.worlds.map((worldId) => {
        const world = WORLDS.find((entry) => entry.id === worldId);
        if (!world) return null;
        return <section className="world-section" key={world.id} style={{ "--world-accent": world.palette.accent } as React.CSSProperties}>
          <header><span className="chapter-badge">{String(world.id).padStart(2, "0")}</span><div><h3>{t(world.nameKey)}</h3><p>{t(world.eraKey)}<span className="dot-separator">·</span>{t(world.ageKey)}</p></div></header>
          <p className="world-story">{t(`story.w${world.id}`)}</p>
          <div className="mission-grid">{MISSIONS.filter((mission) => mission.world === world.id).map((mission) => {
            const record = progressForMission(game.profile.progress, mission.id)?.[difficulty];
            const unlocked = isUnlocked(game.profile.progress, mission.id, difficulty);
            const current = game.nextMission.id === mission.id;
            return <button key={mission.id} disabled={!unlocked} aria-label={t("campaign.play", { number: mission.id })} onClick={() => game.start(mission.id)} className={`mission-tile ${current ? "mission-current" : ""} ${record?.stars ? "mission-complete" : ""}`}>
              <span className="mission-number">{String(mission.id).padStart(2, "0")}{!unlocked ? <GameIcon name="lock" /> : mission.boss ? <GameIcon name="local_fire_department" /> : <GameIcon name="arrow_forward" />}</span>
              <strong>{t(mission.nameKey)}</strong>
              <span className="mission-objective">{t(mission.objectiveKey)}</span>
              <span className="mission-bottom"><span className="stars" aria-label={`${record?.stars || 0} / 3`}>{[1, 2, 3].map((star) => <span key={star} className={(record?.stars || 0) >= star ? "earned" : ""}><GameIcon name="star" /></span>)}</span><span>{!unlocked ? t("campaign.locked") : current ? t("campaign.current") : record?.stars ? t("campaign.complete") : ""}</span></span>
              {record && <span className="mission-extras"><small className="fossil-count"><GameIcon name="pets" />{record.fossils.length} / {mission.collectibles.filter((item) => item.kind === "fossil").length}</small><small className="mission-best"><GameIcon name="timer" />{t("campaign.best", { seconds: Math.ceil(record.bestRemainingMs / 1000) })}</small></span>}
            </button>;
          })}</div>
        </section>;
      })}
    </section>)}
    <div className="replay-row"><button className="button button-secondary" onClick={() => game.start(1)}><GameIcon name="replay" />{t("campaign.new")}</button><small className="muted">{t("campaign.keeps")}</small></div>
  </div>;
}

export function MuseumView() {
  const { profile } = useGame();
  const { t } = useTranslation();
  return <div>
    <p className="muted">{t("museum.subtitle")}</p>
    <p className="field-note">{t("museum.note")}</p>
    <div className="museum-grid">{WORLDS.map((world) => {
      const discovered = MISSIONS.filter((mission) => mission.world === world.id).some((mission) => Object.values(progressForMission(profile.progress, mission.id) || {}).some((record) => record && record.stars > 0));
      return <article className={`specimen-card ${!discovered ? "undiscovered" : ""}`} key={world.id}>
        <div className="specimen-art" style={{ "--world-accent": world.palette.accent } as React.CSSProperties}><span className="specimen-ring" /><GameIcon name={discovered ? "pets" : "lock"} /><span className="specimen-id">{String(world.id).padStart(2, "0")}</span></div>
        <p className="eyebrow">{t(world.nameKey)} · {t(world.ageKey)}</p>
        <h3>{discovered && world.boss ? t(`species.${world.boss}`) : t(discovered ? "museum.noGuardian" : "campaign.locked")}</h3>
        {discovered && world.boss ? <dl className="specimen-data">
          <div><dt>{t("museum.speciesLabel")}</dt><dd>{t(`species.${world.boss}`)}</dd></div>
          <div><dt>{t("museum.locationLabel")}</dt><dd>{t(`museum.location.${world.id}`)}</dd></div>
          <div><dt>{t("museum.dietLabel")}</dt><dd>{t(`museum.diet.${world.id}`)}</dd></div>
          <div><dt>{t("museum.traitsLabel")}</dt><dd>{t(`museum.traits.${world.id}`)}</dd></div>
        </dl> : <p>{t(discovered ? "museum.noGuardianDescription" : "museum.locked")}</p>}
        {discovered && world.boss && <p className="museum-fact">{t(`museum.facts.${world.id}`)}</p>}
      </article>;
    })}</div>
  </div>;
}

export function DifficultySelector() {
  const game = useGame();
  const { t } = useTranslation();
  return <fieldset className="difficulty-selector"><legend>{t("settings.difficulty")}</legend><div className="segmented-control">{(["adventure", "classic", "expert"] as Difficulty[]).map((difficulty) => <button key={difficulty} aria-pressed={game.profile.preferences.difficulty === difficulty} className={game.profile.preferences.difficulty === difficulty ? "selected" : ""} onClick={() => game.preferences({ difficulty })}>{t(`settings.${difficulty}`)}</button>)}</div></fieldset>;
}

export function SettingsView() {
  const { profile, preferences, openSheet } = useGame();
  const { t } = useTranslation();
  return <div className="settings-view"><label className="setting-row" htmlFor="language"><span><GameIcon name="language" />{t("settings.language")}</span><select id="language" value={profile.preferences.language} onChange={(event) => preferences({ language: event.target.value as Language })}>{LANGUAGES.map((language) => <option value={language} key={language}>{t(`languages.${language}`)}</option>)}</select></label>
    {([{ key: "fontSize", text: "settings.font", min: 0.8, max: 1.4, step: 0.1, icon: "text_fields" }, { key: "buttonScale", text: "settings.controls", min: 0.8, max: 1.4, step: 0.1, icon: "sports_esports" }, { key: "music", text: "settings.music", min: 0, max: 1, step: 0.05, icon: "music_note" }, { key: "effects", text: "settings.effects", min: 0, max: 1, step: 0.05, icon: "volume_up" }] as const).map((setting) => <label className="setting-row range-row" key={setting.key} htmlFor={setting.key}><span><GameIcon name={setting.icon} />{t(setting.text)}<output>{Math.round(profile.preferences[setting.key] * 100)}%</output></span><input id={setting.key} type="range" min={setting.min} max={setting.max} step={setting.step} value={profile.preferences[setting.key]} onChange={(event) => preferences({ [setting.key]: Number(event.target.value) })} /></label>)}
    <label className="setting-row" htmlFor="vibration"><span><GameIcon name="vibration" />{t("settings.vibration")}</span><input type="checkbox" id="vibration" checked={profile.preferences.vibration} onChange={(event) => preferences({ vibration: event.target.checked })} /></label>
    <DifficultySelector /><p className="muted compact-note">{t("settings.difficultyNote")}</p><button className="button button-secondary full-width" onClick={() => openSheet("maker")}><GameIcon name="build" />{t("maker.open")}</button>
  </div>;
}

export function ProfileView() {
  const game = useGame();
  const { t } = useTranslation();
  const [alias, setAlias] = useState("");
  const [token, setToken] = useState("");
  return <div className="profile-view"><div className="profile-identity"><div className="profile-avatar"><GameIcon name="person" /></div><div><h3>{game.profile.account?.alias || t("app.guest")}</h3><p>{t(`sync.${game.sync}`)}</p></div></div>
    {game.message && <p role="status" className={game.message.startsWith("error") ? "error-message" : "success-message"}>{t(game.message)}</p>}
    <p className="muted">{t(game.profile.account ? "profile.backupNote" : "profile.intro")}</p>
    {game.profile.account ? <button className="button button-secondary full-width" onClick={game.backup}><GameIcon name="download" />{t("profile.backup")}</button> : <>
      <form className="account-form" onSubmit={(event) => { event.preventDefault(); game.register(alias); }}><label htmlFor="alias">{t("profile.alias")}</label><input id="alias" name="alias" value={alias} onChange={(event) => setAlias(event.target.value)} maxLength={20} autoComplete="nickname" aria-describedby="alias-hint" disabled={game.busy} /><small id="alias-hint" className="muted">{t("profile.aliasHint")}</small><button className="button button-primary" disabled={game.busy || !alias.trim()}>{t(game.busy ? "profile.busy" : "profile.create")}</button></form>
      <details className="recovery-section"><summary>{t("profile.restore")}</summary><p className="muted compact-note">{t("profile.backupNote")}</p><form className="account-form" onSubmit={(event) => { event.preventDefault(); game.restore(token); }}><label htmlFor="recovery-token">{t("profile.token")}</label><input id="recovery-token" type="password" autoComplete="off" value={token} onChange={(event) => setToken(event.target.value)} maxLength={64} disabled={game.busy} /><button className="button button-secondary" disabled={game.busy || !token.trim()}>{t(game.busy ? "profile.busy" : "profile.restore")}</button></form></details>
    </>}
    <div className="profile-preferences"><SettingsView /></div>
    <button className="button button-danger full-width" onClick={() => game.openSheet("delete")} disabled={game.busy}><GameIcon name="delete_outline" />{t(game.profile.account ? "profile.delete" : "profile.clear")}</button>
  </div>;
}

export function HelpView() {
  const { t } = useTranslation();
  return <div className="help-view"><div className="help-story"><GameIcon name="history" /><p>{t("help.story")}</p></div><p>{t("help.rules")}</p><p>{t("help.combat")}</p><p>{t("help.assist")}</p><p>{t("help.boss")}</p><div className="keyboard-help"><GameIcon name="keyboard" /><p>{t("help.keys")}</p></div><small className="muted">{t("help.ads")}</small></div>;
}

export function PauseView() {
  const game = useGame();
  const { t } = useTranslation();
  return <div className="pause-view"><div className="pause-emblem"><GameIcon name="pause" /></div><p className="muted">{t(game.mission.nameKey)}</p><button className="button button-primary full-width" onClick={game.closeSheet}><GameIcon name="play_arrow" />{t("game.resume")}</button><button className="button button-secondary full-width" onClick={() => game.start(game.mission.id)}><GameIcon name="replay" />{t("game.restart")}</button><button className="text-button full-width" onClick={game.menu}>{t("game.quit")}<GameIcon name="arrow_forward" /></button></div>;
}

export function ResultView() {
  const game = useGame();
  const { t } = useTranslation();
  const result = game.result;
  if (!result) return null;
  const next = missionById(result.missionId + 1);
  const record = progressForMission(game.profile.progress, result.missionId)?.[result.difficulty];
  const cycleExpired = !game.makerTest && game.temporalCycle.remaining <= 0;
  const canRetryCheckpoint = !result.won && Boolean(game.snapshot?.checkpoint) && (game.snapshot?.remaining ?? 0) > 0 && !cycleExpired;
  return <div className="result-view">
    <div className={`result-emblem ${result.won ? "victory" : ""}`}><GameIcon name={result.won ? "emoji_events" : "hourglass_empty"} /></div>
    <p className="eyebrow">{t("campaign.mission", { number: result.missionId })}</p>
    <h3>{t(game.mission.nameKey)}</h3>
    {result.won && result.missionId === 16 && <div className="ending-note"><p>{t("result.ending")}</p>{game.metrics.perfectCores >= 13 && game.metrics.fossils >= 48 && <p>{t("result.secret")}</p>}</div>}
    <div className="result-stars">{[1, 2, 3].map((star) => <span key={star} className={result.stars >= star ? "earned" : ""}><GameIcon name="star" /></span>)}</div>
    {result.reason && <p>{t(`result.reason.${result.reason}`)}</p>}
    <div className="result-stats"><div><GameIcon name="timer" /><strong>{Math.ceil(result.remainingMs / 1000)}</strong><span>{t("game.time")}</span></div><div><GameIcon name="pets" /><strong>{result.fossils.length}</strong><span>{t("menu.fossils")}</span></div></div>
    {result.won && record && <p className="result-best"><GameIcon name="military_tech" />{t("result.best", { seconds: Math.ceil(record.bestRemainingMs / 1000) })}</p>}
    <p className="muted compact-note">{t("result.record")}</p>
    {canRetryCheckpoint && <button className="button button-primary full-width" onClick={game.checkpoint}><GameIcon name="restore" />{t("result.checkpoint")}</button>}
    {result.won && next && !game.makerTest && !cycleExpired && <button className="button button-primary full-width" onClick={() => game.start(next.id)}>{t("result.next")}<GameIcon name="arrow_forward" /></button>}
    {cycleExpired && <button className="button button-primary full-width" onClick={game.rewindCycle}><GameIcon name="history" />{t("cycle.rewind")}</button>}
    {game.makerTest ? <button className="button button-secondary full-width" onClick={game.returnToMaker}><GameIcon name="build" />{t("maker.return")}</button> : !cycleExpired && <button className={`button ${result.won ? "button-secondary" : "button-primary"} full-width`} onClick={() => game.start(game.mission.id)}><GameIcon name="replay" />{t("game.restart")}</button>}
    <button className="text-button full-width" onClick={game.menu}>{t("game.quit")}</button>
  </div>;
}

export function DeleteView() {
  const game = useGame();
  const { t } = useTranslation();
  return <div className="delete-view"><div className="danger-emblem"><GameIcon name="delete_forever" /></div><p>{t(game.profile.account ? "profile.deleteConfirm" : "profile.clearConfirm")}</p>{game.message && <p className="error-message" role="alert">{t(game.message)}</p>}<button className="button button-danger full-width" disabled={game.busy} onClick={() => void game.deleteAccount()}>{t(game.busy ? "profile.busy" : "app.confirm")}</button><button className="button button-secondary full-width" disabled={game.busy} onClick={() => game.openSheet("profile")}>{t("app.cancel")}</button></div>;
}
