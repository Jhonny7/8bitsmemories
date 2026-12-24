import { BIRDS, SCENARIOS } from "../../../shared";

export type CampaignProgress = {
  experience: number;
  totalHits: number;
  matchesPlayed: number;
};

const STORAGE_KEY = "flappy-plop-campaign";

export function loadCampaign(): CampaignProgress {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") as Partial<CampaignProgress>;
    return {
      experience: Number.isSafeInteger(value.experience) && value.experience! >= 0 ? value.experience! : 0,
      totalHits: Number.isSafeInteger(value.totalHits) && value.totalHits! >= 0 ? value.totalHits! : 0,
      matchesPlayed: Number.isSafeInteger(value.matchesPlayed) && value.matchesPlayed! >= 0 ? value.matchesPlayed! : 0,
    };
  } catch {
    return { experience: 0, totalHits: 0, matchesPlayed: 0 };
  }
}

export function saveCampaign(progress: CampaignProgress): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function campaignRewards(progress: CampaignProgress, hits: number): CampaignProgress {
  return {
    experience: progress.experience + 25 + hits * 12,
    totalHits: progress.totalHits + hits,
    matchesPlayed: progress.matchesPlayed + 1,
  };
}

export function campaignLevel(progress: CampaignProgress): number {
  return 1 + Math.floor(progress.experience / 250);
}

export function campaignBirds(progress: CampaignProgress): string[] {
  const level = campaignLevel(progress);
  return BIRDS.filter((bird) => level >= bird.unlockLevel && progress.totalHits >= bird.unlockHits).map((bird) => bird.id);
}

export function campaignWorlds(progress: CampaignProgress): string[] {
  const level = campaignLevel(progress);
  return SCENARIOS.filter((scenario) => level >= scenario.unlockLevel).map((scenario) => scenario.id);
}
