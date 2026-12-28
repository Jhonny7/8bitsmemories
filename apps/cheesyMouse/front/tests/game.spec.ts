import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { defaultProgress } from "../src/models/storage";
import type { Action, Direction, Level } from "../../shared/types";

const solutions: Record<number, { solution: Action[]; optimalMoves: number }> =
  JSON.parse(
    readFileSync(
      new URL("../public/levels/solutions.json", import.meta.url),
      "utf8",
    ),
  );
const keyboard: Record<Direction, string> = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
};

async function setup(page: Page, reducedEffects = true) {
  const progress = defaultProgress("en");
  progress.settings.animationSpeed = 60;
  progress.settings.reducedEffects = reducedEffects;
  await page.addInitScript((saved) => {
    if (!localStorage.getItem("cheesy-mouse.save.v1"))
      localStorage.setItem("cheesy-mouse.save.v1", JSON.stringify(saved));
  }, progress);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Follow the cheese." }),
  ).toBeVisible();
}

async function step(page: Page, action: Action) {
  await expect(page.locator(".game-view")).toHaveAttribute(
    "data-busy",
    "false",
  );
  const moves = Number(
    await page.locator(".move-counter strong").textContent(),
  );
  await expect(page.locator(".game-board canvas")).toHaveAttribute(
    "data-ready",
    "true",
  );
  if (action.startsWith("jump:")) {
    await page.keyboard.down("b");
    await page.keyboard.press(keyboard[action.slice(5) as Direction]);
    await page.keyboard.up("b");
  } else if (action.startsWith("pull:")) {
    await page.keyboard.down("x");
    await page.keyboard.press(keyboard[action.slice(5) as Direction]);
    await page.keyboard.up("x");
  } else await page.keyboard.press(keyboard[action as Direction]);
  await expect
    .poll(async () =>
      Number(await page.locator(".move-counter strong").textContent()),
    )
    .toBeGreaterThan(moves);
  await expect(page.locator(".game-view")).toHaveAttribute(
    "data-busy",
    "false",
  );
}

async function waitOffline(page: Page) {
  await page.waitForFunction(
    () => navigator.serviceWorker.controller !== null,
    { timeout: 30000 },
  );
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    if (!registration.active) throw new Error("No active worker");
  });
}

test("all 30 levels play through the real UI, unlock sequentially and retain all 90 stars", async ({
  page,
}) => {
  test.setTimeout(600000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await setup(page);
  await page.getByRole("button", { name: "Let’s play", exact: true }).click();
  for (let id = 1; id <= 30; id++) {
    await expect(page.locator(".game-view")).toBeVisible();
    if (id === 1 || id === 14) {
      await page.setViewportSize({ width: 390, height: 844 });
      await expect(page.locator(".game-board canvas")).toHaveAttribute(
        "data-ready",
        "true",
      );
      await page.waitForTimeout(250);
      await page.screenshot({ path: "../artifacts/retro-campaign-mobile.png" });
      await page.setViewportSize({ width: 1440, height: 1050 });
    }
    for (const direction of solutions[id].solution) await step(page, direction);
    await expect(
      page.getByRole("heading", { name: "Home, sweet cheese!" }),
    ).toBeVisible();
    const stored = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("cheesy-mouse.save.v1")!),
    );
    expect(stored.results[id].stars).toBe(3);
    expect(stored.results[id].bestSteps).toBe(solutions[id].optimalMoves);
    if (id < 30) {
      expect(stored.unlocked).toContain(id + 1);
      await page
        .getByRole("button", { name: "Next adventure", exact: true })
        .click();
    }
  }
  await page.getByRole("button", { name: "Levels", exact: true }).click();
  await page.reload();
  await expect(page.locator(".topbar-stars")).toHaveText("star90");
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("cheesy-mouse.save.v1")!),
  );
  expect(Object.keys(stored.results)).toHaveLength(30);
  expect(errors).toEqual([]);
});

