import { initialState, move } from "../../../shared/engine";
import {
  parseLevel,
  validateLevel,
  type Issue,
} from "../../../shared/validation";
import {
  THEMES,
  same,
  type Entity,
  type GameState,
  type ItemType,
  type KeyColor,
  type Level,
  type Point,
} from "../../../shared/types";
import type { SolveResult } from "../../../shared/solver";
import { downloadJson } from "../services/download";
import { loadLevel } from "../models/levels";
import type { CatalogEntry } from "../../../shared/types";

export const TOOLS = [
  "select",
  "floor",
  "wall",
  "fragile",
  "ice",
  "water",
  "up",
  "down",
  "left",
  "right",
  "mouse",
  "exit",
  "cheese",
  "box",
  "key",
  "door",
  "trap",
  "switch",
  "plate",
  "gate",
  "bridge",
  "portal",
  "cat",
  "erase",
  "move",
] as const;
export type Tool = (typeof TOOLS)[number];
export interface EntityDraft {
  id: string;
  color: KeyColor;
  targets: string;
  target: string;
  route: string;
  active: boolean;
}
interface EditorState {
  level: Level;
  visual: GameState;
  tool: Tool;
  selected: Point | null;
  selectedId: string | null;
  properties: EntityDraft | null;
  history: Level[];
  future: Level[];
  source: string;
  issues: Issue[];
  message: string | null;
  result: SolveResult | null;
  solving: boolean;
  watching: boolean;
}

function blank(): Level {
  return {
    schemaVersion: 1,
    id: 31,
    nameKey: "editor.customName",
    descriptionKey: "editor.customDescription",
    world: 1,
    theme: "garden",
    difficulty: 1,
    width: 7,
    height: 7,
    terrain: [
      "#######",
      "#.....#",
      "#.....#",
      "#.....#",
      "#.....#",
      "#.....#",
      "#######",
    ],
    start: { x: 1, y: 1 },
    exit: { x: 5, y: 5 },
    entities: [{ id: "cheese_1", type: "cheese", x: 3, y: 3 }],
    objective: "collect_all_and_exit",
    rules: { allowUndo: false, allowJump: false, allowPull: true },
    scoring: { optimalMoves: null, twoStarMoves: null },
    nextLevel: null,
  };
}

export class EditorPresenter {
  private state: EditorState;
  private listeners = new Set<() => void>();
  private worker: Worker | null = null;
  private generation = 0;
  private pendingSolve: ((result: SolveResult | null) => void) | null = null;

  constructor(private playtest: (level: Level) => void) {
    const level = blank();
    this.state = {
      level,
      visual: initialState(level),
      tool: "select",
      selected: null,
      selectedId: null,
      properties: null,
      history: [],
      future: [],
      source: JSON.stringify(level, null, 2),
      issues: [],
      message: null,
      result: null,
      solving: false,
      watching: false,
    };
  }

  snapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private update(value: Partial<EditorState>) {
    this.state = { ...this.state, ...value };
    this.listeners.forEach((listener) => listener());
  }

  private commit(level: Level, history = true) {
    this.cancel();
    level.scoring = { optimalMoves: null, twoStarMoves: null };
    this.update({
      level,
      visual: initialState(level),
      source: JSON.stringify(level, null, 2),
      history: history
        ? [...this.state.history, this.state.level].slice(-100)
        : [],
      future: [],
      result: null,
      issues: [],
      message: null,
    });
    if (this.state.selected) this.select(this.state.selected);
  }

  newLevel() {
    this.commit(blank());
  }

  duplicate() {
    const level = structuredClone(this.state.level);
    level.id++;
    level.nextLevel = null;
    level.nameKey = "editor.customName";
    level.descriptionKey = "editor.customDescription";
    this.commit(level);
  }

  async load(entry: CatalogEntry) {
    this.cancel();
    const generation = this.generation;
    try {
      const level = await loadLevel(entry);
      if (generation === this.generation) this.commit(level);
    } catch {
      this.update({ message: "errors.load" });
    }
  }

  meta(value: Partial<Pick<Level, "id" | "nameKey" | "descriptionKey">>) {
    this.commit({ ...structuredClone(this.state.level), ...value });
  }

  world(world: number) {
    this.commit({
      ...structuredClone(this.state.level),
      world,
      theme: THEMES[world - 1],
    });
  }

  resize(width: number, height: number) {
    if (
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width < 5 ||
      height < 5 ||
      width > 15 ||
      height > 15
    )
      return;
    const level = structuredClone(this.state.level);
    level.terrain = Array.from({ length: height }, (_, y) =>
      Array.from({ length: width }, (_, x) => {
        if (!x || !y || x === width - 1 || y === height - 1) return "#";
        return level.terrain[y]?.[x] ?? ".";
      }).join(""),
    );
    level.width = width;
    level.height = height;
    const inside = (p: Point) =>
      p.x < width - 1 && p.y < height - 1 && p.x > 0 && p.y > 0;
    level.entities = level.entities.filter(inside);
    if (!inside(level.start)) level.start = { x: 1, y: 1 };
    if (!inside(level.exit)) level.exit = { x: width - 2, y: height - 2 };
    this.update({ selected: null, properties: null, selectedId: null });
    this.commit(level);
  }

