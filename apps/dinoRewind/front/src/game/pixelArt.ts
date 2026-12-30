import type { BossKind, Enemy, EnemyState, GameSnapshot, Mission, Platform, Rect, WorldDefinition } from "./types";
import temporalCycle from "./data/temporal-cycle.json";
import { enemySpeciesForWorld } from "./catalog";
import { hazardActive } from "./simulation";
import { enemyVisual, enemyFrameBounds } from "./spriteCatalog";
import { drawEnvironmentDecoration } from "./environmentArt";
import { backdropTiles, worldBackdropFrame } from "./backdropCatalog";
import { drawEnvironmentSprite, platformPatches, platformSprite, type EnvironmentSprite } from "./environmentSprites";
import { decorationOverGap, splitAtGaps, vinePoint } from "./terrain";

function shade(hex: string, amount: number): string {
  const value = Number.parseInt(hex.replace("#", ""), 16);
  const channel = (shift: number) => Math.max(0, Math.min(255, (value >> shift & 255) + amount));
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

function seeded(index: number): number {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function dinoFrameForPose(pose: string, time: number): number {
  const sequences: Record<string, { row: number; rate: number }> = {
    idle: { row: 0, rate: 3 },
    walk: { row: 1, rate: 8 },
    run: { row: 2, rate: 13 },
    jump: { row: 4, rate: 8 },
    swim: { row: 4, rate: 6 },
    crouch: { row: 0, rate: 2 },
    lookUp: { row: 0, rate: 3 },
    attack: { row: 3, rate: 12 },
    climb: { row: 3, rate: 5 },
    hurt: { row: 3, rate: 4 },
    dead: { row: 4, rate: 1 },
  };
  const sequence = sequences[pose] ?? sequences.idle;
  return sequence.row * 6 + Math.floor(time * sequence.rate) % 6;
}

export function enemyAnimationFrame(kind: Enemy["kind"], time: number, seed: number, reducedMotion: boolean): number {
  if (reducedMotion) return 0;
  const frames = [0, 1, 2, 3, 2, 1];
  const rate = kind === "flyer" ? 10 : kind === "charger" ? 12 : 8;
  const phase = seed % 97 / 97;
  return frames[Math.floor((time + phase) * rate) % frames.length];
}

export function enemySpriteMotion(kind: Enemy["kind"], time: number, seed: number, warning = false) {
  const rate = kind === "flyer" ? 13 : kind === "charger" ? 17 : 8;
  const stride = Math.sin(time * rate + seed % 360 / 57);
  let bob = 0;
  let rotation = 0;
  let scaleX = 1;
  let scaleY = 1;
  if (kind === "walker") {
    bob = Math.abs(stride) * 1.4;
    scaleX = 1 + stride * 0.025;
    scaleY = 1 - Math.abs(stride) * 0.035;
  } else if (kind === "swimmer") {
    bob = Math.sin((time * rate + seed / 57) * 0.62) * 2.2;
    rotation = Math.sin((time * rate + seed / 57) * 0.7) * 0.075;
    scaleX = 1 + Math.sin((time * rate + seed / 57) * 0.65) * 0.035;
  } else if (kind === "flyer") {
    bob = Math.sin((time * rate + seed / 57) * 0.85) * 2.4;
    scaleY = 0.76 + Math.abs(stride) * 0.23;
    rotation = stride * 0.035;
  } else if (kind === "charger") {
    bob = Math.abs(stride) * 2.4;
    scaleX = 1.04 + Math.abs(stride) * 0.05;
    scaleY = 0.96 - Math.abs(stride) * 0.06;
  } else if (kind === "jumper") {
    bob = Math.abs(stride) * 1.1;
    scaleY = 0.92 + Math.abs(stride) * 0.11;
    scaleX = 1.03 - Math.abs(stride) * 0.03;
  } else {
    bob = warning ? 0 : Math.sin((time * rate + seed / 57) * 0.45) * 0.7;
    scaleY = warning ? 0.78 + Math.abs(stride) * 0.07 : 1;
    rotation = warning ? stride * 0.025 : 0;
  }
  if (warning && kind !== "ambusher") rotation += Math.sin(time * 34 + seed) * 0.055;
  return { bob, rotation, scaleX, scaleY };
}

export class PixelArt {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private background: HTMLImageElement | null = null;
  private heroSheet: HTMLImageElement | null = null;
  private creatureSheet: HTMLImageElement | null = null;
  private enemySheets: ReadonlyMap<string, HTMLImageElement> = new Map();
  private frameBounds = new Map<string, Rect>();
  private environmentAtlas: HTMLImageElement | null = null;
  private reducedMotion = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    this.ctx.imageSmoothingEnabled = false;
  }

  setBackground(image: HTMLImageElement): void {
    this.background = image;
  }

  setEnvironment(image: HTMLImageElement): void {
    this.environmentAtlas = image;
  }

  setSprites(hero: HTMLImageElement | null, creatures: HTMLImageElement | null, enemies: ReadonlyMap<string, HTMLImageElement> = new Map()): void {
    this.heroSheet = hero;
    this.creatureSheet = creatures;
    this.enemySheets = enemies;
    this.frameBounds.clear();
  }

  draw(mission: Mission, world: WorldDefinition, state: GameSnapshot, reducedMotion: boolean): void {
    this.reducedMotion = reducedMotion;
    const c = this.ctx;
    const camera = Math.floor(state.cameraX);
    const t = state.elapsed;
    c.save();
    c.fillStyle = world.palette.sky;
    c.fillRect(0, 0, 480, 270);
    this.backdrop(world, camera);
    if (mission.decorations === undefined) this.decorations(mission, world, camera, t);
    c.save();
    c.translate(-camera, 0);

    for (const decoration of mission.decorations ?? []) {
      if (decorationOverGap(mission, decoration)) continue;
      if (decoration.x + decoration.w >= camera && decoration.x <= camera + 480) {
        if (this.environmentAtlas) drawEnvironmentDecoration(c, this.environmentAtlas, decoration, t, reducedMotion);
      }
    }

    for (const gap of mission.gaps ?? []) {
      c.fillStyle = "rgba(2, 11, 22, 0.9)";
      c.fillRect(gap.x, mission.groundY, gap.w, 270 - mission.groundY);
    }
    for (const vine of mission.vines ?? []) {
      const end = vinePoint(vine, state.environmentTime);
      if (Math.max(vine.x, end.x) < camera - 24 || Math.min(vine.x, end.x) > camera + 504) continue;
      c.save();
      c.translate(vine.x, vine.y);
      c.rotate(-Math.atan2(end.x - vine.x, end.y - vine.y));
      for (let y = 0; y < vine.length; y += 20) {
        this.itemSprite("vine", { x: -5, y, w: 10, h: Math.min(22, vine.length - y) }, t, reducedMotion);
      }
      c.restore();
    }

    for (const platform of state.platforms) this.platform(platform, world, state, camera);
    for (const mechanism of mission.mechanisms) {
      const active = mechanism.switchIds.every((id) => state.activated.includes(id));
      if (mechanism.kind === "bridge" && !active || mechanism.kind === "gate" && active) continue;
      this.platform({ ...mechanism, kind: "solid", surface: mechanism.kind === "gate" ? "rock" : "wood" }, world, state, camera);
      if (mechanism.kind === "gate") {
        c.fillStyle = "#9a89d9";
        for (let y = mechanism.y + 4; y < mechanism.y + mechanism.h; y += 9) c.fillRect(mechanism.x + 3, y, mechanism.w - 6, 2);
      }
    }
    for (const movable of state.movables) {
      if (this.environmentAtlas) {
        this.itemSprite("boulder", movable, t, reducedMotion);
        continue;
      }
      c.fillStyle = "#47595b";
      c.fillRect(movable.x, movable.y, movable.w, movable.h);
      c.fillStyle = "#b5b995";
      c.fillRect(movable.x + 2, movable.y + 2, movable.w - 4, 4);
      c.fillStyle = "#7e9485";
      c.fillRect(movable.x + 2, movable.y + 7, movable.w - 5, movable.h - 10);
      c.fillStyle = "#dde2b6";
      c.fillRect(movable.x + movable.w / 2 - 1, movable.y + 8, 2, 7);
    }
    for (const item of mission.breakables ?? []) {
      if (state.broken.includes(item.id)) continue;
      if (this.environmentAtlas) {
        this.itemSprite(item.kind === "rock" ? "boulder" : "crate", item, t, reducedMotion);
        continue;
      }
      const x = Math.round(item.x);
      const y = Math.round(item.y);
      if (item.kind === "crate") {
        c.fillStyle = "#6f4529";
        c.fillRect(x, y, item.w, item.h);
        c.fillStyle = "#a86e3d";
        c.fillRect(x + 2, y + 2, item.w - 4, item.h - 4);
        c.fillStyle = "#5c371f";
        c.fillRect(x + 4, y + 4, item.w - 8, 2);
        c.fillRect(x + item.w / 2 - 1, y + 4, 2, item.h - 8);
        c.fillRect(x + 4, y + item.h / 2 - 1, item.w - 8, 2);
      } else {
        c.fillStyle = "#56656a";
        c.fillRect(x + 2, y + item.h * 0.35, item.w - 4, item.h * 0.65);
        c.fillRect(x + item.w * 0.2, y + item.h * 0.15, item.w * 0.6, item.h * 0.35);
        c.fillStyle = "#9aabb0";
        c.fillRect(x + item.w * 0.3, y + item.h * 0.2, item.w * 0.25, 2);
      }
    }
    for (let index = 0; index < mission.checkpoints.length; index++) {
      const point = mission.checkpoints[index];
      if (this.environmentAtlas) {
        this.itemSprite("checkpoint", { x: point.x - 7, y: point.y - 18, w: 20, h: 30 }, t, reducedMotion);
        continue;
      }
      c.fillStyle = index < state.checkpoint ? "#90ddbc" : "#a3b0ad";
      c.fillRect(point.x - 1, point.y - 19, 2, 30);
      c.fillRect(point.x + 1, point.y - 19, 9, 6);
    }
    this.hazards(mission, state);
    for (const collectible of mission.collectibles) {
      if (state.collected.includes(collectible.id) || Math.abs(collectible.x - state.player.x) > 540) continue;
      const bob = reducedMotion ? 0 : Math.round(Math.sin(t * 3 + collectible.x) * 2);
      c.save();
      c.translate(Math.round(collectible.x), Math.round(collectible.y) + bob);
      if (this.environmentAtlas) this.itemSprite(collectible.kind, { x: -8, y: -9, w: 16, h: 18 }, t, reducedMotion);
      else if (collectible.kind === "fossil") this.fossil();
      else if (collectible.kind === "clock5" || collectible.kind === "clock10") this.clock(collectible.kind === "clock10");
      else if (collectible.kind === "shield") {
        c.fillStyle = "#6bd9f4";
        c.fillRect(-5, -7, 10, 11);
        c.fillRect(-3, 4, 6, 3);
        c.fillStyle = "#e4faff";
        c.fillRect(-1, -4, 2, 7);
      } else {
        c.fillStyle = "#b9a2ff";
        this.diamond(0, 0, 6);
      }
      c.restore();
    }
    for (const item of mission.switches) {
      const active = state.activated.includes(item.id);
      if (this.environmentAtlas) {
        this.itemSprite("switch", item, active ? 0 : t, reducedMotion);
        continue;
      }
      c.fillStyle = "#142e3b";
      c.fillRect(item.x, item.y, item.w, item.h);
      c.fillStyle = active ? "#80dfb2" : "#ffbf61";
      c.fillRect(item.x + 3, item.y + 3, item.w - 6, 4);
      c.fillRect(item.x + item.w / 2 - 2, item.y + 9, 4, Math.max(3, item.h - 10));
      if (!active) {
        c.fillStyle = "#ffe1a3";
        c.fillRect(item.x + item.w / 2 - 1, item.y - 7, 2, 4);
      }
    }
    this.portal(mission, state);
    if (state.difficulty === "adventure") this.adventureHints(mission, state, t);
    for (const enemy of state.enemies) {
      if (enemy.alive && enemy.x > camera - 100 && enemy.x < camera + 580) this.enemy(enemy, t, world.id, world.key, reducedMotion);
    }
    if (state.boss) this.boss(state.boss.kind, state.boss.x, state.boss.y, state.boss.facing, state.boss.phase, reducedMotion ? 0 : t, world.key, state.boss.phaseProgress, state.boss.hurt, state.boss.vulnerable);
    for (const shot of state.projectiles) {
      if (shot.kind === "wave") {
        c.fillStyle = "#a6eaff";
        for (let i = 0; i < 4; i++) c.fillRect(shot.x - i * 3, shot.y - i * 3, 3, i * 3 + 3);
      } else if (shot.kind === "branch") {
        c.fillStyle = "#72553b";
        c.fillRect(shot.x - 8, shot.y - 1, 16, 3);
        c.fillStyle = "#76a05b";
        c.fillRect(shot.x - 3, shot.y - 5, 5, 3);
        c.fillRect(shot.x + 3, shot.y + 2, 5, 3);
      } else if (shot.kind === "bubble") {
        c.fillStyle = "rgba(108, 218, 236, 0.8)";
        c.beginPath();
        c.arc(shot.x, shot.y, 5, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#e3ffff";
        c.fillRect(shot.x - 2, shot.y - 3, 2, 2);
      } else if (shot.kind === "fossil") {
        c.fillStyle = "#e7d49c";
        c.fillRect(shot.x - 6, shot.y - 2, 12, 4);
        c.fillRect(shot.x - 7, shot.y - 4, 3, 3);
        c.fillRect(shot.x + 4, shot.y + 1, 3, 3);
        c.fillStyle = "#987a53";
        c.fillRect(shot.x - 1, shot.y - 3, 2, 6);
      } else {
        c.fillStyle = shot.kind === "rock" ? "#bb7d59" : "#a6eaff";
        c.fillRect(shot.x - 4, shot.y - 4, 8, 8);
      }
    }
    const p = state.player;
    if (p.invulnerable <= 0 || Math.floor(t * 15) % 2 === 0) {
      this.chrono(Math.round(p.x), Math.round(p.y), p.facing, p.pose, t, p.shield || state.powerActive > 0);
      if (state.attachedVine) {
        c.fillStyle = "#fff2c5";
        c.fillRect(p.x + p.facing * 12 - 2, p.y - 8, 4, 2);
        c.fillRect(p.x + p.facing * 12 - 1, p.y - 5, 3, 1);
      }
    }
    this.water(mission, state.environmentTime);
    if (state.roar > 0) this.roar(state, reducedMotion);
    if (mission.chase && state.chaseX > camera - 80) this.chase(mission.chase.kind, state.chaseX, t);
    c.restore();
    this.weather(mission, state, reducedMotion);
    if (state.globalRemaining !== null) this.anomaly(state.globalRemaining, reducedMotion ? 0 : t);
    c.fillStyle = "rgba(8, 19, 31, 0.12)";
    c.fillRect(0, 0, 480, 22);
    c.restore();
  }

  private anomaly(remaining: number, time: number): void {
    const c = this.ctx;
    const urgency = 1 - Math.max(0, Math.min(1, remaining / temporalCycle.durationSeconds));
    const width = 9 + urgency * 17;
    c.save();
    const glow = c.createLinearGradient(0, 0, width * 2, 0);
    glow.addColorStop(0, `rgba(181, 112, 244, ${0.3 + urgency * 0.4})`);
    glow.addColorStop(1, "rgba(116, 64, 179, 0)");
    c.fillStyle = glow;
    c.fillRect(0, 0, width * 2, 270);
    c.strokeStyle = `rgba(229, 190, 255, ${0.35 + urgency * 0.35})`;
    c.lineWidth = 1;
    c.beginPath();
    for (let y = 0; y <= 270; y += 18) {
      const x = 3 + Math.sin(y * 0.33 + time * 1.2) * 2 + urgency * 3;
      if (y === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
    c.restore();
  }

  private roar(state: GameSnapshot, reducedMotion: boolean): void {
    const c = this.ctx;
    const progress = reducedMotion ? 0.65 : 1 - state.roar / 0.65;
    c.save();
    c.translate(state.player.x + state.player.facing * 12, state.player.y - 6);
    c.scale(state.player.facing, 1);
    c.globalAlpha = reducedMotion ? 0.8 : Math.min(1, state.roar * 2);
    c.strokeStyle = state.player.swimming ? "#b7f4ff" : "#ffde90";
    c.lineWidth = state.player.swimming ? 2 : 3;
    for (let index = 0; index < 3; index++) {
      c.beginPath();
      c.arc(0, 0, 24 + progress * 110 + index * 16, -0.72, 0.72);
      c.stroke();
    }
    if (state.player.swimming) {
      c.lineWidth = 1;
      for (let index = 0; index < 6; index++) {
        const angle = -0.6 + index * 0.24;
        const distance = 30 + progress * 95 + index * 9;
        c.beginPath();
        c.arc(Math.cos(angle) * distance, Math.sin(angle) * distance, 2 + index % 3, 0, Math.PI * 2);
        c.stroke();
      }
    }
    c.restore();
  }

  private adventureHints(mission: Mission, state: GameSnapshot, t: number): void {
    const c = this.ctx;
    const pulse = Math.round(Math.sin(t * 5) * 2);
    for (const item of mission.switches) {
      if (state.activated.includes(item.id)) continue;
      const x = Math.round(item.x + item.w / 2);
      const y = Math.round(item.y - 16 + pulse);
      c.fillStyle = "#ffe28a";
      c.fillRect(x - 1, y, 2, 8);
      c.fillRect(x - 4, y + 4, 8, 2);
    }
    const goalX = Math.round(mission.goal.x);
    const goalY = Math.round(mission.goal.y - 30 + pulse);
    c.fillStyle = "#8ef5d0";
    c.fillRect(goalX - 1, goalY, 2, 10);
    c.fillRect(goalX - 5, goalY + 5, 10, 2);
  }

  private backdrop(world: WorldDefinition, camera: number): void {
    const c = this.ctx;
    if (this.background) {
      const frame = worldBackdropFrame(world.key);
      for (const tile of backdropTiles(camera)) {
        c.save();
        c.translate(tile.x + (tile.mirrored ? 480 : 0), 0);
        c.scale(tile.mirrored ? -1 : 1, 1);
        c.drawImage(this.background, frame.x, frame.y, frame.w, frame.h, 0, 0, 480, 270);
        c.restore();
      }
      c.fillStyle = "rgba(7, 21, 34, 0.12)";
      c.fillRect(0, 0, 480, 270);
      return;
    }
    for (let layer = 0; layer < 3; layer++) {
      c.fillStyle = layer === 0 ? world.palette.far : world.palette.near;
      c.globalAlpha = 0.4 + layer * 0.17;
      for (let i = -1; i < 14; i++) {
        const x = i * 48 - camera * (0.06 + layer * 0.06) % 48;
        const h = 35 + seeded(i + world.id * 23 + layer * 45) * (55 - layer * 10);
        c.fillRect(x, 210 - h + layer * 15, 52, h + 70);
      }
    }
    c.globalAlpha = 1;
  }

  private decorations(mission: Mission, world: WorldDefinition, camera: number, time: number): void {
    const c = this.ctx;
    for (let i = Math.floor(camera / 55) - 1; i < camera / 55 + 11; i++) {
      const seed = i + mission.world * 63;
      const x = Math.floor(i * 55 - camera);
      const base = 241;
      const h = 9 + Math.floor(seeded(seed) * 19);
      c.fillStyle = shade(world.palette.near, -15);
      if (mission.world <= 4) {
        for (let branch = 0; branch < 3; branch++) {
          const bend = Math.round(Math.sin(time * 1.2 + seed + branch) * 2);
          c.fillRect(x + branch * 4 + bend, base - h + branch * 3, 3, h - branch * 3);
          c.fillRect(x + branch * 4 - 3 + bend, base - h + branch * 3, 8, 3);
        }
      } else if (mission.world === 6 || mission.world === 7) {
        c.fillStyle = shade(world.palette.ground, -20);
        c.fillRect(x, base - 5, h, 5);
        c.fillRect(x + 3, base - 9, Math.max(2, h - 6), 4);
      } else {
        c.fillRect(x, base - h, 2, h);
        for (let branch = 0; branch < 4; branch++) {
          const y = base - h + branch * 4;
          c.fillRect(x - 3 - branch * 2, y, 5 + branch * 4, 2);
          c.fillStyle = branch % 2 ? shade(world.palette.near, 17) : world.palette.near;
        }
      }
    }
  }

  private itemSprite(key: EnvironmentSprite, bounds: Rect, time: number, reducedMotion: boolean): void {
    if (!this.environmentAtlas) return;
    const c = this.ctx;
    c.save();
    if (!reducedMotion) {
      c.shadowColor = key === "energy" || key === "portal" ? "#bca7ff" : "#ffd887";
      c.shadowBlur = 1.5 + Math.sin(time * 2.3 + bounds.x) * 1.2;
    }
    drawEnvironmentSprite(c, this.environmentAtlas, key, bounds);
    c.restore();
  }

  private platform(platform: Platform, world: WorldDefinition, state: GameSnapshot, camera: number): void {
    if (platform.x + platform.w < camera - 50 || platform.x > camera + 530) return;
    const c = this.ctx;
    if (!this.environmentAtlas) {
      c.fillStyle = world.palette.ground;
      c.fillRect(platform.x, platform.y, platform.w, platform.h);
      return;
    }
    c.save();
    if (platform.kind === "cloud") {
      const remaining = Math.max(0, 1 - (state.cloudContact[platform.id] ?? 0) / 3);
      c.globalAlpha = 0.3 + remaining * 0.7;
    }
    for (const patch of platformPatches(platformSprite(platform), platform, { x: camera - 8, w: 496 })) {
      const s = patch.source;
      const d = patch.target;
      c.drawImage(this.environmentAtlas, s.x, s.y, s.w, s.h, d.x, d.y, d.w, d.h);
    }
    if (!this.reducedMotion) {
      const left = Math.max(platform.x, camera);
      const right = Math.min(platform.x + platform.w, camera + 480);
      c.fillStyle = `rgba(236, 248, 210, ${0.13 + Math.sin(state.elapsed * 2 + platform.x) * 0.08})`;
      for (let x = left + (state.elapsed * 12 % 65); x < right - 5; x += 65) c.fillRect(x, platform.y + 1, 5, 1);
    }
    c.restore();
  }

  private hazards(mission: Mission, state: GameSnapshot): void {
    const c = this.ctx;
    for (const hazard of mission.hazards) {
      const active = !["gas", "geyser", "falling"].includes(hazard.kind) || hazardActive(hazard.period, hazard.phase, state.environmentTime);
      c.save();
      if (!active) c.globalAlpha = 0.25;
      const y = hazard.kind === "falling" ? (state.environmentTime + hazard.phase) % hazard.period / hazard.period * 300 - hazard.h : hazard.y;
      c.fillStyle = hazard.kind === "gas" ? "#adc767" : hazard.kind === "geyser" ? "#a5e9f3" : hazard.kind === "lava" ? "#ff9457" : "#c4cbd1";
      if (hazard.kind === "spikes") {
        if (this.environmentAtlas) {
          for (let dx = 0; dx < hazard.w; dx += 18) this.itemSprite("spikes", { x: hazard.x + dx, y, w: Math.min(18, hazard.w - dx), h: hazard.h }, state.elapsed, this.reducedMotion);
        } else for (let dx = 0; dx < hazard.w; dx += 10) {
          c.fillRect(hazard.x + dx + 4, y, 2, hazard.h);
          c.fillRect(hazard.x + dx + 2, y + hazard.h / 2, 6, hazard.h / 2);
        }
      } else {
        c.fillRect(hazard.x, y, hazard.w, hazard.h);
        c.globalAlpha *= 0.5;
        c.fillStyle = "#fff8db";
        c.fillRect(hazard.x + 3, y + 3, Math.max(2, hazard.w - 6), Math.max(2, hazard.h - 6));
      }
      c.restore();
    }
  }

  private water(mission: Mission, time: number): void {
    const c = this.ctx;
    for (const zone of mission.waters.flatMap((water) => splitAtGaps(water, mission.gaps ?? []))) {
      const shift = mission.waterLevel ? Math.sin(time * Math.PI * 2 / mission.waterLevel.period) * mission.waterLevel.amplitude : 0;
      c.fillStyle = "rgba(52, 164, 190, 0.23)";
      c.fillRect(zone.x, zone.y + shift, zone.w, zone.h - shift);
      c.fillStyle = "rgba(167, 247, 246, 0.65)";
      for (let dx = 0; dx < zone.w; dx += 20) c.fillRect(zone.x + dx, Math.floor(zone.y + shift + Math.sin(time * 2 + dx) * 1.5), 12, 1);
      if (zone.currentX || zone.currentY) {
        c.fillStyle = "rgba(191, 249, 249, 0.35)";
        for (let i = 0; i < zone.w / 40; i++) {
          const x = zone.x + ((i * 47 + time * zone.currentX * 0.6) % zone.w + zone.w) % zone.w;
          const y = zone.y + 12 + seeded(i + zone.x) * Math.max(1, zone.h - 24);
          c.fillRect(x, y, 10, 1);
          c.fillRect(x + (zone.currentX >= 0 ? 8 : 0), y - 2, 2, 5);
        }
      }
    }
    for (const pocket of mission.airPockets) {
      c.strokeStyle = "rgba(183, 246, 239, 0.5)";
      c.lineWidth = 1;
      c.strokeRect(pocket.x, pocket.y, pocket.w, pocket.h);
    }
  }

  private portal(mission: Mission, state: GameSnapshot): void {
    const c = this.ctx;
    const open = (!state.boss || state.boss.health <= 0) && mission.switches.every((item) => state.activated.includes(item.id));
    const x = mission.goal.x;
    const y = mission.goal.y - 12;
    if (this.environmentAtlas) {
      c.save();
      if (!open) c.globalAlpha = 0.45;
      this.itemSprite("portal", { x: x - 20, y: y - 29, w: 40, h: 58 }, state.elapsed, this.reducedMotion);
      c.restore();
      return;
    }
    c.fillStyle = "#151d35";
    c.beginPath();
    c.ellipse(x, y, 18, 29, 0, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = open ? ["#d9b5f5", "#8776e3", "#88efe3"][i] : "#6e757d";
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(x, y, 11 + i * 3 + Math.sin(state.elapsed * 2 + i), 22 + i * 3, Math.sin(state.elapsed + i) * 0.08, 0, Math.PI * 2);
      c.stroke();
    }
    if (open) {
      c.fillStyle = "#e6d19b";
      for (let i = 0; i < 6; i++) {
        const phase = state.elapsed * 1.4 + i;
        c.fillRect(x + Math.cos(phase) * 23, y + Math.sin(phase) * 31, 2, 2);
      }
    }
  }

  chrono(x: number, y: number, facing: number, pose: string, time: number, shield = false): void {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.scale(facing, 1);
    if (pose === "dead") c.rotate(0.5);
    if (this.heroSheet) {
      const frame = dinoFrameForPose(pose, time);
      const bounds = this.spriteBounds(this.heroSheet, "hero", frame, 6, 5);
      const reference = this.spriteBounds(this.heroSheet, "hero", 0, 6, 5);
      const scale = 34 / reference.h;
      const swimming = pose === "swim";
      const tilt = swimming ? 0.19 + Math.sin(time * 7) * 0.035 : pose === "lookUp" ? -0.12 : 0;
      c.translate(0, swimming ? bounds.h * scale * 0.78 / 2 : 12);
      c.rotate(tilt);
      if (pose === "crouch") c.scale(1.08, 0.72);
      if (swimming) c.scale(1.04, 0.78);
      c.drawImage(this.heroSheet, bounds.x, bounds.y, bounds.w, bounds.h, -bounds.w * scale / 2, -bounds.h * scale, bounds.w * scale, bounds.h * scale);
      if (pose === "attack") {
        c.strokeStyle = "#ffe3a0";
        c.lineWidth = 1;
        c.beginPath();
        c.arc(12, -3, 16, -0.7, 0.7);
        c.stroke();
      }
      if (shield) {
        c.strokeStyle = "#9ee7f1";
        c.globalAlpha = 0.6;
        c.beginPath();
        c.ellipse(-1, -3, 25, 23, 0, 0, Math.PI * 2);
        c.stroke();
      }
      c.restore();
      return;
    }
    const stride = pose === "walk" || pose === "run" || pose === "swim" ? Math.round(Math.sin(time * 19) * 3) : 0;
    const bob = pose === "idle" ? Math.round(Math.sin(time * 3) * 0.8) : 0;
    c.translate(0, bob);
    c.fillStyle = "#173b3e";
    c.fillRect(-10, -5, 21, 14);
    c.fillRect(-4, -15, 17, 15);
    c.fillRect(9, -12, 9, 10);
    c.fillRect(-17, 2, 12, 5);
    c.fillRect(-23, -1, 9, 4);
    c.fillStyle = "#4b9a62";
    c.fillRect(-9, -5, 18, 12);
    c.fillRect(-2, -14, 14, 13);
    c.fillRect(10, -11, 7, 8);
    c.fillRect(-17, 2, 12, 3);
    c.fillRect(-22, -1, 8, 3);
    c.fillStyle = "#85c96e";
    c.fillRect(-7, -6, 12, 6);
    c.fillRect(0, -14, 11, 4);
    c.fillRect(10, -10, 5, 3);
    c.fillStyle = "#dfe8a6";
    c.fillRect(7, -3, 9, 3);
    c.fillRect(1, 0, 7, 8);
    c.fillStyle = "#e2a24c";
    for (let i = 0; i < 4; i++) c.fillRect(-15 + i * 4, -2 - i * 2, 3, 3);
    c.fillRect(-2, -16, 4, 2);
    c.fillStyle = "#f8f0c9";
    c.fillRect(7, -12, 4, 5);
    c.fillStyle = "#152b33";
    c.fillRect(9, -11, 2, 3);
    c.fillRect(15, -7, 1, 1);
    c.fillRect(12, -2, 5, 1);
    c.fillStyle = "#336f50";
    c.fillRect(-7, 6, 5, 6 + stride);
    c.fillRect(3, 6, 5, 6 - stride);
    c.fillStyle = "#c7d995";
    c.fillRect(-7, 11 + stride, 8, 2);
    c.fillRect(3, 11 - stride, 8, 2);
    c.fillStyle = "#2d7051";
    c.fillRect(6, 1, pose === "attack" ? 15 : 6, 3);
    if (pose === "attack") {
      c.strokeStyle = "#fff0b0";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(13, -1, 15, -0.7, 0.7);
      c.stroke();
    }
    if (shield) {
      c.strokeStyle = "#9ee7f1";
      c.globalAlpha = 0.6;
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(-1, -2, 25, 22, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  }

  private fossil(): void {
    const c = this.ctx;
    c.fillStyle = "#563d45";
    c.fillRect(-7, -5, 14, 11);
    c.fillStyle = "#f2d395";
    c.fillRect(-6, -6, 12, 10);
    c.fillStyle = "#a77a54";
    c.fillRect(-4, -4, 8, 1);
    c.fillRect(-4, -4, 1, 6);
    c.fillRect(-4, 1, 6, 1);
    c.fillRect(1, -2, 1, 4);
    c.fillRect(-1, -2, 3, 1);
    c.fillStyle = "#fff2bf";
    c.fillRect(-6, -6, 5, 1);
  }

  private clock(large: boolean): void {
    const c = this.ctx;
    c.fillStyle = large ? "#cf98ed" : "#8cdbce";
    c.fillRect(-6, -6, 12, 12);
    c.fillRect(-4, -8, 8, 16);
    c.fillStyle = "#f4ecd6";
    c.fillRect(-4, -4, 8, 8);
    c.fillStyle = "#34545d";
    c.fillRect(0, -3, 1, 4);
    c.fillRect(0, 0, 3, 1);
  }

  private diamond(x: number, y: number, size: number): void {
    const c = this.ctx;
    c.beginPath();
    c.moveTo(x, y - size);
    c.lineTo(x + size, y);
    c.lineTo(x, y + size);
    c.lineTo(x - size, y);
    c.closePath();
    c.fill();
  }

  private enemy(enemy: EnemyState, time: number, worldId: number, worldKey: string, reducedMotion: boolean): void {
    const c = this.ctx;
    const species = enemy.species.toLowerCase();
    let seed = 0;
    for (const character of enemy.id) seed = (seed * 31 + character.charCodeAt(0)) >>> 0;
    const motion = reducedMotion
      ? { bob: 0, rotation: 0, scaleX: 1, scaleY: 1 }
      : enemySpriteMotion(enemy.kind, time, seed, enemy.warning);
    c.save();
    c.translate(Math.round(enemy.x), Math.round(enemy.y));
    c.scale(enemy.facing, 1);
    const periodSpecies = enemySpeciesForWorld(worldId);
    const periodFrame = periodSpecies.indexOf(species);
    const enemySheet = this.enemySheets.get(species);
    if (enemySheet && periodFrame !== -1) {
      const frame = enemyAnimationFrame(enemy.kind, time, seed, reducedMotion);
      const bounds = enemyFrameBounds(worldKey, species, frame);
      const size = enemyVisual(species);
      const w = size.w;
      const h = size.h;
      const floating = enemy.kind === "swimmer" || enemy.kind === "flyer";
      const bottom = floating ? size.h / 2 : 12;
      c.drawImage(enemySheet, bounds.x, bounds.y, bounds.w, bounds.h, -w / 2, bottom - h, w, h);
      if (enemy.warning) {
        c.fillStyle = "#ffe6a0";
        c.fillRect(-1, bottom - size.h - 12, 2, 6);
        c.fillRect(-1, bottom - size.h - 4, 2, 2);
      }
      c.restore();
      return;
    }
    c.translate(0, motion.bob);
    c.rotate(motion.rotation);
    c.scale(motion.scaleX, motion.scaleY);
    const atlasSpecies = ["anomalocaris", "orthoceratida", "pterygotus", "dunkleosteus", "arthropleura", "inostrancevia", "postosuchus", "allosaurus", "utahraptor", "trex", "gastornis", "kelenken", "smilodon", "trilobite", "meganeura", "mammuthus"];
    const frame = atlasSpecies.indexOf(species);
    if (this.creatureSheet && frame !== -1) {
      const bounds = this.spriteBounds(this.creatureSheet, "creatures", frame, 4, 4);
      const h = enemy.kind === "swimmer" ? 19 : frame === 13 ? 13 : 28;
      const w = bounds.w / bounds.h * h;
      const stride = enemy.kind === "flyer" ? Math.sin(time * 13) * 2 : Math.sin(time * 9) * 0.7;
      c.drawImage(this.creatureSheet, bounds.x, bounds.y, bounds.w, bounds.h, -w / 2, -h / 2 + stride, w, h);
      if (enemy.warning) {
        c.fillStyle = "#ffe6a0";
        c.fillRect(-1, -h / 2 - 12, 2, 6);
        c.fillRect(-1, -h / 2 - 4, 2, 2);
      }
      c.restore();
      return;
    }
    const marine = enemy.kind === "swimmer";
    const bird = /gastornis|kelenken|bird|meganeura|insect|pterosaur/.test(species) || enemy.kind === "flyer";
    if (/trilobite|arthrop|eurypter|scorpion/.test(species)) {
      c.fillStyle = "#b49f7c";
      c.fillRect(-11, -6, 22, 12);
      c.fillStyle = "#7c6b61";
      for (let i = -9; i < 9; i += 4) c.fillRect(i, -6, 1, 12);
      c.fillStyle = "#e2cc9a";
      c.fillRect(7, -4, 5, 8);
      for (let i = -8; i < 7; i += 4) {
        c.fillRect(i, -8, 2, 3);
        c.fillRect(i, 5, 2, 3);
      }
    } else if (marine) {
      c.fillStyle = "#79b6b6";
      c.fillRect(-12, -7, 23, 14);
      c.fillRect(-17, -4, 7, 8);
      c.fillStyle = "#426d88";
      c.fillRect(-6, -11, 10, 5);
      c.fillStyle = "#dbe5bf";
      c.fillRect(-4, 2, 13, 4);
      if (/nautil|orthoc|cephalo/.test(species)) {
        c.fillStyle = "#d3b080";
        for (let i = 0; i < 6; i++) c.fillRect(-22 + i * 5, -i - 2, 6, i * 2 + 4);
      }
    } else if (bird) {
      c.fillStyle = "#b98d61";
      c.fillRect(-9, -6, 17, 12);
      c.fillRect(2, -13, 9, 10);
      c.fillStyle = "#e0bd6b";
      c.fillRect(9, -10, 7, 3);
      const flap = Math.sin(time * 13) * 6;
      c.fillStyle = "#6d6959";
      c.fillRect(-10, -5 + flap, 10, 4);
      c.fillRect(-7, 7, 3, 7);
      c.fillRect(4, 7, 3, 7);
    } else {
      c.fillStyle = "#b67b64";
      c.fillRect(-13, -7, 25, 13);
      c.fillRect(5, -13, 12, 13);
      c.fillRect(-22, -3, 11, 4);
      c.fillStyle = "#715e55";
      const stride = Math.sin(time * 14) * 2;
      c.fillRect(-9, 5, 4, 6 + stride);
      c.fillRect(5, 5, 4, 6 - stride);
      c.fillStyle = "#e2c594";
      c.fillRect(9, -3, 9, 3);
    }
    c.fillStyle = "#f6e9bd";
    c.fillRect(7, -6, 3, 3);
    c.fillStyle = "#273340";
    c.fillRect(9, -5, 1, 2);
    if (enemy.warning) {
      c.fillStyle = "#ffe6a0";
      c.fillRect(-1, -25, 3, 8);
      c.fillRect(-1, -15, 3, 3);
    }
    c.restore();
  }

  private boss(kind: BossKind, x: number, y: number, facing: number, phase: string, time: number, worldKey: string, progress: number, hurt: number, vulnerable: boolean): void {
    const c = this.ctx;
    c.save();
    c.translate(Math.floor(x), Math.floor(y));
    c.scale(facing, 1);
    if (time > 0) {
      const pulse = Math.sin(time * (phase === "attack" ? 18 : 4));
      c.translate(0, pulse * (phase === "attack" ? 1.5 : 0.6));
      c.scale(1 + pulse * 0.015, 1 - pulse * 0.015);
      c.rotate(phase === "warning" ? -0.06 * progress : phase === "attack" ? 0.07 : 0);
    }
    if (hurt > 0) c.globalAlpha = 0.55 + Math.abs(Math.sin(hurt * 36)) * 0.45;
    if (phase === "defeated") {
      c.globalAlpha = 0.45;
      c.translate(0, 10);
    }
    const species = kind === "orthocone" ? "orthoceratida" : kind;
    const sheet = this.enemySheets.get(species);
    if (sheet) {
      const marine = ["kimberella", "anomalocaris", "orthocone", "pterygotus", "dunkleosteus"].includes(kind);
      const frame = time === 0 ? 0 : phase === "warning" ? 1 : phase === "attack" ? 2 + Math.floor(progress * 6) % 2 : Math.floor(time * 5) % 4;
      const bounds = enemyFrameBounds(worldKey, species, frame);
      const height = marine ? 54 : kind === "arthropleura" ? 38 : 70;
      const width = Math.min(148, bounds.w / bounds.h * height);
      c.drawImage(sheet, bounds.x, bounds.y, bounds.w, bounds.h, -width / 2, marine ? -height / 2 : 16 - height, width, height);
      if (phase === "warning") {
        c.fillStyle = "#fff1ac";
        c.fillRect(-2, -height - 5, 4, 10);
        c.fillRect(-2, -height + 8, 4, 3);
      }
      if (vulnerable) {
        c.strokeStyle = "#a5efd4";
        c.lineWidth = 1;
        c.strokeRect(-width / 2 - 3, marine ? -height / 2 - 3 : 13 - height, width + 6, height + 6);
      }
      c.restore();
      return;
    }
    const kinds: BossKind[] = ["anomalocaris", "orthocone", "pterygotus", "dunkleosteus", "arthropleura", "inostrancevia", "postosuchus", "allosaurus", "utahraptor", "trex", "gastornis", "kelenken", "smilodon"];
    if (this.creatureSheet && kinds.includes(kind)) {
      const bounds = this.spriteBounds(this.creatureSheet, "creatures", kinds.indexOf(kind), 4, 4);
      const marine = kinds.indexOf(kind) < 4;
      const height = marine ? 38 : kind === "arthropleura" ? 30 : 58;
      const width = bounds.w / bounds.h * height;
      c.drawImage(this.creatureSheet, bounds.x, bounds.y, bounds.w, bounds.h, -width * 0.5, marine ? -height * 0.5 : 16 - height, width, height);
      if (phase === "warning") {
        c.fillStyle = "#ffe5a2";
        c.fillRect(-1, -height - 3, 3, 8);
        c.fillRect(-1, -height + 8, 3, 3);
      }
      c.restore();
      return;
    }
    const marine = ["kimberella", "anomalocaris", "orthocone", "pterygotus", "dunkleosteus"].includes(kind);
    const bird = ["gastornis", "kelenken"].includes(kind);
    const colors: Record<BossKind, string> = {
      anomalocaris: "#cf906b", orthocone: "#d4b391", pterygotus: "#8c99a7", dunkleosteus: "#678e9a",
      arthropleura: "#a07852", inostrancevia: "#ac8b72", postosuchus: "#99845f", allosaurus: "#b78b65",
      utahraptor: "#6f9a9c", trex: "#8a8e66", gastornis: "#b0a18a", kelenken: "#b5886a", smilodon: "#cbaf7c",
      kimberella: "#c5a27d", spinosaurus: "#7f9e72", brown_bear: "#947453",
    };
    const color = phase === "warning" ? "#d2a070" : colors[kind];
    if (kind === "arthropleura") {
      for (let i = 0; i < 7; i++) {
        c.fillStyle = i % 2 ? color : shade(color, -20);
        c.fillRect(-35 + i * 11, -8 + Math.sin(time * 4 + i) * 2, 12, 15);
        c.fillStyle = "#493f39";
        c.fillRect(-32 + i * 11, 7, 3, 7);
      }
    } else if (kind === "orthocone") {
      c.fillStyle = color;
      for (let i = 0; i < 9; i++) {
        c.fillRect(-51 + i * 8, -3 - i, 9, 6 + i * 2);
        c.fillStyle = i % 2 ? color : shade(color, -24);
      }
      c.fillStyle = "#8d7982";
      for (let i = 0; i < 4; i++) c.fillRect(18, -10 + i * 6, 21 + Math.sin(time * 4 + i) * 6, 3);
    } else if (kind === "anomalocaris" || kind === "pterygotus") {
      c.fillStyle = shade(color, -25);
      c.fillRect(-32, -13, 64, 24);
      c.fillStyle = color;
      c.fillRect(-28, -15, 52, 26);
      for (let i = 0; i < 6; i++) {
        c.fillStyle = shade(color, i % 2 ? -20 : 15);
        c.fillRect(-24 + i * 8, -20, 6, 36);
      }
      c.fillStyle = "#d1b68a";
      c.fillRect(24, -18, 14, 5);
      c.fillRect(24, 9, 14, 5);
      c.fillRect(34, -18, 5, 12);
      c.fillRect(34, 2, 5, 12);
    } else {
      const mammal = kind === "smilodon" || kind === "inostrancevia";
      c.fillStyle = shade(color, -35);
      c.fillRect(-28, -18, 53, 28);
      c.fillRect(10, -35, bird ? 16 : 30, 24);
      c.fillStyle = color;
      c.fillRect(-25, -20, 49, 26);
      c.fillRect(11, -34, bird ? 15 : 28, 21);
      c.fillRect(-45, -14, 23, 8);
      c.fillRect(-54, -17, 14, 5);
      c.fillStyle = shade(color, 22);
      c.fillRect(-20, -20, 38, 5);
      c.fillRect(15, -34, 20, 4);
      c.fillStyle = "#d1c698";
      c.fillRect(17, -16, 23, 4);
      if (bird) c.fillRect(25, -31, 17, 6);
      c.fillStyle = shade(color, -20);
      const step = phase === "attack" ? Math.sin(time * 18) * 4 : 0;
      c.fillRect(-19, 3, 9, 12 + step);
      c.fillRect(11, 3, 9, 12 - step);
      c.fillStyle = "#f9eac7";
      if (kind === "smilodon" || marine) {
        c.fillRect(28, -13, 3, 9);
        c.fillRect(35, -13, 3, 8);
      }
      if (mammal) {
        c.fillStyle = shade(color, -20);
        for (let i = 0; i < 5; i++) c.fillRect(-20 + i * 9, -18, 3, 7);
      }
    }
    c.fillStyle = "#ffe098";
    c.fillRect(marine ? 22 : 25, marine ? -12 : -29, 5, 4);
    c.fillStyle = "#352a37";
    c.fillRect(marine ? 25 : 28, marine ? -12 : -29, 2, 4);
    if (phase === "warning") {
      c.fillStyle = "#ffc981";
      c.fillRect(0, -53, 3, 10);
      c.fillRect(0, -40, 3, 3);
    }
    c.restore();
  }

  private chase(kind: string, x: number, time: number): void {
    const c = this.ctx;
    c.fillStyle = kind === "avalanche" ? "#b8e4ed" : kind === "wave" ? "#3ca8ba" : kind === "fire" ? "#ed8c4b" : "#7d645b";
    c.fillRect(x - 500, 0, 500, 280);
    for (let i = 0; i < 18; i++) {
      const offset = Math.sin(i * 7 + time * 5) * 9;
      c.fillRect(x - 4, i * 17, 8 + offset, 18);
    }
  }

  private weather(mission: Mission, state: GameSnapshot, reducedMotion: boolean): void {
    const c = this.ctx;
    const weather = mission.weather;
    const t = reducedMotion ? 0 : state.elapsed;
    if (weather === "mist" || weather === "sandstorm") {
      c.fillStyle = weather === "mist" ? "rgba(165, 205, 198, 0.15)" : "rgba(211, 174, 119, 0.18)";
      c.fillRect(0, 0, 480, 270);
      for (let i = 0; i < 4; i++) c.fillRect(((t * 8 + i * 140) % 700) - 200, 60 + i * 48, 220, 9);
    }
    if (weather !== "clear" && weather !== "mist") {
      c.fillStyle = weather === "snow" ? "rgba(221, 244, 249, 0.8)" : weather === "ash" ? "rgba(246, 174, 109, 0.7)" : "rgba(176, 221, 223, 0.5)";
      for (let i = 0; i < 44; i++) {
        const x = (seeded(i) * 500 - t * (weather === "rain" ? 45 : 15) + 5000) % 500 - 10;
        const y = (seeded(i + 100) * 280 + t * (weather === "rain" ? 200 : 22)) % 280;
        c.fillRect(Math.floor(x), Math.floor(y), 1, weather === "rain" ? 7 : 2);
      }
    }
  }

  private spriteBounds(image: HTMLImageElement, key: string, index: number, columns: number, rows: number): Rect {
    const cached = this.frameBounds.get(`${key}-${index}`);
    if (cached) return cached;
    const w = Math.floor(image.naturalWidth / columns);
    const h = Math.floor(image.naturalHeight / rows);
    const x = index % columns * w;
    const y = Math.floor(index / columns) * h;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, x, y, w, h, 0, 0, w, h);
    const pixels = context.getImageData(0, 0, w, h).data;
    let left = w;
    let top = h;
    let right = 0;
    let bottom = 0;
    for (let py = 0; py < h; py++) {
      for (let px = 0; px < w; px++) {
        if (pixels[(py * w + px) * 4 + 3] < 100) continue;
        left = Math.min(left, px);
        right = Math.max(right, px);
        top = Math.min(top, py);
        bottom = Math.max(bottom, py);
      }
    }
    const bounds = right > left && bottom > top ? { x: x + left, y: y + top, w: right - left + 1, h: bottom - top + 1 } : { x, y, w, h };
    this.frameBounds.set(`${key}-${index}`, bounds);
    return bounds;
  }
}
