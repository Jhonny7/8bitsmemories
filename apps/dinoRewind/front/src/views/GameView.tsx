import { useTranslation } from "react-i18next";
import { useGame } from "../context/GameContext";
import { GameIcon } from "../components/GameIcon";
import { TouchControls } from "../components/TouchControls";
import { formatCycleTime } from "../models/temporalCycle";

export function GameView() {
  const game = useGame();
  const { t } = useTranslation();
  const state = game.snapshot;
  const powers = game.mission.powers ?? [game.mission.power];
  const currentPower = state?.power ?? game.mission.power;
  const globalRemaining = state?.globalRemaining ?? game.temporalCycle.remaining;
  return <main className="playing-screen" aria-label={t(game.mission.nameKey)}>
    {game.makerTest && <div className="maker-test-tools"><span>{t("maker.testMode")}</span><button onClick={() => game.addMakerCheckpoint()}><GameIcon name="add_location_alt" />{t("maker.checkpointHere")}</button><button onClick={() => game.jumpMakerCheckpoint()}><GameIcon name="skip_next" />{t("maker.nextCheckpoint")}</button><button onClick={game.returnToMaker}><GameIcon name="build" />{t("maker.return")}</button></div>}
    <header className="game-hud">
      <div className="hud-mission"><span className="hud-mission-number">{String(game.mission.id).padStart(2, "0")}</span><div><span>{t("campaign.mission", { number: game.mission.id })}</span><strong>{t(game.mission.nameKey)}</strong></div></div>
      <div className="hud-health" aria-label={`${t("game.health")}: ${state?.player.health ?? state?.player.maxHealth ?? 3} / ${state?.player.maxHealth ?? 3}`}><GameIcon name="favorite" /><strong>{state?.player.health ?? 3}</strong></div>
      <div className={`hud-timer ${state && state.remaining < 20 ? "urgent" : ""}`} aria-label={t("game.time")}><GameIcon name="timer" /><strong>{Math.ceil(state?.remaining ?? game.mission.timeLimit)}</strong></div>
      <div className="hud-fossils" aria-label={t("menu.fossils")}><GameIcon name="pets" /><strong>{state?.fossils || 0}</strong></div>
      <button className="icon-button hud-pause" aria-label={t("game.pause")} onClick={game.pause}><GameIcon name="pause" /></button>
    </header>
    {!game.makerTest && <div className={`game-cycle-clock ${globalRemaining < 300 ? "urgent" : ""}`} aria-label={t("cycle.remaining", { time: formatCycleTime(globalRemaining) })}><GameIcon name="hourglass_bottom" /><span>{t("cycle.title")}</span><strong>{formatCycleTime(globalRemaining)}</strong></div>}
    {state?.boss?.active && state.boss.health > 0 && <div className="boss-bar" role="meter" aria-label={t("game.boss", { name: t(`species.${state.boss.kind}`) })} aria-valuemin={0} aria-valuemax={state.boss.maxHealth} aria-valuenow={state.boss.health}><span>{t(`species.${state.boss.kind}`)}</span><div><span style={{ width: `${state.boss.health / state.boss.maxHealth * 100}%` }} /></div></div>}
    {state?.boss?.active && state.boss.health > 0 && <div className={`boss-roar-hint ${state.boss.vulnerable ? "opening" : ""}`} role="status"><GameIcon name="volume_up" /><span>{t(state.boss.vulnerable ? "game.bossOpening" : `game.bossHints.${state.boss.encounter}`)}</span></div>}
    <div className="game-objective"><span />{t(game.mission.objectiveKey)}</div>
    {state?.attachedVine && <div className="game-climb-hint" role="status">{t("game.climbHint")}</div>}
    <div className="game-meters">
      <div className="energy-meter" aria-label={t("game.energy")}><GameIcon name="bolt" /><div><span style={{ width: `${Math.max(0, Math.min(100, (state?.energy || 0) * 100))}%` }} /></div></div>
      {powers.length > 1 && <div className="power-selector" role="group" aria-label={t("game.selectPower")}><span>{t("game.power")}</span>{powers.map((power) => <button key={power} type="button" aria-pressed={currentPower === power} className={currentPower === power ? "selected" : ""} onClick={() => game.selectPower(power)}>{t(`game.powers.${power}`)}</button>)}</div>}
      <div className="power-current" aria-label={t("game.power")}><GameIcon name="auto_awesome" /><span>{t(`game.powers.${currentPower}`)}</span></div>
      {state?.player.swimming && <div className="water-status">
        <div className="oxygen-meter" role="meter" aria-label={t("game.oxygen")} aria-valuemin={0} aria-valuemax={state.maxOxygen} aria-valuenow={Math.min(state.maxOxygen, Math.ceil(state.oxygen))}><GameIcon name="air" /><div><span style={{ width: `${state.oxygen / state.maxOxygen * 100}%` }} /></div></div>
        {state.oxygen < state.maxOxygen / 3 && <span className="oxygen-warning" role="status">{t("game.breathe")}</span>}
      </div>}
    </div>
    {!game.sheet && <TouchControls />}
  </main>;
}
