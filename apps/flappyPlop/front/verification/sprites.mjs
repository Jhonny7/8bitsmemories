import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";

const destination = new URL("../artifacts/browser/sprites/", import.meta.url);
await mkdir(destination, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const errors = [];

try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, locale: "en-US" });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(process.env.FLAPPY_BROWSER_URL || "http://127.0.0.1:5190");
  await page.getByRole("button", { name: "Practice", exact: true }).waitFor();
  const animation = await page.evaluate(async () => {
    const frames = [...document.querySelector(".pixel-bird").querySelectorAll(".pixel-bird-frame")];
    const animations = frames.map((frame) => frame.getAnimations()[0]);
    animations.forEach((animation) => animation.pause());
    const visible = [];
    for (let column = 0; column < 8; column++) {
      animations.forEach((animation) => { animation.currentTime = column * 100 + 850; });
      visible.push(frames.filter((frame) => getComputedStyle(frame).opacity === "1").length);
    }
    return visible;
  });
  assert.deepEqual(animation, Array(8).fill(1));
  await page.emulateMedia({ reducedMotion: "reduce" });
  const reducedFrames = await page.locator(".pixel-bird").first().locator(".pixel-bird-frame").evaluateAll((frames) =>
    frames.filter((frame) => getComputedStyle(frame).opacity === "1").length,
  );
  assert.equal(reducedFrames, 1);
  await page.emulateMedia({ reducedMotion: "no-preference" });

  const geometry = await page.evaluate(async () => {
    const { characterGeometry } = await import("/src/game/characterFrames.ts");
    const report = [];
    for (const [name, data] of Object.entries(characterGeometry)) {
      for (const [key, frame] of Object.entries(data.frames)) {
        const x = data.originX - frame.anchorX;
        const y = data.originY - frame.anchorY;
        if (x < 2 || y < 2 || x + frame.w > data.cellWidth - 2 || y + frame.h > data.cellHeight - 2) {
          throw new Error(`${name}/${key}: clipped character`);
        }
      }
      report.push({ name, frames: Object.keys(data.frames).length, distinct: data.metrics.map((row) => row.completeFrames.length) });
    }
    return report;
  });
  assert.equal(geometry.reduce((sum, sheet) => sum + sheet.frames, 0), 336);
  assert(geometry.every((sheet) => sheet.distinct.every((count) => count >= 6)));

  await page.evaluate(async (sharedModule) => {
    const { mountGame } = await import("/src/game/runtime.ts");
    const { createMatch } = await import(sharedModule);
    document.querySelector("#root").style.display = "none";
    const host = document.createElement("div");
    host.style.cssText = "position:fixed;inset:0;width:960px;height:540px";
    document.body.append(host);
    const state = createMatch(29, "mexico", [{ id: "visual", alias: "visual", birdId: "pigeon" }]);
    state.phase = "playing";
    state.timeMs = 4800;
    state.players[0].x = 230;
    state.players[0].y = 270;
    state.players[0].animation = "flap";
    state.obstacles = [];
    state.events = [];
    window.spriteReview = { state, runtime: mountGame(host) };
    window.spriteReview.runtime.setSnapshot(state, "visual");
  }, `/@fs${new URL("../../shared/simulation.ts", import.meta.url).pathname}`);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: new URL("mexico-scale.png", destination).pathname });

  const occlusion = await page.evaluate(async () => {
    const { state, runtime } = window.spriteReview;
    const canvas = document.querySelector("canvas");
    const pixels = () => {
      const copy = document.createElement("canvas");
      copy.width = 960;
      copy.height = 540;
      const context = copy.getContext("2d");
      context.drawImage(canvas, 0, 0);
      return [...context.getImageData(275, 456, 10, 9).data];
    };
    state.npcs = [];
    runtime.setSnapshot(state, "visual");
    await new Promise((resolve) => setTimeout(resolve, 120));
    const empty = pixels();
    for (let type = 0; type < 11; type++) {
      state.npcs = [{ id: 100 + type, type, x: 280, y: 436, vx: 30, feeder: false, hitBy: null, hitAt: -10000, radius: 19 }];
      runtime.setSnapshot(state, "visual");
      await new Promise((resolve) => setTimeout(resolve, 120));
      if (pixels().some((value, index) => value !== empty[index])) return false;
    }
    return true;
  });
  assert(occlusion, "Pedestrians must remain behind the opaque flowerpot");

  await page.setViewportSize({ width: 1120, height: 1450 });
  await page.evaluate(async () => {
    const { runtime } = window.spriteReview;
    runtime.destroy();
    const { characterGeometry, characterMaskPath } = await import("/src/game/characterFrames.ts");
    document.body.replaceChildren();
    document.body.style.cssText = "margin:0;background:#e6eccc";
    for (const name of ["birds", "poses", "feeding-women", "pedestrians", "npcs"]) {
      const data = characterGeometry[name];
      const table = document.createElement("section");
      table.style.cssText = "display:grid;grid-template-columns:repeat(8,140px);width:1120px";
      for (let row = 0; row < data.rows; row++) {
        for (let column = 0; column < 8; column++) {
          const frame = data.frames[`${row}-${column}`];
          const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          svg.setAttribute("viewBox", `0 0 ${data.cellWidth} ${data.cellHeight}`);
          svg.style.cssText = "width:140px;height:130px;border:1px solid #bad0ae;box-sizing:border-box;image-rendering:pixelated";
          const id = `${name}-${row}-${column}`;
          svg.innerHTML = `<g transform="translate(${data.originX - frame.anchorX} ${data.originY - frame.anchorY})"><defs><clipPath id="${id}"><path d="${characterMaskPath(frame)}"/></clipPath></defs><image href="/art/${name}.png" width="${data.width}" height="${data.height}" x="${-frame.x}" y="${-frame.y}" clip-path="url(#${id})"/></g>`;
          table.append(svg);
        }
      }
      table.dataset.sheet = name;
      document.body.append(table);
    }
    await Promise.all([...document.images].map((image) => image.decode()));
    await new Promise((resolve) => setTimeout(resolve, 300));
  });
  for (const name of ["birds", "poses", "feeding-women", "pedestrians", "npcs"]) {
    await page.locator(`[data-sheet="${name}"]`).screenshot({ path: new URL(`${name}.png`, destination).pathname });
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ frames: 336, menuSingleFrame: true, reducedMotion: true, flowerpotOcclusion: occlusion, errors }));
} finally {
  await browser.close();
}
