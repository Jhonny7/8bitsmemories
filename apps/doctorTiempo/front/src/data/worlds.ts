import type { ArtifactDefinition, MinigameId, MissionDefinition, NpcRole, WorldDefinition } from "../models/game";

const worldNpcRoles: Record<number, NpcRole> = {
  1: "courier",
  2: "operator",
  3: "technician",
  4: "radioOperator",
  5: "liaison",
};

const artifactMinigames: Record<string, MinigameId> = {
  w1_shift_clock: "waves",
  w1_radio_battery: "ring",
  w1_barrier_key: "relay",
  w2_archive_seal: "phase",
  w2_server_fan: "blind",
  w2_tape_reel: "waves",
  w3_tower_relay: "ring",
  w3_core_lens: "relay",
  w3_signal_tape: "phase",
  w4_ruin_compass: "blind",
  w4_field_lamp: "waves",
  w4_cipher_wheel: "ring",
  w5_trench_horn: "relay",
  w5_wire_cutter: "phase",
  w5_ledger_stamp: "blind",
};

const artifactIdsByWorld: Record<number, string[]> = {
  1: ["w1_shift_clock", "w1_radio_battery", "w1_barrier_key"],
  2: ["w2_archive_seal", "w2_server_fan", "w2_tape_reel"],
  3: ["w3_tower_relay", "w3_core_lens", "w3_signal_tape"],
  4: ["w4_ruin_compass", "w4_field_lamp", "w4_cipher_wheel"],
  5: ["w5_trench_horn", "w5_wire_cutter", "w5_ledger_stamp"],
};

const worldMetadata: Array<{
  id: number;
  year: string;
  nameKey: string;
  accent: string;
}> = [
  { id: 1, year: "2020", nameKey: "world.1.name", accent: "#e8a33d" },
  { id: 2, year: "2008", nameKey: "world.2.name", accent: "#6ec6d8" },
  { id: 3, year: "1986", nameKey: "world.3.name", accent: "#d86f8f" },
  { id: 4, year: "1945", nameKey: "world.4.name", accent: "#b0b86a" },
  { id: 5, year: "1914-1918", nameKey: "world.5.name", accent: "#c27a58" },
];

function buildArtifacts(worldId: number): ArtifactDefinition[] {
  return artifactIdsByWorld[worldId].map((id, index) => ({
    id,
    worldId,
    missionNumber: index + 2,
    nameKey: `artifact.${id}.name`,
    minigameId: artifactMinigames[id],
    textureKey: `artifact-${id}`,
  }));
}

function buildMissions(worldId: number, artifacts: ArtifactDefinition[]): MissionDefinition[] {
  const npcRole = worldNpcRoles[worldId];
  return [1, 2, 3, 4].map((number) => {
    const artifact = artifacts.find((candidate) => candidate.missionNumber === number);
    return {
      id: `${worldId}-${number}`,
      worldId,
      number,
      hasArtifact: Boolean(artifact),
      artifactId: artifact?.id,
      npcRole,
      actCount: 3,
    };
  });
}

export const worlds: WorldDefinition[] = worldMetadata.map((metadata) => {
  const artifacts = buildArtifacts(metadata.id);
  return {
    ...metadata,
    backgroundKey: `background-world${metadata.id}`,
    npcRole: worldNpcRoles[metadata.id],
    closureKey: `album.world${metadata.id}.closure`,
    missions: buildMissions(metadata.id, artifacts),
    artifacts,
  };
});

export const allArtifacts: ArtifactDefinition[] = worlds.flatMap((world) => world.artifacts);

export function getWorld(worldId: number): WorldDefinition {
  const world = worlds.find((candidate) => candidate.id === worldId);
  if (!world) throw new Error(`Unknown world: ${worldId}`);
  return world;
}

export function getMission(worldId: number, missionNumber: number): MissionDefinition {
  const mission = getWorld(worldId).missions.find((candidate) => candidate.number === missionNumber);
  if (!mission) throw new Error(`Unknown mission: ${worldId}-${missionNumber}`);
  return mission;
}

export function getArtifact(artifactId: string): ArtifactDefinition {
  const artifact = allArtifacts.find((candidate) => candidate.id === artifactId);
  if (!artifact) throw new Error(`Unknown artifact: ${artifactId}`);
  return artifact;
}

export function getMissionArtifact(worldId: number, missionNumber: number): ArtifactDefinition | undefined {
  return getWorld(worldId).artifacts.find((artifact) => artifact.missionNumber === missionNumber);
}

export function getWorldArtifacts(worldId: number): ArtifactDefinition[] {
  return getWorld(worldId).artifacts;
}

export function missionKey(worldId: number, missionNumber: number): string {
  return `${worldId}-${missionNumber}`;
}

export function isWorldUnlocked(completedMissions: string[], worldId: number): boolean {
  if (worldId === 1) return true;
  return completedMissions.includes(missionKey(worldId - 1, 4));
}

export function isMissionUnlocked(completedMissions: string[], worldId: number, missionNumber: number): boolean {
  if (!isWorldUnlocked(completedMissions, worldId)) return false;
  if (missionNumber === 1) return true;
  return completedMissions.includes(missionKey(worldId, missionNumber - 1));
}

export const worldPackVersion = 1;
