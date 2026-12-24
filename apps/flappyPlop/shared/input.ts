import { birdById } from "./catalog";
import { emitEvent } from "./events";
import type { MatchState, PlayerInput } from "./types";

export function applyInput(state: MatchState, playerId: string, input: PlayerInput): boolean {
  if (state.phase !== "playing" || state.timeMs >= state.durationMs) return false;
  if (!input || !Number.isSafeInteger(input.seq) || input.seq < 1 || input.seq > 1000000000) return false;
  if (input.action !== "flap" && input.action !== "plop") return false;
  const player = state.players.find((entry) => entry.id === playerId);
  if (!player || input.seq <= player.lastSeq || input.seq > player.lastSeq + 10000) return false;
  player.lastSeq = input.seq;
  if (state.timeMs < player.stunnedUntil) return false;
  if (input.action === "flap") {
    const interval = 160 - player.stats.maneuver * 45;
    if (state.timeMs - player.lastFlapAt < interval) return false;
    player.lastFlapAt = state.timeMs;
    player.vy = -player.stats.flap;
    player.animation = "flap";
    player.animationUntil = state.timeMs + 250;
    emitEvent(state, "flap", player);
    return true;
  }
  if (player.energy < 100 || state.timeMs - player.lastPlopAt < 450) return false;
  const bird = birdById(player.birdId);
  player.lastPlopAt = state.timeMs;
  player.energy -= 100;
  player.shots++;
  player.animation = "plop";
  player.animationUntil = state.timeMs + 340;
  state.projectiles.push({
    id: state.nextEntityId++,
    playerId,
    x: player.x - 7,
    y: player.y + bird.radius * 0.6,
    vx: 52 + player.stats.speed * 0.23,
    vy: 70,
  });
  emitEvent(state, "plop", player);
  return true;
}
