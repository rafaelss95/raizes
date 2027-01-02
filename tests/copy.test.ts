import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { openingConfirmations } from '#source/client/controls/confirmation-filter';
import { monthDayText } from '#source/client/texts/birthdays-texts';
import { pageCountText } from '#source/client/texts/book-texts';
import { confirmationsText } from '#source/client/texts/controls-texts';
import { exportContentsText } from '#source/client/texts/export-texts';
import { levelMoveTexts } from '#source/client/texts/level-move-texts';
import { mapCopy } from '#source/client/texts/map-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { searchTexts } from '#source/client/texts/search-texts';
import { viewCopy } from '#source/client/texts/view-texts';

const EMPTY_LIST_TITLE =
  /(?:emptyListHtml\(\{[^}]*?title: |<EmptyState\s[^>]*?title=\{)(\w+)\.(\w+)/gu;
const LEAST_TITLE_COUNT = 15;
const MANY = 1249;
const NEXT_DAY = 2;
const OTHER_RETRY = /\bnovamente\b/giu;
const SCRIPT_FILE = /\.tsx?$/u;
const client = new URL('../source/client/', import.meta.url);
const folder = new URL('texts/', client);
const VISIBLE_TEXTS = [
  ...readdirSync(folder).map((file) => readFileSync(new URL(file, folder), 'utf8')),
  readFileSync(new URL('../source/copy.ts', import.meta.url), 'utf8'),
].join('\n');

function clientCode(): string {
  const files = readdirSync(client, { encoding: 'utf8', recursive: true });
  return files
    .flatMap((file) =>
      SCRIPT_FILE.test(file) ? [readFileSync(new URL(file, client), 'utf8')] : [],
    )
    .join('\n');
}

function textOf(owner = '', key = ''): string {
  const start = VISIBLE_TEXTS.indexOf(`export const ${owner} = {`);
  const block = VISIBLE_TEXTS.slice(start, VISIBLE_TEXTS.indexOf('\n}', start));
  return new RegExp(`^  ${key}: '(?<text>[^']*)'`, 'mu').exec(block)?.groups?.text ?? '';
}

test('asks to try again with the same words everywhere', () =>
  expect(VISIBLE_TEXTS.match(OTHER_RETRY)).toBeNull());

test('ends no title of an empty list with a full stop, but for the old one of the levels', () => {
  const code = clientCode();
  const titles = [...code.matchAll(EMPTY_LIST_TITLE)].map(([, owner, key]) => textOf(owner, key));
  expect(titles.length).toBeGreaterThanOrEqual(LEAST_TITLE_COUNT);
  expect(titles.filter((title) => title.endsWith('.'))).toStrictEqual([levelMoveTexts.empty]);
});

test.each([
  ['the book', pageCountText(MANY)],
  ['the file', exportContentsText(MANY)],
  ['the people found', searchTexts.people(MANY)],
  ['the documents found', searchTexts.documents(MANY)],
  ['the generations', viewCopy.peopleCount(MANY)],
])('separates the thousands in %s', (_place, text) => expect(text).toContain('1.249'));

test('writes the first day of a month as an ordinal', () => {
  expect(monthDayText(1, 1)).toBe('1º de janeiro');
  expect(monthDayText(NEXT_DAY, 1)).toBe('2 de janeiro');
});

test('gives the filter of branches one name in every window', () =>
  expect(mapCopy.branches).toBe(pageCopy.branches));

test('has one short word for the two confirmed levels', () =>
  expect(confirmationsText(openingConfirmations)).toBe('Confirmados'));
