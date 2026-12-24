import { MISSIONS, validateMissionCatalog } from "../game/catalog";
import { defaultDecorationSize, decorationKindsForWorld, supportsVines, supportsClouds, surfacesForWorld } from "../game/environment";
import { terrainPlatforms, splitAtGaps } from "../game/terrain";
import { enemyDrawBounds, enemyVisual, SPRITE_TILE_SIZE } from "../game/spriteCatalog";
import type { Collectible, DecorationKind, Enemy, Gap, Mission, Platform, Point, Rect, Surface } from "../game/types";

const STORAGE_KEY = "dino-rewind.maker-drafts.v1";

export type MissionDraft = {
  missionId: number;
  mission: Mission;
  updatedAt: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeDraft(value: unknown): MissionDraft | null {
  if (!isRecord(value) || !Number.isInteger(value.missionId) || Number(value.missionId) < 1 || Number(value.missionId) > MISSIONS.length
    || !isRecord(value.mission) || !Number.isFinite(value.updatedAt)) return null;
  const missionId = Number(value.missionId);
  const mission = value.mission as unknown as Mission;
  const candidate = [...MISSIONS];
  candidate[missionId - 1] = mission;
  if (validateMissionCatalog(candidate).length) return null;
  return { missionId, mission, updatedAt: Number(value.updatedAt) };
}

export function loadMissionDrafts(): MissionDraft[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.map(normalizeDraft).filter((draft): draft is MissionDraft => draft !== null);
  } catch {
    return [];
  }
}

export function saveMissionDraft(draft: MissionDraft): boolean {
  const valid = normalizeDraft(draft);
  if (!valid) return false;
  try {
    const drafts = loadMissionDrafts().filter((entry) => entry.missionId !== valid.missionId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...drafts, valid].sort((a, b) => a.missionId - b.missionId)));
    return true;
  } catch {
    return false;
  }
}

export function createMissionDraft(missionId: number): MissionDraft | null {
  const mission = MISSIONS.find((entry) => entry.id === missionId);
  if (!mission) return null;
  return { missionId, mission: structuredClone(mission), updatedAt: Date.now() };
}

export type BuilderTool = "select" | "platform" | "checkpoint" | "enemy" | "charge" | "decoration" | "water" | "air" | "hazard" | "vine" | "gap" | "collectible";
export type BuilderSelection = { type: Exclude<BuilderTool, "select"> | "start" | "goal"; index: number };
export type BuilderBrush = {
  tool: BuilderTool;
  platformKind: Platform["kind"];
  surface: Surface;
  widthTiles: number;
  enemySpecies: string;
  enemyKind: Enemy["kind"];
  chargeDirection: -1 | 1;
  projectile: "" | "branch" | "bubble" | "fossil";
  decorationKind: DecorationKind;
  collectibleKind?: Exclude<Collectible["kind"], "fossil">;
};

export function snapBuilderPoint(point: Point, enabled: boolean): Point {
  const step = enabled ? SPRITE_TILE_SIZE : 1;
  return { x: Math.round(point.x / step) * step, y: Math.round(point.y / step) * step };
}

export function snapBuilderTargetPoint(mission: Mission, target: BuilderSelection, point: Point, enabled: boolean): Point {
  const enemy = target.type === "enemy" ? mission.enemies[target.index] : null;
  const usesFeet = target.type === "checkpoint" || target.type === "start" || Boolean(enemy && enemy.kind !== "swimmer" && enemy.kind !== "flyer");
  const offset = usesFeet ? 12 : 0;
  const snapped = snapBuilderPoint({ x: point.x, y: point.y + offset }, enabled);
  return { x: snapped.x, y: snapped.y - offset };
}

