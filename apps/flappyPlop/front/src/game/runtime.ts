import Phaser from "phaser";
import { birdById, GROUND_Y, scenarioById, WORLD_HEIGHT, WORLD_WIDTH } from "../../../shared";
import type { BirdAnimation, MatchSnapshot, PlayerState } from "../../../shared";
import { registerAnimations } from "./animation";
import { characterGeometry, characterTexture } from "./characterFrames";
import type { CharacterSheet } from "./characterFrames";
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
    private trees: Phaser.GameObjects.Image[] = [];
    private rain!: Phaser.GameObjects.Graphics;
    private aimGuides!: Phaser.GameObjects.Graphics;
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
      for (const key of ["birds", "poses", "npcs", "pedestrians", "feeding-women", "trees", "effects", "worlds"]) this.load.image(key, asset(key));
      this.load.on("loaderror", () => options.onError?.("ASSET_LOAD_FAILED"));
    }

    create(): void {
      if (destroyed) return;
      const missing = ["birds", "poses", "npcs", "pedestrians", "feeding-women", "trees", "effects", "worlds"].some((key) => !this.textures.exists(key));
      if (missing) {
        options.onError?.("ASSET_LOAD_FAILED");
        return;
      }
      registerAnimations(this);
      this.background = this.add.image(0, 0, "worlds", "0-0").setOrigin(0).setDisplaySize(WORLD_WIDTH, WORLD_HEIGHT).setDepth(0);
      this.backgroundRepeat = this.add.image(0, 0, "worlds", "0-0").setVisible(false);
      this.trees.push(this.add.image(-12, GROUND_Y + 4, "trees", "0-0").setOrigin(0.5, 1).setDisplaySize(230, 440).setDepth(11));
      this.trees.push(this.add.image(WORLD_WIDTH + 12, GROUND_Y + 4, "trees", "0-0").setOrigin(0.5, 1).setDisplaySize(230, 440).setFlipX(true).setDepth(11));
      for (let index = 0; index < 5; index++) {
        this.cloudSprites.push(this.add.image(index * 230, 86 + index % 3 * 26, "effects", "3-7").setDisplaySize(102, 44).setAlpha(0.55).setDepth(1));
      }
      for (let index = 0; index < 5; index++) {
        this.decorations.push(this.add.image(index * 260, GROUND_Y + 19, "effects", "3-3").setOrigin(0.5, 1).setDisplaySize(94, 65).setDepth(7));
      }
      this.npcPool = new SpritePool(this, characterTexture("npcs"), 4);
      this.foodPool = new SpritePool(this, "effects", 8);
      this.projectilePool = new SpritePool(this, "effects", 8);
      this.obstaclePool = new SpritePool(this, "effects", 7);
      this.dirtPool = new SpritePool(this, "effects", 6);
      for (let index = 0; index < 18; index++) this.effectSprites.push(this.add.sprite(0, 0, "effects").setVisible(false).setDepth(10));
      this.rain = this.add.graphics().setDepth(12);
      this.aimGuides = this.add.graphics().setDepth(8.5).setAlpha(0.32);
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
        const tree = [0, 1, 2, 3, 4, 1, 6, 5, 7, 1][scenario.spriteIndex];
        for (const sprite of this.trees) sprite.setFrame(`${Math.floor(tree / 4)}-${tree % 4}`);
        this.lastScenario = scenario.id;
      }
      this.background.x = 0;
      for (let index = 0; index < this.cloudSprites.length; index++) {
        const cloud = this.cloudSprites[index];
        cloud.x = index * 230;
        cloud.setVisible(scenario.weather !== "rain" && scenario.weather !== "neon");
      }
      for (let index = 0; index < this.decorations.length; index++) {
        const decoration = this.decorations[index];
        decoration.x = 80 + index * 200;
        const prop = scenario.weather === "fountain" ? 4 : scenario.weather === "lanterns" ? 5 : scenario.weather === "rain" ? 0 : 1;
        decoration.setFrame(`3-${prop}`).setAlpha(1);
        decoration.y = GROUND_Y + 19;
      }
      this.renderWeather(time, scenario.weather);
      this.renderAimGuides(state.players, state.projectiles);
      this.renderPlayers(state.players, time, delta);
      this.npcPool.sync(state.npcs, (sprite, npc) => {
        const age = state.timeMs - npc.hitAt;
        const hit = npc.hitBy !== null || npc.feeder && age >= 0 && age < 1100;
        sprite.clearTint();
        const sheet: CharacterSheet = npc.feeder ? "feeding-women" : npc.type < 3 ? "npcs" : "pedestrians";
        const texture = characterTexture(sheet);
        const geometry = characterGeometry[sheet];
        const row = npc.feeder ? scenario.spriteIndex : npc.type < 3 ? npc.type : npc.type - 3;
        if (sprite.texture.key !== texture) sprite.stop().setTexture(texture, `${row}-0`);
        const height = npc.feeder ? 64 : [2, 10].includes(npc.type) ? 64 : 72;
        sprite.setOrigin(geometry.originX / geometry.cellWidth, geometry.originY / geometry.cellHeight);
        sprite.setScale(height / geometry.metrics[row].referenceHeight);
        sprite.setDepth(npc.feeder ? 3.5 : 4 + (npc.y + 24 - GROUND_Y) / 100);
        sprite.x = approach(sprite.x || npc.x, npc.x, delta);
        sprite.y = npc.y + (npc.feeder ? 30 : 24) + (hit && age < 850 ? -Math.abs(Math.sin(age / 85)) * 16 : 0);
        sprite.setFlipX(npc.feeder ? npc.x > WORLD_WIDTH / 2 : npc.vx < 0).setAngle(hit ? Math.sin(time / 65) * 8 : 0);
        if (hit) {
          sprite.stop().setFrame(`${row}-${age < 500 ? 3 : age < 1100 ? 4 : 7}`);
          sprite.setScale(sprite.scaleX * (1 + Math.sin(time / 80) * 0.025), sprite.scaleY * (1 - Math.sin(time / 80) * 0.025));
        } else {
          if (npc.feeder) {
            const phase = Math.max(0, state.timeMs) % 3000;
            const release = state.timeMs >= 3000 && phase < 450;
            const frame = release ? Math.min(7, 5 + Math.floor(phase / 150)) : phase >= 2400 ? Math.min(4, 1 + Math.floor((phase - 2400) / 150)) : 0;
            sprite.stop().setFrame(`${row}-${frame}`);
          } else {
            const animation = npc.type < 3 ? `npc-${row}` : `pedestrian-${row}`;
            if (!sprite.anims.isPlaying || sprite.anims.currentAnim?.key !== animation) sprite.play(animation);
          }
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
        sprite.stop().setFrame(`0-${food.type}`).setDisplaySize(24, 18).setTint(0xffe47d);
        sprite.x = approach(sprite.x || food.x, food.x, delta);
        sprite.y = food.y;
        sprite.setAngle(0).setAlpha(food.grounded ? 1 : 0.92);
      });
      this.projectilePool.sync(state.projectiles, (sprite, projectile) => {
        sprite.stop().setFrame("2-1").setDisplaySize(28, 34).setTint(0xffd96b).setAlpha(1);
        sprite.x = projectile.x;
        sprite.y = approach(sprite.y || projectile.y, projectile.y, delta);
        sprite.setAngle(0);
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
          sprite = this.add.sprite(player.x, player.y, characterTexture("birds"), `${bird.spriteRow}-0`).setDepth(player.id === localPlayerId ? 10 : 9);
          this.birds.set(player.id, sprite);
          shadow = this.add.ellipse(player.x, GROUND_Y - 2, 36, 8, 0x19243d, 0.25).setDepth(3);
          this.shadows.set(player.id, shadow);
        }
        const sheet = player.animation === "flap" ? "birds" : "poses";
        const texture = characterTexture(sheet);
        const geometry = characterGeometry[sheet];
        if (player.animation === "flap") {
          if (sprite.texture.key !== texture) sprite.setTexture(texture, `${bird.spriteRow}-0`);
          if (sprite.anims.currentAnim?.key !== `${bird.id}-flap` || !sprite.anims.isPlaying) sprite.play(`${bird.id}-flap`);
        } else {
          sprite.stop().setTexture(texture, `${bird.spriteRow}-${POSE_COLUMN[player.animation]}`);
        }
        sprite.setOrigin(geometry.originX / geometry.cellWidth, geometry.originY / geometry.cellHeight);
        sprite.setScale(bird.radius * 3.2 / characterGeometry.birds.metrics[bird.spriteRow].referenceHeight);
        sprite.setFlipX(player.facing < 0);
        const wobble = options.reducedMotion ? 0 : Math.sin(time / 100) * 0.035;
        const squash = player.animation === "plop" ? 0.14 : player.animation === "eat" ? 0.1 : player.animation === "stunned" ? wobble * 2 : wobble;
        sprite.setScale(sprite.scaleX * (1 + squash), sprite.scaleY * (1 - squash));
        sprite.x = approach(sprite.x, player.x, delta);
        sprite.y = approach(sprite.y, player.y + (player.animation === "eat" ? 4 : 0), delta);
        sprite.setAlpha(player.id === localPlayerId ? 1 : 0.7);
        sprite.setAngle(player.animation === "eat" ? player.facing * 28 : player.animation === "stunned" ? Math.sin(time / 55) * 16 : player.facing * Math.max(-12, Math.min(16, player.vy / 25)));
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

    private renderAimGuides(players: PlayerState[], projectiles: MatchSnapshot["projectiles"]): void {
      this.aimGuides.clear();
      const targets = projectiles.map((projectile) => ({ x: projectile.x, startY: projectile.y }));
      for (const player of players) {
        if (player.energy < 100 || player.animation === "stunned") continue;
        const bird = birdById(player.birdId);
        targets.push({ x: player.x - player.facing * bird.radius * 0.7, startY: player.y + bird.radius * 0.4 });
      }
      for (const target of targets) {
        const x = Phaser.Math.Clamp(target.x, 12, WORLD_WIDTH - 12);
        const startY = Phaser.Math.Clamp(target.startY, 12, GROUND_Y - 10);
        this.aimGuides.lineStyle(2, 0xffefbd, 0.78);
        for (let y = startY + 12; y < GROUND_Y - 18; y += 13) {
          this.aimGuides.lineBetween(x, y, x, Math.min(y + 5, GROUND_Y - 16));
        }
        this.aimGuides.lineStyle(2, 0xffefbd, 0.92);
        this.aimGuides.strokeCircle(x, GROUND_Y - 11, 9);
        this.aimGuides.fillStyle(0xffefbd, 0.8);
        this.aimGuides.fillCircle(x, GROUND_Y - 11, 2);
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
