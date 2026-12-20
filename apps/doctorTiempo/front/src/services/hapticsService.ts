import { Haptics, ImpactStyle } from "@capacitor/haptics";
import type { HapticsMode } from "../models/game";

let mode: HapticsMode = "normal";

export function setHapticsMode(nextMode: HapticsMode): void {
  mode = nextMode;
}

export function getHapticsMode(): HapticsMode {
  return mode;
}

export async function hapticImpact(style: "light" | "medium" | "heavy" = "medium"): Promise<void> {
  if (mode === "off") return;
  if (mode === "low" && style !== "light") return;

  try {
    if (style === "light") {
      await Haptics.impact({ style: ImpactStyle.Light });
    } else if (style === "medium") {
      await Haptics.impact({ style: ImpactStyle.Medium });
    } else {
      await Haptics.impact({ style: ImpactStyle.Heavy });
    }
  } catch {
    return;
  }
}

export async function hapticPulse(duration = 120): Promise<void> {
  if (mode === "off") return;
  try {
    await Haptics.vibrate({ duration: mode === "low" ? Math.min(duration, 60) : duration });
  } catch {
    return;
  }
}
