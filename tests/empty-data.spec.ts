import { test, expect } from '@playwright/test';
import { useFixture } from './helpers';

const navLink = (page, id) => page.locator(`nav a[href="#${id}"]`);

test.describe('empty and malformed optional data', () => {
  // Bug: empty tagline leaves an empty <p>.
  test('missing tagline renders no tagline element', async ({ page }) => {
    await useFixture(page, (f) => delete f.profile.tagline);
    await page.goto('/');
    await expect(page.locator('#hero h1')).toBeVisible();
    await expect(page.locator('.tagline')).toHaveCount(0);
  });

  // Bug: empty section stays visible with only a heading and nav link.
  test('missing about hides section and nav link', async ({ page }) => {
    await useFixture(page, (f) => delete f.profile.about);
    await page.goto('/');
    await expect(page.locator('#hero h1')).toBeVisible();
    await expect(page.locator('#about')).toBeHidden();
    await expect(navLink(page, 'about')).toBeHidden();
  });

  // Bug: job without description renders an empty paragraph.
  test('job without description has no empty paragraph', async ({ page }) => {
    await useFixture(page, (f) => delete f.experience[0].description);
    await page.goto('/');
    await expect(page.locator('.job')).toHaveCount(3);
    for (const p of await page.locator('.job p').all()) expect((await p.textContent())!.trim()).not.toBe('');
  });

  // Bug: skill group without items renders a heading and empty list.
  test('skill group with no valid items is skipped', async ({ page }) => {
    await useFixture(page, (f) => f.skills.push({ group: 'Empty', items: [] }, { group: 'Bad', items: [1, ''] }));
    await page.goto('/');
    await expect(page.locator('.skill-group')).toHaveCount(2);
    await expect(page.locator('#skills')).not.toContainText('Empty');
  });

  // Bug: section with only an h2 when data is absent.
  test('missing resume hides section and nav link', async ({ page }) => {
    await useFixture(page, (f) => delete f.resume);
    await page.goto('/');
    await expect(page.locator('#hero h1')).toBeVisible();
    await expect(page.locator('#resume')).toBeHidden();
    await expect(navLink(page, 'resume')).toBeHidden();
  });

  test('empty projects hides section and nav link', async ({ page }) => {
    await useFixture(page, (f) => (f.projects = []));
    await page.goto('/');
    await expect(page.locator('#hero h1')).toBeVisible();
    await expect(page.locator('#projects')).toBeHidden();
    await expect(navLink(page, 'projects')).toBeHidden();
  });

  // Bug: non-string optional value rendered as "[object Object]".
  test('non-string optional values are treated as absent', async ({ page }) => {
    await useFixture(page, (f) => {
      f.profile.about = {};
      f.profile.tagline = 5;
      f.experience[0].description = { a: 1 };
    });
    await page.goto('/');
    await expect(page.locator('#hero h1')).toBeVisible();
    await expect(page.locator('body')).not.toContainText('[object Object]');
    await expect(page.locator('#about')).toBeHidden();
  });

  // Bug: placeholder/empty email still renders a mailto link.
  test('empty email renders no mailto link', async ({ page }) => {
    await useFixture(page, (f) => (f.profile.email = ''));
    await page.goto('/');
    await expect(page.locator('#contact a').first()).toBeVisible();
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  });

  // Bug: list-style:none drops list semantics in Safari/VoiceOver.
  test('styled lists carry role=list', async ({ page }) => {
    await useFixture(page);
    await page.goto('/');
    await expect(page.locator('#hero h1')).toBeVisible();
    for (const sel of ['.skill-list', '.project-links', '.contact-list']) {
      for (const ul of await page.locator(sel).all()) await expect(ul).toHaveAttribute('role', 'list');
    }
  });

  // Bug: missing container makes boot throw midway, leaving a half-swapped page.
  test('missing section container shows fallback and nothing half rendered', async ({ page }) => {
    await useFixture(page);
    await page.route('**/', async (route) => {
      const res = await route.fetch();
      const body = (await res.text()).replace('<section id="projects"></section>', '');
      await route.fulfill({ response: res, body });
    });
    await page.goto('/');
    await expect(page.locator('#fallback')).toBeVisible();
    await expect(page.locator('#hero h1')).toHaveCount(0);
  });
});
