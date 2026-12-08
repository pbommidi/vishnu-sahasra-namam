// Śrī Viṣṇu Sahasranāma — application entry.
// Static, dependency-free, hash-routed (works on GitHub Pages sub-paths).
//
// Routes:  #/                 nāma list           #/nama/7        list + card
//          #/shloka/12        list at śloka 12    #/stotram/<id>  reading view
//          #/commentary/<id>  commentaries        #/sources       sources
//          #/saved            bookmarks
import { esc, prefs, savePrefs, loadLocales, t, uiLang, showEn, showTe, md } from './lib/util.js';
import { buildIndex, search, parseQuery } from './search.js';
import { devToTelugu, devToIast } from './lib/translit.js';

const BASE = new URL('../', import.meta.url).href;
const $ = s => document.querySelector(s);
const state = { namas: [], shlokas: [], stotram: null, stats: null, card: 0, open: new Set(), route: { view: 'namas' }, comm: {}, pages: {} };

// ---------------------------------------------------------------- boot
async function boot() {
  const j = p => fetch(BASE + p).then(r => { if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); });
  const [namas, shlokas, stotram, stats, manifest] = await Promise.all([j('data/namas.json'), j('data/shlokas.json'), j('data/stotram.json'), j('data/stats.json'), j('data/content-manifest.json'), loadLocales(BASE)]);
  Object.assign(state, { namas, shlokas, stotram, stats, manifest });
  buildIndex(namas);
  wire();
  applyLang();
  route();
  // The title page greets every visit to the front of the library (as in the
  // reference reader), but never covers a deep link such as #/nama/7.
  if (location.hash === '' || location.hash === '#/') openIntro(); else closeIntro(true);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register(BASE + 'sw.js').catch(() => {});
}

// ---------------------------------------------------------------- language
function applyLang() {
  document.documentElement.lang = uiLang() === 'te' ? 'te' : 'en';
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === prefs.lang)));
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-theme]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.theme === (prefs.theme || 'dark'))));
  $('#h-title').textContent = t('headerTitle');
  $('#h-title').title = t('titlePage');
  $('#q').placeholder = t('searchPlaceholder');
  $('#c-prev').title = $('#c-prev').ariaLabel = t('prev');
  $('#c-next').title = $('#c-next').ariaLabel = t('next');
  $('#c-close').title = $('#c-close').ariaLabel = t('close');
  $('#btn-settings').title = t('settings');
  $('#fs-minus').ariaLabel = t('smaller'); $('#fs-plus').ariaLabel = t('larger');
  renderTabs(); renderIntro();
  render();
  if (state.card) drawCard(true);
}
function setLang(l) { prefs.lang = l; savePrefs(); applyLang(); }

// ---------------------------------------------------------------- intro
async function page(id) {
  // content/pages/<id>.<lang>.md, cached
  const out = {};
  for (const l of ['en', 'te']) {
    const k = id + '.' + l;
    if (!state.manifest.pages.includes(k + '.md')) { out[l] = ''; continue; }
    if (!(k in state.pages)) state.pages[k] = await fetch(BASE + 'content/pages/' + k + '.md').then(r => (r.ok ? r.text() : '')).catch(() => '');
    out[l] = state.pages[k];
  }
  return out;
}
async function renderIntro() {
  const p = await page('intro');
  const parts = [];
  if (showEn() && p.en) parts.push('<div class="md">' + md(p.en) + '</div>');
  if (showTe() && p.te) parts.push('<div class="md te" lang="te">' + md(p.te) + '</div>');
  $('#i-text').innerHTML = parts.join('<div class="irule"></div>');
  const s = state.stats;
  const facts = uiLang() === 'te'
    ? ['1,000 నామాలు', `${s.shlokas} శ్లోకాలు`, `${s.withShankara} నామాలకు శంకర భాష్యం`, `${s.withVyakhya} నామాలకు ఇతర వ్యాఖ్యలు`, 'ఆంగ్లం · తెలుగు']
    : ['1,000 nāmas', `${s.shlokas} ślokas`, `Śaṅkara's Bhāṣya on ${s.withShankara} names`, `other readings on ${s.withVyakhya}`, 'English · తెలుగు'];
  $('#i-facts').innerHTML = facts.map(f => `<span>${esc(f)}</span>`).join('');
  $('#i-enter').textContent = t('enter') + ' ›';
  const cont = [];
  if (prefs.last > 1) cont.push(`<a data-go="${prefs.last}">${esc(t('continueReading', { n: prefs.last }))}</a>`);
  const d = dailyNama();
  cont.push(`<a data-go="${d}">${esc(t('dailyNama'))}: ${d}. ${esc(state.namas[d - 1].iast)}</a>`);
  $('#i-cont').innerHTML = cont.join(' &nbsp;·&nbsp; ');
}
function dailyNama() {
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  return (day % 1000) + 1;
}
const introOpen = () => !$('#intro').classList.contains('gone');
function openIntro() { const el = $('#intro'); el.classList.remove('gone'); el.scrollTop = 0; setTimeout(() => $('#i-enter').focus({ preventScroll: true }), 30); }
function closeIntro(silent) {
  $('#intro').classList.add('gone');
  if (!prefs.seenIntro) { prefs.seenIntro = true; savePrefs(); }
  if (!silent && !state.card) $('#q').focus();
}

