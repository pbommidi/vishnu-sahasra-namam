// Assembles the published dataset from the build intermediates and the
// hand-authored content files.
//   data/namas.json                       core fields for all 1,000 names
//   data/shlokas.json                     the 107 name-verses with name ranges
//   data/commentary/shankara-NNN.json     Sastry's translation, chunks of 100
//   data/commentary/vyakhya-NNN.json      the appended Vyākhyā (other readings)
// Authored content (merged when present):
//   content/te/meanings.json              { n: "Telugu meaning" }
//   content/wbw/*.json                    { n: { split:[{dev, en, te}], note } }
//   content/explanations/en-*.json, te-*.json  { n: "editorial explanation" }
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib/paths.mjs';
import { devToIast, devToTelugu, iastToSimple, capitalise } from '../../src/lib/translit.js';
import { skel } from '../lib/align.mjs';
import { core } from './align-names.mjs';

const read = p => JSON.parse(fs.readFileSync(ROOT + p, 'utf8'));
const { names } = read('data/build/names-core.json');
const S = read('data/build/sastry-entries.json');
const NV = read('data/build/namavali.json');
const st = read('data/stotram.json');
const verses = st.sections.find(s => s.id === 'stotram').verses.filter(v => v.kind === 'nama');

function mergeDir(dir) {
  const out = {};
  const d = ROOT + dir;
  if (!fs.existsSync(d)) return out;
  for (const f of fs.readdirSync(d).filter(f => f.endsWith('.json')).sort()) {
    const j = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));
    for (const [k, v] of Object.entries(j)) if (!k.startsWith('_')) out[k] = v;
  }
  return out;
}
const TE_MEANING = mergeDir('content/te-meanings');
const EN_MEANING = mergeDir('content/en-meanings');
const WBW = mergeDir('content/wbw');
const EXPL_EN = mergeDir('content/explanations-en');
const EXPL_TE = mergeDir('content/explanations-te');
const SHANKARA_TE = mergeDir('content/shankara-te');

// OCR tidy-up for display (conservative: character-level only).
const tidy = s => (s || '')
  .replace(/VISHNU\s+[SB]AHAS[RH]ANAMA\s*\d{0,3}/g, ' ').replace(/(\w)- (\w)/g, '$1$2')
  .replace(/[äâ]/g, 'ā').replace(/[ÄÂ]/g, 'Ā').replace(/[üû]/g, 'ū').replace(/[î]/g, 'ī').replace(/ı/g, 'ī')
  .replace(/Å/g, 'Ā').replace(/å/g, 'ā')
  .replace(/\s+([,.;:])/g, '$1').replace(/\s{2,}/g, ' ').trim();

// Common (modern nāmāvalī) numbering, which differs from Sastry 1927 in 30–68.
function commonNumber(n) {
  if (n <= 29) return String(n);
  if (n === 30 || n === 31) return '30';
  if (n >= 32 && n <= 67) return String(n - 1);
  if (n === 68) return '67–68';
  return String(n);
}

// Repeated names: same Devanagari form (ignoring spaces).
const byForm = new Map();
for (const x of names) {
  const k = x.dev.replace(/\s/g, '');
  (byForm.get(k) || byForm.set(k, []).get(k)).push(x.n);
}

const firstSentence = t => {
  const m = /^(.{8,140}?[.;])\s/.exec(t || '');
  return m ? m[1].replace(/[.;]$/, '') : '';
};

