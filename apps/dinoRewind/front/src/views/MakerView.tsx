import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useGame } from "../context/GameContext";
import { WORLDS } from "../game/catalog";
import type { Mission, Platform, Surface } from "../game/types";
import { createMissionDraft, loadMissionDrafts, saveMissionDraft, type MissionDraft } from "../models/missionMaker";
import { GameIcon } from "../components/GameIcon";

const surfaces: Surface[] = ["rock", "sand", "wood", "mud", "ice", "hot"];
const platformKinds: Platform["kind"][] = ["solid", "oneWay", "moving", "crumble"];

function updateMission(mission: Mission, change: Partial<Mission>): Mission {
  return { ...mission, ...change };
}

export function MakerView() {
  const game = useGame();
  const { t } = useTranslation();
  const initialMissionId = game.makerDraftMission?.id ?? game.nextMission.id;
  const [missionId, setMissionId] = useState(initialMissionId);
  const [draft, setDraft] = useState<MissionDraft | null>(() => game.makerDraftMission
    ? { missionId: initialMissionId, mission: game.makerDraftMission, updatedAt: Date.now() }
    : createMissionDraft(initialMissionId));
  const [checkpointX, setCheckpointX] = useState(1000);
  const [checkpointY, setCheckpointY] = useState(228);
  const [platformX, setPlatformX] = useState(1000);
  const [platformY, setPlatformY] = useState(200);
  const [platformWidth, setPlatformWidth] = useState(120);
  const [platformHeight, setPlatformHeight] = useState(12);
  const [platformKind, setPlatformKind] = useState<Platform["kind"]>("oneWay");
  const [surface, setSurface] = useState<Surface>("rock");
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [checkpointError, setCheckpointError] = useState(false);

  useEffect(() => {
    const liveDraft = game.makerDraftMission?.id === missionId
      ? { missionId, mission: game.makerDraftMission, updatedAt: Date.now() }
      : null;
    const stored = liveDraft ?? loadMissionDrafts().find((entry) => entry.missionId === missionId);
    setDraft(stored ?? createMissionDraft(missionId));
    setSaved(Boolean(stored));
    setSaveError(false);
    setCheckpointError(false);
  }, [game.makerDraftMission, missionId]);

  if (!draft) return null;
  const mission = draft.mission;
  const minimumWidth = Math.max(
    1500,
    mission.goal.x + 50,
    ...mission.platforms.map((platform) => platform.x + platform.w + 50),
    ...mission.enemies.map((enemy) => enemy.x + 50),
    ...mission.hazards.map((hazard) => hazard.x + hazard.w + 50),
    ...mission.waters.map((water) => water.x + water.w + 50),
    ...mission.airPockets.map((pocket) => pocket.x + pocket.w + 50),
    ...mission.switches.map((switchItem) => switchItem.x + switchItem.w + 50),
    ...mission.mechanisms.map((mechanism) => mechanism.x + mechanism.w + 50),
    ...mission.checkpoints.map((point) => point.x + 50),
    ...mission.collectibles.map((item) => item.x + 50),
    ...(mission.movables ?? []).map((item) => item.x + item.w + 50),
    ...(mission.breakables ?? []).map((item) => item.x + item.w + 50),
    ...(mission.boss ? [mission.boss.arenaEnd + 50] : []),
  );
  const update = (change: Partial<Mission>) => {
    setDraft({ ...draft, mission: updateMission(mission, change), updatedAt: Date.now() });
    setSaved(false);
  };
  const save = () => {
    const next = { ...draft, updatedAt: Date.now() };
    const success = saveMissionDraft(next);
    setSaveError(!success);
    setSaved(success);
    if (success) setDraft(next);
  };
  const addCheckpoint = () => {
    if (!Number.isFinite(checkpointX) || !Number.isFinite(checkpointY)) {
      setCheckpointError(true);
      return;
    }
    const point = { x: Math.max(40, Math.min(mission.width - 40, Math.round(checkpointX))), y: Math.max(24, Math.min(240, Math.round(checkpointY))) };
    const supported = mission.platforms.some((platform) => (platform.kind === "solid" || platform.kind === "oneWay")
      && point.x >= platform.x + 9 && point.x <= platform.x + platform.w - 9
      && Math.abs(platform.y - 12 - point.y) <= 1);
    if (!supported || mission.checkpoints.some((entry) => Math.abs(entry.x - point.x) < 48)) {
      setCheckpointError(true);
      return;
    }
    setCheckpointError(false);
    update({ checkpoints: [...mission.checkpoints, point].sort((a, b) => a.x - b.x) });
  };
  const addPlatform = () => {
    if (![platformX, platformY, platformWidth, platformHeight].every(Number.isFinite)
      || platformX < 0 || platformX + platformWidth > mission.width || platformWidth < 40 || platformWidth > 500
      || platformY < 30 || platformY + platformHeight > 270 || platformHeight < 8 || platformHeight > 40) return;
    const platform: Platform = {
      id: `maker-${Date.now()}-${mission.platforms.length}`,
      x: Math.round(platformX),
      y: Math.round(platformY),
      w: Math.round(platformWidth),
      h: Math.round(platformHeight),
      kind: platformKind,
      surface,
      ...(platformKind === "moving" ? { motion: { axis: "x" as const, distance: 30, period: 4, phase: 0 } } : {}),
      ...(platformKind === "crumble" ? { delay: 1.1 } : {}),
    };
    update({ platforms: [...mission.platforms, platform] });
  };
  const exportDraft = () => {
    const blob = new Blob([JSON.stringify(draft.mission, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `dino-rewind-mission-${String(missionId).padStart(2, "0")}.json`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return <div className="maker-view">
    <p className="muted">{t("maker.intro")}</p>
    <label className="setting-row" htmlFor="maker-mission"><span>{t("maker.epoch")}</span><select id="maker-mission" value={missionId} onChange={(event) => setMissionId(Number(event.target.value))}>{WORLDS.map((world) => <option key={world.id} value={world.id}>{String(world.id).padStart(2, "0")} · {t(world.nameKey)}</option>)}</select></label>
    <label className="setting-row range-row" htmlFor="maker-duration"><span>{t("maker.duration")}<output>{mission.timeLimit} {t("maker.seconds")}</output></span><input id="maker-duration" type="range" min="300" max="420" step="30" value={mission.timeLimit} onChange={(event) => update({ timeLimit: Number(event.target.value), timeCap: Math.max(mission.timeCap, Number(event.target.value)) })} /></label>
    <label className="setting-row range-row" htmlFor="maker-width"><span>{t("maker.length")}<output>{mission.width} {t("maker.pixels")}</output></span><input id="maker-width" type="range" min={minimumWidth} max="50000" step="250" value={mission.width} onChange={(event) => { const width = Number(event.target.value); update({ width, goal: { ...mission.goal, x: width - 65 } }); }} /></label>
    <section className="maker-section">
      <h3>{t("maker.checkpoints")}</h3>
      <div className="maker-coordinate-row"><label>{t("maker.x")}<input type="number" min="40" max={mission.width - 40} value={checkpointX} onChange={(event) => setCheckpointX(Number(event.target.value))} /></label><label>{t("maker.y")}<input type="number" min="24" max="240" value={checkpointY} onChange={(event) => setCheckpointY(Number(event.target.value))} /></label><button className="button button-secondary" onClick={addCheckpoint}><GameIcon name="add" />{t("maker.addCheckpoint")}</button></div>
      {checkpointError && <p className="error-message" role="alert">{t("maker.checkpointError")}</p>}
      <ol className="maker-checkpoint-list">{mission.checkpoints.map((point, index) => <li key={`${point.x}-${index}`}><span>{index + 1}. {Math.round(point.x)}, {Math.round(point.y)}</span><button className="icon-button" disabled={mission.checkpoints.length <= 2} aria-label={t("maker.removeCheckpoint", { number: index + 1 })} onClick={() => update({ checkpoints: mission.checkpoints.filter((_, itemIndex) => itemIndex !== index) })}><GameIcon name="delete_outline" /></button></li>)}</ol>
    </section>
    <section className="maker-section">
      <h3>{t("maker.platforms")}</h3>
      <div className="maker-platform-grid">
        <label>{t("maker.x")}<input type="number" min="0" max={mission.width} value={platformX} onChange={(event) => setPlatformX(Number(event.target.value))} /></label>
        <label>{t("maker.y")}<input type="number" min="30" max="258" value={platformY} onChange={(event) => setPlatformY(Number(event.target.value))} /></label>
        <label>{t("maker.width")}<input type="number" min="40" max="500" value={platformWidth} onChange={(event) => setPlatformWidth(Number(event.target.value))} /></label>
        <label>{t("maker.height")}<input type="number" min="8" max="40" value={platformHeight} onChange={(event) => setPlatformHeight(Number(event.target.value))} /></label>
        <label>{t("maker.kind")}<select value={platformKind} onChange={(event) => setPlatformKind(event.target.value as Platform["kind"])}>{platformKinds.map((kind) => <option key={kind} value={kind}>{t(`maker.platformKinds.${kind}`)}</option>)}</select></label>
        <label>{t("maker.surface")}<select value={surface} onChange={(event) => setSurface(event.target.value as Surface)}>{surfaces.map((value) => <option key={value} value={value}>{t(`maker.surfaces.${value}`)}</option>)}</select></label>
      </div>
      <button className="button button-secondary" onClick={addPlatform}><GameIcon name="add" />{t("maker.addPlatform")}</button>
      <ul className="maker-checkpoint-list">{mission.platforms.map((platform, index) => <li key={platform.id}><span>{Math.round(platform.x)} · {Math.round(platform.y)} · {platform.w} × {platform.h}</span><button className="icon-button" aria-label={t("maker.removePlatform", { number: index + 1 })} onClick={() => update({ platforms: mission.platforms.filter((entry) => entry.id !== platform.id) })}><GameIcon name="delete_outline" /></button></li>)}</ul>
    </section>
    {saveError && <p className="error-message" role="alert">{t("maker.saveError")}</p>}
    {saved && <p className="success-message" role="status">{t("maker.saved")}</p>}
    <div className="maker-actions"><button className="button button-primary" onClick={save}><GameIcon name="save" />{t("maker.save")}</button><button className="button button-secondary" onClick={exportDraft}><GameIcon name="download" />{t("maker.export")}</button><button className="button button-secondary" onClick={() => game.testMakerMission(mission)}><GameIcon name="play_arrow" />{t("maker.test")}</button></div>
  </div>;
}
