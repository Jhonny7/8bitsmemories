import { useEffect, useRef } from "react";
import { useGame } from "../context/GameContext";

export function CanvasHost() {
  const ref = useRef<HTMLDivElement>(null);
  const { attachRuntime } = useGame();
  useEffect(() => {
    if (!ref.current) return;
    return attachRuntime(ref.current);
  }, [attachRuntime]);
  return <div ref={ref} className="canvas-host" aria-hidden="true" />;
}
