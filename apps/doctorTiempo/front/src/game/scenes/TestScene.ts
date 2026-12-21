import Phaser from "phaser";
import i18n from "../../i18n";
import type { GameAction, SaveState } from "../../models/game";
import { gameBridge } from "../../services/gameBridge";
import { hapticImpact } from "../../services/hapticsService";
import { applyDocumentLocale } from "../../services/locale";
import type { GameInputController } from "../input/GameInputController";
import { playSfx } from "../systems/audio";
import { SceneKeys } from "../systems/sceneKeys";
import {
  configureDynamicFeetBody,
  configureStaticFeetBody,
  npcAlleySprite,
  playerSprite,
  pushableObjectSprite,
  resolveFrame,
} from "../systems/sprites";
import { addButton, addDirectionButton, addText, addTouchButton } from "../systems/ui";

interface PlatformDefinition {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface PushContact {
  touching: boolean;
  pushing: boolean;
}

const worldWidth = 1280;
const worldHeight = 720;
const groundTop = 660;
const gravityY = 1500;
const jumpVelocity = -930;
const walkSpeed = 250;
const runSpeed = 360;
const pushSpeed = 150;
const npcPosition = { x: 940, y: groundTop };
const playerStart = { x: 600, y: groundTop };
const pushableStart = { x: 420, y: groundTop };

const platforms: PlatformDefinition[] = [
  { x: 260, y: 422, width: 400, height: 48 },
  { x: 900, y: 294, width: 440, height: 48 },
];

const npcInteractRange = 290;
const npcHintRange = 300;

export class TestScene extends Phaser.Scene {
  private controller!: GameInputController;
  private player!: Phaser.Physics.Arcade.Sprite;
  private npc!: Phaser.Physics.Arcade.Sprite;
  private pushable!: Phaser.Physics.Arcade.Sprite;
  private messageText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private messageUntil = 0;
  private pushAnimationUntil = 0;
  private facing = 1;
  private lockFlipWhilePushing = false;
  private unsubscribeInput?: () => void;
  private unsubscribeLocale?: () => void;

  constructor() {
    super(SceneKeys.test);
  }

  create(): void {
    this.controller = this.registry.get("inputController") as GameInputController;
    this.controller.releaseAll();
    this.physics.world.setBounds(0, 0, worldWidth, worldHeight);
    this.physics.world.gravity.y = gravityY;
    this.cameras.main.setBounds(0, 0, worldWidth, worldHeight);
    this.cameras.main.setBackgroundColor("#070c12");
    this.messageUntil = 0;
    this.pushAnimationUntil = 0;
    this.facing = 1;
    this.lockFlipWhilePushing = false;

    this.add.rectangle(0, 0, worldWidth, worldHeight, 0x0b1620, 1).setOrigin(0, 0).setDepth(0);
    const colliders = this.createPlatforms();
    this.createActors(colliders);
    this.createHud();
    this.createTouchControls();
    this.setupKeyboard();
    this.setupBridge();
    this.updateHint();
  }

  private createPlatforms(): Phaser.GameObjects.Rectangle[] {
    const ground = this.add
      .rectangle(worldWidth / 2, groundTop + 30, worldWidth, 60, 0x1d3442)
      .setStrokeStyle(2, 0x3a5560)
      .setDepth(4);
    this.physics.add.existing(ground, true);

    const colliders: Phaser.GameObjects.Rectangle[] = [ground];
    for (const platform of platforms) {
      const rect = this.add
        .rectangle(platform.x, platform.y, platform.width, platform.height, 0x25414f)
        .setStrokeStyle(2, 0x6f919c)
        .setDepth(4);
      this.physics.add.existing(rect, true);
      colliders.push(rect);
    }

    return colliders;
  }

