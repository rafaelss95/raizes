# Raizes

Raizes is the family tree site of one family. A Cloudflare Worker serves the page and receives the suggestions that relatives send from it.

This repository is public and the family data is private. Every file with family data is encrypted with [git-crypt](https://github.com/AGWA/git-crypt), and [docs/operations.md](docs/operations.md#encrypted-files) says how that works. Read [AGENTS.md](AGENTS.md) before changing the code.

## Stack

- One Cloudflare Worker, `raizes`, serves the static site and the routes under `/api`.
- Workers KV stores the suggestions and the files sent with them.
- GitHub Actions checks every change.

## Development

Use Node 22.23.5, as pinned in `.node-version`, and pnpm.

```sh
pnpm install
pnpm run check
pnpm run dev
```

`pnpm run check` runs every guardrail described in [docs/coding-standards.md](docs/coding-standards.md). `pnpm run dev` builds the site into `dist` and starts Wrangler on `http://localhost:8787`.

## Docs

<!-- docs -->

- [Coding standards](docs/coding-standards.md): These rules apply to every change in this repository, on top of the coding standards of the toolkit
- [First visit](docs/first-visit.md): Who opens the site for the first time sees the opening film, and only the mark of the site may come before it
- [Lint exceptions](docs/lint-exceptions.md): This table lists the lint rules this repository turns off on top of the exceptions of the toolkit
- [Mistakes of the papers](docs/paper-mistakes.md): `?stories=discoveries,mistakes` lists what a paper says wrong, what is right, and how we know it
- [Operations](docs/operations.md): This guide covers local development, the encrypted files, the build, and the Cloudflare Worker that serves the site
- [Proof of each link](docs/link-proofs.md): The build refuses a link between a person and a parent whose level asks for a proof that `data/family.json` does not have
- [Rules of the family file](docs/family-file-rules.md): The build refuses `data/family.json` when it breaks one of these rules, so nobody has to remember them
- [Screen tests](docs/screen-tests.md): These tests open the site in a real browser and compare it with pictures, films, and texts saved in `tests/screenshots`
- [Texts of the documents](docs/reading-texts.md): The transcription, the text in today's words, the summary, and its links are almost half of what the page would weigh, and the tree needs none of them

<!-- /docs -->

## Pull request title types

<!-- sort:commit-types -->

- build
- ci
- docs
- feat
- fix
- perf
- refactor
- revert
- style
- test

<!-- /sort:commit-types -->
