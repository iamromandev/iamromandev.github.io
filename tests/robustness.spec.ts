import { test, expect } from '@playwright/test';
import { useFixture } from './helpers';

test.describe('robustness', () => {
  // Bug: page pulls third-party resources (privacy / supply chain).
  test('every request is same-origin', async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    const foreign: string[] = [];
    page.on('request', (r) => {
      const u = new URL(r.url());
      if (u.protocol !== 'data:' && u.protocol !== 'blob:' && u.origin !== origin) foreign.push(r.url());
    });
    await useFixture(page);
    await page.goto('/');
    await expect(page.locator('#hero h1')).toBeVisible();
    expect(foreign).toEqual([]);
  });

  // Bug: a data-load failure leaves blank page instead of fallback.
  const failures: Record<string, (route: any) => Promise<void>> = {
    '404': (r) => r.fulfill({ status: 404, body: 'nope' }),
    'invalid JSON': (r) => r.fulfill({ contentType: 'application/json', body: '{not json' }),
    'missing name': (r) => r.fulfill({ contentType: 'application/json', body: '{"profile":{}}' }),
  };
  for (const [name, handler] of Object.entries(failures)) {
    test(`shows fallback when profile.json is ${name}`, async ({ page }) => {
      await page.route('**/data/profile.json', handler);
      await page.goto('/');
      await expect(page.locator('#fallback')).toBeVisible();
    });
  }

  // Bug: partially rendered sections with fallback; "undefined undefined" dates.
  test('experience entry without start shows only fallback, nothing half rendered', async ({ page }) => {
    await useFixture(page, (f) => delete f.experience[0].start);
    await page.goto('/');
    await expect(page.locator('#fallback')).toBeVisible();
    await expect(page.locator('#hero h1')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('undefined');
  });

  // Bug: javascript: URL from data lands in href.
  test('unsafe github URL scheme is not rendered as a link', async ({ page }) => {
    await useFixture(page, (f) => (f.profile.github = 'javascript:alert(1)'));
    await page.goto('/');
    await expect(page.locator('#contact a', { hasText: 'LinkedIn' })).toBeVisible();
    await expect(page.locator('a[href^="javascript:"]')).toHaveCount(0);
    await expect(page.locator('#contact a', { hasText: 'GitHub' })).toHaveCount(0);
  });
});
