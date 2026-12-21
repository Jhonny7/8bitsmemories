import geometry from "./data/sprite-geometry.json";
import frames from "./data/sprite-frames.json";
import type { Enemy, Rect } from "./types";

export const SPRITE_TILE_SIZE = 24;
export const ENEMY_FRAME_WIDTH = 320;
export const ENEMY_FRAME_HEIGHT = 192;
export const ENEMY_FRAME_COUNT = 4;

export function enemyFrameBounds(worldKey: string, species: string, frame = 0): Rect {
  const layouts: Record<string, { w: number; h: number }> = frames;
  const layout = layouts[`${worldKey}/${species.toLowerCase()}`] ?? { w: ENEMY_FRAME_WIDTH, h: ENEMY_FRAME_HEIGHT };
  return {
    x: frame * ENEMY_FRAME_WIDTH + Math.floor((ENEMY_FRAME_WIDTH - layout.w) / 2),
    y: ENEMY_FRAME_HEIGHT - 4 - layout.h,
    w: layout.w,
    h: layout.h,
  };
}

export function enemyVisual(species: string): { w: number; h: number; tilesHigh: number } {
  const sizes: Record<string, { tilesHigh: number; aspect: number }> = geometry;
  const definition = sizes[species.toLowerCase()] ?? { tilesHigh: 1, aspect: 1.7 };
  const h = SPRITE_TILE_SIZE * definition.tilesHigh;
  const w = Math.min(168, h * definition.aspect);
  return { w, h, tilesHigh: definition.tilesHigh };
}

export function enemyDrawBounds(enemy: Pick<Enemy, "x" | "y" | "species" | "kind">): Rect {
  const size = enemyVisual(enemy.species);
  const floating = enemy.kind === "swimmer" || enemy.kind === "flyer";
  return {
    x: enemy.x - size.w / 2,
    y: floating ? enemy.y - size.h / 2 : enemy.y + 12 - size.h,
    w: size.w,
    h: size.h,
  };
}

export function enemyBounds(enemy: Pick<Enemy, "x" | "y" | "species" | "kind">): Rect {
  const drawn = enemyDrawBounds(enemy);
  const w = drawn.w * 0.7;
  const h = drawn.h * 0.85;
  const floating = enemy.kind === "swimmer" || enemy.kind === "flyer";
  return {
    x: enemy.x - w / 2,
    y: floating ? enemy.y - h / 2 : enemy.y + 12 - h,
    w,
    h,
  };
}
