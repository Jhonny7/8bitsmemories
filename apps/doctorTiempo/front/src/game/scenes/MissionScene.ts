import Phaser from "phaser";
import i18n from "../../i18n";
import { getMission, getMissionArtifact, getWorld, missionKey } from "../../data/worlds";
import {
  focusBandRadius,
  type ArtifactDefinition,
  type ArtifactState,
  type FocusBand,
  type MissionDefinition,
  type SaveState,
  type WorldDefinition,
} from "../../models/game";
import { gameBridge } from "../../services/gameBridge";
import { hapticImpact, setHapticsMode } from "../../services/hapticsService";
import { saveState, setArtifactState } from "../../services/saveService";
import { registerWorldPack, verifyWorldPack } from "../../services/worldPackService";
import type { GameInputController } from "../input/GameInputController";
import { playSfx, stopLoopingSfx } from "../systems/audio";
import { SceneKeys } from "../systems/sceneKeys";
import { configureDynamicFeetBody, playerSprite } from "../systems/sprites";
import { addButton, addDirectionButton, addText, addTouchButton, uiFont } from "../systems/ui";

interface MissionSceneData {
  worldId: number;
  missionNumber: number;
}

interface CrateTarget {
  x: number;
  y: number;
  rect: Phaser.GameObjects.Rectangle;
  filled: boolean;
}

const actStarts = [160, 900, 1700];
const actThresholds = [800, 1600];
const artifactPosition = { x: 2140, y: 470 };
const npcPosition = { x: 650, y: 520 };
const exitPosition = { x: 2300, y: 520 };
const worldWidth = 2400;

export class MissionScene extends Phaser.Scene {
  private worldId = 1;
  private missionNumber = 1;
  private world!: WorldDefinition;
  private mission!: MissionDefinition;
  private artifact?: ArtifactDefinition;
  private save!: SaveState;
  private controller!: GameInputController;
  private player!: Phaser.Physics.Arcade.Sprite;
  private npc!: Phaser.Physics.Arcade.Sprite;
  private artifactSprite?: Phaser.GameObjects.Image;
  private exitMarker!: Phaser.GameObjects.Image;
  private focusRing!: Phaser.GameObjects.Arc;
  private focusText!: Phaser.GameObjects.Text;
  private artifactText!: Phaser.GameObjects.Text;
  private missionText!: Phaser.GameObjects.Text;
  private actText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private messageText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private crates: Phaser.Physics.Arcade.Image[] = [];
  private targets: CrateTarget[] = [];
  private errandActive = false;
  private errandDone = false;
  private errandSeconds = 0;
  private focusHeld = false;
  private focusBand: FocusBand | null = null;
  private pulseCooldown = 0;
  private currentAct = 1;
  private lastDirection = new Phaser.Math.Vector2(1, 0);
  private pushAnimationUntil = 0;
  private busy = false;
  private unsubscribeInput?: () => void;
  private unsubscribeLocale?: () => void;
  private unsubscribeOverlay?: () => void;
  private unsubscribeSave?: () => void;
  private messageUntil = 0;

  constructor() {
    super(SceneKeys.mission);
  }

  init(data: MissionSceneData): void {
    this.worldId = data.worldId;
    this.missionNumber = data.missionNumber;
  }

