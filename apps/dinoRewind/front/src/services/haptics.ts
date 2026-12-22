import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle } from "@capacitor/haptics";

export async function vibrateOnDamage(): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) await Haptics.impact({ style: ImpactStyle.Medium });
    else if (typeof navigator.vibrate === "function") navigator.vibrate(70);
  } catch {
    return;
  }
}
