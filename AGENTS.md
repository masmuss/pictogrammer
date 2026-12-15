# AGENTS.md

## Commands

- Install: `bun install`
- Lint: `bun run lint` (Biome, reads `biome.json`) / fix: `bun run lint:fix`
- Format: `bun run fmt` / fix: `bun run fmt:fix`
- Typecheck: `bun run check` (`astro check`)
- Unit tests: `bun run test:unit:run` (`bun test`, random order)
- E2E: `bun run test:e2e`
- Build: `bun run build`

## Rules

- Test files keep their `vitest` imports. `tests/setup/astro-preload.ts` maps
  `vitest` to `bun:test` and compiles `.astro` files; do not rewrite imports.
- DOM-level unit tests use `happy-dom`; set up `document`/`window` inside the
  test file, not in the shared preload.
- Use Bun for dependencies (`bun add`, `bun install`); do not use npm, pnpm or
  yarn.
- Never add retries, wider timeouts, or skipped tests to make CI pass. Fix the
  bug.
- Every job has a budget in `.ci/budgets.json`; CI fails a job that exceeds it.
- No new test may assert a constant's value or a formatted string that only
  changes when the implementation changes. Log new failures in
  `docs/test-failure-log.md` as a caught regression or a change detector.
  Change-detector tests are deleted after two weeks of evidence; tests for
  authorization, privacy, migrations and concurrency are never deleted.
- Hooks (`lefthook.yml`) run the same checks as CI. Do not rely on a line in
  this file instead of a hook.
