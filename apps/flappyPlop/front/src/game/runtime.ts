import Phaser from "phaser";
import { birdById, GROUND_Y, scenarioById, WORLD_HEIGHT, WORLD_WIDTH } from "../../../shared";
import type { BirdAnimation, MatchSnapshot, PlayerState } from "../../../shared";
import { registerAnimations } from "./animation";
import type { GameRuntime, RuntimeOptions } from "./bridge";
import { SpritePool } from "./spritePool";

const POSE_COLUMN: Record<Exclude<BirdAnimation, "flap">, number> = {
  idle: 0,
  glide: 1,
  eat: 2,
  plop: 3,
  stunned: 4,
  victory: 5,
  defeat: 6,
  fall: 7,
};

function asset(path: string): string {
  return `${import.meta.env.BASE_URL}art/${path}.png`;
}

function approach(current: number, target: number, delta: number): number {
  return Phaser.Math.Linear(current, target, Math.min(1, delta / 75));
}

export function mountGame(host: HTMLElement, options: RuntimeOptions = {}): GameRuntime {
  let latest: MatchSnapshot | null = null;
  let localPlayerId = "";
  let destroyed = false;

  class GameScene extends Phaser.Scene {
    private background!: Phaser.GameObjects.Image;
    private backgroundRepeat!: Phaser.GameObjects.Image;
    private cloudSprites: Phaser.GameObjects.Image[] = [];
    private decorations: Phaser.GameObjects.Image[] = [];
    private rain!: Phaser.GameObjects.Graphics;
    private birds = new Map<string, Phaser.GameObjects.Sprite>();
    private shadows = new Map<string, Phaser.GameObjects.Ellipse>();
    private npcPool!: SpritePool;
    private foodPool!: SpritePool;
    private projectilePool!: SpritePool;
    private obstaclePool!: SpritePool;
    private dirtPool!: SpritePool;
    private effectSprites: Phaser.GameObjects.Sprite[] = [];
    private lastEventId = 0;
    private lastScenario = "";
    private lastSeed = 0;

    constructor() {
      super("GameScene");
    }

    preload(): void {
      for (const key of ["birds", "poses", "npcs", "effects", "worlds"]) this.load.image(key, asset(key));
      this.load.on("loaderror", () => options.onError?.("ASSET_LOAD_FAILED"));
    }

    create(): void {
      if (destroyed) return;
      const missing = ["birds", "poses", "npcs", "effects", "worlds"].some((key) => !this.textures.exists(key));
      if (missing) {
        options.onError?.("ASSET_LOAD_FAILED");
        return;
      }
      registerAnimations(this);
      this.background = this.add.image(0, 0, "worlds", "0-0").setOrigin(0).setDisplaySize(1000, 560).setDepth(0);
      this.backgroundRepeat = this.add.image(1000, 0, "worlds", "0-0").setOrigin(0).setDisplaySize(1000, 560).setDepth(0);
      for (let index = 0; index < 5; index++) {
        this.cloudSprites.push(this.add.image(index * 230, 86 + index % 3 * 26, "effects", "3-7").setDisplaySize(102, 44).setAlpha(0.55).setDepth(1));
      }
      for (let index = 0; index < 5; index++) {
        this.decorations.push(this.add.image(index * 260, GROUND_Y + 4, "effects", "3-3").setOrigin(0.5, 1).setDisplaySize(94, 65).setDepth(2));
      }
      this.npcPool = new SpritePool(this, "npcs", 4);
      this.foodPool = new SpritePool(this, "effects", 7);
      this.projectilePool = new SpritePool(this, "effects", 8);
      this.obstaclePool = new SpritePool(this, "effects", 5);
      this.dirtPool = new SpritePool(this, "effects", 6);
      for (let index = 0; index < 18; index++) this.effectSprites.push(this.add.sprite(0, 0, "effects").setVisible(false).setDepth(10));
      this.rain = this.add.graphics().setDepth(12);
      options.onReady?.();
    }

    update(time: number, delta: number): void {
      if (!latest || !this.npcPool) return;
      const state = latest;
      if (state.seed !== this.lastSeed || state.timeMs < 0 && this.lastEventId > (state.events.at(-1)?.id ?? 0)) {
        this.lastEventId = 0;
        this.lastSeed = state.seed;
      }
      const scenario = scenarioById(state.scenarioId);
      if (this.lastScenario !== scenario.id) {
        const frame = `${Math.floor(scenario.spriteIndex / 5)}-${scenario.spriteIndex % 5}`;
        this.background.setFrame(frame);
        this.backgroundRepeat.setFrame(frame);
        this.lastScenario = scenario.id;
      }
      const scroll = state.scroll;
      this.background.x = -(scroll * 0.13 % 1000);
      this.backgroundRepeat.x = this.background.x + 1000;
      for (let index = 0; index < this.cloudSprites.length; index++) {
        const cloud = this.cloudSprites[index];
        cloud.x = ((index * 230 - scroll * 0.045) % 1200 + 1200) % 1200 - 100;
        cloud.setVisible(scenario.weather !== "rain" && scenario.weather !== "neon");
      }
      for (let index = 0; index < this.decorations.length; index++) {
        const decoration = this.decorations[index];
        decoration.x = ((index * 260 - scroll * 0.5) % 1300 + 1300) % 1300 - 100;
        const prop = scenario.weather === "fountain" ? 4 : scenario.weather === "lanterns" ? 5 : scenario.weather === "rain" ? 6 : index % 2 ? 1 : 3;
        decoration.setFrame(`3-${prop}`).setAlpha(0.85);
        decoration.y = GROUND_Y + 2 + (prop === 4 ? Math.sin(time / 230) * 2 : 0);
      }
      this.renderWeather(time, scenario.weather);
      this.renderPlayers(state.players, time, delta);
      this.npcPool.sync(state.npcs, (sprite, npc) => {
        const age = state.timeMs - npc.hitAt;
        const hit = npc.hitBy !== null || npc.feeder && age >= 0 && age < 1100;
        sprite.clearTint();
        sprite.setOrigin(0.5, 1).setDisplaySize(npc.type === 2 ? 76 : 63, 85);
        sprite.x = approach(sprite.x || npc.x, npc.x, delta);
        sprite.y = GROUND_Y + (hit && age < 850 ? -Math.abs(Math.sin(age / 85)) * 22 : Math.sin(time / (npc.type === 2 ? 110 : 150) + npc.id) * 2);
        sprite.setFlipX(npc.vx < 0).setAngle(hit ? Math.sin(time / 65) * 9 : 0);
        if (hit) {
          sprite.stop().setFrame(`${npc.type}-${age < 500 ? 3 : age < 1100 ? 4 : 7}`);
          sprite.setScale(sprite.scaleX * (1 + Math.sin(time / 80) * 0.025), sprite.scaleY * (1 - Math.sin(time / 80) * 0.025));
        } else {
          if (!sprite.anims.isPlaying || sprite.anims.currentAnim?.key !== `npc-${npc.type}`) sprite.play(`npc-${npc.type}`);
          if (npc.feeder) sprite.setTint(0xffe9a2);
          else sprite.clearTint();
        }
      });
      this.dirtPool.sync(state.npcs.filter((npc) => npc.hitBy !== null && state.timeMs - npc.hitAt < 1800), (sprite, npc) => {
        sprite.stop().setFrame("2-3").setDisplaySize(26, 19);
        sprite.x = approach(sprite.x || npc.x, npc.x, delta);
        const age = state.timeMs - npc.hitAt;
        sprite.y = npc.y - 49 + (age < 850 ? -Math.abs(Math.sin(age / 85)) * 22 : 0);
        sprite.setAngle(Math.sin(time / 65) * 9);
      });
      this.foodPool.sync(state.food.filter((food) => !food.takenBy.includes(localPlayerId)), (sprite, food) => {
        sprite.stop().setFrame(`0-${food.type}`).setDisplaySize(30, 30);
        sprite.x = approach(sprite.x || food.x, food.x, delta);
        sprite.y = food.y + Math.sin(time / 220 + food.id) * 4;
        sprite.setAngle(Math.sin(time / 450 + food.id) * 8);
      });
      this.projectilePool.sync(state.projectiles, (sprite, projectile) => {
        sprite.stop().setFrame(`2-${Math.floor(time / 80) % 3}`).setDisplaySize(26, 26);
        sprite.x = approach(sprite.x || projectile.x, projectile.x, delta);
        sprite.y = approach(sprite.y || projectile.y, projectile.y, delta);
        sprite.setAngle(time / 2 % 360);
      });
      this.obstaclePool.sync(state.obstacles, (sprite, obstacle) => {
        const prop = obstacle.type === 0 ? 0 : obstacle.type === 1 ? 1 : obstacle.type === 2 ? 2 : 5;
        sprite.stop().setFrame(`3-${prop}`).setOrigin(0.5, 1).setDisplaySize(obstacle.width + 24, obstacle.height);
        sprite.x = approach(sprite.x || obstacle.x + obstacle.width / 2, obstacle.x + obstacle.width / 2, delta);
        sprite.y = obstacle.y + obstacle.height;
      });
      for (const event of state.events) {
        if (event.id <= this.lastEventId) continue;
        this.lastEventId = event.id;
        if (event.type !== "hit" && event.type !== "eat" && event.type !== "ready") continue;
        const sprite = this.effectSprites.find((effect) => !effect.visible || !effect.anims.isPlaying);
        if (!sprite) continue;
        sprite.setPosition(event.x, event.y - 30).setVisible(true).setAlpha(event.type === "hit" ? 1 : 0.5).setDisplaySize(event.type === "hit" ? 70 : 40, event.type === "hit" ? 70 : 40).play("splat");
        sprite.once("animationcomplete", () => sprite.setVisible(false));
      }
    }

    private renderPlayers(players: PlayerState[], time: number, delta: number): void {
      for (const player of players) {
        const bird = birdById(player.birdId);
        let sprite = this.birds.get(player.id);
        let shadow = this.shadows.get(player.id);
        if (!sprite) {
          sprite = this.add.sprite(player.x, player.y, "birds", `${bird.spriteRow}-0`).setDepth(player.id === localPlayerId ? 9 : 8);
          this.birds.set(player.id, sprite);
          shadow = this.add.ellipse(player.x, GROUND_Y - 2, 36, 8, 0x19243d, 0.25).setDepth(3);
          this.shadows.set(player.id, shadow);
        }
        const size = bird.radius * 3.2;
        sprite.setDisplaySize(size, size);
        const wobble = options.reducedMotion ? 0 : Math.sin(time / 100) * 0.035;
        const squash = player.animation === "plop" ? 0.14 : player.animation === "eat" ? 0.1 : player.animation === "stunned" ? wobble * 2 : wobble;
        sprite.setScale(sprite.scaleX * (1 + squash), sprite.scaleY * (1 - squash));
        sprite.x = approach(sprite.x, player.x, delta);
        sprite.y = approach(sprite.y, player.y, delta);
        sprite.setAlpha(player.id === localPlayerId ? 1 : 0.7);
        sprite.setAngle(player.animation === "fall" ? 0 : player.animation === "stunned" ? Math.sin(time / 55) * 16 : Math.max(-15, Math.min(24, player.vy / 15)));
        if (player.animation === "flap") {
          if (sprite.texture.key !== "birds") sprite.setTexture("birds", `${bird.spriteRow}-0`);
          if (sprite.anims.currentAnim?.key !== `${bird.id}-flap` || !sprite.anims.isPlaying) sprite.play(`${bird.id}-flap`);
        } else {
          sprite.stop().setTexture("poses", `${bird.spriteRow}-${POSE_COLUMN[player.animation]}`);
        }
        if (shadow) {
          shadow.x = sprite.x;
          shadow.setScale(0.5 + player.y / GROUND_Y * 0.6);
        }
      }
      const ids = new Set(players.map((player) => player.id));
      for (const [id, sprite] of this.birds) {
        if (ids.has(id)) continue;
        sprite.destroy();
        this.birds.delete(id);
        this.shadows.get(id)?.destroy();
        this.shadows.delete(id);
      }
    }

    private renderWeather(time: number, weather: string): void {
      this.rain.clear();
      if (options.reducedMotion) return;
      const rain = weather === "rain" || weather === "spray";
      const sand = weather === "sand";
      const petals = weather === "petals" || weather === "leaves";
      if (!rain && !sand && !petals && weather !== "wind") return;
      this.rain.lineStyle(rain ? 1 : 2, rain ? 0xd4edff : sand ? 0xfbd28b : 0xf7d8e6, rain ? 0.34 : 0.5);
      const count = rain ? 40 : 20;
      for (let index = 0; index < count; index++) {
        const x = ((index * 137 - time * (rain ? 0.12 : 0.07)) % 1100 + 1100) % 1100;
        const y = (index * 67 + time * (rain ? 0.36 : 0.025)) % 460;
        this.rain.lineBetween(x, y, x - (rain ? 8 : 4), y + (rain ? 15 : 3));
      }
    }
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: host,
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    backgroundColor: "#173246",
    pixelArt: true,
    roundPixels: true,
    render: { antialias: false, pixelArt: true, roundPixels: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 4 },
    audio: { noAudio: true },
    scene: [GameScene],
  });

  return {
    setSnapshot(state, playerId) {
      latest = state;
      localPlayerId = playerId;
    },
    destroy() {
      destroyed = true;
      latest = null;
      game.destroy(true);
    },
  };
}

export const createGameRuntime = mountGame;
