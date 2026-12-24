import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const destination = new URL('../artifacts/browser/', import.meta.url);
await mkdir(destination, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
try {
  await page.goto('http://127.0.0.1:5190', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Practice', exact: true }).waitFor();
  await page.screenshot({ path: new URL('menu-desktop.png', destination).pathname, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: new URL('menu-mobile.png', destination).pathname, fullPage: true });
  await page.getByRole('button', { name: 'Practice', exact: true }).click();
  await page.setViewportSize({ width: 960, height: 540 });
  await page.locator('canvas').waitFor();
  await page.waitForTimeout(4200);
  await page.keyboard.press('Space');
  await page.screenshot({ path: new URL('game-landscape.png', destination).pathname });
  console.log(JSON.stringify({ errors, canvas: await page.locator('canvas').count(), title: await page.title() }));
} finally {
  await browser.close();
}
