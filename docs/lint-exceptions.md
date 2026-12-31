# Lint exceptions

This table lists the lint rules this repository turns off on top of the [exceptions of the toolkit](https://github.com/rafaelss95/toolkit/blob/main/docs/lint-exceptions.md). Each one sits inside an `overrides` entry of `.oxlintrc.json` that names its files.

Every rule set to `off` has a row in this table, and every row names a rule that is `off`. Remove the row in the same change that turns the rule back on.

<!-- sort:lint-exceptions -->

| Rule                  | Reason                                                                                                                                                                                                                                                                                                                                                                                  |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `jest/require-hook`   | `source/client/main.ts` is the entry of the page and starts it with one call. The rule is meant for test files.                                                                                                                                                                                                                                                                         |
| `no-console`          | Cloudflare keeps what a Worker writes to the console as its log, so `source/infrastructure/failure-log.ts` writes there and every other file calls it.                                                                                                                                                                                                                                  |
| `no-magic-numbers`    | The drawings in `source/client/motion`, `source/client/scenes`, and `source/client/tree` are made of coordinates, sizes, and durations, and a name for each one would only repeat its value. Their tests in `tests/client/scenes`, `tests/client/tree`, `tests/support/map-family.ts`, `tests/support/recorded-family.ts`, and `tests/support/scene-family.ts` compare the same values. |
| `vitest/require-hook` | `source/client/main.ts` is the entry of the page and starts it with one call. The rule is meant for test files.                                                                                                                                                                                                                                                                         |

<!-- /sort:lint-exceptions -->
