import { useCallback, useEffect, useRef } from "react";
import type { GameRuntime } from "../game/bridge";

export type InputAction = "left" | "right" | "up" | "down" | "jump" | "attack" | "power" | "roar";
type InputVector = { axis: number; vertical: number };

export function useGameInput(runtime: React.RefObject<GameRuntime | null>, enabled: boolean, onPause: () => void) {
  const held = useRef(new Map<string, InputAction>());
  const vectors = useRef(new Map<string, InputVector>());
  const flush = useCallback(() => {
    const actions = new Set(held.current.values());
    const vector = [...vectors.current.values()].reduce((total, value) => ({
      axis: total.axis + value.axis,
      vertical: total.vertical + value.vertical,
    }), { axis: 0, vertical: 0 });
    runtime.current?.command({ type: "axis", value: Math.max(-1, Math.min(1, Number(actions.has("right")) - Number(actions.has("left")) + vector.axis)) });
    runtime.current?.command({ type: "vertical", value: Math.max(-1, Math.min(1, Number(actions.has("down")) - Number(actions.has("up")) + vector.vertical)) });
    for (const type of ["jump", "attack", "power", "roar"] as const) runtime.current?.command({ type, active: actions.has(type) });
  }, [runtime]);
  const release = useCallback(() => {
    held.current.clear();
    vectors.current.clear();
    flush();
  }, [flush]);
  const press = useCallback((action: InputAction, source: string, active: boolean) => {
    if (active) held.current.set(source, action);
    else held.current.delete(source);
    flush();
  }, [flush]);
  const setVector = useCallback((source: string, axis: number, vertical: number) => {
    if (Math.abs(axis) < 0.01 && Math.abs(vertical) < 0.01) vectors.current.delete(source);
    else vectors.current.set(source, { axis: Math.max(-1, Math.min(1, axis)), vertical: Math.max(-1, Math.min(1, vertical)) });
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
      Space: "jump", KeyK: "jump", KeyJ: "attack", KeyB: "attack", KeyL: "power", KeyR: "roar"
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

  return { press, release, setVector };
}
