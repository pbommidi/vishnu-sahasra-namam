# Reference application: analysis and feature parity

Reference: <https://swamyuma.github.io/lalitha-sahasra-namam/> (repository `swamyuma/lalitha-sahasra-namam`, **no licence** — studied, not copied). Screenshots: `docs/screenshots/reference/` and `docs/screenshots/app/` at 1366×900 and 390×844.

## How the reference is built

A single `index.html` (2.6 MB) with inline CSS (24 KB) and one script holding the data (`DATA.namas` with gloss, commentary body, pada-cheda, word-by-word; `FRONT` front-matter pages; `PHALA` Phalaśruti) and ~900 lines of rendering code. Dark brown ground `#14100c`, panel `#1d1813`, gold `#c8860a`, Georgia serif.

## Feature inventory and parity

| Reference feature | This application |
|---|---|
| Title page overlay: Om, Sanskrit title, Latin title, introduction, three line-art emblems, fact chips, compiler credit, Enter button; dismissed by button/Esc/click, reopened from header title | ✅ Same structure: Om; Sanskrit, Telugu and English titles and subtitles; introduction (EN/TE); Śaṅkha, Cakra, Padma, Ūrdhvapuṇḍra emblems; Ravi Varma painting; facts computed from the dataset; language choice; Enter; continue-reading and nāma-of-the-day links |
| Sticky header: title, filter box, count, tabs | ✅ Plus nāma/śloka jump boxes, language switch, reading settings |
| Nāma rows: number, IAST, pada-cheda, gloss | ✅ Number, Devanagari, IAST and/or Telugu, meaning(s); **grouped under their śloka** with the verse shown |
| Modal card: "Nama N of 1000", sloka and page, prev/next/close, verse, all names of the śloka as expandable sections, footer with page refs | ✅ Same; verse in three scripts with **every name clickable**; footer with Sastry page and CE reference plus copy/share/save/print |
| Commentary with OCR-loss notes ("heading lost to OCR", "glosses in heading alone") | ✅ Same honesty: "glossed in heading alone" note; validation report lists OCR limitations |
| Word-by-word block (pada-cheda, glosses, vigraha, meaning) | ⚠️ Rendering supported; **content not yet written** (0/1000) |
| Additional notes (Markdown) | ✅ Editorial explanation blocks (Markdown) — content pending |
| Diacritic-insensitive search, incl. ṛ as ri/ru | ✅ Plus Devanagari, Telugu, meanings, number, śloka |
| Keyboard: Esc, ←/→ for cards and pages | ✅ Plus `/` focuses search; focus trap in card |
| Prose tabs (Preface, Benediction, Chapter I, Chapter III) with page navigation and section rail | ✅ Stotram (11 sections), Commentaries (5 pages), Sources (3 pages) with rail and ‹ › page bar |
| Twelve Kalās tab (the commentary's own division) | ⛔ Deliberately not reproduced — the Viṣṇu Sahasranāma has no such division; grouping is by the 107 canonical ślokas instead |
| Footnote links with flash highlight | ◐ Flash highlight used for śloka jumps; Sastry's footnotes are not separately linked |
| Mobile layout | ✅ Full-screen card, wrapped header, no horizontal overflow (tested) |

## Additions beyond the reference

Telugu and bilingual modes; nāmāvalī with attestation status; repeated-name links; Mahābhārata vs traditional verse marking; Night/Day theme; text size; bookmarks; continue reading; nāma of the day; copy/share; print layout; offline (service worker); automated data validation and E2E/accessibility tests.

## Visual comparison

The same states were captured for both applications (`npm run screenshots`). The design language matches — dark ground, gold hairlines, letter-spaced small-caps labels, serif hierarchy, modal card proportions, page bars — re-keyed from the reference's brown/amber to a night-blue/gold Vaiṣṇava palette, with larger default type for readability.