const namas = names.map(x => {
  const s = S[x.n - 1];
  const nv = NV[x.n - 1];
  const iast = devToIast(x.dev);
  const nvIast = devToIast(nv.namavali);
  const v = verses[x.verse - 1];
  const gloss = tidy(s.gloss).replace(/^[“"']|[”"']$/g, '');
  const fromComm = tidy(firstSentence(s.shankara.replace(/^\s*\d{1,3}\s+/, '').replace(/^(\(\d[^)]*\)\s*)+/, '')));
  const meaningEn = EN_MEANING[x.n] || gloss || fromComm;
  const enSource = EN_MEANING[x.n] ? 'editorial-from-sastry' : gloss ? 'sastry-heading' : 'sastry-commentary-first-sentence';
  const repeats = byForm.get(x.dev.replace(/\s/g, '')).filter(k => k !== x.n);
  return {
    n: x.n,
    shloka: x.verse,
    ce: '13.135.' + (x.verse + 13),
    commonNumber: commonNumber(x.n) === String(x.n) ? undefined : commonNumber(x.n),
    dev: x.dev,
    te: devToTelugu(x.dev),
    iast: capitalise(iast),
    simple: capitalise(iastToSimple(iast)),
    namavali: { dev: nv.namavali, te: devToTelugu(nv.namavali), iast: capitalise(nvIast), status: nv.status, rule: nv.rule, ...(nv.traditionalReading ? { traditional: nv.traditionalReading } : {}) },
    meaning: {
      en: meaningEn,
      enSource,
      te: TE_MEANING[x.n] || null,
    },
    wbw: WBW[x.n] || null,
    explanation: { en: EXPL_EN[x.n] || null, te: EXPL_TE[x.n] || null },
    shankaraTe: SHANKARA_TE[x.n] || null,
    sastry: { page: s.page, heading: tidy(s.nameRoman), note: s.sastryNote || undefined, hasCommentary: !!(s.shankara && s.shankara.length > 3), hasVyakhya: !!s.vya },
    repeats: repeats.length ? repeats : undefined,
    variant: x.variant ? { recited: x.variant.recited, note: x.variant.note } : undefined,
    correction: x.correction ? { witness: x.witnessDev, note: x.correction } : undefined,
  };
});

// Commentary chunks
fs.mkdirSync(ROOT + 'data/commentary', { recursive: true });
for (let c = 0; c < 10; c++) {
  const sh = {}, vy = {};
  for (let n = c * 100 + 1; n <= c * 100 + 100; n++) {
    const s = S[n - 1];
    if (s.shankara && s.shankara.length > 3) sh[n] = tidy(s.shankara);
    if (s.vya) vy[n] = tidy(s.vya);
  }
  const tag = String(c * 100 + 1).padStart(3, '0');
  fs.writeFileSync(ROOT + `data/commentary/shankara-${tag}.json`, JSON.stringify(sh));
  fs.writeFileSync(ROOT + `data/commentary/vyakhya-${tag}.json`, JSON.stringify(vy));
}

// Shlokas: the 107 name-verses. Each verse is split into word tokens and
// each token lists the names that begin inside it, so the reader can link
// every name in the running text.
function tokenise(dev, ns) {
  const toks = dev.replace(/\n/g, ' \n ').split(/ +/).filter(Boolean);
  let cat = '', starts = [];
  toks.forEach((tk, i) => { starts.push(cat.length); cat += skel(tk); });
  const tokOf = pos => { let k = 0; for (let i = 0; i < starts.length; i++) if (starts[i] <= pos && skel(toks[i]).length) k = i; return k; };
  const names = toks.map(() => []);
  let pos = 0;
  for (const x of ns) {
    const first = x.dev.split(' ')[0];
    const c = core(first).replace(/^[ािीुूृेैोौ]/, '');
    let at = cat.indexOf(c, pos);
    if (at < 0) at = pos; // sandhi-hidden start: attach to current token
    names[tokOf(at)].push(x.n);
    pos = at + Math.max(1, c.length - 1);
  }
  return toks.map((tk, i) => ({ d: tk, n: names[i].length ? names[i] : undefined }));
}
const shlokas = verses.map((v, i) => {
  const nsObj = namas.filter(x => x.shloka === i + 1);
  const ns = nsObj.map(x => x.n);
  return { n: i + 1, ce: v.ce, dev: v.dev, te: devToTelugu(v.dev), iast: devToIast(v.dev), from: ns[0], to: ns[ns.length - 1], tokens: tokenise(v.dev, nsObj) };
});
const unlinked = [];
for (const sh of shlokas) { const got = sh.tokens.flatMap(t => t.n || []); for (let n = sh.from; n <= sh.to; n++) if (!got.includes(n)) unlinked.push(n); }
console.log('names not linked to a verse token:', unlinked.length ? unlinked.join(' ') : 'none');

fs.writeFileSync(ROOT + 'data/namas.json', JSON.stringify(namas));
fs.writeFileSync(ROOT + 'data/shlokas.json', JSON.stringify(shlokas));

const cnt = k => namas.filter(k).length;
const stats = {
  names: namas.length,
  shlokas: shlokas.length,
  withShankara: cnt(x => x.sastry.hasCommentary),
  withVyakhya: cnt(x => x.sastry.hasVyakhya),
  withTeluguMeaning: cnt(x => x.meaning.te),
  withWordByWord: cnt(x => x.wbw),
  withExplanationEn: cnt(x => x.explanation.en),
  withExplanationTe: cnt(x => x.explanation.te),
  repeatedNameEntries: cnt(x => x.repeats),
  namavaliAttestedBoth: cnt(x => x.namavali.status === 'attested-both'),
  namavaliAttestedOne: cnt(x => x.namavali.status === 'attested-one'),
  namavaliGrammarOnly: cnt(x => x.namavali.status === 'grammar-only'),
};
// Manifest of optional authored content, so the app never probes for missing files.
const pagesDir = ROOT + 'content/pages';
const manifest = { pages: fs.existsSync(pagesDir) ? fs.readdirSync(pagesDir).filter(f => f.endsWith('.md')).sort() : [],
  stotramMeanings: fs.existsSync(ROOT + 'content/stotram-meanings.json') };
fs.writeFileSync(ROOT + 'data/content-manifest.json', JSON.stringify(manifest));
fs.writeFileSync(ROOT + 'data/stats.json', JSON.stringify(stats, null, 1));
console.log(stats);
