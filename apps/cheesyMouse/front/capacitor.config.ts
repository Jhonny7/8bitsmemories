import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.olamsys.cheesymouse",
  appName: "Cheesy Mouse",
  webDir: "dist",
  backgroundColor: "#203529",
  plugins: { StatusBar: { backgroundColor: "#203529", style: "LIGHT" } },
};

export default config;
