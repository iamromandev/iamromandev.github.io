import { test, expect } from '@playwright/test';

const SITE = 'https://iamromandev.github.io/';

test.describe('metadata', () => {
  // Bug: tags injected by JS or missing/wrong in the static HTML.
  test('static HTML has title, description, canonical, OG, twitter, favicon, theme-color', async ({ request }) => {
    const html = await (await request.get('/')).text();
    const meta = (attr: string, name: string) =>
      new RegExp(`<meta[^>]*${attr}="${name}"[^>]*>`).exec(html)?.[0] ?? '';
    const content = (tag: string) => /content="([^"]*)"/.exec(tag)?.[1];
    expect(html).toContain('<title>Hawladar Roman — AI &amp; Backend Engineer</title>');
    expect(content(meta('name', 'description'))).toBeTruthy();
    expect(html).toMatch(new RegExp(`<link[^>]*rel="canonical"[^>]*href="${SITE}"`));
    expect(content(meta('property', 'og:title'))).toBeTruthy();
    expect(content(meta('property', 'og:description'))).toBeTruthy();
    expect(content(meta('property', 'og:type'))).toBe('website');
    expect(content(meta('property', 'og:url'))).toBe(SITE);
    expect(content(meta('property', 'og:image'))).toBe(`${SITE}assets/og.png`);
    expect(content(meta('property', 'og:image:width'))).toBe('1200');
    expect(content(meta('property', 'og:image:height'))).toBe('630');
    expect(content(meta('property', 'og:image:alt'))).toBeTruthy();
    expect(content(meta('property', 'og:image:type'))).toBe('image/png');
    expect(content(meta('property', 'og:site_name'))).toBeTruthy();
    expect(content(meta('name', 'twitter:title'))).toBeTruthy();
    expect(content(meta('name', 'twitter:image'))).toBe(`${SITE}assets/og.png`);
    expect(content(meta('name', 'twitter:card'))).toBe('summary_large_image');
    expect(html).toMatch(/<link[^>]*rel="icon"[^>]*href="favicon\.svg"/);
    const themes = [...html.matchAll(/<meta[^>]*name="theme-color"[^>]*>/g)].map((m) => m[0]);
    expect(themes.length).toBeGreaterThanOrEqual(2);
    expect(themes.some((t) => t.includes('prefers-color-scheme: dark'))).toBe(true);
    expect(themes.some((t) => t.includes('prefers-color-scheme: light'))).toBe(true);
    expect(themes.find((t) => t.includes('dark'))).toContain('#111418');
  });

  // Bug: assets missing.
  for (const path of ['/favicon.svg', '/assets/og.png']) {
    test(`${path} exists`, async ({ request }) => {
      expect((await request.get(path)).status()).toBe(200);
    });
  }
});
