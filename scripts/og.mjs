// Dev-only: renders assets/og.png (1200x630). Run: node scripts/og.mjs
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const out = fileURLToPath(new URL('../assets/og.png', import.meta.url));
const html = `<body style="margin:0;width:1200px;height:630px;background:#2563eb;color:#fff;font-family:Helvetica,Arial,sans-serif;display:flex;flex-direction:column;justify-content:center;padding:0 96px;box-sizing:border-box">
<div style="font-size:104px;font-weight:700">Hawladar Roman</div>
<div style="font-size:48px;margin-top:16px">AI &amp; Backend Engineer</div>
<div style="font-size:32px;margin-top:64px;opacity:.85">iamromandev.github.io</div></body>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.screenshot({ path: out });
await browser.close();
console.log(`Wrote ${out}`);
