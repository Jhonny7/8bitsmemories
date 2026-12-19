import type { Difficulty, GameCommand, GameResult, GameSnapshot, Mission } from "./types";

export type RuntimeMode = "boot" | "title" | "menu" | "mission";
export interface GameRuntime {
  title(): void;
  menu(world?: number): void;
  start(mission: Mission, difficulty: Difficulty): void;
  command(command: GameCommand): void;
  pause(paused: boolean): void;
  resumeCheckpoint(): boolean;
  destroy(): void;
}
export interface RuntimeOptions {
  onBootComplete(): void;
  onSnapshot(snapshot: GameSnapshot): void;
  onResult(result: GameResult): void;
  onReady?(): void;
  reducedMotion: boolean;
}
