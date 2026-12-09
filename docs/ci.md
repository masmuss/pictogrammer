# CI

Budgets and how CI is shaped. `.ci/budgets.json` is enforced by
`scripts/check-budget.ts` at the end of every job; a job over budget fails.

## Jobs (all run in parallel, none waits on another)

| job                    | what                                                                     | budget |
| ---------------------- | ------------------------------------------------------------------------ | ------ |
| `checks`               | `bun run lint`, `bun run fmt`, `bun run check` - every failure is listed | 20s    |
| `unit`                 | `bun run test:unit:run` (`bun test`, random order)                       | 30s    |
| `e2e (shard 1/2, 2/2)` | build + preview + `playwright test`, no retries, workers = cores         | 60s    |

There is no separate `build` job: each E2E shard builds the site it tests, so
shards never wait on an artifact from another job. A standalone build job would
duplicate the same 19s of work with no wall-time gain.

## Sharding

`.ci/test-timings.json` holds per-file E2E durations. On every full run on
`main` the `record-timings` job merges both shards' JSON reports, rewrites the
file and commits it with `[skip ci]`. `scripts/shard.ts` assigns files
longest-first to the least loaded shard:

- `SHARDS=2 bun scripts/shard.ts 1` prints shard 1's files.
- `SHARDS=2 bun scripts/shard.ts --verify` proves every spec file is assigned
  exactly once.

## PR selection

`scripts/select-tests.ts` narrows E2E specs on pull requests only. The merge
queue and `main` always run the full suite.

These inputs rerun everything: `package.json`, `bun.lock`, `bunfig.toml`,
`tsconfig.json`, `astro.config.ts`, `playwright.config.ts`, `content/**`,
`src/content.config.ts`, `src/lib/**`, `src/config/**`, `src/layouts/**`,
`src/components/**`, `src/integrations/**`, `src/plugins/**`,
`src/assets/styles/**`, `src/worker.ts`, `tests/**`, `.github/**`, `scripts/**`.

A change confined to one page file (`src/pages/tools.astro`) selects only the
specs that reference that route. Anything unrecognized selects everything.

## Local hooks

`lefthook.yml`: pre-commit formats and lints staged files; pre-push runs the same
checks as CI (lint, format, typecheck, unit tests) in under 9 seconds.