  choose(tool: Tool) {
    this.cancel();
    this.update({ tool, selected: null, selectedId: null, properties: null });
  }

  select(point: Point, id?: string) {
    const entities = this.state.level.entities.filter((entity) =>
      same(entity, point),
    );
    const entity =
      entities.find((entity) => entity.id === id) ??
      entities[entities.length - 1];
    this.update({
      selected: point,
      selectedId: entity?.id ?? null,
      properties: entity
        ? {
            id: entity.id,
            color: entity.color ?? "red",
            targets: entity.targets?.join(", ") ?? "",
            target: entity.target ?? "",
            route: entity.route?.map((p) => `${p.x},${p.y}`).join("; ") ?? "",
            active: entity.active ?? entity.type === "trap",
          }
        : null,
    });
  }

  tile(point: Point) {
    const { tool, selected } = this.state;
    if (tool === "select") {
      this.select(point);
      return;
    }
    const level = structuredClone(this.state.level);
    const surface = ["plate", "switch", "trap", "bridge", "portal"];
    if (tool === "move") {
      if (selected) {
        const entity = level.entities.find(
          (item) => item.id === this.state.selectedId,
        );
        if (entity) {
          entity.x = point.x;
          entity.y = point.y;
          if (entity.type === "cat")
            entity.route = entity.route?.map((p) => ({
              x: p.x + point.x - selected.x,
              y: p.y + point.y - selected.y,
            }));
        } else if (same(selected, level.start)) level.start = point;
        else if (same(selected, level.exit)) level.exit = point;
        this.commit(level);
        this.update({ selected: null, selectedId: null, properties: null });
      } else this.select(point);
      return;
    }
    const terrain: Partial<Record<Tool, string>> = {
      floor: ".",
      wall: "#",
      fragile: "f",
      ice: "i",
      water: "~",
      up: "^",
      down: "v",
      left: "<",
      right: ">",
    };
    if (terrain[tool]) {
      const row = [...level.terrain[point.y]];
      row[point.x] = terrain[tool]!;
      level.terrain[point.y] = row.join("");
      if (tool === "wall")
        level.entities = level.entities.filter(
          (entity) => !same(entity, point),
        );
    } else if (tool === "erase") {
      level.entities = level.entities.filter((entity) => !same(entity, point));
    } else if (tool === "mouse") level.start = point;
    else if (tool === "exit") level.exit = point;
    else {
      const type = tool as ItemType;
      level.entities = level.entities.filter(
        (entity) =>
          !same(entity, point) ||
          surface.includes(entity.type) !== surface.includes(type),
      );
      let index = 1;
      while (level.entities.some((entity) => entity.id === `${type}_${index}`))
        index++;
      const entity: Entity = { id: `${type}_${index}`, type, ...point };
      if (type === "key" || type === "door") entity.color = "red";
      if (type === "switch" || type === "plate") entity.targets = [];
      if (type === "cat")
        entity.route = [
          point,
          { x: Math.min(point.x + 1, level.width - 1), y: point.y },
        ];
      if (type === "trap") entity.active = true;
      if (level.terrain[point.y][point.x] === "#") {
        const row = [...level.terrain[point.y]];
        row[point.x] = ".";
        level.terrain[point.y] = row.join("");
      }
      level.entities.push(entity);
    }
    this.commit(level);
    this.select(point);
  }

  property(value: Partial<EntityDraft>) {
    if (this.state.properties)
      this.update({ properties: { ...this.state.properties, ...value } });
  }

  applyProperties() {
    const draft = this.state.properties;
    const level = structuredClone(this.state.level);
    const entity = level.entities.find(
      (item) => item.id === this.state.selectedId,
    );
    if (!draft || !entity) return;
    const oldId = entity.id;
    entity.id = draft.id;
    if (
      entity.type === "key" ||
      entity.type === "door" ||
      entity.type === "portal"
    )
      entity.color = draft.color;
    if (["switch", "gate", "bridge", "trap"].includes(entity.type))
      entity.active = draft.active;
    if (entity.type === "switch" || entity.type === "plate")
      entity.targets = draft.targets
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
    if (entity.type === "portal") {
      if (draft.target.trim()) entity.target = draft.target.trim();
      else delete entity.target;
    }
    if (entity.type === "cat") {
      const points = draft.route
        .split(";")
        .map((value) => value.trim().split(",").map(Number));
      if (
        points.some(
          (p) => p.length !== 2 || p.some((n) => !Number.isInteger(n) || n < 0),
        )
      ) {
        this.update({ issues: [{ code: "route", path: oldId }] });
        return;
      }
      entity.route = points.map(([x, y]) => ({ x, y }));
      if (entity.route[0]) Object.assign(entity, entity.route[0]);
    }
    if (oldId !== entity.id) {
      level.entities.forEach((item) => {
        if (item.target === oldId) item.target = entity.id;
        if (item.targets)
          item.targets = item.targets.map((target) =>
            target === oldId ? entity.id : target,
          );
      });
    }
    this.commit(level);
    this.select(entity, entity.id);
  }

