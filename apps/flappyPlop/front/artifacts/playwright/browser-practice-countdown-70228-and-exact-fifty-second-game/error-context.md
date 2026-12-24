# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: browser.spec.ts >> practice countdown, blocked empty shot, pause and exact fifty second game
- Location: tests/browser.spec.ts:34:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('heading', { name: 'PRACTICE COMPLETE', exact: true })
Expected: visible
Timeout: 55000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('heading', { name: 'PRACTICE COMPLETE', exact: true }) with timeout 55000ms
  - waiting for getByRole('heading', { name: 'PRACTICE COMPLETE', exact: true })

```

```yaml
- main:
  - strong: FLAPPY PLOP
  - text: WORLD TOUR
  - status: Guest bird
  - button "Profile": Guest bird
  - paragraph: Eat. Fly. Aim. Plop.
  - heading "Your next flight" [level=1]
  - text: 50 SECONDS
  - region "Your next flight":
    - text: Mexico City One bird. Fifty seconds. A very bad day for hats.
    - button "My birds Pigeon":
      - text: My birds
      - strong: Pigeon
    - button "World map Mexico City":
      - text: World map
      - strong: Mexico City
    - button "Play online"
    - button "Practice"
    - button "Private match"
    - paragraph: Eat food, fill your meter and hit different pedestrians. Feeders never score.
  - complementary:
    - text: Rating
    - strong: "1000"
    - text: Level 1
    - 'navigation "Flappy Plop: World Tour"':
      - button "My birds"
      - button "Upgrades"
      - button "World map"
      - button "Rankings"
      - button "Achievements"
      - button "Settings"
    - paragraph: Win matches and land hits to unlock your world tour.
  - heading "World map" [level=2]
  - button "All"
  - button "Mexico City"
  - button "Paris"
  - button "Netherlands"
  - button "Giza"
  - button "Rome"
  - text: 8 Bits Memories Practice is offline and never changes your online progress.
  - button "How to play"
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  | 
  3  | test("mobile preferences persist globally and all navigation remains accessible", async ({ page }) => {
  4  |   const errors: string[] = [];
  5  |   page.on("pageerror", (error) => errors.push(error.message));
  6  |   await page.setViewportSize({ width: 390, height: 844 });
  7  |   await page.goto("/");
  8  |   await page.getByRole("button", { name: "Profile", exact: true }).click();
  9  |   await expect(page.getByRole("dialog")).toBeVisible();
  10 |   await page.getByLabel("Choose your alias", { exact: true }).fill("a!");
  11 |   await expect(page.locator("#alias-status")).toContainText("3–20");
  12 |   await expect(page.getByRole("button", { name: "Create my bird passport" })).toBeDisabled();
  13 |   await page.getByLabel("Text size", { exact: true }).selectOption("1.3");
  14 |   await page.getByLabel("Language", { exact: true }).selectOption("ja");
  15 |   await expect(page.getByRole("heading", { name: "鳥パスポート", exact: true })).toBeVisible();
  16 |   await page.getByRole("button", { name: "閉じる", exact: true }).click();
  17 |   await page.reload();
  18 |   await expect(page.getByRole("button", { name: "練習", exact: true })).toBeVisible();
  19 |   expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--font-scale").trim())).toBe("1.3");
  20 |   expect(await page.evaluate(() => document.documentElement.lang)).toBe("ja");
  21 |   await page.getByRole("button", { name: "設定", exact: true }).click();
  22 |   await page.getByLabel("言語", { exact: true }).selectOption("en");
  23 |   await page.getByLabel("Text size", { exact: true }).selectOption("1");
  24 |   await page.getByRole("button", { name: "Close", exact: true }).click();
  25 |   for (const name of ["My birds", "Upgrades", "World map", "Rankings", "Achievements", "Settings"]) {
  26 |     await page.locator(".menu-nav").getByRole("button", { name, exact: true }).click();
  27 |     await expect(page.getByRole("dialog")).toBeVisible();
  28 |     await page.getByRole("button", { name: "Close", exact: true }).click();
  29 |   }
  30 |   expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  31 |   expect(errors).toEqual([]);
  32 | });
  33 | 
  34 | test("practice countdown, blocked empty shot, pause and exact fifty second game", async ({ page }) => {
  35 |   const errors: string[] = [];
  36 |   page.on("pageerror", (error) => errors.push(error.message));
  37 |   await page.goto("/");
  38 |   await page.getByRole("button", { name: "Practice", exact: true }).click();
  39 |   await expect(page.locator("canvas")).toBeVisible();
  40 |   await expect(page.locator(".countdown")).toBeVisible();
  41 |   await expect(page.getByRole("button", { name: "Plop!", exact: true })).toBeDisabled();
  42 |   await expect(page.locator(".countdown")).toBeHidden({ timeout: 5000 });
  43 |   await page.keyboard.press("Space");
  44 |   await page.getByRole("button", { name: "Options", exact: true }).click();
  45 |   const remaining = await page.locator(".match-timer strong").textContent();
  46 |   await page.waitForTimeout(1200);
  47 |   await expect(page.locator(".match-timer strong")).toHaveText(remaining!);
  48 |   await page.getByRole("button", { name: "Resume flight", exact: true }).click();
  49 |   await expect(page.locator(".match-timer strong")).not.toHaveText(remaining!, { timeout: 2000 });
> 50 |   await expect(page.getByRole("heading", { name: "PRACTICE COMPLETE", exact: true })).toBeVisible({ timeout: 55000 });
     |                                                                                       ^ Error: expect(locator).toBeVisible() failed
  51 |   await expect(page.locator(".match-timer strong")).toHaveText("0");
  52 |   await expect(page.getByRole("button", { name: "Flap", exact: true })).toBeDisabled();
  53 |   await page.getByRole("button", { name: "Main menu", exact: true }).click();
  54 |   await expect(page.getByRole("button", { name: "Practice", exact: true })).toBeVisible();
  55 |   expect(errors).toEqual([]);
  56 | });
  57 | 
  58 | test("real isolated backend anonymous account, settings and deletion", async ({ page, request }) => {
  59 |   test.skip(process.env.FLAPPY_BROWSER_ONLINE !== "true", "Requires the explicitly isolated in-memory Nest test server");
  60 |   const origin = process.env.FLAPPY_TEST_ORIGIN || "http://127.0.0.1:8115";
  61 |   const response = await request.get(`${origin}/api/health`);
  62 |   const health = await response.json();
  63 |   expect(health.data.testMode).toBe(true);
  64 |   await page.goto("/");
  65 |   await page.getByRole("button", { name: "Profile", exact: true }).click();
  66 |   await page.getByLabel("Choose your alias", { exact: true }).fill(`Browser_${Date.now().toString(36)}`);
  67 |   await expect(page.locator("#alias-status")).toHaveText("Alias available");
  68 |   await page.getByRole("button", { name: "Create my bird passport" }).click();
  69 |   await expect(page.getByRole("button", { name: "Download private recovery token" })).toBeVisible();
  70 |   await page.getByLabel("Text size", { exact: true }).selectOption("1.15");
  71 |   await page.waitForTimeout(1000);
  72 |   await page.getByRole("button", { name: "Delete account", exact: true }).click();
  73 |   await expect(page.getByText("Delete your profile, sessions, settings and personal progress permanently? This action cannot be undone.")).toBeVisible();
  74 |   await page.getByRole("button", { name: "Delete account", exact: true }).click();
  75 |   await expect(page.getByText("Your account and personal progress have been deleted.")).toBeVisible();
  76 |   await expect(page.getByRole("button", { name: "Create my bird passport" })).toBeVisible();
  77 | });
  78 | 
```