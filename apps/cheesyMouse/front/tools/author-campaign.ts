import { readFile, writeFile } from "node:fs/promises";
import { initialState, move } from "../../shared/engine";
import { analyzeBoxRoute, boxMoveLowerBound } from "../../shared/box-puzzle";
import { solve } from "../../shared/solver";
import { validateLevel } from "../../shared/validation";
import {
  DELTAS,
  THEMES,
  type Entity,
  type Level,
  type Point,
} from "../../shared/types";

const ROOMS = [
  [
    "#########",
    "###...###",
    "##....###",
    "#..#...##",
    "#.......#",
    "##..#..##",
    "###....##",
    "#########",
    "#########",
  ],
  [
    "#########",
    "##....###",
    "#.....###",
    "#..#..###",
    "#.......#",
    "##.#...##",
    "##....###",
    "#########",
    "#########",
  ],
  [
    "#########",
    "###...###",
    "#.....###",
    "#.#...###",
    "#.......#",
    "#...#..##",
    "##....###",
    "#########",
    "#########",
  ],
  [
    "#########",
    "##....###",
    "##..#.###",
    "#......##",
    "#.......#",
    "#.#...###",
    "#....####",
    "#########",
    "#########",
  ],
  [
    "#########",
    "#....####",
    "#..#...##",
    "#......##",
    "#.......#",
    "##..#..##",
    "##.....##",
    "#########",
    "#########",
  ],
  [
    "#########",
    "###....##",
    "##.....##",
    "#..#...##",
    "#.......#",
    "#....#.##",
    "###....##",
    "#########",
    "#########",
  ],
];

