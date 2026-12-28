import { initialState, move } from "./engine";
import { DELTAS, type Action, type Level } from "./types";

export function analyzeBoxRoute(level: Level, actions: Action[]) {
  let state = initialState(level);
  let pushes = 0;
  let turns = 0;
  const perBox: Record<string, number> = {};
  const directions = new Map<string, string>();
  for (const action of actions) {
    const next = move(level, state, action, false).state;
    for (const [id, point] of Object.entries(next.boxes)) {
      const before = state.boxes[id];
      if (before.x === point.x && before.y === point.y) continue;
      const direction = `${point.x - before.x},${point.y - before.y}`;
      if (directions.has(id) && directions.get(id) !== direction) turns++;
      directions.set(id, direction);
      perBox[id] = (perBox[id] ?? 0) + 1;
      pushes++;
    }
    state = next;
  }
  return { state, pushes, turns, perBox };
}

export function minimumBoxPushes(level: Level): number | null {
  const index = (point: { x: number; y: number }) =>
    point.y * level.width + point.x;
  const floor = new Set<number>();
  level.terrain.forEach((row, y) =>
    [...row].forEach((tile, x) => {
      if (tile !== "#") floor.add(y * level.width + x);
    }),
  );
  const goals = level.entities
    .filter((entity) => entity.type === "plate")
    .map(index);
  const boxes = level.entities
    .filter((entity) => entity.type === "box")
    .map(index)
    .sort((a, b) => a - b);
  if (!goals.length || goals.length !== boxes.length) return null;
  const offsets = Object.values(DELTAS).map(
    (delta) => delta.y * level.width + delta.x,
  );
  const portals = new Map(
    level.entities
      .filter((entity) => entity.type === "portal" && entity.target)
      .map((entity) => [
        index(entity),
        index(level.entities.find((target) => target.id === entity.target)!),
      ]),
  );
  const reachable = (mouse: number, occupied: number[]) => {
    const reached = new Set<number>();
    const pending = [mouse];
    while (pending.length) {
      const point = pending.pop()!;
      if (!floor.has(point) || occupied.includes(point) || reached.has(point))
        continue;
      reached.add(point);
      for (const offset of offsets) {
        if (offset === -1 && point % level.width === 0) continue;
        if (offset === 1 && point % level.width === level.width - 1) continue;
        pending.push(point + offset);
      }
      const portal = portals.get(point);
      if (portal !== undefined) pending.push(portal);
    }
    return reached;
  };
  const queue = [
    { boxes, region: reachable(index(level.start), boxes), pushes: 0 },
  ];
  const seen = new Set<string>();
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const node = queue[cursor];
    const signature = `${node.boxes.join(",")}:${Math.min(...node.region)}`;
    if (seen.has(signature)) continue;
    seen.add(signature);
    if (goals.every((goal) => node.boxes.includes(goal))) return node.pushes;
    for (const box of node.boxes) {
      for (const offset of offsets) {
        if (
          Math.abs(offset) === 1 &&
          (box % level.width === 0 || box % level.width === level.width - 1)
        )
          continue;
        const beyond = box + offset;
        if (
          !node.region.has(box - offset) ||
          !floor.has(beyond) ||
          node.boxes.includes(beyond)
        )
          continue;
        const next = node.boxes
          .map((point) => (point === box ? beyond : point))
          .sort((a, b) => a - b);
        queue.push({
          boxes: next,
          region: reachable(box, next),
          pushes: node.pushes + 1,
        });
      }
    }
  }
  return null;
}
