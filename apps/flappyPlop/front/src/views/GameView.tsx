import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { useGame } from "../context/GameContext";
import { GameIcon } from "../components/GameIcon";
import { PixelBird } from "../components/PixelBird";

export function GameView() {
  const game = useGame();
  const { t } = useTranslation();
  const player = game.localPlayer;
  const rival = game.rivalPlayer;
  const energy = player?.energy ?? 0;
  const capacity = player?.stats.capacity ?? 1;
  const charges = Math.floor(energy / 100);
  const active = game.state?.phase === "playing" && !game.sheet && !game.paused;
  const seconds = Math.ceil((game.state?.remainingMs ?? 60000) / 1000);
  const countdown = Math.ceil(-(game.state?.timeMs ?? 0) / 1000);
  const joystickDirection = useRef(0);
  const updateJoystick = (value: number) => {
    const direction = Math.abs(value) >= 0.15 ? Math.sign(value) : 0;
    if (direction && direction !== joystickDirection.current) game.vibrateControl();
    joystickDirection.current = direction;
    game.input("move", value);
  };

  return <main className="game-screen" aria-label={t(game.mode === "practice" ? "game.campaign" : "game.online")}>
    <div className="canvas-host" ref={game.attachCanvas} />
    <div className="game-hud">
      <div className="score-card local-score"><PixelBird id={player?.birdId || game.selectedBird} /><div><span>{player?.alias || t("common.you")}</span><strong>{player?.hits ?? 0}</strong></div></div>
      <div className={`match-timer ${seconds <= 5 ? "timer-urgent" : ""}`}><small>{t(game.mode === "practice" ? "game.campaign" : "game.online")}</small><strong>{seconds}</strong></div>
      {rival ? <div className="score-card rival-score"><div><span>{rival.alias}</span><strong>{rival.hits}</strong></div><PixelBird id={rival.birdId} /></div> : <button className="icon-button pause-button" onClick={game.pause} aria-label={t("game.pause")}><GameIcon name="pause" /></button>}
      {rival && <button className="icon-button pause-button" onClick={game.pause} aria-label={t("game.pause")}><GameIcon name="pause" /></button>}
    </div>
    {game.state?.phase === "countdown" && <div className="countdown" aria-live="assertive"><strong key={countdown}>{countdown > 0 ? t("game.countdown", { value: countdown }) : t("game.go")}</strong></div>}
    {game.mode === "online" && !game.connection && <p className="connection-banner" role="status">{t("game.reconnecting")}</p>}
    {game.state?.phase === "finished" && game.mode === "online" && !game.result && <p className="result-waiting" role="status">{t("game.waitingResult")}</p>}
    <div className="digestive-hud">
      <div className="meter-caption"><span>{t("game.digest")}</span><strong>{charges}<small> / {capacity}</small></strong></div>
      <div className={`digestive-meter ${charges > 0 ? "meter-ready" : ""}`} role="progressbar" aria-label={t("game.digest")} aria-valuemin={0} aria-valuemax={capacity * 100} aria-valuenow={Math.floor(energy)}><span style={{ width: `${energy / (capacity * 100) * 100}%` }} />{Array.from({ length: capacity - 1 }, (_, index) => <i key={index} style={{ left: `${(index + 1) / capacity * 100}%` }} />)}</div>
      <small className={charges ? "charge-ready" : ""}>{charges ? t("game.ready") : t("common.percent", { value: Math.floor(energy % 100) })}</small>
      {(player?.combo ?? 0) > 1 && <strong className="combo-label">{t("game.combo", { value: player!.combo })}</strong>}
    </div>
    <div className="touch-controls">
      <div className="horizontal-joystick"><span>{t("game.move")}</span><div className={`joystick-track ${!active ? "joystick-disabled" : ""}`} role="slider" tabIndex={active ? 0 : -1} aria-label={t("game.move")} aria-valuemin={-1} aria-valuemax={1} aria-valuenow={player?.moveX || 0} aria-orientation="horizontal" onPointerDown={(event) => {
        if (!active) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        const rect = event.currentTarget.getBoundingClientRect();
        updateJoystick(Math.max(-1, Math.min(1, (event.clientX - rect.left - rect.width / 2) / (rect.width / 2))));
      }} onPointerMove={(event) => {
        if (!active || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const rect = event.currentTarget.getBoundingClientRect();
        updateJoystick(Math.max(-1, Math.min(1, (event.clientX - rect.left - rect.width / 2) / (rect.width / 2))));
      }} onPointerUp={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); joystickDirection.current = 0; game.input("move", 0); }} onPointerCancel={() => { joystickDirection.current = 0; game.input("move", 0); }} onLostPointerCapture={() => { joystickDirection.current = 0; game.input("move", 0); }}><GameIcon name="chevron_left" /><i style={{ left: `${50 + (player?.moveX || 0) * 29}%` }} /><GameIcon name="chevron_right" /></div><small>{t("controls.move")}</small></div>
      <div className="flight-action-controls">
      <button className="touch-button flap-button" disabled={!active} onPointerDown={(event) => { event.preventDefault(); game.vibrateControl(); game.input("flap"); }} onClick={(event) => { if (event.detail === 0) { game.vibrateControl(); game.input("flap"); } }} aria-label={t("game.flap")}><GameIcon name="flight" /><span>{t("game.flap")}</span><kbd>{t("controls.space")}</kbd></button>
      <button className="touch-button eat-button" disabled={!active} onPointerDown={(event) => { event.preventDefault(); game.vibrateControl(); game.input("eat"); }} onClick={(event) => { if (event.detail === 0) { game.vibrateControl(); game.input("eat"); } }} aria-label={t("game.eat")}><GameIcon name="restaurant" /><span>{t("game.eat")}</span><kbd>{t("controls.e")}</kbd></button>
      <button className={`touch-button plop-button ${charges ? "plop-ready" : ""}`} disabled={!active || !charges} onPointerDown={(event) => { event.preventDefault(); game.vibrateControl(); game.input("plop"); }} onClick={(event) => { if (event.detail === 0) { game.vibrateControl(); game.input("plop"); } }} aria-label={t("game.plop")}><GameIcon name="water_drop" /><span>{t("game.plop")}</span><kbd>{t("controls.x")}</kbd></button>
      </div>
    </div>
  </main>;
}
