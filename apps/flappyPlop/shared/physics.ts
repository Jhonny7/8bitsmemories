import { birdById, GROUND_Y, WORLD_WIDTH } from "./catalog";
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
    const buffeting = state.wind * (1 - player.stats.stability) * (1 - player.stats.windResistance) * 0.1;
    player.vy = Math.min(390, player.vy + (gravity + buffeting) * seconds);
    const targetSpeed = player.moveX * player.stats.speed;
    player.vx += (targetSpeed - player.vx) * Math.min(1, seconds * (8 + player.stats.maneuver * 8));
    player.x = Math.max(38, Math.min(WORLD_WIDTH - 38, player.x + player.vx * seconds));
    player.y += player.vy * seconds;
    if (player.y < 58) {
      player.y = 58;
      player.vy = Math.max(0, player.vy);
    }
    const ground = GROUND_Y - bird.radius;
    if (player.y >= ground) {
      player.y = ground;
      player.vy = 0;
    }
    if (state.timeMs >= player.animationUntil) player.animation = player.y >= ground - 1 ? "idle" : "glide";
    for (const obstacle of state.obstacles) {
      if (player.x + bird.radius > obstacle.x && player.x - bird.radius < obstacle.x + obstacle.width && player.y + bird.radius > obstacle.y && player.y - bird.radius < obstacle.y + obstacle.height) stunPlayer(state, player);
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
    projectile.vx = 0;
    projectile.vy += 650 * seconds;
    projectile.y += projectile.vy * seconds;
    const target = state.npcs.filter((npc) => Math.abs(projectile.x - npc.x) < npc.radius + 8 && previousY <= npc.y + 5 && projectile.y >= npc.y - 25).sort((a, b) => a.y - b.y)[0];
    if (target) {
      const player = state.players.find((entry) => entry.id === projectile.playerId);
      if (!target.feeder && target.hitBy === null && player && state.timeMs < state.durationMs) {
        target.hitBy = player.id;
        target.hitAt = state.timeMs;
        player.hits++;
        player.combo++;
        player.bestCombo = Math.max(player.bestCombo, player.combo);
        if ([2, 5, 6, 10].includes(target.type)) player.difficultHits++;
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
    if (projectile.y > GROUND_Y || blocked) {
      missProjectile(state, projectile);
      continue;
    }
    survivors.push(projectile);
  }
  state.projectiles = survivors;
}

export function updateWorld(state: MatchState, seconds: number): void {
  state.scroll = 0;
  for (const npc of state.npcs) if (!npc.feeder) npc.x += npc.vx * seconds;
  for (const food of state.food) {
    if (food.grounded || food.y >= GROUND_Y - 5) {
      food.y = GROUND_Y - 5;
      food.grounded = true;
      food.vx = 0;
      food.vy = 0;
      continue;
    }
    food.vy = (food.vy ?? 0) + 650 * seconds;
    food.x += (food.vx ?? 0) * seconds;
    food.y = Math.min(GROUND_Y - 5, food.y + food.vy * seconds);
    if (food.y >= GROUND_Y - 5) food.grounded = true;
  }
  state.npcs = state.npcs.filter((npc) => npc.feeder || npc.x > -90 && npc.x < WORLD_WIDTH + 90);
  state.food = state.food.filter((food) => state.timeMs - (food.createdAt ?? 0) < 10000 && food.takenBy.length < state.players.length);
}
