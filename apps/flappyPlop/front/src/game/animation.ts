import type Phaser from "phaser";
import { BIRDS } from "../../../shared";

export function registerGrid(scene: Phaser.Scene, key: string, columns: number, rows: number): void {
  const texture = scene.textures.get(key);
  const source = texture.getSourceImage() as HTMLImageElement;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const left = Math.round(column * source.width / columns);
      const top = Math.round(row * source.height / rows);
      const right = Math.round((column + 1) * source.width / columns);
      const bottom = Math.round((row + 1) * source.height / rows);
      texture.add(`${row}-${column}`, 0, left, top, right - left, bottom - top);
    }
  }
}

export function registerAnimations(scene: Phaser.Scene): void {
  registerGrid(scene, "birds", 8, 10);
  registerGrid(scene, "poses", 8, 10);
  registerGrid(scene, "npcs", 8, 4);
  registerGrid(scene, "effects", 8, 4);
  registerGrid(scene, "worlds", 5, 2);
  for (const bird of BIRDS) {
    scene.anims.create({
      key: `${bird.id}-flap`,
      frames: Array.from({ length: 8 }, (_, column) => ({ key: "birds", frame: `${bird.spriteRow}-${column}` })),
      frameRate: 16,
      repeat: -1,
    });
  }
  for (let row = 0; row < 4; row++) {
    scene.anims.create({
      key: `npc-${row}`,
      frames: Array.from({ length: 8 }, (_, column) => ({ key: "npcs", frame: `${row}-${column}` })),
      frameRate: row === 2 ? 12 : row === 3 ? 7 : 9,
      repeat: -1,
    });
  }
  scene.anims.create({
    key: "splat",
    frames: Array.from({ length: 8 }, (_, column) => ({ key: "effects", frame: `2-${column}` })),
    frameRate: 15,
    repeat: 0,
  });
}
