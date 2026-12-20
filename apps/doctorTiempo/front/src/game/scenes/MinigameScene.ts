import Phaser from "phaser";
import i18n from "../../i18n";
import type { GameAction, MinigameId, MinigameLaunchData } from "../../models/game";
import { gameBridge } from "../../services/gameBridge";
import { hapticImpact } from "../../services/hapticsService";
import type { GameInputController } from "../input/GameInputController";
import { playSfx } from "../systems/audio";
import { SceneKeys } from "../systems/sceneKeys";
import { addButton, addDirectionButton, addPanel, addText, addTouchButton } from "../systems/ui";

interface MinigameSceneData extends MinigameLaunchData {
  minigameId: MinigameId;
}

const directionActions: GameAction[] = ["up", "down", "left", "right"];

export class MinigameScene extends Phaser.Scene {
  private minigameId: MinigameId = "waves";
  private onComplete!: (success: boolean) => void;
  private controller!: GameInputController;
  private progress = 0;
  private targetProgress = 3;
  private finished = false;
  private inputEnabled = true;
  private progressText!: Phaser.GameObjects.Text;
  private messageText!: Phaser.GameObjects.Text;
  private unsubscribeInput?: () => void;
  private unsubscribeLocale?: () => void;

  private marker?: Phaser.GameObjects.Arc;
  private ringGraphics?: Phaser.GameObjects.Graphics;
  private phaseBars?: Phaser.GameObjects.Graphics;
  private phaseOffset = 0;
  private sequence: GameAction[] = [];
  private inputIndex = 0;
  private sequenceArrows: Phaser.GameObjects.Graphics[] = [];
  private elapsed = 0;

  constructor() {
    super(SceneKeys.minigame);
  }

  init(data: MinigameSceneData): void {
    this.minigameId = data.minigameId;
    this.onComplete = data.onComplete;
  }

  create(): void {
    this.finished = false;
    this.progress = 0;
    this.inputEnabled = true;
    this.phaseOffset = 0;
    this.sequence = [];
    this.sequenceArrows = [];
    this.inputIndex = 0;
    this.elapsed = 0;
    this.controller = this.registry.get("inputController") as GameInputController;
    this.controller.releaseAll();

    this.add.rectangle(0, 0, 1280, 720, 0x030609, 0.86).setOrigin(0, 0).setDepth(100);
    addPanel(this, 230, 100, 820, 500, 0x0a131b, 0.97).setDepth(101);

    addText(this, 640, 130, i18n.t(`minigame.${this.minigameId}.title`), 28, "#f0e6d2", 0.5)
      .setOrigin(0.5)
      .setDepth(102);
    addText(this, 640, 176, i18n.t(`minigame.${this.minigameId}.instructions`), 15, "#9fb4bb", 0.5)
      .setOrigin(0.5)
      .setDepth(102);

    this.progressText = addText(this, 640, 214, "", 16, "#e8a33d", 0.5)
      .setOrigin(0.5)
      .setDepth(102);
    this.messageText = addText(this, 640, 560, "", 18, "#f0e6d2", 0.5)
      .setOrigin(0.5)
      .setDepth(102);

    const exitButton = addButton(this, 1150, 56, 130, 40, i18n.t("common.exit"), () => {
      this.finish(false);
    }, { fontSize: 13 });
    exitButton.container.setDepth(110);

    if (this.minigameId === "waves") this.setupWaves();
    if (this.minigameId === "ring") this.setupRing();
    if (this.minigameId === "relay") this.setupSequenceGame(false);
    if (this.minigameId === "phase") this.setupPhase();
    if (this.minigameId === "blind") this.setupSequenceGame(true);

    this.setupInput();
    this.updateProgressText();
  }

  private setupWaves(): void {
    this.targetProgress = 3;
    this.add.rectangle(640, 390, 420, 24, 0x142430, 0.9).setStrokeStyle(1, 0x3a5560).setDepth(102);
    this.add.rectangle(710, 390, 72, 24, 0xe8a33d, 0.35).setStrokeStyle(1, 0xe8a33d).setDepth(103);
    this.marker = this.add.circle(430, 390, 12, 0x6ec6d8, 1).setDepth(104);
    addTouchButton(this, 640, 640, 48, "interact", i18n.t("hud.controls.interact"), this.controller).setDepth(110);
  }

  private setupRing(): void {
    this.targetProgress = 3;
    this.ringGraphics = this.add.graphics().setDepth(102);
    addTouchButton(this, 640, 640, 48, "interact", i18n.t("hud.controls.interact"), this.controller).setDepth(110);
  }

  private setupPhase(): void {
    this.targetProgress = 3;
    this.phaseBars = this.add.graphics().setDepth(102);
    addTouchButton(this, 640, 640, 48, "interact", i18n.t("hud.controls.interact"), this.controller).setDepth(110);
    addDirectionButton(this, 520, 640, 32, "left", -90, this.controller).setDepth(110);
    addDirectionButton(this, 760, 640, 32, "right", 90, this.controller).setDepth(110);
  }

