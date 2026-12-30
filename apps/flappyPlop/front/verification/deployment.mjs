import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const baseUrl = new URL(process.env.FLAPPY_BROWSER_URL || "http://127.0.0.1:8190/flappy-plop/");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"]
});

try {
  const context = await browser.newContext({ locale: "en-US" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));

  const document = await context.request.get(baseUrl.href);
  assert.equal(document.status(), 200);
  const html = await document.text();
  const resources = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map((match) => match[1]);
  assert(resources.length >= 5);
  for (const path of resources) {
    assert(path.startsWith(baseUrl.pathname));
    const response = await context.request.get(new URL(path, baseUrl).href);
    assert.equal(response.status(), 200, path);
    assert.match(response.headers()["content-type"], path.endsWith(".js") ? /javascript/ : /text\/css/, path);
  }

  const manifestResponse = await context.request.get(new URL("manifest.webmanifest", baseUrl).href);
  assert.match(manifestResponse.headers()["content-type"], /application\/manifest\+json/);
  const manifest = await manifestResponse.json();
  const icon = await context.request.get(new URL(manifest.icons[0].src, baseUrl).href);
  assert.equal(icon.status(), 200);
  assert.match(icon.headers()["content-type"], /image\/png/);
  assert.deepEqual([...Buffer.from(await icon.body()).subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);

  for (const path of ["assets/does-not-exist.js", "art/does-not-exist.png"]) {
    const response = await context.request.get(new URL(path, baseUrl).href);
    assert.equal(response.status(), 404, path);
  }

  await page.goto(new URL("publicidad", baseUrl).href);
  await page.evaluate(async (base) => {
    const cache = await caches.open("flappy-plop-pwa-v1");
    await cache.put(base, new Response("obsolete shell", { headers: { "Content-Type": "text/html" } }));
    await cache.put(new URL("assets/stale.js", base), new Response("<html></html>", { headers: { "Content-Type": "text/html" } }));
  }, baseUrl.href);

  await page.goto(baseUrl.href);
  await page.getByRole("button", { name: "Campaign", exact: true }).waitFor();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  assert.deepEqual(await page.evaluate(async () => (await caches.keys()).filter((key) => key.startsWith("flappy-plop-pwa-"))), ["flappy-plop-pwa-v2"]);

  await page.evaluate(async (base) => {
    const cache = await caches.open("flappy-plop-pwa-v2");
    await cache.put(base, new Response("obsolete shell", { headers: { "Content-Type": "text/html" } }));
  }, baseUrl.href);
  await page.reload();
  await page.getByRole("button", { name: "Campaign", exact: true }).waitFor();

  assert.equal(await page.evaluate(async () => {
    const response = await fetch(new URL("publicidad", location.href));
    if (!response.headers.get("Content-Type").includes("text/html")) return false;
    const cache = await caches.open("flappy-plop-pwa-v2");
    return (await cache.match(response.url)) === undefined;
  }), true);

  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: "Campaign", exact: true }).waitFor();
  assert.equal(await page.locator(".brand img").evaluate((image) => image.complete && image.naturalWidth > 0), true);
  assert.deepEqual(errors, []);
  console.log("PASS: production assets and MIME, manifest icon, missing resource 404, legacy cache cleanup, fresh navigation, HTML cache rejection and offline startup");
} finally {
  await browser.close();
}
