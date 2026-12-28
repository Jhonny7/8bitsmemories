import { COLORS, THEMES, type Level, type Point, same } from "./types";

export interface Issue {
  code: string;
  path: string;
}

export type Validation =
  { ok: true; level: Level; issues: [] } | { ok: false; issues: Issue[] };

const object = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= min &&
  value <= max;
const key = (value: unknown): value is string =>
  typeof value === "string" && /^[a-zA-Z][a-zA-Z0-9_.-]{0,79}$/.test(value);
const types = [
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
];
const surface = new Set(["plate", "switch", "trap", "bridge", "portal"]);
const levelFields = [
  "schemaVersion",
  "id",
  "nameKey",
  "descriptionKey",
  "world",
  "theme",
  "difficulty",
  "width",
  "height",
  "terrain",
  "start",
  "exit",
  "entities",
  "objective",
  "rules",
  "scoring",
  "nextLevel",
];
const entityFields = [
  "id",
  "type",
  "x",
  "y",
  "color",
  "targets",
  "target",
  "active",
  "route",
];
const only = (value: Record<string, unknown>, fields: string[]) =>
  Object.keys(value).every((field) => fields.includes(field));

export function validateLevel(input: unknown): Validation {
  const issues: Issue[] = [];
  const add = (code: string, path: string) => {
    issues.push({ code, path });
  };
  if (!object(input))
    return { ok: false, issues: [{ code: "structure", path: "$" }] };
  if (
    input.schemaVersion !== 1 ||
    input.objective !== "collect_all_and_exit" ||
    !only(input, levelFields)
  )
    add("structure", "$");
  if (!integer(input.id, 1, 1000000) || input.id === input.nextLevel)
    add("id", "id");
  if (!key(input.nameKey) || !key(input.descriptionKey))
    add("translationKey", "nameKey/descriptionKey");
  if (
    !integer(input.world, 1, 6) ||
    input.theme !== THEMES[Number(input.world) - 1]
  )
    add("world", "world/theme");
  if (!integer(input.difficulty, 1, 5)) add("structure", "difficulty");
  if (!integer(input.width, 5, 15) || !integer(input.height, 5, 15))
    add("dimensions", "width/height");
  if (issues.length) return { ok: false, issues };

  const width = input.width as number;
  const height = input.height as number;
  const validPoint = (value: unknown): boolean =>
    object(value) &&
    integer(value.x, 0, width - 1) &&
    integer(value.y, 0, height - 1);
  if (
    !Array.isArray(input.terrain) ||
    input.terrain.length !== height ||
    input.terrain.some(
      (row) =>
        typeof row !== "string" ||
        row.length !== width ||
        !/^[#.fi~^v<>]+$/.test(row),
    )
  )
    add("terrain", "terrain");
  if (
    !validPoint(input.start) ||
    !validPoint(input.exit) ||
    !object(input.start) ||
    !object(input.exit) ||
    !only(input.start, ["x", "y"]) ||
    !only(input.exit, ["x", "y"])
  )
    add("position", "start/exit");
  if (
    !object(input.rules) ||
    typeof input.rules.allowUndo !== "boolean" ||
    (input.rules.allowJump !== undefined &&
      typeof input.rules.allowJump !== "boolean") ||
    (input.rules.allowPull !== undefined &&
      typeof input.rules.allowPull !== "boolean") ||
    !only(input.rules, ["allowUndo", "allowJump", "allowPull"])
  )
    add("structure", "rules");
  if (
    !object(input.scoring) ||
    !only(input.scoring, ["optimalMoves", "twoStarMoves"]) ||
    ![input.scoring.optimalMoves, input.scoring.twoStarMoves].every(
      (value) => value === null || integer(value, 1, 100000),
    )
  )
    add("scoring", "scoring");
  else if (
    (input.scoring.optimalMoves === null) !==
      (input.scoring.twoStarMoves === null) ||
    Number(input.scoring.optimalMoves) > Number(input.scoring.twoStarMoves)
  )
    add("scoring", "scoring");
  if (input.nextLevel !== null && !integer(input.nextLevel, 1, 1000000))
    add("id", "nextLevel");
  if (
    !Array.isArray(input.entities) ||
    input.entities.length < 1 ||
    input.entities.length > 225
  )
    add("entities", "entities");
  if (issues.length) return { ok: false, issues };

  const ids = new Set<string>();
  const raw = input.entities as unknown[];
  raw.forEach((entity, index) => {
    const path = `entities[${index}]`;
    if (
      !object(entity) ||
      !key(entity.id) ||
      !types.includes(String(entity.type)) ||
      !validPoint(entity) ||
      !only(entity, entityFields)
    ) {
      add("entity", path);
      return;
    }
    if (ids.has(entity.id)) add("duplicate", path);
    ids.add(entity.id);
    if (
      entity.type === "key" ||
      entity.type === "door" ||
      entity.color !== undefined
    ) {
      if (
        !COLORS.includes(entity.color as (typeof COLORS)[number]) ||
        !["key", "door", "portal"].includes(String(entity.type))
      )
        add("color", path);
    }
    if (
      entity.active !== undefined &&
      (typeof entity.active !== "boolean" ||
        !["switch", "gate", "bridge", "trap"].includes(String(entity.type)))
    )
      add("entity", path);
    if (
      entity.type === "switch" ||
      entity.type === "plate" ||
      entity.targets !== undefined
    ) {
      if (
        !["switch", "plate"].includes(String(entity.type)) ||
        !Array.isArray(entity.targets) ||
        !entity.targets.length ||
        entity.targets.some((id) => !key(id)) ||
        new Set(entity.targets).size !== entity.targets.length
      )
        add("connection", path);
    }
    if (
      entity.target !== undefined &&
      (entity.type !== "portal" || !key(entity.target))
    )
      add("portal", path);
    if (entity.type === "cat" || entity.route !== undefined) {
      if (
        entity.type !== "cat" ||
        !Array.isArray(entity.route) ||
        entity.route.length < 2 ||
        entity.route.length > 100 ||
        entity.route.some(
          (point) =>
            !validPoint(point) || !object(point) || !only(point, ["x", "y"]),
        )
      )
        add("route", path);
    }
  });
  if (issues.length) return { ok: false, issues };

  const level = input as unknown as Level;
  const ground = (point: Point) => level.terrain[point.y][point.x] !== "#";
  if (
    !ground(level.start) ||
    !ground(level.exit) ||
    same(level.start, level.exit) ||
    level.terrain[level.start.y][level.start.x] === "~"
  )
    add("position", "start/exit");
  if (!level.entities.some((entity) => entity.type === "cheese"))
    add("cheese", "entities");
  for (const entity of level.entities) {
    const path = entity.id;
    if (!ground(entity)) add("position", path);
    if (
      same(entity, level.start) &&
      !["plate", "switch", "bridge"].includes(entity.type)
    )
      add("unsafe", path);
    if (
      (entity.type === "switch" || entity.type === "plate") &&
      entity.targets!.some(
        (id) =>
          !level.entities.some(
            (target) =>
              target.id === id &&
              ["gate", "bridge", "trap"].includes(target.type),
          ),
      )
    )
      add("connection", path);
    if (
      entity.type === "door" &&
      !level.entities.some(
        (item) => item.type === "key" && item.color === entity.color,
      )
    )
      add("key", path);
    if (
      entity.type === "portal" &&
      ((entity.target &&
        (entity.target === entity.id ||
          !level.entities.some(
            (item) => item.type === "portal" && item.id === entity.target,
          ))) ||
        (!entity.target &&
          !level.entities.some(
            (item) => item.type === "portal" && item.target === entity.id,
          )))
    )
      add("portal", path);
    if (entity.type === "bridge" && level.terrain[entity.y][entity.x] !== "~")
      add("position", path);
    if (entity.type === "cat") {
      const route = entity.route!;
      if (
        !same(route[0], entity) ||
        route.some(
          (point, i) =>
            !ground(point) ||
            Math.abs(point.x - route[(i + 1) % route.length].x) +
              Math.abs(point.y - route[(i + 1) % route.length].y) !==
              1,
        )
      )
        add("route", path);
    }
    const overlaps = level.entities.filter(
      (item) => item.id !== entity.id && same(item, entity),
    );
    if (
      overlaps.some(
        (item) => surface.has(item.type) === surface.has(entity.type),
      )
    )
      add("overlap", path);
    if (entity.type === "box" && same(entity, level.exit)) add("overlap", path);
  }

  if (issues.length) return { ok: false, issues };
  const reachable = new Set<string>();
  const pending: Point[] = [level.start];
  while (pending.length) {
    const point = pending.pop()!;
    const signature = `${point.x},${point.y}`;
    if (reachable.has(signature)) continue;
    reachable.add(signature);
    for (const delta of [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: -1 },
    ]) {
      const next = { x: point.x + delta.x, y: point.y + delta.y };
      if (
        next.x >= 0 &&
        next.y >= 0 &&
        next.x < width &&
        next.y < height &&
        ground(next) &&
        !reachable.has(`${next.x},${next.y}`)
      )
        pending.push(next);
      const landing = { x: point.x + delta.x * 2, y: point.y + delta.y * 2 };
      if (
        level.rules.allowJump &&
        next.x >= 0 &&
        next.y >= 0 &&
        next.x < width &&
        next.y < height &&
        ground(next) &&
        landing.x >= 0 &&
        landing.y >= 0 &&
        landing.x < width &&
        landing.y < height &&
        ground(landing)
      )
        pending.push(landing);
    }
    const portal = level.entities.find(
      (entity) =>
        entity.type === "portal" && entity.target && same(entity, point),
    );
    if (portal)
      pending.push(
        level.entities.find((entity) => entity.id === portal.target)!,
      );
  }
  for (const entity of level.entities) {
    if (!reachable.has(`${entity.x},${entity.y}`))
      add("unreachable", entity.id);
  }
  if (!reachable.has(`${level.exit.x},${level.exit.y}`))
    add("unreachable", "exit");
  return issues.length
    ? { ok: false, issues }
    : { ok: true, level, issues: [] };
}

export function parseLevel(text: string): Validation {
  if (text.length > 100000)
    return { ok: false, issues: [{ code: "size", path: "$" }] };
  try {
    return validateLevel(JSON.parse(text));
  } catch {
    return { ok: false, issues: [{ code: "json", path: "$" }] };
  }
}
