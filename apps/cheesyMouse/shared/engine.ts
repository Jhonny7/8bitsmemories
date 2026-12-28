import {
  DELTAS,
  OPPOSITE,
  type Action,
  type Direction,
  type Entity,
  type Frame,
  type GameState,
  type Level,
  type Point,
  type Turn,
  type Cue,
  same,
} from "./types";

export function initialState(level: Level): GameState {
  return {
    mouse: { ...level.start },
    facing: "down",
    remaining: level.entities
      .filter((e) => e.type === "cheese")
      .map((e) => e.id),
    collectedKeys: [],
    inventory: { red: 0, blue: 0, green: 0, yellow: 0 },
    opened: [],
    boxes: Object.fromEntries(
      level.entities
        .filter((e) => e.type === "box")
        .map((e) => [e.id, { x: e.x, y: e.y }]),
    ),
    broken: [],
    switches: level.entities
      .filter((e) => e.type === "switch" && e.active)
      .map((e) => e.id)
      .sort(),
    cats: Object.fromEntries(
      level.entities.filter((e) => e.type === "cat").map((e) => [e.id, 0]),
    ),
    moves: 0,
    status: "playing",
    reason: null,
  };
}

export function terrainAt(level: Level, p: Point): string {
  return level.terrain[p.y]?.[p.x] ?? "#";
}

export function mechanismActive(
  level: Level,
  state: GameState,
  entity: Entity,
): boolean {
  const powered = level.entities.some(
    (input) =>
      input.targets?.includes(entity.id) &&
      (input.type === "switch"
        ? state.switches.includes(input.id)
        : input.type === "plate" &&
          (same(input, state.mouse) ||
            Object.values(state.boxes).some((box) => same(box, input)))),
  );
  return (entity.active ?? entity.type === "trap") !== powered;
}

function blocked(
  level: Level,
  state: GameState,
  p: Point,
  canUnlock = true,
): boolean {
  const terrain = terrainAt(level, p);
  if (terrain === "#" || state.broken.includes(p.y * level.width + p.x))
    return true;
  const bridge = level.entities.find((e) => e.type === "bridge" && same(e, p));
  if (terrain === "~" && (!bridge || !mechanismActive(level, state, bridge)))
    return true;
  return level.entities.some(
    (e) =>
      same(e, p) &&
      ((e.type === "gate" && !mechanismActive(level, state, e)) ||
        (e.type === "door" &&
          !state.opened.includes(e.id) &&
          (!canUnlock || !state.inventory[e.color!]))),
  );
}

export function stateKey(state: GameState): string {
  return JSON.stringify([
    state.mouse,
    state.remaining,
    state.collectedKeys,
    state.inventory,
    state.opened,
    state.boxes,
    state.broken,
    state.switches,
    state.cats,
    state.status,
  ]);
}

