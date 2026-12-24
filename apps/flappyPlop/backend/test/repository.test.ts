import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createMatch, finishMatch, snapshot } from '../../shared';
import { MemoryRepository } from '../src/database/memory.repository';
import { applyFinalization, newProfile } from '../src/database/progression';

process.env.NODE_ENV = 'test';
process.env.FLAPPY_TEST_SERVER = 'true';

async function fixture() {
  const repository = new MemoryRepository();
  const first = await repository.anonymous(randomUUID(), 'Alpha', 'en');
  const second = await repository.anonymous(randomUUID(), 'Bravo', 'es');
  const state = createMatch(123, 'mexico', [
    { id: first.player.id, alias: 'Alpha', birdId: 'pigeon' },
    { id: second.player.id, alias: 'Bravo', birdId: 'pigeon' },
  ]);
  return { repository, first, second, state };
}

test('anonymous credentials restore same player, aliases alone do not take over', async () => {
  const repository = new MemoryRepository();
  const uuid = randomUUID();
  const first = await repository.anonymous(uuid, 'Player', 'es');
  const second = await repository.anonymous(uuid, 'Player', 'en');
  assert.equal(first.player.id, second.player.id);
  assert.notEqual(first.token, second.token);
  await assert.rejects(repository.anonymous(randomUUID(), 'player', 'en'));
  await assert.rejects(repository.anonymous(uuid, 'Other', 'en'));
});

test('bearer credentials expire immediately when account is deleted', async () => {
  const { repository, first } = await fixture();
  assert.equal((await repository.authenticate(first.token)).alias, 'Alpha');
  await repository.delete(first.player.id);
  await assert.rejects(repository.authenticate(first.token));
  assert.equal(await repository.available('Alpha'), true);
});

test('finalization is idempotent and Elo is symmetric', async () => {
  const { repository, first, second, state } = await fixture();
  state.players[0].hits = 7;
  state.players[0].shots = 10;
  finishMatch(state);
  const input = { matchId: randomUUID(), snapshot: snapshot(state), startedAt: new Date(), endedAt: new Date() };
  const result = await repository.finalize(input);
  const repeat = await repository.finalize(input);
  assert.deepEqual(result, repeat);
  const a = await repository.profile(first.player.id);
  const b = await repository.profile(second.player.id);
  assert.equal(a.matchesPlayed, 1);
  assert.equal(a.wins, 1);
  assert.equal(b.losses, 1);
  assert.equal(a.rating, 1016);
  assert.equal(b.rating, 984);
  assert.equal(a.totalHits, 7);
  assert.equal(a.experience, 159);
});

test('draws preserve equal rating; forfeit awards opponent', async () => {
  const { first, second, state } = await fixture();
  finishMatch(state);
  const profiles = [newProfile(first.player.id, 'Alpha', 'en'), newProfile(second.player.id, 'Bravo', 'en')];
  const result = applyFinalization({ matchId: randomUUID(), snapshot: snapshot(state), startedAt: new Date(), endedAt: new Date() }, profiles);
  assert.equal(result.winnerId, null);
  assert.equal(profiles[0].rating, 1000);
  assert.equal(profiles[0].draws, 1);
});

test('reward completion is idempotent and cannot cross players or exceed five levels', async () => {
  const { repository, first, second } = await fixture();
  const intent = await repository.rewardIntent(first.player.id, 'pigeon', 'flap');
  await assert.rejects(repository.completeReward(intent.id, second.player.id, 'provider:1'));
  await repository.completeReward(intent.id, first.player.id, 'provider:1');
  await repository.completeReward(intent.id, first.player.id, 'provider:1');
  assert.equal((await repository.profile(first.player.id)).upgrades.pigeon.flap, 1);
  for (let i = 2; i <= 5; i++) {
    const next = await repository.rewardIntent(first.player.id, 'pigeon', 'flap');
    await repository.completeReward(next.id, first.player.id, `provider:${i}`);
  }
  await assert.rejects(repository.rewardIntent(first.player.id, 'pigeon', 'flap'));
  await assert.rejects(repository.rewardIntent(first.player.id, 'eagle', 'flap'));
});

test('practice simulation cannot affect rankings without finalization', async () => {
  const { repository, state } = await fixture();
  state.players[0].hits = 50;
  finishMatch(state);
  const ranking = await repository.ranking({ kind: 'best', period: 'all', page: 1 });
  assert.equal(ranking.entries.length, 0);
});
