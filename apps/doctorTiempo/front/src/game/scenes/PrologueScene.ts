import Phaser from "phaser";
import i18n from "../../i18n";
import { getWorld } from "../../data/worlds";
import type { SaveState } from "../../models/game";
import { gameBridge } from "../../services/gameBridge";
import { hapticPulse } from "../../services/hapticsService";
import { saveState } from "../../services/saveService";
import { playSfx, stopLoopingSfx } from "../systems/audio";
import { SceneKeys } from "../systems/sceneKeys";
import { addFog, addText } from "../systems/ui";

const prologueDurationMs = 85000;

export class PrologueScene extends Phaser.Scene {
  private elapsed = 0;
  private line1?: Phaser.GameObjects.Text;
  private line2?: Phaser.GameObjects.Text;
  private directive?: Phaser.GameObjects.Text;
  private progressBar?: Phaser.GameObjects.Rectangle;
  private finished = false;

  constructor() {
    super(SceneKeys.prologue);
  }

  create(): void {
    this.cameras.main.setBackgroundColor("#05090e");
    this.add.image(0, 0, getWorld(5).backgroundKey).setOrigin(0, 0).setDisplaySize(1280, 720).setAlpha(0.45);
    this.add.rectangle(0, 0, 1280, 720, 0x030609, 0.72).setOrigin(0, 0);
    addFog(this, 0.32);

    addText(this, 640, 96, i18n.t("prologue.title"), 20, "#8fa4ac", 0.5).setOrigin(0.5);

    this.line1 = addText(this, 640, 290, i18n.t("prologue.line1"), 28, "#f0e6d2", 0.5)
      .setOrigin(0.5)
      .setAlpha(0);
    this.line2 = addText(this, 640, 360, i18n.t("prologue.line2"), 24, "#e8a33d", 0.5)
      .setOrigin(0.5)
      .setAlpha(0);
    this.directive = addText(this, 640, 440, i18n.t("prologue.directive"), 26, "#dce8eb", 0.5)
      .setOrigin(0.5)
      .setAlpha(0);

    this.add.rectangle(640, 650, 480, 6, 0x1c2f3a).setStrokeStyle(1, 0x34505d);
    this.progressBar = this.add.rectangle(400, 650, 0, 4, 0xe8a33d).setOrigin(0, 0.5);

    playSfx(this, "sfx-wind", { loop: true, volume: 0.32 });
    playSfx(this, "sfx-static", { volume: 0.16 });

    this.time.delayedCall(1200, () => this.fadeIn(this.line1));
    this.time.delayedCall(23000, () => this.fadeIn(this.line2));
    this.time.delayedCall(47000, () => this.fadeIn(this.directive));
    this.time.delayedCall(82000, () => {
      this.fadeIn(this.line1);
      this.fadeIn(this.line2);
      this.fadeIn(this.directive);
    });

    this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        this.elapsed += 1000;
        const progress = Math.min(1, this.elapsed / prologueDurationMs);
        if (this.progressBar) this.progressBar.width = 480 * progress;
        if (this.elapsed === 40000 || this.elapsed === 65000) {
          void hapticPulse(120);
        }
      },
    });

    this.time.delayedCall(prologueDurationMs, () => {
      void this.completePrologue();
    });
  }

  private fadeIn(target?: Phaser.GameObjects.Text): void {
    if (!target) return;
    this.tweens.add({ targets: target, alpha: 1, duration: 1800, ease: "Sine.easeInOut" });
  }

  private async completePrologue(): Promise<void> {
    if (this.finished) return;
    this.finished = true;
    stopLoopingSfx(this, "sfx-wind");
    playSfx(this, "sfx-confirm");
    const save = this.registry.get("save") as SaveState;
    const updated: SaveState = { ...save, prologueCompleted: true };
    await saveState(updated);
    this.registry.set("save", updated);
    gameBridge.emit("saveUpdated", updated);
    this.scene.start(SceneKeys.eraMap);
  }
}
