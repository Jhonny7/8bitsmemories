import { readFile, writeFile } from "node:fs/promises";
import { solve } from "../../shared/solver";
import { validateLevel } from "../../shared/validation";
import {
  DELTAS,
  THEMES,
  type Entity,
  type Level,
  type Point,
} from "../../shared/types";

function createLevel(id: number, seed: number): Level {
  let value = seed;
  const random = () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
  const shuffle = <T>(values: T[]) => values.sort(() => random() - 0.5);
  const size = id <= 5 ? 9 : id <= 15 ? 11 : id < 23 ? 13 : 15;
  const grid = Array.from({ length: size }, () =>
    Array<string>(size).fill("#"),
  );
  const offsets = Object.values(DELTAS);
  const carve = (point: Point) => {
    grid[point.y][point.x] = ".";
    for (const delta of shuffle([...offsets])) {
      const next = { x: point.x + delta.x * 2, y: point.y + delta.y * 2 };
      if (
        next.x < 1 ||
        next.y < 1 ||
        next.x >= size - 1 ||
        next.y >= size - 1 ||
        grid[next.y][next.x] !== "#"
      )
        continue;
      grid[point.y + delta.y][point.x + delta.x] = ".";
      carve(next);
    }
  };
  carve({ x: 1, y: 1 });
  const walls: Point[] = [];
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      if (grid[y][x] === "#" && x % 2 !== y % 2) walls.push({ x, y });
    }
  }
  for (const point of shuffle(walls).slice(0, 1 + Math.floor(id / 10)))
    grid[point.y][point.x] = ".";
  const floor: Point[] = [];
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      if (grid[y][x] === ".") floor.push({ x, y });
    }
  }
  const neighbors = (point: Point) =>
    offsets
      .map((d) => ({ x: point.x + d.x, y: point.y + d.y }))
      .filter((p) => grid[p.y]?.[p.x] === ".");
  const tips = shuffle(
    floor.filter(
      (point) => neighbors(point).length === 1 && point.x + point.y > 4,
    ),
  );
  const exit = tips.shift() ?? { x: size - 2, y: size - 2 };
  const start = { x: 1, y: 1 };
  const used = new Set([`${start.x},${start.y}`, `${exit.x},${exit.y}`]);
  const entities: Entity[] = [];
  const reserve = (point: Point) => used.add(`${point.x},${point.y}`);
  const free = (point: Point) => !used.has(`${point.x},${point.y}`);
  const put = (
    type: Entity["type"],
    point: Point,
    extra: Partial<Entity> = {},
  ) => {
    const entity = {
      id: `${type}_${entities.length}`,
      type,
      ...point,
      ...extra,
    };
    entities.push(entity);
    reserve(point);
    return entity;
  };
  const pick = () => shuffle(floor.filter(free))[0];
  const corridors = () =>
    shuffle(floor.filter((p) => free(p) && p.x % 2 !== p.y % 2));
  if (id >= 6) {
    const gate = put("gate", exit);
    put("switch", pick(), { targets: [gate.id] });
  }
  if (id >= 21 && tips.length) {
    const plate = tips.find((tip) => {
      const box = neighbors(tip)[0];
      const behind = { x: box.x * 2 - tip.x, y: box.y * 2 - tip.y };
      return (
        free(tip) &&
        free(box) &&
        free(behind) &&
        grid[behind.y]?.[behind.x] === "."
      );
    });
    if (plate) {
      const gatePosition = neighbors(exit)[0];
      const gate = put("gate", gatePosition);
      put("plate", plate, { targets: [gate.id] });
      put("box", neighbors(plate)[0]);
    }
  }
  const colors = ["red", "blue", "green"] as const;
  const keyCount = id < 4 ? 0 : id < 10 ? 1 : id < 26 ? 2 : 3;
  for (const color of colors.slice(0, keyCount)) {
    const door = corridors()[0];
    if (!door) continue;
    put("door", door, { color });
    put("key", pick(), { color });
  }
  const jumping = id >= 8 && id % 3 !== 0;
  if (jumping) {
    const gaps = corridors().filter((p) => neighbors(p).length === 2);
    for (const gap of gaps.slice(0, id >= 18 ? 3 : 1)) {
      grid[gap.y][gap.x] = "~";
      reserve(gap);
    }
  }
  if (id >= 11) {
    for (const point of corridors().slice(0, id >= 26 ? 3 : 1))
      grid[point.y][point.x] = "f";
  }
  if (id >= 16) {
    for (const point of corridors().slice(0, 2)) grid[point.y][point.x] = "i";
  }
  if ([15, 18, 24, 27, 30].includes(id)) {
    const point = corridors()[0];
    if (point) {
      grid[point.y][point.x] = "~";
      const bridge = put("bridge", point);
      entities
        .find((entity) => entity.type === "switch")!
        .targets!.push(bridge.id);
    }
  }
  if (id >= 19) {
    const point = shuffle(
      floor.filter((p) => free(p) && neighbors(p).some(free)),
    )[0];
    if (point) {
      const next = neighbors(point).find(free)!;
      put("cat", point, { route: [point, next] });
      reserve(next);
    }
  }
  if (id >= 26) {
    const first = put("portal", pick());
    const second = put("portal", pick(), { target: first.id });
    first.target = second.id;
  }
  if (id >= 13) {
    for (let index = 0; index < (id >= 25 ? 2 : 1); index++)
      put("trap", pick());
  }
  const cheeseCount = id < 6 ? 3 : id < 16 ? 4 : id >= 23 && id < 30 ? 4 : 5;
  for (let index = 0; index < cheeseCount; index++) {
    const point = shuffle([...tips.filter(free), ...floor.filter(free)])[0];
    put("cheese", point);
  }
  const world = Math.floor((id - 1) / 5) + 1;
  return {
    schemaVersion: 1,
    id,
    nameKey: `levels.${id}.name`,
    descriptionKey: `levels.${id}.description`,
    world,
    theme: THEMES[world - 1],
    difficulty: Math.min(5, Math.ceil(id / 6)),
    width: size,
    height: size,
    terrain: grid.map((row) => row.join("")),
    start,
    exit,
    entities,
    objective: "collect_all_and_exit",
    rules: { allowUndo: false, allowJump: jumping },
    scoring: { optimalMoves: null, twoStarMoves: null },
    nextLevel: id < 30 ? id + 1 : null,
  };
}