// ---------------------------------------------------------------- tabs / routing
const TABS = ['namas', 'stotram', 'commentary', 'sources', 'saved'];
function renderTabs() {
  const href = { namas: '#/', stotram: '#/stotram', commentary: '#/commentary', sources: '#/sources', saved: '#/saved' };
  $('#tabs').innerHTML = TABS.map(k => `<a href="${href[k]}" ${state.route.view === k ? 'aria-current="page"' : ''}>${esc(t('tabs.' + k))}</a>`).join('');
}
function route() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const [a, b] = h.split('/');
  let r = { view: 'namas' };
  if (a === 'nama' && +b >= 1 && +b <= 1000) r = { view: 'namas', nama: +b };
  else if (a === 'shloka' && +b >= 1 && +b <= 107) r = { view: 'namas', shloka: +b };
  else if (a === 'stotram') r = { view: 'stotram', sec: b || 'invocation' };
  else if (a === 'commentary') r = { view: 'commentary', sec: b };
  else if (a === 'sources') r = { view: 'sources', sec: b };
  else if (a === 'saved') r = { view: 'saved' };
  const viewChanged = r.view !== state.route.view || r.sec !== state.route.sec;
  state.route = r;
  renderTabs();
  if (viewChanged || r.view === 'saved') render();
  if (r.nama) { if (introOpen()) closeIntro(true); openCard(r.nama, true); }
  else if (state.card) closeCard(true);
  if (r.shloka) { if (introOpen()) closeIntro(true); scrollToShloka(r.shloka); }
}
window.addEventListener('hashchange', route);
const go = h => { if (location.hash !== h) location.hash = h; else route(); };

// ---------------------------------------------------------------- views
function render() {
  const list = state.route.view === 'namas' || state.route.view === 'saved';
  $('#rows').hidden = !list; $('#page').hidden = list;
  $('.search').style.visibility = state.route.view === 'namas' ? '' : 'hidden';
  $('#count').style.visibility = state.route.view === 'namas' ? '' : 'hidden';
  if (state.route.view === 'namas') renderList();
  else if (state.route.view === 'saved') renderSaved();
  else if (state.route.view === 'stotram') renderStotram();
  else renderProse(state.route.view);
  renderBanner();
}

function nameCols(x) {
  const parts = [`<span class="dev" lang="sa">${esc(x.dev)}</span>`];
  if (showTe()) parts.push(`<span class="tel" lang="te">${esc(x.te)}</span>`);
  if (showEn()) parts.push(`<span class="iast">${esc(x.iast)}</span>`);
  return parts.join('');
}
function glossLines(x) {
  const g = [];
  if (showEn()) g.push(`<span class="gloss">${esc(x.meaning.en)}</span>`);
  if (showTe() && x.meaning.te) g.push(`<span class="gloss te" lang="te">${esc(x.meaning.te)}</span>`);
  return g.join('');
}
function rowHtml(x) {
  const bm = prefs.bookmarks.includes(x.n) ? '<span class="mark" title="saved">★</span>' : '';
  return `<a class="row" id="n${x.n}" href="#/nama/${x.n}">
    <span class="num">${x.n}.</span>
    <span class="stack"><span class="nm">${nameCols(x)}${bm}</span>${glossLines(x)}</span></a>`;
}
function shlokaLine(sh) {
  if (uiLang() === 'te' || prefs.lang === 'both' && false) return `<span class="gv te" lang="te">${esc(sh.te.replace(/\n/g, ' '))}</span>`;
  return `<span class="gv" lang="sa">${esc(sh.dev.replace(/\n/g, ' '))}</span>`;
}
function renderList() {
  const q = $('#q').value;
  const hits = search(state.namas, q);
  const grouped = parseQuery(q).kind === 'all' || parseQuery(q).kind === 'shloka';
  const out = [];
  let cur = 0;
  for (const x of hits) {
    if (grouped && x.shloka !== cur) {
      cur = x.shloka; const sh = state.shlokas[cur - 1];
      out.push(`<div class="ghead" id="s${cur}"><span class="gn">${esc(t('groupHead', { s: cur }))}</span>${shlokaLine(sh)}</div>`);
    }
    out.push(rowHtml(x));
  }
  $('#rows').innerHTML = out.length ? out.join('') : `<p class="empty">${esc(t('noResults'))}</p>`;
  $('#count').textContent = t('countOf', { shown: hits.length });
}
function renderSaved() {
  const xs = prefs.bookmarks.slice().sort((a, b) => a - b).map(n => state.namas[n - 1]);
  $('#rows').innerHTML = xs.length ? xs.map(rowHtml).join('') : `<p class="empty">${esc(t('savedEmpty'))}</p>`;
}
function renderBanner() {
  const el = $('#banner');
  if (state.route.view !== 'namas' || $('#q').value) { el.innerHTML = ''; return; }
  const bits = [];
  if (prefs.last > 1) bits.push(`<a href="#/nama/${prefs.last}">${esc(t('continueReading', { n: prefs.last }))}</a>`);
  const d = dailyNama(); const x = state.namas[d - 1];
  bits.push(`<span>${esc(t('dailyNama'))}: <a href="#/nama/${d}">${d}. <span class="dv">${esc(x.dev)}</span> · ${esc(showEn() ? x.iast : x.te)}</a></span>`);
  el.innerHTML = `<div class="banner">${bits.join('<span aria-hidden="true">·</span>')}</div>`;
}
function scrollToShloka(s) {
  if (state.route.view !== 'namas') return;
  if ($('#q').value) { $('#q').value = ''; renderList(); }
  const el = document.getElementById('s' + s);
  if (el) { el.scrollIntoView({ block: 'start' }); el.classList.remove('lit'); void el.offsetWidth; el.classList.add('lit'); }
}

