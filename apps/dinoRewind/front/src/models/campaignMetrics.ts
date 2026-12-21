import type { CampaignProgress, Difficulty } from "../game/types";

export function campaignMetrics(progress: CampaignProgress, difficulty: Difficulty) {
  const records = Object.entries(progress)
    .filter(([id]) => Number(id) >= 101 && Number(id) <= 116)
    .map(([, record]) => record[difficulty])
    .filter((record) => record !== undefined);
  return {
    completed: records.filter((record) => record.stars > 0).length,
    stars: records.reduce((total, record) => total + record.stars, 0),
    fossils: records.reduce((total, record) => total + record.fossils.length, 0),
    cores: records.filter((record) => record.core).length,
    perfectCores: records.filter((record) => record.core && record.stars >= 3).length,
  };
}
