// Builds data/stotram.json from the Sanskrit Wikisource text, and labels each
// verse as Mahābhārata (found in BORI CE 13.135) or traditional recitation.
// Usage: node scripts/build/stotram.mjs
import fs from 'node:fs';
import { similarity } from '../lib/align.mjs';

import { ROOT } from '../lib/paths.mjs';
const wiki = fs.readFileSync(ROOT + 'sources/raw/wikisource-stotram.wiki', 'utf8');
const ceRaw = fs.readFileSync(ROOT + 'sources/raw/bori-ce-13-135.txt', 'utf8');

// ---- BORI CE: verse id -> text ------------------------------------------
const ce = new Map();
for (const line of ceRaw.split('\n')) {
  const m = /^13135(\d{3})([a-f])\s+(.*)$/.exec(line.trim());
  if (!m) continue;
  const v = String(+m[1]);
  ce.set(v, (ce.get(v) ? ce.get(v) + ' ' : '') + m[3].trim());
}
const ceVerses = [...ce.entries()];

function ceMatch(dev) {
  let best = null;
  for (const [v, t] of ceVerses) {
    const s = similarity(dev, t);
    if (!best || s > best.s) best = { v, s, t };
  }
  return best;
}

// ---- Wikisource: split into headed sections of verses -----------------------
const DIGITS = { '०': 0, '१': 1, '२': 2, '३': 3, '४': 4, '५': 5, '६': 6, '७': 7, '८': 8, '९': 9 };
const devNum = s => +[...s].map(c => DIGITS[c] ?? c).join('');

function sectionsFromWiki(text) {
  const body = text.split('==स्रोतः==')[0];
  const parts = body.split(/^==\s*(.+?)\s*==\s*$/m);
  const out = [];
  for (let i = 1; i < parts.length; i += 2) out.push({ head: parts[i].trim(), raw: parts[i + 1] });
  return out;
}

