import { test, expect } from '@playwright/test';
import { useFixture } from './helpers';

test.describe('resume', () => {
  // Bug: link missing, wrong href, or no download attribute.
  test('resume link points at profile.resume and downloads', async ({ page }) => {
    await useFixture(page);
    await page.goto('/');
    const a = page.locator('#resume a');
    await expect(a).toHaveText('Download resume (PDF)');
    await expect(a).toHaveAttribute('href', 'assets/resume.pdf');
    await expect(a).toHaveAttribute('download', '');
  });

  // Bug: the real profile links a resume PDF that isn't in the repo (or shows an empty section).
  test('real profile resume, if set, exists; otherwise the section is hidden', async ({ page, request }) => {
    const real = await (await request.get('/data/profile.json')).json();
    if (real.resume) {
      expect((await request.get(`/${real.resume}`)).status()).toBe(200);
    } else {
      await page.goto('/');
      await expect(page.locator('#hero h1')).toBeVisible();
      await expect(page.locator('#resume')).toBeHidden();
    }
  });

  // Bug: absolute/other-scheme/traversal paths rendered as links.
  const BAD = [
    'https://evil.example/x.pdf', '../x.pdf', 'javascript:alert(1)', '//evil.example/x.pdf', '/abs.pdf',
    ' javascript:alert(1)', '\tjavascript:x', 'java\nscript:alert(1)', '%2e%2e/x.pdf', 'a/%2e%2e/b',
    'a.pdf?x=1', 'a.pdf#p', './a.pdf', '.git/config', 'package.json', 'data/profile.json',
  ];
  for (const bad of BAD) {
    test(`resume value ${JSON.stringify(bad)} renders no link`, async ({ page }) => {
      await useFixture(page, (f) => (f.resume = bad));
      await page.goto('/');
      await expect(page.locator('#resume')).toBeAttached();
      await expect(page.locator('#hero h1')).toBeVisible();
      await expect(page.locator('#resume a')).toHaveCount(0);
    });
  }

  // Bug: allow-list too loose or too strict when called directly.
  test('safeResumePath accepts plain pdf paths only', async ({ page }) => {
    await useFixture(page);
    await page.goto('/');
    const r = await page.evaluate(async (bad) => {
      const m = await import('/js/main.js');
      return { ok: ['assets/resume.pdf', 'docs/cv.pdf', 'A/B_c-1.PDF'].map(m.safeResumePath), bad: bad.map(m.safeResumePath) };
    }, BAD);
    expect(r.ok).toEqual(['assets/resume.pdf', 'docs/cv.pdf', 'A/B_c-1.PDF']);
    expect(r.bad.every((v) => v === null)).toBe(true);
  });
});
