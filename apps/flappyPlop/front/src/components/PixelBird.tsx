import { BIRDS } from "../../../shared";
import type { CSSProperties } from "react";

export function PixelBird({ id, locked = false, large = false }: { id: string; locked?: boolean; large?: boolean }) {
  const index = Math.max(0, BIRDS.findIndex((bird) => bird.id === id));
  return <span className={`pixel-bird ${locked ? "bird-locked" : ""} ${large ? "bird-large" : ""}`} style={{ "--bird-row": index } as CSSProperties} aria-hidden="true" />;
}
