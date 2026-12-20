import Phaser from "phaser";
import { SceneKeys } from "../systems/sceneKeys";

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.boot);
  }

  create(): void {
    this.cameras.main.setBackgroundColor("#070c12");
    this.scene.start(SceneKeys.preload);
  }
}
