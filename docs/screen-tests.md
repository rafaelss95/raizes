# Screen tests

These tests open the site in a real browser and compare it with pictures, films, and texts saved in `tests/screenshots`. They show an invented family, never the real one, because the repository and its pictures are public.

## Commands

| Command                                                               | What it does                                                            |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `pnpm test:screens`                                                   | Compares everything.                                                    |
| `pnpm test:screens -g "godparent"`                                    | Compares only the screens and films with that word in the name.         |
| `pnpm exec playwright show-report node_modules/.cache/screens/report` | Opens the differences of the last run.                                  |
| `pnpm save:screens -g "godparent"`                                    | Saves the new look of those screens, only after the change is approved. |

Run one command at a time, because they share the folder of unpacked pictures. Wait for the command to end before you start another.

## What is compared

- `tests/browser/screens.spec.ts` compares each scene on a phone, on a desktop, and in the dark theme. It also compares the names and roles that a screen reader hears.
- A picture turns `will-change` off from the start of the visit (`tests/screens/fresh-paint.ts`), because Chromium otherwise keeps letters painted during the opening zoom, and the order of loading would change the picture. Films keep `will-change` as visitors have it.
- `tests/browser/films.spec.ts` stops the clock and compares frames of each motion. A film with `hasTrueAges` moves the clock one drawn frame at a time and gives each animation the age it has on that clock, because the browser runs animations on the real one.
- `tests/browser/address.spec.ts`, `tests/browser/keyboard.spec.ts`, and `tests/browser/touch.spec.ts` check the address, the back button, the focus, the escape key, and the gestures.
- `tests/browser/filters.spec.ts` brings parts of the page late, and checks that an open list stays open and that the tree stays in place.
- `tests/browser/accessibility.spec.ts` looks for accessibility failures.
- `tests/browser/coverage.spec.ts` fails when a window, a view, or a report has no picture.

Chromium draws every picture, with the size and the touch of a phone. In a pull request, WebKit, the engine of Safari, also opens every window and goes back with the address. Neither replaces a check on a real iPhone.

## Add a screen

Add a scene to `tests/screens/state-scenes.ts`, `tests/screens/view-scenes.ts`, or `tests/screens/window-scenes.ts`, and a motion to `tests/screens/films.ts`. Then save its picture with `pnpm save:screens -g "<name>"`, look at it, and commit it.

## In a pull request

`.github/workflows/screens.yml` runs on each push to a branch with an open pull request, draft or not. When something differs, the check fails and a comment in the pull request shows each screen before and now, with the change outlined in red. The next push updates the same comment. The pictures of the comment stay in the Git reference `refs/screens-report/pr-<number>`, outside the branches, so no preview of the site is built for them.

The work is split by what it costs, and every part runs at the same time. `scripts/compare-screens.sh` holds the split:

- `motions` has the films and the 3D view. Without a graphics card, 3D takes the whole processor, so this suite runs one test for each two processors. With more, a 3D test can run out of time before the page is quiet.
- `pictures`, `safari`, and `visits` spend most of their time waiting for the page to become quiet, so they run two tests for each processor.

To make the run faster, add a part to the slowest suite in the workflow. `scripts/count-screens.sh` fails when the parts together compare fewer or more tests than the project has, so a split never leaves a test out.

`scripts/install-browser.sh` gives the browser two minutes to arrive, because a slow package server once held a part for 20 minutes. Then it tries again with the other servers of Ubuntu.