  create(): void {
    const storedSave = this.registry.get("save") as SaveState | undefined;
    if (!storedSave) {
      this.scene.start(SceneKeys.preload);
      return;
    }

    this.save = storedSave;
    this.world = getWorld(this.worldId);
    this.mission = getMission(this.worldId, this.missionNumber);
    this.artifact = getMissionArtifact(this.worldId, this.missionNumber);
    this.controller = this.registry.get("inputController") as GameInputController;
    this.controller.releaseAll();
    setHapticsMode(this.save.hapticsMode);

    const packStatus = verifyWorldPack(this.worldId, this.save);
    if (!packStatus.ready) {
      this.scene.start(SceneKeys.eraMap);
      return;
    }
    this.save = registerWorldPack(this.save, this.worldId);

    this.errandActive = false;
    this.errandDone = false;
    this.errandSeconds = 0;
    this.focusHeld = false;
    this.focusBand = null;
    this.pulseCooldown = 0;
    this.crates = [];
    this.targets = [];
    this.busy = false;
    this.messageUntil = 0;

    this.cameras.main.setBackgroundColor("#070c12");
    this.add.image(0, 0, this.world.backgroundKey).setOrigin(0, 0).setDisplaySize(worldWidth, 720).setDepth(0);
    this.physics.world.setBounds(0, 0, worldWidth, 720);
    this.cameras.main.setBounds(0, 0, worldWidth, 720);

    const fog = this.add.tileSprite(0, 0, 1280, 720, "fog")
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setAlpha(0.18)
      .setDepth(20);
    this.tweens.add({
      targets: fog,
      tilePositionX: 180,
      duration: 18000,
      repeat: -1,
      yoyo: true,
      ease: "Sine.easeInOut",
    });

    const startAct = this.save.completedMissions.includes(this.mission.id)
      ? 1
      : Phaser.Math.Clamp(this.save.checkpoints[this.mission.id] ?? 1, 1, 3);
    this.currentAct = startAct;
    const startX = actStarts[startAct - 1];

    this.player = this.physics.add.sprite(startX, 540, playerSprite.key, playerSprite.animations.idle.start);
    this.player.setOrigin(playerSprite.origin.x, playerSprite.origin.y);
    this.player.setScale(playerSprite.scale);
    this.player.setCollideWorldBounds(true);
    configureDynamicFeetBody(
      this.player,
      playerSprite.frameWidth,
      playerSprite.frameHeight,
      playerSprite.scale,
      playerSprite.hitbox,
    );
    this.player.setDepth(10);
    this.player.play("player-idle");
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setDeadzone(160, 100);

    this.npc = this.physics.add.staticSprite(npcPosition.x, npcPosition.y, "npc");
    this.npc.setScale(1.35);
    this.npc.setDepth(8);
    this.npc.play("npc-idle");
    this.npc.setImmovable(true);
    const npcLabel = addText(
      this,
      npcPosition.x,
      npcPosition.y - 68,
      i18n.t(`quest.npc.role.${this.mission.npcRole}`),
      14,
      "#c6d7db",
      0.5,
    ).setOrigin(0.5);
    npcLabel.setDepth(9);

    if (this.artifact) {
      const state = this.getArtifactState();
      if (state !== "recovered") {
        this.artifactSprite = this.add.image(artifactPosition.x, artifactPosition.y, this.artifact.textureKey)
          .setScale(1.6)
          .setDepth(9);
        this.add.circle(artifactPosition.x, artifactPosition.y, 48, Phaser.Display.Color.HexStringToColor(this.world.accent).color, 0.16)
          .setDepth(8);
        this.tweens.add({
          targets: this.artifactSprite,
          y: artifactPosition.y - 10,
          duration: 1600,
          repeat: -1,
          yoyo: true,
          ease: "Sine.easeInOut",
        });
        if (state === "quest_active") {
          this.spawnErrand();
          this.errandActive = true;
          this.errandSeconds = 60;
        }
      }
    }

    this.exitMarker = this.add.image(exitPosition.x, exitPosition.y, "exit-marker").setDepth(5);
    this.exitMarker.setAlpha(0.8);

    this.createHud();
    this.createTouchControls();
    this.setupKeyboard();
    this.setupBridge();

    playSfx(this, "sfx-wind", { loop: true, volume: 0.14 });
    this.refreshHud();
  }

