import type { DecorationKind } from "./types";

export const DECORATION_KINDS: readonly DecorationKind[] = ["algae", "bush", "tree", "fern", "conifer", "reed", "coral", "frond"];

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
  return periodPlants[world - 1] ?? [];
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
  }
}
