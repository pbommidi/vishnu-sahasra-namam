// Small shared helpers: escaping, preferences, i18n, a safe Markdown subset.

export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---- preferences (localStorage, no accounts) ------------------------------
const KEY = 'vsn.prefs';
const DEFAULTS = { lang: 'en', theme: 'dark', fs: 17, bookmarks: [], last: 0, seenIntro: false };
export const prefs = (() => {
  let p = {};
  try { p = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { p = {}; }
  return { ...DEFAULTS, ...p };
})();
export function savePrefs() {
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* private mode */ }
}

// ---- i18n -----------------------------------------------------------------
const LOCALES = {};
export async function loadLocales(base) {
  const [en, te] = await Promise.all(['en', 'te'].map(l => fetch(base + 'locales/' + l + '.json').then(r => r.json())));
  LOCALES.en = en; LOCALES.te = te;
}
const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
// UI chrome language: Telugu in 'te' mode, English otherwise.
export const uiLang = () => (prefs.lang === 'te' ? 'te' : 'en');
export function t(key, vars = {}, lang = uiLang()) {
  let s = get(LOCALES[lang], key) ?? get(LOCALES.en, key) ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll('{' + k + '}', v);
  return s;
}
export const showEn = () => prefs.lang !== 'te';
export const showTe = () => prefs.lang !== 'en';

// ---- Markdown subset (headings, paragraphs, lists, quotes, tables,
// emphasis, links). Everything is escaped before markup is added.
function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(((?:https?:|#)[^)\s]+)\)/g, (m, txt, u) =>
      '<a href="' + u.replace(/"/g, '%22') + '"' + (u.startsWith('#') ? '' : ' target="_blank" rel="noopener"') + '>' + txt + '</a>');
}
export function md(src) {
  const L = (src || '').replace(/\r\n?/g, '\n').split('\n');
  const out = []; let i = 0;
  const brk = l => /^\s*$/.test(l) || /^(#{1,4}\s|>|\s*[-*]\s|\|)/.test(l);
  while (i < L.length) {
    const l = L[i];
    if (/^\s*$/.test(l)) { i++; continue; }
    const h = /^(#{1,4})\s+(.*)$/.exec(l);
    if (h) { const n = Math.min(4, h[1].length + 1); const id = h[2].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      out.push(`<h${n} id="${id}">${inline(h[2])}</h${n}>`); i++; continue; }
    if (/^\|/.test(l) && i + 1 < L.length && /^\|[\s:|-]+\|?\s*$/.test(L[i + 1])) {
      const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => inline(c.trim()));
      const head = cells(l); i += 2; const rows = [];
      while (i < L.length && /^\|/.test(L[i])) rows.push(cells(L[i++]));
      out.push('<div class="tw"><table><thead><tr>' + head.map(c => `<th>${c}</th>`).join('') + '</tr></thead><tbody>' +
        rows.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>');
      continue;
    }
    if (/^>/.test(l)) { const b = []; while (i < L.length && /^>/.test(L[i])) b.push(L[i++].replace(/^>\s?/, ''));
      out.push('<blockquote>' + md(b.join('\n')) + '</blockquote>'); continue; }
    if (/^\s*[-*]\s+/.test(l)) { const it = []; while (i < L.length && /^\s*[-*]\s+/.test(L[i])) it.push('<li>' + inline(L[i++].replace(/^\s*[-*]\s+/, '')) + '</li>');
      out.push('<ul>' + it.join('') + '</ul>'); continue; }
    const b = []; while (i < L.length && !brk(L[i])) b.push(L[i++]);
    if (b.length) out.push('<p>' + b.map(inline).join(' ') + '</p>'); else i++;
  }
  return out.join('');
}