// ---------------------------------------------------------------- card
async function commentary(kind, n) {
  const tag = String(Math.floor((n - 1) / 100) * 100 + 1).padStart(3, '0');
  const k = kind + tag;
  if (!state.comm[k]) state.comm[k] = await fetch(BASE + `data/commentary/${kind}-${tag}.json`).then(r => r.json()).catch(() => ({}));
  return state.comm[k][n] || '';
}
function openCard(n, fromRoute) {
  state.card = n; state.open = new Set([n]);
  prefs.last = n; savePrefs();
  $('#backdrop').classList.add('open'); document.body.classList.add('card-open');
  if (!fromRoute && location.hash !== '#/nama/' + n) history.replaceState(null, '', '#/nama/' + n);
  drawCard();
  setTimeout(() => $('#c-close').focus({ preventScroll: true }), 20);
}
function closeCard(fromRoute) {
  const n = state.card;
  state.card = 0;
  $('#backdrop').classList.remove('open'); document.body.classList.remove('card-open');
  if (!fromRoute) history.pushState(null, '', state.route.view === 'saved' ? '#/saved' : '#/');
  if (fromRoute !== true) state.route = { view: state.route.view === 'saved' ? 'saved' : 'namas' };
  renderBanner();
  const row = document.getElementById('n' + n);
  if (row) { row.scrollIntoView({ block: 'nearest' }); row.focus({ preventScroll: true }); }
}
function step(d) { const n = state.card + d; if (n >= 1 && n <= 1000) go('#/nama/' + n); }

function verseHtml(sh, cur) {
  const lines = [];
  let last = null;
  const tok = (tk, txt) => {
    if (tk.d === '\n') return '\n';
    if (tk.n) last = tk.n[0];
    const target = tk.n ? tk.n : (/[।॥]/.test(tk.d) ? null : (last ? [last] : null));
    if (!target) return esc(txt);
    const isCur = target.includes(cur) ? ' cur' : '';
    return `<a class="nlink${isCur}" href="#/nama/${target[0]}" title="${target.map(n => n + '. ' + state.namas[n - 1].iast).join(', ')}">${esc(txt)}</a>`;
  };
  const rowOf = conv => { last = null; return sh.tokens.map(tk => tok(tk, conv(tk.d))).join(' ').replace(/ \n /g, '\n'); };
  lines.push(`<div class="vl" lang="sa">${rowOf(s => s)}</div>`);
  if (showTe()) lines.push(`<div class="vl te" lang="te">${rowOf(s => devToTelugu(s))}</div>`);
  if (showEn()) lines.push(`<div class="vl iast">${rowOf(s => devToIast(s))}</div>`);
  lines.push(`<span class="vn">॥ ${sh.n} ॥ · ${esc(t('ceRef', { ref: sh.ce }))}</span>`);
  return lines.join('');
}

