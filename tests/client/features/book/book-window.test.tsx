import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { createdBook, sampledBook } from '#source/client/scenes/book/book-pages';
import { bookPickerTexts } from '#source/client/texts/book-picker-texts';
import { bookFileName, bookTexts, pageCountText, readyText } from '#source/client/texts/book-texts';
import { lazyPartsTexts } from '#source/client/texts/lazy-parts-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { MissingFileError } from '#source/errors/missing-file-error';
import { MotionPreference } from '#tests/client/support/motion-preference';
import { closeBook, openBook, openBookAgain, press } from '#tests/client/support/opened-book';
import { settled } from '#tests/client/windows/screen-page';

vi.mock(import('#source/client/scenes/book/book-pages'), { spy: true });

const MOTION = MotionPreference.REDUCED;
const SHARE = 0.4;
const showNotice = vi.fn<(text: string, onUndo?: () => void, label?: string) => void>();
const written = { bytes: new Uint8Array(1), missingSheetCount: 0 };

function box(name: string): HTMLElement {
  return screen.getByRole('checkbox', { name });
}

async function countedTotal(): Promise<number> {
  const note = screen.getByTestId('head-note');
  await waitFor(() => expect(note).toHaveTextContent(/^\d/u));
  return shownNumber(note);
}

function shownNumber({ textContent }: HTMLElement): number {
  const [count = ''] = textContent.split(' ');
  return Number(count.replaceAll('.', ''));
}

async function createBook(): Promise<void> {
  await press(pageCopy.createBook);
  await screen.findByRole('link', { name: pageCopy.saveBook });
}

function save(): HTMLElement {
  return screen.getByRole('link', { name: pageCopy.saveBook });
}

function stage(): string | undefined {
  return screen.getByTestId('book-room').dataset.stage;
}

beforeEach(() => {
  showNotice.mockReset();
  registerPageActions({ showNotice });
  const addresses = ['blob:1', 'blob:2', 'blob:3'];
  Object.assign(URL, {
    createObjectURL: vi.fn<() => string>(() => addresses.shift() ?? ''),
    revokeObjectURL: vi.fn<() => void>(),
  });
  vi.mocked(createdBook).mockReset().mockResolvedValue(written);
});

afterEach(closeBook);

test('creates the book and offers it to save', async () => {
  await openBook({ motion: MOTION });
  await createBook();
  expect(save()).toHaveAttribute('download', bookFileName('ana-clara'));
  expect(save()).toHaveAttribute('href', 'blob:1');
  expect(stage()).toBe('ready');
  expect(screen.getByTestId('book-status')).toHaveTextContent(bookTexts.ready);
  expect(screen.getByRole('progressbar')).toHaveAttribute('value', '100');
  expect(screen.queryByRole('button', { name: pageCopy.createBook })).toBeNull();
  expect(screen.queryByRole('button', { name: pageCopy.createAnotherBook })).toBeNull();
});

test('shows the same book again until a choice changes', async () => {
  await openBook({ motion: MOTION });
  await createBook();
  await closeBook();
  await openBookAgain();
  expect(stage()).toBe('ready');
  await press(pageCopy.createAnotherBook);
  expect(screen.getByRole('dialog', { name: pageCopy.book })).toHaveFocus();
  expect(stage()).toBe('choices');
  expect(screen.getByRole('progressbar')).toHaveAttribute('value', '0');
  await createBook();
  expect(createdBook).toHaveBeenCalledOnce();
  expect(save()).toHaveAttribute('href', 'blob:1');
  await press(pageCopy.createAnotherBook);
  fireEvent.click(box(bookTexts.index));
  await createBook();
  expect(createdBook).toHaveBeenCalledTimes(['first', 'second'].length);
  expect(save()).toHaveAttribute('href', 'blob:2');
});

test('starts over when the tree is of another person', async () => {
  await openBook({ motion: MOTION });
  await createBook();
  await closeBook();
  viewState.rootId = 'aunt';
  await openBookAgain();
  expect(stage()).toBe('choices');
});

test('writes the book again when the person changed behind the choices', async () => {
  await openBook({ motion: MOTION });
  await createBook();
  await closeBook();
  await openBookAgain();
  await press(pageCopy.createAnotherBook);
  viewState.rootId = 'aunt';
  await createBook();
  expect(save()).toHaveAttribute('href', 'blob:2');
});

