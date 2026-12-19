import type { PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { useGame } from "../context/GameContext";
import type { InputAction } from "../presenters/useGameInput";
import { GameIcon } from "./GameIcon";

export function TouchControls() {
  const { input } = useGame();
  const { t } = useTranslation();
  const actions: { action: InputAction; icon: string; key?: string }[] = [
    { action: "left", icon: "chevron_left" }, { action: "right", icon: "chevron_right" },
    { action: "up", icon: "keyboard_arrow_up" }, { action: "down", icon: "keyboard_arrow_down" },
    { action: "power", icon: "bolt", key: "L" }, { action: "attack", icon: "flash_on", key: "J" },
    { action: "jump", icon: "arrow_upward", key: "K" }
  ];
  const pointer = (event: PointerEvent<HTMLButtonElement>, action: InputAction, active: boolean) => {
    event.preventDefault();
    if (active) event.currentTarget.setPointerCapture(event.pointerId);
    input.press(action, `pointer-${event.pointerId}`, active);
  };
  return <div className="touch-controls">{actions.map(({ action, icon, key }) => <button
    key={action}
    className={`touch-button touch-${action}`}
    aria-label={t(`game.${action}`)}
    onPointerDown={(event) => pointer(event, action, true)}
    onPointerUp={(event) => pointer(event, action, false)}
    onPointerCancel={(event) => pointer(event, action, false)}
    onLostPointerCapture={(event) => input.press(action, `pointer-${event.pointerId}`, false)}
    onContextMenu={(event) => event.preventDefault()}
    tabIndex={-1}
  ><GameIcon name={icon} /><span>{t(`game.${action}`)}</span>{key && <kbd>{key}</kbd>}</button>)}</div>;
}