async function drawCard(keepScroll) {
  const n = state.card; if (!n) return;
  const x = state.namas[n - 1];
  const sh = state.shlokas[x.shloka - 1];
  const box = $('#c-sections');
  const scroll = keepScroll ? box.scrollTop : null;
  $('#c-title').textContent = t('namaOf', { n });
  $('#c-sub').textContent = t('shlokaNames', { s: sh.n, from: sh.from, to: sh.to }) + ' · Sastry p. ' + (x.sastry.page ?? '—');
  $('#c-verse').innerHTML = verseHtml(sh, n);
  const secs = [];
  for (let i = sh.from; i <= sh.to; i++) secs.push(await secHtml(state.namas[i - 1], i === n));
  if (state.card !== n) return; // navigated away while loading
  box.innerHTML = secs.join('');
  $('#c-prev').disabled = n <= 1; $('#c-next').disabled = n >= 1000;
  const saved = prefs.bookmarks.includes(n);
  $('#c-foot').innerHTML = `<span>Sastry 1927, p. ${x.sastry.page ?? '—'} · ${esc(t('ceRef', { ref: x.ce }))}</span><span class="spacer"></span>
    <button class="iconbtn" data-act="copy-sa" type="button">${esc(t('copy'))} संस्कृतम्</button>
    <button class="iconbtn" data-act="copy-te" type="button">${esc(t('copy'))} తెలుగు</button>
    <button class="iconbtn" data-act="share" type="button">${esc(t('share'))}</button>
    <button class="iconbtn" data-act="bookmark" type="button" aria-pressed="${saved}">${saved ? '★ ' + esc(t('bookmarked')) : '☆ ' + esc(t('bookmark'))}</button>
    <button class="iconbtn" data-act="print" type="button">${esc(t('print'))}</button>`;
  if (scroll !== null) box.scrollTop = scroll;
  else { const el = document.getElementById('sec-' + n); if (el) box.scrollTop = el.offsetTop - box.offsetTop; }
}

const L = (key, te) => `<span class="lbl${te ? ' te' : ''}"${te ? ' lang="te"' : ''}>${esc(te ? t(key, {}, 'te') : t(key, {}, 'en'))}</span>`;

async function secHtml(x, isCur) {
  const isOpen = state.open.has(x.n);
  const head = `<button class="sec-head" type="button" data-sec="${x.n}" aria-expanded="${isOpen}">
      <span class="caret">${isOpen ? '▾' : '▸'}</span><span class="num">${x.n}.</span>
      <span class="stack"><span class="nm">${nameCols(x)}</span>${glossLines(x)}</span></button>`;
  let body = '';
  if (isOpen) body = await bodyHtml(x);
  return `<section class="sec${isOpen ? ' open' : ''}${isCur ? ' current' : ''}" id="sec-${x.n}">${head}<div class="sec-body">${body}</div></section>`;
}

