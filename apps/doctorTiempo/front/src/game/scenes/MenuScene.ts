import Phaser from "phaser";
import i18n from "../../i18n";
import { getWorld } from "../../data/worlds";
import type { SaveState } from "../../models/game";
import { gameBridge } from "../../services/gameBridge";
import { hapticImpact } from "../../services/hapticsService";
import { applyDocumentLocale } from "../../services/locale";
import { createDefaultSave, saveState } from "../../services/saveService";
import { playSfx } from "../systems/audio";
import { SceneKeys } from "../systems/sceneKeys";
import { addButton, addFog, addText, addPanel } from "../systems/ui";

export class MenuScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.menu);
  }

  create(): void {
    const save = this.registry.get("save") as SaveState;
    this.cameras.main.setBackgroundColor("#070c12");
    this.add.image(0, 0, getWorld(1).backgroundKey).setOrigin(0, 0).setDisplaySize(1280, 720).setAlpha(0.75);
    this.add.rectangle(0, 0, 1280, 720, 0x05090e, 0.55).setOrigin(0, 0);
    addFog(this, 0.28);

    addText(this, 640, 120, i18n.t("app.title"), 54, "#f0e6d2", 0.5).setOrigin(0.5);
    addText(this, 640, 190, i18n.t("app.subtitle"), 20, "#9fb4bb", 0.5).setOrigin(0.5);

    addPanel(this, 400, 250, 480, 410, 0x0a131b, 0.88);

    addButton(this, 640, 310, 360, 54, i18n.t("menu.newGame"), () => {
      void this.startNewGame();
    });

    addButton(
      this,
      640,
      378,
      360,
      54,
      i18n.t("menu.continue"),
      () => {
        playSfx(this, "sfx-click");
        this.scene.start(SceneKeys.eraMap);
      },
      { enabled: save.prologueCompleted },
    );

    addButton(this, 640, 446, 360, 54, i18n.t("menu.test"), () => {
      playSfx(this, "sfx-click");
      this.scene.start(SceneKeys.test);
    });

    if (!save.prologueCompleted) {
      addText(this, 640, 486, i18n.t("menu.continueLocked"), 13, "#8ea2a9", 0.5).setOrigin(0.5);
    }

    addButton(this, 540, 580, 160, 48, i18n.t("menu.settings"), () => {
      playSfx(this, "sfx-click");
      gameBridge.emit("openSettings");
    });

    addButton(this, 740, 580, 160, 48, i18n.t("menu.album"), () => {
      playSfx(this, "sfx-click");
      gameBridge.emit("openAlbum");
    });

    const unsubscribe = gameBridge.on("localeChanged", () => {
      applyDocumentLocale(i18n.language as SaveState["locale"]);
      this.scene.restart();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe);
  }

  private async startNewGame(): Promise<void> {
    playSfx(this, "sfx-confirm");
    void hapticImpact("medium");
    const currentSave = this.registry.get("save") as SaveState;
    const fresh: SaveState = {
      ...createDefaultSave(currentSave.locale),
      hapticsMode: currentSave.hapticsMode,
      fontScale: currentSave.fontScale,
    };
    await saveState(fresh);
    this.registry.set("save", fresh);
    gameBridge.emit("saveUpdated", fresh);
    this.scene.start(SceneKeys.prologue);
  }
}
