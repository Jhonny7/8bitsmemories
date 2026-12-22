import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { worldById } from "../game/catalog";
import { EnvironmentDrawing, PlatformDrawing } from "../components/EnvironmentDrawing";
import { decorationOverGap, splitAtGaps, terrainPlatforms } from "../game/terrain";
import { enemyDrawBounds, enemyFrameBounds, ENEMY_FRAME_HEIGHT, ENEMY_FRAME_WIDTH, SPRITE_TILE_SIZE } from "../game/spriteCatalog";
import type { DecorationKind, Mission, Point, Rect } from "../game/types";
import { builderBounds, builderPoint, moveBuilderItem, resizeBuilderItem, snapBuilderPoint, snapBuilderTargetPoint, type BuilderSelection, type BuilderTool } from "../models/missionMaker";

export function DecorationDrawing({ kind, bounds }: { kind: DecorationKind; bounds: Rect }) {
  return <EnvironmentDrawing sprite={kind} bounds={bounds} />;
}

export function EnemyDrawing({ worldKey, species, bounds }: { worldKey: string; species: string; bounds: Rect }) {
  const frame = enemyFrameBounds(worldKey, species);
  return <svg x={bounds.x} y={bounds.y} width={bounds.w} height={bounds.h} viewBox={`${frame.x} ${frame.y} ${frame.w} ${frame.h}`} preserveAspectRatio="xMidYMid meet" overflow="hidden" aria-hidden="true">
    <image href={`${import.meta.env.BASE_URL}assets/enemies/${worldKey}/${species}.png`} width={ENEMY_FRAME_WIDTH * 4} height={ENEMY_FRAME_HEIGHT} />
  </svg>;
}

type Props = {
  mission: Mission;
  cameraX: number;
  tool: BuilderTool;
  snap: boolean;
  selected: BuilderSelection | null;
  onSelect: (target: BuilderSelection | null) => void;
  onPlace: (point: Point) => void;
  onMove: (target: BuilderSelection, point: Point) => void;
  onResize: (target: BuilderSelection, width: number, height: number) => void;
  onDelete: () => void;
};

type Drag = { pointerId: number; target: BuilderSelection; origin: Point; start: Point; resize: boolean; bounds: Rect };

