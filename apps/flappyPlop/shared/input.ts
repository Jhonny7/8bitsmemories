import { birdById, GROUND_Y } from "./catalog";
import { emitEvent } from "./events";
import type { MatchState, PlayerInput } from "./types";

export function applyInput(state: MatchState, playerId: string, input: PlayerInput): boolean {
  if (state.phase !== "playing" || state.timeMs >= state.durationMs) return false;
  if (!input || !Number.isSafeInteger(input.seq) || input.seq < 1 || input.seq > 1000000000) return false;
  if (!["flap", "plop", "eat", "move"].includes(input.action)) return false;
  if (input.action === "move" && (typeof input.value !== "number" || !Number.isFinite(input.value) || Math.abs(input.value) > 1)) return false;
  const player = state.players.find((entry) => entry.id === playerId);
  if (!player || input.seq <= player.lastSeq || input.seq > player.lastSeq + 10000) return false;
  player.lastSeq = input.seq;
  if (input.action === "move") {
    player.moveX = input.value!;
    if (input.value) player.facing = input.value < 0 ? -1 : 1;
    return true;
  }
  if (state.timeMs < player.stunnedUntil) return false;
  const bird = birdById(player.birdId);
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
  if (input.action === "eat") {
    if (state.timeMs - player.lastEatAt < 240 || player.y < GROUND_Y - bird.radius - 10) return false;
    const beakX = player.x + player.facing * bird.radius * 0.65;
    const food = state.food.filter((entry) => (entry.grounded || entry.y >= GROUND_Y - 5) && !entry.takenBy.includes(player.id) && Math.abs(entry.x - beakX) <= 42).sort((a, b) => Math.abs(a.x - beakX) - Math.abs(b.x - beakX))[0];
    player.lastEatAt = state.timeMs;
    player.animation = "eat";
    player.animationUntil = state.timeMs + 220;
    if (!food || player.energy >= player.stats.capacity * 100) return false;
    const hadCharge = Math.floor(player.energy / 100);
    food.takenBy.push(player.id);
    player.energy = Math.min(player.stats.capacity * 100, player.energy + Math.max(200, food.value * player.stats.digestion));
    player.foodConsumed++;
    emitEvent(state, "eat", player, food.id);
    if (Math.floor(player.energy / 100) > hadCharge) emitEvent(state, "ready", player);
    return true;
  }
  if (player.energy < 100 || state.timeMs - player.lastPlopAt < 450) return false;
  player.lastPlopAt = state.timeMs;
  player.energy -= 100;
  player.shots++;
  player.animation = "plop";
  player.animationUntil = state.timeMs + 340;
  state.projectiles.push({
    id: state.nextEntityId++,
    playerId,
    x: player.x - player.facing * bird.radius * 0.7,
    y: player.y + bird.radius * 0.4,
    vx: 0,
    vy: 80,
  });
  emitEvent(state, "plop", player);
  return true;
}
