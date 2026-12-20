import Phaser from "phaser";
import type { GameAction } from "../../models/game";
import type { GameInputController } from "../input/GameInputController";

export const uiFont = "monospace";

export interface ButtonHandle {
  container: Phaser.GameObjects.Container;
  background: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
  setEnabled: (enabled: boolean) => void;
}

export function addText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  size = 18,
  color = "#e8eef0",
  origin = 0,
): Phaser.GameObjects.Text {
  return scene.add.text(x, y, text, {
    fontFamily: uiFont,
    fontSize: `${size}px`,
    color,
    align: "left",
    wordWrap: { width: 760 },
  }).setOrigin(origin, 0);
}

export function addButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  label: string,
  onClick: () => void,
  options: { fontSize?: number; enabled?: boolean; color?: number } = {},
): ButtonHandle {
  const container = scene.add.container(x, y);
  const background = scene.add.rectangle(0, 0, width, height, options.color ?? 0x142430, 0.94)
    .setStrokeStyle(1, 0x3a5560, 0.9);
  const text = scene.add.text(0, 0, label, {
    fontFamily: uiFont,
    fontSize: `${options.fontSize ?? 16}px`,
    color: "#e8eef0",
    align: "center",
    wordWrap: { width: width - 16 },
  }).setOrigin(0.5);

  container.add([background, text]);
  background.setInteractive({ useHandCursor: true });

  let enabled = options.enabled ?? true;
  const applyState = () => {
    container.setAlpha(enabled ? 1 : 0.38);
    if (enabled) {
      background.setInteractive({ useHandCursor: true });
    } else {
      background.disableInteractive();
    }
  };

  background.on("pointerover", () => {
    if (enabled) background.setFillStyle(0x1d3442, 0.98);
  });
  background.on("pointerout", () => {
    if (enabled) background.setFillStyle(options.color ?? 0x142430, 0.94);
  });
  background.on("pointerdown", () => {
    if (enabled) onClick();
  });

  applyState();

  return {
    container,
    background,
    label: text,
    setEnabled(nextEnabled: boolean) {
      enabled = nextEnabled;
      applyState();
    },
  };
}

export function addPanel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  fill = 0x0d1720,
  alpha = 0.86,
): Phaser.GameObjects.Rectangle {
  return scene.add.rectangle(x, y, width, height, fill, alpha)
    .setOrigin(0, 0)
    .setStrokeStyle(1, 0x2d4652, 0.9);
}

export function addFog(scene: Phaser.Scene, alpha = 0.24): Phaser.GameObjects.TileSprite {
  const fog = scene.add.tileSprite(0, 0, 1280, 720, "fog")
    .setOrigin(0, 0)
    .setScrollFactor(0)
    .setAlpha(alpha)
    .setDepth(25);
  scene.tweens.add({
    targets: fog,
    tilePositionX: 220,
    duration: 16000,
    repeat: -1,
    yoyo: true,
    ease: "Sine.easeInOut",
  });
  return fog;
}

export function addTouchButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  radius: number,
  action: GameAction,
  label: string,
  controller: GameInputController,
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y).setScrollFactor(0).setDepth(45);
  const circle = scene.add.circle(0, 0, radius, 0x142430, 0.62)
    .setStrokeStyle(2, 0x6f919c, 0.85)
    .setInteractive({ useHandCursor: true });
  const text = scene.add.text(0, 0, label, {
    fontFamily: uiFont,
    fontSize: `${Math.max(11, Math.round(radius * 0.42))}px`,
    color: "#dce8eb",
    align: "center",
  }).setOrigin(0.5);
  container.add([circle, text]);

  const press = () => {
    circle.setFillStyle(0x25414f, 0.85);
    controller.press(action);
  };
  const release = () => {
    circle.setFillStyle(0x142430, 0.62);
    controller.release(action);
  };

  circle.on("pointerdown", press);
  circle.on("pointerup", release);
  circle.on("pointerupoutside", release);
  circle.on("pointerout", release);

  return container;
}

export function addDirectionButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  radius: number,
  action: GameAction,
  angle: number,
  controller: GameInputController,
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y).setScrollFactor(0).setDepth(45);
  const circle = scene.add.circle(0, 0, radius, 0x142430, 0.62)
    .setStrokeStyle(2, 0x6f919c, 0.85)
    .setInteractive({ useHandCursor: true });
  const arrow = scene.add.graphics();
  arrow.fillStyle(0xdce8eb, 1);
  arrow.fillTriangle(-9, 9, 0, -9, 9, 9);
  arrow.setAngle(angle);
  container.add([circle, arrow]);

  const press = () => {
    circle.setFillStyle(0x25414f, 0.85);
    controller.press(action);
  };
  const release = () => {
    circle.setFillStyle(0x142430, 0.62);
    controller.release(action);
  };

  circle.on("pointerdown", press);
  circle.on("pointerup", release);
  circle.on("pointerupoutside", release);
  circle.on("pointerout", release);

  return container;
}
