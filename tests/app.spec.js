// End-to-end tests for the reader. Run: npx playwright test
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Collect page errors and failed requests for every test.
test.beforeEach(async ({ page }, info) => {
  info.errors = [];
  page.on('pageerror', e => info.errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') info.errors.push('console: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400) info.errors.push(`HTTP ${r.status()} ${r.url()}`); });
});
test.afterEach(async ({}, info) => { expect(info.errors, info.errors.join('\n')).toEqual([]); });

async function enter(page, hash = '') {
  await page.goto('/' + hash);
  await page.waitForSelector('#i-facts span', { state: 'attached' });
  if (await page.locator('#intro:not(.gone)').count()) await page.click('#i-enter');
}

test.describe('title page', () => {
  test('shows titles in three scripts, facts from the dataset, and enters', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.idev')).toHaveText('श्रीविष्णुसहस्रनामस्तोत्रम्');
    await expect(page.locator('.itel')).toHaveText('శ్రీ విష్ణు సహస్రనామ స్తోత్రము');
    await expect(page.locator('.ilat')).toHaveText('Śrī Viṣṇu Sahasranāma');
    await expect(page.locator('#i-facts')).toContainText('1,000');
    await expect(page.locator('#i-facts')).toContainText('107');
    await page.click('#i-enter');
    await expect(page.locator('#intro')).toHaveClass(/gone/);
    await page.click('#h-title');
    await expect(page.locator('#intro')).not.toHaveClass(/gone/);
    await page.keyboard.press('Escape');
    await expect(page.locator('#intro')).toHaveClass(/gone/);
  });
});

test.describe('nāma list', () => {
  test('lists all 1,000 names grouped into 107 ślokas', async ({ page }) => {
    await enter(page);
    await expect(page.locator('#rows .row')).toHaveCount(1000);
    await expect(page.locator('#rows .ghead')).toHaveCount(107);
    await expect(page.locator('#count')).toHaveText('1000 of 1000');
    const nums = await page.locator('#rows .row .num').allTextContents();
    expect(nums.map(s => parseInt(s, 10))).toEqual(Array.from({ length: 1000 }, (_, i) => i + 1));
  });
});

test.describe('search', () => {
  const cases = [
    ['Vishnu', 2], ['Viṣṇu', 2], ['vishnuh', 2], ['विष्णुः', 2], ['విష్ణుః', 2],
    ['Padmanabha', 49], ['lotus-navelled', 49], ['పద్మం', 49], ['Damodara', 367], ['Narasimha', 21],
  ];
  for (const [q, n] of cases) {
    test(`“${q}” finds nāma ${n}`, async ({ page }) => {
      await enter(page);
      await page.fill('#q', q);
      await expect(page.locator(`#n${n}`)).toBeVisible();
    });
  }
  test('number search', async ({ page }) => {
    await enter(page);
    await page.fill('#q', '500');
    await expect(page.locator('#rows .row')).toHaveCount(1);
    await expect(page.locator('#n500')).toBeVisible();
  });
  test('śloka search', async ({ page }) => {
    await enter(page);
    await page.fill('#q', 's12');
    await expect(page.locator('#rows .ghead')).toHaveCount(1);
    await expect(page.locator('#rows .ghead')).toContainText('12');
  });
  test('no results message', async ({ page }) => {
    await enter(page);
    await page.fill('#q', 'zzzzqqq');
    await expect(page.locator('.empty')).toBeVisible();
  });
});

