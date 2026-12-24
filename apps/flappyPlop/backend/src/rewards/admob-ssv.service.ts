import { ForbiddenException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createPublicKey, verify, type KeyObject } from 'node:crypto';

type RewardConfiguration = { adUnitId: string; rewardItem: string };
export type VerifiedReward = { intentId: string; playerId: string; transactionId: string };

export function verifyGoogleReward(rawQuery: string, keys: ReadonlyMap<string, KeyObject>, configuration: RewardConfiguration, now = Date.now()): VerifiedReward {
  const fail = () => { throw new ForbiddenException('REWARD_SIGNATURE_INVALID'); };
  if (rawQuery.length > 8192) return fail();
  const suffix = /&signature=([^&]+)&key_id=([0-9]+)$/.exec(rawQuery);
  if (!suffix || suffix.index < 1) return fail();
  const parameters = new URLSearchParams(rawQuery);
  const seen = new Set<string>();
  for (const [key] of parameters) {
    if (seen.has(key)) return fail();
    seen.add(key);
  }
  const signature = parameters.get('signature') || '';
  if (!/^[A-Za-z0-9_-]{40,200}={0,2}$/.test(signature)) return fail();
  const key = keys.get(suffix[2]);
  let valid = false;
  try {
    valid = Boolean(key && verify('sha256', Buffer.from(rawQuery.slice(0, suffix.index), 'utf8'), key, Buffer.from(signature, 'base64url')));
  } catch {
    return fail();
  }
  if (!valid) return fail();
  const unit = parameters.get('ad_unit');
  const allowedUnits = [configuration.adUnitId, configuration.adUnitId.split('/').at(-1)];
  const timestamp = Number(parameters.get('timestamp'));
  const intentId = parameters.get('custom_data') || '';
  const playerId = parameters.get('user_id') || '';
  const transactionId = parameters.get('transaction_id') || '';
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!allowedUnits.includes(unit || '') || parameters.get('reward_amount') !== '1' || parameters.get('reward_item') !== configuration.rewardItem) return fail();
  if (!Number.isSafeInteger(timestamp) || timestamp < now - 3600000 || timestamp > now + 300000) return fail();
  if (!uuid.test(intentId) || !uuid.test(playerId) || !/^[A-Za-z0-9._:-]{8,240}$/.test(transactionId)) return fail();
  return { intentId, playerId, transactionId: 'admob:' + transactionId };
}

@Injectable()
export class AdmobSsvService {
  private keys = new Map<string, KeyObject>();
  private expiresAt = 0;
  private refreshAfter = 0;
  private pending: Promise<void> | null = null;

  configuration(): RewardConfiguration | null {
    const adUnitId = process.env.FLAPPY_ADMOB_REWARDED_ID || '';
    const rewardItem = process.env.FLAPPY_ADMOB_REWARD_ITEM || 'bird_upgrade';
    if (process.env.FLAPPY_ADMOB_ENABLED !== 'true' || !/^ca-app-pub-[0-9]{16}\/[0-9]{10}$/.test(adUnitId)) return null;
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(rewardItem)) return null;
    return { adUnitId, rewardItem };
  }

  async verify(rawQuery: string): Promise<VerifiedReward> {
    const configuration = this.configuration();
    if (!configuration) throw new ServiceUnavailableException('ADS_UNAVAILABLE');
    if (rawQuery.length > 8192 || !/&signature=[^&]+&key_id=[0-9]+$/.test(rawQuery)) throw new ForbiddenException('REWARD_SIGNATURE_INVALID');
    const requestedKey = new URLSearchParams(rawQuery).get('key_id') || '';
    if (this.expiresAt < Date.now() || (!this.keys.has(requestedKey) && this.refreshAfter < Date.now())) {
      if (!this.pending && this.refreshAfter > Date.now()) throw new ServiceUnavailableException('REWARD_VERIFICATION_UNAVAILABLE');
      this.pending ??= this.refresh().finally(() => { this.pending = null; });
      await this.pending;
    }
    return verifyGoogleReward(rawQuery, this.keys, configuration);
  }

  private async refresh(): Promise<void> {
    this.refreshAfter = Date.now() + 60000;
    try {
      const response = await fetch('https://www.gstatic.com/admob/reward/verifier-keys.json', { signal: AbortSignal.timeout(5000), redirect: 'error' });
      if (!response.ok) throw new Error('KEYS_UNAVAILABLE');
      const text = await response.text();
      if (text.length > 65536) throw new Error('KEYS_INVALID');
      const payload: unknown = JSON.parse(text);
      if (!payload || typeof payload !== 'object' || !('keys' in payload) || !Array.isArray(payload.keys) || payload.keys.length > 20) throw new Error('KEYS_INVALID');
      const next = new Map<string, KeyObject>();
      for (const entry of payload.keys) {
        if (!entry || typeof entry.pem !== 'string' || entry.pem.length > 4096 || !Number.isSafeInteger(entry.keyId)) throw new Error('KEYS_INVALID');
        const key = createPublicKey(entry.pem);
        if (key.asymmetricKeyType !== 'ec') throw new Error('KEYS_INVALID');
        next.set(String(entry.keyId), key);
      }
      if (!next.size) throw new Error('KEYS_INVALID');
      this.keys = next;
      this.expiresAt = Date.now() + 21600000;
    } catch {
      throw new ServiceUnavailableException('REWARD_VERIFICATION_UNAVAILABLE');
    }
  }
}
