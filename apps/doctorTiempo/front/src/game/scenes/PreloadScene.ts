import Phaser from "phaser";
import i18n from "../../i18n";
import { allArtifacts, worlds } from "../../data/worlds";
import type { SaveState } from "../../models/game";
import { gameBridge } from "../../services/gameBridge";
import { setHapticsMode } from "../../services/hapticsService";
import { applyDocumentLocale } from "../../services/locale";
import { loadSave } from "../../services/saveService";
import { SceneKeys } from "../systems/sceneKeys";
import { addTextureFrame, npcAlleySprite, playerSprite, pushableObjectSprite } from "../systems/sprites";
import { addText, uiFont } from "../systems/ui";

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.preload);
  }

  preload(): void {
    const loading = addText(this, 640, 330, i18n.t("common.loading"), 20, "#dce8eb", 0.5);
    loading.setOrigin(0.5);
    const barBackground = this.add.rectangle(640, 380, 360, 12, 0x142430).setStrokeStyle(1, 0x3a5560);
    const bar = this.add.rectangle(460, 380, 0, 8, 0xe8a33d).setOrigin(0, 0.5);

    this.load.on("progress", (value: number) => {
      bar.width = 360 * value;
    });

    for (const world of worlds) {
      this.load.image(world.backgroundKey, `assets/backgrounds/world${world.id}/background.png`);
    }

    this.load.spritesheet(playerSprite.key, playerSprite.path, {
      frameWidth: playerSprite.frameWidth,
      frameHeight: playerSprite.frameHeight,
    });
    this.load.spritesheet("npc", "assets/sprites/npc.png", { frameWidth: 32, frameHeight: 48 });
    this.load.image(npcAlleySprite.key, npcAlleySprite.path);
    this.load.image(pushableObjectSprite.key, pushableObjectSprite.path);
    this.load.image("fog", "assets/fog/fog.png");

    for (const artifact of allArtifacts) {
      this.load.image(artifact.textureKey, `assets/artifacts/artifact-${artifact.id}.png`);
    }

    this.load.audio("sfx-click", "assets/audio/click.wav");
    this.load.audio("sfx-pulse", "assets/audio/pulse.wav");
    this.load.audio("sfx-wind", "assets/audio/wind.wav");
    this.load.audio("sfx-static", "assets/audio/static.wav");
    this.load.audio("sfx-confirm", "assets/audio/confirm.wav");
    this.load.audio("sfx-alarm", "assets/audio/alarm.wav");
    this.load.audio("sfx-spark", "assets/audio/spark.wav");

    barBackground.setDepth(1);
    bar.setDepth(2);
    loading.setDepth(2);
  }

  create(): void {
    this.createGeneratedTextures();
    this.createCustomFrames();
    this.createAnimations();
    void this.finishPreload();
  }

  private createCustomFrames(): void {
    addTextureFrame(this, npcAlleySprite.key, npcAlleySprite.frameName, npcAlleySprite.frame);
    addTextureFrame(this, pushableObjectSprite.key, pushableObjectSprite.frameName, pushableObjectSprite.frame);
  }

  private createGeneratedTextures(): void {
    if (!this.textures.exists("crate")) {
      const graphics = this.add.graphics();
      graphics.fillStyle(0x6b4a2d, 1);
      graphics.fillRect(0, 0, 36, 36);
      graphics.lineStyle(2, 0xd9a15c, 1);
      graphics.strokeRect(1, 1, 34, 34);
      graphics.lineBetween(2, 2, 34, 34);
      graphics.lineBetween(34, 2, 2, 34);
      graphics.generateTexture("crate", 36, 36);
      graphics.destroy();
    }

    if (!this.textures.exists("exit-marker")) {
      const graphics = this.add.graphics();
      graphics.fillStyle(0x6ec6d8, 0.25);
      graphics.fillCircle(40, 40, 40);
      graphics.lineStyle(3, 0x6ec6d8, 0.9);
      graphics.strokeCircle(40, 40, 38);
      graphics.generateTexture("exit-marker", 80, 80);
      graphics.destroy();
    }
  }

  private createAnimations(): void {
    if (this.textures.exists(playerSprite.key)) {
      for (const animation of Object.values(playerSprite.animations)) {
        if (this.anims.exists(animation.key)) continue;
        this.anims.create({
          key: animation.key,
          frames: this.anims.generateFrameNumbers(playerSprite.key, { start: animation.start, end: animation.end }),
          frameRate: animation.frameRate,
          repeat: animation.repeat,
        });
      }
    }

    if (this.textures.exists("npc") && !this.anims.exists("npc-idle")) {
      this.anims.create({
        key: "npc-idle",
        frames: this.anims.generateFrameNumbers("npc", { start: 0, end: 3 }),
        frameRate: 4,
        repeat: -1,
      });
    }
  }

  private async finishPreload(): Promise<void> {
    const save = await loadSave();
    setHapticsMode(save.hapticsMode);
    if (i18n.language !== save.locale) {
      await i18n.changeLanguage(save.locale);
    }
    applyDocumentLocale(save.locale);
    this.registry.set("save", save);
    gameBridge.emit("saveUpdated", save);
    gameBridge.emit("gameReady");
    this.scene.start(SceneKeys.menu);
  }
}

export const preloadFont = uiFont;