  private createHud(): void {
    this.missionText = addText(
      this,
      24,
      18,
      i18n.t("hud.mission", { world: this.worldId, mission: this.missionNumber }),
      18,
      "#f0e6d2",
    ).setScrollFactor(0).setDepth(42);
    this.actText = addText(this, 24, 44, "", 14, "#9fb4bb").setScrollFactor(0).setDepth(42);
    this.artifactText = addText(this, 24, 66, "", 14, "#e8a33d").setScrollFactor(0).setDepth(42);
    this.timerText = addText(this, 24, 88, "", 14, "#e6a65c").setScrollFactor(0).setDepth(42);

    this.add.circle(640, 54, 13, 0x142430, 0.8).setStrokeStyle(2, 0x6f919c, 0.9).setScrollFactor(0).setDepth(42);
    this.focusText = addText(this, 664, 42, i18n.t("hud.focusLabel"), 14, "#c6d7db").setScrollFactor(0).setDepth(42);

    this.focusRing = this.add.circle(0, 0, 28, 0x6ec6d8, 0).setStrokeStyle(3, 0x6ec6d8, 0.95).setDepth(11).setVisible(false);

    const settingsButton = addButton(this, 1070, 36, 120, 36, i18n.t("map.settings"), () => {
      this.openSettings();
    }, { fontSize: 12 });
    settingsButton.container.setScrollFactor(0).setDepth(42);

    const albumButton = addButton(this, 1200, 36, 110, 36, i18n.t("map.album"), () => {
      this.openAlbum();
    }, { fontSize: 12 });
    albumButton.container.setScrollFactor(0).setDepth(42);

    this.messageText = addText(this, 640, 118, "", 20, "#f0e6d2", 0.5)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(42);
    this.hintText = addText(this, 640, 150, "", 14, "#9fb4bb", 0.5)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(42);
  }

  private createTouchControls(): void {
    addDirectionButton(this, 100, 570, 32, "up", 0, this.controller);
    addDirectionButton(this, 100, 670, 32, "down", 180, this.controller);
    addDirectionButton(this, 50, 620, 32, "left", -90, this.controller);
    addDirectionButton(this, 150, 620, 32, "right", 90, this.controller);

    addTouchButton(this, 1080, 630, 46, "focus", i18n.t("hud.controls.focus"), this.controller);
    addTouchButton(this, 1190, 555, 44, "interact", i18n.t("hud.controls.interact"), this.controller);
    addTouchButton(this, 1190, 660, 32, "run", i18n.t("hud.controls.run"), this.controller);
  }

  private setupKeyboard(): void {
    this.input.keyboard?.on("keydown", this.handleKeyDown, this);
    this.input.keyboard?.on("keyup", this.handleKeyUp, this);
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (event.repeat) return;
    const action = this.keyToAction(event.key);
    if (!action) return;
    if (action === "interact" || action === "pause") {
      this.controller.press(action);
      this.controller.release(action);
      return;
    }
    this.controller.press(action);
  }

  private handleKeyUp(event: KeyboardEvent): void {
    const action = this.keyToAction(event.key);
    if (!action) return;
    if (action === "interact" || action === "pause") return;
    this.controller.release(action);
  }

  private keyToAction(key: string): "up" | "down" | "left" | "right" | "interact" | "focus" | "run" | "pause" | null {
    const normalized = key.toLowerCase();
    if (normalized === "arrowup" || normalized === "w") return "up";
    if (normalized === "arrowdown" || normalized === "s") return "down";
    if (normalized === "arrowleft" || normalized === "a") return "left";
    if (normalized === "arrowright" || normalized === "d") return "right";
    if (normalized === "e" || normalized === "enter" || normalized === " ") return "interact";
    if (normalized === "f") return "focus";
    if (normalized === "shift") return "run";
    if (normalized === "escape") return "pause";
    return null;
  }

