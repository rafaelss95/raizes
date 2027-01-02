import { expect, test } from 'vitest';
import { guestProblems } from '#source/checks/guest-rules';
import { sampleFamily } from '#tests/support/sample-family';

const GUEST_PAGE = '<html data-access="guest"><p>Ana Clara do Bosque Lago</p></html>';

function problemsOf(page: string, script = '', texts = '{}'): ReadonlyArray<string> {
  return guestProblems(
    [
      { content: Buffer.from(page), path: 'guest/index.html' },
      { content: Buffer.from('n. 02/03/2001'), path: 'index.html' },
      { content: Buffer.from(texts), path: 'document-texts/guests.json' },
      { content: Buffer.from(script), path: 'assets/page.js' },
    ],
    sampleFamily,
  );
}

test('accepts a page and files that say nothing about the living', () =>
  expect(problemsOf(GUEST_PAGE)).toStrictEqual([]));

test('reports what only the family may see', () => {
  expect(problemsOf(`${GUEST_PAGE}n. 02/03/2001`)).toHaveLength(1);
  expect(problemsOf(GUEST_PAGE, 'Gil Lago Filho')).toHaveLength(1);
  expect(problemsOf(GUEST_PAGE, '', 'n. 02/03/2001')).toHaveLength(1);
});

test('reports a site without the texts of the guests', () => {
  const page = { content: Buffer.from(GUEST_PAGE), path: 'guest/index.html' };
  expect(guestProblems([page], sampleFamily)).toHaveLength(1);
});

test('reports the page of the family in the place of the page of the guests', () => {
  expect(problemsOf('<html data-access="family">')).toHaveLength(1);
  expect(guestProblems([], sampleFamily)).toHaveLength(1);
});
