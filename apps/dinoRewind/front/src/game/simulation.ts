import {
  type BossState,
  type Difficulty,
  type EnemyState,
  type GameCommand,
  type GameInput,
  type GameResult,
  type GameSnapshot,
  type Mission,
  type Movable,
  type Platform,
  type PlayerState,
  type Point,
  type Rect,
  type SoundEvent,
  type TemporalPower,
  type WaterZone,
} from "./types";
import { enemyBounds } from "./spriteCatalog";
import { splitAtGaps, terrainPlatforms, vinePoint } from "./terrain";

const STEP = 1 / 60;
const HALF_WIDTH = 9;
const HALF_HEIGHT = 12;
const GRAVITY = 900;
const JUMP_SPEED = 310;
const SWIM_STROKE_SPEED = 80;
const COYOTE = 0.1;
const JUMP_BUFFER = 0.12;

type Projectile = Point & { id: number; vx: number; vy: number; kind: "wave" | "rock" | "jet" | "branch" | "bubble" | "fossil"; ttl: number };

export function intersects(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function body(point: Point, w = HALF_WIDTH * 2, h = HALF_HEIGHT * 2): Rect {
  return { x: point.x - w / 2, y: point.y - h / 2, w, h };
}

function maxHealth(difficulty: Difficulty): number {
  return difficulty === "adventure" ? 4 : difficulty === "expert" ? 2 : 3;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function enemyPhaseOffset(id: string, period: number): number {
  let hash = 0;
  for (let index = 0; index < id.length; index++) hash = (Math.imul(hash, 31) + id.charCodeAt(index)) >>> 0;
  return hash / 0x100000000 * period;
}

export function platformPosition(platform: Platform, time: number): Platform {
  if (!platform.motion) return platform;
  const motion = platform.motion;
  const offset = Math.sin(time * Math.PI * 2 / motion.period + motion.phase) * motion.distance;
  return { ...platform, [motion.axis]: platform[motion.axis] + offset };
}

export function hazardActive(period: number, phase: number, time: number): boolean {
  return (time + phase) % period > period * 0.48;
}

export class Simulation {
  readonly mission: Mission;
  readonly difficulty: Difficulty;
  readonly player: PlayerState;
  readonly enemies: EnemyState[];
  readonly collected = new Set<string>();
  readonly activated = new Set<string>();
  readonly broken = new Set<string>();
  phase: GameSnapshot["phase"] = "playing";
  reason: GameSnapshot["reason"] = null;
  elapsed = 0;
  remaining: number;
  globalRemaining: number | null;
  roar = 0;
  roarCooldown = 0;
  environmentTime = 0;
  energy = 1;
  oxygen = 12;
  readonly maxOxygen: number;
  powerActive = 0;
  powerCooldown = 0;
  checkpoint = 0;
  boss: BossState | null;
  power: TemporalPower;
  readonly movables: Array<Movable & { vy: number }>;
  private accumulator = 0;
  private input: GameInput = { axis: 0, vertical: 0, jump: false, attack: false, power: false, roar: false };
  private lastInput: GameInput = { ...this.input };
  private jumpBuffer = 0;
  private jumpHold = 0;
  private coyote = 0;
  private runTime = 0;
  private attackCooldown = 0;
  private attackHits = new Set<string>();
  private crumbleTimes = new Map<string, number>();
  private standingPlatform: string | null = null;
  private platforms: Platform[];
  private sounds: SoundEvent[] = [];
  private bossTime = 0;
  private bossInvulnerability = 0;
  private bossSwitchHits = new Set<string>();
  private lastBossPhase = "idle";
  private bossResonance = 0;
  private roarRequested = false;
  private projectiles: Projectile[] = [];
  private projectileId = 0;
  private damageEvents = 0;
  private cloudContact = new Map<string, number>();
  private attachedVine: string | null = null;
  private vineDistance = 0;
  private vineCooldown = 0;
  private chaseRestartX = 0;
  private chaseRestartTime = 0;

  constructor(mission: Mission, difficulty: Difficulty = "classic", globalRemaining?: number) {
    this.mission = mission;
    this.maxOxygen = mission.breathing?.capacity ?? 12;
    this.oxygen = this.maxOxygen;
    this.power = mission.power;
    this.movables = (mission.movables ?? []).map((movable) => ({ ...movable, vy: 0 }));
    this.difficulty = difficulty;
    const multiplier = difficulty === "adventure" ? 1.4 : difficulty === "expert" ? 0.85 : 1;
    this.remaining = mission.timeLimit * multiplier;
    this.globalRemaining = globalRemaining === undefined ? null : Number.isFinite(globalRemaining) ? Math.max(0, globalRemaining) : 0;
    this.player = {
      ...mission.playerStart,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      swimming: false,
      health: maxHealth(difficulty),
      maxHealth: maxHealth(difficulty),
      shield: false,
      invulnerable: 0,
      attack: 0,
      attackKind: "bite",
      pose: "idle",
    };
    this.enemies = mission.enemies.map((enemy) => ({
      ...enemy,
      alive: true,
      facing: enemy.chargeDirection ?? -1,
      warning: false,
      originX: enemy.x,
      originY: enemy.y,
      attackCooldown: enemy.attack ? enemy.attack.period * 0.35 : 0,
      phaseOffset: enemyPhaseOffset(enemy.id, enemy.period),
    }));
    this.platforms = terrainPlatforms(mission).map((platform) => platformPosition(platform, 0));
    this.boss = mission.boss ? {
      x: mission.boss.x,
      y: mission.boss.y,
      health: Math.ceil(mission.boss.health * (difficulty === "adventure" ? 0.85 : difficulty === "expert" ? 1.25 : 1)),
      maxHealth: Math.ceil(mission.boss.health * (difficulty === "adventure" ? 0.85 : difficulty === "expert" ? 1.25 : 1)),
      kind: mission.boss.kind,
      phase: "idle",
      phaseProgress: 0,
      hurt: 0,
      facing: -1,
      active: false,
      encounter: mission.boss.roar?.environment ?? (["kimberella", "anomalocaris", "orthocone", "pterygotus", "dunkleosteus"].includes(mission.boss.kind) ? "aquatic" : "ground"),
      vulnerable: false,
    } : null;
    this.player.swimming = Boolean(this.waterAtPlayer());
    if (this.player.swimming) this.player.pose = "swim";
  }

  command(command: GameCommand): void {
    if (command.type === "axis") this.input.axis = clamp(command.value, -1, 1);
    else if (command.type === "vertical") this.input.vertical = clamp(command.value, -1, 1);
    else if (command.type === "selectPower") {
      if (this.powerActive === 0 && (this.mission.powers ?? [this.mission.power]).includes(command.value)) this.power = command.value;
    } else this.input[command.type] = command.active;
  }

  resumeCheckpoint(): boolean {
    if (this.phase !== "lost" || this.remaining <= 0 || this.globalRemaining === 0 || this.checkpoint === 0) return false;
    const point = this.mission.checkpoints[this.checkpoint - 1];
    this.player.x = point.x;
    this.player.y = point.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.health = this.player.maxHealth;
    this.oxygen = this.maxOxygen;
    this.player.invulnerable = 1.5;
    this.player.swimming = Boolean(this.waterAtPlayer());
    this.player.pose = this.player.swimming ? "swim" : "idle";
    this.player.attack = 0;
    this.player.attackKind = "bite";
    this.phase = "playing";
    this.reason = null;
    this.standingPlatform = null;
    this.attachedVine = null;
    this.chaseRestartX = point.x;
    this.chaseRestartTime = this.elapsed;
    this.projectiles = [];
    this.clearInput();
    return true;
  }

  addCheckpointAtPlayer(): Point | null {
    if (this.phase !== "playing" || (!this.player.grounded && !this.player.swimming)) return null;
    const support = this.mission.platforms.find((platform) => platform.id === this.standingPlatform);
    if (!this.player.swimming && (!support || (support.kind !== "solid" && support.kind !== "oneWay"))) return null;
    const point = {
      x: Math.round(clamp(this.player.x, 40, this.mission.width - 40)),
      y: Math.round(this.player.y),
    };
    if (this.mission.checkpoints.some((checkpoint) => Math.abs(checkpoint.x - point.x) < 48)) return null;
    this.mission.checkpoints.push(point);
    this.checkpoint = this.mission.checkpoints.length;
    return point;
  }

  jumpToNextCheckpoint(): boolean {
    if (this.phase !== "playing" || this.mission.checkpoints.length === 0) return false;
    const index = this.checkpoint % this.mission.checkpoints.length;
    const point = this.mission.checkpoints[index];
    this.player.x = point.x;
    this.player.y = point.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.swimming = Boolean(this.waterAtPlayer());
    this.player.grounded = !this.player.swimming;
    this.player.pose = this.player.swimming ? "swim" : "idle";
    this.oxygen = this.maxOxygen;
    this.standingPlatform = null;
    this.attachedVine = null;
    this.checkpoint = index + 1;
    this.clearInput();
    return true;
  }

  clearInput(): void {
    this.input = { axis: 0, vertical: 0, jump: false, attack: false, power: false, roar: false };
    this.lastInput = { ...this.input };
    this.jumpBuffer = 0;
  }

  advance(delta: number): void {
    if (this.phase !== "playing" || !Number.isFinite(delta) || delta <= 0) return;
    this.accumulator += Math.min(delta, 0.1);
    while (this.accumulator >= STEP && this.phase === "playing") {
      this.step(STEP);
      this.accumulator -= STEP;
    }
  }

  snapshot(): GameSnapshot {
    return {
      phase: this.phase,
      reason: this.reason,
      difficulty: this.difficulty,
      elapsed: this.elapsed,
      environmentTime: this.environmentTime,
      remaining: Math.max(0, this.remaining),
      globalRemaining: this.globalRemaining,
      roar: this.roar,
      roarCooldown: this.roarCooldown,
      player: { ...this.player },
      enemies: this.enemies.map((enemy) => ({ ...enemy })),
      boss: this.boss ? { ...this.boss } : null,
      platforms: this.platforms,
      cloudContact: Object.fromEntries(this.cloudContact),
      attachedVine: this.attachedVine,
      collected: [...this.collected],
      activated: [...this.activated],
      broken: [...this.broken],
      fossils: this.fossilIds().length,
      energy: this.energy,
      oxygen: this.oxygen,
      maxOxygen: this.maxOxygen,
      powerActive: this.powerActive,
      powerCooldown: this.powerCooldown,
      cameraX: clamp(this.player.x - 160, 0, this.mission.width - 480),
      chaseX: this.chaseX(),
      checkpoint: this.checkpoint,
      projectiles: this.projectiles.map(({ x, y, id, kind }) => ({ x, y, id, kind })),
      movables: this.movables.map(({ vy: _vy, ...movable }) => movable),
      power: this.power,
    };
  }

  result(): GameResult {
    const won = this.phase === "won";
    const fossils = this.fossilIds();
    const remainingMs = Math.max(0, Math.round(this.remaining * 1000));
    return {
      missionId: this.mission.id,
      difficulty: this.difficulty,
      won,
      reason: this.reason,
      remainingMs,
      fossils,
      stars: won ? 1 + Number(fossils.length === 3) + Number(remainingMs >= this.mission.medalTime * 1000) : 0,
      core: won && this.mission.boss !== null && this.mission.boss.core !== false,
    };
  }

  drainSounds(): SoundEvent[] {
    return this.sounds.splice(0);
  }

  drainDamageEvents(): number {
    const count = this.damageEvents;
    this.damageEvents = 0;
    return count;
  }

  private fossilIds(): string[] {
    return this.mission.collectibles.filter((item) => item.kind === "fossil" && this.collected.has(item.id)).map((item) => item.id);
  }

  private step(dt: number): void {
    this.elapsed += dt;
    if (this.globalRemaining !== null) {
      this.globalRemaining = Math.max(0, this.globalRemaining - dt);
      if (this.globalRemaining < 0.00001) {
        this.globalRemaining = 0;
        this.lose("anomaly");
        return;
      }
    }
    this.remaining -= dt;
    if (this.remaining <= 0.00001) {
      this.remaining = 0;
      this.lose("time");
      return;
    }

    const slowed = this.powerActive > 0 && this.power === "slow";
    const environmentDt = slowed ? dt * 0.3 : dt;
    this.environmentTime += environmentDt;
    this.player.invulnerable = Math.max(0, this.player.invulnerable - dt);
    this.player.attack = Math.max(0, this.player.attack - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.roar = Math.max(0, this.roar - dt);
    this.roarCooldown = Math.max(0, this.roarCooldown - dt);
    this.bossResonance = Math.max(0, this.bossResonance - environmentDt);
    this.roarRequested = this.input.roar && !this.lastInput.roar && this.roarCooldown === 0;
    if (this.roarRequested) {
      this.roar = 0.65;
      this.roarCooldown = 3;
      this.sounds.push("roar");
    }
    this.bossInvulnerability = Math.max(0, this.bossInvulnerability - dt);
    if (this.boss) this.boss.hurt = Math.max(0, this.boss.hurt - dt);
    this.powerActive = Math.max(0, this.powerActive - dt);
    this.powerCooldown = Math.max(0, this.powerCooldown - dt);
    this.energy = Math.min(1, this.energy + dt * 0.075);

    if (this.input.jump && !this.lastInput.jump) this.jumpBuffer = JUMP_BUFFER;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    if (this.input.attack && !this.lastInput.attack && this.attackCooldown === 0) {
      this.player.attack = 0.18;
      this.player.attackKind = Math.abs(this.input.axis) > 0.1 ? "tail" : "bite";
      this.attackCooldown = 0.32;
      this.attackHits.clear();
      this.sounds.push("attack");
    }
    if (this.input.power && !this.lastInput.power && this.powerCooldown === 0 && this.energy >= 0.35) {
      this.powerActive = this.power === "dash" ? 0.22 : 3;
      this.powerCooldown = this.power === "dash" ? 2 : 6;
      this.energy -= 0.35;
      this.sounds.push("power");
    }

    this.updatePlatforms();
    this.updateMovables(dt);
    this.movePlayer(dt);
    this.updateClouds(dt);
    this.updateBreakables();
    this.updateEnemies(environmentDt);
    this.updateBoss(environmentDt);
    this.updateProjectiles(environmentDt);
    this.updateInteractions(dt);
    this.updateHazards();

    if (this.phase !== "playing") return;
    if (this.player.y > 310 || this.player.y < -120) {
      this.lose("fall");
      return;
    }
    if (this.mission.chase && this.player.x - HALF_WIDTH < this.chaseX()) {
      this.lose("chase");
      return;
    }

    const goalOpen = (!this.boss || this.boss.health <= 0) && this.mission.switches.every((item) => this.activated.has(item.id));
    if (goalOpen && Math.abs(this.player.x - this.mission.goal.x) < 22 && Math.abs(this.player.y - this.mission.goal.y) < 38) {
      this.phase = "won";
      this.player.vx = 0;
      this.player.vy = 0;
      this.sounds.push("win");
    }

    this.lastInput = { ...this.input };
  }

  private updatePlatforms(): void {
    const previous = this.platforms.find((platform) => platform.id === this.standingPlatform && this.player.x >= platform.x && this.player.x <= platform.x + platform.w);
    this.platforms = terrainPlatforms(this.mission)
      .filter((platform) => !this.broken.has(platform.id))
      .map((platform) => platformPosition(platform, this.environmentTime));
    for (const [id, start] of this.crumbleTimes) {
      const definition = this.mission.platforms.find((platform) => platform.id === id);
      if (definition && this.elapsed - start > (definition.delay ?? 0.7)) {
        this.broken.add(id);
        this.platforms = this.platforms.filter((platform) => platform.id !== id);
      }
    }
    if (previous) {
      const current = this.platforms.find((platform) => platform.id === previous.id && platform.w === previous.w && platform.kind === "moving");
      if (current) {
        this.player.x += current.x - previous.x;
        this.player.y += current.y - previous.y;
      }
    }
  }

  private updateClouds(dt: number): void {
    const cloud = this.platforms.find((platform) => platform.id === this.standingPlatform && platform.kind === "cloud");
    if (!cloud) return;
    const contact = (this.cloudContact.get(cloud.id) ?? 0) + dt;
    this.cloudContact.set(cloud.id, contact);
    if (contact >= 3 - 0.00001) {
      this.broken.add(cloud.id);
      this.platforms = this.platforms.filter((platform) => platform.id !== cloud.id);
      this.player.grounded = false;
      this.standingPlatform = null;
      this.sounds.push("break");
    }
  }

  private blockers(): Platform[] {
    const mechanisms: Platform[] = this.mission.mechanisms
      .filter((mechanism) => {
        const active = mechanism.switchIds.every((id) => this.activated.has(id));
        return mechanism.kind === "gate" ? !active : active;
      })
      .map((mechanism) => ({ ...mechanism, kind: "solid", surface: "rock" }));
    const breakables: Platform[] = (this.mission.breakables ?? [])
      .filter((item) => !this.broken.has(item.id))
      .map((item) => ({ ...item, kind: "solid", surface: "rock" }));
    return [...this.platforms, ...mechanisms, ...breakables];
  }

  private attackBox(): Rect | null {
    const player = this.player;
    if (player.attack <= 0) return null;
    if (player.attackKind === "tail") {
      return { x: player.x - 58, y: player.y - 20, w: 116, h: 40 };
    }
    return {
      x: player.facing > 0 ? player.x + 4 : player.x - 48,
      y: player.y - 16,
      w: 44,
      h: 32,
    };
  }

  private updateBreakables(): void {
    const hitbox = this.attackBox();
    if (!hitbox) return;
    for (const item of this.mission.breakables ?? []) {
      if (this.broken.has(item.id) || !intersects(hitbox, item)) continue;
      this.broken.add(item.id);
      this.sounds.push("break");
    }
  }

  private waterAtPlayer(): WaterZone | undefined {
    const shift = this.mission.waterLevel
      ? Math.sin(this.environmentTime * Math.PI * 2 / this.mission.waterLevel.period) * this.mission.waterLevel.amplitude
      : 0;
    return this.mission.waters
      .flatMap((zone) => splitAtGaps(zone, this.mission.gaps ?? []))
      .map((zone) => ({ ...zone, y: zone.y + shift, h: zone.h - shift }))
      .find((zone) => this.player.x > zone.x && this.player.x < zone.x + zone.w
        && this.player.y + HALF_HEIGHT / 2 > zone.y && this.player.y - HALF_HEIGHT < zone.y + zone.h);
  }

  private updateBreathing(dt: number, water: WaterZone | undefined): void {
    const head = { x: this.player.x + this.player.facing * 5, y: this.player.y - HALF_HEIGHT * 0.65 };
    const containsHead = (zone: Rect) => head.x >= zone.x && head.x <= zone.x + zone.w
      && head.y >= zone.y && head.y <= zone.y + zone.h;
    const submerged = water && containsHead(water);
    const breathing = this.mission.airPockets.some(containsHead);
    const protectedByBubble = this.powerActive > 0 && this.power === "bubble";
    if (submerged && !breathing && !protectedByBubble) {
      this.oxygen = Math.max(0, this.oxygen - dt);
      if (this.oxygen === 0) this.damage();
    } else {
      this.oxygen = Math.min(this.maxOxygen, this.oxygen + dt * (this.mission.breathing?.refillRate ?? 9));
    }
  }

  private movePlayer(dt: number): void {
    const p = this.player;
    if (this.moveOnVine(dt)) {
      this.constrainPlayerToTopEdge();
      return;
    }
    const previousBody = body(p);
    const water = this.waterAtPlayer();
    p.swimming = Boolean(water);
    const support = this.platforms.find((platform) => platform.id === this.standingPlatform);
    const material = support?.surface ?? "rock";

    this.runTime = Math.abs(this.input.axis) > 0.1 ? this.runTime + dt : 0;
    const crouching = p.grounded && this.input.vertical > 0.5 && !water;
    const speed = water ? 115 : crouching ? 72 : material === "mud" ? 102 : this.runTime > 0.65 ? 195 : 155;
    const acceleration = water ? 650 : material === "ice" ? 300 : 1450;
    const target = this.input.axis * speed;
    const friction = this.input.axis === 0 ? material === "ice" ? 130 : 1600 : acceleration;
    p.vx += clamp(target - p.vx, -friction * dt, friction * dt);
    if (Math.abs(this.input.axis) > 0.1) p.facing = this.input.axis < 0 ? -1 : 1;
    if (this.powerActive > 0 && this.power === "dash") {
      p.vx = p.facing * 400;
      p.vy = 0;
    }

    this.coyote = p.grounded ? COYOTE : Math.max(0, this.coyote - dt);
    if (water) {
      p.vy += (85 + Math.max(0, this.input.vertical) * 140) * dt;
      if (this.jumpBuffer > 0) {
        p.vy = -SWIM_STROKE_SPEED;
        this.jumpBuffer = 0;
        this.sounds.push("jump");
      }
      p.vy = clamp(p.vy, -SWIM_STROKE_SPEED, 115);
    } else {
      if (this.jumpBuffer > 0 && this.coyote > 0) {
        p.vy = -JUMP_SPEED;
        p.grounded = false;
        this.standingPlatform = null;
        this.coyote = 0;
        this.jumpHold = 0;
        this.jumpBuffer = 0;
        this.sounds.push("jump");
      }
      this.jumpHold += dt;
      const gravityScale = this.input.jump && p.vy < 0 && this.jumpHold < 0.2 ? 0.55 : 1;
      p.vy += GRAVITY * gravityScale * dt;
      if (!this.input.jump && this.lastInput.jump && p.vy < -110) p.vy = -110;
    }

    const collision = this.blockers();
    const driftX = water ? water.currentX : this.mission.wind;
    p.x += (p.vx + driftX) * dt;
    p.x = clamp(p.x, HALF_WIDTH, this.mission.width - HALF_WIDTH);
    for (const movable of this.movables) {
      if (!intersects(body(p), movable)) continue;
      const direction = p.x < movable.x + movable.w / 2 ? 1 : -1;
      const displacement = direction * Math.min(Math.abs(p.vx) * dt, 65 * dt);
      const next = { ...movable, x: movable.x + displacement };
      if (!collision.some((platform) => platform.kind === "solid" && intersects(next, platform))) movable.x = clamp(next.x, 0, this.mission.width - movable.w);
      p.x = direction > 0 ? movable.x - HALF_WIDTH : movable.x + movable.w + HALF_WIDTH;
    }
    for (const platform of collision) {
      if (platform.kind !== "solid" || !intersects(body(p), platform)) continue;
      if (previousBody.x + previousBody.w <= platform.x + 1) p.x = platform.x - HALF_WIDTH;
      else if (previousBody.x >= platform.x + platform.w - 1) p.x = platform.x + platform.w + HALF_WIDTH;
      else continue;
      p.vx = 0;
    }

    const beforeY = p.y;
    p.y += (p.vy + (water?.currentY ?? 0)) * dt;
    p.grounded = false;
    this.standingPlatform = null;
    for (const platform of collision) {
      if (!intersects(body(p), platform)) continue;
      if (p.vy >= 0 && beforeY + HALF_HEIGHT <= platform.y + 3) {
        p.y = platform.y - HALF_HEIGHT;
        p.vy = 0;
        p.grounded = true;
        this.standingPlatform = platform.id;
        if (platform.kind === "crumble" && !this.crumbleTimes.has(platform.id)) this.crumbleTimes.set(platform.id, this.elapsed);
        if (platform.surface === "hot") this.damage();
      } else if (platform.kind === "solid" && p.vy < 0 && beforeY - HALF_HEIGHT >= platform.y + platform.h - 3) {
        p.y = platform.y + platform.h + HALF_HEIGHT;
        p.vy = 0;
      }
    }
    this.constrainPlayerToTopEdge();
    if (water && water.y + water.h >= 270 && p.y + HALF_HEIGHT > 270) {
      p.y = 270 - HALF_HEIGHT;
      p.vy = Math.min(0, p.vy);
    }
    const currentWater = this.waterAtPlayer();
    p.swimming = Boolean(currentWater);
    this.updateBreathing(dt, currentWater);
    p.pose = p.invulnerable > 0.9 ? "hurt"
      : p.attack > 0 ? "attack"
        : p.swimming ? "swim"
          : !p.grounded ? "jump"
            : this.input.vertical > 0.5 ? "crouch"
              : this.input.vertical < -0.5 ? "lookUp"
                : Math.abs(p.vx) > 20 ? this.runTime > 0.65 ? "run" : "walk" : "idle";
  }

  private constrainPlayerToTopEdge(): void {
    if (this.player.y >= HALF_HEIGHT) return;
    this.player.y = HALF_HEIGHT;
    this.player.vy = Math.max(0, this.player.vy);
    this.attachedVine = null;
  }

  private moveOnVine(dt: number): boolean {
    const p = this.player;
    this.vineCooldown = Math.max(0, this.vineCooldown - dt);
    const vines = this.mission.vines ?? [];
    if (!this.attachedVine && this.vineCooldown === 0 && (this.input.vertical < -0.35 || this.input.attack && !this.lastInput.attack)) {
      const mouth = { x: p.x + p.facing * 12, y: p.y - 7 };
      for (const vine of vines) {
        const end = vinePoint(vine, this.environmentTime);
        const dx = end.x - vine.x;
        const dy = end.y - vine.y;
        const fraction = clamp(((mouth.x - vine.x) * dx + (mouth.y - vine.y) * dy) / (vine.length * vine.length), 0.16, 1);
        const grip = vinePoint(vine, this.environmentTime, fraction * vine.length);
        if (Math.hypot(mouth.x - grip.x, mouth.y - grip.y) > 20) continue;
        this.attachedVine = vine.id;
        this.vineDistance = fraction * vine.length;
        this.jumpBuffer = 0;
        this.sounds.push("attack");
        break;
      }
    }
    const vine = vines.find((item) => item.id === this.attachedVine);
    if (!vine) return false;
    if (this.input.jump && !this.lastInput.jump || this.powerActive > 0 && this.power === "dash" || p.invulnerable > 1.2) {
      const previous = vinePoint(vine, this.environmentTime - dt, this.vineDistance);
      const now = vinePoint(vine, this.environmentTime, this.vineDistance);
      this.attachedVine = null;
      this.vineCooldown = 0.4;
      p.vx = clamp((now.x - previous.x) / dt + this.input.axis * 150, -240, 240);
      p.vy = this.input.jump ? -280 : 0;
      this.jumpBuffer = 0;
      this.coyote = 0;
      if (this.input.jump) this.sounds.push("jump");
      return false;
    }
    this.vineDistance = clamp(this.vineDistance + this.input.vertical * 65 * dt, 18, vine.length);
    const grip = vinePoint(vine, this.environmentTime, this.vineDistance);
    const next = { x: grip.x - p.facing * 12, y: grip.y + 7 };
    const blocked = next.x < HALF_WIDTH || next.x > this.mission.width - HALF_WIDTH
      || this.blockers().some((platform) => platform.kind === "solid" && intersects(body(next), platform));
    if (blocked || this.vineDistance >= vine.length && this.input.vertical > 0.5) {
      this.attachedVine = null;
      this.vineCooldown = 0.4;
      return false;
    }
    p.vx = (next.x - p.x) / dt;
    p.vy = (next.y - p.y) / dt;
    p.x = next.x;
    p.y = next.y;
    p.grounded = false;
    this.standingPlatform = null;
    p.swimming = Boolean(this.waterAtPlayer());
    this.updateBreathing(dt, this.waterAtPlayer());
    p.pose = "climb";
    return true;
  }

  private updateEnemies(dt: number): void {
    const t = this.environmentTime;
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const phase = (t + enemy.phaseOffset) % enemy.period;
      enemy.warning = (enemy.kind === "charger" || enemy.kind === "ambusher")
        && phase > enemy.period * 0.52 && phase < enemy.period * 0.68;
      const oldX = enemy.x;
      if (enemy.kind === "walker") enemy.x = enemy.originX + Math.sin(t * enemy.speed / Math.max(1, enemy.patrol)) * enemy.patrol;
      if (enemy.kind === "swimmer") {
        enemy.x = enemy.originX + Math.sin(t * enemy.speed / Math.max(1, enemy.patrol)) * enemy.patrol;
        enemy.y = enemy.originY + Math.sin(t * 1.8) * 18;
      }
      if (enemy.kind === "flyer") {
        enemy.x = enemy.originX + Math.sin(t * enemy.speed / Math.max(1, enemy.patrol)) * enemy.patrol;
        enemy.y = enemy.originY + Math.sin(t * 2.6) * 24;
      }
      if (enemy.kind === "jumper") {
        enemy.x = enemy.originX + Math.sin(t * enemy.speed / Math.max(1, enemy.patrol)) * enemy.patrol;
        enemy.y = enemy.originY - Math.max(0, Math.sin(phase / enemy.period * Math.PI * 2)) * 62;
      }
      if (enemy.kind === "charger" && enemy.chargeDirection !== undefined) {
        if (!enemy.warning) {
          enemy.x += enemy.chargeDirection * enemy.speed * 2.5 * dt;
          const halfWidth = enemyBounds(enemy).w / 2;
          if (enemy.chargeDirection > 0 && enemy.x - halfWidth > this.mission.width) enemy.x = -halfWidth;
          if (enemy.chargeDirection < 0 && enemy.x + halfWidth < 0) enemy.x = this.mission.width + halfWidth;
        }
      } else if (enemy.kind === "charger" || enemy.kind === "ambusher") {
        if (enemy.warning) enemy.facing = this.player.x < enemy.x ? -1 : 1;
        if (phase >= enemy.period * 0.68) enemy.x += enemy.facing * enemy.speed * 2.5 * dt;
        else if (!enemy.warning) enemy.x += clamp(enemy.originX - enemy.x, -enemy.speed * dt, enemy.speed * dt);
        enemy.x = clamp(enemy.x, enemy.originX - enemy.patrol, enemy.originX + enemy.patrol);
      }
      if (enemy.attack) {
        enemy.attackCooldown = Math.max(0, enemy.attackCooldown - dt);
        const distance = Math.abs(enemy.x - this.player.x);
        enemy.warning = distance < 390 && enemy.attackCooldown < 0.55;
        if (distance < 390 && enemy.attackCooldown === 0) {
          enemy.facing = this.player.x < enemy.x ? -1 : 1;
          const vy = enemy.attack.projectile === "bubble"
            ? clamp((this.player.y - enemy.y) * 0.22, -24, 24)
            : enemy.attack.projectile === "fossil" ? -28 : 0;
          this.fire(enemy.x, enemy.y - 4, enemy.facing * enemy.attack.speed, vy, enemy.attack.projectile);
          enemy.attackCooldown = enemy.attack.period;
        }
      }
      if (!enemy.warning && Math.abs(enemy.x - oldX) > 0.01) enemy.facing = enemy.x < oldX ? -1 : 1;

      const hitbox = this.attackBox();
      if (hitbox && intersects(hitbox, enemyBounds(enemy))) {
        enemy.alive = false;
        this.sounds.push("attack");
        continue;
      }
      if (intersects(body(this.player), enemyBounds(enemy))) this.damage();
    }
  }

  private updateBoss(dt: number): void {
    const boss = this.boss;
    const definition = this.mission.boss;
    if (!boss || !definition || boss.health <= 0) return;
    if (!boss.active && this.player.x < definition.arenaStart - 110) return;
    if (!boss.active) {
      this.sounds.push("roar");
      this.bossTime = 0;
      boss.facing = this.player.x < boss.x ? -1 : 1;
    }
    boss.active = true;
    if (this.bossResonance === 0) this.bossTime += dt;
    const t = this.bossTime;
    const enraged = boss.health <= boss.maxHealth * 0.5;
    const period = Math.max(3.2, definition.period);
    const idleDuration = period * 0.25;
    const warningDuration = Math.max(0.65, period * 0.2);
    const attackDuration = period * 0.28;
    const recoveryDuration = Math.max(0.85, period - idleDuration - warningDuration - attackDuration);
    const cycleDuration = idleDuration + warningDuration + attackDuration + recoveryDuration;
    const phaseTime = t % cycleDuration;
    const warningStart = idleDuration;
    const attackStart = warningStart + warningDuration;
    const recoveryStart = attackStart + attackDuration;
    boss.phase = phaseTime < warningStart ? "idle" : phaseTime < attackStart ? "warning" : phaseTime < recoveryStart ? "attack" : "recover";
    const phaseStart = boss.phase === "idle" ? 0 : boss.phase === "warning" ? warningStart : boss.phase === "attack" ? attackStart : recoveryStart;
    const phaseDuration = boss.phase === "idle" ? idleDuration : boss.phase === "warning" ? warningDuration : boss.phase === "attack" ? attackDuration : recoveryDuration;
    boss.phaseProgress = clamp((phaseTime - phaseStart) / phaseDuration, 0, 1);
    if (this.bossResonance > 0) {
      boss.phase = "recover";
      boss.phaseProgress = 1 - this.bossResonance / 1.5;
    }
    if (boss.phase === "warning" && this.lastBossPhase !== "warning") {
      boss.facing = this.player.x < boss.x ? -1 : 1;
      this.sounds.push("warning");
    }
    if (boss.phase === "attack" && this.lastBossPhase !== "attack") this.bossAttack(boss, t);
    this.lastBossPhase = boss.phase;
    const charging = boss.phase === "attack";
    const speed = ["kelenken", "smilodon", "postosuchus"].includes(boss.kind) ? 200 : ["trex", "arthropleura", "gastornis"].includes(boss.kind) ? 90 : 140;
    if (charging) boss.x += boss.facing * speed * (enraged ? 1.15 : 1) * dt;
    if (boss.phase === "idle" && Math.abs(this.player.x - boss.x) > 100) {
      boss.facing = this.player.x < boss.x ? -1 : 1;
      boss.x += boss.facing * speed * 0.7 * dt;
    }
    boss.x = clamp(boss.x, definition.arenaStart + 20, definition.arenaEnd - 20);
    if (boss.encounter === "aquatic") boss.y = definition.y + Math.sin(t * (boss.kind === "dunkleosteus" ? 0.8 : 1.5)) * (boss.kind === "orthocone" ? 12 : 30);
    else if (["allosaurus", "utahraptor", "smilodon", "inostrancevia"].includes(boss.kind)) {
      const leap = boss.kind === "utahraptor" ? 65 : boss.kind === "allosaurus" ? 38 : 22;
      boss.y = definition.y - (charging ? Math.sin(boss.phaseProgress * Math.PI) * leap : 0);
    } else boss.y = definition.y;

    const hitbox = this.attackBox();
    boss.vulnerable = boss.phase === "recover" && this.canRoarAtBoss();
    if (definition.roar && this.roarRequested && boss.vulnerable) {
      const hits = definition.roar.hits + (this.difficulty === "expert" ? 1 : 0);
      this.hitBoss(boss.maxHealth / hits);
    }
    if (!definition.roar && hitbox && boss.phase === "recover" && intersects(hitbox, body(boss, boss.kind === "arthropleura" ? 68 : 38, 32)) && !this.attackHits.has("boss")) {
      this.attackHits.add("boss");
      this.hitBoss(this.player.attackKind === "tail" ? 1.25 : 1);
    }
    if (boss.health > 0 && intersects(body(this.player), body(boss, boss.kind === "arthropleura" ? 68 : 38, 32)) && boss.phase !== "recover") this.damage();
  }

  private canRoarAtBoss(): boolean {
    const boss = this.boss;
    const settings = this.mission.boss?.roar;
    if (!boss || !settings) return false;
    const dx = boss.x - this.player.x;
    if (Math.abs(dx) > settings.range || Math.abs(dx) > 14 && Math.sign(dx) !== this.player.facing) return false;
    if (Math.abs(boss.y - this.player.y) > settings.verticalTolerance) return false;
    if (settings.environment === "aquatic") return this.player.swimming;
    if (settings.environment === "canopy") return this.player.grounded && this.player.y <= this.mission.groundY - settings.minimumHeight;
    return this.player.grounded && Math.abs(this.player.vx) <= (settings.environment === "ice" ? 30 : 45);
  }

  private bossAttack(boss: BossState, t: number): void {
    const facing = boss.facing;
    const groundY = this.mission.groundY - 11;
    if (boss.kind === "trex") {
      this.fire(boss.x, groundY, facing * 150, 0, "wave");
      this.fire(boss.x, groundY, -facing * 150, 0, "wave");
      this.fire(this.player.x + 50, -10, -20, 110, "rock");
    } else if (boss.kind === "pterygotus") {
      this.fire(boss.x, groundY - 18, facing * 160, 0, "wave");
      this.fire(boss.x, groundY + 2, facing * 125, 0, "wave");
    } else if (boss.kind === "arthropleura") {
      this.fire(boss.x, groundY + 4, facing * 140, 0, "wave");
    } else if (boss.kind === "orthocone") {
      this.fire(boss.x, boss.y, facing * 190, 0, "jet");
      this.fire(boss.x, boss.y + 18, facing * 150, 20, "jet");
    } else if (boss.kind === "anomalocaris" || boss.kind === "kimberella") {
      this.fire(boss.x, boss.y, facing * 190, Math.sin(t * 2) * 35, "jet");
      this.fire(boss.x, boss.y, facing * 150, Math.cos(t * 2) * 45, "jet");
    } else if (boss.kind === "dunkleosteus") {
      this.fire(boss.x, boss.y, facing * 235, 0, "jet");
    } else if (boss.kind === "inostrancevia") {
      this.fire(this.player.x + 50, -10, -20, 110, "rock");
    } else if (boss.kind === "postosuchus") {
      this.fire(boss.x, groundY, facing * 155, 0, "wave");
    } else if (boss.kind === "allosaurus" || boss.kind === "spinosaurus") {
      this.fire(this.player.x + 50, -10, -20, 110, "rock");
      this.fire(this.player.x - 70, -10, 20, 110, "rock");
    } else if (boss.kind === "utahraptor") {
      this.fire(this.player.x + 40, -10, -15, 120, "rock");
    } else if (boss.kind === "gastornis") {
      this.fire(boss.x, groundY - 8, facing * 130, 0, "wave");
    } else if (boss.kind === "kelenken") {
      this.fire(this.player.x + 50, -10, -20, 110, "rock");
    } else if (boss.kind === "smilodon" || boss.kind === "brown_bear") {
      this.fire(this.player.x + 45, -10, -25, 115, "rock");
    }
  }

  private fire(x: number, y: number, vx: number, vy: number, kind: Projectile["kind"]): void {
    this.projectiles.push({ id: ++this.projectileId, x, y, vx, vy, kind, ttl: 5 });
  }

  private updateProjectiles(dt: number): void {
    for (const projectile of this.projectiles) {
      projectile.x += projectile.vx * dt;
      projectile.y += projectile.vy * dt;
      if (projectile.kind === "rock" || projectile.kind === "fossil") projectile.vy += 140 * dt;
      projectile.ttl -= dt;
      if (intersects(body(this.player), body(projectile, 12, projectile.kind === "wave" ? 12 : 10))) {
        this.damage();
        projectile.ttl = 0;
      }
    }
    this.projectiles = this.projectiles.filter((projectile) => projectile.ttl > 0 && projectile.y < 290);
  }

  private hitBoss(amount: number): void {
    if (!this.boss || this.boss.health <= 0 || this.bossInvulnerability > 0) return;
    this.boss.health = Math.max(0, this.boss.health - amount);
    if (this.boss.health < 0.00001) this.boss.health = 0;
    this.bossInvulnerability = 0.5;
    this.boss.hurt = 0.2;
    this.sounds.push("hurt");
    if (this.boss.health === 0) {
      this.boss.phase = "defeated";
      this.boss.vulnerable = false;
      this.projectiles = [];
      this.sounds.push("power");
    }
  }

  private updateInteractions(dt: number): void {
    for (const collectible of this.mission.collectibles) {
      if (this.collected.has(collectible.id) || Math.abs(this.player.x - collectible.x) > 18 || Math.abs(this.player.y - collectible.y) > 22) continue;
      this.collected.add(collectible.id);
      if (collectible.kind === "clock5" || collectible.kind === "clock10") {
        const amount = collectible.kind === "clock5" ? 5 : 10;
        const multiplier = this.difficulty === "adventure" ? 1.4 : this.difficulty === "expert" ? 0.85 : 1;
        this.remaining = Math.min(this.remaining + amount, this.mission.timeCap * multiplier);
        this.sounds.push("clock");
      } else if (collectible.kind === "shield") {
        this.player.shield = true;
        this.sounds.push("power");
      } else if (collectible.kind === "energy") {
        this.energy = Math.min(1, this.energy + 0.4);
        this.sounds.push("power");
      } else this.sounds.push("fossil");
    }
    for (const item of this.mission.switches) {
      if (this.activated.has(item.id) && item.latching !== false) continue;
      const nearby = Math.abs(this.player.x - (item.x + item.w / 2)) < 30 && Math.abs(this.player.y - (item.y + item.h / 2)) < 35;
      const active = item.kind === "attack"
        ? nearby && this.player.attack > 0
        : intersects(body(this.player), item)
          || item.kind === "pressure" && this.movables.some((movable) => intersects(movable, item));
      if (active) {
        const wasActive = this.activated.has(item.id);
        this.activated.add(item.id);
        if (!wasActive) this.sounds.push("switch");
        if (!wasActive && !this.bossSwitchHits.has(item.id) && this.mission.boss?.switchIds.includes(item.id) && this.boss) {
          this.bossSwitchHits.add(item.id);
          this.bossInvulnerability = 0;
          if (this.mission.boss.roar) {
            this.bossTime = 0;
            this.bossResonance = 1.5;
            this.sounds.push("switch");
          } else this.hitBoss(this.boss.maxHealth * 0.4 / this.mission.boss.switchIds.length);
        }
      } else if (item.latching === false) this.activated.delete(item.id);
    }
    for (let i = 0; i < this.mission.checkpoints.length; i++) {
      const checkpoint = this.mission.checkpoints[i];
      if (Math.abs(this.player.x - checkpoint.x) < 24 && Math.abs(this.player.y - checkpoint.y) < 25
        && (this.player.grounded || this.player.swimming)) this.checkpoint = Math.max(this.checkpoint, i + 1);
    }
    if (this.remaining < 15 && Math.floor((this.elapsed - dt) * 2) !== Math.floor(this.elapsed * 2)) this.sounds.push("step");
  }

  private updateHazards(): void {
    for (const hazard of this.mission.hazards) {
      if (["gas", "geyser", "falling"].includes(hazard.kind) && !hazardActive(hazard.period, hazard.phase, this.environmentTime)) continue;
      const shape = hazard.kind === "falling" ? {
        ...hazard,
        y: ((this.environmentTime + hazard.phase) % hazard.period) / hazard.period * 300 - hazard.h,
      } : hazard;
      if (intersects(body(this.player), shape)) this.damage();
    }
  }

  private chaseX(): number {
    const chase = this.mission.chase;
    if (!chase) return -1000;
    return this.chaseRestartX - 140 + Math.max(0, this.elapsed - this.chaseRestartTime - chase.startDelay) * chase.speed;
  }

  private damage(): void {
    if (this.player.invulnerable > 0 || this.phase !== "playing" || this.powerActive > 0 && this.power === "dash") return;
    if (this.player.shield) this.player.shield = false;
    else this.player.health -= 1;
    this.player.invulnerable = 1.35;
    this.damageEvents++;
    this.sounds.push("hurt");
    if (this.player.health <= 0) this.lose("health");
  }

  private lose(reason: GameSnapshot["reason"]): void {
    if (this.phase !== "playing") return;
    this.phase = "lost";
    this.reason = reason;
    this.player.pose = "dead";
    this.sounds.push("lose");
  }

  private updateMovables(dt: number): void {
    const blockers = this.blockers();
    for (const movable of this.movables) {
      const previousBottom = movable.y + movable.h;
      movable.vy += GRAVITY * dt;
      movable.y += movable.vy * dt;
      for (const platform of blockers) {
        if (intersects(movable, platform) && previousBottom <= platform.y + 2 && movable.vy > 0) {
          movable.y = platform.y - movable.h;
          movable.vy = 0;
        }
      }
    }
  }
}