async function playground(
  page: Page,
  jump = false,
  hazard = false,
  pull = false,
) {
  const level: Level = {
    schemaVersion: 1,
    id: 100,
    nameKey: "editor.customName",
    descriptionKey: "editor.customDescription",
    world: 1,
    theme: "garden",
    difficulty: 1,
    width: 7,
    height: 7,
    terrain: [
      "#######",
      jump ? "#.~...#" : "#.....#",
      "#.....#",
      "#.....#",
      "#.....#",
      "#.....#",
      "#######",
    ],
    start: { x: pull ? 2 : 1, y: 1 },
    exit: { x: 5, y: 5 },
    entities: [
      { id: "cheese", type: "cheese", x: 5, y: 5 },
      ...(pull ? [{ id: "box", type: "box" as const, x: 1, y: 1 }] : []),
      ...(hazard ? [{ id: "trap", type: "trap" as const, x: 3, y: 1 }] : []),
    ],
    objective: "collect_all_and_exit",
    rules: { allowUndo: true, allowJump: jump, allowPull: pull },
    scoring: { optimalMoves: null, twoStarMoves: null },
    nextLevel: null,
  };
  await page
    .locator(".game-menu, .mobile-nav")
    .getByRole("button", { name: "Level studio", exact: true })
    .filter({ visible: true })
    .click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "controls.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(level)),
  });
  await page.getByRole("button", { name: "Playtest", exact: true }).click();
  await expect(page.locator(".game-board canvas")).toHaveAttribute(
    "data-ready",
    "true",
  );
}

async function restartFromSettings(page: Page) {
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Restart", exact: true }).click();
  await expect(page.locator(".move-counter strong")).toHaveText("0");
}

test("joystick and swipe move; undo is absent even for imports; settings owns restart and single steps", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page);
  await playground(page);
  await expect(
    page.getByRole("button", { name: "Undo", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Restart", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator(".jump-button")).toBeVisible();
  await expect(page.locator(".jump-button")).toBeDisabled();
  await expect(page.locator(".pull-button")).toBeVisible();
  await expect(page.locator(".pull-button")).toBeDisabled();
  await page.locator(".virtual-joystick").click({ position: { x: 95, y: 59 } });
  await expect(page.locator(".game-view")).toHaveAttribute(
    "data-busy",
    "false",
  );
  await expect(page.locator(".move-counter strong")).toHaveText("1");
  await page.keyboard.press("z");
  await page.keyboard.press("Backspace");
  await expect(page.locator(".move-counter strong")).toHaveText("1");
  const board = (await page.locator(".game-board").boundingBox())!;
  await page.mouse.move(
    board.x + board.width * 0.25,
    board.y + board.height * 0.25,
  );
  await page.mouse.down();
  await page.mouse.move(
    board.x + board.width * 0.6,
    board.y + board.height * 0.25,
  );
  await page.mouse.up();
  await expect(page.locator(".move-counter strong")).toHaveText("2");
  await restartFromSettings(page);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByLabel("Move one step per gesture").check();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page
    .getByRole("button", { name: "Keep exploring", exact: true })
    .click();
  await page.keyboard.down("ArrowRight");
  await expect(page.locator(".move-counter strong")).toHaveText("1");
  await page.waitForTimeout(300);
  await expect(page.locator(".move-counter strong")).toHaveText("1");
  await page.keyboard.up("ArrowRight");
});

test("B jumps in the aimed direction and defeat only permits retry", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page);
  await playground(page, true, true);
  const stick = (await page.locator(".virtual-joystick").boundingBox())!;
  const button = (await page.locator(".jump-button").boundingBox())!;
  expect(stick.x + stick.width).toBeLessThan(button.x);
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".move-counter strong")).toHaveText("0");
  await page
    .getByRole("button", {
      name: "Jump over one tile (B or Space)",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: "Every mouse gets another try." }),
  ).toBeVisible();
  await expect(page.locator(".move-counter strong")).toHaveText("2");
  await expect(
    page.getByRole("button", { name: "Undo", exact: true }),
  ).toHaveCount(0);
  await page.keyboard.press("z");
  await expect(page.locator(".move-counter strong")).toHaveText("2");
  await page
    .getByRole("button", { name: "Try a new route", exact: true })
    .click();
  await expect(page.locator(".move-counter strong")).toHaveText("0");
});

