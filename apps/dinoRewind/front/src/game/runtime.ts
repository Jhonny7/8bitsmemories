import Phaser from "phaser";
import i18n from "../i18n";
import { playSound, setMusicScene } from "../services/audio";
import { WORLDS, enemySpeciesForWorld, worldById } from "./catalog";
import type { GameRuntime, RuntimeOptions } from "./bridge";
import type { Difficulty, GameCommand, Mission, Point } from "./types";
import { PixelArt } from "./pixelArt";
import { pixelWordmark } from "./pixelWordmark";
import { Simulation } from "./simulation";
import { ENVIRONMENT_ATLAS_PATH } from "./environmentSprites";

let textureSequence = 0;

function asset(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`;
}

export function createGameRuntime(host: HTMLElement, options: RuntimeOptions): GameRuntime {
  class BootScene extends Phaser.Scene {
    private exiting = false;

    constructor() {
      super("BootScene");
    }

    create(): void {
      this.exiting = false;
      this.cameras.main.setBackgroundColor("#050923");
      const stage = this.add.container(0, 0).setScale(480 / 1280);
      const colors = [0xffd251, 0xf84a77, 0x69e9ff, 0x7e68ef];
      for (let index = 0; index < 64; index++) {
        const x = 272 + index % 16 * 48;
        const y = 252 + Math.floor(index / 16) * 48;
        const tile = this.add.rectangle(x, y - 500 - index % 7 * 40, 30, 30, colors[index % 4], 0.55);
        stage.add(tile);
        this.tweens.add({ targets: tile, y, alpha: 0.12, delay: index * 9, duration: options.reducedMotion ? 1 : 700, ease: "Back.easeOut" });
      }
      const logo = pixelWordmark(this, i18n.t("intro.studio"), 640, 340, 10).setAlpha(0).setScale(0.7);
      const presents = this.add.text(640, 500, i18n.t("intro.presents"), { fontFamily: "monospace", fontSize: "24px", color: "#98cfff" }).setOrigin(0.5).setAlpha(0);
      stage.add([logo, presents]);
      this.tweens.add({ targets: logo, alpha: 1, scale: 1, duration: options.reducedMotion ? 1 : 700, delay: 350, ease: "Back.easeOut" });
      this.tweens.add({ targets: presents, alpha: 1, duration: 350, delay: 1000 });
      const finish = () => {
        if (this.exiting) return;
        this.exiting = true;
        this.cameras.main.fadeOut(280, 5, 9, 35);
        this.cameras.main.once("camerafadeoutcomplete", () => {
          this.scene.start("TitleScene");
          options.onBootComplete();
        });
      };
      this.time.delayedCall(2500, finish);
      this.input.once("pointerdown", finish);
      this.input.keyboard?.once("keydown", finish);
      options.onReady?.();
    }
  }

  class TitleScene extends Phaser.Scene {
    private stars: Phaser.GameObjects.Rectangle[] = [];

    constructor() {
      super("TitleScene");
    }

    preload(): void {
      if (!this.textures.exists("title-meadow")) this.load.image("title-meadow", asset("art/title-meadow.png"));
    }

    create(): void {
      this.stars = [];
      this.cameras.main.setBackgroundColor("#0a3447");
      if (this.textures.exists("title-meadow")) {
        const image = this.add.image(240, 135, "title-meadow").setDisplaySize(490, 276);
        if (!options.reducedMotion) this.tweens.add({ targets: image, x: 238, y: 133, duration: 12000, yoyo: true, repeat: -1 });
      }
      this.add.rectangle(240, 67, 480, 134, 0x061d32, 0.17);
      for (let i = 0; i < 30; i++) {
        const spark = this.add.rectangle(365 + i * 17 % 120, 10 + i * 7 % 70, i % 3 ? 1 : 2, 1, i % 2 ? 0xffdb8c : 0xec8b4e, 0.7);
        this.stars.push(spark);
        if (!options.reducedMotion) this.tweens.add({ targets: spark, x: spark.x - 80, y: spark.y + 35, alpha: 0, duration: 3500 + i * 89, repeat: -1, delay: i * 83 });
      }
      this.cameras.main.fadeIn(300);
      setMusicScene("menu");
    }
  }

  class LandscapeScene extends Phaser.Scene {
    constructor() {
      super("LandscapeScene");
    }

    preload(): void {
      if (!this.textures.exists("world-backgrounds")) this.load.image("world-backgrounds", asset("art/world-backgrounds.png"));
      if (!this.textures.exists("creature-atlas")) this.load.image("creature-atlas", asset("art/creature-atlas.png"));
    }

    create(data: { world?: number }): void {
      const world = Math.max(1, Math.min(16, data.world ?? 1));
      this.cameras.main.setBackgroundColor(WORLDS[world - 1].palette.sky);
      const texture = this.textures.get("world-backgrounds");
      if (texture.key !== "__MISSING") {
        const source = texture.getSourceImage() as HTMLImageElement;
        const w = source.width / 4;
        const h = source.height / 4;
        const frameName = `world-${world}`;
        if (!texture.has(frameName)) texture.add(frameName, 0, (world - 1) % 4 * w, Math.floor((world - 1) / 4) * h, w, h);
        this.add.image(240, 135, "world-backgrounds", frameName).setDisplaySize(480, 270);
      }
      this.add.rectangle(240, 135, 480, 270, 0x061827, 0.6);
      setMusicScene("menu", world);
    }
  }

  class MissionScene extends Phaser.Scene {
    simulation: Simulation | null = null;
    paused = false;
    private painter: PixelArt | null = null;
    private texture: Phaser.Textures.CanvasTexture | null = null;
    private textureKey = "";
    private hudTime = 0;
    private settled = false;
    private enemyWorldKey = "";
    private enemySheetKeys = new Map<string, string>();

    constructor() {
      super("MissionScene");
    }

    init(data: { mission: Mission }): void {
      this.enemyWorldKey = data.mission.worldKey;
      this.enemySheetKeys = new Map(
        enemySpeciesForWorld(data.mission.world).map((species) => [species, `enemy-sheet-${data.mission.worldKey}-${species}`]),
      );
    }

    preload(): void {
      if (!this.textures.exists("environment-atlas")) this.load.image("environment-atlas", asset(ENVIRONMENT_ATLAS_PATH));
      if (!this.textures.exists("world-backgrounds")) this.load.image("world-backgrounds", asset("art/world-backgrounds.png"));
      if (!this.textures.exists("chrono-player")) this.load.image("chrono-player", asset("art/dino-frames.png"));
      if (!this.textures.exists("creature-atlas")) this.load.image("creature-atlas", asset("art/creature-atlas.png"));
      for (const [species, key] of this.enemySheetKeys) {
        if (!this.textures.exists(key)) this.load.image(key, asset(`assets/enemies/${this.enemyWorldKey}/${species}.png`));
      }
    }

    create(data: { mission: Mission; difficulty: Difficulty; globalRemaining?: number }): void {
      this.simulation = new Simulation(data.mission, data.difficulty, data.globalRemaining);
      this.paused = false;
      this.settled = false;
      this.hudTime = 0;
      this.textureKey = `mission-surface-${++textureSequence}`;
      this.texture = this.textures.createCanvas(this.textureKey, 480, 270);
      if (!this.texture) throw new Error("CANVAS_TEXTURE_UNAVAILABLE");
      this.painter = new PixelArt(this.texture.getCanvas());
      if (this.textures.exists("environment-atlas")) this.painter.setEnvironment(this.textures.get("environment-atlas").getSourceImage() as HTMLImageElement);
      if (this.textures.exists("world-backgrounds")) this.painter.setBackground(this.textures.get("world-backgrounds").getSourceImage() as HTMLImageElement);
      const enemySheets = new Map<string, HTMLImageElement>();
      for (const [species, key] of this.enemySheetKeys) {
        if (this.textures.exists(key)) enemySheets.set(species, this.textures.get(key).getSourceImage() as HTMLImageElement);
      }
      this.painter.setSprites(
        this.textures.exists("chrono-player") ? this.textures.get("chrono-player").getSourceImage() as HTMLImageElement : null,
        this.textures.exists("creature-atlas") ? this.textures.get("creature-atlas").getSourceImage() as HTMLImageElement : null,
        enemySheets,
      );
      this.add.image(0, 0, this.textureKey).setOrigin(0);
      this.draw();
      options.onSnapshot(this.simulation.snapshot());
      setMusicScene("mission", data.mission.world);
      this.events.once("shutdown", () => {
        this.simulation?.clearInput();
        this.simulation = null;
        this.painter = null;
        this.texture = null;
        this.textures.remove(this.textureKey);
      });
    }

    update(_time: number, delta: number): void {
      const simulation = this.simulation;
      if (!simulation || this.paused || this.settled) return;
      const bossWasActive = simulation.boss?.active;
      simulation.advance(delta / 1000);
      if (!bossWasActive && simulation.boss?.active && options.onBossEncounter) {
        this.paused = true;
        options.onBossEncounter(simulation.mission.world);
      }
      simulation.drainSounds().forEach(playSound);
      if (simulation.drainDamageEvents() > 0) options.onPlayerHurt?.();
      setMusicScene("mission", simulation.mission.world, Boolean(simulation.boss?.active && simulation.boss.health > 0));
      this.draw();
      this.hudTime += delta;
      if (this.hudTime >= 80 || simulation.phase !== "playing") {
        this.hudTime = 0;
        options.onSnapshot(simulation.snapshot());
      }
      if (simulation.phase !== "playing" && !this.settled) {
        this.settled = true;
        setMusicScene("silent");
        options.onResult(simulation.result());
      }
    }

    private draw(): void {
      if (!this.simulation || !this.painter || !this.texture) return;
      const world = worldById(this.simulation.mission.world);
      if (!world) return;
      this.painter.draw(this.simulation.mission, world, this.simulation.snapshot(), options.reducedMotion);
      this.texture.refresh();
    }

    resumeFromCheckpoint(): boolean {
      if (!this.simulation?.resumeCheckpoint()) return false;
      this.settled = false;
      this.paused = false;
      options.onSnapshot(this.simulation.snapshot());
      return true;
    }
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: host,
    width: 480,
    height: 270,
    backgroundColor: "#061827",
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    transparent: false,
    render: { antialias: false, pixelArt: true, roundPixels: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 4 },
    scene: [BootScene, TitleScene, LandscapeScene, MissionScene],
    audio: { noAudio: true },
  });

  function stopOtherScenes(target: string): void {
    for (const key of ["BootScene", "TitleScene", "LandscapeScene", "MissionScene"]) {
      if (key !== target && game.scene.isActive(key)) game.scene.stop(key);
    }
  }

  return {
    title() {
      stopOtherScenes("TitleScene");
      if (!game.scene.isActive("TitleScene")) game.scene.start("TitleScene");
    },
    menu(world = 1) {
      stopOtherScenes("LandscapeScene");
      game.scene.start("LandscapeScene", { world });
    },
    start(mission, difficulty, globalRemaining) {
      stopOtherScenes("MissionScene");
      if (game.scene.isActive("MissionScene")) game.scene.stop("MissionScene");
      game.scene.start("MissionScene", { mission, difficulty, globalRemaining });
    },
    command(command: GameCommand) {
      const scene = game.scene.getScene("MissionScene") as MissionScene | null;
      if (scene && !scene.paused) scene.simulation?.command(command);
    },
    pause(paused) {
      const scene = game.scene.getScene("MissionScene") as MissionScene | null;
      if (!scene) return;
      scene.paused = paused;
      scene.simulation?.clearInput();
      if (scene.simulation) options.onSnapshot(scene.simulation.snapshot());
      setMusicScene(paused ? "silent" : "mission", scene.simulation?.mission.world);
    },
    resumeCheckpoint() {
      const scene = game.scene.getScene("MissionScene") as MissionScene | null;
      return scene?.resumeFromCheckpoint() ?? false;
    },
    addCheckpointAtPlayer() {
      const scene = game.scene.getScene("MissionScene") as MissionScene | null;
      const point = scene?.simulation?.addCheckpointAtPlayer() ?? null;
      if (point && scene?.simulation) options.onSnapshot(scene.simulation.snapshot());
      return point;
    },
    jumpToNextCheckpoint() {
      const scene = game.scene.getScene("MissionScene") as MissionScene | null;
      const jumped = scene?.simulation?.jumpToNextCheckpoint() ?? false;
      if (jumped && scene?.simulation) options.onSnapshot(scene.simulation.snapshot());
      return jumped;
    },
    destroy() {
      setMusicScene("silent");
      game.destroy(true);
    },
  };
}
