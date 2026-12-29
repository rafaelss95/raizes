import { expect, test, vi } from 'vitest';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { bookFileName, bookTexts } from '#source/client/texts/book-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf, controlsMatching } from '#tests/client/controls/fakes/controls-page';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { tinyJpeg } from '#tests/support/tiny-jpeg';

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

function ungrown(): ReadonlyArray<unknown> {
  return controlsMatching('[data-grown="false"]');
}

test('creates the book and offers it to save', async () => {
  open();
  expect(controlOf('book-modal').hidden).toBe(false);
  await createIndex();
  expect(controlOf('book-save')).toHaveProperty('download', bookFileName('ana-clara'));
  expect(controlOf('book-save').hidden).toBe(false);
  expect(controlOf('book-create').hidden).toBe(true);
  expect(controlOf('book-modal').dataset.stage).toBe('ready');
  expect(ungrown()).toHaveLength(0);
  pageAction('openBook')();
  expect(controlOf('book-modal').dataset.stage).toBe('choices');
  expect(ungrown().length).toBeGreaterThan(0);
  expect(controlOf('book-save').hidden).toBe(true);
  expect(controlOf('book-create').hidden).toBe(false);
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

test('opens from the address', () => {
  openWholePage({ search: `?${WindowName.BOOK}` });
  expect(controlOf('book-modal').hidden).toBe(false);
});
