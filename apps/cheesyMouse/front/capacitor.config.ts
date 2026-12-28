import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.olamsys.cheesymouse",
  appName: "Cheesy Mouse",
  webDir: "dist",
  backgroundColor: "#24150f",
  plugins: { StatusBar: { backgroundColor: "#24150f", style: "LIGHT" } },
};

export default config;
