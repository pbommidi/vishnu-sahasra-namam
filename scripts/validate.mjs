// Dataset validation. Exits non-zero if any hard check fails, and writes
// docs/VALIDATION_REPORT.md with the full picture (hard checks + review items).
// Usage: node scripts/validate.mjs [--no-report]
import fs from 'node:fs';
import { ROOT } from './lib/paths.mjs';
import { devToTelugu, devToIast } from '../src/lib/translit.js';
import { skel } from './lib/align.mjs';

const read = p => JSON.parse(fs.readFileSync(ROOT + p, 'utf8'));
const N = read('data/namas.json');
const SH = read('data/shlokas.json');
const ST = read('data/stotram.json');
const STATS = read('data/stats.json');
const NC = read('data/build/names-core.json');
const STS = read('data/commentary/stotram-sastry.json');

const checks = [];
const check = (name, ok, detail = '') => checks.push({ name, ok: !!ok, detail });

// ---- completeness & numbering
check('Exactly 1,000 nāma entries', N.length === 1000, `found ${N.length}`);
check('Numbered 1–1000 with no gaps or duplicates', N.every((x, i) => x.n === i + 1));
const required = ['dev', 'te', 'iast', 'simple', 'namavali', 'meaning', 'shloka', 'ce', 'sastry'];
const missingField = N.filter(x => required.some(k => x[k] == null || x[k] === ''));
check('Every entry has all core fields', !missingField.length, missingField.map(x => x.n).join(' '));
check('Every entry has an English meaning', N.every(x => x.meaning.en && x.meaning.en.length > 2));
check('Every entry has a Telugu meaning', N.every(x => x.meaning.te), N.filter(x => !x.meaning.te).length + ' missing');
check('Telugu meanings contain Telugu script only (no stray Latin)', N.every(x => !x.meaning.te || !/[A-Za-z]/.test(x.meaning.te)));
check('Every entry has a nāmāvalī form beginning ॐ and ending नमः', N.every(x => /^ॐ .+ नमः$/.test(x.namavali.dev)));
check('Every entry has a Sastry 1927 page reference', N.every(x => Number.isInteger(x.sastry.page) && x.sastry.page >= 23 && x.sastry.page <= 160));

// ---- śloka mapping
check('Exactly 107 name-ślokas', SH.length === 107);
check('Śloka numbers are non-decreasing across names 1–1000', N.every((x, i) => i === 0 || x.shloka >= N[i - 1].shloka));
check('Each śloka covers a contiguous name range', SH.every((s, i) => s.from <= s.to && (i === 0 || s.from === SH[i - 1].to + 1)));
check('Śloka ranges cover 1–1000 exactly', SH[0].from === 1 && SH[106].to === 1000);
check('Each name-śloka aligns with BORI CE 13.135.(n+13)', SH.every(s => s.ce === '13.135.' + (s.n + 13)), SH.filter(s => s.ce !== '13.135.' + (s.n + 13)).map(s => s.n).join(' '));
check('Every name is linked to a word of its śloka', N.every(x => SH[x.shloka - 1].tokens.some(t => t.n && t.n.includes(x.n))));
check('Every Devanagari name was found in its śloka (sandhi-aware)', NC.names.every(x => x.inVerse));
check('Sastry printed verse-end counts confirm the division (≥ 95%)', NC.countCheck.matched / NC.countCheck.printedCounts >= 0.95,
  `${NC.countCheck.matched}/${NC.countCheck.printedCounts}; unmatched (OCR-damaged): ${NC.countCheck.unmatched.join(', ')}`);

// ---- scripts are derived, so must round-trip
check('Telugu script equals mechanical conversion of the Devanagari', N.every(x => x.te === devToTelugu(x.dev)));
check('IAST equals mechanical conversion of the Devanagari', N.every(x => x.iast.toLowerCase() === devToIast(x.dev).toLowerCase()));

