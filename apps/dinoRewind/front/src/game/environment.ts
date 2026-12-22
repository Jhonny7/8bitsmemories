import type { DecorationKind, Surface } from "./types";

export const DECORATION_KINDS: readonly DecorationKind[] = ["algae", "bush", "tree", "fern", "conifer", "reed", "coral", "frond", "grass", "mushroom"];

const periodPlants: readonly (readonly DecorationKind[])[] = [
  ["algae", "frond"],
  ["algae", "frond"],
  ["algae", "coral", "frond"],
  ["algae", "coral", "frond"],
  ["algae", "coral", "fern", "frond"],
  ["fern", "tree", "reed", "algae"],
  ["fern", "conifer", "algae"],
  ["fern", "conifer", "algae", "coral"],
  ["fern", "conifer", "algae", "coral"],
  ["fern", "conifer", "bush", "algae"],
  ["fern", "conifer", "bush", "algae"],
  ["tree", "bush", "fern", "conifer", "algae", "coral"],
  ["tree", "bush", "fern", "reed", "algae"],
  ["tree", "bush", "conifer", "reed", "algae"],
  ["conifer", "bush", "reed", "algae"],
  ["tree", "conifer", "bush", "fern", "reed", "algae"],
];

export function decorationKindsForWorld(world: number): readonly DecorationKind[] {
  const plants = periodPlants[world - 1] ?? [];
  return [...plants, ...(world >= 6 ? ["mushroom" as const] : []), ...(world >= 13 ? ["grass" as const] : [])];
}

export function supportsVines(world: number): boolean {
  return [6, 9, 10, 11, 12, 13, 14, 16].includes(world);
}

export function supportsClouds(world: number): boolean {
  return world >= 4 && world <= 16;
}

export function surfacesForWorld(world: number): Surface[] {
  return ["rock", "sand", "mud", "hot", "flatRock", ...(world >= 6 ? ["wood" as const] : []), ...([3, 7, 15, 16].includes(world) ? ["ice" as const] : [])];
}

export function defaultDecorationSize(kind: DecorationKind): { w: number; h: number } {
  switch (kind) {
    case "tree": return { w: 72, h: 120 };
    case "conifer": return { w: 48, h: 96 };
    case "algae": return { w: 24, h: 48 };
    case "frond": return { w: 36, h: 60 };
    case "reed": return { w: 24, h: 48 };
    case "coral": return { w: 48, h: 36 };
    case "fern": return { w: 48, h: 36 };
    case "bush": return { w: 48, h: 24 };
    case "grass": return { w: 24, h: 16 };
    case "mushroom": return { w: 24, h: 24 };
  }
}
