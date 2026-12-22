import type { Decoration, Gap, Mission, Platform, Point, Rect, Vine } from "./types";

export function decorationOverGap(mission: Mission, item: Decoration): boolean {
  const middle = item.x + item.w / 2;
  return item.y + item.h >= mission.groundY - 3
    && (mission.gaps ?? []).some((gap) => middle >= gap.x && middle <= gap.x + gap.w);
}

export function splitAtGaps<T extends Rect>(item: T, gaps: readonly Gap[]): T[] {
  return gaps.reduce<T[]>((pieces, gap) => pieces.flatMap((piece) => {
    const left = Math.max(piece.x, gap.x);
    const right = Math.min(piece.x + piece.w, gap.x + gap.w);
    if (left >= right) return [piece];
    return [
      ...(left > piece.x ? [{ ...piece, w: left - piece.x }] : []),
      ...(right < piece.x + piece.w ? [{ ...piece, x: right, w: piece.x + piece.w - right }] : []),
    ];
  }), [item]);
}

export function terrainPlatforms(mission: Mission, platforms: readonly Platform[] = mission.platforms): Platform[] {
  return platforms.flatMap((platform) => platform.y >= mission.groundY || platform.kind === "solid" && platform.y + platform.h > mission.groundY
    ? splitAtGaps(platform, mission.gaps ?? [])
    : [platform]);
}

export function vinePoint(vine: Vine, time: number, distance = vine.length): Point {
  const angle = Math.sin(time * Math.PI * 2 / vine.period + vine.phase)
    * Math.asin(Math.min(0.8, vine.amplitude / vine.length));
  return { x: vine.x + Math.sin(angle) * distance, y: vine.y + Math.cos(angle) * distance };
}
