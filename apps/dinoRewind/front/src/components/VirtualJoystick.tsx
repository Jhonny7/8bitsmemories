import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { useGame } from "../context/GameContext";

const MAX_RADIUS = 44;
const DEADZONE = 6;

function appPoint(clientX: number, clientY: number) {
  if (!document.body.classList.contains("landscape-fallback")) return { x: clientX, y: clientY };
  return { x: clientY, y: window.innerWidth - clientX };
}

export function VirtualJoystick() {
  const { input } = useGame();
  const { t } = useTranslation();
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const origin = useRef({ x: 0, y: 0 });
  const pointerId = useRef<number | null>(null);

  const move = (clientX: number, clientY: number, pointer: number) => {
    const dx = clientX - origin.current.x;
    const dy = clientY - origin.current.y;
    const distance = Math.hypot(dx, dy);
    if (distance < DEADZONE) {
      setOffset({ x: 0, y: 0 });
      input.setVector(`joystick-${pointer}`, 0, 0);
      return;
    }
    const amount = Math.min(distance, MAX_RADIUS) / distance;
    const offsetX = dx * amount;
    const offsetY = dy * amount;
    setOffset({ x: offsetX, y: offsetY });
    input.setVector(`joystick-${pointer}`, offsetX / MAX_RADIUS, offsetY / MAX_RADIUS);
  };

  const release = (pointer: number) => {
    input.setVector(`joystick-${pointer}`, 0, 0);
    pointerId.current = null;
    setActive(false);
    setOffset({ x: 0, y: 0 });
  };

  const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (pointerId.current !== null) return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    origin.current = appPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    pointerId.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    setActive(true);
    const point = appPoint(event.clientX, event.clientY);
    move(point.x, point.y, event.pointerId);
  };

  const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (pointerId.current !== event.pointerId) return;
    event.preventDefault();
    const point = appPoint(event.clientX, event.clientY);
    move(point.x, point.y, event.pointerId);
  };

  const pointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (pointerId.current === event.pointerId) release(event.pointerId);
  };

  useEffect(() => () => {
    const pointer = pointerId.current;
    if (pointer !== null) release(pointer);
  }, []);

  return <div
    className={`virtual-joystick${active ? " is-active" : ""}`}
    role="group"
    aria-label={t("game.joystick")}
    onPointerDown={pointerDown}
    onPointerMove={pointerMove}
    onPointerUp={pointerUp}
    onPointerCancel={pointerUp}
    onLostPointerCapture={pointerUp}
    onContextMenu={(event) => event.preventDefault()}
  >
    <span className="virtual-joystick-cross horizontal" />
    <span className="virtual-joystick-cross vertical" />
    <span className="virtual-joystick-knob" style={{ transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))` }} />
  </div>;
}
