import { test, expect } from '@playwright/test';
import { useFixture } from './helpers';

// Bug: long unbroken content or nav causes horizontal scroll on small screens.
for (const width of [320, 768, 1440, 1920]) {
  test(`no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await useFixture(page);
    await page.goto('/');
    await expect(page.locator('#experience .job').first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
