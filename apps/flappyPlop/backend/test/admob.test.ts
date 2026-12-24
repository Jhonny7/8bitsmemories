import assert from 'node:assert/strict';
import { generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import test from 'node:test';
import { verifyGoogleReward } from '../src/rewards/admob-ssv.service';

const pair = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const keys = new Map([['123', pair.publicKey]]);
const configuration = { adUnitId: 'ca-app-pub-1234567890123456/1234567890', rewardItem: 'bird_upgrade' };
const now = 1780000000000;

function callback(change: Record<string, string> = {}) {
  const params = new URLSearchParams({
    ad_network: '5450213213286189855',
    ad_unit: '1234567890',
    custom_data: randomUUID(),
    reward_amount: '1',
    reward_item: 'bird_upgrade',
    timestamp: String(now),
    transaction_id: '0123456789abcdef0123456789abcdef',
    user_id: randomUUID(),
    ...change
  });
  const raw = params.toString();
  const signature = sign('sha256', Buffer.from(raw), pair.privateKey).toString('base64url');
  return { raw: raw + '&signature=' + signature + '&key_id=123', params };
}

test('an authentic callback binds the player, intent and unique provider transaction', () => {
  const input = callback();
  assert.deepEqual(verifyGoogleReward(input.raw, keys, configuration, now), {
    intentId: input.params.get('custom_data'),
    playerId: input.params.get('user_id'),
    transactionId: 'admob:0123456789abcdef0123456789abcdef'
  });
});

test('altered data, missing signature, unknown signing key and appended parameters are rejected', () => {
  const input = callback().raw;
  for (const raw of [input.replace('reward_amount=1', 'reward_amount=5'), input.replace('&key_id=123', '&key_id=124'), input + '&extra=x', input.split('&signature=')[0]]) {
    assert.throws(() => verifyGoogleReward(raw, keys, configuration, now));
  }
});

test('signed but wrong ad unit, wrong reward, stale time and invalid identity are rejected', () => {
  for (const change of [
    { ad_unit: '9999999999' },
    { reward_amount: '2' },
    { reward_item: 'coins' },
    { timestamp: String(now - 3600001) },
    { timestamp: String(now + 300001) },
    { custom_data: 'not-an-intent' },
    { user_id: 'not-a-player' }
  ]) assert.throws(() => verifyGoogleReward(callback(change).raw, keys, configuration, now));
});

test('duplicate signed parameters are rejected instead of using an ambiguous identity', () => {
  const base = callback().raw.split('&signature=')[0] + '&user_id=' + randomUUID();
  const signature = sign('sha256', Buffer.from(base), pair.privateKey).toString('base64url');
  assert.throws(() => verifyGoogleReward(base + '&signature=' + signature + '&key_id=123', keys, configuration, now));
});
