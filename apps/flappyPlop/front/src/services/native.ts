import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Keyboard } from "@capacitor/keyboard";
import { ScreenOrientation } from "@capacitor/screen-orientation";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";

let initialized = false;
let playing = false;

export async function initializeNative(): Promise<void> {
  if (initialized || !Capacitor.isNativePlatform()) return;
  initialized = true;
  await Promise.allSettled([
    StatusBar.setStyle({ style: Style.Light }),
    StatusBar.setBackgroundColor({ color: "#102f43" }),
    StatusBar.setOverlaysWebView({ overlay: true }),
    Keyboard.setAccessoryBarVisible({ isVisible: true }),
    ScreenOrientation.lock({ orientation: "portrait" })
  ]);
  await App.addListener("appStateChange", ({ isActive }) => {
    window.dispatchEvent(new CustomEvent("plop:app-state", { detail: { isActive } }));
  });
  await App.addListener("backButton", () => {
    window.dispatchEvent(new CustomEvent("plop:back", { detail: { playing } }));
  });
  await SplashScreen.hide().catch(() => undefined);
}

export async function setGameMode(active: boolean): Promise<void> {
  playing = active;
  document.documentElement.classList.toggle("is-playing", active);
  if (!Capacitor.isNativePlatform()) return;
  if (active) {
    await Promise.allSettled([
      Keyboard.hide(),
      StatusBar.hide(),
      ScreenOrientation.lock({ orientation: "portrait" })
    ]);
    return;
  }
  await Promise.allSettled([
    StatusBar.show(),
    StatusBar.setOverlaysWebView({ overlay: true }),
    ScreenOrientation.lock({ orientation: "portrait" })
  ]);
}
