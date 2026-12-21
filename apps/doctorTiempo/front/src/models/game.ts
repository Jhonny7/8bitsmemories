export const supportedLocales = ["es", "en", "pt", "fr", "de", "it", "ja", "zh", "hi"] as const;

export type Locale = (typeof supportedLocales)[number];
export type HapticsMode = "off" | "low" | "normal";
export type FontScale = "small" | "medium" | "large";
export type ArtifactState = "undiscovered" | "tracked" | "quest_active" | "recovered";
export type MinigameId = "waves" | "ring" | "relay" | "phase" | "blind";
export type NpcRole = "courier" | "operator" | "technician" | "radioOperator" | "liaison";
export type GameAction = "up" | "down" | "left" | "right" | "interact" | "focus" | "run" | "pause";
export type FocusBand = "green" | "amber" | "red";

export interface ArtifactDefinition {
  id: string;
  worldId: number;
  missionNumber: number;
  nameKey: string;
  minigameId: MinigameId;
  textureKey: string;
}

export interface MissionDefinition {
  id: string;
  worldId: number;
  number: number;
  hasArtifact: boolean;
  artifactId?: string;
  npcRole: NpcRole;
  actCount: number;
}

export interface WorldDefinition {
  id: number;
  year: string;
  nameKey: string;
  backgroundKey: string;
  accent: string;
  npcRole: NpcRole;
  closureKey: string;
  missions: MissionDefinition[];
  artifacts: ArtifactDefinition[];
}

export interface SaveState {
  version: 1;
  prologueCompleted: boolean;
  activeWorld: number;
  activeMission: number;
  checkpoints: Record<string, number>;
  artifactsState: Record<string, ArtifactState>;
  anomalyAlbumEntries: string[];
  completedMissions: string[];
  closedWorlds: number[];
  packVersions: Record<string, number>;
  hapticsMode: HapticsMode;
  locale: Locale;
  fontScale: FontScale;
}

export interface ErrandOffer {
  worldId: number;
  missionNumber: number;
  artifactId: string;
  npcRole: NpcRole;
  onDecision: (accepted: boolean) => void;
}

export interface ClosureNotice {
  worldId: number;
}

export interface MinigameLaunchData {
  minigameId: MinigameId;
  artifactId: string;
  onComplete: (success: boolean) => void;
}

export const focusBandRadius: Record<FocusBand, number> = {
  red: 170,
  amber: 420,
  green: 760,
};
