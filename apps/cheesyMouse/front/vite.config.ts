import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";

function offline(): Plugin {
  return {
    name: "cheesy-mouse-offline",
    async closeBundle() {
      const collect = async (directory: string): Promise<string[]> => {
        const entries = await readdir(directory, { withFileTypes: true });
        const paths = await Promise.all(
          entries.map((entry) =>
            entry.isDirectory()
              ? collect(join(directory, entry.name))
              : Promise.resolve([join(directory, entry.name)]),
          ),
        );
        return paths.flat();
      };
      const files = (await collect("dist")).filter(
        (path) => !path.endsWith("sw.js"),
      );
      const hash = createHash("sha256");
      for (const file of files.sort()) hash.update(await readFile(file));
      const version = hash.digest("hex").slice(0, 12);
      const urls = files.map((file) => "./" + file.slice(5));
      const source = `const CACHE = 'cheesy-mouse-${version}';
const FILES = ${JSON.stringify(urls)};
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('cheesy-mouse-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request, { ignoreVary: true }).then(cached => cached || fetch(event.request).catch(() => event.request.mode === 'navigate' ? caches.match('./index.html', { ignoreVary: true }) : Response.error())));
});`;
      await writeFile("dist/sw.js", source);
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), offline()],
  server: { host: "127.0.0.1", port: 5177, strictPort: true },
  preview: { host: "127.0.0.1", port: 4177, strictPort: true },
  build: {
    target: "es2022",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("/node_modules/")) return;
          if (id.includes("/@mui/") || id.includes("/@emotion/"))
            return "drawers";
          if (
            id.includes("/react/") ||
            id.includes("/react-dom/") ||
            id.includes("/scheduler/")
          )
            return "react";
          if (id.includes("/common-lib/")) return "common";
          return "vendor";
        },
      },
    },
  },
});