  source(source: string) {
    this.update({ source });
  }

  applySource() {
    const validation = parseLevel(this.state.source);
    if (!validation.ok) {
      this.update({ issues: validation.issues, message: "editor.invalid" });
      return;
    }
    this.commit(validation.level);
  }

  async importFile(file: File) {
    if (file.size > 100000) {
      this.update({ message: "errors.file" });
      return;
    }
    try {
      const validation = parseLevel(await file.text());
      if (!validation.ok)
        this.update({ issues: validation.issues, message: "editor.invalid" });
      else this.commit(validation.level);
    } catch {
      this.update({ message: "errors.file" });
    }
  }

  undo() {
    this.travel(false);
  }
  redo() {
    this.travel(true);
  }
  private travel(forward: boolean) {
    const source = [...(forward ? this.state.future : this.state.history)];
    const level = source.pop();
    if (!level) return;
    this.cancel();
    this.update({
      level,
      visual: initialState(level),
      source: JSON.stringify(level, null, 2),
      history: forward ? [...this.state.history, this.state.level] : source,
      future: forward ? source : [...this.state.future, this.state.level],
      issues: [],
      message: null,
      result: null,
      selected: null,
      selectedId: null,
      properties: null,
    });
  }

  validate(): boolean {
    const validation = validateLevel(this.state.level);
    this.update({
      issues: validation.issues,
      message: validation.ok ? "editor.valid" : "editor.invalid",
    });
    return validation.ok;
  }

  test() {
    if (this.validate()) {
      this.cancel();
      this.playtest(structuredClone(this.state.level));
    }
  }

  cancel() {
    this.generation++;
    this.worker?.terminate();
    this.worker = null;
    this.pendingSolve?.(null);
    this.pendingSolve = null;
    if (this.state.solving || this.state.watching)
      this.update({ solving: false, watching: false });
  }

  async solve(): Promise<SolveResult | null> {
    this.cancel();
    if (!this.validate()) return null;
    this.update({ solving: true, result: null, message: "editor.solving" });
    return new Promise((resolve) => {
      this.pendingSolve = resolve;
      try {
        this.worker = new Worker(
          new URL("../services/solver.worker.ts", import.meta.url),
          { type: "module" },
        );
        this.worker.onmessage = (event) => {
          const result = event.data as SolveResult;
          this.worker?.terminate();
          this.worker = null;
          this.pendingSolve = null;
          if (
            !["solved", "impossible", "indeterminate"].includes(result.status)
          ) {
            this.update({
              solving: false,
              message: "editor.invalid",
              issues: event.data.error ?? [],
            });
            resolve(null);
            return;
          }
          const level = structuredClone(this.state.level);
          if (result.status === "solved")
            level.scoring = {
              optimalMoves: result.steps!,
              twoStarMoves: Math.ceil(result.steps! * 1.45),
            };
          this.update({
            level,
            result,
            solving: false,
            message: `editor.${result.status}`,
            source: JSON.stringify(level, null, 2),
          });
          resolve(result);
        };
        this.worker.onerror = () => {
          this.worker?.terminate();
          this.worker = null;
          this.pendingSolve = null;
          this.update({ solving: false, message: "editor.indeterminate" });
          resolve(null);
        };
        this.worker.postMessage(this.state.level);
      } catch {
        this.update({ solving: false, message: "editor.indeterminate" });
        this.pendingSolve = null;
        resolve(null);
      }
    });
  }

  async exportLevel() {
    const result =
      this.state.result?.status === "solved"
        ? this.state.result
        : await this.solve();
    if (result?.status === "solved")
      downloadJson(
        this.state.level,
        `level_${String(this.state.level.id).padStart(3, "0")}.json`,
      );
  }

  exportSolution() {
    if (this.state.result?.status === "solved")
      downloadJson(
        { levelId: this.state.level.id, ...this.state.result },
        `solution_${this.state.level.id}.json`,
      );
  }

  async watch() {
    if (this.state.result?.status !== "solved") return;
    const solution = [...this.state.result.solution];
    this.cancel();
    const generation = this.generation;
    let state = initialState(this.state.level);
    this.update({ visual: state, watching: true, message: "editor.watching" });
    for (const direction of solution) {
      const turn = move(this.state.level, state, direction);
      state = turn.state;
      for (const frame of turn.frames) {
        if (generation !== this.generation) return;
        this.update({ visual: frame.state });
        await new Promise((resolve) => setTimeout(resolve, 160));
      }
    }
    if (generation === this.generation)
      this.update({ watching: false, message: "editor.solved" });
  }
}
