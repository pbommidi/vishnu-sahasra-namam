# PROJECT_STATUS — Śrī Viṣṇu Sahasranāma bilingual library

Persistent tracker. Update at the end of every working session.

_Last updated: 2026-12-07 (session 1)_

## Phase overview

| Phase | Status |
|---|---|
| 1. Reference app reverse-engineering & feature inventory | ✅ done — see `docs/REFERENCE_ANALYSIS.md` |
| 2. Source research & canonical edition selection | ✅ done — see `docs/SOURCES.md`, `docs/LICENSING.md` |
| 3. Architecture & bilingual data model | ✅ done — see `docs/ARCHITECTURE.md` |
| 4. Landing page & Nama cards | see checklist below |
| 5. Bilingual dataset for 1,000 names | see checklist below |
| 6. Commentary library & full Stotram reading | see checklist below |
| 7. Search, navigation, language integration | see checklist below |
| 8. Validation, tests, visual comparison | see checklist below |
| 9. Production readiness & GitHub Pages prep | see checklist below |

## Source decisions (fixed)

- **Numbering & segmentation of the 1,000 names**: Śaṅkara's Bhāṣya, as printed in
  R. Ananthakrishna Sastry, *The Vishnu Sahasranama with the Bhashya of Sri Sankaracharya*,
  2nd ed., Theosophical Publishing House, Adyar, 1927. Per-verse name counts are taken
  from the cumulative counts Sastry prints after each verse of his Devanagari text.
- **Stotram text (Devanagari)**: Sanskrit Wikisource "विष्णुसहस्रनामस्तोत्रम्" (CC BY-SA 4.0),
  collated against BORI Critical Edition MBh 13.135, Sastry 1927's Devanagari, and
  sanskritdocuments `vsahasranew.itx` (MBh 13.149 vulgate; used for cross-checking only).
- **Primary commentary**: Śaṅkara's Bhāṣya in Sastry's English translation (1927).
- **Bhaṭṭar's interpretations**: only where Sastry's appended *Vyākhyā/Nāmakārikā* records
  them (Sastry states these are mostly verbatim from Parāśara Bhaṭṭa). Attributed as such.
  No independent Bhaṭṭar text is used unless a licensed source is found.
- **MBh vs. traditional verses**: a verse is labelled "Mahābhārata" only if it aligns with
  BORI CE 13.135; everything else is labelled "traditional recitation".
- **Telugu**: Telugu-script Sanskrit is generated mechanically from Devanagari (lossless).
  Telugu meanings/explanations are *newly prepared translations* and are labelled so.

## Open issues / decisions for the owner

- Copyright of Sastry 1927 in India depends on translator's death year (unconfirmed).
  Public domain in the USA (published 1927). See `docs/LICENSING.md`.
- sanskritdocuments.org asks that its files not be reposted; it is used only as a
  local cross-check witness (`sources/external-crosscheck/`, git-ignored).

## Checklist

(filled in as work proceeds — see sections below)
