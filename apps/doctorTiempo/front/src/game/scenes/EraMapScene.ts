import Phaser from "phaser";
import i18n from "../../i18n";
import {
  getWorld,
  getWorldArtifacts,
  isMissionUnlocked,
  isWorldUnlocked,
  missionKey,
  worlds,
} from "../../data/worlds";
import type { SaveState } from "../../models/game";
import { gameBridge } from "../../services/gameBridge";
import { hapticImpact } from "../../services/hapticsService";
import { saveState } from "../../services/saveService";
import { registerWorldPack, verifyWorldPack } from "../../services/worldPackService";
import { playSfx } from "../systems/audio";
import { SceneKeys } from "../systems/sceneKeys";
import { addButton, addFog, addPanel, addText } from "../systems/ui";

export class EraMapScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.eraMap);
  }

  create(): void {
    const save = this.registry.get("save") as SaveState;
    this.cameras.main.setBackgroundColor("#070c12");
    this.add.image(0, 0, getWorld(save.activeWorld).backgroundKey).setOrigin(0, 0).setDisplaySize(1280, 720).setAlpha(0.35);
    this.add.rectangle(0, 0, 1280, 720, 0x05090e, 0.72).setOrigin(0, 0);
    addFog(this, 0.22);

    addText(this, 48, 32, i18n.t("map.title"), 34, "#f0e6d2");
    addText(this, 48, 76, i18n.t("map.subtitle"), 16, "#8ea2a9");

    addButton(this, 1050, 48, 150, 44, i18n.t("map.settings"), () => {
      playSfx(this, "sfx-click");
      gameBridge.emit("openSettings");
    }, { fontSize: 14 });

    addButton(this, 1210, 48, 110, 44, i18n.t("map.album"), () => {
      playSfx(this, "sfx-click");
      gameBridge.emit("openAlbum");
    }, { fontSize: 14 });

    const cardWidth = 228;
    const gap = 14;
    const startX = 38;
    const cardY = 130;
    const cardHeight = 540;

    worlds.forEach((world, index) => {
      const x = startX + index * (cardWidth + gap);
      const unlocked = isWorldUnlocked(save.completedMissions, world.id);
      const recovered = getWorldArtifacts(world.id)
        .filter((artifact) => save.artifactsState[artifact.id] === "recovered").length;
      const closed = save.closedWorlds.includes(world.id);

      addPanel(this, x, cardY, cardWidth, cardHeight, unlocked ? 0x0b1620 : 0x080d12, unlocked ? 0.92 : 0.72);
      this.add.rectangle(x, cardY, cardWidth, 5, Phaser.Display.Color.HexStringToColor(world.accent).color).setOrigin(0, 0);

      addText(this, x + 16, cardY + 18, world.year, 14, world.accent);
      addText(this, x + 16, cardY + 40, i18n.t(world.nameKey), 20, unlocked ? "#eef2ea" : "#66757b", 0);
      addText(
        this,
        x + 16,
        cardY + 74,
        i18n.t("map.artifacts", { count: recovered }),
        13,
        recovered === 3 ? "#8fd0a8" : "#9fb4bb",
      );
      addText(this, x + 16, cardY + 96, i18n.t(closed ? "map.closed" : "map.open"), 12, closed ? "#e8a33d" : "#7f959d");

      world.missions.forEach((mission, missionIndex) => {
        const missionY = cardY + 146 + missionIndex * 82;
        const completed = save.completedMissions.includes(missionKey(world.id, mission.number));
        const missionUnlocked = unlocked && isMissionUnlocked(save.completedMissions, world.id, mission.number);
        const label = completed
          ? `${i18n.t("mission.label", { number: mission.number })} · ${i18n.t("mission.completed")}`
          : missionUnlocked
            ? i18n.t("mission.label", { number: mission.number })
            : i18n.t("mission.locked");

        addButton(
          this,
          x + cardWidth / 2,
          missionY,
          cardWidth - 28,
          58,
          label,
          () => {
            void this.enterMission(world.id, mission.number);
          },
          {
            fontSize: 13,
            enabled: missionUnlocked,
            color: completed ? 0x17382d : missionUnlocked ? 0x142430 : 0x0d141a,
          },
        );
      });
    });

    addButton(this, 120, 700, 180, 38, i18n.t("common.back"), () => {
      playSfx(this, "sfx-click");
      this.scene.start(SceneKeys.menu);
    }, { fontSize: 14 });

    const unsubscribe = gameBridge.on("localeChanged", () => {
      this.scene.restart();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe);
  }

  private async enterMission(worldId: number, missionNumber: number): Promise<void> {
    playSfx(this, "sfx-confirm");
    void hapticImpact("medium");
    let save = this.registry.get("save") as SaveState;
    const status = verifyWorldPack(worldId, save);
    if (!status.ready) {
      playSfx(this, "sfx-alarm");
      return;
    }
    save = registerWorldPack(save, worldId);
    save = { ...save, activeWorld: worldId, activeMission: missionNumber };
    await saveState(save);
    this.registry.set("save", save);
    gameBridge.emit("saveUpdated", save);
    this.scene.start(SceneKeys.mission, { worldId, missionNumber });
  }
}
