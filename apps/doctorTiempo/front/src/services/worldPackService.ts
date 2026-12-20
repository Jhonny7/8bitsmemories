import { worldPackVersion } from "../data/worlds";
import type { SaveState } from "../models/game";

export interface WorldPackStatus {
  worldId: number;
  version: number;
  ready: boolean;
}

export function verifyWorldPack(worldId: number, save: SaveState): WorldPackStatus {
  const key = String(worldId);
  const storedVersion = save.packVersions[key];
  return {
    worldId,
    version: worldPackVersion,
    ready: storedVersion === undefined || storedVersion === worldPackVersion,
  };
}

export function registerWorldPack(save: SaveState, worldId: number): SaveState {
  return {
    ...save,
    packVersions: {
      ...save.packVersions,
      [String(worldId)]: worldPackVersion,
    },
  };
}
