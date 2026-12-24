import type Phaser from "phaser";

export class SpritePool {
  private readonly active = new Map<number, Phaser.GameObjects.Sprite>();
  private readonly spare: Phaser.GameObjects.Sprite[] = [];

  constructor(private readonly scene: Phaser.Scene, private readonly texture: string, private readonly depth: number) {}

  sync<T extends { id: number }>(items: readonly T[], paint: (sprite: Phaser.GameObjects.Sprite, item: T) => void): void {
    const alive = new Set(items.map((item) => item.id));
    for (const [id, sprite] of this.active) {
      if (alive.has(id)) continue;
      sprite.stop();
      sprite.setActive(false).setVisible(false);
      this.active.delete(id);
      this.spare.push(sprite);
    }
    for (const item of items) {
      let sprite = this.active.get(item.id);
      if (!sprite) {
        sprite = this.spare.pop() ?? this.scene.add.sprite(0, 0, this.texture);
        sprite.setPosition(0, 0);
        sprite.setActive(true).setVisible(true).setDepth(this.depth).setAlpha(1).setAngle(0).setFlipX(false);
        this.active.set(item.id, sprite);
      }
      paint(sprite, item);
    }
  }
}
