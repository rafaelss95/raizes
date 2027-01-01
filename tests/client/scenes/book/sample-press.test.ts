import { expect, test, vi } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { partCounts } from '#source/client/scenes/book-preview/book-count';
import { createdBook, sampledBook } from '#source/client/scenes/book/book-pages';
import { BookFont, bookOrder, BookPart } from '#source/client/scenes/book/book-types';
import { createdSamplePress } from '#source/client/scenes/book/sample-press';
import { bookTexts } from '#source/client/texts/book-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { choiceOf, quietSampling } from '#tests/client/scenes/fakes/book-choice';
import { FakeCanvas, textsOn } from '#tests/client/scenes/fakes/fake-canvas';
import { FakeImage } from '#tests/client/scenes/fakes/fake-image';
import { pageTexts } from '#tests/client/scenes/fakes/pdf-pages';
import { familyWithPerson } from '#tests/support/scene-family';
import { tinyJpeg } from '#tests/support/tiny-jpeg';

function callsOf(canvas: unknown): ReadonlyArray<string> {
  return canvas instanceof FakeCanvas ? canvas.calls.map(({ name }) => name) : [];
}

function open(surnames: ReadonlyArray<string> = ['Lago']): void {
  openWholePage({ family: { ...familyWithPerson('child', {}), surnames: [...surnames] } });
  FakeCanvas.picture = tinyJpeg();
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('setTimeout', queueMicrotask);
}

function textsOf(canvas: unknown): ReadonlyArray<string> {
  return canvas instanceof FakeCanvas ? textsOn(canvas).filter((text) => text.length > 0) : [];
}

test('has the same pages as the PDF for every choice', async () => {
  open();
  for (const parts of [bookOrder, [BookPart.TREE, BookPart.INDEX]]) {
    const sample = await sampledBook(choiceOf(parts), quietSampling, viewState.rootId);
    const { bytes } = await createdBook(choiceOf(parts), quietSampling.rest, viewState.rootId);
    const pages = await pageTexts(bytes);
    expect(sample.pages).toHaveLength(pages.length);
    let total = 0;
    for (const count of partCounts(sample).values()) {
      total += count;
    }
    expect(total).toBe(pages.length);
    expect(pages[sample.fanPage - 1]).toContain(bookTexts.generationsTitle);
  }
});

test('draws each page on a canvas with the texts of the PDF', async () => {
  open();
  const { pages } = await sampledBook(choiceOf(), quietSampling, viewState.rootId);
  const { bytes } = await createdBook(choiceOf(), quietSampling.rest, viewState.rootId);
  const written = await pageTexts(bytes);
  for (const [index, page] of pages.entries()) {
    const canvas = document.createElement('canvas');
    await page.drawOn(canvas);
    expect(textsOf(canvas)).toStrictEqual(
      written[index]?.split('\n').filter((text) => text.length > 0),
    );
  }
});

test('writes the message of the PDF in place of a photo that does not open', async () => {
  open();
  const press = await createdSamplePress();
  const page = press.addPage('#000000');
  await page.photo('broken.webp', { height: 10, width: 10, x: 0, y: 0 }, () => {
    page.text('Missing', {
      color: '#ffffff',
      font: BookFont.REGULAR,
      size: 9,
      width: 40,
      x: 0,
      y: 0,
    });
  });
  const [sample] = press.pages;
  const canvas = document.createElement('canvas');
  await sample?.drawOn(canvas);
  expect(callsOf(canvas)).toContain('fillRect');
  expect(callsOf(canvas)).not.toContain('drawImage');
  expect(textsOf(canvas)).toStrictEqual(['Missing']);
});

test('keeps many surnames on the page after the cover', async () => {
  open(Array.from({ length: 30 }, (_item, index) => `Surname${String(index)}`));
  const { bytes } = await createdBook(
    choiceOf([BookPart.TREE]),
    quietSampling.rest,
    viewState.rootId,
  );
  const [, introduction] = await pageTexts(bytes);
  expect(introduction).toContain('Surname29');
  expect(introduction).toContain(bookTexts.howToRead);
  expect(introduction).toContain(bookTexts.contents);
});
