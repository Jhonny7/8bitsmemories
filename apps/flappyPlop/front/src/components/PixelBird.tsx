import { BIRDS } from "../../../shared";
import { useId } from "react";
import type { CSSProperties } from "react";
import { characterGeometry, characterMaskPath } from "../game/characterFrames";

export function PixelBird({ id, locked = false, large = false }: { id: string; locked?: boolean; large?: boolean }) {
  const index = Math.max(0, BIRDS.findIndex((bird) => bird.id === id));
  const clipId = useId().replace(/:/g, "");
  const data = characterGeometry.birds;
  return (
    <span className={`pixel-bird ${locked ? "bird-locked" : ""} ${large ? "bird-large" : ""}`} aria-hidden="true">
      <svg viewBox={`0 0 ${data.cellWidth} ${data.cellHeight}`}>
        {Array.from({ length: 8 }, (_, column) => {
          const frame = data.frames[`${index}-${column}`];
          const id = `${clipId}-${column}`;
          return (
            <g
              key={column}
              className="pixel-bird-frame"
              style={{ "--frame-delay": `${column * 100}ms` } as CSSProperties}
              transform={`translate(${data.originX - frame.anchorX} ${data.originY - frame.anchorY})`}
            >
              <defs>
                <clipPath id={id}>
                  <path d={characterMaskPath(frame)} />
                </clipPath>
              </defs>
              <image
                href={`${import.meta.env.BASE_URL}art/birds.png`}
                width={data.width}
                height={data.height}
                x={-frame.x}
                y={-frame.y}
                clipPath={`url(#${id})`}
              />
            </g>
          );
        })}
      </svg>
    </span>
  );
}
