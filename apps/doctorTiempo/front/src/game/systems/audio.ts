import type Phaser from "phaser";

export type SfxKey = "sfx-click" | "sfx-pulse" | "sfx-wind" | "sfx-static" | "sfx-confirm" | "sfx-alarm" | "sfx-spark";

export function playSfx(
  scene: Phaser.Scene,
  key: SfxKey,
  options: Phaser.Types.Sound.SoundConfig = {},
): void {
  if (!scene.cache.audio.exists(key)) return;
  try {
    scene.sound.play(key, { volume: 0.6, ...options });
  } catch {
    return;
  }
}

export function stopLoopingSfx(scene: Phaser.Scene, key: SfxKey): void {
  try {
    scene.sound.stopByKey(key);
  } catch {
    return;
  }
}
