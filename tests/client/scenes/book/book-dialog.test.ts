import { expect, test, vi } from 'vitest';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { bookFileName, bookTexts } from '#source/client/texts/book-texts';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf, controlsMatching } from '#tests/client/controls/fakes/controls-page';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { tinyJpeg } from '#tests/support/tiny-jpeg';

function chooseOnly(part: string | null): void {
  for (const box of controlsMatching('[data-element="book-body"] input')) {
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

function open(share: Share | null = null): void {
  openWholePage();
  FakeCanvas.picture = tinyJpeg();
  if (share != null) {
    vi.stubGlobal('navigator', { canShare: () => true, share });
  }
  pageAction('openBook')();
}

function statusText(): string {
  return controlOf('book-status').textContent;
}

test('creates the book and offers it to save', async () => {
  open();
  expect(controlOf('book-modal').hidden).toBe(false);
  await createIndex();
  expect(controlOf('book-save')).toHaveProperty('download', bookFileName('ana-clara'));
  expect(controlOf('book-save').hidden).toBe(false);
  expect(controlOf('book-send').hidden).toBe(true);
  expect(controlOf('book-create').hidden).toBe(true);
  controlOf('book-body').fire('change');
  expect(controlOf('book-save').hidden).toBe(true);
  expect(controlOf('book-create').hidden).toBe(false);
});

test('asks for at least one part', () => {
  open();
  chooseOnly(null);
  controlOf('book-create').click();
  expect(statusText()).toBe(bookTexts.chooseSomething);
});

test('tells when the book fails', async () => {
  open();
  FakeCanvas.picture = null;
  chooseOnly('index');
  controlOf('book-create').click();
  expect(controlOf('book-create')).toHaveProperty('disabled', true);
  await vi.waitFor(() => {
    expect(statusText()).toBe(bookTexts.failure);
  });
  expect(controlOf('book-create')).toHaveProperty('disabled', false);
});

test.each([
  { answer: (): Promise<void> => Promise.resolve(), status: bookTexts.ready },
  {
    answer: (): Promise<void> =>
      Promise.reject(new DOMException('The person gave up.', 'AbortError')),
    status: bookTexts.ready,
  },
  {
    answer: (): Promise<void> => Promise.reject(new TypeError('The device refused.')),
    status: bookTexts.shareFailure,
  },
])('sends the book and shows "$status"', async ({ answer, status }) => {
  const share = vi.fn<Share>(answer);
  open(share);
  controlOf('book-send').click();
  expect(share).not.toHaveBeenCalled();
  await createIndex();
  controlOf('book-send').click();
  await settledAnswers();
  expect(share).toHaveBeenCalledOnce();
  expect(statusText()).toBe(status);
});

test('opens from the address', () => {
  openWholePage({ search: `?${WindowName.BOOK}` });
  expect(controlOf('book-modal').hidden).toBe(false);
});

type Share = (content: ShareData) => Promise<void>;