async function bodyHtml(x) {
  const en = showEn(), te = showTe();
  const o = [];
  // names in three scripts + pronunciation
  o.push(`<div class="blk"><dl class="names3">
    <dt>${esc(t('fields.sanskrit'))}</dt><dd class="big-dev" lang="sa">${esc(x.dev)}</dd>
    <dt class="te" lang="te">${esc(t('fields.telugu', {}, 'te'))}</dt><dd class="big-te" lang="te">${esc(x.te)}</dd>
    <dt>${esc(t('fields.iast'))}</dt><dd class="big-iast">${esc(x.iast)}</dd>
    <dt>${esc(t('fields.pronunciation'))}</dt><dd>${esc(x.simple)}</dd>
    ${x.commonNumber ? `<dt>${esc(t('fields.commonNumber'))}</dt><dd>${esc(x.commonNumber)} <span class="status">(${esc(x.sastry.note || 'Sastry 1927 numbers 30 and 31 separately and joins 67–68; see Commentaries › Variations')})</span></dd>` : ''}
  </dl></div>`);
  // nāmāvalī
  o.push(`<div class="blk">${L('fields.namavali')}<div class="nv"><span class="dev" lang="sa">${esc(x.namavali.dev)}</span>${te ? ` · <span class="tel" lang="te">${esc(x.namavali.te)}</span>` : ''}${en ? `<div class="iast"><em>${esc(x.namavali.iast)}</em></div>` : ''}</div>
    <div class="status">${esc(t('status.' + x.namavali.status))}${x.namavali.traditional ? ' · ' + esc(t('traditionalReading')) + ': <span lang="sa">' + esc(x.namavali.traditional) + '</span>' : ''}</div></div>`);
  // meanings
  if (en) o.push(`<div class="blk">${L('fields.meaning')}<div class="mean">${esc(x.meaning.en)}</div>
    <div class="status">${{ 'sastry-heading': 'Sastry 1927 (heading)', 'sastry-commentary-first-sentence': 'Sastry 1927 (opening words of the commentary)', 'editorial-from-sastry': 'Editorial condensation of Sastry 1927' }[x.meaning.enSource]}</div></div>`);
  if (te) o.push(`<div class="blk">${L('fields.meaningTe', true)}${x.meaning.te ? `<div class="mean te" lang="te">${esc(x.meaning.te)}</div><div class="status te" lang="te">${esc(t('teNewTranslation', {}, 'te'))}</div>` : `<div class="pending te" lang="te">${esc(t('notYetTe', {}, 'te'))}</div>`}</div>`);
  // word by word
  if (x.wbw && x.wbw.split) {
    o.push(`<div class="blk wbw">${L('fields.wbw', !en)}<dl>${x.wbw.split.map(w => `<dt lang="sa">${esc(w.dev)}<span class="wi">${esc(devToIast(w.dev))}</span></dt>
      <dd>${en ? esc(w.en) : ''}${te && w.te ? `<span class="te" lang="te">${esc(w.te)}</span>` : ''}</dd>`).join('')}</dl>
      ${x.wbw.note && en ? `<div class="note">${esc(x.wbw.note)}</div>` : ''}<div class="status">${esc(t('editorial'))}</div></div>`);
  }
  // editorial explanations
  if (en && x.explanation.en) o.push(`<div class="blk">${L('fields.explanation')}<div class="prose">${md(x.explanation.en)}</div><div class="status">${esc(t('editorial'))}</div></div>`);
  if (te && x.explanation.te) o.push(`<div class="blk">${L('fields.explanation', true)}<div class="prose te" lang="te">${md(x.explanation.te)}</div><div class="status te" lang="te">${esc(t('editorial', {}, 'te'))}</div></div>`);
  // Telugu summary of Śaṅkara
  if (te && x.shankaraTe) o.push(`<div class="blk">${L('fields.shankaraTe', true)}<div class="prose te" lang="te">${md(x.shankaraTe)}</div><div class="status te" lang="te">${esc(t('teNewTranslation', {}, 'te'))} — ${esc(t('attrShankara', { p: x.sastry.page }, 'te'))}</div></div>`);
  // Śaṅkara (Sastry)
  const sh = x.sastry.hasCommentary ? await commentary('shankara', x.n) : '';
  const body = sh ? `<div class="bhk">${esc(sh)}</div>` : `<div class="note">${esc(t('glossOnly'))}</div>`;
  const shBlk = `<div class="srule">${esc(t('fields.shankara', {}, 'en'))}</div>${body}<div class="attr">${esc(t('attrShankara', { p: x.sastry.page ?? '—' }, 'en'))}</div>`;
  o.push(en ? shBlk : `<details class="more"><summary>${esc(t('fields.shankara', {}, 'te'))}</summary><div class="inner">${shBlk}</div></details>`);
  // Vyākhyā (other readings, incl. Bhaṭṭar)
  if (x.sastry.hasVyakhya) {
    const vy = await commentary('vyakhya', x.n);
    o.push(`<details class="more"><summary>${esc(t('fields.vyakhya', {}, uiLang()))}</summary><div class="inner"><div class="bhk">${esc(vy)}</div><div class="attr">${esc(t('attrVyakhya', {}, 'en'))}</div>${te ? `<div class="attr te" lang="te">${esc(t('attrVyakhya', {}, 'te'))}</div>` : ''}</div></details>`);
  }
  // repeats / variants / corrections / sources
  if (x.repeats) o.push(`<div class="blk">${L('fields.repeats', uiLang() === 'te')}<div class="chips">${x.repeats.map(r => `<a class="chip" href="#/nama/${r}">${r}</a>`).join('')}</div></div>`);
  if (x.variant) o.push(`<div class="blk">${L('fields.variant')}<div class="status">${esc(x.variant.note)} <span lang="sa">(${esc(x.variant.recited)})</span></div></div>`);
  if (x.correction) o.push(`<div class="blk">${L('fields.correction')}<div class="status">${esc(x.correction.note)}</div></div>`);
  if (x.sastry.note && !x.commonNumber) o.push(`<div class="blk"><div class="status">Sastry: ${esc(x.sastry.note)}</div></div>`);
  o.push(`<div class="blk">${L('fields.sources')}<div class="status">Mahābhārata, Anuśāsana Parva, BORI CE ${esc(x.ce)} (śloka ${x.shloka} of the Sahasranāma) · Sastry 1927, p. ${x.sastry.page ?? '—'}, heading “${esc(x.sastry.heading)}” · <a href="#/sources">${esc(t('tabs.sources'))}</a></div></div>`);
  return o.join('');
}