// ---- repeated names preserved (not de-duplicated)
const forms = new Map(); for (const x of N) { const k = x.dev.replace(/\s/g, ''); forms.set(k, (forms.get(k) || 0) + 1); }
const repeated = [...forms.values()].filter(c => c > 1).length;
check('Repeated names are kept as separate entries', repeated > 50, `${repeated} distinct names occur more than once`);
check('Repeat cross-links are symmetric', N.every(x => !x.repeats || x.repeats.every(r => N[r - 1].repeats?.includes(x.n))));

// ---- stotram structure
const sec = id => ST.sections.find(s => s.id === id);
check('Stotram has 107 name-verses plus the traditional 108th', sec('stotram').verses.filter(v => v.kind === 'nama').length === 107);
check('Pūrva Bhāga contains the 13 Mahābhārata verses (CE 13.135.1–13)', sec('purva').verses.filter(v => v.source === 'mbh').map(v => v.ce).join() === Array.from({ length: 13 }, (_, i) => '13.135.' + (i + 1)).join());
check('Uttara Bhāga contains the 22 Mahābhārata verses (CE 13.135.121–142)', sec('uttara').verses.filter(v => v.source === 'mbh').map(v => v.ce).join() === Array.from({ length: 22 }, (_, i) => '13.135.' + (i + 121)).join());
check('Invocation, nyāsa, dhyāna and closing prayers are marked traditional', ['invocation', 'purva-nyasa', 'nyasa', 'kara-nyasa', 'shadanga-nyasa', 'dhyana', 'upasamhara', 'paryaya'].every(id => sec(id).verses.every(v => v.source === 'traditional')));

// ---- commentary files
let shCount = 0;
for (let c = 1; c <= 901; c += 100) shCount += Object.keys(read(`data/commentary/shankara-${String(c).padStart(3, '0')}.json`)).length;
check("Śaṅkara commentary present wherever Sastry gives one", shCount === STATS.withShankara, `${shCount} entries`);

// ---- report
const hardFail = checks.filter(c => !c.ok);
const list = (arr, f) => arr.length ? arr.map(f).join('\n') : '_none_';
const review = {
  grammarOnly: N.filter(x => x.namavali.status === 'grammar-only'),
  corrections: N.filter(x => x.correction),
  variants: N.filter(x => x.variant),
  glossOnly: N.filter(x => !x.sastry.hasCommentary),
  editorialEn: N.filter(x => x.meaning.enSource !== 'sastry-heading'),
  sastryNotes: N.filter(x => x.sastry.note),
};
const missingVerse = Array.from({ length: 13 }, (_, i) => i + 1).concat(Array.from({ length: 22 }, (_, i) => i + 121)).filter(n => !STS['13.135.' + n]);

