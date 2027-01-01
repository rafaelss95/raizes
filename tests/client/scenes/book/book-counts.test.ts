import { expect, test } from 'vitest';
import {
  countPages,
  documentPageCount,
  forgetPageCounts,
  rememberCounts,
  rememberDocumentPages,
  totalPages,
} from '#source/client/scenes/book/book-counts';
import {
  chooseEverything,
  chooseItems,
  choosePart,
  restoreSelection,
} from '#source/client/scenes/book/book-selection';
import { BookPart } from '#source/client/scenes/book/book-types';
import { SamplePage } from '#source/client/scenes/book/sample-page';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { bookFamily } from '#tests/support/book-family';

const measuredBook = {
  branchPages: [],
  documentPages: new Map([
    ['baptism', 2],
    ['inventory', 5],
  ]),
  fanPage: 1,
  pages: Array.from({ length: 20 }, () => new SamplePage(false)),
  pagesOf: (): ReadonlyArray<number> => [],
  rootId: 'child',
  starts: new Map([
    [BookPart.TREE, 2],
    [BookPart.STORIES, 4],
    [BookPart.PEOPLE, 5],
    [BookPart.DOCUMENTS, 14],
    [BookPart.INDEX, 20],
  ]),
};

function open(): void {
  openWholePage({ family: bookFamily });
  restoreSelection();
  chooseEverything();
  forgetPageCounts();
}

test('waits for the pages of every chosen document', () => {
  open();
  expect(totalPages()).toBeNull();
  rememberCounts(measuredBook, 9);
  expect(countPages(BookPart.DOCUMENTS)).toBeNull();
  rememberDocumentPages(new Map([['letter', 3]]));
  expect(countPages(BookPart.DOCUMENTS)).toBe(10);
  expect(totalPages()).toBe(3 + 1 + 9 + 10 + 1);
});

test('counts again at once when the choice changes', () => {
  open();
  rememberCounts(measuredBook, 9);
  chooseItems(BookPart.DOCUMENTS, new Set(['baptism']));
  expect(countPages(BookPart.DOCUMENTS)).toBe(2);
  expect(documentPageCount(['inventory', 'unknown'])).toBe(5);
  chooseItems(BookPart.PEOPLE, new Set(['child', 'aunt', 'companion']));
  expect(countPages(BookPart.PEOPLE)).toBe(3);
  choosePart(BookPart.DOCUMENTS, false);
  expect(countPages(BookPart.DOCUMENTS)).toBe(2);
  expect(totalPages()).toBe(3 + 1 + 3 + 1);
});
