import type { MatchSnapshot } from "../../../shared";

export interface RuntimeOptions {
  onReady?(): void;
  onError?(code: string): void;
  reducedMotion?: boolean;
}

export interface GameRuntime {
  setSnapshot(snapshot: MatchSnapshot, localPlayerId: string): void;
  destroy(): void;
}