test("B and the joystick support two simultaneous touches and directional keyboard jumps", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page);
  await playground(page, true);
  await page.waitForTimeout(300);
  const stick = (await page.locator(".virtual-joystick").boundingBox())!;
  const button = (await page.locator(".jump-button").boundingBox())!;
  const client = await context.newCDPSession(page);
  const aim = {
    id: 0,
    x: stick.x + stick.width / 2 + 40,
    y: stick.y + stick.height / 2,
  };
  const jump = {
    id: 1,
    x: button.x + button.width / 2,
    y: button.y + button.height / 2,
  };
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [aim],
  });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [aim, jump],
  });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [aim],
  });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(page.locator(".move-counter strong")).toHaveText("2");
  await expect(page.locator(".game-view")).toHaveAttribute(
    "data-busy",
    "false",
  );
  await step(page, "jump:down");
  await expect(page.locator(".move-counter strong")).toHaveText("4");
  await client.detach();
});

test("jump controls keep left and right placement on small phones and landscape", async ({
  page,
}) => {
  await setup(page);
  await playground(page, true);
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 844, height: 390 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.waitForTimeout(200);
    const stick = (await page.locator(".virtual-joystick").boundingBox())!;
    const jump = (await page.locator(".jump-button").boundingBox())!;
    const pull = (await page.locator(".pull-button").boundingBox())!;
    expect(stick.x + stick.width).toBeLessThan(pull.x);
    expect(pull.x + pull.width).toBeLessThanOrEqual(jump.x);
    expect(jump.x + jump.width).toBeLessThanOrEqual(viewport.width);
    expect(jump.y + jump.height).toBeLessThanOrEqual(viewport.height);
    expect(stick.y + stick.height).toBeLessThanOrEqual(viewport.height);
  }
  await page.screenshot({ path: "../artifacts/retro-jump-mobile.png" });
});

test("Ubuntu is loaded locally for app text and controls", async ({ page }) => {
  await setup(page);
  await page.evaluate(() => document.fonts.ready);
  const fonts = await page
    .locator("body, h1, .button, .brand strong")
    .evaluateAll((elements) =>
      elements.map((element) => getComputedStyle(element).fontFamily),
    );
  expect(fonts.every((font) => font.includes("Ubuntu"))).toBe(true);
  expect(
    await page.evaluate(
      () =>
        [...document.fonts].filter(
          (font) => font.family.includes("Ubuntu") && font.status === "loaded",
        ).length,
    ),
  ).toBe(2);
});

test("A recovers a wall-jammed crate without rewinding steps and B stays visible when unavailable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page);
  await playground(page, false, false, true);
  await expect(page.locator(".pull-button")).toBeEnabled();
  await expect(page.locator(".jump-button")).toBeVisible();
  await expect(page.locator(".jump-button")).toBeDisabled();
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator(".move-counter strong")).toHaveText("0");
  await page
    .getByRole("button", { name: "Pull crate (X or Shift)", exact: true })
    .click();
  await expect(page.locator(".move-counter strong")).toHaveText("1");
  await expect(page.locator(".game-view [aria-live]")).toContainText(
    "column 4, row 2",
  );
  await expect(page.locator(".game-view")).toHaveAttribute(
    "data-busy",
    "false",
  );
  await page.keyboard.press("x");
  await expect(page.locator(".move-counter strong")).toHaveText("2");
  await expect(page.locator(".game-view")).toHaveAttribute(
    "data-busy",
    "false",
  );
  await page.keyboard.down("Shift");
  await page.keyboard.press("d");
  await page.keyboard.up("Shift");
  await expect(page.locator(".move-counter strong")).toHaveText("3");
  await expect(page.locator(".game-view")).toHaveAttribute(
    "data-busy",
    "false",
  );
  await page.keyboard.press("z");
  await page.keyboard.press("b");
  await expect(page.locator(".move-counter strong")).toHaveText("3");
  await page.screenshot({ path: "../artifacts/pull-recovery-mobile.png" });
});

test("holding A with the joystick pulls continuously and release stops the next action", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page);
  await playground(page, false, false, true);
  await page.waitForTimeout(300);
  const stick = (await page.locator(".virtual-joystick").boundingBox())!;
  const button = (await page.locator(".pull-button").boundingBox())!;
  const client = await context.newCDPSession(page);
  const grab = {
    id: 1,
    x: button.x + button.width / 2,
    y: button.y + button.height / 2,
  };
  const aim = {
    id: 0,
    x: stick.x + stick.width / 2 + 40,
    y: stick.y + stick.height / 2,
  };
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [grab],
  });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [grab, aim],
  });
  await expect(page.locator(".move-counter strong")).toHaveText("3");
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [aim],
  });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(page.locator(".game-view")).toHaveAttribute(
    "data-busy",
    "false",
  );
  await page.waitForTimeout(250);
  await expect(page.locator(".move-counter strong")).toHaveText("3");
  await client.detach();
});

