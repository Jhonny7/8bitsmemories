import { useCallback, useEffect, useRef } from "react";
import type { GameRuntime } from "../game/bridge";

export type InputAction = "left" | "right" | "up" | "down" | "jump" | "attack" | "power";

export function useGameInput(runtime: React.RefObject<GameRuntime | null>, enabled: boolean, onPause: () => void) {
  const held = useRef(new Map<string, InputAction>());
  const flush = useCallback(() => {
    const actions = new Set(held.current.values());
    runtime.current?.command({ type: "axis", value: Number(actions.has("right")) - Number(actions.has("left")) });
    runtime.current?.command({ type: "vertical", value: Number(actions.has("down")) - Number(actions.has("up")) });
    for (const type of ["jump", "attack", "power"] as const) runtime.current?.command({ type, active: actions.has(type) });
  }, [runtime]);
  const release = useCallback(() => {
    held.current.clear();
    flush();
  }, [flush]);
  const press = useCallback((action: InputAction, source: string, active: boolean) => {
    if (active) held.current.set(source, action);
    else held.current.delete(source);
    flush();
  }, [flush]);

  useEffect(() => {
    if (!enabled) {
      release();
      return;
    }
    const mapping: Record<string, InputAction> = {
      ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
      ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
      Space: "jump", KeyK: "jump", KeyJ: "attack", KeyB: "attack", KeyL: "power"
    };
    const handle = (event: KeyboardEvent) => {
      const active = event.type === "keydown";
      if (active && (event.target as HTMLElement | null)?.closest("button,input,textarea,select,[contenteditable=true]")) return;
      if (event.code === "Escape" && active && !event.repeat) {
        event.preventDefault();
        release();
        onPause();
        return;
      }
      const action = mapping[event.code];
      if (!action) return;
      event.preventDefault();
      press(action, event.code, active);
    };
    window.addEventListener("keydown", handle);
    window.addEventListener("keyup", handle);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", handle);
      window.removeEventListener("keyup", handle);
      window.removeEventListener("blur", release);
      release();
    };
  }, [enabled, onPause, press, release]);

  return { press, release };
}
