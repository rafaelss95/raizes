import { expect, test, vi } from 'vitest';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { createdBook } from '#source/client/scenes/book/book-pages';
import { bookFileName, bookTexts, readyText } from '#source/client/texts/book-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf, controlsMatching } from '#tests/client/controls/fakes/controls-page';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { tinyJpeg } from '#tests/support/tiny-jpeg';

vi.mock(import('#source/client/scenes/book/book-pages'), { spy: true });

function chooseOnly(part: string | null): void {
  for (const box of controlsMatching('[data-element="book-choices"] input')) {
    Object.assign(box, { checked: box.getAttribute('value') === part });
  }
}

async function createIndex(): Promise<void> {
  chooseOnly('index');
  controlOf('book-create').click();
  await vi.waitFor(() => {
    expect(statusText()).toBe(bookTexts.ready);
  });
}

function noteText(): string {
  return controlOf('book-note').textContent;
}

function open(): void {
  openWholePage();
  FakeCanvas.picture = tinyJpeg();
  vi.stubGlobal('setTimeout', (run: () => void) => {
    run();
  });
  pageAction('openBook')();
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
  expect(stage()).toBe('writing');
  await vi.waitFor(() => {
    expect(stage()).toBe('ready');
  });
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

test('asks for at least one part', () => {
  open();
  chooseOnly(null);
  controlOf('book-create').click();
  expect(noteText()).toBe(bookTexts.chooseSomething);
  controlOf('book-choices').fire('change');
  expect(noteText()).toBe('');
});

test('tells when the book fails', async () => {
  open();
  FakeCanvas.picture = null;
  chooseOnly('index');
  controlOf('book-create').click();
  expect(controlOf('book-create')).toHaveProperty('disabled', true);
  expect(controlOf('book-create').textContent).toBe(bookTexts.creating);
  await vi.waitFor(() => {
    expect(noteText()).toBe(bookTexts.failure);
  });
  expect(controlOf('book-create')).toHaveProperty('disabled', false);
  FakeCanvas.picture = tinyJpeg();
  await createIndex();
  pageAction('openBook')();
  expect(noteText()).toBe('');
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

test('opens from the address', () => {
  openWholePage({ search: `?${WindowName.BOOK}` });
  expect(controlOf('book-modal').hidden).toBe(false);
});
