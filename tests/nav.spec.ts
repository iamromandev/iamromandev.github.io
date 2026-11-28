import { test, expect } from '@playwright/test';
import { useFixture } from './helpers';

const ids = ['about', 'skills', 'experience', 'projects', 'resume', 'contact'];

test.describe('nav', () => {
  // Bug: nav link unreachable by keyboard, or target hidden under sticky nav.
  for (const id of ids) {
    test(`keyboard activates #${id} link and target is visible below the nav`, async ({ page, browserName }) => {
      await useFixture(page);
      await page.emulateMedia({ reducedMotion: 'reduce' }); // instant scroll, no mid-animation reads
      await page.goto('/');
      const link = page.locator(`nav a[href="#${id}"]`);
      // macOS WebKit skips links on plain Tab (Safari "Press Tab to highlight each item"); it uses Alt+Tab.
      const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
      for (let i = 0; i < 20 && !(await link.evaluate((a) => a === document.activeElement)); i++) {
        await page.keyboard.press(tab);
      }
      await expect(link).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      await expect.poll(async () => {
        return page.evaluate((id) => {
          const t = document.getElementById(id)!.getBoundingClientRect();
          const navBottom = document.querySelector('.site-header')!.getBoundingClientRect().bottom;
          return t.top >= navBottom - 1 && t.top < window.innerHeight;
        }, id);
      }).toBe(true);
    });
  }

  // Bug: wrapped nav is taller than scroll-margin-top, so the heading hides under it on narrow screens.
  for (const id of ids) {
    test(`at 320px, #${id} top is at or below the header bottom after clicking its link`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await useFixture(page);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      await expect(page.locator('#experience .job').first()).toBeVisible();
      await page.locator(`nav a[href="#${id}"]`).click();
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      await expect.poll(() =>
        page.evaluate((id) => {
          const top = document.getElementById(id)!.getBoundingClientRect().top;
          return top - document.querySelector('.site-header')!.getBoundingClientRect().bottom;
        }, id),
      ).toBeGreaterThanOrEqual(-1);
    });
  }
});
