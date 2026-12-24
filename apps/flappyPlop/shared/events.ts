import type { MatchEventType, MatchState, PlayerState } from "./types";

export function emitEvent(state: MatchState, type: MatchEventType, player?: PlayerState, targetId?: number): void {
  state.events.push({
    id: state.nextEventId++,
    type,
    playerId: player?.id ?? null,
    x: player?.x ?? 480,
    y: player?.y ?? 270,
    ...(targetId === undefined ? {} : { targetId }),
  });
  if (state.events.length > 80) state.events.splice(0, state.events.length - 80);
}