export function MissionBuilderCanvas({ mission, cameraX, tool, snap, selected, onSelect, onPlace, onMove, onResize, onDelete }: Props) {
  const { t } = useTranslation();
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  const [preview, setPreview] = useState<Mission | null>(null);
  const displayed = preview ?? mission;
  const palette = worldById(mission.world)!.palette;
  const position = (event: PointerEvent<SVGElement>): Point => {
    const rect = svg.current!.getBoundingClientRect();
    return { x: cameraX + (event.clientX - rect.left) * 480 / rect.width, y: (event.clientY - rect.top) * 270 / rect.height };
  };
  const begin = (event: PointerEvent<SVGElement>, target: BuilderSelection, resizing = false) => {
    event.stopPropagation();
    if (tool !== "select" && !resizing) {
      onPlace(position(event));
      return;
    }
    onSelect(target);
    const origin = builderPoint(mission, target);
    const bounds = builderBounds(mission, target);
    if (!origin || !bounds) return;
    svg.current?.setPointerCapture(event.pointerId);
    svg.current?.focus();
    drag.current = { pointerId: event.pointerId, target, start: position(event), origin, resize: resizing, bounds };
  };
  const transformed = (event: PointerEvent<SVGElement>, active: Drag) => {
    const point = position(event);
    const delta = { x: point.x - active.start.x, y: point.y - active.start.y };
    return active.resize
      ? { point: active.origin, width: Math.max(24, snapBuilderPoint({ x: active.bounds.w + delta.x, y: 0 }, snap).x), height: active.bounds.h }
      : { point: snapBuilderTargetPoint(mission, active.target, { x: active.origin.x + delta.x, y: active.origin.y + delta.y }, snap), width: active.bounds.w, height: active.bounds.h };
  };
  const pointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const next = transformed(event, active);
    setPreview(active.resize ? resizeBuilderItem(mission, active.target, next.width, next.height) : moveBuilderItem(mission, active.target, next.point));
  };
  const finish = (event: PointerEvent<SVGSVGElement>) => {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const next = transformed(event, active);
    drag.current = null;
    setPreview(null);
    if (svg.current?.hasPointerCapture(event.pointerId)) svg.current.releasePointerCapture(event.pointerId);
    if (active.resize) onResize(active.target, next.width, next.height);
    else if (next.point.x !== active.origin.x || next.point.y !== active.origin.y) onMove(active.target, next.point);
  };
  const cancel = () => {
    drag.current = null;
    setPreview(null);
  };
  const keyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!selected) return;
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onDelete();
      return;
    }
    const deltas: Record<string, Point> = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } };
    const delta = deltas[event.key];
    const point = builderPoint(mission, selected);
    if (!delta || !point) return;
    event.preventDefault();
    const step = snap ? SPRITE_TILE_SIZE : event.shiftKey ? 8 : 1;
    onMove(selected, { x: point.x + delta.x * step, y: point.y + delta.y * step });
  };
  const selectedBounds = selected ? builderBounds(displayed, selected) : null;
  const editableRect = selected && ["platform", "water", "air", "decoration", "hazard", "gap"].includes(selected.type);
  const targetProps = (target: BuilderSelection) => {
    const bounds = builderBounds(displayed, target);
    const visible = bounds && bounds.x + bounds.w >= cameraX && bounds.x <= cameraX + 480;
    return {
      onPointerDown: (event: PointerEvent<SVGGElement>) => begin(event, target),
      onFocus: () => { if (tool === "select") onSelect(target); },
      role: "button",
      tabIndex: visible ? 0 : -1,
      "aria-label": `${t(`maker.selectionTypes.${target.type}`)} ${target.index + 1}`,
      className: "maker-object",
    };
  };
  return <svg ref={svg} className={`maker-stage maker-stage-${tool}`} viewBox={`${cameraX} 0 480 270`} tabIndex={0} role="application" aria-label={t("maker.canvas")} aria-describedby="maker-canvas-help" onKeyDown={keyDown} onPointerDown={(event) => {
    if (tool === "select") onSelect(null);
    else onPlace(position(event));
  }} onPointerMove={pointerMove} onPointerUp={finish} onPointerCancel={cancel}>
    <defs>
      <pattern id="maker-grid-pattern" width={SPRITE_TILE_SIZE} height={SPRITE_TILE_SIZE} patternUnits="userSpaceOnUse"><path d={`M ${SPRITE_TILE_SIZE} 0 H 0 V ${SPRITE_TILE_SIZE}`} fill="none" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="0.5" /></pattern>
    </defs>
    <rect x={cameraX} width="480" height="270" fill={palette.sky} />
    {displayed.waters.map((water, index) => <g key={`water-${index}`} {...targetProps({ type: "water", index })}>{splitAtGaps(water, displayed.gaps ?? []).map((piece, i) => <rect key={i} x={piece.x} y={piece.y} width={piece.w} height={piece.h} fill={palette.water} fillOpacity="0.6" stroke="#72e5ec" strokeWidth="0.7" />)}</g>)}
    {displayed.airPockets.map((air, index) => <g key={`air-${index}`} {...targetProps({ type: "air", index })}><rect x={air.x} y={air.y} width={air.w} height={air.h} rx="10" fill="#e6ffff" fillOpacity="0.24" stroke="#d0fffa" strokeDasharray="3 2" /><text x={air.x + 4} y={air.y + 10}>{t("maker.airShort")}</text></g>)}
    {(displayed.decorations ?? []).map((item, index) => <g key={item.id} opacity={decorationOverGap(displayed, item) ? 0.2 : 1} {...targetProps({ type: "decoration", index })}><DecorationDrawing kind={item.kind} bounds={item} /></g>)}
    {(displayed.gaps ?? []).map((item, index) => <g key={item.id} {...targetProps({ type: "gap", index })}><rect x={item.x} y={displayed.groundY} width={item.w} height={270 - displayed.groundY} fill="#030d1c" stroke="#e2ad83" strokeDasharray="4 3" /><text x={item.x + item.w / 2} y={displayed.groundY + 18} textAnchor="middle">{t("maker.tool.gap")}</text></g>)}
    {(displayed.vines ?? []).map((item, index) => <g key={item.id} {...targetProps({ type: "vine", index })}>
      <path d={`M ${item.x - item.amplitude} ${item.y + item.length} Q ${item.x} ${item.y + item.length + 12} ${item.x + item.amplitude} ${item.y + item.length}`} fill="none" stroke="#d4eaa4" strokeDasharray="3 3" />
      <rect x={item.x - 8} y={item.y} width="16" height={item.length} fill="transparent" />
      {Array.from({ length: Math.ceil(item.length / 20) }, (_, i) => <EnvironmentDrawing key={i} sprite="vine" bounds={{ x: item.x - 5, y: item.y + i * 20, w: 10, h: Math.min(22, item.length - i * 20) }} />)}
    </g>)}
    {displayed.platforms.map((platform, index) => <g key={platform.id} {...targetProps({ type: "platform", index })}>
      {terrainPlatforms(displayed, [platform]).map((piece, i) => <PlatformDrawing key={i} platform={piece} visible={{ x: cameraX, w: 480 }} />)}
      {platform.kind === "moving" && <path d={`M ${platform.x + 4} ${platform.y - 5} h 20 m -4 -3 l 4 3 l -4 3`} fill="none" stroke="#fff1b9" />}
      {platform.kind === "crumble" && <path d={`M ${platform.x + 10} ${platform.y} l -4 5 l 5 4 l -3 3`} fill="none" stroke="#3a2b20" />}
    </g>)}
    {displayed.hazards.map((hazard, index) => <g key={hazard.id} {...targetProps({ type: "hazard", index })}>{hazard.kind === "spikes"
      ? Array.from({ length: Math.ceil(hazard.w / 18) }, (_, i) => <EnvironmentDrawing key={i} sprite="spikes" bounds={{ x: hazard.x + i * 18, y: hazard.y, w: Math.min(18, hazard.w - i * 18), h: hazard.h }} />)
      : <rect x={hazard.x} y={hazard.y} width={hazard.w} height={hazard.h} fill="#d87853" fillOpacity="0.65" />}</g>)}
    {displayed.enemies.map((enemy, index) => <g key={enemy.id} {...targetProps({ type: "enemy", index })}><EnemyDrawing species={enemy.species} worldKey={mission.worldKey} bounds={enemyDrawBounds(enemy)} /></g>)}
    {displayed.checkpoints.map((point, index) => <g key={`checkpoint-${index}`} {...targetProps({ type: "checkpoint", index })}><rect x={point.x - 8} y={point.y - 28} width="26" height="30" fill="transparent" /><EnvironmentDrawing sprite="checkpoint" bounds={{ x: point.x - 7, y: point.y - 18, w: 20, h: 30 }} /></g>)}
    {displayed.collectibles.map((item, index) => <g key={item.id} {...targetProps({ type: "collectible", index })}><EnvironmentDrawing sprite={item.kind} bounds={{ x: item.x - 8, y: item.y - 9, w: 16, h: 18 }} /></g>)}
    {[{ type: "start", point: displayed.playerStart }, { type: "goal", point: displayed.goal }].map(({ type, point }) => <g key={type} {...targetProps({ type: type as "start" | "goal", index: 0 })}><circle cx={point.x} cy={point.y} r="9" fill={type === "start" ? "#6be4b1" : "#c4a4fb"} /><text x={point.x} y={point.y - 14} textAnchor="middle">{t(`maker.${type}`)}</text></g>)}
    {snap && <rect x={cameraX} width="480" height="270" fill="url(#maker-grid-pattern)" pointerEvents="none" />}
    {selectedBounds && <g><rect x={selectedBounds.x - 2} y={selectedBounds.y - 2} width={selectedBounds.w + 4} height={selectedBounds.h + 4} fill="none" stroke="#ffe48e" strokeWidth="1" pointerEvents="none" />{editableRect && selected && <rect role="button" tabIndex={0} aria-label={t("maker.resizeHandle")} x={selectedBounds.x + selectedBounds.w - 5} y={selectedBounds.y + selectedBounds.h / 2 - 6} width="12" height="12" rx="2" fill="#ffe48e" stroke="#23383c" className="maker-resize" onPointerDown={(event) => begin(event, selected, true)} onKeyDown={(event) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        event.stopPropagation();
        onResize(selected, selectedBounds.w + (event.key === "ArrowRight" ? SPRITE_TILE_SIZE : -SPRITE_TILE_SIZE), selectedBounds.h);
      }
    }} />}</g>}
  </svg>;
}