test("settings persist language, text size and controls; reset requires an explicit confirmation", async ({
  page,
}) => {
  await setup(page);
  await page
    .locator(".topbar")
    .getByRole("button", { name: "Settings" })
    .click();
  await page.getByLabel("Language", { exact: true }).selectOption("es");
  await expect(
    page.getByRole("heading", { name: "Ponte a gusto." }),
  ).toBeVisible();
  const textSize = page.getByRole("slider", { name: /Tamaño del texto/ });
  await textSize.press("Home");
  for (let i = 0; i < 8; i++) await textSize.press("ArrowRight");
  await page.getByLabel("Controles de movimiento").selectOption("swipe");
  await page.getByLabel("Reducir efectos visuales").check();
  await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Sigue el queso." }),
  ).toBeVisible();
  expect(await page.locator("html").getAttribute("lang")).toBe("es");
  expect(
    await page
      .locator("html")
      .evaluate((element) => getComputedStyle(element).fontSize),
  ).toBe("20px");
  await page
    .locator(".topbar")
    .getByRole("button", { name: "Configuración" })
    .click();
  await page
    .getByRole("button", { name: "Borrar progreso local", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "¿Empezar una aventura nueva?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Ponte a gusto." }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Borrar progreso local", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Borrar mi progreso", exact: true })
    .click();
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("cheesy-mouse.save.v1")!),
  );
  expect(saved.unlocked).toEqual([1]);
  expect(saved.settings.language).toBe("es");
});

test("studio edits, undo/redo, JSON import/export, solver replay and playtest use the real engine", async ({
  page,
}) => {
  await setup(page);
  await page
    .locator(".game-menu")
    .getByRole("button", { name: "Level studio", exact: true })
    .click();
  await page.getByRole("button", { name: "Cheese", exact: true }).click();
  await page
    .getByRole("button", { name: "Column 2, row 2", exact: true })
    .click();
  await expect(page.locator(".entity-list button")).toHaveCount(2);
  await page.getByRole("button", { name: "Undo edit", exact: true }).click();
  await expect(page.locator(".entity-list button")).toHaveCount(1);
  await page.getByRole("button", { name: "Redo edit", exact: true }).click();
  await expect(page.locator(".entity-list button")).toHaveCount(2);
  await page
    .getByRole("button", { name: "Find optimal route", exact: true })
    .click();
  await expect(page.locator(".editor-result")).toContainText("Optimal route:");
  await page
    .getByRole("button", { name: "Watch solution", exact: true })
    .click();
  await expect(page.locator(".game-board")).toHaveClass(/won/);
  await page.getByRole("button", { name: "Duplicate", exact: true }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export JSON", exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("level_032.json");
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream!) chunks.push(Buffer.from(chunk));
  const exported = JSON.parse(Buffer.concat(chunks).toString());
  expect(exported.scoring.optimalMoves).toBeGreaterThan(0);
  await page.getByRole("button", { name: "New", exact: true }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "level.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(exported)),
  });
  await expect(page.locator(".entity-list button")).toHaveCount(2);
  await page.getByRole("button", { name: "Playtest", exact: true }).click();
  await expect(page.locator(".game-title")).toContainText("Studio playtest");
  await page
    .getByRole("button", { name: "Back to studio", exact: true })
    .last()
    .click();
  await expect(
    page.getByRole("heading", { name: "Little puzzle studio." }),
  ).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({
    name: "broken.json",
    mimeType: "application/json",
    buffer: Buffer.from("{broken"),
  });
  await expect(page.locator(".editor-result")).toContainText(
    "Invalid JSON syntax",
  );
  await expect(page.locator(".entity-list button")).toHaveCount(2);
});