// ---------------------------------------------------------------- stotram reading view
function stotramSections() { return state.stotram.sections; }
async function renderStotram() {
  const secs = stotramSections();
  const i = Math.max(0, secs.findIndex(s => s.id === state.route.sec));
  const s = secs[i];
  const title = uiLang() === 'te' ? s.title.te : s.title.en;
  const meanings = await stotramMeanings();
  if (!state.stSastry) state.stSastry = await fetch(BASE + 'data/commentary/stotram-sastry.json').then(r => r.json()).catch(() => ({}));
  const rail = `<nav class="fnav" aria-label="${esc(t('sections'))} — ${esc(t('tabs.stotram'))}"><b>${esc(t('sections'))}</b>${secs.map(x => `<a href="#/stotram/${x.id}" ${x.id === s.id ? 'aria-current="true"' : ''}>${esc(uiLang() === 'te' ? x.title.te : x.title.en.split(' — ')[0])}</a>`).join('')}</nav>`;
  const bar = foot => `<div class="pgnav${foot ? ' foot' : ''}"><button class="pgb" type="button" data-stp="${i - 1}" ${i === 0 ? 'disabled' : ''} aria-label="${esc(t('prevSection'))}">‹</button>
    <span class="pgat">${esc(title)}</span><button class="pgb" type="button" data-stp="${i + 1}" ${i === secs.length - 1 ? 'disabled' : ''} aria-label="${esc(t('nextSection'))}">›</button>
    <span class="pgof">${esc(t('pageOf', { i: i + 1, n: secs.length }))}</span></div>`;
  const verses = s.verses.map((v, k) => {
    const id = s.id === 'stotram' && v.n ? 'v' + v.n : `${s.id}-${k}`;
    const src = v.source === 'mbh'
      ? `<span class="pvsrc">${esc(t('mbhSource'))} · BORI CE ${esc(v.ce)}</span>`
      : `<span class="pvsrc trad">${esc(t('traditional'))}${v.quoted ? ' · ' + esc(t('quoted', { src: v.quoted })) : ''}</span>`;
    let dev = esc(v.dev), tel = esc(devToTelugu(v.dev)), ia = esc(devToIast(v.dev));
    let names = '';
    if (s.id === 'stotram' && v.kind === 'nama') {
      const sh = state.shlokas[v.n - 1];
      dev = verseLinks(sh, s => s); tel = verseLinks(sh, devToTelugu); ia = verseLinks(sh, devToIast);
      names = `<div class="vnames">${t('names')} ${sh.from}–${sh.to}: ${state.namas.slice(sh.from - 1, sh.to).map(x => `<a href="#/nama/${x.n}">${x.n}. ${esc(showEn() ? x.iast : x.te)}</a>`).join(' · ')}</div>`;
    }
    const m = meanings[s.id + ':' + (v.n ?? k)] || {};
    return `<div class="pv" id="${id}">${src}<span class="pvn">${v.n ? '॥ ' + v.n + ' ॥' : ''}</span>
      ${v.speaker ? `<div class="spk" lang="sa">${esc(v.speaker)}${showTe() ? ' · <span lang="te">' + esc(devToTelugu(v.speaker)) + '</span>' : ''}</div>` : ''}
      <p class="vdev" lang="sa">${dev}</p>${showTe() ? `<p class="vte" lang="te">${tel}</p>` : ''}${showEn() ? `<p class="viast">${ia}</p>` : ''}
      ${showEn() && m.en ? `<p class="ven">${esc(m.en)}</p>` : ''}${showTe() && m.te ? `<p class="vten" lang="te">${esc(m.te)}</p>` : ''}
      ${(m.en || m.te) ? `<div class="status">${esc(t('editorial'))}</div>` : ''}
      ${v.ce && s.id !== 'stotram' && state.stSastry[v.ce] ? `<details class="more"><summary>${esc(t('sastryVerse'))}</summary><div class="inner"><div class="bhk">${esc(state.stSastry[v.ce])}</div><div class="attr">${esc(t('attrSastryVerse', { ref: v.ce }, 'en'))}</div></div></details>` : ''}${names}</div>`;
  }).join('');
  const intro = await page('stotram-' + s.id);
  const introHtml = [showEn() && intro.en ? `<div class="md">${md(intro.en)}</div>` : '', showTe() && intro.te ? `<div class="md te" lang="te">${md(intro.te)}</div>` : ''].join('');
  $('#page').innerHTML = rail + `<div class="fbody"><h2 class="fhead">${esc(title)} <span lang="sa">${esc(s.title.sa || '')}</span></h2><div class="frule"></div>${bar()}${introHtml}${verses}${bar(true)}</div>`;
}
function verseLinks(sh, conv) {
  let last = null;
  return sh.tokens.map(tk => {
    if (tk.d === '\n') return '\n';
    if (tk.n) last = tk.n[0];
    const tgt = tk.n ? tk.n[0] : (/[।॥]/.test(tk.d) ? null : last);
    return tgt ? `<a class="nlink" href="#/nama/${tgt}">${esc(conv(tk.d))}</a>` : esc(conv(tk.d));
  }).join(' ').replace(/ \n /g, '\n');
}
async function stotramMeanings() {
  if (!state.manifest.stotramMeanings) return {};
  if (!state.stmean) state.stmean = await fetch(BASE + 'content/stotram-meanings.json').then(r => (r.ok ? r.json() : {})).catch(() => ({}));
  return state.stmean;
}

