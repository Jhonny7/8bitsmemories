import type { Direction, KeyColor } from "../../../shared/types";

export type Sheet = "mouse" | "cat" | "items" | "terrain";
export interface Clip {
  sheet: Sheet;
  columns: number;
  rows: number;
  row: number;
  column: number;
  count: number;
  fps: number;
  loop: boolean;
  reverse?: boolean;
}
export const spriteUrl = (sheet: Sheet | "worlds") =>
  new URL(
    `${import.meta.env.BASE_URL}art/sprites/${sheet}.png`,
    document.baseURI,
  ).href;
const itemClip = (
  row: number,
  column: number,
  count = 4,
  fps = 5,
  loop = true,
): Clip => ({
  sheet: "items",
  columns: 8,
  rows: 8,
  row,
  column,
  count,
  fps,
  loop,
});

export function characterClip(
  kind: "mouse" | "cat",
  direction: Direction,
  action = "idle",
): Clip {
  const mouse = kind === "mouse";
  const columns = mouse ? 8 : 6;
  const walking = { down: 0, up: 1, left: 2, right: 3 }[direction];
  const clip: Clip = {
    sheet: kind,
    columns,
    rows: columns,
    row: action === "walk" ? walking : 4,
    column: 0,
    count: columns,
    fps: action === "walk" ? 12 : 5,
    loop: true,
  };
  if (action === "idle" && direction !== "down")
    return { ...clip, row: walking, count: 2, fps: 2 };
  if (!mouse && action === "catch")
    return { ...clip, row: 5, fps: 10, loop: false };
  if (mouse) {
    if (action === "cheese" || action === "key")
      return { ...clip, row: 5, count: 4, fps: 12, loop: false };
    if (action === "box")
      return { ...clip, row: 5, column: 4, count: 4, fps: 12 };
    if (action === "ice") return { ...clip, row: 6, count: 4, fps: 10 };
    if (action === "switch" || action === "plate")
      return { ...clip, row: 6, column: 4, count: 4, fps: 10, loop: false };
    if (action === "trap" || action === "fall" || action === "loop")
      return { ...clip, row: 7, count: 2, fps: 6, loop: false };
    if (action === "cat")
      return { ...clip, row: 7, column: 2, count: 2, fps: 6, loop: false };
    if (action === "win")
      return { ...clip, row: 7, column: 4, count: 2, fps: 5 };
    if (action === "burrow")
      return { ...clip, row: 7, column: 6, count: 2, fps: 4, loop: false };
  }
  return clip;
}

export function objectClip(
  kind: string,
  color: KeyColor = "red",
  active = true,
  moving = false,
  reverse = false,
): Clip {
  if (kind === "cheese") return itemClip(0, 0, 4, 4);
  if (kind === "key") {
    const location = {
      red: [0, 4],
      blue: [1, 0],
      green: [1, 4],
      yellow: [2, 0],
    }[color];
    return itemClip(location[0], location[1], 4, 6);
  }
  if (kind === "door" || kind === "gate") {
    const location = {
      red: [2, 4],
      blue: [3, 0],
      green: [3, 4],
      yellow: [4, 0],
    }[color];
    if (moving) return itemClip(location[0], location[1], 4, 9, false);
    return itemClip(location[0], location[1] + (active ? 0 : 3), 1);
  }
  if (kind === "box") return itemClip(4, 4, moving ? 4 : 1, 12);
  if (kind === "trap")
    return moving
      ? itemClip(5, 0, 4, 9, false)
      : itemClip(5, active ? 0 : 3, 1);
  if (kind === "switch")
    return moving
      ? { ...itemClip(5, 4, 4, 9, false), reverse }
      : itemClip(5, active ? 6 : 4, active ? 2 : 1, 3);
  if (kind === "plate")
    return moving
      ? { ...itemClip(6, 0, 4, 9, false), reverse }
      : itemClip(6, active ? 3 : 0, 1);
  if (kind === "portal") return itemClip(6, 4, 4, 7);
  if (kind === "exit") return itemClip(7, active ? 2 : 0, active ? 2 : 1, 3);
  if (kind === "bridge")
    return moving
      ? { ...itemClip(7, 4, 4, 9, false), reverse }
      : itemClip(7, active ? 7 : 4, 1);
  return itemClip(0, 0, 1);
}

export function frameAt(clip: Clip, elapsed: number, reduced = false): number {
  if (reduced || clip.count === 1) return clip.column;
  const frame = Math.floor((Math.max(0, elapsed) / 1000) * clip.fps);
  const offset = clip.loop
    ? frame % clip.count
    : Math.min(frame, clip.count - 1);
  return clip.column + (clip.reverse ? clip.count - 1 - offset : offset);
}
