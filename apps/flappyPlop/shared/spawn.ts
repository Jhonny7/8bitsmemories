import { GROUND_Y, scenarioById, WORLD_WIDTH } from "./catalog";
import { between, random } from "./random";
import type { MatchState } from "./types";

export function spawnNpc(state: MatchState, x?: number, feeder = false): void {
  const scenario = scenarioById(state.scenarioId);
  const direction = random(state) > 0.5 ? 1 : -1;
  const type = feeder ? 0 : Math.floor(random(state) * 11);
  const fast = [2, 5, 6, 10].includes(type);
  const speed = scenario.npcSpeed * (fast ? 2.2 : 1.45);
  state.npcs.push({
    id: state.nextEntityId++,
    x: x ?? (direction > 0 ? -45 : WORLD_WIDTH + 45),
    y: GROUND_Y - (feeder ? 30 : 24 + (state.nextEntityId % 2) * 7),
    vx: feeder ? 0 : direction * speed,
    type,
    feeder,
    hitBy: null,
    hitAt: -10000,
    radius: [2, 10].includes(type) ? 24 : 19,
  });
}

export function spawnFood(state: MatchState, feederX?: number): void {
  const scenario = scenarioById(state.scenarioId);
  const feeders = state.npcs.filter((npc) => npc.feeder);
  for (const feeder of feeders) {
    if (feederX !== undefined && Math.abs(feeder.x - feederX) > 1) continue;
    const direction = feeder.x < WORLD_WIDTH / 2 ? 1 : -1;
    const type = [2, 0, 1, 1, 0, 1, 5, 1, 6, 1][scenario.spriteIndex];
    for (let index = 0; index < 4; index++) {
      state.food.push({
        id: state.nextEntityId++,
        x: feeder.x + direction * 24,
        y: GROUND_Y - 34,
        type,
        value: 200,
        takenBy: [],
        feederId: feeder.id,
        vy: -between(state, 110, 160),
        vx: direction * between(state, 65, 110),
        grounded: false,
        createdAt: state.timeMs,
      });
    }
  }
}

export function spawnObstacle(state: MatchState): void {
  const scenario = scenarioById(state.scenarioId);
  const count = scenario.spriteIndex >= 6 ? 2 : 1;
  for (let index = 0; index < count; index++) {
    const type = (scenario.spriteIndex + index) % 4;
    const height = type === 1 ? 48 : type === 2 ? 96 : 128;
    state.obstacles.push({
      id: state.nextEntityId++,
      x: 390 + index * 180 + (scenario.spriteIndex % 3) * 15,
      y: GROUND_Y - height,
      width: type === 1 ? 42 : 20,
      height,
      type,
    });
  }
}

export function populateWorld(state: MatchState): void {
  for (const x of [70, 340, 610, 890]) spawnNpc(state, x);
  spawnNpc(state, 145, true);
  spawnNpc(state, 815, true);
  spawnObstacle(state);
}

export function updateSpawns(state: MatchState): void {
  const scenario = scenarioById(state.scenarioId);
  while (state.timeMs >= state.nextNpcAt) {
    if (state.npcs.filter((npc) => !npc.feeder).length < 14) spawnNpc(state);
    state.nextNpcAt += Math.max(1100, scenario.npcIntervalMs * 1.8);
  }
  while (state.timeMs >= state.nextFoodAt) {
    spawnFood(state);
    state.nextFoodAt += 3000;
  }
}