export function builderBounds(mission: Mission, selected: BuilderSelection): Rect | null {
  const index = selected.index;
  if (selected.type === "platform") return mission.platforms[index] ?? null;
  if (selected.type === "water") return mission.waters[index] ?? null;
  if (selected.type === "air") return mission.airPockets[index] ?? null;
  if (selected.type === "hazard") return mission.hazards[index] ?? null;
  if (selected.type === "decoration") return mission.decorations?.[index] ?? null;
  if (selected.type === "vine") {
    const vine = mission.vines?.[index];
    return vine ? { x: vine.x - 8, y: vine.y, w: 16, h: vine.length } : null;
  }
  if (selected.type === "gap") {
    const gap = mission.gaps?.[index];
    return gap ? { x: gap.x, y: mission.groundY, w: gap.w, h: 270 - mission.groundY } : null;
  }
  if (selected.type === "collectible") {
    const item = mission.collectibles[index];
    return item ? { x: item.x - 8, y: item.y - 9, w: 16, h: 18 } : null;
  }
  if (selected.type === "enemy") {
    const enemy = mission.enemies[index];
    if (!enemy) return null;
    return enemyDrawBounds(enemy);
  }
  const point = selected.type === "start" ? mission.playerStart : selected.type === "goal" ? mission.goal : mission.checkpoints[index];
  return point ? { x: point.x - 10, y: point.y - 24, w: 20, h: 30 } : null;
}

