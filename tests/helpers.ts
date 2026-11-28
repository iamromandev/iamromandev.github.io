import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';

export type Fixture = any;

export function loadFixture(): Fixture {
  return JSON.parse(readFileSync(new URL('./fixtures/profile.json', import.meta.url), 'utf8'));
}

export async function useFixture(page: Page, mutate?: (f: Fixture) => void) {
  const data = loadFixture();
  mutate?.(data);
  await page.route('**/data/profile.json', (route) =>
    route.fulfill({ contentType: 'application/json', body: JSON.stringify(data) }),
  );
}
