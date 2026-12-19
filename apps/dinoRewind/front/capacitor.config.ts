import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "mx.com.ochobitsmemories.dino.rewind",
  appName: "Dino Rewind",
  webDir: "dist",
  backgroundColor: "#071d28",
  plugins: {
    SplashScreen: { launchAutoHide: true, backgroundColor: "#071d28", showSpinner: false },
    Keyboard: { resize: "body" },
    StatusBar: { overlaysWebView: true, backgroundColor: "#071d28" }
  }
};

export default config;
