// Stricter witness check: compares the ending of each Devanagari name with the
// ending of Sastry's romanised heading. Catches stutaḥ/stutiḥ-type errors that
// a stem-only comparison misses. Prints suspects for manual adjudication.
import fs from 'node:fs';
import { ROOT } from '../lib/paths.mjs';
import { devToIast, foldLatin } from '../../src/lib/translit.js';
const { names } = JSON.parse(fs.readFileSync(ROOT + 'data/build/names-core.json'));
const S = JSON.parse(fs.readFileSync(ROOT + 'data/build/sastry-entries.json'));
const strip = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '')
  .replace(/sh/g, 's').replace(/ch/g, 'c').replace(/([bcdgjkpt])h/g, '$1').replace(/ri/g, 'r').replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u');
const tail = (s, k = 3) => strip(s).slice(-k);
const sus = [];
for (const x of names) {
  const a = strip(devToIast(x.dev).replace(/ḥ$/, 'h')), b = strip(S[x.n - 1].nameRoman);
  if (a.slice(-3) !== b.slice(-3)) sus.push(`${x.n}\t${x.dev}\t${devToIast(x.dev)}\tSastry: ${S[x.n - 1].nameRoman}`);
}
console.log(sus.length + ' suspects'); console.log(sus.join('\n'));
