import { test, expect } from '@playwright/test';
import { useFixture } from './helpers';

test.describe('sections', () => {
  // Bug: hero/about not rendered from data.
  test('hero and about show fixture content', async ({ page }) => {
    await useFixture(page);
    await page.goto('/');
    await expect(page.locator('#hero')).toContainText('Test Person');
    await expect(page.locator('#hero')).toContainText('Builds reliable things');
    await expect(page.locator('#about')).toContainText('About text for the fixture person.');
  });

  // Bug: sections rendered in wrong order.
  test('sections appear in DOM order', async ({ page }) => {
    await useFixture(page);
    await page.goto('/');
    const ids = await page.locator('main > section').evaluateAll((els) => els.map((e) => e.id));
    expect(ids).toEqual(['hero', 'about', 'skills', 'experience', 'projects', 'resume', 'contact']);
  });

  // Bug: experience not sorted by start desc / unsorted input order kept.
  test('experience is newest first, and a newer role goes first', async ({ page }) => {
    await useFixture(page, (f) =>
      f.experience.push({ title: 'Newest Role', company: 'Future Co', start: '2024-02', end: null, description: 'x' }),
    );
    await page.goto('/');
    const titles = await page.locator('#experience .job h3').allTextContents();
    expect(titles[0]).toContain('Newest Role');
    expect(titles[1]).toContain('Senior Engineer'); // 2021-01
    expect(titles[2]).toContain('Principal Staff'); // 2018-07
    expect(titles[3]).toContain('Junior Engineer'); // 2015-03
  });

  // Bug: null end not shown as Present; dates not "Mon YYYY".
  test('dates are Mon YYYY and null end shows Present', async ({ page }) => {
    await useFixture(page);
    await page.goto('/');
    const jobs = page.locator('#experience .job');
    await expect(jobs.first()).toContainText('Jan 2021');
    await expect(jobs.first()).toContainText('Present');
    await expect(jobs.last()).toContainText('Mar 2015');
    await expect(jobs.last()).toContainText('Jun 2018');
  });

  // Bug: wrong hrefs, or external links missing target/rel.
  test('contact links are correct and external ones open safely', async ({ page }) => {
    await useFixture(page);
    await page.goto('/');
    const c = page.locator('#contact');
    const gh = c.locator('a[href="https://github.com/iamromandev"]');
    const li = c.locator('a[href="https://www.linkedin.com/in/iamromandev/"]');
    for (const a of [gh, li]) {
      await expect(a).toHaveAttribute('target', '_blank');
      await expect(a).toHaveAttribute('rel', /noopener/);
    }
    await expect(c.locator('a[href="mailto:test@example.com"]')).toHaveCount(1);
  });

  // Bug: data injected as HTML.
  test('markup in data renders as literal text', async ({ page }) => {
    await useFixture(page, (f) => (f.profile.about = '<img src=x onerror=alert(1)>'));
    await page.goto('/');
    await expect(page.locator('#about')).toContainText('<img src=x onerror=alert(1)>');
    await expect(page.locator('#about img')).toHaveCount(0);
  });

  // Bug: skill groups not rendered as heading + list.
  test('skills render as groups with headings and items', async ({ page }) => {
    await useFixture(page);
    await page.goto('/');
    const groups = page.locator('#skills h3');
    await expect(groups).toHaveText(['Languages', 'Tools']);
    await expect(page.locator('#skills ul').first().locator('li')).toHaveText(['Kotlin', 'TypeScript', 'Python']);
    await expect(page.locator('#skills ul').nth(1).locator('li')).toHaveText(['Git', 'Docker']);
  });

  // Bug: project links wrong, empty anchors for missing links, unsafe URL rendered.
  test('projects show name, description and only valid links', async ({ page }) => {
    await useFixture(page, (f) =>
      f.projects[1].links.push({ label: 'Evil', url: 'javascript:alert(1)' }, { label: 'Bad', url: 'nope' }),
    );
    await page.goto('/');
    const items = page.locator('#projects .project');
    await expect(items).toHaveCount(2);
    await expect(items.first()).toContainText('Project With Demo');
    await expect(items.first()).toContainText('Has repo and demo.');
    await expect(items.first().locator('a')).toHaveText(['Repo', 'Demo']);
    await expect(items.first().locator('a[href="https://example.com/demo"]')).toHaveCount(1);
    const second = items.nth(1);
    await expect(second).toContainText('Only a repo link.');
    await expect(second.locator('a')).toHaveCount(1);
    await expect(second.locator('a')).toHaveAttribute('href', 'https://github.com/iamromandev/two');
    await expect(page.locator('#projects a[href^="javascript"]')).toHaveCount(0);
  });

  // Bug: project with no valid links crashes or shows an empty list.
  test('project without links still shows name and description, no empty list', async ({ page }) => {
    await useFixture(page, (f) => (f.projects[0].links = [{ label: 'x', url: 'javascript:1' }]));
    await page.goto('/');
    const first = page.locator('#projects .project').first();
    await expect(first).toContainText('Project With Demo');
    await expect(first.locator('a, ul')).toHaveCount(0);
  });
});
