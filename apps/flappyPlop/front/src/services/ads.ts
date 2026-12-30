import { Capacitor } from "@capacitor/core";
import { AdMob, BannerAdPluginEvents, BannerAdPosition, BannerAdSize, type AdMobBannerSize } from "@capacitor-community/admob";

const HOME_BANNER_ID = "ca-app-pub-3466598562541644/4154218918";
const TEST_BANNER_ID = "ca-app-pub-3940256099942544/9214589741";
const TESTING_ADS = import.meta.env.VITE_ADMOB_TESTING === "true";

let initialized = false;
let bannerVisible = false;
let bannerRequested = false;
let bannerDesiredVisible = false;
let privacyOptionsRequired = false;
let initialization: Promise<void> | null = null;
let transition = Promise.resolve();
let bannerRequestId = 0;
let bannerListeners: Promise<void> | null = null;
let bannerHeight = 0;

function enqueueTransition<T>(operation: () => Promise<T>): Promise<T> {
  const action = transition.catch(() => undefined).then(operation);
  transition = action.then(() => undefined, () => undefined);
  return action;
}

function updateBannerSpace(size?: AdMobBannerSize): void {
  if (size) bannerHeight = Number.isFinite(size.height) && size.height > 0 ? size.height : 0;
  const visible = bannerDesiredVisible && bannerVisible && bannerHeight > 0;
  document.documentElement.style.setProperty("--home-ad-banner-height", `${visible ? bannerHeight : 0}px`);
  document.documentElement.classList.toggle("has-home-ad-banner", visible);
}

async function registerBannerListeners(): Promise<void> {
  if (!bannerListeners) {
    bannerListeners = Promise.all([
      AdMob.addListener(BannerAdPluginEvents.SizeChanged, (size) => {
        updateBannerSpace(size);
      }),
      AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
        if (!bannerDesiredVisible) {
          void enqueueTransition(async () => {
            if (bannerDesiredVisible) return;
            await AdMob.removeBanner().catch(() => AdMob.hideBanner().catch(() => undefined));
            bannerRequested = false;
            bannerVisible = false;
            updateBannerSpace({ width: 0, height: 0 });
          });
          return;
        }
        bannerVisible = true;
        updateBannerSpace();
      }),
      AdMob.addListener(BannerAdPluginEvents.FailedToLoad, () => {
        bannerRequested = false;
        bannerVisible = false;
        updateBannerSpace({ width: 0, height: 0 });
      })
    ]).then(() => undefined).catch((error: unknown) => {
      bannerListeners = null;
      throw error;
    });
  }
  await bannerListeners;
}

export async function initializeAds(): Promise<void> {
  if (!Capacitor.isNativePlatform()) throw new Error("ADS_NATIVE_REQUIRED");
  if (initialized) return;
  if (!initialization) {
    initialization = (async () => {
      let consent = await AdMob.requestConsentInfo();
      privacyOptionsRequired = consent.privacyOptionsRequirementStatus === "REQUIRED";
      if (consent.isConsentFormAvailable && !consent.canRequestAds) {
        consent = await AdMob.showConsentForm();
        privacyOptionsRequired = consent.privacyOptionsRequirementStatus === "REQUIRED";
      }
      if (!consent.canRequestAds) throw new Error("ADS_CONSENT_REQUIRED");
      await AdMob.initialize({ initializeForTesting: false });
      initialized = true;
    })().catch((error: unknown) => {
      initialization = null;
      throw error;
    });
  }
  await initialization;
}

export async function getPrivacyOptionsRequired(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  const consent = await AdMob.requestConsentInfo();
  privacyOptionsRequired = consent.privacyOptionsRequirementStatus === "REQUIRED";
  return privacyOptionsRequired;
}

async function requestHomeBanner(): Promise<void> {
  bannerRequested = true;
  await AdMob.showBanner({
    adId: TESTING_ADS ? TEST_BANNER_ID : HOME_BANNER_ID,
    adSize: BannerAdSize.ADAPTIVE_BANNER,
    position: BannerAdPosition.BOTTOM_CENTER,
    margin: 0,
    isTesting: false
  });
}

export function showHomeBanner(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return Promise.resolve(false);
  bannerDesiredVisible = true;
  const requestId = ++bannerRequestId;
  return enqueueTransition(async () => {
    if (requestId !== bannerRequestId || !bannerDesiredVisible) return false;
    if (bannerVisible || bannerRequested) return true;
    try {
      await registerBannerListeners();
      await initializeAds();
      if (requestId !== bannerRequestId || !bannerDesiredVisible) return false;
      await requestHomeBanner();
      return true;
    } catch {
      if (requestId === bannerRequestId) {
        bannerRequested = false;
        bannerVisible = false;
        updateBannerSpace({ width: 0, height: 0 });
      }
      return false;
    }
  });
}

export function hideHomeBanner(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return Promise.resolve();
  bannerDesiredVisible = false;
  bannerRequestId += 1;
  return enqueueTransition(async () => {
    if (bannerDesiredVisible) return;
    try {
      if (bannerRequested || bannerVisible) await AdMob.removeBanner();
    } catch {
      await AdMob.hideBanner().catch(() => undefined);
    } finally {
      bannerRequested = false;
      bannerVisible = false;
      updateBannerSpace({ width: 0, height: 0 });
    }
  });
}

export function showPrivacyOptions(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return Promise.reject(new Error("ADS_NATIVE_REQUIRED"));
  return enqueueTransition(async () => {
    const restoreBanner = bannerDesiredVisible;
    if (restoreBanner) {
      bannerDesiredVisible = false;
      bannerRequestId += 1;
      bannerVisible = false;
      bannerRequested = false;
      await AdMob.removeBanner().catch(() => AdMob.hideBanner().catch(() => undefined));
      updateBannerSpace({ width: 0, height: 0 });
    }

    await AdMob.showPrivacyOptionsForm();
    const consent = await AdMob.requestConsentInfo();
    privacyOptionsRequired = consent.privacyOptionsRequirementStatus === "REQUIRED";
    initialized = false;
    initialization = null;

    if (consent.canRequestAds) {
      await initializeAds();
      if (restoreBanner) {
        bannerDesiredVisible = true;
        bannerRequestId += 1;
        await registerBannerListeners();
        await requestHomeBanner();
      }
    }

    return privacyOptionsRequired;
  });
}
