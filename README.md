# Śrī Viṣṇu Sahasranāma — శ్రీ విష్ణు సహస్రనామము

A bilingual (English / తెలుగు) digital library of the thousand names of Lord Viṣṇu from the Mahābhārata, with Śrī Śaṅkara's Bhāṣya in R. Ananthakrishna Sastry's 1927 translation.

- **1,000 nāma cards** — Devanagari, Telugu script, IAST, pronunciation, nāmāvalī (ॐ … नमः), English and Telugu meanings, Śaṅkara's commentary, the other readings Sastry appended (chiefly Parāśara Bhaṭṭar's), repeated-name links, source references.
- **The full Stotram** — invocation, Pūrva Bhāga (Bhīṣma–Yudhiṣṭhira dialogue), nyāsa, dhyāna ślokas, the 107 name-ślokas, Uttara Bhāga / Phalaśruti and closing prayers. Every verse is marked *Mahābhārata* (aligned to BORI CE 13.135) or *traditional*, and every name in a śloka links to its card.
- **Search** by number, śloka, English, IAST (diacritic-insensitive), Devanagari, Telugu script, English or Telugu meaning.
- **Reading modes**: English, తెలుగు, English + తెలుగు. Night/Day themes, adjustable text size, bookmarks, continue-reading, nāma of the day, copy/share, print, offline reading.
- **Commentary library** and **Sources** with bibliography, licensing, known variations and validation status.

The reading design follows the approach of the [Lalitā Sahasranāma nāma-card reader](https://swamyuma.github.io/lalitha-sahasra-namam/); this application is an independent implementation.

## Run locally

Requires Node.js 18+ (no other runtime dependencies).

```sh
npm install                 # dev tools only (Playwright, axe)
npm run serve               # http://localhost:8080/
```

The site is static: any web server pointed at the repository root works. (Opening `index.html` directly from disk will not work — browsers block `fetch` from `file://`.)

## Test

```sh
npx playwright install chromium
npm run validate            # dataset checks (25 hard checks)
npm test                    # end-to-end tests, desktop + mobile
npm run report              # regenerate docs/VALIDATION_REPORT.md
```

## Rebuild the dataset

```sh
npm run build               # sources/raw → data/ (deterministic)
```

`scripts/build/namavali.mjs` additionally reads a local, git-ignored cross-check witness in `sources/external-crosscheck/` (see `docs/SOURCES.md`); without it, that one witness is skipped and its earlier result in `data/build/namavali.json` is kept.

## Deploy to GitHub Pages

1. Create a repository (e.g. `vishnu-sahasra-namam`) and push the `main` branch.
2. In *Settings → Pages*, set **Source: GitHub Actions**.
3. The workflow `.github/workflows/ci.yml` validates the data, runs the E2E suite and deploys to `https://<user>.github.io/vishnu-sahasra-namam/`.

All paths are relative and routing uses the URL hash (`#/nama/7`), so the site works under any sub-path without server configuration. Shareable links look like `https://<user>.github.io/vishnu-sahasra-namam/#/nama/7`.

## Repository layout

| Path | What |
|---|---|
| `index.html`, `src/`, `assets/` | The application (vanilla ES modules, no build step) |
| `locales/` | UI strings, English and Telugu |
| `data/` | Published dataset (`namas.json`, `shlokas.json`, `stotram.json`, `commentary/`) |
| `data/build/` | Build intermediates and hand-verified override files |
| `content/` | Hand-authored content: Telugu meanings, English condensations, verse meanings, prose pages |
| `sources/raw/` | Source texts the dataset is built from |
| `scripts/build/` | The data pipeline; `scripts/validate.mjs` the validator |
| `tests/` | Playwright suite |
| `docs/` | Architecture, sources, licensing, reference analysis, validation report, screenshots |

## Documentation

- [PROJECT_STATUS.md](PROJECT_STATUS.md) — progress and open items
- [docs/SOURCES.md](docs/SOURCES.md) — canonical edition and how the data was established
- [docs/VALIDATION_REPORT.md](docs/VALIDATION_REPORT.md) — what is verified and what still needs review
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — technical design and data model
- [docs/REFERENCE_ANALYSIS.md](docs/REFERENCE_ANALYSIS.md) — reference app inventory and feature parity
- [docs/LICENSING.md](docs/LICENSING.md) — licences of every component
- [CONTRIBUTING.md](CONTRIBUTING.md) — how to propose corrections

ॐ नमो नारायणाय · ఓం నమో నారాయణాయ