  private createActors(colliders: Phaser.GameObjects.Rectangle[]): void {
    const npcFrame = resolveFrame(this, npcAlleySprite.key, npcAlleySprite.frameName);
    this.npc = this.physics.add.staticSprite(npcPosition.x, npcPosition.y, npcAlleySprite.key, npcFrame);
    this.npc.setOrigin(npcAlleySprite.origin.x, npcAlleySprite.origin.y);
    this.npc.setScale(npcAlleySprite.scale);
    this.npc.setDepth(8);
    this.npc.refreshBody();
    configureStaticFeetBody(this.npc, npcAlleySprite.hitbox);

    const pushableFrame = resolveFrame(this, pushableObjectSprite.key, pushableObjectSprite.frameName);
    this.pushable = this.physics.add.sprite(
      pushableStart.x,
      pushableStart.y,
      pushableObjectSprite.key,
      pushableFrame,
    );
    this.pushable.setOrigin(pushableObjectSprite.origin.x, pushableObjectSprite.origin.y);
    this.pushable.setScale(pushableObjectSprite.scale);
    this.pushable.setDepth(9);
    this.pushable.setCollideWorldBounds(true);
    configureDynamicFeetBody(
      this.pushable,
      pushableObjectSprite.frame.width,
      pushableObjectSprite.frame.height,
      pushableObjectSprite.scale,
      pushableObjectSprite.hitbox,
    );
    const pushableBody = this.pushable.body as Phaser.Physics.Arcade.Body;
    pushableBody.setDragX(1400);
    pushableBody.setMaxVelocity(pushSpeed + 20, 1000);

    this.player = this.physics.add.sprite(
      playerStart.x,
      playerStart.y,
      playerSprite.key,
      playerSprite.animations.idle.start,
    );
    this.player.setOrigin(playerSprite.origin.x, playerSprite.origin.y);
    this.player.setScale(playerSprite.scale);
    this.player.setDepth(10);
    this.player.setCollideWorldBounds(true);
    configureDynamicFeetBody(
      this.player,
      playerSprite.frameWidth,
      playerSprite.frameHeight,
      playerSprite.scale,
      playerSprite.hitbox,
    );
    const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    playerBody.setMaxVelocity(runSpeed, 1200);
    this.playAnimation(playerSprite.animations.idle.key);

    const npcLabelY = npcPosition.y - npcAlleySprite.frame.height * npcAlleySprite.scale - 10;
    addText(this, npcPosition.x, npcLabelY, i18n.t("test.npcName"), 18, "#ffd18a")
      .setOrigin(0.5)
      .setDepth(11);

    for (const platform of colliders) {
      this.physics.add.collider(this.player, platform);
      this.physics.add.collider(this.pushable, platform);
    }
    this.physics.add.collider(this.player, this.npc);
    this.physics.add.collider(this.pushable, this.npc);
    this.physics.add.collider(this.player, this.pushable);
  }

  private createHud(): void {
    addText(this, 32, 24, i18n.t("test.title"), 24, "#f0e6d2").setDepth(42);
    addText(this, 32, 62, i18n.t("test.instructions"), 14, "#9fb4bb").setDepth(42);

    this.messageText = addText(this, 640, 116, "", 20, "#f0e6d2", 0.5)
      .setOrigin(0.5)
      .setDepth(42);
    this.hintText = addText(this, 640, 150, "", 14, "#9fb4bb", 0.5)
      .setOrigin(0.5)
      .setDepth(42);

    addButton(this, 1140, 40, 180, 40, i18n.t("test.back"), () => {
      this.exitToMenu();
    }, { fontSize: 13 }).container.setDepth(42);
  }

  private createTouchControls(): void {
    addDirectionButton(this, 90, 620, 38, "left", -90, this.controller);
    addDirectionButton(this, 190, 620, 38, "right", 90, this.controller);
    addTouchButton(this, 1040, 610, 40, "up", i18n.t("test.jump"), this.controller);
    addTouchButton(this, 1160, 630, 42, "interact", i18n.t("test.interact"), this.controller);
    addTouchButton(this, 1130, 540, 28, "run", i18n.t("hud.controls.run"), this.controller);
  }

  private setupKeyboard(): void {
    this.input.keyboard?.addCapture([
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN,
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
      Phaser.Input.Keyboard.KeyCodes.SPACE,
    ]);
    this.input.keyboard?.on("keydown", this.handleKeyDown, this);
    this.input.keyboard?.on("keyup", this.handleKeyUp, this);
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (event.repeat) return;
    const action = this.keyToAction(event.key);
    if (!action) return;
    this.controller.press(action);
  }

  private handleKeyUp(event: KeyboardEvent): void {
    const action = this.keyToAction(event.key);
    if (!action) return;
    this.controller.release(action);
  }

  private keyToAction(key: string): GameAction | null {
    const normalized = key.toLowerCase();
    if (normalized === "arrowleft" || normalized === "a") return "left";
    if (normalized === "arrowright" || normalized === "d") return "right";
    if (normalized === "arrowup" || normalized === "w" || normalized === " ") return "up";
    if (normalized === "arrowdown" || normalized === "s") return "down";
    if (normalized === "e" || normalized === "enter") return "interact";
    if (normalized === "shift") return "run";
    if (normalized === "escape") return "pause";
    return null;
  }

  private setupBridge(): void {
    this.unsubscribeInput = this.controller.onAction((action, active) => {
      if (!active) return;
      if (action === "up") {
        this.jump();
      } else if (action === "interact") {
        this.interactWithNpc();
      } else if (action === "pause") {
        this.exitToMenu();
      }
    });

    this.unsubscribeLocale = gameBridge.on("localeChanged", () => {
      applyDocumentLocale(i18n.language as SaveState["locale"]);
      this.scene.restart();
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.controller.releaseAll();
      this.unsubscribeInput?.();
      this.unsubscribeLocale?.();
      this.input.keyboard?.off("keydown", this.handleKeyDown, this);
      this.input.keyboard?.off("keyup", this.handleKeyUp, this);
    });
  }

