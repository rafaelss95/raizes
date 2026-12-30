import { expect, test, vi } from 'vitest';
import { pageAction } from '#source/client/app/page-actions';
import { createdBook } from '#source/client/scenes/book/book-pages';
import { readyText } from '#source/client/texts/book-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf, controlsMatching } from '#tests/client/controls/fakes/controls-page';

vi.mock(import('#source/client/scenes/book/book-pages'));

async function create(): Promise<void> {
  for (const box of controlsMatching('[data-element="book-choices"] input')) {
    Object.assign(box, { checked: true });
  }
  controlOf('book-create').click();
  await vi.waitFor(() => {
    expect(controlOf('book-modal').dataset.stage).toBe('ready');
  });
}

test('keeps a book without some images until the reader asks for another', async () => {
  vi.mocked(createdBook).mockResolvedValue({ bytes: new Uint8Array(1), missingSheetCount: 1 });
  openWholePage();
  vi.stubGlobal('setTimeout', (run: () => void) => {
    run();
  });
  pageAction('openBook')();
  await create();
  pageAction('openBook')();
  expect(controlOf('book-modal').dataset.stage).toBe('ready');
  expect(controlOf('book-status').textContent).toBe(readyText(1));
  controlOf('book-again').click();
  await create();
  expect(createdBook).toHaveBeenCalledTimes(2);
});
