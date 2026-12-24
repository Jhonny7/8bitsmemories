export type UpgradeStat = "flap" | "speed" | "stability" | "glide" | "digestion" | "capacity" | "maneuver" | "windResistance";

export type Upgrades = Partial<Record<UpgradeStat, number>>;

export interface BirdStats {
  flap: number;
  speed: number;
  stability: number;
  glide: number;
  digestion: number;
  capacity: number;
  maneuver: number;
  windResistance: number;
}

export interface BirdDefinition {
  id: string;
  nameKey: string;
  descriptionKey: string;
  unlockLevel: number;
  unlockHits: number;
  bodyType: string;
  gravity: number;
  radius: number;
  spriteRow: number;
  stats: BirdStats;
}

export interface ScenarioDefinition {
  id: string;
  nameKey: string;
  descriptionKey: string;
  unlockLevel: number;
  spriteIndex: number;
  wind: number;
  gust: number;
  npcSpeed: number;
  npcIntervalMs: number;
  foodIntervalMs: number;
  obstacleIntervalMs: number;
  weather: string;
  foodType: number;
}

export interface PlayerConfig {
  id: string;
  alias: string;
  birdId: string;
  upgrades?: Upgrades;
}

export type BirdAnimation = "idle" | "flap" | "glide" | "eat" | "plop" | "fall" | "stunned" | "victory" | "defeat";

export interface PlayerState extends PlayerConfig {
  upgrades: Upgrades;
  stats: BirdStats;
  x: number;
  y: number;
  vx: number;
  vy: number;
  energy: number;
  hits: number;
  shots: number;
  misses: number;
  foodConsumed: number;
  combo: number;
  bestCombo: number;
  difficultHits: number;
  animation: BirdAnimation;
  animationUntil: number;
  stunnedUntil: number;
  lastFlapAt: number;
  lastPlopAt: number;
  lastSeq: number;
  moveX: number;
  facing: -1 | 1;
  lastEatAt: number;
}

export interface NpcState {
  id: number;
  x: number;
  y: number;
  vx: number;
  type: number;
  feeder: boolean;
  hitBy: string | null;
  hitAt: number;
  radius: number;
}

export interface FoodState {
  id: number;
  x: number;
  y: number;
  type: number;
  value: number;
  takenBy: string[];
  feederId?: number;
  targetY?: number;
  vy?: number;
  vx?: number;
  grounded?: boolean;
  createdAt?: number;
}

export interface ProjectileState {
  id: number;
  playerId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface ObstacleState {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  type: number;
}

export type MatchEventType = "flap" | "eat" | "ready" | "plop" | "hit" | "miss" | "stun" | "start" | "finish";

export interface MatchEvent {
  id: number;
  type: MatchEventType;
  playerId: string | null;
  x: number;
  y: number;
  targetId?: number;
}

export interface MatchSnapshot {
  seed: number;
  scenarioId: string;
  phase: "countdown" | "playing" | "finished";
  timeMs: number;
  durationMs: number;
  remainingMs: number;
  scroll: number;
  wind: number;
  players: PlayerState[];
  npcs: NpcState[];
  food: FoodState[];
  projectiles: ProjectileState[];
  obstacles: ObstacleState[];
  events: MatchEvent[];
  winnerId: string | null;
  terminationReason: "time" | "forfeit";
}

export interface MatchState extends MatchSnapshot {
  randomState: number;
  accumulatorMs: number;
  nextEntityId: number;
  nextEventId: number;
  nextNpcAt: number;
  nextFoodAt: number;
  nextObstacleAt: number;
}

export interface PlayerInput {
  seq: number;
  action: "flap" | "plop" | "eat" | "move";
  value?: number;
}