const md = `# Content validation report

_Generated by \`scripts/validate.mjs\` on ${new Date().toISOString().slice(0, 10)}. Do not edit by hand._

## Summary

| | |
|---|---|
| Hard checks passed | **${checks.length - hardFail.length} / ${checks.length}** |
| Names | ${STATS.names} |
| Name-ślokas | ${STATS.shlokas} |
| Names with Śaṅkara's commentary (Sastry) | ${STATS.withShankara} |
| Names glossed in Sastry's heading only | ${review.glossOnly.length} |
| Names with appended Vyākhyā (other readings) | ${STATS.withVyakhya} |
| Telugu meanings (newly prepared, draft) | ${STATS.withTeluguMeaning} |
| Word-by-word analyses | ${STATS.withWordByWord} |
| Editorial explanations (EN / TE) | ${STATS.withExplanationEn} / ${STATS.withExplanationTe} |
| Nāmāvalī: attested in both witnesses / one / grammar only | ${STATS.namavaliAttestedBoth} / ${STATS.namavaliAttestedOne} / ${STATS.namavaliGrammarOnly} |

## Hard checks

${checks.map(c => `- ${c.ok ? '✅' : '❌'} ${c.name}${c.detail ? ` — ${c.detail}` : ''}`).join('\n')}

## Verification status — what "verified" means here

| Field | Status |
|---|---|
| Numbering, division, order | **Verified** against Sastry 1927 headings (all 1,000 located), Sastry's printed per-verse counts, and an independent name list (998/1000 agree; the 2 differences are documented by Sastry). |
| Devanagari name forms | **Verified** against the verse text (all 1,000), with ${review.corrections.length} witness errors corrected using BORI CE and Sastry — see below. |
| Śloka mapping | **Verified**: every name located in its verse; every verse aligned with BORI CE 13.135.14–120. |
| Telugu script, IAST | **Derived mechanically** from the Devanagari (lossless); cannot drift. |
| Nāmāvalī forms | **Rule-derived and cross-checked**; ${STATS.namavaliGrammarOnly} rest on grammar alone (listed below) and need scholarly confirmation. |
| English meanings | From Sastry's headings (${1000 - review.editorialEn.length}); ${review.editorialEn.length} condensed editorially from Sastry's commentary. |
| Śaṅkara commentary | Sastry's translation as transcribed (OCR); passage boundaries follow the scanned page order — a sentence displaced by a page break may sit under a neighbouring name. Needs proof-reading against the printed book. |
| Telugu meanings | **Not yet verified** — newly prepared drafts following Śaṅkara's sense; require review by a Telugu/Sanskrit scholar. |
| Word-by-word, detailed explanations, Telugu commentary summaries | **Not yet prepared** (0 / 1000) — tracked in PROJECT_STATUS.md. |

## Entries requiring manual review

### Nāmāvalī forms resting on grammar alone (${review.grammarOnly.length})
${list(review.grammarOnly, x => `- ${x.n}. ${x.dev} → ${x.namavali.dev} (${x.namavali.rule})`)}

### Corrections made to the witness name list (${review.corrections.length})
${list(review.corrections, x => `- ${x.n}. ${x.correction.witness ? x.correction.witness + ' → ' : ''}${x.dev}: ${x.correction.note}`)}

### Readings that differ between the recited text and CE + Sastry (${review.variants.length})
${list(review.variants, x => `- ${x.n}. ${x.dev} (recited: ${x.variant.recited}) — ${x.variant.note}`)}

### Sastry's own segmentation remarks (${review.sastryNotes.length})
${list(review.sastryNotes, x => `- ${x.n}. ${x.iast}: ${x.sastry.note}`)}

### English meanings condensed editorially (${review.editorialEn.length})
${list(review.editorialEn, x => `- ${x.n}. ${x.meaning.en}`)}

### Pūrva/Uttara verses without an extracted Sastry passage (${missingVerse.length})
${list(missingVerse, n => `- MBh 13.135.${n} (verse number damaged in the OCR)`)}

## Source conflicts noted
- Numbering 30–68: Sastry 1927 separates *nidhiḥ*/*avyayaḥ* and joins *jyeṣṭhaḥ śreṣṭhaḥ*; the common nāmāvalī does the reverse. This library follows Sastry; cards show the common number.
- 97/98: Sastry's Devanagari reads *siddhiḥ siddhaḥ*; his commentary, the CE and the recited text read *siddhaḥ siddhiḥ*. Followed the latter.
- Sastry's printed verse-end counts that do not match (OCR damage): ${NC.countCheck.unmatched.join(', ')}.

## Unverified references
- Scriptural references inside the Śaṅkara commentary are reproduced as printed by Sastry (1927) and have not been independently re-checked.
`;
if (!process.argv.includes('--no-report')) {
  fs.mkdirSync(ROOT + 'docs', { recursive: true });
  fs.writeFileSync(ROOT + 'docs/VALIDATION_REPORT.md', md);
}
for (const c of checks) console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.ok || !c.detail ? '' : ' — ' + c.detail}`);
console.log(`\n${checks.length - hardFail.length}/${checks.length} checks passed`);
process.exit(hardFail.length ? 1 : 0);
