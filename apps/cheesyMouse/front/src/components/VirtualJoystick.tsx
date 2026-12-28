import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import type { AppPresenter } from "../presenters/AppPresenter";
import { JoystickPresenter } from "../presenters/JoystickPresenter";

export function VirtualJoystick({
  presenter,
  disabled,
}: {
  presenter: AppPresenter;
  disabled: boolean;
}) {
  const { t } = useTranslation();
  const joystick = useMemo(
    () =>
      new JoystickPresenter((source, direction) =>
        presenter.setDirection(source, direction),
      ),
    [presenter],
  );
  const state = useSyncExternalStore(joystick.subscribe, joystick.snapshot);
  useEffect(() => {
    window.addEventListener("blur", joystick.reset);
    return () => {
      window.removeEventListener("blur", joystick.reset);
      joystick.reset();
    };
  }, [joystick]);
  useEffect(() => {
    if (disabled) joystick.reset();
  }, [disabled, joystick]);
  return (
    <div
      className={`virtual-joystick ${state.active ? "is-active" : ""}`}
      role="group"
      tabIndex={disabled ? -1 : 0}
      aria-label={t("game.joystick")}
      aria-describedby="joystick-instructions"
      aria-disabled={disabled}
      onPointerDown={(event) => {
        if (disabled || event.button !== 0) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          joystick.begin(
            event.pointerId,
            { x: event.clientX, y: event.clientY },
            {
              x: bounds.left + bounds.width / 2,
              y: bounds.top + bounds.height / 2,
            },
          )
        ) {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
        }
      }}
      onPointerMove={(event) => {
        if (!disabled)
          joystick.move(event.pointerId, {
            x: event.clientX,
            y: event.clientY,
          });
      }}
      onPointerUp={(event) => joystick.release(event.pointerId)}
      onPointerCancel={(event) => joystick.release(event.pointerId)}
      onLostPointerCapture={(event) => joystick.release(event.pointerId)}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span className="virtual-joystick-cross horizontal" />
      <span className="virtual-joystick-cross vertical" />
      <span
        className="virtual-joystick-knob"
        style={{
          transform: `translate(calc(-50% + ${state.offset.x}px), calc(-50% + ${state.offset.y}px))`,
        }}
      />
      <span className="sr-only" id="joystick-instructions">
        {t("game.joystickHint")}
      </span>
    </div>
  );
}