test("whole board stays visible at phone, small phone, landscape, large text and desktop sizes", async ({
  page,
}) => {
  await setup(page);
  await page.screenshot({
    path: "../artifacts/home-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Let’s play", exact: true }).click();
  for (const size of [
    { width: 390, height: 844 },
    { width: 320, height: 568 },
    { width: 844, height: 390 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(size);
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    const board = await page.locator(".game-board").boundingBox();
    const controls = await page.locator(".game-controls").boundingBox();
    expect(board!.x).toBeGreaterThanOrEqual(0);
    expect(board!.y).toBeGreaterThanOrEqual(0);
    expect(board!.x + board!.width).toBeLessThanOrEqual(size.width + 1);
    expect(board!.y + board!.height).toBeLessThanOrEqual(size.height + 1);
    expect(controls!.y + controls!.height).toBeLessThanOrEqual(size.height + 1);
    if (size.height > 500)
      expect(board!.y + board!.height).toBeLessThanOrEqual(controls!.y + 1);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  await page.screenshot({
    path: "../artifacts/game-mobile.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("slider", { name: /Text size/ }).press("End");
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page
    .getByRole("button", { name: "Keep exploring", exact: true })
    .click();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollHeight <= innerHeight + 1,
    ),
  ).toBe(true);
});

test("game, level catalog, worker solver and audio all work after an offline reload", async ({
  page,
  context,
}) => {
  await setup(page);
  await waitOffline(page);
  const audio = await page.evaluate(async () => {
    const context = new AudioContext();
    const themes = [
      "garden",
      "pantry",
      "sewer",
      "freezer",
      "factory",
      "mansion",
    ];
    const index: Array<{ name: string }> = await (
      await fetch("audio/feedback/index.json")
    ).json();
    const names = [
      ...themes.map((name) => `audio/${name}.wav`),
      ...index.map((entry) => `audio/feedback/${entry.name}.wav`),
    ];
    const decoded = [];
    for (const name of names) {
      const response = await fetch(name);
      const buffer = await context.decodeAudioData(
        await response.arrayBuffer(),
      );
      let peak = 0;
      for (const sample of buffer.getChannelData(0))
        peak = Math.max(peak, Math.abs(sample));
      decoded.push({ duration: buffer.duration, peak });
    }
    await context.close();
    return decoded;
  });
  expect(audio).toHaveLength(30);
  expect(audio.filter((clip) => clip.duration > 15)).toHaveLength(6);
  for (const clip of audio.slice(6)) {
    expect(clip.peak).toBeGreaterThan(0.1);
    expect(clip.peak).toBeLessThan(1);
    expect(clip.duration).toBeGreaterThan(0.1);
  }
  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Follow the cheese." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Let’s play", exact: true }).click();
  for (const direction of solutions[1].solution) await step(page, direction);
  await expect(
    page.getByRole("heading", { name: "Home, sweet cheese!" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Next adventure", exact: true })
    .click();
  await expect(page.locator(".game-title")).toContainText(
    "Keep the passage clear",
  );
  await page
    .getByRole("button", { name: "Levels", exact: true })
    .last()
    .click();
  await page
    .locator(".game-menu")
    .getByRole("button", { name: "Level studio", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Find optimal route", exact: true })
    .click();
  await expect(page.locator(".editor-result")).toContainText("Optimal route:");
});

test("web and native icons use the original character artwork at install sizes", async ({
  page,
}) => {
  await setup(page);
  const dimensions = await page.evaluate(async () => {
    return Promise.all(
      [192, 512, 1024].map(
        (size) =>
          new Promise((resolve) => {
            const image = new Image();
            image.onload = () =>
              resolve({
                width: image.naturalWidth,
                height: image.naturalHeight,
              });
            image.onerror = () => resolve(null);
            image.src = `art/icon-${size}.png`;
          }),
      ),
    );
  });
  expect(dimensions).toEqual(
    [192, 512, 1024].map((size) => ({ width: size, height: size })),
  );
});

test("characters and items animate actual atlas frames without advancing logical turns", async ({
  page,
}) => {
  await setup(page, false);
  await page.getByRole("button", { name: "Let’s play", exact: true }).click();
  await expect(page.locator(".game-board canvas")).toHaveAttribute(
    "data-ready",
    "true",
  );
  const opening: Level = JSON.parse(
    readFileSync(
      new URL("../public/levels/level_001.json", import.meta.url),
      "utf8",
    ),
  );
  const hashes = async () =>
    page.locator(".game-board canvas").evaluate((canvas, level) => {
      const image = canvas as HTMLCanvasElement;
      const context = image.getContext("2d")!;
      const logicalWidth = level.width * 64 + 36;
      const logicalHeight = level.height * 64 + 36;
      const scale = Math.min(
        image.width / logicalWidth,
        image.height / logicalHeight,
      );
      const ox = (image.width - logicalWidth * scale) / 2;
      const oy = (image.height - logicalHeight * scale) / 2;
      return [level.start].map((point) => {
        const data = context.getImageData(
          ox + (18 + point.x * 64) * scale,
          oy + (18 + point.y * 64) * scale,
          64 * scale,
          64 * scale,
        ).data;
        let hash = 0;
        for (let i = 0; i < data.length; i += 4)
          hash =
            ((hash << 5) -
              hash +
              data[i] +
              data[i + 1] * 7 +
              data[i + 2] * 13) |
            0;
        return hash;
      });
    }, opening);
  const before = await hashes();
  await expect.poll(hashes).not.toEqual(before);
  await expect(page.locator(".move-counter strong")).toHaveText("0");
  await page.screenshot({ path: "../artifacts/game-sprites-desktop.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: "../artifacts/game-sprites-mobile.png" });
});

test("one joystick hold walks sequential cells, steers, stops at walls and resets on release", async ({
  page,
}) => {
  await setup(page);
  await playground(page);
  await page.waitForTimeout(300);
  const stick = await page.locator(".virtual-joystick").boundingBox();
  const cx = stick!.x + stick!.width / 2;
  const cy = stick!.y + stick!.height / 2;
  await page.mouse.move(cx + 40, cy);
  await page.mouse.down();
  await expect(page.locator(".move-counter strong")).toHaveText("4");
  await page.waitForTimeout(250);
  await expect(page.locator(".move-counter strong")).toHaveText("4");
  await page.mouse.move(cx, cy);
  await expect(page.locator(".game-view")).toHaveAttribute(
    "data-busy",
    "false",
  );
  await page.waitForTimeout(150);
  await expect(page.locator(".move-counter strong")).toHaveText("4");
  await page.mouse.move(cx, cy + 40);
  await expect
    .poll(async () =>
      Number(await page.locator(".move-counter strong").textContent()),
    )
    .toBeGreaterThan(4);
  await page.mouse.up();
  await expect(page.locator(".virtual-joystick")).not.toHaveClass(/is-active/);
  await expect(page.locator(".game-view")).toHaveAttribute(
    "data-busy",
    "false",
  );
  const stopped = await page.locator(".move-counter strong").textContent();
  await page.waitForTimeout(300);
  await expect(page.locator(".move-counter strong")).toHaveText(stopped!);
});

test("holding a key walks repeatedly and pause or blur clears held input", async ({
  page,
}) => {
  await setup(page);
  await playground(page);
  await expect(page.locator(".game-board canvas")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await page.keyboard.down("ArrowRight");
  await expect(page.locator(".move-counter strong")).toHaveText("4");
  await page.keyboard.up("ArrowRight");
  await page.keyboard.down("ArrowDown");
  await page.keyboard.press("Escape");
  await page.keyboard.up("ArrowDown");
  await expect(
    page.getByRole("heading", { name: "A little breather." }),
  ).toBeVisible();
  const paused = await page.locator(".move-counter strong").textContent();
  await page.waitForTimeout(250);
  await expect(page.locator(".move-counter strong")).toHaveText(paused!);
  await page
    .getByRole("button", { name: "Keep exploring", exact: true })
    .click();
  await restartFromSettings(page);
  await page.keyboard.down("ArrowRight");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.keyboard.up("ArrowRight");
  await expect(
    page.getByRole("heading", { name: "A little breather." }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Keep exploring", exact: true })
    .click();
  const resumed = await page.locator(".move-counter strong").textContent();
  await page.waitForTimeout(250);
  await expect(page.locator(".move-counter strong")).toHaveText(resumed!);
});

for (const hazard of ["trap", "cat", "fall", "loop"] as const) {
  test(`${hazard} plays its contact sound and visible reaction before the defeat drawer`, async ({
    page,
  }) => {
    const level = JSON.parse(
      readFileSync(
        new URL("../public/levels/level_002.json", import.meta.url),
        "utf8",
      ),
    );
    level.id = 100;
    level.width = 7;
    level.height = 7;
    level.start = { x: 1, y: 1 };
    level.rules = { allowUndo: false, allowJump: false };
    level.scoring = { optimalMoves: null, twoStarMoves: null };
    level.nextLevel = null;
    level.terrain = [
      "#######",
      "#.....#",
      "#.....#",
      "#.....#",
      "#.....#",
      "#.....#",
      "#######",
    ];
    level.entities = [{ id: "cheese", type: "cheese", x: 5, y: 5 }];
    level.exit = { x: 5, y: 1 };
    if (hazard === "trap")
      level.entities.push({ id: "trap", type: "trap", x: 2, y: 1 });
    if (hazard === "cat")
      level.entities.push({
        id: "cat",
        type: "cat",
        x: 3,
        y: 1,
        route: [
          { x: 3, y: 1 },
          { x: 2, y: 1 },
        ],
      });
    if (hazard === "fall") {
      level.terrain[1] = "#..~..#";
      level.entities.push(
        { id: "plate", type: "plate", x: 2, y: 1, targets: ["bridge"] },
        { id: "bridge", type: "bridge", x: 3, y: 1 },
      );
    }
    if (hazard === "loop") {
      level.terrain[1] = "#.>v..#";
      level.terrain[2] = "#.^<..#";
    }
    await page.addInitScript(() => {
      const urls = new WeakMap<ArrayBuffer, string>();
      const buffers = new WeakMap<AudioBuffer, string>();
      const originalFetch = window.fetch;
      window.fetch = async (...args) => {
        const response = await originalFetch(...args);
        const originalArrayBuffer = response.arrayBuffer.bind(response);
        response.arrayBuffer = async () => {
          const data = await originalArrayBuffer();
          urls.set(data, String(args[0]));
          return data;
        };
        return response;
      };
      const decode = AudioContext.prototype.decodeAudioData;
      AudioContext.prototype.decodeAudioData = function (data) {
        const url = urls.get(data) ?? "";
        return decode.call(this, data).then((buffer) => {
          buffers.set(buffer, url);
          return buffer;
        });
      };
      const create = AudioContext.prototype.createBufferSource;
      const played: Array<{ url: string; at: number }> = [];
      Object.assign(window, { feedbackPlayed: played });
      AudioContext.prototype.createBufferSource = function () {
        const source = create.call(this);
        const start = source.start.bind(source);
        source.start = (...args) => {
          played.push({
            url: buffers.get(source.buffer!) ?? "",
            at: performance.now(),
          });
          start(...args);
        };
        return source;
      };
    });
    await setup(page, false);
    await page
      .locator(".game-menu")
      .getByRole("button", { name: "Level studio", exact: true })
      .click();
    await page.locator('input[type="file"]').setInputFiles({
      name: "hazard.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(level)),
    });
    await page.getByRole("button", { name: "Playtest", exact: true }).click();
    await expect(page.locator(".game-board canvas")).toHaveAttribute(
      "data-ready",
      "true",
    );
    if (hazard === "fall") await step(page, "right");
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(".game-board")).toHaveClass(/lost/);
    await expect(page.locator(".game-view")).toHaveAttribute(
      "data-busy",
      "true",
    );
    const defeat = page.getByRole("heading", {
      name: "Every mouse gets another try.",
    });
    await expect(defeat).not.toBeVisible();
    await page.waitForTimeout(250);
    await expect(defeat).not.toBeVisible();
    await expect
      .poll(async () =>
        page.evaluate((name) => {
          const played = (
            window as unknown as { feedbackPlayed: Array<{ url: string }> }
          ).feedbackPlayed;
          return played.some((entry) =>
            entry.url.endsWith(`/feedback/${name}.wav`),
          );
        }, hazard),
      )
      .toBe(true);
    await page.screenshot({ path: `../artifacts/reaction-${hazard}.png` });
    await expect(defeat).toBeVisible();
    expect(
      await page.evaluate(() =>
        (
          window as unknown as { feedbackPlayed: Array<{ url: string }> }
        ).feedbackPlayed.some((entry) =>
          entry.url.endsWith("/feedback/mouse-fright.wav"),
        ),
      ),
    ).toBe(true);
  });
}
