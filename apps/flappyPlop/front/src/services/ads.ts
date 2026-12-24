import { Capacitor } from "@capacitor/core";
import { AdMob, BannerAdPosition, BannerAdSize } from "@capacitor-community/admob";

const HOME_BANNER_ID = "ca-app-pub-3466598562541644/4154218918";

let initialized = false;
let bannerVisible = false;
let transition = Promise.resolve();

export async function initializeAds(): Promise<void> {
  if (!Capacitor.isNativePlatform()) throw new Error("ADS_NATIVE_REQUIRED");
  if (initialized) return;
  let consent = await AdMob.requestConsentInfo();
  if (consent.isConsentFormAvailable && !consent.canRequestAds) consent = await AdMob.showConsentForm();
  if (!consent.canRequestAds) throw new Error("ADS_CONSENT_REQUIRED");
  await AdMob.initialize({ initializeForTesting: false });
  initialized = true;
}

export function showHomeBanner(): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined;
  let mounted = true;
  transition = transition.then(async () => {
    if (!mounted) return;
    try {
      await initializeAds();
      if (!mounted) return;
      await AdMob.showBanner({
        adId: HOME_BANNER_ID,
        adSize: BannerAdSize.BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
        isTesting: false
      });
      bannerVisible = true;
      document.documentElement.classList.add("has-home-ad-banner");
    } catch {
      document.documentElement.classList.remove("has-home-ad-banner");
    }
  });
  return () => {
    mounted = false;
    transition = transition.then(async () => {
      if (!bannerVisible) return;
      bannerVisible = false;
      document.documentElement.classList.remove("has-home-ad-banner");
      await AdMob.hideBanner().catch(() => undefined);
    });
  };
}
