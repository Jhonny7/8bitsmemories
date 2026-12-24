import type Phaser from "phaser";
import { BIRDS } from "../../../shared";
import { characterGeometry, characterTexture } from "./characterFrames";
import type { CharacterSheet } from "./characterFrames";

function registerCharacters(scene: Phaser.Scene, key: CharacterSheet): void {
  const data = characterGeometry[key];
  const textureKey = characterTexture(key);
  if (scene.textures.exists(textureKey)) return;
  const source = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  const texture = scene.textures.createCanvas(textureKey, data.cellWidth * 8, data.cellHeight * data.rows);
  if (!texture) throw new Error("CHARACTER_TEXTURE_FAILED");
  const context = texture.context;
  context.imageSmoothingEnabled = false;
  for (let row = 0; row < data.rows; row++) {
    for (let column = 0; column < 8; column++) {
      const name = `${row}-${column}`;
      const frame = data.frames[name];
      const left = column * data.cellWidth;
      const top = row * data.cellHeight;
      const x = left + data.originX - frame.anchorX;
      const y = top + data.originY - frame.anchorY;
      context.save();
      context.beginPath();
      for (const [maskX, maskY, width, height] of frame.mask) {
        context.rect(x + maskX, y + maskY, width, height);
      }
      context.clip();
      context.drawImage(source, frame.x, frame.y, frame.w, frame.h, x, y, frame.w, frame.h);
      context.restore();
      texture.add(name, 0, left, top, data.cellWidth, data.cellHeight);
    }
  }
  texture.refresh();
}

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
  for (const key of Object.keys(characterGeometry) as CharacterSheet[]) registerCharacters(scene, key);
  registerGrid(scene, "trees", 4, 2);
  registerGrid(scene, "effects", 8, 4);
  registerGrid(scene, "worlds", 5, 2);
  for (const bird of BIRDS) {
    scene.anims.create({
      key: `${bird.id}-flap`,
      frames: Array.from({ length: 8 }, (_, column) => ({ key: characterTexture("birds"), frame: `${bird.spriteRow}-${column}` })),
      frameRate: 16,
      repeat: -1,
    });
  }
  for (let row = 0; row < 4; row++) {
    scene.anims.create({
      key: `npc-${row}`,
      frames: Array.from({ length: 8 }, (_, column) => ({ key: characterTexture("npcs"), frame: `${row}-${column}` })),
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
  for (let row = 0; row < 8; row++) {
    scene.anims.create({
      key: `pedestrian-${row}`,
      frames: Array.from({ length: 8 }, (_, column) => ({ key: characterTexture("pedestrians"), frame: `${row}-${column}` })),
      frameRate: row === 2 || row === 3 || row === 7 ? 12 : 8,
      repeat: -1,
    });
  }
}