  private setupSequenceGame(blind: boolean): void {
    this.targetProgress = 1;
    this.sequence = Array.from({ length: 4 }, () => Phaser.Utils.Array.GetRandom(directionActions));
    this.inputIndex = 0;

    for (let index = 0; index < this.sequence.length; index += 1) {
      const x = 540 + index * 66;
      const arrow = this.createArrow(x, 330, this.sequence[index], 0x536873);
      this.sequenceArrows.push(arrow);
    }

    if (blind) {
      this.inputEnabled = false;
      this.showBlindSequence();
    }

    addDirectionButton(this, 640, 540, 34, "up", 0, this.controller).setDepth(110);
    addDirectionButton(this, 560, 640, 34, "left", -90, this.controller).setDepth(110);
    addDirectionButton(this, 720, 640, 34, "right", 90, this.controller).setDepth(110);
    addDirectionButton(this, 640, 690, 30, "down", 180, this.controller).setDepth(110);
  }

  private showBlindSequence(): void {
    const step = (index: number) => {
      if (this.finished) return;
      if (index >= this.sequence.length) {
        this.inputEnabled = true;
        this.showMessage("");
        return;
      }
      this.paintArrow(this.sequenceArrows[index], this.sequence[index], 0xe8a33d);
      playSfx(this, "sfx-pulse", { volume: 0.4 });
      this.time.delayedCall(420, () => {
        this.paintArrow(this.sequenceArrows[index], this.sequence[index], 0x536873);
        this.time.delayedCall(180, () => step(index + 1));
      });
    };
    this.showMessage(i18n.t("minigame.blind.instructions"));
    this.time.delayedCall(600, () => step(0));
  }

  private createArrow(x: number, y: number, action: GameAction, color: number): Phaser.GameObjects.Graphics {
    const arrow = this.add.graphics().setDepth(102);
    arrow.setPosition(x, y);
    this.paintArrow(arrow, action, color);
    return arrow;
  }

  private paintArrow(arrow: Phaser.GameObjects.Graphics, action: GameAction, color: number): void {
    arrow.clear();
    arrow.fillStyle(color, 1);
    arrow.fillTriangle(-11, 11, 0, -11, 11, 11);
    arrow.setAngle(this.actionAngle(action));
  }

  private actionAngle(action: GameAction): number {
    if (action === "down") return 180;
    if (action === "left") return -90;
    if (action === "right") return 90;
    return 0;
  }

  private setupInput(): void {
    this.unsubscribeInput = this.controller.onAction((action, active) => {
      if (!active || !this.inputEnabled || this.finished) return;
      if (this.minigameId === "waves" || this.minigameId === "ring" || this.minigameId === "phase") {
        if (action === "interact") this.handleTimingPress();
        if (action === "left") this.phaseOffset -= 0.22;
        if (action === "right") this.phaseOffset += 0.22;
        return;
      }
      if (directionActions.includes(action)) {
        this.handleSequenceInput(action);
      }
    });

    this.input.keyboard?.on("keydown", this.handleKeyDown, this);

    this.unsubscribeLocale = gameBridge.on("localeChanged", () => {
      this.scene.restart({
        minigameId: this.minigameId,
        artifactId: "",
        onComplete: this.onComplete,
      });
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.controller.releaseAll();
      this.unsubscribeInput?.();
      this.unsubscribeLocale?.();
      this.input.keyboard?.off("keydown", this.handleKeyDown, this);
    });
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (event.repeat || this.finished) return;
    const action = this.keyToAction(event.key);
    if (!action) return;
    this.controller.press(action);
    this.controller.release(action);
  }

  private keyToAction(key: string): GameAction | null {
    const normalized = key.toLowerCase();
    if (normalized === "arrowup" || normalized === "w") return "up";
    if (normalized === "arrowdown" || normalized === "s") return "down";
    if (normalized === "arrowleft" || normalized === "a") return "left";
    if (normalized === "arrowright" || normalized === "d") return "right";
    if (normalized === "e" || normalized === "enter" || normalized === " ") return "interact";
    return null;
  }

  private handleTimingPress(): void {
    if (this.minigameId === "waves" && this.marker) {
      const inBand = Math.abs(this.marker.x - 710) <= 36;
      if (inBand) this.advanceProgress();
      else this.failAttempt();
      return;
    }

    if (this.minigameId === "ring") {
      const radius = this.currentRingRadius();
      const inTarget = Math.abs(radius - 64) <= 18;
      if (inTarget) this.advanceProgress();
      else this.failAttempt();
      return;
    }

    if (this.minigameId === "phase") {
      const phaseDiff = Math.abs(this.phaseBarPositions().first - this.phaseBarPositions().second);
      if (phaseDiff <= 30) this.advanceProgress();
      else this.failAttempt();
    }
  }

