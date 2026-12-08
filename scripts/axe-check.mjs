// Quick accessibility probe: node scripts/axe-check.mjs [url-hash ...]
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const base = process.env.BASE || 'http://localhost:8090/';
const b = await chromium.launch();
for (const h of process.argv.slice(2).length ? process.argv.slice(2) : ['#/', '#/nama/1']) {
  const ctx = await b.newContext(); const p = await ctx.newPage();
  await p.goto(base + h); await p.waitForTimeout(400);
  if (await p.locator('#intro:not(.gone)').count()) { await p.click('#i-enter'); await p.waitForTimeout(200); }
  const r = await new AxeBuilder({ page: p }).disableRules(['region']).analyze();
  for (const v of r.violations) console.log(h, v.impact, v.id, v.nodes.length, '|', v.help, '|', v.nodes[0].target.join(' '), '|', (v.nodes[0].failureSummary || '').split('\n')[1]);
  await ctx.close();
}
await b.close();
