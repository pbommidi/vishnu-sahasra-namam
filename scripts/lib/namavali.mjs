// Derives the nāmāvalī (dative singular, "ॐ … नमः") form from a name in its
// pausal nominative form. Rule-based; every result is cross-checked against
// independent nāmāvalī witnesses by scripts/build/namavali.mjs, and the rule
// used is recorded so that reviewers can see why a form was produced.

const C = '[क-हळ]';                 // consonant letter
const reEnd = (s) => new RegExp(s + '$');

// Pronominal (sarvanāma) stems take -smai.
const PRONOMINAL = { 'विश्वम्': 'विश्वस्मै', 'सर्वः': 'सर्वस्मै', 'परम्': 'परस्मै', 'तत्': 'तस्मै', 'यत्': 'यस्मै', 'किम्': 'कस्मै', 'कः': 'कस्मै', 'एकः': 'एकस्मै', 'नैकः': 'नैकस्मै' };

// Whole-word special cases (irregular or stem not recoverable from the
// nominative alone). Each is a standard Pāṇinian form.
const SPECIAL = {
  'अहः': ['अह्ने', 'an-stem neuter ahan'],
  'परमा': ['परमायै', 'feminine ā-stem adjective'],
  'लक्ष्मीः': ['लक्ष्म्यै', 'feminine ī-stem'],
  'श्रीः': ['श्रियै', 'feminine ī-stem (root noun)'],
  'भूः': ['भुवे', 'ū-stem root noun'],
  'भिषक्': ['भिषजे', 'j-stem bhiṣaj'],
  'ब्रह्म': ['ब्रह्मणे', 'an-stem neuter'],
  'धाम': ['धाम्ने', 'an-stem neuter'],
  'शर्म': ['शर्मणे', 'an-stem neuter'],
  'साम': ['साम्ने', 'an-stem neuter'],
  'सत्ता': ['सत्तायै', 'feminine ā-stem'],
  'निष्ठा': ['निष्ठायै', 'feminine ā-stem'],
  'श्रेयः': ['श्रेयसे', 'as-stem neuter śreyas'],
  'सन्तः': ['सद्भ्यो', 'plural name: dative plural of sat, with visarga sandhi before namaḥ'],
  'शान्तिः': ['शान्त्यै', 'feminine i-stem: -yai (optional -aye also correct; both witnesses use -yai)'],
  'स्वस्ति': ['स्वस्तये', 'indeclinable treated as i-stem noun (as in nāmāvalī usage)'],
  'सनात्': ['सनाते', 'indeclinable sanāt treated as t-stem (as in nāmāvalī usage)'],
  'जगतः': ['जगतः', 'genitive singular (unchanged)'],
  'भूर्भुवः': ['भुवोभुवे', 'bhūḥ (support) of bhuvaḥ (the earth, gen.): genitive placed first, as in nāmāvalī usage'],
};

// Names written with internal sandhi that are two words grammatically.
// The nāmāvalī declines each word; the traditional reading (only the last
// word declined) is recorded separately by the caller.
export const WORD_SPLIT = {
  'वाचस्पतिरुदारधीः': ['वाचस्पतिः', 'उदारधीः'],
  'वाचस्पतिरयोनिजः': ['वाचस्पतिः', 'अयोनिजः'],
  'ज्ञानमुत्तमम्': ['ज्ञानम्', 'उत्तमम्'],
  'पदमनुत्तमम्': ['पदम्', 'अनुत्तमम्'],
};

// Is there a ṇatva trigger (र, ष, ऋ, ॠ) before position i with only
// permitted interveners (vowels, ह य व र, ka- and pa-varga, anusvāra) between?
function natva(stem) {
  const chars = [...stem];
  for (let i = chars.length - 1; i >= 0; i--) {
    const c = chars[i];
    if (/[रषऋॠृॄ]/.test(c)) return true;
    if (/[ािीुूृॄेैोौअआइईउऊएऐओऔ्ंहयव]/.test(c)) continue;
    if (/[कखगघङपफबभम]/.test(c)) continue;
    return false;
  }
  return false;
}
const nn = (stem) => (natva(stem) ? 'ण' : 'न');

// an-stems: drop the stem's a before the ending unless the n is preceded by
// m or v which is itself preceded by a consonant (ātman-e, karman-e, but nāmn-e).
function anStem(base /* without final ā */, r) {
  // base ends in the consonant before -an, e.g. आत्म, कर्म, मूर्ध, धन्व, साम
  const chars = [...base];
  const last = chars.slice(-1)[0];           // consonant letter (with inherent a)
  const prev = chars.slice(-2, -1)[0];
  const keepA = /[मव]/.test(last) && prev === '्';
  const stemNoA = base;                      // e.g. आत्म  (inherent a = stem a)
  if (keepA) return [stemNoA + nn(stemNoA) + 'े', r + ': an-stem, a retained after consonant + m/v'];
  return [stemNoA + '्' + nn(stemNoA) + 'े', r + ': an-stem, a dropped'];
}

