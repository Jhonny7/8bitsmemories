import { birdById, GROUND_Y, SCROLL_SPEED } from "./catalog";
import { emitEvent } from "./events";
import type { MatchState, PlayerState, ProjectileState } from "./types";

export function stunPlayer(state: MatchState, player: PlayerState): void {
  if (state.timeMs < player.stunnedUntil + 850) return;
  player.stunnedUntil = state.timeMs + 480;
  player.animation = "stunned";
  player.animationUntil = player.stunnedUntil;
  player.vy = -115;
  player.combo = 0;
  emitEvent(state, "stun", player);
}

export function updatePlayers(state: MatchState, seconds: number): void {
  for (const player of state.players) {
    const bird = birdById(player.birdId);
    const gravity = bird.gravity * (player.vy > 0 ? 1 - player.stats.glide : 1);
    const buffeting = state.wind * (1 - player.stats.stability) * (1 - player.stats.windResistance) * 0.25;
    player.vy = Math.min(390, player.vy + (gravity + buffeting) * seconds);
    player.vx = (player.stats.speed - SCROLL_SPEED) * 0.6 + state.wind * (1 - player.stats.windResistance) * (1 - player.stats.stability * 0.3) * 0.4;
    player.x = Math.max(135, Math.min(400, player.x + player.vx * seconds));
    player.y += player.vy * seconds;
    if (player.y < 62) {
      player.y = 62;
      player.vy = Math.max(30, player.vy);
    }
    if (player.y > GROUND_Y - 55) {
      player.y = GROUND_Y - 55;
      stunPlayer(state, player);
    }
    if (state.timeMs >= player.animationUntil) player.animation = player.vy > 140 ? "fall" : "glide";
    for (const obstacle of state.obstacles) {
      if (player.x + bird.radius > obstacle.x && player.x - bird.radius < obstacle.x + obstacle.width && player.y + bird.radius > obstacle.y && player.y - bird.radius < obstacle.y + obstacle.height) {
        stunPlayer(state, player);
      }
    }
    for (const food of state.food) {
      if (food.takenBy.includes(player.id)) continue;
      if (Math.hypot(player.x - food.x, player.y - food.y) > bird.radius + 16) continue;
      const hadCharge = Math.floor(player.energy / 100);
      food.takenBy.push(player.id);
      player.energy = Math.min(player.stats.capacity * 100, player.energy + food.value * player.stats.digestion);
      player.foodConsumed++;
      if (state.timeMs >= player.stunnedUntil) {
        player.animation = "eat";
        player.animationUntil = state.timeMs + 230;
      }
      emitEvent(state, "eat", player, food.id);
      if (Math.floor(player.energy / 100) > hadCharge) emitEvent(state, "ready", player);
    }
  }
}

function missProjectile(state: MatchState, projectile: ProjectileState): void {
  const player = state.players.find((entry) => entry.id === projectile.playerId);
  if (!player) return;
  player.misses++;
  player.combo = 0;
  emitEvent(state, "miss", player);
}

export function updateProjectiles(state: MatchState, seconds: number): void {
  const survivors: ProjectileState[] = [];
  for (const projectile of state.projectiles) {
    const previousY = projectile.y;
    projectile.vx += state.wind * 0.35 * seconds;
    projectile.vy += 650 * seconds;
    projectile.x += projectile.vx * seconds;
    projectile.y += projectile.vy * seconds;
    const target = state.npcs.find((npc) => Math.abs(projectile.x - npc.x) < npc.radius + 8 && previousY <= npc.y + 5 && projectile.y >= npc.y - 25);
    if (target) {
      const player = state.players.find((entry) => entry.id === projectile.playerId);
      if (!target.feeder && target.hitBy === null && player && state.timeMs < state.durationMs) {
        target.hitBy = player.id;
        target.hitAt = state.timeMs;
        player.hits++;
        player.combo++;
        player.bestCombo = Math.max(player.bestCombo, player.combo);
        if (target.type === 2) player.difficultHits++;
        emitEvent(state, "hit", player, target.id);
        state.events[state.events.length - 1].x = target.x;
        state.events[state.events.length - 1].y = target.y;
      } else {
        if (target.feeder) target.hitAt = state.timeMs;
        missProjectile(state, projectile);
      }
      continue;
    }
    const blocked = state.obstacles.some((obstacle) => projectile.x >= obstacle.x && projectile.x <= obstacle.x + obstacle.width && projectile.y >= obstacle.y && projectile.y <= obstacle.y + obstacle.height);
    if (projectile.y > GROUND_Y || projectile.x < -40 || projectile.x > 1100 || blocked) {
      missProjectile(state, projectile);
      continue;
    }
    survivors.push(projectile);
  }
  state.projectiles = survivors;
}

export function updateWorld(state: MatchState, seconds: number): void {
  const scrollDelta = SCROLL_SPEED * seconds;
  state.scroll += scrollDelta;
  for (const npc of state.npcs) npc.x += (npc.vx - SCROLL_SPEED) * seconds;
  for (const food of state.food) {
    food.x -= scrollDelta;
    if (food.targetY === undefined || food.y <= food.targetY) continue;
    food.y = Math.max(food.targetY, food.y + (food.vy ?? -360) * seconds);
    food.vy = Math.min(-120, (food.vy ?? -360) + 190 * seconds);
  }
  for (const obstacle of state.obstacles) obstacle.x -= scrollDelta;
  state.npcs = state.npcs.filter((npc) => npc.x > -90 && npc.x < 1200);
  state.food = state.food.filter((food) => food.x > -40);
  state.obstacles = state.obstacles.filter((obstacle) => obstacle.x + obstacle.width > -40);
}
