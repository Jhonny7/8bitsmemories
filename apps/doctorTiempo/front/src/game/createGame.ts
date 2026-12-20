import Phaser from "phaser";
import { gameBridge } from "../services/gameBridge";
import { BootScene } from "./scenes/BootScene";
import { EraMapScene } from "./scenes/EraMapScene";
import { MenuScene } from "./scenes/MenuScene";
import { MinigameScene } from "./scenes/MinigameScene";
import { MissionScene } from "./scenes/MissionScene";
import { PreloadScene } from "./scenes/PreloadScene";
import { PrologueScene } from "./scenes/PrologueScene";
import { TestScene } from "./scenes/TestScene";
import { GameInputController } from "./input/GameInputController";

export function createGame(parent: HTMLElement): Phaser.Game {
  const inputController = new GameInputController();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: 1280,
    height: 720,
    backgroundColor: "#070c12",
    render: {
      pixelArt: true,
      roundPixels: true,
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: "arcade",
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: [BootScene, PreloadScene, MenuScene, PrologueScene, EraMapScene, MissionScene, MinigameScene, TestScene],
  });
  game.registry.set("inputController", inputController);
  const unsubscribeSave = gameBridge.on("saveUpdated", (save) => {
    game.registry.set("save", save);
  });
  game.events.once("destroy", unsubscribeSave);
  return game;
}