  private setupBridge(): void {
    this.unsubscribeInput = this.controller.onAction((action, active) => {
      if (action === "focus") {
        this.focusHeld = active;
        return;
      }
      if (action === "interact" && active) {
        this.handleInteract();
        return;
      }
      if (action === "pause" && active) {
        this.openSettings();
      }
    });

    this.unsubscribeLocale = gameBridge.on("localeChanged", () => {
      if (this.scene.isPaused()) this.scene.resume();
      this.scene.restart({ worldId: this.worldId, missionNumber: this.missionNumber });
    });

    this.unsubscribeOverlay = gameBridge.on("overlayClosed", () => {
      if (this.scene.isPaused()) this.scene.resume();
    });

    this.unsubscribeSave = gameBridge.on("saveUpdated", (updated) => {
      this.save = updated;
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.controller.releaseAll();
      this.unsubscribeInput?.();
      this.unsubscribeLocale?.();
      this.unsubscribeOverlay?.();
      this.unsubscribeSave?.();
      this.input.keyboard?.off("keydown", this.handleKeyDown, this);
      this.input.keyboard?.off("keyup", this.handleKeyUp, this);
      stopLoopingSfx(this, "sfx-wind");
    });
  }

  private openSettings(): void {
    playSfx(this, "sfx-click");
    if (!this.scene.isPaused()) this.scene.pause();
    gameBridge.emit("openSettings");
  }

  private openAlbum(): void {
    playSfx(this, "sfx-click");
    if (!this.scene.isPaused()) this.scene.pause();
    gameBridge.emit("openAlbum");
  }

  private getArtifactState(): ArtifactState {
    if (!this.artifact) return "undiscovered";
    return this.save.artifactsState[this.artifact.id] ?? "undiscovered";
  }

  private async persist(updated: SaveState): Promise<void> {
    this.save = updated;
    this.registry.set("save", updated);
    gameBridge.emit("saveUpdated", updated);
    await saveState(updated);
  }

  private showMessage(text: string, duration = 1800): void {
    this.messageText.setText(text);
    this.messageUntil = this.time.now + duration;
  }

  private refreshHud(): void {
    this.actText.setText(i18n.t("hud.act", { act: this.currentAct }));
    if (this.artifact) {
      this.artifactText.setText(`${i18n.t("hud.artifact.label")}: ${i18n.t(`hud.artifact.state.${this.getArtifactState()}`)}`);
    } else {
      this.artifactText.setText("");
    }
    if (this.errandActive && !this.errandDone) {
      this.timerText.setText(i18n.t("hud.errandTimer", { seconds: Math.max(0, Math.ceil(this.errandSeconds)) }));
    } else {
      this.timerText.setText("");
    }
  }

  update(time: number, delta: number): void {
    if (!this.player || !this.save) return;

    if (this.messageText && time > this.messageUntil && this.messageText.text) {
      this.messageText.setText("");
    }

    const direction = this.controller.getDirection();
    const moving = direction.x !== 0 || direction.y !== 0;
    if (moving) {
      this.lastDirection.set(direction.x, direction.y).normalize();
    }

    const speed = this.controller.isDown("run") ? 265 : 175;
    const focusSlowdown = this.focusHeld ? 0.62 : 1;
    const velocity = new Phaser.Math.Vector2(direction.x, direction.y);
    if (velocity.lengthSq() > 0) {
      velocity.normalize().scale(speed * focusSlowdown);
      this.player.setVelocity(velocity.x, velocity.y);
    } else {
      this.player.setVelocity(0, 0);
    }

    this.player.y = Phaser.Math.Clamp(this.player.y, 230, 650);

    if (time < this.pushAnimationUntil) {
      this.playAnimation("player-push");
    } else if (moving) {
      this.playAnimation(this.controller.isDown("run") ? "player-run" : "player-walk");
    } else {
      this.playAnimation("player-idle");
    }

    this.updateFocus(delta);
    this.updateErrand(delta);
    this.updateCheckpoint();
    this.updateHint();
    this.refreshHud();
  }

  private playAnimation(key: string): void {
    if (this.player.anims.currentAnim?.key === key) return;
    this.player.play(key, true);
  }

