import { test, expect } from "@playwright/test";

test("mobile preferences persist globally and all navigation remains accessible", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Profile", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByLabel("Choose your alias", { exact: true }).fill("a!");
  await expect(page.locator("#alias-status")).toContainText("3–20");
  await expect(page.getByRole("button", { name: "Create my bird passport" })).toBeDisabled();
  await page.getByRole("combobox", { name: "Text size", exact: true }).selectOption("1.3");
  await page.getByRole("combobox", { name: "Language", exact: true }).selectOption("ja");
  await expect(page.getByRole("heading", { name: "鳥パスポート", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "閉じる", exact: true }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "練習", exact: true })).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--font-scale").trim())).toBe("1.3");
  expect(await page.evaluate(() => document.documentElement.lang)).toBe("ja");
  await page.getByRole("button", { name: "設定", exact: true }).click();
  await page.getByRole("combobox", { name: "言語", exact: true }).selectOption("en");
  await page.getByRole("combobox", { name: "Text size", exact: true }).selectOption("1");
  await page.getByRole("button", { name: "Close", exact: true }).click();
  for (const name of ["My birds", "Upgrades", "World map", "Rankings", "Achievements", "Settings"]) {
    await page.locator(".menu-nav").getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Close", exact: true }).click();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("practice countdown, blocked empty shot, pause and exact fifty second game", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Practice", exact: true }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.locator(".countdown")).toBeVisible();
  await expect(page.getByRole("button", { name: "Plop!", exact: true })).toBeDisabled();
  await expect(page.locator(".countdown")).toBeHidden({ timeout: 5000 });
  await page.keyboard.press("Space");
  await page.getByRole("button", { name: "Options", exact: true }).click();
  const remaining = await page.locator(".match-timer strong").textContent();
  await page.waitForTimeout(1200);
  await expect(page.locator(".match-timer strong")).toHaveText(remaining!);
  await page.getByRole("button", { name: "Resume flight", exact: true }).click();
  await expect(page.locator(".match-timer strong")).not.toHaveText(remaining!, { timeout: 2000 });
  await expect(page.getByRole("heading", { name: "PRACTICE COMPLETE", exact: true })).toBeVisible({ timeout: 55000 });
  await expect(page.locator(".match-timer strong")).toHaveText("0");
  await expect(page.getByRole("button", { name: "Flap", exact: true, includeHidden: true })).toBeDisabled();
  await page.getByRole("button", { name: "Main menu", exact: true }).click();
  await expect(page.getByRole("button", { name: "Practice", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("real isolated backend anonymous account, settings and deletion", async ({ page, request }) => {
  test.skip(process.env.FLAPPY_BROWSER_ONLINE !== "true", "Requires the explicitly isolated in-memory Nest test server");
  const origin = process.env.FLAPPY_TEST_ORIGIN || "http://127.0.0.1:8115";
  const response = await request.get(`${origin}/api/health`);
  const health = await response.json();
  expect(health.data.testMode).toBe(true);
  await page.goto("/");
  await page.getByRole("button", { name: "Profile", exact: true }).click();
  await page.getByLabel("Choose your alias", { exact: true }).fill(`Browser_${Date.now().toString(36)}`);
  await expect(page.locator("#alias-status")).toHaveText("Alias available");
  await page.getByRole("button", { name: "Create my bird passport" }).click();
  await expect(page.getByRole("button", { name: "Download private recovery token" })).toBeVisible();
  await page.getByRole("combobox", { name: "Text size", exact: true }).selectOption("1.15");
  await page.waitForTimeout(1000);
  await page.getByRole("button", { name: "Delete account", exact: true }).click();
  await expect(page.getByText("Delete your profile, sessions, settings and personal progress permanently? This action cannot be undone.")).toBeVisible();
  await page.getByRole("button", { name: "Delete account", exact: true }).click();
  await expect(page.getByText("Your account and personal progress have been deleted.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Create my bird passport" })).toBeVisible();
});
