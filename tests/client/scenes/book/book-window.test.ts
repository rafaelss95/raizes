import { expect, test, vi } from 'vitest';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { messageState } from '#source/client/controls/message-state';
import { undoFromNotice } from '#source/client/controls/messages';
import { createdBook, sampledBook } from '#source/client/scenes/book/book-pages';
import { bookOrder } from '#source/client/scenes/book/book-types';
import {
  bookFileName,
  bookTexts,
  pageCountText,
  readyText,
  sampleTexts,
} from '#source/client/texts/book-texts';
import { lazyPartsTexts } from '#source/client/texts/lazy-parts-texts';
import { MissingFileError } from '#source/errors/missing-file-error';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { everythingStored } from '#tests/support/stored-book';
import { tinyJpeg } from '#tests/support/tiny-jpeg';

vi.mock(import('#source/client/scenes/book/book-pages'), { spy: true });

function chooseOnly(part: string | null): void {
  for (const box of controlsLike({ inside: 'book-choices', tag: 'input' })) {
    const isWanted = box.getAttribute('value') === part;
    if (Reflect.get(box, 'checked') === isWanted) {
      continue;
    }
    box.fire('change');
  }
}

async function createIndex(): Promise<void> {
  chooseOnly('index');
  controlOf('book-create').click();
  await vi.waitFor(() => expect(statusText()).toBe(bookTexts.ready));
}

function everyPageCount(): number {
  let total = 0;
  for (const part of bookOrder) {
    total += pageCountOf(part);
  }
  return total;
}

function noteText(): string {
  return controlOf('book-note').textContent;
}

function open(): void {
  openWholePage({ stored: everythingStored });
  FakeCanvas.picture = tinyJpeg();
  vi.stubGlobal('setTimeout', (run: () => void) => run());
  pageAction('openBook')();
}

function pageCountOf(part: string): number {
  const [count] = controlOf(`book-count-${part}`).textContent.split(' ');
  return Number(count);
}

function statusText(): string {
  return controlOf('book-status').textContent;
}

function stage(): string | undefined {
  return controlOf('book-modal').dataset.stage;
}

function shownShare(): string {
  return controlOf('book-progress').style.transform ?? '';
}

async function writeAgain(): Promise<void> {
  controlOf('book-create').click();
  expect(stage()).toBe('gathering');
  await vi.waitFor(() => expect(stage()).toBe('ready'));
}

test('creates the book and offers it to save', async () => {
  open();
  expect(controlOf('book-modal').hidden).toBe(false);
  await createIndex();
  expect(controlOf('book-save')).toHaveProperty('download', bookFileName('ana-clara'));
  expect(controlOf('book-save').hidden).toBe(false);
  expect(controlOf('book-create').hidden).toBe(true);
  expect(controlOf('book-modal').dataset.stage).toBe('ready');
  expect(shownShare()).toBe('scaleX(1)');
  expect(controlOf('book-again').hidden).toBe(true);
});

test('shows the same book again until a choice changes', async () => {
  open();
  await createIndex();
  const { href } = controlOf('book-save');
  pageAction('openBook')();
  expect(stage()).toBe('ready');
  expect(controlOf('book-again').hidden).toBe(false);
  controlOf('book-again').click();
  expect(stage()).toBe('choices');
  expect(shownShare()).toBe('scaleX(0)');
  expect(controlOf('book-save').hidden).toBe(true);
  controlOf('book-create').click();
  expect(stage()).toBe('ready');
  expect(controlOf('book-save').href).toBe(href);
  controlOf('book-again').click();
  chooseOnly('tree');
  await writeAgain();
});

test('starts over when the tree is of another person', async () => {
  open();
  await createIndex();
  viewState.rootId = 'aunt';
  pageAction('openBook')();
  expect(stage()).toBe('choices');
});

test('writes the book again when the person changed behind the choices', async () => {
  open();
  await createIndex();
  pageAction('openBook')();
  controlOf('book-again').click();
  const { href } = controlOf('book-save');
  viewState.rootId = 'aunt';
  await writeAgain();
  expect(controlOf('book-save').href).not.toBe(href);
});

