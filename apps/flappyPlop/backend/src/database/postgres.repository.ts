import { BadRequestException, ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { DataSource, EntityManager } from 'typeorm';
import { PlayerRepository, type Finalization, type PlayerProfile, type RankingQuery, type RewardIntent, type Session, type Settings } from './contracts';
import { applyFinalization, newProfile } from './progression';
import { BIRDS, type UpgradeStat } from '../../../shared';

const hash = (value: string) => createHash('sha256').update(value).digest('hex');

@Injectable()
export class PostgresRepository extends PlayerRepository {
  constructor(private readonly database: DataSource) {
    super();
  }

  async available(alias: string) {
    const rows = await this.database.query('SELECT EXISTS (SELECT 1 FROM core.users WHERE LOWER(username) = LOWER($1)) AS taken', [alias]);
    return !rows[0].taken;
  }

  async anonymous(uuid: string, alias: string, language: string): Promise<Session> {
    try {
      return await this.database.transaction(async (manager) => {
        await manager.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 1))', [hash(uuid)]);
        await manager.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [alias.toLowerCase()]);
        const existing = await manager.query('SELECT id, profile FROM flappy_plop.players WHERE credential_hash = $1', [hash(uuid)]);
        let profile: PlayerProfile;
        if (existing[0]) {
          profile = existing[0].profile;
          if (profile.alias.toLowerCase() !== alias.toLowerCase()) throw new ConflictException('ANONYMOUS_ALIAS_MISMATCH');
        } else {
          const taken = await manager.query('SELECT EXISTS (SELECT 1 FROM core.users WHERE LOWER(username) = LOWER($1)) AS taken', [alias]);
          if (taken[0].taken) throw new ConflictException('ALIAS_ALREADY_EXISTS');
          const companyId = Number(process.env.FLAPPY_CORE_COMPANY_ID);
          const typeId = Number(process.env.FLAPPY_CORE_USER_TYPE_ID);
          if (!Number.isSafeInteger(companyId) || companyId < 1 || !Number.isSafeInteger(typeId) || typeId < 1) throw new ConflictException('CORE_USER_CONFIGURATION_REQUIRED');
          const coreRows = await manager.query(`INSERT INTO core.users
            (id_user_type, id_company, uuid, name, last_name, username, password, email, url_img, timezone, custom_data, active)
            VALUES ($1,$2,$3,$4,$5,$6,$7,NULL,NULL,'America/Monterrey',$8,1) RETURNING id`,
          [typeId, companyId, uuid, alias, 'Flappy Plop', alias, randomBytes(48).toString('hex'), JSON.stringify({ app: 'flappyPlop', anonymous: true })]);
          profile = newProfile(randomUUID(), alias, language);
          await manager.query('INSERT INTO flappy_plop.players (id,core_user_id,credential_hash,alias,profile) VALUES ($1,$2,$3,$4,$5)', [profile.id, coreRows[0].id, hash(uuid), alias, profile]);
        }
        const token = randomBytes(32).toString('hex');
        await manager.query('DELETE FROM flappy_plop.sessions WHERE player_id=$1 AND expires_at < NOW()', [profile.id]);
        await manager.query('INSERT INTO flappy_plop.sessions (token_hash,player_id,expires_at) VALUES ($1,$2,NOW()+INTERVAL \'30 days\')', [hash(token), profile.id]);
        return { player: { id: profile.id, alias: profile.alias, username: profile.alias, language: profile.settings.language, anonymous: true }, token };
      });
    } catch (error) {
      if (typeof error === 'object' && error && 'code' in error && error.code === '23505') throw new ConflictException('ALIAS_ALREADY_EXISTS');
      throw error;
    }
  }

  async authenticate(token: string): Promise<PlayerProfile> {
    const rows = await this.database.query('SELECT p.profile FROM flappy_plop.sessions s JOIN flappy_plop.players p ON p.id=s.player_id WHERE s.token_hash=$1 AND s.expires_at>NOW()', [hash(token)]);
    if (!rows[0]) throw new UnauthorizedException('TOKEN_INVALID');
    return rows[0].profile;
  }

  async profile(id: string): Promise<PlayerProfile> {
    const rows = await this.database.query('SELECT profile FROM flappy_plop.players WHERE id=$1', [id]);
    if (!rows[0]) throw new NotFoundException('PLAYER_NOT_FOUND');
    return rows[0].profile;
  }

  async settings(id: string, settings: Partial<Settings>) {
    return this.database.transaction(async (manager) => {
      const profile = await this.lockProfile(manager, id);
      Object.assign(profile.settings, settings);
      await this.saveProfile(manager, profile);
      return profile;
    });
  }

  async delete(id: string) {
    await this.database.transaction(async (manager) => {
      await this.lockProfile(manager, id);
      await manager.query('UPDATE core.users SET active=0, username=$2, name=$2, last_name=$2, custom_data=$3, uuid=$4, email=NULL, url_img=NULL WHERE id=(SELECT core_user_id FROM flappy_plop.players WHERE id=$1)', [id, `deleted_${id.replace(/-/g, '')}`, JSON.stringify({ app: 'flappyPlop', deleted: true }), randomUUID()]);
      await manager.query('UPDATE flappy_plop.matches SET result=jsonb_set(result,\'{players}\',COALESCE((SELECT jsonb_agg(CASE WHEN v->>\'playerId\'=$1 THEN v-\'alias\'-\'playerId\' ELSE v END) FROM jsonb_array_elements(result->\'players\') v),\'[]\'::jsonb)) WHERE result->\'players\' @> jsonb_build_array(jsonb_build_object(\'playerId\',$1::text))', [id]);
      await manager.query('DELETE FROM flappy_plop.players WHERE id=$1', [id]);
    });
  }

  async finalize(input: Finalization) {
    return this.database.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 2))', [input.matchId]);
      const existing = await manager.query('SELECT result FROM flappy_plop.matches WHERE id=$1', [input.matchId]);
      if (existing[0]) return existing[0].result;
      const profiles: PlayerProfile[] = [];
      for (const id of input.snapshot.players.map((p) => p.id).sort()) profiles.push(await this.lockProfile(manager, id));
      const result = applyFinalization(input, profiles);
      await manager.query('INSERT INTO flappy_plop.matches (id,scenario_id,seed,started_at,ended_at,duration_ms,winner_id,termination_reason,result) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)', [input.matchId, input.snapshot.scenarioId, input.snapshot.seed, input.startedAt, input.endedAt, input.snapshot.durationMs, input.snapshot.winnerId, input.snapshot.terminationReason, result]);
      for (const entry of result.players) {
        const playerState = input.snapshot.players.find((p) => p.id === entry.playerId)!;
        await manager.query('INSERT INTO flappy_plop.match_players (match_id,player_id,bird_id,score,shots,food_consumed,best_combo,rating_before,rating_after,result,bird_stats) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)', [input.matchId, entry.playerId, entry.birdId, entry.score, entry.shots, entry.foodConsumed, entry.bestCombo, entry.ratingBefore, entry.ratingAfter, entry.result, playerState.stats]);
      }
      for (const profile of profiles) await this.saveProfile(manager, profile);
      return result;
    });
  }

  async ranking(query: RankingQuery) {
    const periodFilter = query.period === 'daily' ? "AND m.ended_at >= date_trunc('day',NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'" : query.period === 'weekly' ? "AND m.ended_at >= date_trunc('week',NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'" : '';
    const values: unknown[] = [];
    const filters: string[] = [];
    if (query.scenarioId) { values.push(query.scenarioId); filters.push(`m.scenario_id=$${values.length}`); }
    if (query.birdId) { values.push(query.birdId); filters.push(`mp.bird_id=$${values.length}`); }
    const order = query.kind === 'rating' ? 'rating DESC' : query.kind === 'wins' ? 'wins DESC' : 'score DESC, achieved_at ASC';
    values.push((query.page - 1) * 20);
    const entries = await this.database.query(`WITH ranked AS (
      SELECT p.id AS "playerId", p.alias, (p.profile->>'rating')::int AS rating,
        MAX(mp.score)::int AS score, COUNT(*) FILTER (WHERE mp.result='win')::int AS wins,
        COUNT(*)::int AS "matchesPlayed", (array_agg(mp.bird_id ORDER BY mp.score DESC,m.ended_at ASC))[1] AS "birdId",
        (array_agg(m.ended_at ORDER BY mp.score DESC,m.ended_at ASC))[1] AS achieved_at
      FROM flappy_plop.players p JOIN flappy_plop.match_players mp ON mp.player_id=p.id
      JOIN flappy_plop.matches m ON m.id=mp.match_id
      WHERE true ${periodFilter} ${filters.map((f) => `AND ${f}`).join(' ')}
      GROUP BY p.id
    ) SELECT ROW_NUMBER() OVER (ORDER BY ${order}, "playerId")::int AS position, * FROM ranked
      ORDER BY ${order}, "playerId" LIMIT 20 OFFSET $${values.length}`, values);
    return { entries, page: query.page, pageSize: 20 };
  }

  async rewardIntent(id: string, birdId: string, stat: UpgradeStat): Promise<RewardIntent> {
    const profile = await this.profile(id);
    if (!BIRDS.some((b) => b.id === birdId) || !profile.unlockedBirds.includes(birdId)) throw new BadRequestException('BIRD_LOCKED');
    if ((profile.upgrades[birdId]?.[stat] || 0) >= 5) throw new ConflictException('UPGRADE_MAX');
    const intent: RewardIntent = { id: randomUUID(), playerId: id, birdId, stat, status: 'pending', createdAt: new Date().toISOString() };
    await this.database.query('INSERT INTO flappy_plop.reward_events (id,player_id,bird_id,stat_type,status) VALUES ($1,$2,$3,$4,$5)', [intent.id, id, birdId, stat, 'pending']);
    return intent;
  }

  async completeReward(intentId: string, playerId: string, providerEventId: string) {
    return this.database.transaction(async (manager) => {
      const profile = await this.lockProfile(manager, playerId);
      const rows = await manager.query('SELECT * FROM flappy_plop.reward_events WHERE id=$1 AND player_id=$2 FOR UPDATE', [intentId, playerId]);
      const intent = rows[0];
      if (!intent) throw new NotFoundException('REWARD_NOT_FOUND');
      if (intent.status === 'completed') return profile;
      if (Date.now() - new Date(intent.created_at).getTime() > 3600000) throw new ConflictException('REWARD_EXPIRED');
      const stat = intent.stat_type as UpgradeStat;
      const levels = profile.upgrades[intent.bird_id] ||= {};
      if ((levels[stat] || 0) >= 5) throw new ConflictException('UPGRADE_MAX');
      levels[stat] = (levels[stat] || 0) + 1;
      await manager.query('UPDATE flappy_plop.reward_events SET status=$2,provider_event_id=$3 WHERE id=$1', [intentId, 'completed', providerEventId]);
      await this.saveProfile(manager, profile);
      return profile;
    });
  }

  private async lockProfile(manager: EntityManager, id: string): Promise<PlayerProfile> {
    const rows = await manager.query('SELECT profile FROM flappy_plop.players WHERE id=$1 FOR UPDATE', [id]);
    if (!rows[0]) throw new NotFoundException('PLAYER_NOT_FOUND');
    return rows[0].profile;
  }

  private async saveProfile(manager: EntityManager, profile: PlayerProfile) {
    await manager.query('UPDATE flappy_plop.players SET profile=$2,updated_at=NOW() WHERE id=$1', [profile.id, profile]);
  }
}
