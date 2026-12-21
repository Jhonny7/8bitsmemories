import { useRef, type PointerEvent } from "react";
import { enemySpeciesForWorld } from "../game/catalog";
import type { Mission } from "../game/types";

export type BuilderTool = "select" | "platform" | "checkpoint" | "enemy";

type DragTarget =
  | { type: "platform"; id: string }
  | { type: "checkpoint"; index: number }
  | { type: "enemy"; id: string }
  | { type: "start" }
  | { type: "goal" };

type Props = {
  mission: Mission;
  cameraX: number;
  tool: BuilderTool;
  onAddPlatform: (x: number, y: number) => void;
  onAddCheckpoint: (x: number, y: number) => void;
  onMovePlatform: (id: string, x: number, y: number) => void;
  onMoveCheckpoint: (index: number, x: number, y: number) => void;
  onAddEnemy: (x: number, y: number) => void;
  onMoveEnemy: (id: string, x: number, y: number) => void;
  onMovePlayerStart: (x: number, y: number) => void;
  onMoveGoal: (x: number, y: number) => void;
  ariaLabel: string;
  startLabel: string;
  goalLabel: string;
};

function eventPosition(event: PointerEvent<SVGSVGElement>, cameraX: number) {
  const rect = event.currentTarget.getBoundingClientRect();
  const scale = 480 / rect.width;
  return {
    x: Math.round(cameraX + (event.clientX - rect.left) * scale),
    y: Math.round((event.clientY - rect.top) * scale),
  };
}

export function MissionBuilderCanvas({
  mission,
  cameraX,
  tool,
  onAddPlatform,
  onAddCheckpoint,
  onMovePlatform,
  onMoveCheckpoint,
  onAddEnemy,
  onMoveEnemy,
  onMovePlayerStart,
  onMoveGoal,
  ariaLabel,
  startLabel,
  goalLabel,
}: Props) {
  const drag = useRef<{ pointerId: number; target: DragTarget } | null>(null);

  const moveTarget = (target: DragTarget, x: number, y: number) => {
    if (target.type === "platform") onMovePlatform(target.id, x, y);
    else if (target.type === "checkpoint") onMoveCheckpoint(target.index, x, y);
    else if (target.type === "enemy") onMoveEnemy(target.id, x, y);
    else if (target.type === "start") onMovePlayerStart(x, y);
    else onMoveGoal(x, y);
  };

  const beginDrag = (event: PointerEvent<SVGGElement>, target: DragTarget) => {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerId: event.pointerId, target };
  };

  const pointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (tool === "select") return;
    const point = eventPosition(event, cameraX);
    if (tool === "platform") onAddPlatform(point.x, point.y);
    if (tool === "checkpoint") onAddCheckpoint(point.x, point.y);
    if (tool === "enemy") onAddEnemy(point.x, point.y);
  };

  const pointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return;
    const point = eventPosition(event, cameraX);
    moveTarget(drag.current.target, point.x, point.y);
  };

  const endDrag = (event: PointerEvent<SVGSVGElement>) => {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
  };

  return <svg
    className={`maker-stage maker-stage-${tool}`}
    viewBox={`${cameraX} 0 480 270`}
    role="img"
    aria-label={ariaLabel}
    onPointerDown={pointerDown}
    onPointerMove={pointerMove}
    onPointerUp={endDrag}
    onPointerCancel={endDrag}
  >
    <rect x={cameraX} y="0" width="480" height="270" fill="#183a4a" />
    <rect x={cameraX} y="0" width="480" height={mission.groundY} fill="#305d70" opacity="0.28" />
    <circle cx={cameraX + 408} cy="47" r="19" fill="#e1c77b" opacity="0.8" />
    <rect x={cameraX} y={mission.groundY} width="480" height={270 - mission.groundY} fill="#263d35" />
    {mission.platforms.map((platform) => <g
      key={platform.id}
      className="maker-stage-platform"
      onPointerDown={(event) => beginDrag(event, { type: "platform", id: platform.id })}
    >
      <rect x={platform.x} y={platform.y} width={platform.w} height={platform.h} fill="#b7aa7d" />
      <rect x={platform.x} y={platform.y} width={platform.w} height="5" fill="#d9d39d" />
    </g>)}
    {mission.checkpoints.map((point, index) => <g
      key={`checkpoint-${index}`}
      className="maker-stage-checkpoint"
      onPointerDown={(event) => beginDrag(event, { type: "checkpoint", index })}
    >
      <line x1={point.x} y1={point.y} x2={point.x} y2={point.y - 27} stroke="#f5e2a0" strokeWidth="3" />
      <path d={`M ${point.x + 1} ${point.y - 27} l 16 5 l -16 5 z`} fill="#e6a75b" />
      <circle cx={point.x} cy={point.y} r="8" fill="transparent" />
    </g>)}
    {mission.enemies.map((enemy) => {
      const frame = enemySpeciesForWorld(mission.world).indexOf(enemy.species);
      return <g
        key={enemy.id}
        className="maker-stage-enemy"
        onPointerDown={(event) => beginDrag(event, { type: "enemy", id: enemy.id })}
      >
        {frame >= 0 && <svg x={enemy.x - 15} y={enemy.y - 17} width="30" height="30" viewBox={`${frame % 4} ${Math.floor(frame / 4)} 1 1`} aria-hidden="true">
          <image href={`${import.meta.env.BASE_URL}assets/enemies/${mission.worldKey}/spritesheet.png`} x="0" y="0" width="4" height="4" preserveAspectRatio="xMidYMid meet" />
        </svg>}
      </g>;
    })}
    {mission.collectibles.map((item) => <circle key={item.id} cx={item.x} cy={item.y} r="3" fill="#e6d288" />)}
    <g className="maker-stage-marker" onPointerDown={(event) => beginDrag(event, { type: "start" })}>
      <circle cx={mission.playerStart.x} cy={mission.playerStart.y} r="8" fill="#72d4b5" />
      <text x={mission.playerStart.x} y={mission.playerStart.y - 13} textAnchor="middle">{startLabel}</text>
    </g>
    <g className="maker-stage-marker" onPointerDown={(event) => beginDrag(event, { type: "goal" })}>
      <circle cx={mission.goal.x} cy={mission.goal.y} r="9" fill="#d7d4f2" />
      <circle cx={mission.goal.x} cy={mission.goal.y} r="4" fill="#aa86df" />
      <text x={mission.goal.x} y={mission.goal.y - 15} textAnchor="middle">{goalLabel}</text>
    </g>
    <text x={cameraX + 10} y="18" className="maker-stage-coordinate">X {cameraX} — {cameraX + 480}</text>
    <text x={cameraX + 10} y="260" className="maker-stage-coordinate">{mission.width} px</text>
  </svg>;
}
