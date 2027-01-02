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

## Screens

The site is moving to React and Motion, as in knockdown. New screens follow these rules from the start, and the old ones leave as each part is converted.

- `source/client/design-system` holds the components. Only this folder renders native tags, uses classes, and imports Base UI or Motion. It knows nothing of the site, so it imports only itself and packages.
- `source/client/features` holds the screens, one folder for each subject. A screen composes components of the design system and renders no native tag, `className`, or `style`. It imports only its own folder and `features/common`, which holds what several screens share and knows the family.
- A component that only one screen needs is still a component of the design system, named by what it looks like and not by the family.
- One thing shown in several ways is one component with an enum, not several components or several booleans.
- A length, color, or picture that only the running page knows goes through `useStyleProperties`, or through Motion when it moves.
- A component of a list does not search the whole family for each item. Build a `Map` before the list.
- The page reads its state through the hooks of `source/client/app/use-page-state.ts`.
- A window is a screen that `registerScreen` of `source/client/windows/register-screen.ts` registers. It gets a row in `tests/client/windows/react-windows.ts`, which checks its name, its focus, and every way to close it.
- The build writes the page with React too, so the header and the buttons of the tree show before any script. Each group of buttons is an island in `source/client/features/page-shell/page-islands.tsx`. `startPageShell` wakes them in place, so their first drawing may not depend on the browser, the address, or the visitor: a store gives its first value there.
- A button of the page answers even when it is pressed before the scripts arrive: `source/client/page/early-press-start.ts` keeps the last press, and `repeatEarlyPress` repeats it.
- A part of the page that loads later enters through `fillSlot` of `source/client/app/page-slots.ts`. `source/client/index.html` holds only the head and the scripts.
- Inside the design system, a native button, field, or text tag stays in the components that `source/checks/native-tag-rules.ts` lists. Every other component composes them. `source/checks/native-tags.json` lists the ones that still do not, and it only shrinks.
- A class has its styles in one file, so one screen can never restyle another. `source/checks/shared-classes.json` lists the older classes that two files share, and it only shrinks.
- A drawing has its path in one file. Two places that show it use the same component, with an enum for the look.
- A pattern counts its digits, as in `\d{2}` and `\d{1,2}`, and writes a digit as `\d`, also inside brackets. Two patterns with the same name follow the same rule, and a pattern with another rule says it in its name.
- The tree needs React in the first load. Base UI and the windows never enter it: `source/checks/lazy-screen-rules.ts` follows the imports of `main.ts` and refuses them, so each window loads with `import()` from a page part.

A test fails when a file of the site writes markup in text or creates elements by hand, and no file is an exception. A canvas that never enters the page is left out.

## Layers

New logic starts in its layer, and the old folders move there after the screens.

| Layer         | May import                                          | Holds                                           |
| ------------- | --------------------------------------------------- | ----------------------------------------------- |
| `domain`      | `domain`                                            | The rules of the family: dates, kinship, levels |
| `application` | `application` and `domain`                          | The use cases and the ports they need           |
| `contract`    | `application`, `contract`, and `domain`             | The data that the Worker and the site exchange  |
| `adapters`    | `adapters` and every layer above                    | Storage, e-mail, and the routes of the Worker   |
| `client`      | `client`, `contract`, `domain`, and the old folders | The site                                        |

Every layer may use `source/errors`. `source/checks/layer-rules.ts` lists the packages of each one.

## Types

A property of a type has no `readonly`. What is read only is the collection: a list, a map, or a set that nobody needs to change is a `ReadonlyArray`, a `ReadonlyMap`, or a `ReadonlySet`. Only the collection that the code is still building stays plain.

## Checks

`pnpm run check` runs the checks of this repository, which are its tests, and then `toolkit check`, which runs every check of the [toolkit](https://github.com/rafaelss95/toolkit), `toolkit encrypted` included. Run it before handing off a change.

`toolkit source` fails when a text file outside the encrypted paths has an em dash or a curly quote, and when a file looks like a key or an environment file. The build fails when the site stops telling search engines to stay away.

CI runs the same checks in parallel jobs, scans the Git history with gitleaks, builds the site, and checks that the title of the pull request is a Conventional Commit. The `all-checks` job fails when any other job fails or is canceled, and it is the one the `main` branch requires before a merge. The `test-part` jobs run the tests in parts, without a minimum of coverage, and the `test` job joins their results and applies the minimum to the whole.
