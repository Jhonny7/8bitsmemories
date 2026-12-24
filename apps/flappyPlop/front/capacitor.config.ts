import type { CapacitorConfig } from "@capacitor/cli";
import { KeyboardResize } from "@capacitor/keyboard";

const config: CapacitorConfig = {
  appId: "mx.com.ochobitsmemories.flappy.plop",
  appName: "Flappy Plop",
  webDir: "dist",
  backgroundColor: "#102f43",
  android: { adjustMarginsForEdgeToEdge: "disable" },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      launchShowDuration: 1500,
      backgroundColor: "#102f43",
      showSpinner: false,
      androidScaleType: "CENTER_INSIDE"
    },
    Keyboard: { resize: KeyboardResize.Body, resizeOnFullScreen: false },
    StatusBar: { overlaysWebView: true, backgroundColor: "#102f43", style: "LIGHT" }
  }
};

export default config;