// A verse ends at a line carrying ॥<number>॥ (or a bare ॥ for unnumbered
// traditional verses). Speaker lines ("X उवाच") are attached to the next verse.
function versesFrom(raw) {
  const lines = raw.replace(/<\/?poem>/g, '').replace(/'''|''/g, '').split('\n')
    .map(l => l.replace(/[‌‍]/g, '').trim()).filter(Boolean);
  const verses = []; let buf = []; let speaker = null; const notes = [];
  for (const l of lines) {
    if (/उवाच|उवाच।|^श्रीभगवानुवाच|^पार्वत्युवाच|^ईश्वर उवाच|^ब्रह्मोवाच/.test(l) && !/॥/.test(l) && l.length < 40) {
      speaker = l.replace(/\s*[-—–]+\s*$/, '').replace(/।$/, '').trim(); continue;
    }
    if (/ॐ नम इति।?$/.test(l) || /^॥\s*हरिः ॐ\s*॥$/.test(l) || /^॥ॐ तत्सदिति ॥$/.test(l) || /^॥हरिः ॐ तत्सत्॥$/.test(l) || /^इति .*सम्पूर्णम्/.test(l) || /^ॐ नमो विष्णवे प्रभविष्णवे/.test(l)) {
      notes.push({ after: verses.length, text: l }); continue;
    }
    buf.push(l);
    const m = /॥\s*([०-९0-9]+)\s*॥\s*$/.exec(l);
    if (m || /॥\s*$/.test(l)) {
      const dev = buf.join('\n').replace(/\s*॥\s*[०-९0-9]*\s*॥\s*$/, ' ॥').replace(/।\s*\n/g, ' ।\n').replace(/\s+\|\s*\n/g, ' ।\n');
      verses.push({ n: m ? devNum(m[1]) : null, dev: dev.replace(/ +/g, ' '), speaker });
      buf = []; speaker = null;
    }
  }
  if (buf.length) verses.push({ n: null, dev: buf.join('\n'), speaker, prose: true });
  return { verses, notes };
}

const SECTION_META = {
  'मूलपाठः': null, // split below into invocation + pūrva bhāga
  'पूर्वन्यासः': { id: 'purva-nyasa', en: 'Pūrva-nyāsa (preliminary declaration)', te: 'పూర్వన్యాసం', prose: true },
  'अथ न्यासः': { id: 'nyasa', en: 'Ṛṣyādi-nyāsa', te: 'ఋష్యాదిన్యాసం', prose: true },
  'अथ करन्यासः': { id: 'kara-nyasa', en: 'Kara-nyāsa', te: 'కరన్యాసం', prose: true },
  'अथ षडङ्गन्यासः': { id: 'shadanga-nyasa', en: 'Ṣaḍaṅga-nyāsa', te: 'షడంగన్యాసం', prose: true },
  'अथ ध्यानम्': { id: 'dhyana', en: 'Dhyāna Ślokas (meditation verses)', te: 'ధ్యాన శ్లోకాలు' },
  'स्तोत्रम्‌': { id: 'stotram', en: 'The Sahasranāma Stotram', te: 'సహస్రనామ స్తోత్రం' },
  'उत्तरन्यासः': { id: 'uttara', en: 'Uttara Bhāga & Phalaśruti', te: 'ఉత్తర భాగం · ఫలశ్రుతి' },
  'उपसंहारश्लोकाः': { id: 'upasamhara', en: 'Concluding prayers', te: 'ఉపసంహార శ్లోకాలు' },
  'पर्यायोपसंहारश्लोकाः': { id: 'paryaya', en: 'Alternative concluding verses', te: 'పర్యాయ ఉపసంహార శ్లోకాలు' },
};

const sections = [];
const MBH_THRESHOLD = 0.8;

for (const { head, raw } of sectionsFromWiki(wiki)) {
  const key = head.replace(/‌|‍/g, '').trim();
  const { verses, notes } = versesFrom(raw);
  const label = (v, s) => {
    const m = ceMatch(v.dev);
    const mbh = m && m.s >= MBH_THRESHOLD;
    return { ...v, source: mbh ? 'mbh' : 'traditional', ce: mbh ? '13.135.' + m.v : null, ceSimilarity: m ? +m.s.toFixed(3) : 0, ...(s || {}) };
  };
  if (key === 'मूलपाठः') {
    const inv = verses.filter(v => v.n && v.n <= 6);
    const purva = verses.filter(v => v.n && v.n >= 7);
    sections.push({ id: 'invocation', title: { en: 'Invocation', te: 'ప్రార్థన', sa: 'प्रार्थना' }, verses: inv.map(v => label(v)), notes: notes.filter(n => n.after <= inv.length) });
    sections.push({ id: 'purva', title: { en: 'Pūrva Bhāga — the dialogue of Bhīṣma and Yudhiṣṭhira', te: 'పూర్వ భాగం — భీష్మ యుధిష్ఠిర సంవాదం', sa: 'पूर्वभागः' }, verses: purva.map(v => label(v)) });
    continue;
  }
  const meta = SECTION_META[key] || SECTION_META[head];
  if (!meta) { console.warn('unmapped section', head); continue; }
  sections.push({
    id: meta.id, title: { en: meta.en, te: meta.te, sa: head.replace(/^अथ /, '') }, prose: !!meta.prose,
    verses: verses.map(v => label(v)), notes,
  });
}

// The 108th verse of the stotram section (वनमाली गदी…) is a traditional
// addition: it is not in the CE and carries no counted names.
const st = sections.find(s => s.id === 'stotram');
for (const v of st.verses) v.kind = v.n <= 107 ? 'nama' : 'traditional-addendum';

// Closing verses quoted from the Bhagavad Gītā (well-known attributions).
const GITA = { 29: 'Bhagavad Gītā 18.78', 30: 'Bhagavad Gītā 9.22', 31: 'Bhagavad Gītā 4.8' };
for (const v of sections.find(s => s.id === 'uttara').verses) if (GITA[v.n]) v.quoted = GITA[v.n];

// Report
for (const s of sections) {
  const mbh = s.verses.filter(v => v.source === 'mbh').length;
  console.log(`${s.id.padEnd(16)} verses=${String(s.verses.length).padStart(3)} mbh=${mbh}`);
}
const namaV = st.verses.filter(v => v.kind === 'nama');
const weak = namaV.filter(v => v.source !== 'mbh');
console.log('nama verses', namaV.length, 'not aligned to CE:', weak.map(v => v.n + ':' + v.ceSimilarity));
// CE numbering must run 14..120 in order for the nama verses
const bad = namaV.filter(v => v.ce !== '13.135.' + (v.n + 13));
console.log('nama verses whose CE id is not n+13:', bad.map(v => `${v.n}->${v.ce}`));

fs.mkdirSync(ROOT + 'data', { recursive: true });
fs.writeFileSync(ROOT + 'data/stotram.json', JSON.stringify({
  source: {
    base: 'sa.wikisource.org — विष्णुसहस्रनामस्तोत्रम्‌ (CC BY-SA 4.0)',
    collation: 'BORI Critical Edition, Mahābhārata 13.135 (digital text: shreevatsa/mahabharata-align-copy, MIT)',
  },
  sections,
}, null, 1));
console.log('wrote data/stotram.json');
