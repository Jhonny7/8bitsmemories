import { initialState, move, stateKey } from "./engine";
import { DIRECTIONS, type Action, type GameState, type Level } from "./types";

export interface SolveResult {
  status: "solved" | "impossible" | "indeterminate";
  solution: Action[];
  steps: number | null;
  explored: number;
  elapsedMs: number;
}

interface Node {
  state: GameState;
  parent: number;
  direction?: Action;
}

function searchKey(state: GameState): string {
  const boxes = Object.values(state.boxes).sort(
    (a, b) => a.y - b.y || a.x - b.x,
  );
  return stateKey({
    ...state,
    boxes: Object.fromEntries(boxes.map((point, index) => [index, point])),
  });
}

export function solve(
  level: Level,
  options: { maxStates?: number; maxMs?: number } = {},
): SolveResult {
  const started = performance.now();
  const actions: Action[] = [...DIRECTIONS];
  if (level.rules.allowJump)
    actions.push(...DIRECTIONS.map((direction): Action => `jump:${direction}`));
  if (level.rules.allowPull)
    actions.push(...DIRECTIONS.map((direction): Action => `pull:${direction}`));
  const maxStates = options.maxStates ?? 180000;
  const maxMs = options.maxMs ?? 12000;
  const nodes: Node[] = [{ state: initialState(level), parent: -1 }];
  const best = new Map([[searchKey(nodes[0].state), 0]]);
  const heap: number[] = [0];
  const before = (a: number, b: number) =>
    nodes[a].state.moves < nodes[b].state.moves ||
    (nodes[a].state.moves === nodes[b].state.moves && a < b);
  const push = (index: number) => {
    heap.push(index);
    let cursor = heap.length - 1;
    while (cursor > 0) {
      const parent = Math.floor((cursor - 1) / 2);
      if (!before(heap[cursor], heap[parent])) break;
      [heap[cursor], heap[parent]] = [heap[parent], heap[cursor]];
      cursor = parent;
    }
  };
  const pop = () => {
    const first = heap[0];
    const last = heap.pop()!;
    if (!heap.length) return first;
    heap[0] = last;
    let cursor = 0;
    while (cursor * 2 + 1 < heap.length) {
      const left = cursor * 2 + 1;
      const right = left + 1;
      const child =
        right < heap.length && before(heap[right], heap[left]) ? right : left;
      if (!before(heap[child], heap[cursor])) break;
      [heap[cursor], heap[child]] = [heap[child], heap[cursor]];
      cursor = child;
    }
    return first;
  };
  const result = (
    status: SolveResult["status"],
    solution: Action[] = [],
    steps: number | null = null,
  ): SolveResult => ({
    status,
    solution,
    steps,
    explored: best.size,
    elapsedMs: Math.round(performance.now() - started),
  });
  while (heap.length) {
    if (
      best.size >= maxStates ||
      nodes.length >= maxStates * 4 ||
      performance.now() - started >= maxMs
    )
      return result("indeterminate");
    const index = pop();
    const node = nodes[index];
    if (node.state.moves !== best.get(searchKey(node.state))) continue;
    if (node.state.status === "won") {
      const path: Action[] = [];
      let cursor = index;
      while (nodes[cursor].parent !== -1) {
        path.push(nodes[cursor].direction!);
        cursor = nodes[cursor].parent;
      }
      return result("solved", path.reverse(), node.state.moves);
    }
    for (const direction of actions) {
      const turn = move(level, node.state, direction, false);
      if (!turn.moved || turn.state.status === "lost") continue;
      const key = searchKey(turn.state);
      if ((best.get(key) ?? Infinity) <= turn.state.moves) continue;
      best.set(key, turn.state.moves);
      nodes.push({ state: turn.state, parent: index, direction });
      push(nodes.length - 1);
    }
  }
  return result("impossible");
}
