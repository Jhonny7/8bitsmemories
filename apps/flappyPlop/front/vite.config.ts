import { copyFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

function publicLandingPage() {
  let outputDirectory = "";
  let sourceFile = "";

  return {
    name: "public-landing-page",
    configResolved(config: { root: string; build: { outDir: string }; command: string }) {
      sourceFile = resolve(config.root, "publicidad.html");
      outputDirectory = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      copyFileSync(sourceFile, resolve(outputDirectory, "publicidad.html"));
    }
  };
}

export default defineConfig(({ isSsrBuild, mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    base: process.env.FLAPPY_BASE_PATH || env.FLAPPY_BASE_PATH || "/",
    plugins: [react(), publicLandingPage()],
    server: {
      host: "0.0.0.0",
      port: 5190,
      proxy: { "/api": "http://localhost:8115", "/socket.io": { target: "http://localhost:8115", ws: true } }
    },
    build: {
      chunkSizeWarningLimit: 1800,
      rollupOptions: {
        output: {
          manualChunks: isSsrBuild ? undefined : { phaser: ["phaser"], react: ["react", "react-dom"], material: ["@mui/material"] }
        }
      }
    }
  };
});
