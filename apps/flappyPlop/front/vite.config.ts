import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ isSsrBuild }) => ({
  base: process.env.FLAPPY_BASE_PATH || "/",
  plugins: [react()],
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
}));
