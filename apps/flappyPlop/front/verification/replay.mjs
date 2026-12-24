import { chromium, expect } from '@playwright/test';

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
try {
  const page = await browser.newPage({ locale: 'en-US', viewport: { width: 960, height: 540 } });
  await page.clock.install();
  await page.goto('http://127.0.0.1:5190');
  await page.getByRole('button', { name: 'Practice', exact: true }).click();
  await page.clock.fastForward(3200);
  await expect(page.getByRole('button', { name: 'Flap', exact: true })).toBeEnabled();
  await page.keyboard.down('ArrowRight');
  await page.clock.fastForward(100);
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuenow', '1');
  await page.clock.fastForward(50000);
  await expect(page.getByRole('heading', { name: 'PRACTICE COMPLETE', exact: true })).toBeVisible();
  await page.keyboard.up('ArrowRight');
  await page.getByRole('button', { name: 'Main menu', exact: true }).click();
  await page.getByRole('button', { name: 'Practice', exact: true }).click();
  await page.clock.fastForward(3200);
  await expect(page.getByRole('button', { name: 'Flap', exact: true })).toBeEnabled();
  await page.keyboard.down('ArrowRight');
  await page.clock.fastForward(100);
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuenow', '1');
  await page.keyboard.up('ArrowRight');
  await page.clock.fastForward(100);
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuenow', '0');
  console.log(JSON.stringify({ status: 'passed', secondMatchHorizontalControl: true, releaseStopsMovement: true, practiceClockAccelerated: true }));
} finally {
  await browser.close();
}
