import { Capacitor } from "@capacitor/core";
import { AdMob } from "@capacitor-community/admob";
import { initializeAds } from "./ads";
let presenting = false;

export function supportsRewardedAds(): boolean {
  return Capacitor.isNativePlatform();
}

export async function showVerifiedRewardedAd(adUnitId: string, playerId: string, intentId: string): Promise<void> {
  if (!supportsRewardedAds() || !adUnitId) throw new Error("ADS_NATIVE_REQUIRED");
  if (presenting) throw new Error("REWARD_IN_PROGRESS");
  presenting = true;
  try {
    await initializeAds();
    await AdMob.prepareRewardVideoAd({
      adId: adUnitId,
      isTesting: false,
      ssv: { userId: playerId, customData: intentId }
    });
    const reward = await AdMob.showRewardVideoAd();
    if (!reward || reward.amount <= 0) throw new Error("AD_NOT_COMPLETED");
  } finally {
    presenting = false;
  }
}
