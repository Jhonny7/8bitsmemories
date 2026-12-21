import { WORLD_BACKDROP_HEIGHT, WORLD_BACKDROP_WIDTH, worldBackdropFrame } from "../game/backdropCatalog";

export function WorldBackdrop({ worldKey }: { worldKey: string }) {
  const frame = worldBackdropFrame(worldKey);
  return <svg className="world-backdrop" viewBox={`${frame.x} ${frame.y} ${frame.w} ${frame.h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <image href={`${import.meta.env.BASE_URL}art/world-backgrounds.png`} width={WORLD_BACKDROP_WIDTH} height={WORLD_BACKDROP_HEIGHT} />
  </svg>;
}
