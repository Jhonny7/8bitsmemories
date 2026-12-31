import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ isSsrBuild }) => ({
  base: process.env.DINO_BASE_PATH || "/dino-rewind/",
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1700,
    rollupOptions: {
      output: {
        manualChunks: isSsrBuild ? undefined : { campaign: ["./src/game/catalog.ts"], phaser: ["phaser"], react: ["react", "react-dom"], material: ["@mui/material"] }
      }
    }
  },
  server: {
    proxy: { "/api": "http://localhost:3018" }
  }
}));
