// Captures the reference application (Lalita Sahasranama Nama Cards) at the
// same viewports used for our own screenshots, for side-by-side comparison.
// Usage: node scripts/screenshot-reference.mjs docs/screenshots/reference
import { chromium } from '@playwright/test';

const out = process.argv[2] || 'docs/screenshots/reference';
const URL = 'https://swamyuma.github.io/lalitha-sahasra-namam/';
const b = await chromium.launch();
for (const [name, vp] of [['desktop', { width: 1366, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: name === 'mobile' ? 2 : 1 });
  await p.goto(URL, { waitUntil: 'networkidle' });
  await p.screenshot({ path: `${out}/${name}-1-intro.png` });
  await p.click('.ienter'); await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/${name}-2-list.png` });
  await p.click('#n7'); await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/${name}-3-card.png` });
  await p.keyboard.press('Escape');
  await p.fill('#q', 'sri'); await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/${name}-4-search.png` });
  await p.fill('#q', '');
  const nTabs = await p.locator('#tabs button').count();
  for (let i = 1; i < nTabs; i++) {
    await p.locator('#tabs button').nth(i).click(); await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/${name}-5-tab${i}.png` });
  }
  await p.close();
}
await b.close();
