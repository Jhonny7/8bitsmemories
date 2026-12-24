import { birdById, COUNTDOWN_MS, MATCH_DURATION_MS, normalizeUpgrades, scenarioById, TICK_MS, upgradedStats } from "./catalog";
import { emitEvent } from "./events";
import { updatePlayers, updateProjectiles, updateWorld } from "./physics";
import { populateWorld, updateSpawns } from "./spawn";
import type { MatchSnapshot, MatchState, PlayerConfig, PlayerState } from "./types";

export { applyInput } from "./input";

function createPlayer(config: PlayerConfig, index: number): PlayerState {
  birdById(config.birdId);
  const upgrades = normalizeUpgrades(config.upgrades);
  return {
    ...config,
    upgrades,
    stats: upgradedStats(config.birdId, upgrades),
    x: index === 0 ? 170 : 790,
    y: 240,
    vx: 0,
    vy: 0,
    energy: 0,
    hits: 0,
    shots: 0,
    misses: 0,
    foodConsumed: 0,
    combo: 0,
    bestCombo: 0,
    difficultHits: 0,
    animation: "idle",
    animationUntil: 0,
    stunnedUntil: -10000,
    lastFlapAt: -10000,
    lastPlopAt: -10000,
    lastSeq: 0,
    moveX: 0,
    facing: index === 0 ? 1 : -1,
    lastEatAt: -10000,
  };
}

export function createMatch(seed: number, scenarioId: string, players: PlayerConfig[]): MatchState {
  scenarioById(scenarioId);
  if (!Number.isSafeInteger(seed) || players.length < 1 || players.length > 2 || new Set(players.map((player) => player.id)).size !== players.length) throw new Error("MATCH_INVALID");
  if (players.some((player) => typeof player.id !== "string" || !player.id || typeof player.alias !== "string")) throw new Error("PLAYER_INVALID");
  const state: MatchState = {
    seed,
    scenarioId,
    phase: "countdown",
    timeMs: -COUNTDOWN_MS,
    durationMs: MATCH_DURATION_MS,
    remainingMs: MATCH_DURATION_MS,
    scroll: 0,
    wind: 0,
    players: players.map(createPlayer),
    npcs: [],
    food: [],
    projectiles: [],
    obstacles: [],
    events: [],
    winnerId: null,
    terminationReason: "time",
    randomState: (seed >>> 0) || 2654435769,
    accumulatorMs: 0,
    nextEntityId: 1,
    nextEventId: 1,
    nextNpcAt: 900,
    nextFoodAt: 3000,
    nextObstacleAt: 3300,
  };
  populateWorld(state);
  return state;
}

export function finishMatch(state: MatchState, forfeiterId?: string): void {
  if (state.phase === "finished") return;
  if (forfeiterId !== undefined && !state.players.some((player) => player.id === forfeiterId)) throw new Error("PLAYER_INVALID");
  if (forfeiterId) {
    state.winnerId = state.players.find((player) => player.id !== forfeiterId)?.id ?? null;
    state.terminationReason = "forfeit";
  } else {
    const ordered = [...state.players].sort((a, b) => b.hits - a.hits);
    state.winnerId = ordered.length > 1 && ordered[0].hits !== ordered[1].hits ? ordered[0].id : null;
    state.timeMs = MATCH_DURATION_MS;
    state.remainingMs = 0;
  }
  for (const projectile of state.projectiles) {
    const player = state.players.find((entry) => entry.id === projectile.playerId);
    if (player) player.misses++;
  }
  state.projectiles = [];
  state.phase = "finished";
  for (const player of state.players) player.animation = state.winnerId === null || state.winnerId === player.id ? "victory" : "defeat";
  emitEvent(state, "finish");
}

function tick(state: MatchState): void {
  state.timeMs += TICK_MS;
  if (state.phase === "countdown") {
    if (state.timeMs < 0) return;
    state.phase = "playing";
    state.timeMs = 0;
    emitEvent(state, "start");
    return;
  }
  if (state.timeMs >= MATCH_DURATION_MS) {
    finishMatch(state);
    return;
  }
  const seconds = TICK_MS / 1000;
  const scenario = scenarioById(state.scenarioId);
  state.remainingMs = Math.max(0, MATCH_DURATION_MS - state.timeMs);
  state.wind = scenario.wind + Math.sin(state.timeMs / 2300 + state.seed % 10) * scenario.gust;
  updateWorld(state, seconds);
  updateSpawns(state);
  updatePlayers(state, seconds);
  updateProjectiles(state, seconds);
}

export function stepMatch(state: MatchState, deltaMs = TICK_MS): void {
  if (state.phase === "finished") return;
  if (!Number.isFinite(deltaMs) || deltaMs < 0 || deltaMs > 60000) throw new Error("DELTA_INVALID");
  state.accumulatorMs += deltaMs;
  while (state.accumulatorMs >= TICK_MS) {
    state.accumulatorMs -= TICK_MS;
    tick(state);
    if ((state.phase as MatchState["phase"]) === "finished") break;
  }
}

export function snapshot(state: MatchState): MatchSnapshot {
  const { randomState, accumulatorMs, nextEntityId, nextEventId, nextNpcAt, nextFoodAt, nextObstacleAt, ...view } = state;
  return JSON.parse(JSON.stringify(view)) as MatchSnapshot;
}
