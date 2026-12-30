import type { Difficulty, GameCommand, GameResult, GameSnapshot, Mission, Point } from "./types";

export type RuntimeMode = "boot" | "title" | "menu" | "mission";
export interface GameRuntime {
  title(): void;
  menu(world?: number): void;
  start(mission: Mission, difficulty: Difficulty, globalRemaining?: number): void;
  command(command: GameCommand): void;
  pause(paused: boolean): void;
  resumeCheckpoint(): boolean;
  addCheckpointAtPlayer(): Point | null;
  jumpToNextCheckpoint(): boolean;
  destroy(): void;
}
export interface RuntimeOptions {
  onBootComplete(): void;
  onSnapshot(snapshot: GameSnapshot): void;
  onResult(result: GameResult): void;
  onPlayerHurt?(): void;
  onBossEncounter?(worldId: number): void;
  onReady?(): void;
  reducedMotion: boolean;
}
