import { test, expect } from '@playwright/test';
import { useFixture } from './helpers';
import AxeBuilder from '@axe-core/playwright';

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

// Bug: the real data/profile.json (not the fixture) breaks the layout or accessibility.
// No content assertions, so this survives content edits.
for (const [width, theme] of [[320, 'light'], [320, 'dark'], [1440, 'light']] as const) {
  test(`real profile renders cleanly at ${width}px ${theme}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ colorScheme: theme });
    await page.goto('/');
    await expect(page.locator('#hero h1')).toBeVisible();
    await expect(page.locator('#fallback')).toBeHidden();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
    expect(errors).toEqual([]);
  });
}
