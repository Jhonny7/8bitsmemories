import Phaser from "phaser";

export interface SpriteHitbox {
  width: number;
  height: number;
}

export interface SpriteFrameRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlayerAnimationDefinition {
  key: string;
  start: number;
  end: number;
  frameRate: number;
  repeat: number;
}

const playerFrameWidth = 371;
const playerFrameHeight = 371;
const playerScale = 0.56;
const playerReferenceHeight = playerFrameHeight * playerScale;

export const playerSprite = {
  key: "player",
  path: "assets/sprites/player.png",
  columns: 6,
  rows: 5,
  frameWidth: playerFrameWidth,
  frameHeight: playerFrameHeight,
  scale: playerScale,
  origin: { x: 0.5, y: 1 },
  hitbox: { width: 100, height: 172 } as SpriteHitbox,
  animations: {
    idle: { key: "player-idle", start: 0, end: 5, frameRate: 5, repeat: -1 },
    walk: { key: "player-walk", start: 6, end: 11, frameRate: 9, repeat: -1 },
    run: { key: "player-run", start: 12, end: 17, frameRate: 13, repeat: -1 },
    push: { key: "player-push", start: 18, end: 23, frameRate: 8, repeat: -1 },
    jump: { key: "player-jump", start: 24, end: 29, frameRate: 8, repeat: 0 },
  } as Record<string, PlayerAnimationDefinition>,
};

const npcAlleyFrame: SpriteFrameRect = { x: 27, y: 195, width: 340, height: 795 };

export const npcAlleySprite = {
  key: "npc-alely",
  path: "assets/sprites/npc-alely.png",
  frameName: "alely-idle",
  frame: npcAlleyFrame,
  scale: playerReferenceHeight / npcAlleyFrame.height,
  origin: { x: 0.5, y: 1 },
  hitbox: { width: 72, height: 172 } as SpriteHitbox,
  lookRange: 420,
};

const pushableObjectFrame: SpriteFrameRect = { x: 168, y: 288, width: 1712, height: 1475 };
const pushableObjectDisplayHeight = 180;

export const pushableObjectSprite = {
  key: "object-1",
  path: "assets/objects/object-1.png",
  frameName: "crate-front",
  frame: pushableObjectFrame,
  displayHeight: pushableObjectDisplayHeight,
  scale: pushableObjectDisplayHeight / pushableObjectFrame.height,
  origin: { x: 0.5, y: 1 },
  hitbox: { width: 168, height: 176 } as SpriteHitbox,
};

export function addTextureFrame(
  scene: Phaser.Scene,
  key: string,
  frameName: string,
  frame: SpriteFrameRect,
): void {
  if (!scene.textures.exists(key)) return;
  const texture = scene.textures.get(key);
  if (!texture || texture.has(frameName)) return;
  texture.add(frameName, 0, frame.x, frame.y, frame.width, frame.height);
}

export function resolveFrame(scene: Phaser.Scene, key: string, frameName: string): string | undefined {
  if (!scene.textures.exists(key)) return undefined;
  const texture = scene.textures.get(key);
  return texture && texture.has(frameName) ? frameName : undefined;
}

export function configureDynamicFeetBody(
  sprite: Phaser.Physics.Arcade.Sprite,
  frameWidth: number,
  frameHeight: number,
  scale: number,
  hitbox: SpriteHitbox,
): void {
  const body = sprite.body as Phaser.Physics.Arcade.Body;
  const sourceWidth = hitbox.width / scale;
  const sourceHeight = hitbox.height / scale;
  body.setSize(sourceWidth, sourceHeight, false);
  body.setOffset((frameWidth - sourceWidth) / 2, frameHeight - sourceHeight);
}

export function configureStaticFeetBody(
  sprite: Phaser.Physics.Arcade.Sprite,
  hitbox: SpriteHitbox,
): void {
  const body = sprite.body as Phaser.Physics.Arcade.StaticBody;
  body.setSize(hitbox.width, hitbox.height, false);
  body.setOffset(
    (sprite.displayWidth - hitbox.width) / 2,
    sprite.displayHeight - hitbox.height,
  );
}