test('goes on writing while the window is closed', async () => {
  const writing = Promise.withResolvers<typeof written>();
  vi.mocked(createdBook).mockReset().mockReturnValueOnce(writing.promise);
  await openBook({ motion: MOTION });
  await press(pageCopy.createBook);
  expect(screen.getByRole('button', { name: bookTexts.creating })).toBeDisabled();
  await closeBook();
  await openBookAgain('documents');
  expect(stage()).toBe('writing');
  expect(openWindows().get(WindowName.BOOK)).toBe('');
  await settled(() => writing.resolve(written));
  await screen.findByRole('link', { name: pageCopy.saveBook });
  expect(createdBook).toHaveBeenCalledOnce();
});

test('tells each step of the book', async () => {
  const writing = Promise.withResolvers<typeof written>();
  vi.mocked(createdBook)
    .mockReset()
    .mockImplementationOnce(async (_choice, tell) => {
      await tell(SHARE, bookTexts.sewing);
      return writing.promise;
    });
  await openBook({ motion: MOTION });
  await press(pageCopy.createBook);
  await waitFor(() => expect(screen.getByRole('progressbar')).toHaveAttribute('value', '40'));
  const phrases = screen.getAllByTestId('book-phrase');
  expect(phrases.filter(({ dataset }) => dataset.shown === 'true')).toHaveLength(1);
  await settled(() => writing.resolve(written));
  await screen.findByRole('link', { name: pageCopy.saveBook });
});

test('counts the pages of each part and of the whole book', async () => {
  await openBook({ motion: MOTION });
  const whole = await countedTotal();
  fireEvent.click(box(bookTexts.people));
  await expect(countedTotal()).resolves.toBeLessThan(whole);
  const row = screen.getByRole('button', { name: new RegExp(`^${bookTexts.people}`, 'u') });
  expect(row).toHaveTextContent('fora do livro');
  fireEvent.click(box(bookTexts.people));
  await expect(countedTotal()).resolves.toBe(whole);
});

test('counts also the parts that the first book leaves out', async () => {
  await openBook({ motion: MOTION, stored: {} });
  const button = screen.getByRole('button', { name: new RegExp(`^${bookTexts.people}`, 'u') });
  await waitFor(() => expect(button).toHaveTextContent('fora do livro'));
  await press(bookPickerTexts.everything);
  expect(box(bookTexts.people)).toBeChecked();
  expect(screen.queryByRole('button', { name: bookPickerTexts.everything })).toBeNull();
});

test('tells when the book fails and lets the reader try again', async () => {
  vi.mocked(createdBook).mockReset().mockRejectedValueOnce(new TypeError('No canvas.'));
  await openBook({ motion: MOTION });
  await press(pageCopy.createBook);
  const note = screen.getByTestId('book-note');
  await waitFor(() => expect(note).toHaveTextContent(bookTexts.failure));
  expect(note).toHaveAttribute('data-error', 'true');
  expect(screen.getByRole('button', { name: pageCopy.createBook })).toBeEnabled();
  vi.mocked(createdBook).mockResolvedValue(written);
  await createBook();
});

test('keeps a book without some images until the reader asks for another', async () => {
  vi.mocked(createdBook).mockResolvedValueOnce({ ...written, missingSheetCount: 1 });
  await openBook({ motion: MOTION });
  await createBook();
  await closeBook();
  await openBookAgain();
  const status = screen.getByTestId('book-status');
  expect(status).toHaveTextContent(readyText(1));
  await press(pageCopy.createAnotherBook);
  await createBook();
  expect(status).toHaveTextContent(readyText(0));
});

test('says that the pages did not load and measures them again', async () => {
  vi.mocked(sampledBook).mockRejectedValueOnce(new MissingFileError('A file is gone.'));
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  await openBook({ motion: MOTION });
  const note = screen.getByTestId('book-note');
  await waitFor(() => expect(note).toHaveTextContent(bookTexts.pagesFailure));
  await waitFor(() =>
    expect(showNotice).toHaveBeenCalledWith(
      lazyPartsTexts.failure,
      expect.anything(),
      expect.anything(),
    ),
  );
  const [, onRetry] = showNotice.mock.calls.flat();
  expect.assert(typeof onRetry === 'function');
  await settled(onRetry);
  await expect(countedTotal()).resolves.toBeGreaterThan(0);
  expect(note).toHaveTextContent(bookTexts.enlarge);
});

test('starts again when the window opens over itself', async () => {
  await openBook({ motion: MOTION });
  const total = await countedTotal();
  fireEvent.click(box(bookTexts.index));
  await openBookAgain();
  expect(box(bookTexts.index)).not.toBeChecked();
  await expect(countedTotal()).resolves.toBeLessThan(total);
  expect(within(screen.getByRole('dialog')).getByTestId('head-note')).toHaveTextContent(
    pageCountText(await countedTotal()),
  );
});
