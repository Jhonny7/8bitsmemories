import { ENVIRONMENT_ATLAS, ENVIRONMENT_ATLAS_PATH, fittedSprite, platformPatches, platformSprite, type EnvironmentSprite } from "../game/environmentSprites";
import type { Platform, Rect } from "../game/types";

export function EnvironmentDrawing({ sprite, bounds, fit = true }: { sprite: EnvironmentSprite; bounds: Rect; fit?: boolean }) {
  const source = ENVIRONMENT_ATLAS.frames[sprite];
  const target = fit ? fittedSprite(sprite, bounds) : bounds;
  return <svg x={target.x} y={target.y} width={target.w} height={target.h} viewBox={`${source.x} ${source.y} ${source.w} ${source.h}`} preserveAspectRatio="none" overflow="hidden" aria-hidden="true">
    <image href={`${import.meta.env.BASE_URL}${ENVIRONMENT_ATLAS_PATH}`} width={ENVIRONMENT_ATLAS.width} height={ENVIRONMENT_ATLAS.height} />
  </svg>;
}

export function PlatformDrawing({ platform, visible }: { platform: Platform; visible?: { x: number; w: number } }) {
  const sprite = platformSprite(platform);
  return <g>{platformPatches(sprite, platform, visible).map(({ source, target }, index) => <svg key={index} x={target.x} y={target.y} width={target.w} height={target.h} viewBox={`${source.x} ${source.y} ${source.w} ${source.h}`} preserveAspectRatio="none" overflow="hidden" aria-hidden="true">
    <image href={`${import.meta.env.BASE_URL}${ENVIRONMENT_ATLAS_PATH}`} width={ENVIRONMENT_ATLAS.width} height={ENVIRONMENT_ATLAS.height} />
  </svg>)}</g>;
}
