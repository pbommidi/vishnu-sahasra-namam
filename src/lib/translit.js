// Script conversion for Sanskrit text. Pure functions, shared by the browser
// app and the Node build/validation scripts (ES module, no dependencies).
//
// Devanagari -> Telugu is a lossless code-point shift: the two Unicode blocks
// are laid out in parallel. Devanagari -> IAST follows the ISO 15919/IAST
// convention used in scholarly editions (ṃ for anusvāra, ḥ for visarga).

const DEV_START = 0x0900, DEV_END = 0x097f, TE_OFFSET = 0x0300;

// Characters that do not shift cleanly into the Telugu block.
const TE_SPECIAL = {
  'ॐ': 'ఓం',
  '।': '।', '॥': '॥', // the dandas are shared by both scripts in Unicode
  '़': '',        // nukta: not used in Sanskrit
};

export function devToTelugu(s, { digits = 'latin', finalAnusvara = true } = {}) {
  let out = '';
  // Telugu printing convention: word-final म् is written as anusvāra (విశ్వం).
  if (finalAnusvara) s = (s || '').replace(/म्(?=$|[\s।॥,;:.!?)'’"-])/g, 'ं');
  for (const ch of s || '') {
    if (ch in TE_SPECIAL) { out += TE_SPECIAL[ch]; continue; }
    const c = ch.codePointAt(0);
    if (c >= 0x0966 && c <= 0x096f) {               // Devanagari digits
      out += digits === 'latin' ? String(c - 0x0966) : String.fromCodePoint(c + TE_OFFSET);
      continue;
    }
    if (c >= DEV_START && c <= DEV_END) out += String.fromCodePoint(c + TE_OFFSET);
    else out += ch;
  }
  return out;
}

const VOWELS = {
  'अ': 'a', 'आ': 'ā', 'इ': 'i', 'ई': 'ī', 'उ': 'u', 'ऊ': 'ū', 'ऋ': 'ṛ', 'ॠ': 'ṝ',
  'ऌ': 'ḷ', 'ॡ': 'ḹ', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au',
};
const MATRAS = {
  'ा': 'ā', 'ि': 'i', 'ी': 'ī', 'ु': 'u', 'ू': 'ū', 'ृ': 'ṛ', 'ॄ': 'ṝ', 'ॢ': 'ḷ',
  'ॣ': 'ḹ', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au',
};
const CONSONANTS = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ṅ',
  'च': 'c', 'छ': 'ch', 'ज': 'j', 'झ': 'jh', 'ञ': 'ñ',
  'ट': 'ṭ', 'ठ': 'ṭh', 'ड': 'ḍ', 'ढ': 'ḍh', 'ण': 'ṇ',
  'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'ळ': 'ḻ',
  'श': 'ś', 'ष': 'ṣ', 'स': 's', 'ह': 'h',
};
const OTHERS = {
  'ं': 'ṃ', 'ः': 'ḥ', 'ँ': 'm̐', 'ऽ': '’', 'ॐ': 'oṃ', '।': '|', '॥': '||',
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};
const VIRAMA = '्';

export function devToIast(s) {
  const chars = [...(s || '')];
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch in CONSONANTS) {
      out += CONSONANTS[ch];
      const next = chars[i + 1];
      if (next === VIRAMA) { i++; continue; }
      if (next in MATRAS) { out += MATRAS[next]; i++; continue; }
      out += 'a';
      continue;
    }
    if (ch in VOWELS) { out += VOWELS[ch]; continue; }
    if (ch in OTHERS) { out += OTHERS[ch]; continue; }
    if (ch === '‌' || ch === '‍' || ch === '़') continue; // ZWNJ/ZWJ/nukta
    out += ch;
  }
  // A visarga/anusvara written after a vowel sign is already handled; tidy
  // "a" + "i"/"u" sequences that came from separate vowels (e.g. अइ) are rare
  // enough in this text to leave alone.
  return out;
}

// Title-case the first letter of an IAST word (keeps diacritics).
export function capitalise(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

// A plain-English reading aid. Deliberately simple and predictable: it is a
// pronunciation hint for readers who do not know IAST, not a phonetic system.
export function iastToSimple(s) {
  return (s || '')
    .replace(/jñ/g, 'gny')
    .replace(/ch/g, 'chh')
    .replace(/c(?!hh)/g, 'ch')
    .replace(/[śṣ]/g, 'sh').replace(/[ŚṢ]/g, 'Sh')
    .replace(/ā/g, 'aa').replace(/Ā/g, 'Aa')
    .replace(/ī/g, 'ee').replace(/Ī/g, 'Ee')
    .replace(/ū/g, 'oo').replace(/Ū/g, 'Oo')
    .replace(/ṝ/g, 'ree').replace(/ṛ/g, 'ri').replace(/Ṛ/g, 'Ri')
    .replace(/ḷ/g, 'lri')
    .replace(/[ṭ]/g, 't').replace(/[ḍ]/g, 'd').replace(/[ṇ]/g, 'n')
    .replace(/ṅ/g, 'n').replace(/ñ/g, 'n')
    .replace(/ṃ/g, 'm').replace(/m̐/g, 'm').replace(/ḥ/g, 'h')
    .replace(/’/g, '');
}

// Search folding: lowercase, strip diacritics, collapse the common informal
// spellings (sh/s, aa/a, ee/i, oo/u, v/w, ri/r) so that "Vishnu", "Viṣṇu",
// "vishnuh" and "VIŚṆU" all meet. Devanagari and Telugu are kept as-is
// (minus vowel-length-insensitive marks are NOT folded there: those scripts
// are matched exactly, after removing spaces and punctuation).
export function foldLatin(s) {
  return (s || '')
    .toLowerCase()
    .replace(/[śṣ]/g, 's')
    .replace(/ṛ/g, 'r').replace(/ṝ/g, 'r')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/sh/g, 's').replace(/ch/g, 'c').replace(/w/g, 'v')
    .replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u')
    .replace(/ri/g, 'r')
    .replace(/([bcdgjkptḍ])h/g, '$1')    // aspirates: bh -> b, th -> t ...
    .replace(/h\b/g, '')                 // final visarga written as h
    .replace(/m\b/g, '')                 // final m / anusvara
    .replace(/[^a-z0-9ऀ-ॿఀ-౿]+/g, '');
}

export function foldIndic(s) {
  return (s || '').replace(/[\s‌‍।॥|.,;:'’"()\-–—]+/g, '');
}