function createLevel(id: number, seed: number): Level | null {
  let value = seed;
  const random = () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
  const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)];
  const width = 13;
  const grid = ROOMS[(id - 1) % ROOMS.length].map((row) => [...(row + "####")]);
  const point = (position: number): Point => ({
    x: position % width,
    y: Math.floor(position / width),
  });
  const position = (p: Point) => p.y * width + p.x;
  const offsets = Object.values(DELTAS).map(
    (delta) => delta.y * width + delta.x,
  );
  const floor: number[] = [];
  grid.forEach((row, y) =>
    row.forEach((tile, x) => {
      if (tile === "." && x < 7) floor.push(y * width + x);
    }),
  );
  const goals: number[] = [];
  while (goals.length < 2) {
    const goal = pick(floor);
    if (
      !goals.includes(goal) &&
      offsets.some(
        (offset) =>
          floor.includes(goal + offset) && floor.includes(goal + offset * 2),
      )
    )
      goals.push(goal);
  }
  let boxes = [...goals];
  let mouse = pick(floor.filter((tile) => !boxes.includes(tile)));
  const reachable = () => {
    const reached = new Set<number>();
    const pending = [mouse];
    while (pending.length) {
      const tile = pending.pop()!;
      if (reached.has(tile) || !floor.includes(tile) || boxes.includes(tile))
        continue;
      reached.add(tile);
      for (const offset of offsets) pending.push(tile + offset);
    }
    return reached;
  };
  let previous = -1;
  let best = { boxes: [...boxes], mouse, distance: -1 };
  const distance = (a: number, b: number) => {
    const first = point(a);
    const second = point(b);
    return Math.abs(first.x - second.x) + Math.abs(first.y - second.y);
  };
  for (let step = 0; step < 100 + id * 3; step++) {
    const reached = reachable();
    const pulls = boxes.flatMap((box, boxIndex) =>
      offsets
        .filter(
          (offset) =>
            reached.has(box + offset) &&
            floor.includes(box + offset * 2) &&
            !boxes.includes(box + offset * 2),
        )
        .map((offset) => ({
          boxIndex,
          from: box,
          to: box + offset,
          mouse: box + offset * 2,
        })),
    );
    const candidates = pulls.filter((pull) => pull.to !== previous);
    if (!pulls.length) break;
    const pull = pick(candidates.length ? candidates : pulls);
    previous = pull.from;
    boxes[pull.boxIndex] = pull.to;
    mouse = pull.mouse;
    if (boxes.every((box) => goals.every((goal) => distance(box, goal) >= 3))) {
      const score = Math.min(
        distance(boxes[0], goals[0]) + distance(boxes[1], goals[1]),
        distance(boxes[0], goals[1]) + distance(boxes[1], goals[0]),
      );
      if (score >= best.distance)
        best = { boxes: [...boxes], mouse, distance: score };
    }
  }
  boxes = best.boxes;
  mouse = best.mouse;
  if (
    boxes.some((box) =>
      goals.some((goal) => {
        const a = point(box);
        const b = point(goal);
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 3;
      }),
    )
  )
    return null;
  for (let x = 7; x <= 11; x++) grid[4][x] = ".";
  grid[5][11] = ".";
  grid[6][11] = ".";
  const entities: Entity[] = [];
  goals.forEach((goal, index) => {
    entities.push({ id: `gate_${index}`, type: "gate", x: 8 + index, y: 4 });
    entities.push({
      id: `plate_${index}`,
      type: "plate",
      ...point(goal),
      targets: [`gate_${index}`],
    });
    entities.push({ id: `box_${index}`, type: "box", ...point(boxes[index]) });
  });
  const occupied = new Set([mouse, ...goals, ...boxes]);
  const free = () => floor.filter((tile) => !occupied.has(tile));
  const add = (type: Entity["type"], extra: Partial<Entity> = {}) => {
    const tile = pick(free());
    if (tile === undefined) return null;
    occupied.add(tile);
    const entity = {
      id: `${type}_${entities.length}`,
      type,
      ...point(tile),
      ...extra,
    };
    entities.push(entity);
    return entity;
  };
  if (id >= 6) {
    entities.push({ id: "switch_gate", type: "gate", x: 7, y: 4 });
    add("switch", { targets: ["switch_gate"] });
  }
  const jumping = id >= 8 && id % 3 !== 0;
  if (jumping) grid[4][10] = "~";
  if (id >= 16) {
    const tile = pick(free());
    grid[Math.floor(tile / width)][tile % width] = "i";
    occupied.add(tile);
  }
  if (id >= 21) {
    const candidates = free().filter((tile) =>
      offsets.some((offset) => free().includes(tile + offset)),
    );
    if (candidates.length) {
      const tile = pick(candidates);
      const neighbor = pick(
        offsets
          .map((offset) => tile + offset)
          .filter((next) => free().includes(next)),
      );
      occupied.add(tile);
      occupied.add(neighbor);
      entities.push({
        id: "cat",
        type: "cat",
        ...point(tile),
        route: [point(tile), point(neighbor)],
      });
    }
  }
  if (id >= 26) {
    const first = add("portal");
    const second = add("portal", { target: first?.id });
    if (first && second) first.target = second.id;
  }
  entities.push({ id: "cheese_plate", type: "cheese", ...point(goals[0]) });
  entities.push({ id: "cheese_exit", type: "cheese", x: 11, y: 4 });
  entities.push({ id: "cheese_home", type: "cheese", x: 11, y: 6 });
  const world = Math.floor((id - 1) / 5) + 1;
  const level: Level = {
    schemaVersion: 1,
    id,
    nameKey: `levels.${id}.name`,
    descriptionKey: `levels.${id}.description`,
    world,
    theme: THEMES[world - 1],
    difficulty: Math.min(5, 2 + Math.floor((id - 1) / 7)),
    width,
    height: grid.length,
    terrain: grid.map((row) => row.join("")),
    start: point(mouse),
    exit: { x: 11, y: 6 },
    entities,
    objective: "collect_all_and_exit",
    rules: { allowUndo: false, allowJump: jumping, allowPull: true },
    scoring: { optimalMoves: null, twoStarMoves: null },
    nextLevel: id < 30 ? id + 1 : null,
  };
  const rotate = (p: Point): Point => ({ x: p.y, y: p.x });
  return {
    ...level,
    width: level.height,
    height: level.width,
    terrain: Array.from({ length: level.width }, (_, y) =>
      Array.from({ length: level.height }, (_, x) => level.terrain[x][y]).join(
        "",
      ),
    ),
    start: rotate(level.start),
    exit: rotate(level.exit),
    entities: level.entities.map((entity) => ({
      ...entity,
      ...rotate(entity),
      ...(entity.route ? { route: entity.route.map(rotate) } : {}),
    })),
  };
}

