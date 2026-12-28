import { same, type Frame, type GameState } from "../../../shared/types";

export function travelDuration(
  previous: GameState,
  next: GameState,
  speed: number,
  reduced: boolean,
): number {
  const moved =
    !same(previous.mouse, next.mouse) ||
    Object.entries(next.cats).some(
      ([id, index]) => previous.cats[id] !== index,
    ) ||
    Object.entries(next.boxes).some(
      ([id, point]) => !previous.boxes[id] || !same(previous.boxes[id], point),
    );
  return moved ? (reduced ? 35 : speed) : 0;
}

export function reactionDuration(frame: Frame, reduced: boolean): number {
  if (frame.cues.includes("win")) return reduced ? 200 : 1700;
  if (!frame.cues.includes("lose")) {
    if (reduced) return 0;
    if (frame.cues.includes("cheese") || frame.cues.includes("key")) return 340;
    if (
      frame.cues.some((cue) =>
        ["switch", "plate", "gate", "bridge", "door"].includes(cue),
      )
    )
      return 400;
    return 0;
  }
  if (reduced) return 200;
  return { trap: 850, cat: 1100, fall: 1050, loop: 700 }[
    frame.state.reason ?? "trap"
  ];
}