export function dative(word) {
  const w = word.trim();
  if (PRONOMINAL[w]) return [PRONOMINAL[w], 'pronominal stem: -smai'];
  if (SPECIAL[w]) return SPECIAL[w];
  // genitive plural inside multi-word names stays unchanged
  if (/(?:ाम्|ां|णाम्|नाम्|ानाम्)$/.test(w) && /ा(?:म्|ं)$/.test(w)) return [w, 'genitive plural (unchanged)'];

  // --- nī-stems (agraṇīḥ), āśis (ghṛtāśīḥ), śrī at compound end, dhāman
  if (reEnd('णीः').test(w)) return [w.replace(/णीः$/, 'ण्ये'), 'nī-stem: -ṇye'];
  if (reEnd('शीः').test(w)) return [w.replace(/शीः$/, 'शिषे'), 'āśis-stem: -āśiṣe'];
  if (reEnd('श्रीः').test(w)) return [w.replace(/श्रीः$/, 'श्रिये'), 'śrī at end of bahuvrīhi: -śriye'];
  if (reEnd('धाम').test(w)) return [w.replace(/धाम$/, 'धाम्ने'), 'an-stem neuter dhāman'];
  // --- as-stems: -āḥ
  if (reEnd('ाः').test(w)) return [w.replace(/ाः$/, 'से'), 'as-stem: -ase'];
  // --- is/us-stems
  if (/(वपुः|ज्योतिः|हविः|अर्चिः|र्चिः)$/.test(w)) return [w.replace(/िः$/, 'िषे').replace(/ुः$/, 'ुषे'), 'is/us-stem: -iṣe/-uṣe'];
  // --- i-stems
  if (reEnd('िः').test(w)) return [w.replace(/िः$/, 'ये'), 'i-stem: -aye'];
  // --- ī as bahuvrīhi with dhī
  if (reEnd('धीः').test(w)) return [w.replace(/धीः$/, 'धिये'), 'dhī-stem: -dhiye'];
  // --- u-stems
  if (reEnd('ुः').test(w)) return [w.replace(/ुः$/, 'वे'), 'u-stem: -ave'];
  // --- ū-stems (svayambhū etc.)
  if (reEnd('ूः').test(w)) return [w.replace(/ूः$/, 'ुवे'), 'ū-stem: -uve'];
  // --- a-stems masculine: consonant + ḥ
  if (new RegExp(C + 'ः$').test(w)) return [w.replace(/ः$/, 'ाय'), 'a-stem: -āya'];
  // --- in-stems: -ī
  if (reEnd('ी').test(w)) { const st = w.slice(0, -1) + 'ि'; return [st + nn(w.slice(0, -1)) + 'े', 'in-stem: -ine/-iṇe']; }
  // --- mat/vat-stems: -ān
  if (reEnd('ान्').test(w)) return [w.replace(/ान्$/, 'ते'), 'mat/vat-stem: -ate'];
  // --- han-stems: -hā
  if (reEnd('हा').test(w)) return [w.replace(/हा$/, 'घ्ने'), 'han-stem: -ghne'];
  // --- tṛ-stems: -tā / -ṣṭā
  if (reEnd('ष्टा').test(w)) return [w.replace(/ष्टा$/, 'ष्ट्रे'), 'tṛ-stem: -tre'];
  if (reEnd('ता').test(w)) return [w.replace(/ता$/, 'त्रे'), 'tṛ-stem: -tre'];
  // --- an-stems: -mā, -vā, -dhā (ātmā, karmā, dhanvā, mūrdhā, parvā, sāmā)
  if (/(मा|वा|धा)$/.test(w)) return anStem(w.slice(0, -1), 'an-stem');
  // --- neuter a-stems: -am
  if (reEnd('म्').test(w) || (reEnd('ं').test(w))) return [w.replace(/(म्|ं)$/, 'ाय'), 'a-stem neuter: -āya'];
  // --- consonant stems (pausal)
  if (reEnd('त्').test(w) && !/(कृत्|भृत्|जित्|वित्|हृत्|पात्)$/.test(w)) return [w.replace(/त्$/, 'ते'), 't-stem: -te'];
  const CONS = [
    [/कृत्$/, 'कृते'], [/भृत्$/, 'भृते'], [/जित्$/, 'जिते'], [/वित्$/, 'विदे'], [/विद्$/, 'विदे'],
    [/हृत्$/, 'हृदे'], [/पात्$/, 'पदे'], [/भुक्$/, 'भुजे'], [/दृक्$/, 'दृशे'], [/स्पृक्$/, 'स्पृशे'],
    [/सृक्$/, 'सृजे'], [/धृक्$/, 'धृषे'], [/गुप्$/, 'गुपे'], [/गुब्$/, 'गुपे'], [/सत्$/, 'सते'],
  ];
  for (const [re, rep] of CONS) if (re.test(w)) return [w.replace(re, rep), 'consonant stem'];
  return [null, 'UNHANDLED'];
}

export function namavali(nameDev) {
  // Within a multi-word name, a word written with -o by sandhi is restored to
  // its pausal -aḥ before declension (स्थविरो ध्रुवः → स्थविरः ध्रुवः).
  const words = (WORD_SPLIT[nameDev] || nameDev.split(' ').filter(Boolean))
    .map((w, i, a) => (i < a.length - 1 ? w.replace(/ो$/, 'ः') : w));
  const parts = words.map(dative);
  if (parts.some(p => p[0] === null)) return { form: null, rule: 'unhandled: ' + words.join(' ') };
  return { form: 'ॐ ' + parts.map(p => p[0]).join(' ') + ' नमः', rule: parts.map(p => p[1]).join(' + ') };
}
