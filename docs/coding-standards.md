# Coding standards

These rules apply to every change in this repository, on top of the [coding standards of the toolkit](https://github.com/rafaelss95/toolkit/blob/main/docs/coding-standards.md). [What each check enforces](https://github.com/rafaelss95/toolkit/blob/main/docs/testing.md#what-each-check-enforces) lists the rules that the toolkit checks here.

## Language

Write code, file and folder names, test titles, docs, commits, and logs in American English. Only the text a visitor reads is in Brazilian Portuguese, and it lives only in these files: `source/copy.ts` holds the texts of the Worker, `source/client/texts` holds the texts of the site, and `source/drive-copy/drive-copy-texts.ts` holds the texts of the copy in Google Drive.

The published Worker already answers at `/api/anexos` and `/api/sugestoes`, and the suggestions in Workers KV already carry Portuguese field names. Those names are a contract with the page and with the stored records, so they stay as they are. `source/infrastructure/wire-format.ts` is the only file that spells them, and the rest of the code reads them from there under English names.

## Privacy

The repository is public and its history is permanent. These rules come before any other.

- Family data enters the repository only in a path that `.gitattributes` marks with `filter=git-crypt`. That covers the tree, the research notes, and the pictures of documents.
- No name of a person appears in a file name, a folder name, a test, a commit, or a pull request. The pictures of documents are named `doc-01.webp`, `doc-01-thumb.webp`, and so on.
- No document of a living person enters the site or the repository unless that person asks for it, and then the numbers that identify them are covered in the picture. No identity document enters the site or the repository.
- No key, token, password, `.env`, or `.dev.vars` is committed.
- The site stays out of search engines. `_headers` sends `X-Robots-Tag: noindex, nofollow`, `robots.txt` disallows everything, and the page carries the same `robots` meta tag.
- No text in the repository uses an em dash or a curly quote. The build refuses a curly quote in the encrypted data too.

## Structure

- `data` holds the family file that the page reads, the tree, and the research notes, encrypted.
- `docs` holds these guides.
- `scripts` holds the programs that the scripts of `package.json` run, in TypeScript, through `tsx`.
- `source/checks` holds the rules behind those programs, so they have types and tests.
- `source/client` holds the site. `source/client/public` is copied as it is into `dist`.
- `source/drive-copy` holds the copy of the documents to Google Drive, and the Apps Script that receives it.
- `source/errors` holds the error classes, one in each file.
- `source/family-file` reads `data/family.json` and computes what the file does not write.
- `source/infrastructure` holds the Worker.
- `tests` mirrors `source`.

Import a project file through a `#` subpath declared in `package.json`. Do not use a relative import. A file does not pass on an export of another one, so each name comes from the file that defines it. Do not write comments in code.

## Checks

`pnpm run check` runs the checks of this repository, which are `check:repository` and the tests, and then `toolkit check`, which runs every check of the [toolkit](https://github.com/rafaelss95/toolkit), `toolkit encrypted` included. Run it before handing off a change.

`pnpm run check:repository` fails when a tracked text file outside the encrypted paths has an em dash or a curly quote, when a tracked file looks like a key or an environment file, and when the site stops telling search engines to stay away.

CI runs the same checks in parallel jobs, scans the Git history with gitleaks, builds the site, and checks that the title of the pull request is a Conventional Commit. The `all-checks` job fails when any other job fails or is canceled, and it is the one the `main` branch requires before a merge.