  private handleSequenceInput(action: GameAction): void {
    if (this.inputIndex >= this.sequence.length) return;
    if (this.sequence[this.inputIndex] === action) {
      this.paintArrow(this.sequenceArrows[this.inputIndex], action, 0x8fd0a8);
      this.inputIndex += 1;
      playSfx(this, "sfx-click", { volume: 0.45 });
      void hapticImpact("light");
      if (this.inputIndex >= this.sequence.length) {
        this.succeed();
      }
      return;
    }

    this.inputIndex = 0;
    this.sequenceArrows.forEach((arrow, index) => {
      this.paintArrow(arrow, this.sequence[index], 0x536873);
    });
    this.failAttempt();
  }

  private advanceProgress(): void {
    this.progress += 1;
    this.updateProgressText();
    playSfx(this, "sfx-click", { volume: 0.5 });
    void hapticImpact("light");
    if (this.progress >= this.targetProgress) {
      this.succeed();
    }
  }

  private failAttempt(): void {
    playSfx(this, "sfx-alarm", { volume: 0.35 });
    void hapticImpact("medium");
    this.showMessage(i18n.t("minigame.fail"));
    this.time.delayedCall(900, () => {
      if (!this.finished && this.messageText.text === i18n.t("minigame.fail")) {
        this.showMessage("");
      }
    });
  }

  private succeed(): void {
    if (this.finished) return;
    this.inputEnabled = false;
    playSfx(this, "sfx-confirm");
    void hapticImpact("heavy");
    this.showMessage(i18n.t("minigame.success"));
    this.time.delayedCall(550, () => this.finish(true));
  }

  private showMessage(text: string): void {
    this.messageText.setText(text);
  }

  private updateProgressText(): void {
    if (this.targetProgress > 1) {
      this.progressText.setText(i18n.t("minigame.progress", {
        current: Math.min(this.progress, this.targetProgress),
        total: this.targetProgress,
      }));
    } else {
      this.progressText.setText("");
    }
  }

  private currentRingRadius(): number {
    const cycle = (this.elapsed % 1600) / 1600;
    return 170 - cycle * 155;
  }

  private phaseBarPositions(): { first: number; second: number } {
    const base = this.elapsed / 700;
    return {
      first: 640 + Math.sin(base) * 150,
      second: 640 + Math.sin(base + this.phaseOffset) * 150,
    };
  }

  update(_time: number, delta: number): void {
    this.elapsed += delta;
    if (this.minigameId === "waves" && this.marker) {
      const x = 640 + Math.sin(this.elapsed / 520) * 190;
      this.marker.setPosition(x, 390);
    }
    if (this.minigameId === "ring" && this.ringGraphics) {
      const radius = this.currentRingRadius();
      const inTarget = Math.abs(radius - 64) <= 18;
      this.ringGraphics.clear();
      this.ringGraphics.lineStyle(2, 0x3a5560, 0.9);
      this.ringGraphics.strokeCircle(640, 390, 64);
      this.ringGraphics.lineStyle(2, 0xe8a33d, 0.9);
      this.ringGraphics.strokeCircle(640, 390, 64 + 18);
      this.ringGraphics.strokeCircle(640, 390, Math.max(8, 64 - 18));
      this.ringGraphics.lineStyle(4, inTarget ? 0x8fd0a8 : 0x6ec6d8, 1);
      this.ringGraphics.strokeCircle(640, 390, Math.max(6, radius));
    }
    if (this.minigameId === "phase" && this.phaseBars) {
      const positions = this.phaseBarPositions();
      this.phaseBars.clear();
      this.phaseBars.fillStyle(0x142430, 0.9);
      this.phaseBars.fillRect(420, 360, 440, 60);
      this.phaseBars.fillStyle(0x6ec6d8, 0.85);
      this.phaseBars.fillRect(positions.first - 18, 368, 36, 44);
      this.phaseBars.fillStyle(0xe8a33d, 0.85);
      this.phaseBars.fillRect(positions.second - 18, 368, 36, 44);
      this.phaseBars.lineStyle(2, 0x3a5560, 0.9);
      this.phaseBars.strokeRect(420, 360, 440, 60);
    }
  }

  private finish(success: boolean): void {
    if (this.finished) return;
    this.finished = true;
    this.controller.releaseAll();
    this.unsubscribeInput?.();
    this.unsubscribeLocale?.();
    this.input.keyboard?.off("keydown", this.handleKeyDown, this);
    if (success) {
      playSfx(this, "sfx-confirm");
    }
    const missionScene = this.scene.get(SceneKeys.mission);
    this.scene.stop();
    missionScene.scene.resume();
    this.onComplete(success);
  }
}
