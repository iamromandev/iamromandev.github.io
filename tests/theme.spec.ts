import { test, expect } from '@playwright/test';
import { useFixture } from './helpers';

const toggle = (page) => page.getByRole('button', { name: 'Dark mode' });

test.describe('theme', () => {
  test.beforeEach(async ({ page }) => useFixture(page));

  // Bug: head script ignores prefers-color-scheme.
  for (const scheme of ['dark', 'light'] as const) {
    test(`defaults to system ${scheme} with no stored value`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);
    });
  }

  // Bug: choice not persisted, or system setting wins on reload.
  test('toggle switches theme and choice survives reload against system setting', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await toggle(page).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  // Bug: browser chrome color ignores the manual toggle.
  test('toggle updates theme-color metas to the current background', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    const colors = () => page.evaluate(() => {
      const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
      return { bg, metas: [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.getAttribute('content')) };
    });
    await toggle(page).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const d = await colors();
    expect(d.bg).toBe('#111418');
    expect(d.metas.every((c) => c === d.bg)).toBe(true);
    await toggle(page).click();
    const l = await colors();
    expect(l.bg).toBe('#ffffff');
    expect(l.metas.every((c) => c === l.bg)).toBe(true);
  });

  // Bug: unguarded localStorage access breaks the toggle.
  test('toggle still works when localStorage throws', async ({ page }) => {
    await page.addInitScript(() => {
      const boom = () => { throw new Error('denied'); };
      Storage.prototype.getItem = boom;
      Storage.prototype.setItem = boom;
    });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await toggle(page).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
  });

  // Bug: no live following of system changes when the user never chose.
  test('follows live system changes when nothing is stored, but stored choice wins', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
    await toggle(page).click(); // stores 'light'
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  // Bug: visible label does not contain accessible name (WCAG 2.5.3).
  test('toggle accessible name is contained in its visible text', async ({ page }) => {
    await page.goto('/');
    await expect(toggle(page)).toHaveText(/dark mode/i);
    await expect(toggle(page)).not.toHaveAttribute('aria-label', /.*/);
  });
});
