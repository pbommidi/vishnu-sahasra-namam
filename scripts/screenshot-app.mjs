// Captures this application at the same viewports and states as
// screenshot-reference.mjs, for side-by-side comparison.
// Usage: node scripts/screenshot-app.mjs [baseUrl] [outDir]
import { chromium } from '@playwright/test';

const BASE = process.argv[2] || 'http://localhost:8090/';
const out = process.argv[3] || 'docs/screenshots/app';
const errors = [];
const b = await chromium.launch();
for (const [name, vp] of [['desktop', { width: 1366, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: name === 'mobile' ? 2 : 1 });
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(`${name}: ${e.message}`));
  p.on('console', m => { if (m.type() === 'error') errors.push(`${name} console: ${m.text()}`); });
  await p.goto(BASE, { waitUntil: 'networkidle' });
  await p.waitForSelector('#i-facts span');
  await p.screenshot({ path: `${out}/${name}-1-intro.png` });
  await p.click('#i-enter'); await p.waitForTimeout(200);
  await p.screenshot({ path: `${out}/${name}-2-list.png` });
  await p.click('#n7'); await p.waitForSelector('#sec-7.open'); await p.waitForTimeout(200);
  await p.screenshot({ path: `${out}/${name}-3-card.png` });
  await p.keyboard.press('Escape');
  await p.fill('#q', 'vishnu'); await p.waitForTimeout(200);
  await p.screenshot({ path: `${out}/${name}-4-search.png` });
  await p.fill('#q', '');
  for (const [i, h] of [['5-stotram', '#/stotram/stotram'], ['6-purva', '#/stotram/purva'], ['7-commentary', '#/commentary'], ['8-variations', '#/commentary/variations'], ['9-sources', '#/sources']]) {
    await p.goto(BASE + h); await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/${name}-${i}.png` });
  }
  // Telugu mode card
  await p.goto(BASE + '#/'); await p.click('#langseg [data-lang="both"]');
  await p.goto(BASE + '#/nama/1'); await p.waitForSelector('#sec-1.open'); await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/${name}-10-card-both.png` });
  await p.goto(BASE + '#/stotram/purva'); await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/${name}-11-purva-both.png` });
  await p.goto(BASE + '#/'); await p.click('#langseg [data-lang="te"]'); await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/${name}-12-list-te.png` });
  await p.click('#langseg [data-lang="en"]');
  await ctx.close();
}
await b.close();
console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no page errors');
