# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: browser.spec.ts >> mobile preferences persist globally and all navigation remains accessible
- Location: tests/browser.spec.ts:3:1

# Error details

```
Test timeout of 75000ms exceeded.
```

```
Error: locator.selectOption: Test timeout of 75000ms exceeded.
Call log:
  - waiting for getByLabel('Text size', { exact: true })

```

# Page snapshot

```yaml
- generic [ref=e1]:
  - main [ref=e3]:
    - generic [ref=e4]:
      - generic [ref=e6]:
        - strong [ref=e7]: FLAPPY PLOP
        - generic [ref=e8]: WORLD TOUR
      - button [ref=e10] [cursor=pointer]:
        - generic [ref=e12]: person
    - generic [ref=e13]:
      - generic [ref=e14]:
        - generic [ref=e15]:
          - paragraph [ref=e16]: Eat. Fly. Aim. Plop.
          - heading [level=1] [ref=e17]: Your next flight
        - generic [ref=e18]:
          - generic [ref=e20]: timer
          - text: 50 SECONDS
      - generic [ref=e21]:
        - region [ref=e22]:
          - generic [ref=e23]:
            - generic [ref=e27]:
              - generic [ref=e29]: public
              - text: Mexico City
            - generic [ref=e30]: One bird. Fifty seconds. A very bad day for hats.
          - generic [ref=e31]:
            - button [ref=e32] [cursor=pointer]:
              - generic [ref=e34]:
                - generic [ref=e35]: My birds
                - strong [ref=e36]: Pigeon
              - generic [ref=e38]: expand_more
            - button [ref=e39] [cursor=pointer]:
              - generic [ref=e41]: travel_explore
              - generic [ref=e42]:
                - generic [ref=e43]: World map
                - strong [ref=e44]: Mexico City
              - generic [ref=e46]: expand_more
          - generic [ref=e47]:
            - button [ref=e48] [cursor=pointer]:
              - generic [ref=e50]: sports_esports
              - text: Play online
              - generic [ref=e52]: arrow_forward
            - generic [ref=e53]:
              - button [ref=e54] [cursor=pointer]:
                - generic [ref=e56]: flight
                - text: Practice
              - button [ref=e57] [cursor=pointer]:
                - generic [ref=e59]: group_add
                - text: Private match
          - paragraph [ref=e60]: Eat food, fill your meter and hit different pedestrians. Feeders never score.
        - complementary [ref=e61]:
          - generic [ref=e62]:
            - generic [ref=e63]:
              - generic [ref=e65]: military_tech
              - generic [ref=e66]: Rating
            - strong [ref=e67]: "1000"
            - generic [ref=e68]: Level 1
          - navigation [ref=e69]:
            - button [ref=e70] [cursor=pointer]:
              - generic [ref=e72]: flutter_dash
              - generic [ref=e73]: My birds
            - button [ref=e74] [cursor=pointer]:
              - generic [ref=e76]: construction
              - generic [ref=e77]: Upgrades
            - button [ref=e78] [cursor=pointer]:
              - generic [ref=e80]: public
              - generic [ref=e81]: World map
            - button [ref=e82] [cursor=pointer]:
              - generic [ref=e84]: leaderboard
              - generic [ref=e85]: Rankings
            - button [ref=e86] [cursor=pointer]:
              - generic [ref=e88]: emoji_events
              - generic [ref=e89]: Achievements
            - button [ref=e90] [cursor=pointer]:
              - generic [ref=e92]: tune
              - generic [ref=e93]: Settings
      - generic [ref=e94]:
        - heading [level=2] [ref=e95]: World map
        - button [ref=e96] [cursor=pointer]:
          - text: All
          - generic [ref=e98]: arrow_forward
      - generic [ref=e99]:
        - button [ref=e100] [cursor=pointer]:
          - generic [ref=e102]: Mexico City
        - button [ref=e103] [cursor=pointer]:
          - generic [ref=e105]:
            - text: Paris
            - generic [ref=e107]: lock
        - button [ref=e108] [cursor=pointer]:
          - generic [ref=e110]:
            - text: Netherlands
            - generic [ref=e112]: lock
        - button [ref=e113] [cursor=pointer]:
          - generic [ref=e115]:
            - text: Giza
            - generic [ref=e117]: lock
        - button [ref=e118] [cursor=pointer]:
          - generic [ref=e120]:
            - text: Rome
            - generic [ref=e122]: lock
    - generic [ref=e123]:
      - generic [ref=e124]: 8 Bits Memories
      - button [ref=e125] [cursor=pointer]:
        - generic [ref=e127]: help_outline
        - text: How to play
  - dialog "Bird passport" [ref=e129]:
    - banner [ref=e131]:
      - heading "Bird passport" [level=2] [ref=e132]
      - button "Close" [ref=e133] [cursor=pointer]:
        - generic [ref=e135]: close
    - generic [ref=e136]:
      - generic [ref=e139]:
        - heading "Choose your alias" [level=3] [ref=e140]
        - text: Level 1
      - paragraph [ref=e141]: Create an anonymous profile to compete and save your progress on the server.
      - generic [ref=e142]:
        - generic [ref=e143]:
          - generic [ref=e144]: Choose your alias
          - textbox "Choose your alias" [active] [ref=e145]:
            - /placeholder: Your alias
            - text: a!
        - paragraph [ref=e146]: Use 3–20 letters, numbers, dots, underscores or hyphens.
        - paragraph [ref=e147]: 3–20 letters, numbers, dots, underscores or hyphens.
        - button "Create my bird passport" [disabled] [ref=e148]
      - paragraph [ref=e149]: No password or social login. Keep a private backup to restore your account on another device.
      - group [ref=e150]:
        - generic "Restore a saved account" [ref=e151] [cursor=pointer]
      - generic [ref=e153]:
        - generic [ref=e154]:
          - generic [ref=e155]: Language
          - combobox "Language" [ref=e156]:
            - option "Español"
            - option "English" [selected]
            - option "Português"
            - option "Deutsch"
            - option "日本語"
            - option "中文"
            - option "हिन्दी"
        - generic [ref=e157]:
          - generic [ref=e158]: Text size
          - combobox "Text size" [ref=e159]:
            - option "Normal" [selected]
            - option "Large"
            - option "Extra large"
        - generic [ref=e160]:
          - generic [ref=e161]:
            - text: Sound effects
            - strong [ref=e162]: 75%
          - slider "Sound effects 75%" [ref=e163]: "0.75"
        - generic [ref=e164]:
          - generic [ref=e165]:
            - text: Music
            - strong [ref=e166]: 35%
          - slider "Music 35%" [ref=e167]: "0.35"
        - generic [ref=e168]:
          - generic [ref=e169]: Vibration
          - checkbox "Vibration On" [checked] [ref=e170]
          - generic [ref=e171]: "On"
        - paragraph [ref=e172]: Preferences are saved on this device.
        - paragraph [ref=e173]: Audio starts after your first interaction.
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
> 13 |   await page.getByLabel("Text size", { exact: true }).selectOption("1.3");
     |                                                       ^ Error: locator.selectOption: Test timeout of 75000ms exceeded.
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
  50 |   await expect(page.getByRole("heading", { name: "PRACTICE COMPLETE", exact: true })).toBeVisible({ timeout: 55000 });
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