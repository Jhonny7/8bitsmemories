import { BadRequestException, ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { BIRDS, UPGRADE_STATS } from '../../../shared';
import { PlayerRepository, type Finalization, type PlayerProfile, type RankingQuery, type RewardIntent, type Session, type Settings } from './contracts';
import { applyFinalization, newProfile } from './progression';

const hash = (value: string) => createHash('sha256').update(value).digest('hex');

@Injectable()
export class MemoryRepository extends PlayerRepository {
  private readonly profiles = new Map<string, PlayerProfile>();
  private readonly credentials = new Map<string, string>();
  private readonly tokens = new Map<string, string>();
  private readonly results = new Map<string, { result: ReturnType<typeof applyFinalization>; endedAt: Date }>();
  private readonly intents = new Map<string, RewardIntent>();
  private readonly providerEvents = new Set<string>();

  constructor() {
    super();
    if (process.env.NODE_ENV !== 'test' || process.env.FLAPPY_TEST_SERVER !== 'true') throw new Error('TEST_REPOSITORY_FORBIDDEN');
  }

  async available(alias: string) {
    return ![...this.profiles.values()].some((p) => p.alias.toLowerCase() === alias.toLowerCase());
  }

  async anonymous(uuid: string, alias: string, language: string): Promise<Session> {
    const id = this.credentials.get(hash(uuid));
    let profile = id ? this.profiles.get(id) : undefined;
    if (profile && profile.alias.toLowerCase() !== alias.toLowerCase()) throw new ConflictException('ANONYMOUS_ALIAS_MISMATCH');
    if (!profile) {
      if (!await this.available(alias)) throw new ConflictException('ALIAS_ALREADY_EXISTS');
      profile = newProfile(randomUUID(), alias, language);
      this.profiles.set(profile.id, profile);
      this.credentials.set(hash(uuid), profile.id);
    }
    const token = randomBytes(32).toString('hex');
    this.tokens.set(hash(token), profile.id);
    return { player: { id: profile.id, alias: profile.alias, username: profile.alias, language: profile.settings.language, anonymous: true }, token };
  }

  async authenticate(token: string) {
    const id = this.tokens.get(hash(token));
    if (!id || !this.profiles.has(id)) throw new UnauthorizedException('TOKEN_INVALID');
    return this.profile(id);
  }

  async profile(id: string) {
    const profile = this.profiles.get(id);
    if (!profile) throw new NotFoundException('PLAYER_NOT_FOUND');
    return structuredClone(profile);
  }

  async settings(id: string, settings: Partial<Settings>) {
    const profile = this.profiles.get(id);
    if (!profile) throw new NotFoundException('PLAYER_NOT_FOUND');
    Object.assign(profile.settings, settings);
    return this.profile(id);
  }

  async delete(id: string) {
    this.profiles.delete(id);
    for (const [credential, player] of this.credentials) if (player === id) this.credentials.delete(credential);
    for (const [token, player] of this.tokens) if (player === id) this.tokens.delete(token);
  }

  async finalize(input: Finalization) {
    const existing = this.results.get(input.matchId);
    if (existing) return structuredClone(existing.result);
    const profiles = input.snapshot.players.map((p) => this.profiles.get(p.id));
    if (profiles.some((p) => !p)) throw new NotFoundException('PLAYER_NOT_FOUND');
    const result = applyFinalization(input, profiles as PlayerProfile[]);
    this.results.set(input.matchId, { result: structuredClone(result), endedAt: input.endedAt });
    return result;
  }

  async ranking(query: RankingQuery) {
    const cutoff = new Date();
    cutoff.setUTCHours(0, 0, 0, 0);
    if (query.period === 'weekly') cutoff.setUTCDate(cutoff.getUTCDate() - (cutoff.getUTCDay() + 6) % 7);
    const records = [...this.results.values()].filter((r) => (query.period === 'all' || r.endedAt >= cutoff) && (!query.scenarioId || r.result.scenarioId === query.scenarioId));
    let players = [...this.profiles.values()].filter((p) => records.some((r) => r.result.players.some((v) => v.playerId === p.id && (!query.birdId || v.birdId === query.birdId))));
    const score = (id: string) => Math.max(0, ...records.flatMap((r) => r.result.players.filter((p) => p.playerId === id && (!query.birdId || p.birdId === query.birdId)).map((p) => p.score)));
    players = players.sort((a, b) => (query.kind === 'rating' ? b.rating - a.rating : query.kind === 'wins' ? b.wins - a.wins : score(b.id) - score(a.id)) || a.alias.localeCompare(b.alias));
    return {
      entries: players.slice((query.page - 1) * 20, query.page * 20).map((p, index) => ({ position: (query.page - 1) * 20 + index + 1, playerId: p.id, alias: p.alias, rating: p.rating, score: score(p.id), wins: p.wins, matchesPlayed: p.matchesPlayed, birdId: query.birdId || 'pigeon' })),
      page: query.page, pageSize: 20,
    };
  }

  async rewardIntent(id: string, birdId: string, stat: typeof UPGRADE_STATS[number]) {
    const profile = await this.profile(id);
    if (!BIRDS.some((b) => b.id === birdId) || !profile.unlockedBirds.includes(birdId)) throw new BadRequestException('BIRD_LOCKED');
    if ((profile.upgrades[birdId]?.[stat] || 0) >= 5) throw new ConflictException('UPGRADE_MAX');
    const intent: RewardIntent = { id: randomUUID(), playerId: id, birdId, stat, status: 'pending', createdAt: new Date().toISOString() };
    this.intents.set(intent.id, intent);
    return structuredClone(intent);
  }

  async completeReward(intentId: string, playerId: string, providerEventId: string) {
    const intent = this.intents.get(intentId);
    if (!intent || intent.playerId !== playerId) throw new NotFoundException('REWARD_NOT_FOUND');
    if (intent.status === 'completed') return this.profile(playerId);
    if (Date.now() - Date.parse(intent.createdAt) > 3600000) throw new ConflictException('REWARD_EXPIRED');
    if (this.providerEvents.has(providerEventId)) throw new ConflictException('REWARD_DUPLICATE');
    const profile = this.profiles.get(playerId)!;
    const levels = profile.upgrades[intent.birdId] ||= {};
    if ((levels[intent.stat] || 0) >= 5) throw new ConflictException('UPGRADE_MAX');
    levels[intent.stat] = (levels[intent.stat] || 0) + 1;
    intent.status = 'completed';
    this.providerEvents.add(providerEventId);
    return this.profile(playerId);
  }
}
