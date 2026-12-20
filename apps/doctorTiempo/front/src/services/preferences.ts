import type { FontScale } from "../models/game";

const fontScales: Record<FontScale, string> = {
  small: "0.9",
  medium: "1",
  large: "1.15",
};

export function applyFontScale(fontScale: FontScale): void {
  if (typeof document === "undefined") return;
  document.documentElement.style.setProperty("--font-scale", fontScales[fontScale]);
}
