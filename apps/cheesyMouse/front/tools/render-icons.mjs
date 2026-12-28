import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:4177/art/sprites/mouse.png");
  const targets = [
    { path: "public/art/icon-192.png", size: 192 },
    { path: "public/art/icon-512.png", size: 512 },
    { path: "public/art/icon-1024.png", size: 1024 },
    {
      path: "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png",
      size: 1024,
    },
  ];
  for (const [density, size, foreground] of [
    ["mdpi", 48, 108],
    ["hdpi", 72, 162],
    ["xhdpi", 96, 216],
    ["xxhdpi", 144, 324],
    ["xxxhdpi", 192, 432],
  ]) {
    const directory = `android/app/src/main/res/mipmap-${density}`;
    targets.push({ path: `${directory}/ic_launcher.png`, size });
    targets.push({
      path: `${directory}/ic_launcher_round.png`,
      size,
      round: true,
    });
    targets.push({
      path: `${directory}/ic_launcher_foreground.png`,
      size: foreground,
      foreground: true,
    });
  }
  for (const target of targets) {
    const data = await page.evaluate(async ({ size, round, foreground }) => {
      const load = (source) =>
        new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = reject;
          image.src = `http://127.0.0.1:4177/art/sprites/${source}.png`;
        });
      const [mouse, items] = await Promise.all([load("mouse"), load("items")]);
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext("2d", {
        alpha: Boolean(foreground || round),
      });
      if (round) {
        context.beginPath();
        context.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        context.clip();
      }
      if (!foreground) {
        const gradient = context.createRadialGradient(
          size * 0.4,
          size * 0.3,
          0,
          size * 0.5,
          size * 0.5,
          size * 0.8,
        );
        gradient.addColorStop(0, "#6c8750");
        gradient.addColorStop(1, "#223c2c");
        context.fillStyle = gradient;
        context.fillRect(0, 0, size, size);
        context.strokeStyle = "#dcb773";
        context.lineWidth = size * 0.025;
        context.beginPath();
        context.roundRect(
          size * 0.065,
          size * 0.065,
          size * 0.87,
          size * 0.87,
          size * 0.17,
        );
        context.stroke();
      }
      const padding = foreground ? 0.18 : 0.04;
      const extent = 1 - padding * 2;
      const cell = mouse.width / 8;
      context.drawImage(
        mouse,
        0,
        cell * 4,
        cell,
        cell,
        size * padding,
        size * padding,
        size * extent,
        size * extent,
      );
      const item = items.width / 8;
      context.drawImage(
        items,
        0,
        0,
        item,
        item,
        size * 0.48,
        size * 0.58,
        size * 0.39,
        size * 0.39,
      );
      return canvas.toDataURL("image/png").split(",")[1];
    }, target);
    await mkdir(dirname(target.path), { recursive: true });
    await writeFile(target.path, Buffer.from(data, "base64"));
  }
  console.log(
    `Rendered ${targets.length} web, Android and iOS icons from the original sprite atlases.`,
  );
} finally {
  await browser.close();
}
