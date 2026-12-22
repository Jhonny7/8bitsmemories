import type { Decoration } from "./types";
import { drawEnvironmentSprite } from "./environmentSprites";

export function drawEnvironmentDecoration(context: CanvasRenderingContext2D, image: HTMLImageElement, item: Decoration, time: number, reducedMotion: boolean): void {
  context.save();
  const sway = reducedMotion ? 0 : Math.sin(time * 1.7 + item.x * 0.1) * (item.kind === "algae" ? 0.05 : 0.018);
  context.translate(item.x + item.w / 2, item.y + item.h);
  context.rotate(sway);
  if (item.kind === "mushroom" && !reducedMotion) {
    context.shadowColor = "#ffca72";
    context.shadowBlur = 3 + Math.sin(time * 2 + item.x) * 2;
  }
  drawEnvironmentSprite(context, image, item.kind, { x: -item.w / 2, y: -item.h, w: item.w, h: item.h });
  context.restore();
}
