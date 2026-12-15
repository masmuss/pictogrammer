# Test failure log

For two weeks, every test failure that gets fixed is logged here as either:

- **caught regression** - the test failed because the product was wrong.
- **change detector** - the test failed only because the implementation
  changed, with no behavioral difference.

Files that only ever produce change detectors are deleted after two weeks, and
their patterns are banned in AGENTS.md. Tests for authorization, privacy,
migrations or concurrency are never deleted.

| date       | test                                                                                               | verdict                     | note                                                                                                                                 |
| ---------- | -------------------------------------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-09 | `tests/unit/features/search.test.ts` › search thresholds                                           | change detector (candidate) | asserts `MIN_QUERY_LENGTH === 2` and `SEARCH_DEBOUNCE_MS > 0`; no behavior exercised                                                 |
| 2026-12-09 | `tests/e2e/blog-post.spec.ts` › should load a blog post and its features                           | caught regression           | 60s test timeout hid the slow path; removed it rather than widening it                                                               |
| 2026-12-15 | `tests/e2e/homepage.spec.ts` › search keyboard navigation keeps moving past duplicate recent items | caught regression           | Recent and Pages shared a command id, so `findIndex` jumped back to the Recent copy; selection now tracks the option index           |
| 2026-12-15 | `tests/e2e/homepage.spec.ts` › search modal (Recent after client-side navigation)                  | caught regression           | The dialog controller was not re-initialized after Astro client-side navigation; dialogs now init on `astro:page-load` with a marker |