test('counts the pages of each part and of the whole book', async () => {
  open();
  await vi.waitFor(() =>
    expect(controlOf('book-total').textContent).toBe(pageCountText(everyPageCount())),
  );
  const whole = everyPageCount();
  chooseOnly(null);
  expect(controlOf('book-count-people').textContent).toBe(
    pageCountText(pageCountOf('people'), false),
  );
  expect(controlOf('book-total').textContent).toBe(controlOf('book-count-tree').textContent);
  expect(everyPageCount()).toBe(whole);
});

test('enlarges a page of the book and goes back', async () => {
  open();
  const [, tree] = controlsLike({ part: 'page-tile' });
  tree?.fire('click');
  expect(controlOf('page-viewer').hidden).toBe(false);
  expect(controlOf('page-viewer-title').textContent).toBe(sampleTexts.tree);
  pageAction('openBook')();
  expect(controlOf('page-viewer').hidden).toBe(true);
  await Promise.resolve();
});

test('keeps the pages when the window opens again while they gather', async () => {
  open();
  chooseOnly('index');
  controlOf('book-create').click();
  const [cover] = controlsLike({ part: 'page-tile' });
  pageAction('openBook')();
  expect(controlsLike({ part: 'page-tile' }).at(0)).toBe(cover);
  expect(cover).toHaveProperty('disabled', true);
  await vi.waitFor(() => expect(stage()).toBe('ready'));
});

test('tells when the book fails', async () => {
  open();
  FakeCanvas.picture = null;
  chooseOnly('index');
  controlOf('book-create').click();
  expect(controlOf('book-create')).toHaveProperty('disabled', true);
  expect(controlOf('book-create').textContent).toBe(bookTexts.creating);
  await vi.waitFor(() => expect(noteText()).toBe(bookTexts.failure));
  expect(controlOf('book-create')).toHaveProperty('disabled', false);
  FakeCanvas.picture = tinyJpeg();
  await createIndex();
  pageAction('openBook')();
  expect(noteText()).toBe(bookTexts.enlarge);
});

test('keeps a book without some images until the reader asks for another', async () => {
  const incomplete = { bytes: new Uint8Array(1), missingSheetCount: 1 };
  vi.mocked(createdBook).mockResolvedValueOnce(incomplete);
  open();
  chooseOnly('index');
  await writeAgain();
  pageAction('openBook')();
  expect(stage()).toBe('ready');
  expect(statusText()).toBe(readyText(1));
  controlOf('book-again').click();
  await writeAgain();
  expect(statusText()).toBe(bookTexts.ready);
});

test('says that the pages did not load and measures them again', async () => {
  const missing = new MissingFileError('A file of the page is gone.');
  vi.mocked(sampledBook).mockRejectedValueOnce(missing);
  open();
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  await vi.waitFor(() => expect(noteText()).toBe(bookTexts.pagesFailure));
  await vi.waitFor(() => expect(messageState.current().notice.text).toBe(lazyPartsTexts.failure));
  undoFromNotice();
  await vi.waitFor(() => expect(controlOf('book-count-index').textContent).not.toBe(''));
  expect(noteText()).toBe(bookTexts.enlarge);
});

test('creates again the book that did not load', async () => {
  const missing = new MissingFileError('A file of the page is gone.');
  open();
  vi.mocked(createdBook).mockRejectedValueOnce(missing);
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  controlOf('book-create').click();
  await vi.waitFor(() => expect(messageState.current().notice.text).toBe(lazyPartsTexts.failure));
  const { length } = vi.mocked(createdBook).mock.calls;
  undoFromNotice();
  await vi.waitFor(() => expect(createdBook).toHaveBeenCalledTimes(length + 1));
});

test('opens from the address', () => {
  openWholePage({ search: `?${WindowName.BOOK}` });
  expect(controlOf('book-modal').hidden).toBe(false);
});

test('counts also the parts that the first book leaves out', async () => {
  openWholePage();
  FakeCanvas.picture = tinyJpeg();
  vi.stubGlobal('setTimeout', (run: () => void) => run());
  pageAction('openBook')();
  await vi.waitFor(() =>
    expect(controlOf('book-count-people').textContent).toBe(
      pageCountText(pageCountOf('people'), false),
    ),
  );
  expect(controlOf('book-count-index').textContent).toBe(
    pageCountText(pageCountOf('index'), false),
  );
  expect(controlOf('book-total').textContent).toBe(
    pageCountText(pageCountOf('tree') + pageCountOf('stories')),
  );
});
