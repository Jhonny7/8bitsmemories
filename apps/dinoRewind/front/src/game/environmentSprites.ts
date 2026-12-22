import atlas from "./data/environment-frames.json";
import type { Platform, Rect } from "./types";

export type EnvironmentSprite = keyof typeof atlas.frames;
export const ENVIRONMENT_ATLAS = atlas;
export const ENVIRONMENT_ATLAS_PATH = "art/environment-atlas.png";

export function platformSprite(platform: Pick<Platform, "kind" | "surface">): EnvironmentSprite {
  return platform.kind === "cloud" ? "cloud" : platform.surface;
}

export function fittedSprite(key: EnvironmentSprite, bounds: Rect): Rect {
  const frame = atlas.frames[key];
  const scale = Math.min(bounds.w / frame.w, bounds.h / frame.h);
  const w = frame.w * scale;
  const h = frame.h * scale;
  return { x: bounds.x + (bounds.w - w) / 2, y: bounds.y + bounds.h - h, w, h };
}

export function platformPatches(key: EnvironmentSprite, bounds: Rect, visible?: { x: number; w: number }): { source: Rect; target: Rect }[] {
  const frame = atlas.frames[key];
  const sourceCap = Math.max(1, Math.floor(Math.min(frame.w, frame.h) / 3));
  const cap = Math.min(8, bounds.w / 2, bounds.h / 2);
  const scale = cap / sourceCap;
  const patches: { source: Rect; target: Rect }[] = [];
  for (let row = 0; row < 3; row++) {
    const sy = row === 0 ? frame.y : row === 1 ? frame.y + sourceCap : frame.y + frame.h - sourceCap;
    const sh = row === 1 ? frame.h - sourceCap * 2 : sourceCap;
    const dy = row === 0 ? bounds.y : row === 1 ? bounds.y + cap : bounds.y + bounds.h - cap;
    const dh = row === 1 ? bounds.h - cap * 2 : cap;
    for (let column = 0; column < 3; column++) {
      const sx = column === 0 ? frame.x : column === 1 ? frame.x + sourceCap : frame.x + frame.w - sourceCap;
      const sw = column === 1 ? frame.w - sourceCap * 2 : sourceCap;
      const dx = column === 0 ? bounds.x : column === 1 ? bounds.x + cap : bounds.x + bounds.w - cap;
      const dw = column === 1 ? bounds.w - cap * 2 : cap;
      if (dw <= 0 || dh <= 0) continue;
      const tileW = sw * scale;
      const tileH = sh * scale;
      const firstColumn = visible ? Math.max(0, Math.floor((visible.x - dx) / tileW)) : 0;
      const endX = visible ? Math.min(dx + dw, visible.x + visible.w) : dx + dw;
      for (let x = dx + firstColumn * tileW; x < endX - 0.001; x += tileW) {
        for (let y = dy; y < dy + dh - 0.001; y += tileH) {
          const w = Math.min(tileW, dx + dw - x);
          const h = Math.min(tileH, dy + dh - y);
          patches.push({ source: { x: sx, y: sy, w: w / scale, h: h / scale }, target: { x, y, w, h } });
        }
      }
    }
  }
  return patches;
}

export function drawEnvironmentSprite(context: CanvasRenderingContext2D, image: HTMLImageElement, key: EnvironmentSprite, bounds: Rect): void {
  const source = atlas.frames[key];
  const target = fittedSprite(key, bounds);
  context.drawImage(image, source.x, source.y, source.w, source.h, target.x, target.y, target.w, target.h);
}