  private updateFocus(delta: number): void {
    if (!this.focusHeld || !this.artifact || !this.artifactSprite || this.getArtifactState() === "recovered") {
      this.focusRing.setVisible(false);
      this.focusBand = null;
      this.focusText.setText(i18n.t("hud.focusLabel")).setColor("#c6d7db");
      return;
    }

    const distance = Phaser.Math.Distance.Between(
      this.player.x,
      this.player.y,
      this.artifactSprite.x,
      this.artifactSprite.y,
    );

    let band: FocusBand | null = null;
    if (distance <= focusBandRadius.red) band = "red";
    else if (distance <= focusBandRadius.amber) band = "amber";
    else if (distance <= focusBandRadius.green) band = "green";

    this.focusBand = band;
    if (!band) {
      this.focusRing.setVisible(false);
      this.focusText.setText(i18n.t("hud.focusLabel")).setColor("#c6d7db");
      return;
    }

    const color = band === "red" ? 0xe05a4f : band === "amber" ? 0xe8a33d : 0x4fb783;
    const colorHex = band === "red" ? "#e05a4f" : band === "amber" ? "#e8a33d" : "#4fb783";
    this.focusRing.setVisible(true);
    this.focusRing.setPosition(this.player.x, this.player.y - playerSprite.hitbox.height / 2);
    this.focusRing.setStrokeStyle(3, color, 0.95);
    this.focusRing.setFillStyle(color, 0.1);
    this.focusText.setText(i18n.t(`hud.focus.${band}`)).setColor(colorHex);

    this.pulseCooldown -= delta;
    if (this.pulseCooldown <= 0) {
      this.pulseCooldown = band === "red" ? 350 : band === "amber" ? 700 : 1200;
      void hapticImpact(band === "red" ? "heavy" : band === "amber" ? "medium" : "light");
      playSfx(this, "sfx-pulse", { volume: band === "red" ? 0.55 : band === "amber" ? 0.38 : 0.24 });
    }

    if (this.getArtifactState() === "undiscovered") {
      const updated = setArtifactState(this.save, this.artifact.id, "tracked");
      void this.persist(updated);
      playSfx(this, "sfx-spark");
      void hapticImpact("medium");
      this.showMessage(i18n.t("hud.artifact.state.tracked"));
    }
  }

  private updateErrand(delta: number): void {
    if (!this.errandActive || this.errandDone) return;
    this.errandSeconds -= delta / 1000;
    if (this.errandSeconds <= 0) {
      this.expireErrand();
    }
  }

  private updateCheckpoint(): void {
    if (this.player.x > actThresholds[1] && this.currentAct < 3) {
      this.currentAct = 3;
      void this.saveCheckpoint(3);
    } else if (this.player.x > actThresholds[0] && this.currentAct < 2) {
      this.currentAct = 2;
      void this.saveCheckpoint(2);
    }
  }

  private async saveCheckpoint(act: number): Promise<void> {
    const checkpoints = { ...this.save.checkpoints, [this.mission.id]: act };
    await this.persist({ ...this.save, checkpoints });
    playSfx(this, "sfx-confirm", { volume: 0.4 });
    this.showMessage(i18n.t("mission.checkpoint"));
  }

  private updateHint(): void {
    if (!this.player) return;
    const artifactState = this.getArtifactState();
    let hint = "";

    if (this.errandActive && !this.errandDone) {
      hint = i18n.t("mission.pushHint");
    } else if (this.artifact && artifactState === "quest_active" && this.errandDone) {
      const distance = this.artifactSprite
        ? Phaser.Math.Distance.Between(this.player.x, this.player.y, this.artifactSprite.x, this.artifactSprite.y)
        : Number.POSITIVE_INFINITY;
      hint = distance < 110 ? i18n.t("mission.extractHint") : i18n.t("mission.exitHint");
    } else if (this.artifact && artifactState === "tracked") {
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, npcPosition.x, npcPosition.y);
      hint = distance < 130 ? i18n.t("mission.talkHint") : i18n.t("hud.focusLabel");
    } else if (this.isNearExit()) {
      hint = i18n.t("mission.exitHint");
    }