  private isGrounded(): boolean {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    return body.blocked.down || body.touching.down;
  }

  private jump(): void {
    if (!this.player) return;
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (!body.blocked.down && !body.touching.down) return;
    body.setVelocityY(jumpVelocity);
    this.playAnimation(playerSprite.animations.jump.key);
    playSfx(this, "sfx-click", { volume: 0.4 });
    void hapticImpact("light");
  }

  private interactWithNpc(): void {
    if (!this.player || !this.npc) return;
    const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.npc.x, this.npc.y);
    if (distance > npcInteractRange) {
      this.showMessage(i18n.t("test.npcFar"));
      return;
    }
    playSfx(this, "sfx-confirm", { volume: 0.5 });
    void hapticImpact("medium");
    this.showMessage(i18n.t("test.npcDialogue"));
  }

  private exitToMenu(): void {
    playSfx(this, "sfx-click");
    this.scene.start(SceneKeys.menu);
  }

  private showMessage(text: string, duration = 2200): void {
    this.messageText.setText(text);
    this.messageUntil = this.time.now + duration;
  }

  private updateHint(): void {
    if (!this.player || !this.npc) return;
    const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.npc.x, this.npc.y);
    const hint = distance < npcHintRange ? i18n.t("test.npcNear") : i18n.t("test.hint");
    if (this.hintText.text !== hint) this.hintText.setText(hint);
  }

  private updateNpcOrientation(): void {
    if (!this.player || !this.npc) return;
    const deltaX = this.player.x - this.npc.x;
    if (Math.abs(deltaX) <= npcAlleySprite.lookRange) {
      this.npc.setFlipX(deltaX < 0);
    }
  }

  private getPushContact(direction: number, grounded: boolean): PushContact {
    if (!this.player || !this.pushable) {
      return { touching: false, pushing: false };
    }

    const deltaX = this.pushable.x - this.player.x;
    const playerHalf = playerSprite.hitbox.width / 2;
    const objectHalf = pushableObjectSprite.hitbox.width / 2;
    const horizontalContact = Math.abs(deltaX) <= playerHalf + objectHalf + 6;
    const verticalOverlap =
      this.player.y > this.pushable.y - pushableObjectSprite.hitbox.height + 2 &&
      this.player.y - playerSprite.hitbox.height < this.pushable.y - 2;
    const touching = horizontalContact && verticalOverlap;
    const facingObject = direction !== 0 && Math.sign(deltaX) === Math.sign(direction);
    const pushing = touching && grounded && facingObject;

    return { touching, pushing };
  }

  private updatePlayerAnimation(time: number, moving: boolean, pushing: boolean, grounded: boolean): void {
    if (pushing) {
      this.playAnimation(playerSprite.animations.push.key);
      return;
    }
    if (!grounded) {
      this.playAnimation(playerSprite.animations.jump.key);
      return;
    }
    if (time < this.pushAnimationUntil) {
      this.playAnimation(playerSprite.animations.push.key);
      return;
    }
    if (moving) {
      this.playAnimation(
        this.controller.isDown("run") ? playerSprite.animations.run.key : playerSprite.animations.walk.key,
      );
      return;
    }
    this.playAnimation(playerSprite.animations.idle.key);
  }

  private playAnimation(key: string): void {
    if (!this.anims.exists(key)) return;
    if (this.player.anims.currentAnim?.key === key) return;
    this.player.play(key, true);
  }

  update(time: number): void {
    if (!this.player || !this.pushable || !this.npc) return;

    if (this.messageText && time > this.messageUntil && this.messageText.text) {
      this.messageText.setText("");
    }

    const direction = this.controller.getDirection().x;
    const grounded = this.isGrounded();
    const contact = this.getPushContact(direction, grounded);

    if (contact.pushing) {
      this.lockFlipWhilePushing = true;
      this.pushAnimationUntil = time + 140;
      this.facing = direction;
      this.player.setFlipX(direction < 0);
    } else if (!contact.touching) {
      this.lockFlipWhilePushing = false;
    }

    if (!this.lockFlipWhilePushing && direction !== 0) {
      this.facing = direction;
    }
    if (!this.lockFlipWhilePushing) {
      this.player.setFlipX(this.facing < 0);
    }

    const speed = contact.pushing ? pushSpeed : this.controller.isDown("run") ? runSpeed : walkSpeed;
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocityX(direction * speed);

    const pushableBody = this.pushable.body as Phaser.Physics.Arcade.Body;
    if (contact.pushing) {
      pushableBody.setVelocityX(direction * pushSpeed);
    }

    this.updatePlayerAnimation(time, direction !== 0, contact.pushing, grounded);
    this.updateNpcOrientation();
    this.updateHint();
  }
}