const from = Number(process.argv[2] ?? 1);
const until = Number(process.argv[3] ?? 30);
const metricsPath = "public/levels/puzzle-metrics.json";
let metrics: Record<
  string,
  { minimumBoxMoves: number; boxMoves: number; turns: number; seed: number }
> = {};
try {
  metrics = JSON.parse(await readFile(metricsPath, "utf8"));
} catch {}
for (let id = from; id <= until; id++) {
  let accepted = false;
  const threshold = 6;
  for (let attempt = 1; attempt <= 1500; attempt++) {
    if (attempt % 100 === 0) console.log(`Searching ${id}: ${attempt}`);
    const seed = id * 100000 + attempt;
    const level = createLevel(id, seed);
    if (!level || !validateLevel(level).ok) continue;
    const minimumBoxMoves = boxMoveLowerBound(level);
    if (
      minimumBoxMoves === null ||
      minimumBoxMoves < threshold ||
      minimumBoxMoves > threshold + 8
    )
      continue;
    const result = solve(level, { maxMs: 8500, maxStates: 150000 });
    if (result.status !== "solved") continue;
    if (id >= 11 && id <= 15) {
      let preview = initialState(level);
      const visits = new Map<string, number>();
      const boxTiles = new Set(
        Object.values(preview.boxes).map((p) => `${p.x},${p.y}`),
      );
      let previousMouse = `${preview.mouse.x},${preview.mouse.y}`;
      for (const action of result.solution) {
        const turn = move(level, preview, action);
        for (const frame of turn.frames) {
          const tile = `${frame.state.mouse.x},${frame.state.mouse.y}`;
          if (tile !== previousMouse)
            visits.set(tile, (visits.get(tile) ?? 0) + 1);
          previousMouse = tile;
          Object.values(frame.state.boxes).forEach((p) =>
            boxTiles.add(`${p.x},${p.y}`),
          );
        }
        preview = turn.state;
      }
      const available = level.terrain
        .flatMap((row, y) => [...row].map((_, x) => `${x},${y}`))
        .map((tile): [string, number] => [tile, visits.get(tile) ?? 0])
        .sort((a, b) => b[1] - a[1]);
      const candidate = available.find(([tile, count]) => {
        const [x, y] = tile.split(",").map(Number);
        return (
          count <= 1 &&
          x <= 6 &&
          y <= 6 &&
          level.terrain[y][x] === "." &&
          !boxTiles.has(tile) &&
          !level.entities.some((entity) => entity.x === x && entity.y === y) &&
          !(level.start.x === x && level.start.y === y)
        );
      });
      if (!candidate) continue;
      const [x, y] = candidate[0].split(",").map(Number);
      level.terrain[y] =
        level.terrain[y].slice(0, x) + "f" + level.terrain[y].slice(x + 1);
    }
    const { state, boxMoves, turns, perBox } = analyzeBoxRoute(
      level,
      result.solution,
    );
    if (
      state.status !== "won" ||
      state.moves !== result.steps ||
      turns < 3 ||
      Object.values(perBox).some((count) => count < 4)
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
    metrics[id] = { minimumBoxMoves, boxMoves, turns, seed };
    await writeFile(metricsPath, JSON.stringify(metrics, null, 2) + "\n");
    console.log(
      `${id}: minimum ${minimumBoxMoves} boxMoves; ${boxMoves} boxMoves and ${turns} direction changes in ${result.steps} steps; seed ${seed}`,
    );
    accepted = true;
    break;
  }
  if (!accepted) throw new Error(`No tactical puzzle found for ${id}`);
}
