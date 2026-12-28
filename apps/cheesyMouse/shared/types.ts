export type Direction = "up" | "down" | "left" | "right";
export type SpecialAction = "jump" | "pull";
export type Action = Direction | `${SpecialAction}:${Direction}`;
export const OPPOSITE: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};
export const DIRECTIONS: Direction[] = ["up", "down", "left", "right"];
export const DELTAS: Record<Direction, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
export const COLORS = ["red", "blue", "green", "yellow"] as const;
export type KeyColor = (typeof COLORS)[number];
export type Point = { x: number; y: number };
export type ItemType =
  | "cheese"
  | "box"
  | "key"
  | "door"
  | "trap"
  | "switch"
  | "plate"
  | "gate"
  | "bridge"
  | "portal"
  | "cat";
export interface Entity extends Point {
  id: string;
  type: ItemType;
  color?: KeyColor;
  targets?: string[];
  target?: string;
  active?: boolean;
  route?: Point[];
}
export interface Level {
  schemaVersion: 1;
  id: number;
  nameKey: string;
  descriptionKey: string;
  world: number;
  theme: "garden" | "pantry" | "sewer" | "freezer" | "factory" | "mansion";
  difficulty: number;
  width: number;
  height: number;
  terrain: string[];
  start: Point;
  exit: Point;
  entities: Entity[];
  objective: "collect_all_and_exit";
  rules: { allowUndo: boolean; allowJump?: boolean; allowPull?: boolean };
  scoring: { optimalMoves: number | null; twoStarMoves: number | null };
  nextLevel: number | null;
}
export interface GameState {
  mouse: Point;
  facing: Direction;
  remaining: string[];
  collectedKeys: string[];
  inventory: Record<KeyColor, number>;
  opened: string[];
  boxes: Record<string, Point>;
  broken: number[];
  switches: string[];
  cats: Record<string, number>;
  moves: number;
  status: "playing" | "won" | "lost";
  reason: "trap" | "cat" | "fall" | "loop" | null;
}
export type Cue =
  | "move"
  | "cheese"
  | "key"
  | "door"
  | "box"
  | "switch"
  | "plate"
  | "fragile"
  | "ice"
  | "portal"
  | "trap"
  | "cat"
  | "fall"
  | "loop"
  | "gate"
  | "bridge"
  | "lose"
  | "win"
  | "star"
  | "unlock"
  | "click";
export interface Frame {
  state: GameState;
  cues: Cue[];
}
export interface Turn {
  state: GameState;
  frames: Frame[];
  moved: boolean;
}
export interface CatalogEntry {
  id: number;
  nameKey: string;
  descriptionKey: string;
  world: number;
  file: string;
}
export const THEMES: Level["theme"][] = [
  "garden",
  "pantry",
  "sewer",
  "freezer",
  "factory",
  "mansion",
];
export const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
