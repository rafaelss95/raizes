# Raizes

Raizes is the family tree site of one family. A Cloudflare Worker serves the page and receives the suggestions that relatives send from it.

This repository is public and the family data is private. Every file with family data is encrypted with [git-crypt](https://github.com/AGWA/git-crypt), and [docs/operations.md](docs/operations.md#encrypted-files) says how that works. Read [AGENTS.md](AGENTS.md) before changing the code.

## How it differs from FamilySearch and MyHeritage

Those sites are where a family is searched. Raizes is where one family reads what was already found, with the proof beside it. It does not replace them.

| Subject           | Raizes                                                                                  | FamilySearch                                                        | MyHeritage                                                 |
| ----------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------- |
| Certainty         | The tree draws how sure each link is, and the person panel says why and what is missing | Sources, and a reason for each change                               | Sources, each with a level of confidence                   |
| Documents         | The picture opens with its text, and old papers also in the Portuguese of today         | Artificial intelligence reads manuscripts, and the search uses them | Records to search and to attach to a person                |
| Who edits         | Relatives suggest, and the administrator approves                                       | Any user edits the deceased in one tree shared by everyone          | The members of each family site                            |
| Who sees          | Only who was invited                                                                    | The deceased are public, and the living stay private                | Guests do not see the details of the living                |
| Price             | Free for the family                                                                     | Free                                                                | Free up to 250 people, and paid plans                      |
| Records to search | None, only the documents of this family                                                 | More than 13 billion names                                          | More than 40 billion records, part of them for subscribers |
| New relatives     | None arrive by themselves                                                               | Distant relatives complete the same tree                            | Compares the tree with the trees of other users            |
| DNA test          | No                                                                                      | No                                                                  | Yes                                                        |
| Who can start one | Nobody else: the site shows one family                                                  | Anyone                                                              | Anyone                                                     |

They do better in records, in new relatives, in DNA, and in letting anyone start a tree. The official pages of [FamilySearch](https://www.familysearch.org/en/about/is-it-really-free/) and [MyHeritage](https://www.myheritage.com/help/en/articles/12852341-is-myheritage-free) were read on January 2, 2027, and they may have changed since.

The site tells the same in the window `?about`, whose numbers are in `source/client/about/other-sites.ts` and whose words are in `source/client/texts/about-texts.ts`. Change them all together.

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
- [Handwriting](docs/handwriting.md): Some people of the tree have their name written by hand in an old document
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
