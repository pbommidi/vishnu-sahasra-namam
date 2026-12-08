# Validation

The dataset is rebuilt from its sources by scripts in the repository, and checked automatically on every change. The full report is `docs/VALIDATION_REPORT.md`.

**What is checked for all 1,000 names**

- Exactly 1,000 entries, numbered 1–1000 with no gaps, each in exactly one of 107 ślokas, in order.
- Sastry's division: every one of the 1,000 headings was located in the 1927 text; the Devanagari name list agrees with Sastry's division at 998 names, and the two differences are the ones Sastry himself documents (30–31 and 68).
- Each Devanagari name occurs in its śloka in the right order (allowing for sandhi).
- Each verse aligns with BORI Critical Edition 13.135.14–120 in order.
- Nāmāvalī forms are derived by rule and compared with two independent nāmāvalī editions.
- Telugu script and IAST are generated from the Devanagari, so they cannot drift from it.

**Current figures**

{{stats}}

**What is not yet verified by a human scholar.** The newly prepared Telugu meanings and the editorial explanations are marked as such. Please report corrections.
