import type { CSSProperties } from "react";
import { SCENARIOS } from "../../../shared";

export function WorldArt({ id }: { id: string }) {
  const index = Math.max(0, SCENARIOS.findIndex((scenario) => scenario.id === id));
  return <span className="world-art" aria-hidden="true" style={{ "--world-x": `${index % 5 * 25}%`, "--world-y": `${Math.floor(index / 5) * 100}%` } as CSSProperties} />;
}
