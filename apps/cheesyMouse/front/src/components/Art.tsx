import type { CSSProperties } from "react";
import type { Direction, KeyColor, Level } from "../../../shared/types";
import { THEMES } from "../../../shared/types";
import {
  characterClip,
  objectClip,
  spriteUrl,
  type Clip,
} from "../rendering/sprites";

export const PALETTES = {
  garden: { accent: "#d4d58b", sky: "#36573b" },
  pantry: { accent: "#f1be73", sky: "#6c422a" },
  sewer: { accent: "#92dbcb", sky: "#254c4d" },
  freezer: { accent: "#c4eaf9", sky: "#486c8d" },
  factory: { accent: "#edc475", sky: "#504737" },
  mansion: { accent: "#edb6aa", sky: "#58323d" },
};
export const KEY_COLORS: Record<KeyColor, string> = {
  red: "#f0807d",
  blue: "#7bc6ee",
  green: "#a5d883",
  yellow: "#f9cf71",
};

function SpriteFrame({ clip, size }: { clip: Clip; size: number }) {
  const style = {
    width: size,
    height: size,
    backgroundImage: `url(${spriteUrl(clip.sheet)})`,
    backgroundSize: `${clip.columns * 100}% ${clip.rows * 100}%`,
    backgroundPositionY: `${(clip.row / (clip.rows - 1)) * 100}%`,
    "--sprite-start": `${(clip.column / (clip.columns - 1)) * 100}%`,
    "--sprite-end": `${((clip.column + clip.count) / (clip.columns - 1)) * 100}%`,
    "--sprite-frames": clip.count,
    "--sprite-duration": `${clip.count / clip.fps}s`,
  } as CSSProperties;
  return (
    <span
      className={`atlas-sprite ${clip.count > 1 ? "is-animated" : ""}`}
      style={style}
      aria-hidden="true"
    />
  );
}

export function ArtIcon({
  kind,
  size = 40,
  color,
  active = true,
}: {
  kind: string;
  size?: number;
  color?: KeyColor;
  active?: boolean;
}) {
  const clip =
    kind === "mouse" || kind === "cat"
      ? characterClip(kind, "down")
      : objectClip(kind, color, active);
  return (
    <span className="art-icon" style={{ width: size, height: size }}>
      <SpriteFrame clip={clip} size={size} />
    </span>
  );
}

export function Sprite({
  kind,
  color,
  active = true,
  facing = "down",
}: {
  kind: string;
  color?: KeyColor;
  active?: boolean;
  facing?: Direction;
}) {
  const clip =
    kind === "mouse" || kind === "cat"
      ? characterClip(kind, facing, "walk")
      : objectClip(kind, color, active);
  return <SpriteFrame clip={clip} size={64} />;
}

export function WorldArt({ theme }: { theme: Level["theme"] }) {
  const index = THEMES.indexOf(theme);
  return (
    <div
      className="world-art"
      aria-hidden="true"
      style={{
        backgroundImage: `url(${spriteUrl("worlds")})`,
        backgroundPosition: `${(index % 2) * 100}% ${Math.floor(index / 2) * 50}%`,
      }}
    />
  );
}
