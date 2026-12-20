import type { ClosureNotice, ErrandOffer, SaveState } from "../models/game";

export interface GameBridgeEvents {
  openSettings: undefined;
  openAlbum: undefined;
  openClosure: ClosureNotice;
  openErrand: ErrandOffer;
  overlayClosed: undefined;
  localeChanged: string;
  saveUpdated: SaveState;
  gameReady: undefined;
}

type Listener<T> = (payload: T) => void;

class GameBridge {
  private listeners = new Map<keyof GameBridgeEvents, Set<Listener<never>>>();

  on<K extends keyof GameBridgeEvents>(event: K, listener: Listener<GameBridgeEvents[K]>): () => void {
    const existing = this.listeners.get(event) ?? new Set<Listener<never>>();
    existing.add(listener as Listener<never>);
    this.listeners.set(event, existing);
    return () => {
      existing.delete(listener as Listener<never>);
      if (existing.size === 0) this.listeners.delete(event);
    };
  }

  emit<K extends keyof GameBridgeEvents>(
    event: K,
    ...args: GameBridgeEvents[K] extends undefined ? [] : [GameBridgeEvents[K]]
  ): void {
    const listeners = this.listeners.get(event);
    if (!listeners) return;
    const payload = args[0] as GameBridgeEvents[K];
    for (const listener of listeners) {
      (listener as Listener<GameBridgeEvents[K]>)(payload);
    }
  }
}

export const gameBridge = new GameBridge();
