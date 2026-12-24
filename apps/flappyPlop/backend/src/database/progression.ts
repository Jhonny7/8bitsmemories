import { BIRDS, SCENARIOS } from '../../../shared';
import type { Finalization, MatchResult, MatchResultPlayer, PlayerProfile, Settings } from './contracts';

export function defaultSettings(language = 'en'): Settings {
  return { language, fontSize: 1, soundVolume: 0.8, musicVolume: 0.35, vibration: true };
}

export function newProfile(id: string, alias: string, language: string): PlayerProfile {
  return {
    id, alias, username: alias, level: 1, experience: 0, rating: 1000, wins: 0, losses: 0,
    draws: 0, matchesPlayed: 0, totalHits: 0, totalShots: 0, bestScore: 0, bestCombo: 0,
    streak: 0, achievements: [], unlockedBirds: ['pigeon'], unlockedScenarios: ['mexico'],
    upgrades: {}, settings: defaultSettings(language),
  };
}

export function applyFinalization(input: Finalization, profiles: PlayerProfile[]): MatchResult {
  const ratings = profiles.map((p) => p.rating);
  const players: MatchResultPlayer[] = input.snapshot.players.map((player, index) => {
    const profile = profiles.find((p) => p.id === player.id)!;
    const opponentRating = ratings[profiles.findIndex((p) => p.id !== player.id)] ?? profile.rating;
    const result = input.snapshot.winnerId === null ? 'draw' : input.snapshot.winnerId === player.id ? 'win' : 'loss';
    const actual = result === 'win' ? 1 : result === 'draw' ? 0.5 : 0;
    const ratingBefore = ratings[profiles.indexOf(profile)];
    const expected = 1 / (1 + 10 ** ((opponentRating - ratingBefore) / 400));
    profile.rating = Math.max(0, ratingBefore + Math.round(32 * (actual - expected)));
    const xp = 25 + player.hits * 12 + (result === 'win' ? 50 : result === 'draw' ? 20 : 0);
    profile.experience += xp;
    profile.level = 1 + Math.floor(profile.experience / 250);
    profile.matchesPlayed += 1;
    profile.wins += Number(result === 'win');
    profile.losses += Number(result === 'loss');
    profile.draws += Number(result === 'draw');
    profile.streak = result === 'win' ? profile.streak + 1 : 0;
    profile.totalHits += player.hits;
    profile.totalShots += player.shots;
    profile.bestScore = Math.max(profile.bestScore, player.hits);
    profile.bestCombo = Math.max(profile.bestCombo, player.bestCombo);
    const previousBirds = new Set(profile.unlockedBirds);
    const previousScenarios = new Set(profile.unlockedScenarios);
    const previousAchievements = new Set(profile.achievements);
    profile.unlockedBirds = BIRDS.filter((bird) => profile.level >= bird.unlockLevel && profile.totalHits >= bird.unlockHits).map((bird) => bird.id);
    profile.unlockedScenarios = SCENARIOS.filter((scenario) => profile.level >= scenario.unlockLevel).map((scenario) => scenario.id);
    const checks: Array<[string, boolean]> = [
      ['firstMatch', profile.matchesPlayed >= 1], ['firstHit', profile.totalHits >= 1],
      ['hundredHits', profile.totalHits >= 100], ['tenWins', profile.wins >= 10],
      ['comboFive', profile.bestCombo >= 5], ['worldTraveler', profile.unlockedScenarios.length === 10],
    ];
    for (const [id, earned] of checks) {
      if (earned && !profile.achievements.includes(id)) profile.achievements.push(id);
    }
    return {
      playerId: player.id, alias: player.alias, birdId: player.birdId, score: player.hits,
      shots: player.shots, misses: player.misses, accuracy: player.shots ? player.hits / player.shots : 0,
      foodConsumed: player.foodConsumed, bestCombo: player.bestCombo, xp, ratingBefore, ratingAfter: profile.rating,
      result, achievements: profile.achievements.filter((id) => !previousAchievements.has(id)),
      unlockedBirds: profile.unlockedBirds.filter((id) => !previousBirds.has(id)),
      unlockedScenarios: profile.unlockedScenarios.filter((id) => !previousScenarios.has(id)),
    };
  });
  return { matchId: input.matchId, winnerId: input.snapshot.winnerId, reason: input.snapshot.terminationReason, scenarioId: input.snapshot.scenarioId, players };
}
