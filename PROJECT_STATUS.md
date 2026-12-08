# PROJECT_STATUS — Śrī Viṣṇu Sahasranāma bilingual library

Persistent tracker. Update at the end of every working session.

_Last updated: 2026-12-08 (session 1)_

## Overall status

**Not complete.** The application, the source-verified dataset for all 1,000 names, and Telugu meanings for all 1,000 are done. Word-by-word analyses, detailed editorial explanations and Telugu summaries of Śaṅkara's commentary are **not yet written (0 / 1000)**, and the Telugu meanings still need review by a scholar.

## Phases

| Phase | Status |
|---|---|
| 1. Reference reverse-engineering & feature inventory | ✅ `docs/REFERENCE_ANALYSIS.md`, reference screenshots |
| 2. Source research & canonical edition | ✅ `docs/SOURCES.md`, `docs/LICENSING.md` |
| 3. Architecture & bilingual data model | ✅ `docs/ARCHITECTURE.md` |
| 4. Landing page & nāma cards | ✅ |
| 5. Bilingual dataset for 1,000 names | ◐ see content checklist |
| 6. Commentary library & full Stotram reading | ✅ (Bhaṭṭar limited to Sastry's Vyākhyā — see open issues) |
| 7. Search, navigation, language integration | ✅ |
| 8. Validation, tests, visual comparison | ✅ 25/25 data checks; Playwright + axe suite; screenshots in `docs/screenshots/` |
| 9. Production readiness & Pages deployment | ✅ live at https://pbommidi.github.io/vishnu-sahasra-namam/ (repo pbommidi/vishnu-sahasra-namam, deployed by CI on push to `main`) |

## Content checklist (per name, 1,000 each)

| Field | Done | Source / status |
|---|---|---|
| Number, order, śloka mapping | 1000 | Verified (Sastry + verse + CE) |
| Devanagari / Telugu script / IAST / pronunciation | 1000 | Verified / derived |
| Nāmāvalī | 1000 | 826 attested ×2, 156 ×1, 18 grammar-only (review) |
| English meaning | 1000 | Sastry headings; 64 editorially condensed or taken from the opening of the commentary |
| Telugu meaning | 1000 | Newly prepared — **needs scholarly review** |
| Śaṅkara commentary (English) | 864 | Sastry 1927 (136 are heading-only in Sastry) |
| Other readings (Vyākhyā/Bhaṭṭar) | 372 | Sastry 1927 appendix |
| Word-by-word | 0 | **TODO** → `content/wbw/` |
| Detailed English explanation | 0 | **TODO** → `content/explanations-en/` |
| Detailed Telugu explanation | 0 | **TODO** → `content/explanations-te/` |
| Telugu summary of Śaṅkara | 0 | **TODO** → `content/shankara-te/` |
| Etymology | partly in Sastry's commentary | dedicated field **TODO** (fold into wbw) |
| Stotram verse meanings (non-name verses) | invocation, Pūrva, dhyāna, Uttara, 108th | EN+TE editorial; Pūrva/Phala also with Sastry |
| Concluding prayers (upasaṃhāra, paryāya) meanings | 0 / 25 | **TODO** |

Suggested next batches: word-by-word + Telugu Śaṅkara summary, 100 names per session, starting at 1.

## Source decisions (fixed)

- Numbering/division: Śaṅkara as printed in Sastry 1927 (names 31–67 are one higher than common nāmāvalī numbering; cards show both).
- Stotram text: Sanskrit Wikisource (CC BY-SA), collated with BORI CE 13.135, Sastry, sanskritdocuments (local only).
- Commentary: Sastry's translation of Śaṅkara; Bhaṭṭar only via Sastry's Vyākhyā.
- MBh vs traditional verses: decided by alignment with BORI CE.
- Telugu-script Sanskrit generated mechanically; Telugu meanings labelled "newly prepared".

## Open issues / decisions for the owner

1. **Copyright of Sastry 1927 outside the US** — translator's death year unconfirmed (`docs/LICENSING.md`).
2. **Licence choice** — MIT (code) + CC BY-SA 4.0 (content) proposed.
3. **Bhaṭṭar's Bhagavad-guṇa-darpaṇa** — no licensed full text found; currently only Sastry's appended readings.
4. **Sanskrit original of Śaṅkara's Bhāṣya** — not yet included; needs a licensed e-text.
5. **OCR quality** — commentary text is OCR from Ambuda; page-break displacement can put a sentence under a neighbouring name. Proof-reading against the printed book recommended.
6. **Deployment** — published 2026-12-08 with owner approval. CI shows a Node 20 deprecation warning for the GitHub actions used; update action versions when newer majors are confirmed.
7. **Scholarly review** of Telugu meanings and the 18 grammar-only nāmāvalī forms.

## Session log

- 2026-12-07/08 (session 1): reference analysis; sources; pipeline; 1,000-name dataset (25/25 checks); reader UI; Stotram reader; commentary & sources pages; Telugu meanings 1–1000; verse meanings; CI workflow; docs; tests.
