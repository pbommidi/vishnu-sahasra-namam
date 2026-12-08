// Prints a compact authoring sheet for names a..b: number, Devanagari,
// Sastry's gloss and the first words of Śaṅkara's comment.
// Usage: node scripts/print-batch.mjs 1 100 [chars]
import fs from 'node:fs';
import { ROOT } from './lib/paths.mjs';
const [a, b, c = 110] = process.argv.slice(2).map(Number);
const N = JSON.parse(fs.readFileSync(ROOT + 'data/namas.json'));
const S = JSON.parse(fs.readFileSync(ROOT + 'data/build/sastry-entries.json'));
for (let n = a; n <= b; n++) {
  const x = N[n - 1], s = S[n - 1];
  console.log(`${n}|${x.dev}|${x.meaning.en}|${(s.shankara || '').replace(/\s+/g, ' ').slice(0, c)}`);
}
