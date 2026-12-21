import type { GameAction } from "../../models/game";

type ActionListener = (action: GameAction, active: boolean) => void;

export class GameInputController {
  private active = new Set<GameAction>();
  private listeners = new Set<ActionListener>();
  private lastAxisX = 0;
  private lastAxisY = 0;

  press(action: GameAction): void {
    if (this.active.has(action)) return;
    this.active.add(action);
    this.notify(action, true);
  }

  release(action: GameAction): void {
    if (!this.active.has(action)) return;
    this.active.delete(action);
    this.notify(action, false);
  }

  releaseAll(): void {
    for (const action of [...this.active]) {
      this.release(action);
    }
  }

  isDown(action: GameAction): boolean {
    return this.active.has(action);
  }

  onAction(listener: ActionListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getDirection(): { x: number; y: number } {
    const x = (this.isDown("right") ? 1 : 0) - (this.isDown("left") ? 1 : 0);
    const y = (this.isDown("down") ? 1 : 0) - (this.isDown("up") ? 1 : 0);
    if (x !== this.lastAxisX || y !== this.lastAxisY) {
      this.lastAxisX = x;
      this.lastAxisY = y;
    }
    return { x, y };
  }

  private notify(action: GameAction, active: boolean): void {
    for (const listener of this.listeners) {
      listener(action, active);
    }
  }
}