// ---------------------------------------------------------------- prose pages
const PROSE = {
  commentary: ['commentators', 'shankara', 'bhattar', 'methodology', 'variations'],
  sources: ['bibliography', 'licensing', 'validation'],
};
async function renderProse(view) {
  const ids = PROSE[view];
  const id = ids.includes(state.route.sec) ? state.route.sec : ids[0];
  const pages = await Promise.all(ids.map(i => page(view + '-' + i)));
  const titleOf = p => ((uiLang() === 'te' && p.te ? p.te : p.en).match(/^#\s+(.*)$/m) || [, ''])[1];
  const i = ids.indexOf(id);
  const p = pages[i];
  const rail = `<nav class="fnav" aria-label="${esc(t('sections'))} — ${esc(t('tabs.stotram'))}"><b>${esc(t('tabs.' + view))}</b>${ids.map((x, k) => `<a href="#/${view}/${x}" ${x === id ? 'aria-current="true"' : ''}>${esc(titleOf(pages[k]))}</a>`).join('')}</nav>`;
  const bar = foot => `<div class="pgnav${foot ? ' foot' : ''}"><button class="pgb" type="button" data-pp="${view}/${ids[i - 1] || ''}" ${i === 0 ? 'disabled' : ''} aria-label="${esc(t('prevSection'))}">‹</button>
    <span class="pgat">${esc(titleOf(p))}</span><button class="pgb" type="button" data-pp="${view}/${ids[i + 1] || ''}" ${i === ids.length - 1 ? 'disabled' : ''} aria-label="${esc(t('nextSection'))}">›</button>
    <span class="pgof">${esc(t('pageOf', { i: i + 1, n: ids.length }))}</span></div>`;
  let body = '';
  if (showEn() && p.en) body += `<div class="md">${md(p.en)}</div>`;
  if (showTe() && p.te) body += (body ? '<div class="frule"></div>' : '') + `<div class="md te" lang="te">${md(p.te)}</div>`;
  if (!body) body = `<div class="md">${md(p.en || p.te)}</div>`;
  body = body.replace(/(?:<p>)?\{\{([a-zA-Z]+)\}\}(?:<\/p>)?/g, (m, k) => dynamic(k));
  $('#page').innerHTML = rail + `<div class="fbody">${bar()}${body}${bar(true)}</div>`;
}
// Tables generated from the dataset, embedded in the Markdown pages as {{name}}.
function dynamic(k) {
  const N = state.namas, S = state.stats;
  const row = cells => '<tr>' + cells.map(c => `<td>${c}</td>`).join('') + '</tr>';
  const table = (head, rows) => `<div class="tw"><table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  const link = n => `<a href="#/nama/${n}">${n}</a>`;
  if (k === 'variantsTable') return table(['Nāma', 'This edition (CE + Sastry)', 'Recited text', 'Note'],
    N.filter(x => x.variant).map(x => row([link(x.n), `<span lang="sa">${esc(x.dev)}</span>`, `<span lang="sa">${esc(x.variant.recited)}</span>`, esc(x.variant.note)])));
  if (k === 'correctionsTable') return table(['Nāma', 'Adopted', 'Witness had', 'Evidence'],
    N.filter(x => x.correction).map(x => row([link(x.n), `<span lang="sa">${esc(x.dev)}</span>`, `<span lang="sa">${esc(x.correction.witness || '')}</span>`, esc(x.correction.note)])));
  if (k === 'numberingTable') return table(['Sastry 1927 (this library)', 'Common nāmāvalī numbering'], [
    row([`${link(30)} ${esc(N[29].iast)} · ${link(31)} ${esc(N[30].iast)}`, '30 nidhir-avyayaḥ (one name)']),
    row([`${link(32)}–${link(67)}`, '31–66 (one less)']),
    row([`${link(68)} ${esc(N[67].iast)}`, '67 jyeṣṭhaḥ · 68 śreṣṭhaḥ (two names)']),
    row(['1–29 and 69–1000', 'identical'])]);
  if (k === 'sastryNotesTable') return table(['Nāma', 'Sastry’s remark'], N.filter(x => x.sastry.note).map(x => row([link(x.n), esc(x.sastry.note)])));
  if (k === 'grammarOnlyTable') return table(['Nāma', 'Nāmāvalī form', 'Rule'], N.filter(x => x.namavali.status === 'grammar-only').map(x => row([link(x.n), `<span lang="sa">${esc(x.namavali.dev)}</span>`, esc(x.namavali.rule)])));
  if (k === 'vyakhyaCount') return String(S.withVyakhya);
  if (k === 'stats') return table(['Measure', 'Count'], Object.entries(S).map(([a, b]) => row([esc(a), esc(b)])));
  return '';
}

// ---------------------------------------------------------------- interactions
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1600); }
async function copy(text) { try { await navigator.clipboard.writeText(text); toast(t('copied')); } catch { toast(text); } }
function shareUrl(n) { return location.href.split('#')[0] + '#/nama/' + n; }

function wire() {
  $('#q').addEventListener('input', () => { renderList(); renderBanner(); });
  $('#h-title').addEventListener('click', openIntro);
  $('#i-enter').addEventListener('click', () => closeIntro());
  $('#intro').addEventListener('click', e => {
    if (e.target.id === 'intro') closeIntro();
    const g = e.target.closest('[data-go]'); if (g) { closeIntro(true); go('#/nama/' + g.dataset.go); }
  });
  document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
  $('#jump-nama').addEventListener('submit', e => { e.preventDefault(); const n = +$('#jn').value; if (n >= 1 && n <= 1000) { $('#jn').value = ''; go('#/nama/' + n); } });
  $('#jump-shloka').addEventListener('submit', e => { e.preventDefault(); const s = +$('#js').value; if (s >= 1 && s <= 107) { $('#js').value = ''; go('#/shloka/' + s); } });
  // settings
  $('#btn-settings').addEventListener('click', () => { const o = $('#settings').classList.toggle('open'); $('#btn-settings').setAttribute('aria-expanded', o); });
  const setFs = d => { prefs.fs = Math.max(14, Math.min(26, (prefs.fs || 17) + d)); savePrefs(); document.documentElement.style.setProperty('--fs', prefs.fs + 'px'); };
  $('#fs-minus').addEventListener('click', () => setFs(-1));
  $('#fs-plus').addEventListener('click', () => setFs(1));
  document.querySelectorAll('[data-theme]').forEach(b => b.addEventListener('click', () => { prefs.theme = b.dataset.theme; savePrefs(); document.documentElement.dataset.theme = prefs.theme; applyLang(); }));
  document.addEventListener('click', e => { if (!e.target.closest('#settings, #btn-settings')) { $('#settings').classList.remove('open'); $('#btn-settings').setAttribute('aria-expanded', 'false'); } });
  // card
  $('#c-prev').addEventListener('click', () => step(-1));
  $('#c-next').addEventListener('click', () => step(1));
  $('#c-close').addEventListener('click', () => closeCard());
  $('#backdrop').addEventListener('click', e => { if (e.target.id === 'backdrop') closeCard(); });
  $('#c-sections').addEventListener('click', e => {
    const h = e.target.closest('[data-sec]'); if (!h) return;
    const n = +h.dataset.sec; if (state.open.has(n)) state.open.delete(n); else state.open.add(n);
    drawCard(true);
  });
  $('#c-foot').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const x = state.namas[state.card - 1];
    if (b.dataset.act === 'copy-sa') copy(`${x.n}. ${x.dev}\n${x.namavali.dev}\n${x.iast} — ${x.meaning.en}`);
    if (b.dataset.act === 'copy-te') copy(`${x.n}. ${x.te}\n${x.namavali.te}${x.meaning.te ? '\n' + x.meaning.te : ''}`);
    if (b.dataset.act === 'share') {
      const url = shareUrl(x.n);
      if (navigator.share) navigator.share({ title: `${x.n}. ${x.iast}`, text: `${x.dev} — ${x.meaning.en}`, url }).catch(() => {});
      else copy(url);
    }
    if (b.dataset.act === 'bookmark') {
      const i = prefs.bookmarks.indexOf(x.n);
      if (i >= 0) prefs.bookmarks.splice(i, 1); else prefs.bookmarks.push(x.n);
      savePrefs(); drawCard(true);
      const row = document.getElementById('n' + x.n); if (row) row.outerHTML = rowHtml(x);
    }
    if (b.dataset.act === 'print') { state.namas.slice(state.shlokas[x.shloka - 1].from - 1, state.shlokas[x.shloka - 1].to).forEach(y => state.open.add(y.n)); drawCard(true).then(() => window.print()); }
  });
  // reading-view page buttons
  $('#page').addEventListener('click', e => {
    const b = e.target.closest('[data-stp]'); if (b) { const s = stotramSections()[+b.dataset.stp]; if (s) { go('#/stotram/' + s.id); window.scrollTo(0, 0); } }
    const p = e.target.closest('[data-pp]'); if (p) { go('#/' + p.dataset.pp); window.scrollTo(0, 0); }
  });
  // keyboard
  document.addEventListener('keydown', e => {
    if (introOpen()) { if (e.key === 'Escape') { e.preventDefault(); closeIntro(); } return; }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { if (e.key === 'Escape') e.target.blur(); return; }
    if (state.card) {
      if (e.key === 'Escape') closeCard();
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'ArrowRight') step(1);
      return;
    }
    if (e.key === '/') { e.preventDefault(); $('#q').focus(); }
    if (state.route.view === 'stotram' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const secs = stotramSections(); const i = secs.findIndex(s => s.id === state.route.sec);
      const j = i + (e.key === 'ArrowLeft' ? -1 : 1);
      if (secs[j]) { go('#/stotram/' + secs[j].id); window.scrollTo(0, 0); }
    }
  });
  // keep focus inside the open card (simple trap)
  $('#card').addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const f = [...$('#card').querySelectorAll('a[href], button:not([disabled])')];
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });
}

boot().catch(err => {
  console.error(err);
  document.getElementById('rows').innerHTML = `<p class="empty">Could not load the library data (${esc(err.message)}). If you opened index.html directly from disk, please serve the folder over HTTP (see README).</p>`;
});
