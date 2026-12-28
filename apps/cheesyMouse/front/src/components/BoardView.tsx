import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
  Cue,
  Direction,
  GameState,
  Level,
  Point,
} from "../../../shared/types";
import { BoardRenderer } from "../rendering/BoardRenderer";

interface BoardProps {
  level: Level;
  state: GameState;
  effects?: Cue[];
  speed?: number;
  onSwipe?: (direction: Direction) => void;
  onTile?: (point: Point) => void;
  selected?: Point | null;
  onReady?: () => void;
}

export function BoardView({
  level,
  state,
  effects = [],
  speed = 150,
  onSwipe,
  onTile,
  selected,
  onReady,
}: BoardProps) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<BoardRenderer | null>(null);
  const pointer = useRef<Point | null>(null);
  const [failed, setFailed] = useState(false);
  const reduced =
    document.documentElement.dataset.reduced === "true" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    renderer.current = new BoardRenderer(
      canvas.current!,
      { level, state, effects, speed, reduced },
      () => setFailed(true),
      onReady,
    );
    return () => {
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, [level]);
  useEffect(
    () => renderer.current?.update({ level, state, effects, speed, reduced }),
    [level, state, effects, speed, reduced],
  );
  return (
    <div
      className={`game-board theme-${level.theme} ${state.status} ${failed ? "has-error" : ""}`}
      style={
        {
          "--board-aspect": (level.width * 64 + 36) / (level.height * 64 + 36),
        } as React.CSSProperties
      }
      data-sprites="animated-atlas"
      data-loading-label={t("common.loading")}
      data-moves={state.moves}
    >
      <canvas
        style={failed ? { display: "none" } : undefined}
        ref={canvas}
        role="img"
        aria-label={t("game.board", {
          width: level.width,
          height: level.height,
        })}
        onPointerDown={(event) => {
          pointer.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={(event) => {
          const start = pointer.current;
          pointer.current = null;
          if (!start) return;
          const dx = event.clientX - start.x;
          const dy = event.clientY - start.y;
          if (onTile && Math.max(Math.abs(dx), Math.abs(dy)) < 15) {
            const point = renderer.current?.tileAt(
              event.clientX,
              event.clientY,
            );
            if (point) onTile(point);
          } else if (onSwipe && Math.max(Math.abs(dx), Math.abs(dy)) >= 20) {
            onSwipe(
              Math.abs(dx) > Math.abs(dy)
                ? dx > 0
                  ? "right"
                  : "left"
                : dy > 0
                  ? "down"
                  : "up",
            );
          }
        }}
        onPointerCancel={() => {
          pointer.current = null;
        }}
      />
      {onTile && (
        <div
          className="editor-tile-access"
          style={{
            gridTemplateColumns: `repeat(${level.width}, 1fr)`,
            left: `${(18 / (level.width * 64 + 36)) * 100}%`,
            right: `${(18 / (level.width * 64 + 36)) * 100}%`,
            top: `${(18 / (level.height * 64 + 36)) * 100}%`,
            bottom: `${(18 / (level.height * 64 + 36)) * 100}%`,
          }}
        >
          {level.terrain.map((row, y) =>
            [...row].map((_, x) => (
              <button
                key={`${x}-${y}`}
                className={
                  selected?.x === x && selected.y === y ? "selected" : ""
                }
                aria-label={t("editor.tile", { x, y })}
                onClick={() => onTile({ x, y })}
              />
            )),
          )}
        </div>
      )}
      {failed && (
        <div className="board-error" role="alert">
          <p>{t("errors.load")}</p>
          <button onClick={() => window.location.reload()}>
            {t("common.retry")}
          </button>
        </div>
      )}
    </div>
  );
}
