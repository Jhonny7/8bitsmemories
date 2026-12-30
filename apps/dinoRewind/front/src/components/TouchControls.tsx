import type { PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { useGame } from "../context/GameContext";
import type { InputAction } from "../presenters/useGameInput";
import { GameIcon } from "./GameIcon";
import { VirtualJoystick } from "./VirtualJoystick";

export function TouchControls() {
  const { input, snapshot } = useGame();
  const { t } = useTranslation();
  const actions: { action: InputAction; icon: string; key?: string }[] = [
    { action: "power", icon: "bolt", key: "L" }, { action: "attack", icon: "flash_on", key: "J" },
    { action: "jump", icon: "arrow_upward", key: "K" }, { action: "roar", icon: "volume_up", key: "R" }
  ];
  const pointer = (event: PointerEvent<HTMLButtonElement>, action: InputAction, active: boolean) => {
    event.preventDefault();
    if (active) event.currentTarget.setPointerCapture(event.pointerId);
    input.press(action, `pointer-${event.pointerId}`, active);
  };
  return <div className="touch-controls"><VirtualJoystick />{actions.map(({ action, icon, key }) => {
    const label = action === "jump" && snapshot?.attachedVine ? "game.releaseVine" : action === "jump" && snapshot?.player.swimming ? "game.swim" : `game.${action}`;
    const roarReady = action === "roar" && (snapshot?.roarCooldown ?? 0) === 0;
    return <button
    key={action}
    className={`touch-button touch-${action}${roarReady ? " roar-ready" : ""}`}
    aria-label={action === "roar" ? t(roarReady ? "game.roarReady" : "game.roarCooldown", { seconds: Math.ceil(snapshot?.roarCooldown ?? 0) }) : t(label)}
    onPointerDown={(event) => pointer(event, action, true)}
    onPointerUp={(event) => pointer(event, action, false)}
    onPointerCancel={(event) => pointer(event, action, false)}
    onLostPointerCapture={(event) => input.press(action, `pointer-${event.pointerId}`, false)}
    onContextMenu={(event) => event.preventDefault()}
    tabIndex={-1}
    ><GameIcon name={action === "jump" && snapshot?.player.swimming ? "pool" : icon} /><span>{t(label)}</span>{action === "roar" && (snapshot?.roarCooldown ?? 0) > 0 && <small className="roar-cooldown-badge">{Math.ceil(snapshot?.roarCooldown ?? 0)}s</small>}{key && <kbd>{key}</kbd>}</button>;
  })}</div>;
}
