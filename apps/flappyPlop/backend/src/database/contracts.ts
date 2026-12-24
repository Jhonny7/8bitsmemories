import type { MatchSnapshot, UpgradeStat } from '../../../shared';

export const LANGUAGES = ['es', 'en', 'pt', 'de', 'ja', 'zh', 'hi'] as const;
export type Settings = {
  language: string;
  fontSize: number;
  soundVolume: number;
  musicVolume: number;
  vibration: boolean;
};
export type PlayerProfile = {
  id: string;
  alias: string;
  username: string;
  level: number;
  experience: number;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  matchesPlayed: number;
  totalHits: number;
  totalShots: number;
  bestScore: number;
  bestCombo: number;
  streak: number;
  achievements: string[];
  unlockedBirds: string[];
  unlockedScenarios: string[];
  upgrades: Record<string, Partial<Record<UpgradeStat, number>>>;
  settings: Settings;
};
export type Session = { player: { id: string; alias: string; username: string; language: string; anonymous: true }; token: string };
export type MatchResultPlayer = {
  playerId: string;
  alias: string;
  birdId: string;
  score: number;
  shots: number;
  misses: number;
  accuracy: number;
  foodConsumed: number;
  bestCombo: number;
  xp: number;
  ratingBefore: number;
  ratingAfter: number;
  result: 'win' | 'loss' | 'draw';
  achievements: string[];
  unlockedBirds: string[];
  unlockedScenarios: string[];
};
export type MatchResult = { matchId: string; winnerId: string | null; reason: string; scenarioId: string; players: MatchResultPlayer[] };
export type Finalization = { matchId: string; snapshot: MatchSnapshot; startedAt: Date; endedAt: Date };
export type RankingQuery = { kind: 'rating' | 'best' | 'wins'; period: 'all' | 'daily' | 'weekly'; page: number; scenarioId?: string; birdId?: string };
export type RankingEntry = { position: number; playerId: string; alias: string; rating: number; score: number; wins: number; matchesPlayed: number; birdId: string | null };
export type RewardIntent = { id: string; playerId: string; birdId: string; stat: UpgradeStat; status: 'pending' | 'completed'; createdAt: string };
export abstract class PlayerRepository {
  abstract available(alias: string): Promise<boolean>;
  abstract anonymous(uuid: string, alias: string, language: string): Promise<Session>;
  abstract authenticate(token: string): Promise<PlayerProfile>;
  abstract profile(id: string): Promise<PlayerProfile>;
  abstract settings(id: string, settings: Partial<Settings>): Promise<PlayerProfile>;
  abstract delete(id: string): Promise<void>;
  abstract finalize(input: Finalization): Promise<MatchResult>;
  abstract ranking(query: RankingQuery): Promise<{ entries: RankingEntry[]; page: number; pageSize: number }>;
  abstract rewardIntent(id: string, birdId: string, stat: UpgradeStat): Promise<RewardIntent>;
  abstract completeReward(intentId: string, playerId: string, providerEventId: string): Promise<PlayerProfile>;
}
