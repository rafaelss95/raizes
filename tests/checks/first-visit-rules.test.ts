import { randomBytes } from 'node:crypto';
import { expect, test } from 'vitest';
import { firstVisitProblems } from '#source/checks/first-visit-rules';
import { openingStart } from '#source/client/page/opening-start';

const HEAVY_IN_BYTES = 200_000;
const FILM_PATH = 'assets/film.js';

function problemsOf({ data = '{}', film = '', marks = '' }: SitePieces): ReadonlyArray<string> {
  const html = `<script>${openingStart([`/${FILM_PATH}`])}</script>${marks}<script data-element="family-data" type="application/json">${data}</script>`;
  return firstVisitProblems([
    { content: Buffer.from(html), path: 'index.html' },
    { content: Buffer.from(film), path: FILM_PATH },
  ]);
}

function heavyText(): string {
  return randomBytes(HEAVY_IN_BYTES).toString('base64');
}

test('accepts a light opening, however large the family is', () =>
  expect(problemsOf({ data: heavyText() })).toStrictEqual([]));

test('reports an opening film that got heavier', () =>
  expect(problemsOf({ film: heavyText() })).toStrictEqual([
    expect.stringContaining('The files of the opening film'),
  ]));

test('reports a page that got heavier', () =>
  expect(problemsOf({ marks: heavyText() })).toStrictEqual([
    expect.stringContaining('The page without the family data'),
  ]));

test('reports a page that leaves the opening for later', () =>
  expect(
    firstVisitProblems([{ content: Buffer.from('<main></main>'), path: 'index.html' }]),
  ).toHaveLength(1));

type SitePieces = { data?: string; film?: string; marks?: string };
