import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { useFixture } from './helpers';

test.describe('accessibility', () => {
  // Bug: contrast or ARIA regressions in either theme.
  for (const theme of ['light', 'dark'] as const) {
    test(`no serious or critical axe violations in ${theme} theme`, async ({ page }) => {
      await useFixture(page);
      await page.emulateMedia({ colorScheme: theme });
      await page.goto('/');
      await expect(page.locator('#experience .job').first()).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const { violations } = await new AxeBuilder({ page }).analyze();
      const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
    });
  }

  // Bug: outline removed so keyboard focus is invisible.
  test('focused nav link and toggle have a visible focus indicator', async ({ page }) => {
    await useFixture(page);
    await page.goto('/');
    for (const loc of [page.locator('nav a').first(), page.locator('#theme-toggle')]) {
      await loc.focus();
      const s = await loc.evaluate((e) => {
        const c = getComputedStyle(e);
        return { style: c.outlineStyle, width: c.outlineWidth, shadow: c.boxShadow };
      });
      expect(s.style !== 'none' && parseFloat(s.width) > 0 || s.shadow !== 'none').toBe(true);
    }
  });
});