const from = Number(process.argv[2] ?? 1);
let previous =
  from > 1
    ? JSON.parse(
        await readFile(
          `public/levels/level_${String(from - 1).padStart(3, "0")}.json`,
          "utf8",
        ),
      ).scoring.optimalMoves
    : 23;
for (let id = from; id <= 30; id++) {
  let accepted = false;
  for (let attempt = 0; attempt < 1000; attempt++) {
    const level = createLevel(id, id * 100000 + attempt + 1);
    if (attempt > 0 && attempt % 50 === 0) console.log(`Searching ${id}: ${attempt} candidates`);
    if (!validateLevel(level).ok) continue;
    if (id >= 21 && !level.entities.some((entity) => entity.type === "box")) continue;
    const result = solve(level, { maxMs: 3500, maxStates: 60000 });
    const floor = Math.max(previous + 1, 24 + id * 2);
    if (
      result.status !== "solved" ||
      result.steps! < floor ||
      result.steps! > floor + 5
    )
      continue;
    if (
      level.rules.allowJump &&
      !result.solution.some((action) => action.startsWith("jump:"))
    )
      continue;
    level.scoring = {
      optimalMoves: result.steps!,
      twoStarMoves: Math.ceil(result.steps! * 1.45),
    };
    await writeFile(
      `public/levels/level_${String(id).padStart(3, "0")}.json`,
      JSON.stringify(level, null, 2) + "\n",
    );
    previous = result.steps!;
    console.log(
      `${id}: ${result.steps} steps, ${result.explored} states, seed ${id * 100000 + attempt + 1}`,
    );
    accepted = true;
    break;
  }
  if (!accepted) throw new Error(`No candidate for ${id}`);
}
