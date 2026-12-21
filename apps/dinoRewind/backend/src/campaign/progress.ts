import { BadRequestException } from "@nestjs/common";

export const DIFFICULTIES = ["adventure", "classic", "expert"] as const;
export type Difficulty = typeof DIFFICULTIES[number];
export type MissionProgress = {
  stars: number;
  bestRemainingMs: number;
  fossils: string[];
  core: boolean;
};
export type CampaignProgress = Record<string, Partial<Record<Difficulty, MissionProgress>>>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

function invalid(): never {
  throw new BadRequestException("PROGRESS_INVALID");
}

export function validateProgress(value: unknown): CampaignProgress {
  if (!isRecord(value) || Object.keys(value).length > 116) {
    return invalid();
  }

  const campaign: CampaignProgress = {};
  for (const [missionId, modes] of Object.entries(value)) {
    if (!/^(?:[1-9]|[1-9][0-9]|100|10[1-9]|11[0-6])$/.test(missionId) || !isRecord(modes)) {
      return invalid();
    }

    const mission: Partial<Record<Difficulty, MissionProgress>> = {};
    for (const [mode, raw] of Object.entries(modes)) {
      if (!DIFFICULTIES.includes(mode as Difficulty) || !isRecord(raw)) {
        return invalid();
      }
      if (Object.keys(raw).length !== 4
        || !Number.isInteger(raw.stars) || Number(raw.stars) < 0 || Number(raw.stars) > 3
        || !Number.isInteger(raw.bestRemainingMs)
        || Number(raw.bestRemainingMs) < 0 || Number(raw.bestRemainingMs) > 3_600_000
        || typeof raw.core !== "boolean"
        || !Array.isArray(raw.fossils) || raw.fossils.length > 3
        || raw.fossils.some((id: unknown) => typeof id !== "string" || !/^f[123]$/.test(id))) {
        return invalid();
      }

      mission[mode as Difficulty] = {
        stars: raw.stars as number,
        bestRemainingMs: raw.bestRemainingMs as number,
        fossils: [...new Set(raw.fossils as string[])].sort(),
        core: raw.core,
      };
    }
    campaign[missionId] = mission;
  }
  return campaign;
}

export function mergeProgress(current: CampaignProgress, incoming: CampaignProgress): CampaignProgress {
  const merged = validateProgress(current);
  const valid = validateProgress(incoming);

  for (const [missionId, modes] of Object.entries(valid)) {
    const mission = merged[missionId] || {};
    for (const mode of DIFFICULTIES) {
      const next = modes[mode];
      if (!next) {
        continue;
      }
      const previous = mission[mode];
      mission[mode] = {
        stars: Math.max(previous?.stars || 0, next.stars),
        bestRemainingMs: Math.max(previous?.bestRemainingMs || 0, next.bestRemainingMs),
        fossils: [...new Set([...(previous?.fossils || []), ...next.fossils])].sort(),
        core: Boolean(previous?.core || next.core),
      };
    }
    merged[missionId] = mission;
  }
  return merged;
}