    if (this.hintText.text !== hint) this.hintText.setText(hint);
  }

  private isNearExit(): boolean {
    const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, exitPosition.x, exitPosition.y);
    if (distance > 120) return false;
    if (!this.mission.hasArtifact) return true;
    return this.getArtifactState() === "recovered";
  }

  private handleInteract(): void {
    if (this.busy || !this.player) return;

    if (this.artifact && this.artifactSprite) {
      const artifactDistance = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        this.artifactSprite.x,
        this.artifactSprite.y,
      );
      if (this.getArtifactState() === "quest_active" && this.errandDone && artifactDistance < 110) {
        this.startMinigame();
        return;
      }
    }

    if (this.isNearExit()) {
      void this.completeMission();
      return;
    }

    if (this.errandActive && !this.errandDone) {
      if (this.tryPushCrate()) return;
    }

    const npcDistance = Phaser.Math.Distance.Between(this.player.x, this.player.y, npcPosition.x, npcPosition.y);
    if (npcDistance < 130 && this.artifact) {
      if (this.getArtifactState() === "tracked") {
        this.openErrand();
      } else if (this.getArtifactState() === "undiscovered") {
        this.showMessage(i18n.t("mission.talkHint"));
      }
    }
  }

  private openErrand(): void {
    if (!this.artifact || this.busy) return;
    this.scene.pause();
    gameBridge.emit("openErrand", {
      worldId: this.worldId,
      missionNumber: this.missionNumber,
      artifactId: this.artifact.id,
      npcRole: this.mission.npcRole,
      onDecision: (accepted: boolean) => {
        if (this.scene.isPaused()) this.scene.resume();
        if (!accepted || !this.artifact) return;
        const updated = setArtifactState(this.save, this.artifact.id, "quest_active");
        void this.persist(updated);
        this.spawnErrand();
        this.errandActive = true;
        this.errandDone = false;
        this.errandSeconds = 60;
        playSfx(this, "sfx-confirm");
        void hapticImpact("medium");
        this.showMessage(i18n.t("quest.npc.active"));
      },
    });
  }

  private spawnErrand(): void {
    for (const crate of this.crates) crate.destroy();
    for (const target of this.targets) target.rect.destroy();
    this.crates = [];
    this.targets = [];

    const targetPositions = [
      { x: 1400, y: 430 },
      { x: 1400, y: 580 },
    ];
    const cratePositions = [
      { x: 1080, y: 430 },
      { x: 1080, y: 580 },
    ];

    targetPositions.forEach((position) => {
      const rect = this.add.rectangle(position.x, position.y, 68, 68, 0xe8a33d, 0.12)
        .setStrokeStyle(2, 0xe8a33d, 0.8)
        .setDepth(4);
      this.targets.push({ x: position.x, y: position.y, rect, filled: false });
    });

    cratePositions.forEach((position) => {
      const crate = this.physics.add.image(position.x, position.y, "crate");
      crate.setImmovable(true);
      crate.setDepth(7);
      crate.setData("moving", false);
      this.crates.push(crate);
      this.physics.add.collider(this.player, crate);
    });
  }

  private tryPushCrate(): boolean {
    if (!this.player) return false;
    let nearest: Phaser.Physics.Arcade.Image | null = null;
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const crate of this.crates) {
      if (crate.getData("moving")) continue;
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, crate.x, crate.y);
      if (distance < 95 && distance < nearestDistance) {
        nearest = crate;
        nearestDistance = distance;
      }
    }
    if (!nearest) return false;

    const crate = nearest;
    const targetX = Phaser.Math.Clamp(crate.x + this.lastDirection.x * 100, 100, worldWidth - 100);
    const targetY = Phaser.Math.Clamp(crate.y + this.lastDirection.y * 100, 250, 650);
    crate.setData("moving", true);
    this.pushAnimationUntil = this.time.now + 320;
    playSfx(this, "sfx-spark", { volume: 0.35 });
    void hapticImpact("light");

    this.tweens.add({
      targets: crate,
      x: targetX,
      y: targetY,
      duration: 190,
      ease: "Sine.easeOut",
      onComplete: () => {
        crate.setData("moving", false);
        this.checkCrateTargets();
      },
    });
    return true;
  }

  private checkCrateTargets(): void {
    for (const crate of this.crates) {
      for (const target of this.targets) {
        if (target.filled) continue;
        const distance = Phaser.Math.Distance.Between(crate.x, crate.y, target.x, target.y);
        if (distance < 66) {
          target.filled = true;
          target.rect.setFillStyle(0x2e7d5b, 0.45).setStrokeStyle(2, 0x8fd0a8, 0.95);
          crate.setTint(0x8fd0a8);
        }
      }
    }

    if (this.targets.length > 0 && this.targets.every((target) => target.filled)) {
      this.errandDone = true;
      this.errandActive = false;
      playSfx(this, "sfx-confirm");
      void hapticImpact("heavy");
      this.showMessage(i18n.t("mission.errandComplete"));
    }
  }

  private expireErrand(): void {
    this.errandActive = false;
    this.errandDone = false;
    this.errandSeconds = 0;
    for (const crate of this.crates) crate.destroy();
    for (const target of this.targets) target.rect.destroy();
    this.crates = [];
    this.targets = [];
    if (this.artifact && this.getArtifactState() === "quest_active") {
      const updated = setArtifactState(this.save, this.artifact.id, "tracked");
      void this.persist(updated);
    }
    playSfx(this, "sfx-alarm");
    void hapticImpact("heavy");
    this.showMessage(i18n.t("mission.errandExpired"));
  }

  private startMinigame(): void {
    if (!this.artifact || this.busy) return;
    this.busy = true;
    playSfx(this, "sfx-click");
    this.scene.pause();
    this.scene.launch(SceneKeys.minigame, {
      minigameId: this.artifact.minigameId,
      artifactId: this.artifact.id,
      onComplete: (success: boolean) => {
        this.handleMinigameResult(success);
      },
    });
  }

  private handleMinigameResult(success: boolean): void {
    this.busy = false;
    if (!success || !this.artifact) {
      this.showMessage(i18n.t("minigame.fail"));
      return;
    }

    const updated = setArtifactState(this.save, this.artifact.id, "recovered");
    void this.persist(updated);
    if (this.artifactSprite) {
      this.tweens.killTweensOf(this.artifactSprite);
      this.artifactSprite.destroy();
      this.artifactSprite = undefined;
    }
    this.focusRing.setVisible(false);
    playSfx(this, "sfx-confirm");
    void hapticImpact("heavy");
    this.showMessage(i18n.t("mission.artifactRecovered"));
  }

  private async completeMission(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    playSfx(this, "sfx-confirm");
    void hapticImpact("heavy");

    const key = missionKey(this.worldId, this.missionNumber);
    const completedMissions = this.save.completedMissions.includes(key)
      ? this.save.completedMissions
      : [...this.save.completedMissions, key];
    const closedWorlds = this.missionNumber === 4 && !this.save.closedWorlds.includes(this.worldId)
      ? [...this.save.closedWorlds, this.worldId]
      : this.save.closedWorlds;
    const closedNow = closedWorlds.length > this.save.closedWorlds.length;
    const nextWorld = this.missionNumber === 4 ? Math.min(5, this.worldId + 1) : this.worldId;
    const nextMission = this.missionNumber === 4 ? 1 : this.missionNumber + 1;

    const updated: SaveState = {
      ...this.save,
      completedMissions,
      closedWorlds,
      activeWorld: nextWorld,
      activeMission: nextMission,
    };
    await this.persist(updated);
    this.showMessage(i18n.t("mission.completed"));

    if (closedNow) {
      gameBridge.emit("openClosure", { worldId: this.worldId });
    }

    this.time.delayedCall(850, () => {
      this.scene.start(SceneKeys.eraMap);
    });
  }
}

export const missionFont = uiFont;