export function builderPoint(mission: Mission, selected: BuilderSelection): Point | null {
  if (selected.type === "enemy") return mission.enemies[selected.index] ?? null;
  if (selected.type === "checkpoint") return mission.checkpoints[selected.index] ?? null;
  if (selected.type === "start") return mission.playerStart;
  if (selected.type === "goal") return mission.goal;
  if (selected.type === "vine") return mission.vines?.[selected.index] ?? null;
  if (selected.type === "collectible") return mission.collectibles[selected.index] ?? null;
  return builderBounds(mission, selected);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function safePoint(mission: Mission, point: Point, margin = 12): Point {
  return { x: clamp(point.x, margin, mission.width - margin), y: clamp(point.y, 12, 252) };
}

function checkpointLocation(mission: Mission, point: Point): Point | null {
  const location = safePoint(mission, point);
  const swimming = mission.waters.flatMap((water) => splitAtGaps(water, mission.gaps ?? [])).some((water) => location.x >= water.x && location.x <= water.x + water.w
    && location.y >= water.y && location.y <= water.y + water.h);
  if (swimming) return location;
  const support = terrainPlatforms(mission)
    .filter((platform) => (platform.kind === "solid" || platform.kind === "oneWay")
      && location.x >= platform.x + 9 && location.x <= platform.x + platform.w - 9)
    .sort((a, b) => Math.abs(a.y - location.y) - Math.abs(b.y - location.y))[0];
  return support ? { x: location.x, y: support.y - 12 } : null;
}

function safeGap(mission: Mission, gap: Gap): boolean {
  return [mission.playerStart, mission.goal, ...mission.checkpoints].every((point) => point.x + 18 < gap.x || point.x - 18 > gap.x + gap.w);
}

function outsideGaps(mission: Mission, point: Point): boolean {
  return !(mission.gaps ?? []).some((gap) => point.x + 18 >= gap.x && point.x - 18 <= gap.x + gap.w);
}

export function moveBuilderItem(mission: Mission, selected: BuilderSelection, point: Point): Mission {
  if (![point.x, point.y].every(Number.isFinite)) return mission;
  const index = selected.index;
  if (selected.type === "gap") {
    const current = mission.gaps?.[index];
    if (!current) return mission;
    const gap = { ...current, x: clamp(point.x, 0, mission.width - current.w) };
    return safeGap(mission, gap) ? { ...mission, gaps: mission.gaps!.map((item, i) => i === index ? gap : item) } : mission;
  }
  if (selected.type === "vine") return { ...mission, vines: (mission.vines ?? []).map((item, i) => i === index ? { ...item, x: clamp(point.x, item.amplitude + 12, mission.width - item.amplitude - 12), y: clamp(point.y, 0, 270 - item.length) } : item) };
  if (selected.type === "collectible") return { ...mission, collectibles: mission.collectibles.map((item, i) => i === index ? { ...item, ...safePoint(mission, point) } : item) };
  if (selected.type === "start") return outsideGaps(mission, safePoint(mission, point)) ? { ...mission, playerStart: safePoint(mission, point) } : mission;
  if (selected.type === "goal") return outsideGaps(mission, safePoint(mission, point)) ? { ...mission, goal: safePoint(mission, point) } : mission;
  if (selected.type === "enemy") return { ...mission, enemies: mission.enemies.map((item, itemIndex) => itemIndex === index ? { ...item, ...safePoint(mission, point) } : item) };
  if (selected.type === "checkpoint") {
    const location = checkpointLocation(mission, point);
    if (!location || !outsideGaps(mission, location)) return mission;
    return { ...mission, checkpoints: mission.checkpoints.map((item, itemIndex) => itemIndex === index ? location : item) };
  }
  if (selected.type === "water") {
    return {
      ...mission,
      waters: mission.waters.map((item, itemIndex) => {
        if (itemIndex !== index) return item;
        const bottom = item.y + item.h;
        const y = clamp(point.y, -270, Math.min(270, bottom - 1));
        return {
          ...item,
          x: clamp(point.x, 0, mission.width - item.w),
          y,
          h: bottom - y,
        };
      }),
    };
  }
  const move = <T extends Rect>(items: T[]): T[] => items.map((item, itemIndex) => itemIndex === index ? { ...item, x: clamp(point.x, 0, mission.width - item.w), y: clamp(point.y, 0, 270 - item.h) } : item);
  if (selected.type === "platform") return { ...mission, platforms: move(mission.platforms) };
  if (selected.type === "air") return { ...mission, airPockets: move(mission.airPockets) };
  if (selected.type === "hazard") return { ...mission, hazards: move(mission.hazards) };
  return { ...mission, decorations: move(mission.decorations ?? []) };
}

export function resizeBuilderItem(mission: Mission, selected: BuilderSelection, width: number, height: number): Mission {
  const bounds = builderBounds(mission, selected);
  if (!bounds || ![width, height].every(Number.isFinite)) return mission;
  if (selected.type === "gap") {
    const current = mission.gaps?.[selected.index];
    if (!current) return mission;
    const gap = { ...current, w: clamp(width, 12, mission.width - current.x) };
    return safeGap(mission, gap) ? { ...mission, gaps: mission.gaps!.map((item, i) => i === selected.index ? gap : item) } : mission;
  }
  if (selected.type === "vine") return { ...mission, vines: (mission.vines ?? []).map((item, i) => i === selected.index ? { ...item, length: clamp(height, Math.max(24, item.amplitude / 0.8), Math.min(240, 270 - item.y)) } : item) };
  const resize = <T extends Rect>(items: T[]): T[] => items.map((item, index) => index === selected.index ? { ...item, w: clamp(width, selected.type === "platform" ? 24 : 12, mission.width - item.x), h: clamp(height, 8, 270 - item.y) } : item);
  if (selected.type === "platform") return { ...mission, platforms: resize(mission.platforms) };
  if (selected.type === "water") {
    return {
      ...mission,
      waters: mission.waters.map((item, index) => index === selected.index
        ? { ...item, w: clamp(width, 12, mission.width - item.x), h: clamp(height, 1, 300 - item.y) }
        : item),
    };
  }
  if (selected.type === "air") return { ...mission, airPockets: resize(mission.airPockets) };
  if (selected.type === "hazard") return { ...mission, hazards: resize(mission.hazards) };
  if (selected.type === "decoration") return { ...mission, decorations: resize(mission.decorations ?? []) };
  return mission;
}

export function canDeleteBuilderItem(mission: Mission, selected: BuilderSelection): boolean {
  if (selected.type === "start" || selected.type === "goal") return false;
  if (selected.type === "checkpoint") return mission.checkpoints.length > 2;
  if (selected.type === "enemy") return new Set(mission.enemies.filter((_, index) => index !== selected.index).map((enemy) => enemy.species)).size >= 10;
  if (selected.type === "collectible") {
    const item = mission.collectibles[selected.index];
    if (!item || item.kind === "fossil") return false;
    return !item.kind.startsWith("clock") || mission.collectibles.some((other, index) => index !== selected.index && other.kind.startsWith("clock"));
  }
  return true;
}

export function deleteBuilderItem(mission: Mission, selected: BuilderSelection): Mission {
  if (!canDeleteBuilderItem(mission, selected)) return mission;
  const keep = (_: unknown, index: number) => index !== selected.index;
  if (selected.type === "platform") return { ...mission, platforms: mission.platforms.filter(keep) };
  if (selected.type === "enemy") return { ...mission, enemies: mission.enemies.filter(keep) };
  if (selected.type === "checkpoint") return { ...mission, checkpoints: mission.checkpoints.filter(keep) };
  if (selected.type === "water") return { ...mission, waters: mission.waters.filter(keep) };
  if (selected.type === "air") return { ...mission, airPockets: mission.airPockets.filter(keep) };
  if (selected.type === "hazard") return { ...mission, hazards: mission.hazards.filter(keep) };
  if (selected.type === "vine") return { ...mission, vines: (mission.vines ?? []).filter(keep) };
  if (selected.type === "gap") return { ...mission, gaps: (mission.gaps ?? []).filter(keep) };
  if (selected.type === "collectible") return { ...mission, collectibles: mission.collectibles.filter(keep) };
  return { ...mission, decorations: (mission.decorations ?? []).filter(keep) };
}

export function placeBuilderItem(mission: Mission, brush: BuilderBrush, point: Point): { mission: Mission; selected: BuilderSelection | null } {
  const next = structuredClone(mission);
  const id = `maker-${brush.tool}-${crypto.randomUUID()}`;
  const location = safePoint(mission, point);
  const width = Math.min(mission.width - location.x, brush.widthTiles * SPRITE_TILE_SIZE);
  let selected: BuilderSelection | null = null;
  if (brush.tool === "platform") {
    if (!surfacesForWorld(mission.world).includes(brush.surface)
      || brush.platformKind === "cloud" && (!supportsClouds(mission.world)
        || mission.waters.some((water) => location.x < water.x + water.w && location.x + width > water.x && location.y >= water.y))) return { mission, selected: null };
    next.platforms.push({ id, ...location, w: width, h: brush.platformKind === "cloud" ? 18 : 12, kind: brush.platformKind, surface: brush.surface, ...(brush.platformKind === "moving" ? { motion: { axis: "x", distance: 24, period: 4, phase: 0 } as const } : {}), ...(brush.platformKind === "crumble" ? { delay: 1.1 } : {}) });
    selected = { type: "platform", index: next.platforms.length - 1 };
  } else if (brush.tool === "enemy" || brush.tool === "charge") {
    const enemyKind = brush.tool === "charge" ? "charger" : brush.enemyKind;
    const count = enemyKind === "charger" ? 3 : 1;
    const spacing = enemyVisual(brush.enemySpecies).w + 24;
    const enemyY = enemyKind === "swimmer" || enemyKind === "flyer" ? location.y : location.y - 12;
    const groupX = enemyKind === "charger" ? clamp(location.x, 12 + spacing, mission.width - 12 - spacing) : location.x;
    for (let enemyIndex = 0; enemyIndex < count; enemyIndex++) {
      const offset = enemyKind === "charger" ? (1 - enemyIndex) * spacing * brush.chargeDirection : 0;
      const enemyX = groupX - offset;
      next.enemies.push({
        id: `${id}-${enemyIndex + 1}`,
        x: enemyX,
        y: enemyY,
        species: brush.enemySpecies,
        kind: enemyKind,
        patrol: 48,
        speed: enemyKind === "charger" ? 72 : 30,
        period: 4,
        ...(enemyKind === "charger" ? { chargeDirection: brush.chargeDirection } : {}),
        ...(brush.projectile ? { attack: { projectile: brush.projectile, period: 4, speed: 90 } } : {}),
      });
    }
    selected = { type: "enemy", index: next.enemies.length - 1 };
  } else if (brush.tool === "checkpoint") {
    const checkpoint = checkpointLocation(mission, point);
    if (!checkpoint || !outsideGaps(mission, checkpoint)) return { mission, selected: null };
    next.checkpoints.push(checkpoint);
    selected = { type: "checkpoint", index: next.checkpoints.length - 1 };
  } else if (brush.tool === "decoration") {
    if (!decorationKindsForWorld(mission.world).includes(brush.decorationKind)) return { mission, selected: null };
    const size = defaultDecorationSize(brush.decorationKind);
    next.decorations = [...(next.decorations ?? []), { id, kind: brush.decorationKind, x: Math.min(location.x, mission.width - size.w), y: Math.max(0, location.y - size.h), ...size }];
    selected = { type: "decoration", index: next.decorations.length - 1 };
  } else if (brush.tool === "water") {
    next.waters.push({ x: location.x, y: location.y, w: width, h: 270 - location.y, currentX: 0, currentY: 0 });
    selected = { type: "water", index: next.waters.length - 1 };
  } else if (brush.tool === "air") {
    next.airPockets.push({ ...location, w: width, h: Math.min(48, 270 - location.y) });
    selected = { type: "air", index: next.airPockets.length - 1 };
  } else if (brush.tool === "hazard") {
    next.hazards.push({ id, ...location, w: width, h: 12, kind: "spikes", period: 4, phase: 0 });
    selected = { type: "hazard", index: next.hazards.length - 1 };
  } else if (brush.tool === "gap") {
    const gap = { id, x: location.x, w: width };
    if (!safeGap(mission, gap)) return { mission, selected: null };
    next.gaps = [...(next.gaps ?? []), gap];
    selected = { type: "gap", index: next.gaps.length - 1 };
  } else if (brush.tool === "vine") {
    if (!supportsVines(mission.world)) return { mission, selected: null };
    const anchorY = Math.min(location.y, 246);
    const length = clamp(brush.widthTiles * SPRITE_TILE_SIZE, 24, Math.min(240, 270 - anchorY));
    const amplitude = Math.min(42, length * 0.5, location.x - 12, mission.width - location.x - 12);
    next.vines = [...(next.vines ?? []), { id, ...location, y: anchorY, length, amplitude, period: 4, phase: 0 }];
    selected = { type: "vine", index: next.vines.length - 1 };
  } else if (brush.tool === "collectible") {
    next.collectibles.push({ id, ...location, kind: brush.collectibleKind ?? "clock5" });
    selected = { type: "collectible", index: next.collectibles.length - 1 };
  }
  return { mission: next, selected };
}

export function minimumBuilderWidth(mission: Mission): number {
  const extraEdges = [...(mission.gaps ?? []).map((item) => item.x + item.w), ...(mission.vines ?? []).map((item) => item.x + item.amplitude + 12)];
  const rightEdges = [mission.goal.x + 48, mission.playerStart.x + 48, ...mission.platforms.map((item) => item.x + item.w), ...mission.enemies.map((item) => item.x + enemyVisual(item.species).w / 2), ...mission.hazards.map((item) => item.x + item.w), ...mission.waters.map((item) => item.x + item.w), ...mission.airPockets.map((item) => item.x + item.w), ...mission.checkpoints.map((item) => item.x + 24), ...mission.collectibles.map((item) => item.x + 24), ...(mission.decorations ?? []).map((item) => item.x + item.w), ...mission.switches.map((item) => item.x + item.w), ...mission.mechanisms.map((item) => item.x + item.w), ...(mission.movables ?? []).map((item) => item.x + item.w), ...(mission.breakables ?? []).map((item) => item.x + item.w), ...(mission.boss ? [mission.boss.arenaEnd] : [])];
  return Math.min(50000, Math.max(1500, Math.ceil(Math.max(...rightEdges, ...extraEdges))));
}