test.describe('nāma card', () => {
  test('opens from the list, shows all fields, and closes', async ({ page }) => {
    await enter(page);
    await page.click('#n7');
    await expect(page).toHaveURL(/#\/nama\/7$/);
    await expect(page.locator('#c-title')).toHaveText('Nāma 7 of 1000');
    const sec = page.locator('#sec-7');
    await expect(sec).toHaveClass(/open/);
    await expect(sec.locator('.big-dev')).toHaveText('भावः');
    await expect(sec.locator('.big-te')).toHaveText('భావః');
    await expect(sec.locator('.big-iast')).toHaveText('Bhāvaḥ');
    await expect(sec.locator('.nv .dev')).toHaveText('ॐ भावाय नमः');
    await expect(sec.locator('.bhk').first()).toContainText('Universe');
    await expect(sec).toContainText('Sastry');
    await page.keyboard.press('Escape');
    await expect(page.locator('#backdrop')).not.toHaveClass(/open/);
    await expect(page.locator('#rows .row')).toHaveCount(1000);
  });
  test('direct shareable link opens the card', async ({ page }) => {
    await page.goto('/#/nama/1000');
    await expect(page.locator('#c-title')).toHaveText('Nāma 1000 of 1000');
    await expect(page.locator('#c-next')).toBeDisabled();
  });
  test('previous / next buttons and arrow keys', async ({ page }) => {
    await page.goto('/#/nama/1');
    await expect(page.locator('#c-prev')).toBeDisabled();
    await page.click('#c-next');
    await expect(page).toHaveURL(/#\/nama\/2$/);
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#c-title')).toHaveText('Nāma 3 of 1000');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#c-title')).toHaveText('Nāma 2 of 1000');
    await page.click('#c-prev');
    await expect(page.locator('#c-title')).toHaveText('Nāma 1 of 1000');
  });
  test('names inside the śloka link to their cards', async ({ page }) => {
    await page.goto('/#/nama/1');
    await page.locator('#c-verse .vl[lang="sa"] .nlink', { hasText: 'भूतात्मा' }).click();
    await expect(page.locator('#c-title')).toHaveText('Nāma 8 of 1000');
  });
  test('Sastry numbering note shows the common number for 31–67', async ({ page }) => {
    await page.goto('/#/nama/40');
    await expect(page.locator('#sec-40')).toContainText('Common numbering');
    await expect(page.locator('#sec-40')).toContainText('39');
  });
  test('repeated names cross-link', async ({ page }) => {
    await page.goto('/#/nama/2');
    await expect(page.locator('#sec-2 .chip', { hasText: '258' })).toBeVisible();
  });
});

test.describe('navigation', () => {
  test('jump to nāma and to śloka', async ({ page }) => {
    await enter(page);
    await page.fill('#jn', '432'); await page.press('#jn', 'Enter');
    await expect(page.locator('#c-title')).toHaveText('Nāma 432 of 1000');
    await page.keyboard.press('Escape');
    await page.fill('#js', '50'); await page.press('#js', 'Enter');
    await expect(page).toHaveURL(/#\/shloka\/50$/);
    await expect(page.locator('#s50')).toBeInViewport();
  });
  test('keyboard: tab to a row and open it with Enter', async ({ page }) => {
    await enter(page);
    await page.locator('#n1').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#c-title')).toHaveText('Nāma 1 of 1000');
  });
});

test.describe('language', () => {
  test('Telugu mode translates the interface and shows Telugu meanings', async ({ page }) => {
    await enter(page);
    await page.click('#langseg [data-lang="te"]');
    await expect(page.locator('#tabs a').first()).toHaveText('నామాలు');
    await expect(page.locator('#n1 .gloss.te')).toBeVisible();
    await expect(page.locator('#n1 .iast')).toHaveCount(0);
    await page.reload();
    await expect(page.locator('#tabs a').first()).toHaveText('నామాలు'); // persisted
    await page.click('#i-enter');
    await page.click('#langseg [data-lang="en"]');
  });
  test('bilingual mode shows English and Telugu together', async ({ page }) => {
    await enter(page);
    await page.click('#langseg [data-lang="both"]');
    await expect(page.locator('#n1 .gloss').first()).toHaveText('The universe');
    await expect(page.locator('#n1 .gloss.te')).toBeVisible();
    await page.goto('/#/nama/1');
    await expect(page.locator('#sec-1 .mean.te')).toBeVisible();
    await expect(page.locator('#sec-1 .mean').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await page.click('#langseg [data-lang="en"]');
  });
});

test.describe('stotram and library pages', () => {
  test('stotram sections, sources marked, names clickable', async ({ page }) => {
    await enter(page, '#/stotram/stotram');
    await expect(page.locator('.pv')).toHaveCount(108);
    await expect(page.locator('#v1 .pvsrc')).toContainText('13.135.14');
    await expect(page.locator('#v108 .pvsrc')).toContainText(/Traditional/);
    await page.locator('#v1 .vnames a').nth(1).click();
    await expect(page.locator('#c-title')).toHaveText('Nāma 2 of 1000');
  });
  test('pūrva bhāga shows Sastry’s translation for Mahābhārata verses', async ({ page }) => {
    await enter(page, '#/stotram/purva');
    await expect(page.locator('.pv').nth(1)).toContainText('Who is the one God');
    await expect(page.locator('details.more summary').first()).toContainText('Sastry');
    await page.click('.pgb[data-stp="2"]');
    await expect(page).toHaveURL(/#\/stotram\/purva-nyasa$/);
  });
  for (const h of ['#/commentary', '#/commentary/variations', '#/sources', '#/sources/validation', '#/sources/licensing']) {
    test(`page ${h} renders`, async ({ page }) => {
      await enter(page, h);
      await expect(page.locator('#page .fbody h2, #page .fbody h3').first()).toBeVisible();
    });
  }
});

test.describe('reader features', () => {
  test('bookmark a nāma and see it under Saved', async ({ page }) => {
    await page.goto('/#/nama/24');
    await page.click('[data-act="bookmark"]');
    await expect(page.locator('[data-act="bookmark"]')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await page.goto('/#/saved');
    await expect(page.locator('#n24')).toBeVisible();
  });
  test('text size control persists', async ({ page }) => {
    await enter(page);
    await page.click('#btn-settings');
    await page.click('#fs-plus');
    const fs = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
    expect(parseFloat(fs)).toBeGreaterThan(16);
    await page.reload();
    const fs2 = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
    expect(fs2).toBe(fs);
  });
  test('continue-reading banner after visiting a card', async ({ page }) => {
    await page.goto('/#/nama/77');
    await expect(page.locator('#c-title')).toHaveText('Nāma 77 of 1000');
    await page.keyboard.press('Escape');
    await expect(page.locator('#banner')).toContainText('77');
  });
});

test.describe('layout and accessibility', () => {
  test('no horizontal overflow', async ({ page }) => {
    for (const h of ['#/', '#/nama/12', '#/stotram/stotram', '#/commentary/variations']) {
      await enter(page, h);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(over, h).toBeLessThanOrEqual(1);
    }
  });
  for (const h of ['', '#/nama/1', '#/stotram/purva', '#/commentary']) {
    test(`axe: no serious accessibility violations on ${h || 'list'}`, async ({ page }) => {
      await enter(page, h);
      const r = await new AxeBuilder({ page }).disableRules(['region']).analyze();
      const serious = r.violations.filter(v => ['serious', 'critical'].includes(v.impact));
      expect(serious.map(v => `${v.id}: ${v.nodes.length} × ${v.help}`)).toEqual([]);
    });
  }
});

test.describe('links', () => {
  test('every internal link on the library pages resolves to a route', async ({ page }) => {
    const valid = /^#main$|^#\/(nama\/([1-9]\d{0,2}|1000)|shloka\/\d{1,3}|stotram(\/[\w-]+)?|commentary(\/[\w-]+)?|sources(\/[\w-]+)?|saved)?$/;
    for (const h of ['#/commentary/variations', '#/sources', '#/stotram/stotram', '#/nama/333']) {
      await enter(page, h);
      const hrefs = await page.$$eval('a[href^="#"]', as => as.map(a => a.getAttribute('href')));
      const bad = hrefs.filter(x => !valid.test(x));
      expect(bad, h).toEqual([]);
    }
  });
});
