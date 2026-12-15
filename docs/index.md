# Project Documentation

This directory contains reference documentation used as AI context during development. It covers the project's design system, component architecture, CI, and testing conventions.

## Files

| File                      | Content                                                     |
| ------------------------- | ----------------------------------------------------------- |
| `design-system.md`        | Design tokens, component library, and usage patterns        |
| `component-inventory.md`  | Component hierarchy and architecture map                    |
| `astro-best-practices.md` | Component structure, styling, and testing guidelines        |
| `ci.md`                   | CI jobs, budgets, and test selection                        |
| `test-failure-log.md`     | Fixed test failures: caught regressions vs change detectors |

## Quick Start

1. Read `design-system.md` for token and component reference
2. Read `astro-best-practices.md` for development patterns
3. Use `component-inventory.md` for navigation and architecture decisions
4. Check `ci.md` before changing tests or workflows

## Stack

- **Framework**: Astro 7 (static, no UI framework)
- **UI**: Astro components + vanilla TypeScript
- **Styling**: Tailwind CSS 4
- **Search**: Pagefind + a client-side command palette
- **Tests**: Bun test (Vitest-compatible) + happy-dom + Playwright

## Known Issues

Test failures that were fixed are recorded in `test-failure-log.md`. CI
enforces lint, format, typecheck, unit tests, and E2E on every pull request.