export function move(
  level: Level,
  previous: GameState,
  action: Action,
  animate = true,
): Turn {
  if (previous.status !== "playing")
    return { state: previous, frames: [], moved: false };
  const jumping = action.startsWith("jump:");
  const pulling = action.startsWith("pull:");
  const requested = (
    jumping || pulling ? action.slice(5) : action
  ) as Direction;
  if (
    (jumping && !level.rules.allowJump) ||
    (pulling && !level.rules.allowPull)
  )
    return { state: previous, frames: [], moved: false };
  const pullOffset = DELTAS[requested];
  const pulled = pulling
    ? Object.entries(previous.boxes).find(([, position]) =>
        same(position, {
          x: previous.mouse.x - pullOffset.x,
          y: previous.mouse.y - pullOffset.y,
        }),
      )
    : undefined;
  if (
    pulling &&
    (!pulled ||
      terrainAt(level, previous.mouse) === "f" ||
      blocked(level, previous, pulled[1], false) ||
      Object.values(previous.boxes).some((box) =>
        same(box, {
          x: previous.mouse.x + pullOffset.x,
          y: previous.mouse.y + pullOffset.y,
        }),
      ))
  )
    return { state: previous, frames: [], moved: false };
  const state = structuredClone(previous);
  const frames: Frame[] = [];
  const pushed = new Set<string>();
  const teleported = new Set<string>();
  const seen = new Set<string>();
  let direction = requested;
  let cues: Cue[] = [];
  let steps = 0;
  let jumpingEntry = jumping;
  const capture = () => {
    steps++;
    if (animate)
      frames.push({ state: structuredClone(state), cues: [...cues] });
    cues = [];
  };
  const lose = (reason: GameState["reason"]) => {
    if (state.status !== "playing") return;
    state.status = "lost";
    state.reason = reason;
    cues.push(reason ?? "trap", "lose");
  };
  const checkHazards = () => {
    if (
      level.entities.some(
        (e) =>
          e.type === "trap" &&
          same(e, state.mouse) &&
          mechanismActive(level, state, e),
      )
    )
      lose("trap");
    if (
      level.entities.some(
        (e) =>
          e.type === "cat" && same(e.route![state.cats[e.id]], state.mouse),
      )
    )
      lose("cat");
    const bridge = level.entities.find(
      (e) => e.type === "bridge" && same(e, state.mouse),
    );
    if (
      terrainAt(level, state.mouse) === "~" &&
      (!bridge || !mechanismActive(level, state, bridge))
    )
      lose("fall");
  };
  const leave = () => {
    if (terrainAt(level, state.mouse) === "f") {
      state.broken.push(state.mouse.y * level.width + state.mouse.x);
      state.broken.sort((a, b) => a - b);
      cues.push("fragile");
    }
  };
  const enter = (
    next: Point,
    isPortal = false,
    pullingId?: string,
  ): boolean => {
    if (blocked(level, state, next)) return false;
    const plates = level.entities.filter((entity) => entity.type === "plate");
    const weighted = (point: Point) =>
      same(point, state.mouse) ||
      Object.values(state.boxes).some((box) => same(point, box));
    const previousPlates = plates.map(weighted);
    const mechanisms = level.entities.filter(
      (entity) => entity.type === "gate" || entity.type === "bridge",
    );
    const previousMechanisms = mechanisms.map((entity) =>
      mechanismActive(level, state, entity),
    );
    const box = Object.entries(state.boxes).find(([, position]) =>
      same(position, next),
    );
    if (box) {
      if (isPortal || pushed.has(box[0])) return false;
      const beyond = {
        x: next.x + DELTAS[direction].x,
        y: next.y + DELTAS[direction].y,
      };
      if (
        blocked(level, state, beyond) ||
        Object.values(state.boxes).some((p) => same(p, beyond))
      )
        return false;
      const door = level.entities.find(
        (e) =>
          e.type === "door" && same(e, beyond) && !state.opened.includes(e.id),
      );
      if (
        door ||
        level.entities.some(
          (e) => e.type === "cat" && same(e.route![state.cats[e.id]], beyond),
        )
      )
        return false;
      state.boxes[box[0]] = beyond;
      pushed.add(box[0]);
      cues.push("box");
    }
    const door = level.entities.find(
      (e) => e.type === "door" && same(e, next) && !state.opened.includes(e.id),
    );
    if (door) {
      state.inventory[door.color!]--;
      state.opened.push(door.id);
      state.opened.sort();
      cues.push("door");
    }
    if (pullingId) {
      state.boxes[pullingId] = { ...state.mouse };
      pushed.add(pullingId);
      cues.push("box");
    }
    leave();
    if (!isPortal) {
      state.moves += jumpingEntry ? 2 : 1;
      cues.unshift("move");
    }
    state.mouse = next;
    state.facing = pullingId ? OPPOSITE[direction] : direction;
    for (const entity of level.entities.filter((e) => same(e, next))) {
      if (entity.type === "cheese" && state.remaining.includes(entity.id)) {
        state.remaining = state.remaining.filter((id) => id !== entity.id);
        cues.push("cheese");
      }
      if (entity.type === "key" && !state.collectedKeys.includes(entity.id)) {
        state.collectedKeys.push(entity.id);
        state.collectedKeys.sort();
        state.inventory[entity.color!]++;
        cues.push("key");
      }
      if (entity.type === "switch") {
        state.switches = state.switches.includes(entity.id)
          ? state.switches.filter((id) => id !== entity.id)
          : [...state.switches, entity.id].sort();
        cues.push("switch");
      }
    }
    if (
      plates.some((plate, index) => weighted(plate) !== previousPlates[index])
    )
      cues.push("plate");
    mechanisms.forEach((entity, index) => {
      if (mechanismActive(level, state, entity) !== previousMechanisms[index])
        cues.push(entity.type as "gate" | "bridge");
    });
    checkHazards();
    return true;
  };

  const delta = DELTAS[direction];
  const distance = jumping ? 2 : 1;
  const landing = {
    x: state.mouse.x + delta.x * distance,
    y: state.mouse.y + delta.y * distance,
  };
  const crossed = { x: state.mouse.x + delta.x, y: state.mouse.y + delta.y };
  if (
    jumping &&
    (terrainAt(level, crossed) === "#" ||
      level.entities.some(
        (entity) =>
          same(entity, crossed) &&
          (entity.type === "door" || entity.type === "gate"),
      ) ||
      Object.values(state.boxes).some(
        (box) => same(box, crossed) || same(box, landing),
      ))
  )
    return { state: previous, frames: [], moved: false };
  if (!enter(landing, false, pulled?.[0]))
    return { state: previous, frames: [], moved: false };
  if (pulling && blocked(level, state, previous.mouse, false))
    return { state: previous, frames: [], moved: false };
  jumpingEntry = false;
  capture();

  while (state.status === "playing") {
    const signature =
      stateKey(state) +
      direction +
      [...teleported].join(",") +
      [...pushed].join(",");
    if (seen.has(signature) || steps > level.width * level.height * 12) {
      lose("loop");
      capture();
      break;
    }
    seen.add(signature);
    const portal = level.entities.find(
      (e) =>
        e.type === "portal" &&
        e.target &&
        same(e, state.mouse) &&
        !teleported.has(e.id),
    );
    if (portal) {
      const target = level.entities.find((e) => e.id === portal.target)!;
      teleported.add(portal.id);
      teleported.add(target.id);
      if (enter({ x: target.x, y: target.y }, true)) {
        cues.push("portal");
        capture();
        continue;
      }
    }
    const tile = terrainAt(level, state.mouse);
    const arrow = (
      { "^": "up", v: "down", "<": "left", ">": "right" } as const
    )[tile as "^"];
    if (tile !== "i" && !arrow) break;
    if (arrow) direction = arrow;
    const offset = DELTAS[direction];
    if (tile === "i") cues.push("ice");
    if (!enter({ x: state.mouse.x + offset.x, y: state.mouse.y + offset.y }))
      break;
    capture();
  }

  if (state.status === "playing") {
    for (const cat of level.entities.filter((e) => e.type === "cat")) {
      const route = cat.route!;
      const index = (state.cats[cat.id] + 1) % route.length;
      const next = route[index];
      if (
        !blocked(level, state, next, false) &&
        !Object.values(state.boxes).some((box) => same(box, next))
      )
        state.cats[cat.id] = index;
    }
    checkHazards();
    if (
      state.status === "playing" &&
      state.remaining.length === 0 &&
      same(state.mouse, level.exit)
    ) {
      state.status = "won";
      cues.push("win", "star", "unlock");
    }
    capture();
  }
  return { state, frames, moved: true };
}

export function stars(level: Level, moves: number): number {
  if (
    level.scoring.optimalMoves !== null &&
    moves <= level.scoring.optimalMoves
  )
    return 3;
  if (
    level.scoring.twoStarMoves !== null &&
    moves <= level.scoring.twoStarMoves
  )
    return 2;
  return 1;
}
