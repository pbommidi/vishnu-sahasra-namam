# Contributing corrections

This is a scripture library: accuracy matters more than speed. Every change must be traceable to a source.

## Where things live

| To change… | Edit | Then |
|---|---|---|
| A Telugu meaning | `content/te-meanings/NNN-NNN.json` | `npm run build:assemble` |
| A concise English meaning | `content/en-meanings/*.json` (only to condense Sastry's own wording) | `npm run build:assemble` |
| A verse meaning (non-name verses) | `content/stotram-meanings.json` | — |
| Word-by-word / explanations | `content/wbw/`, `content/explanations-en/`, `content/explanations-te/`, `content/shankara-te/` (format: `{ "n": … }`) | `npm run build:assemble` |
| A Devanagari name form | `CORRECTIONS` / `VARIANTS` in `scripts/build/names.mjs`, with evidence | `npm run build` |
| A Sastry heading the parser misses | `data/build/sastry-overrides.json` (exact anchor from the OCR) | `npm run build` |
| A nāmāvalī form | `SPECIAL` / rules in `scripts/lib/namavali.mjs` | `npm run build` |

Run `npm run validate && npm test` before proposing a change, and `npm run report` to refresh `docs/VALIDATION_REPORT.md`.

## Rules

1. **Cite.** Every correction states its source (edition, page or verse).
2. **Never attribute** an explanation to an ācārya unless it is a published translation of his words. New writing is labelled *editorial*.
3. **Keep traditions apart.** Śaṅkara's and Bhaṭṭar's readings go in separate fields.
4. **Telugu** should translate the meaning, not transliterate English; keep terms such as *brahman, ātman, māyā* and explain them.
5. Do not add claims about worldly benefits beyond the text of the Phalaśruti.
6. Do not add material from sources whose terms forbid reposting.
