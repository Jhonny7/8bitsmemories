import { GROUND_Y, scenarioById } from "./catalog";
import { between, random } from "./random";
import type { MatchState } from "./types";

export function spawnNpc(state: MatchState, x = 1010, feeder = false): void {
  const scenario = scenarioById(state.scenarioId);
  const type = feeder ? 3 : Math.floor(random(state) * 3);
  const direction = random(state) > 0.5 ? 1 : -1;
  const speed = scenario.npcSpeed * (type === 2 ? 1.85 : type === 1 ? 1.35 : 1);
  state.npcs.push({
    id: state.nextEntityId++,
    x,
    y: GROUND_Y - 23,
    vx: feeder ? 0 : direction * speed,
    type,
    feeder,
    hitBy: null,
    hitAt: -10000,
    radius: type === 2 ? 24 : 19,
  });
}

export function spawnFood(state: MatchState, x = 1010): void {
  const scenario = scenarioById(state.scenarioId);
  const type = random(state) > 0.7 ? Math.floor(random(state) * 8) : scenario.foodType;
  let feeder = state.npcs.filter((npc) => npc.feeder).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  if (!feeder || Math.abs(feeder.x - x) > 420) {
    spawnNpc(state, x, true);
    feeder = state.npcs[state.npcs.length - 1];
  }
  const targetY = between(state, 205, 365);
  state.food.push({
    id: state.nextEntityId++,
    x,
    y: feeder.y - 36,
    type,
    value: [24, 28, 32, 38, 30, 22, 40, 45][type],
    takenBy: [],
    feederId: feeder.id,
    targetY,
    vy: -360,
  });
}

export function spawnObstacle(state: MatchState): void {
  const scenario = scenarioById(state.scenarioId);
  const type = Math.floor(random(state) * 4);
  const height = type === 1 ? 92 : type === 2 ? 116 : 145;
  state.obstacles.push({
    id: state.nextEntityId++,
    x: 1050,
    y: GROUND_Y - height,
    width: scenario.id === "rome" ? 42 : 28,
    height,
    type,
  });
}

export function populateWorld(state: MatchState): void {
  for (const x of [280, 455, 640, 820]) spawnNpc(state, x);
  spawnNpc(state, 270, true);
  spawnNpc(state, 710, true);
  for (const x of [220, 340, 440, 550, 660, 780, 900]) spawnFood(state, x);
}

export function updateSpawns(state: MatchState): void {
  const scenario = scenarioById(state.scenarioId);
  while (state.timeMs >= state.nextNpcAt) {
    const feeder = Math.floor(state.nextNpcAt / scenario.npcIntervalMs) % 8 === 0;
    spawnNpc(state, 1010, feeder);
    state.nextNpcAt += scenario.npcIntervalMs;
  }
  while (state.timeMs >= state.nextFoodAt) {
    spawnFood(state);
    state.nextFoodAt += scenario.foodIntervalMs;
  }
  while (state.timeMs >= state.nextObstacleAt) {
    spawnObstacle(state);
    state.nextObstacleAt += scenario.obstacleIntervalMs;
  }
}
