// Rebuilds the whole dataset from sources, in order.
// Usage: node scripts/build/all.mjs
import { execFileSync } from 'node:child_process';
import { ROOT } from '../lib/paths.mjs';
const steps = ['stotram', 'verse-counts', 'sastry', 'names', 'namavali', 'stotram-sastry', 'assemble'];
for (const s of steps) {
  console.log(`\n== ${s}`);
  execFileSync(process.execPath, [ROOT + `scripts/build/${s}.mjs`], { stdio: 'inherit' });
}
