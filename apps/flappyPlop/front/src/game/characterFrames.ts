import geometry from "./data/character-frames.json";

export type CharacterSheet = keyof typeof geometry;

export interface CharacterFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  anchorX: number;
  anchorY: number;
  mask: number[][];
}

export interface CharacterGeometry {
  width: number;
  height: number;
  rows: number;
  cellWidth: number;
  cellHeight: number;
  originX: number;
  originY: number;
  metrics: { referenceHeight: number; completeFrames: number[] }[];
  frames: Record<string, CharacterFrame>;
}

export const characterGeometry = geometry as Record<CharacterSheet, CharacterGeometry>;

const maskPaths = new WeakMap<CharacterFrame, string>();

export function characterMaskPath(frame: CharacterFrame): string {
  let path = maskPaths.get(frame);
  if (!path) {
    path = frame.mask.map(([x, y, width, height]) => `M${x} ${y}h${width}v${height}h-${width}Z`).join("");
    maskPaths.set(frame, path);
  }
  return path;
}

export function characterTexture(key: CharacterSheet): string {
  return `${key}-frames`;
}
