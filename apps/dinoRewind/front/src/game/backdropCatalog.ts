import type { Rect } from "./types";

export const WORLD_BACKDROP_WIDTH = 1672;
export const WORLD_BACKDROP_HEIGHT = 941;

const worldFrames: Record<string, number> = {
  ediacaran: 0,
  cambrian: 0,
  ordovician: 1,
  silurian: 1,
  devonian: 14,
  carboniferous: 4,
  permian: 5,
  triassic: 6,
  jurassic: 7,
  earlyCretaceous: 8,
  middleCretaceous: 8,
  lateCretaceous: 9,
  paleogene: 10,
  neogene: 11,
  quaternary: 12,
  holocene: 15,
};

export function worldBackdropFrame(worldKey: string): Rect {
  const index = worldFrames[worldKey] ?? 0;
  const column = index % 4;
  const row = Math.floor(index / 4);
  const x = Math.floor(column * WORLD_BACKDROP_WIDTH / 4) + 1;
  const y = Math.floor(row * WORLD_BACKDROP_HEIGHT / 4) + 1;
  return {
    x,
    y,
    w: Math.floor((column + 1) * WORLD_BACKDROP_WIDTH / 4) - x - 1,
    h: Math.floor((row + 1) * WORLD_BACKDROP_HEIGHT / 4) - y - 1,
  };
}

export function backdropTiles(camera: number): { x: number; mirrored: boolean }[] {
  const scroll = Math.floor(camera * 0.09);
  const first = Math.floor(scroll / 480);
  const shift = scroll - first * 480;
  return [0, 1].map((index) => ({ x: index * 480 - shift, mirrored: (first + index) % 2 !== 0 }));
}
