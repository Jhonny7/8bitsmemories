import type { MatchState } from "./types";

export function random(state: MatchState): number {
  let value = state.randomState | 0;
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  state.randomState = value >>> 0;
  return state.randomState / 4294967296;
}

export function between(state: MatchState, minimum: number, maximum: number): number {
  return minimum + random(state) * (maximum - minimum);
}
