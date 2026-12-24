import type { MatchSnapshot, UpgradeStat } from "../../../shared";

export const LANGUAGES = ["es", "en", "pt", "de", "ja", "zh", "hi"] as const;
export type Language = typeof LANGUAGES[number];
export type Sheet = "birds" | "upgrades" | "world" | "ranking" | "achievements" | "profile" | "settings" | "online" | "private" | "queue" | "results" | "delete" | "help" | "pause" | "reward" | null;
export type Preferences = {
  language: Language;
  fontSize: number;
  soundVolume: number;
  musicVolume: number;
  vibration: boolean;
};
export type Session = {
  token: string;
  player: { id: string; username?: string; alias?: string; language?: string };
};
export type PlayerProfile = {
  id: string;
  alias: string;
  level: number;
  experience: number;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  matchesPlayed: number;
  totalHits: number;
  bestScore: number;
  bestCombo: number;
  unlockedBirds: string[];
  unlockedScenarios: string[];
  achievements: string[];
  upgrades: Record<string, Partial<Record<UpgradeStat, number>>>;
  settings: Preferences;
};
export type OfficialResult = {
  matchId: string;
  winnerId: string | null;
  reason: string;
  players: Array<{
    playerId: string;
    alias: string;
    birdId: string;
    score: number;
    shots: number;
    foodConsumed: number;
    bestCombo: number;
    xp: number;
    ratingBefore: number;
    ratingAfter: number;
    result: string;
    achievements?: string[];
    unlockedBirds?: string[];
    unlockedScenarios?: string[];
  }>;
};
export type RankingQuery = {
  kind: "rating" | "best" | "wins";
  period: "all" | "daily" | "weekly";
  scenarioId: string;
  birdId: string;
  page: number;
};
export type RankingRow = {
  position: number;
  playerId: string;
  alias: string;
  birdId?: string | null;
  rating: number;
  score: number;
  wins: number;
  matchesPlayed: number;
};
export type Ranking = { entries: RankingRow[]; page: number; pageSize: number };
export type FoundMatch = { matchId: string; playerId: string; snapshot: MatchSnapshot };
