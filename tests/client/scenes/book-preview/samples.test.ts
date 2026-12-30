import { expect, test, vi } from 'vitest';
import type { Sample } from '#source/client/scenes/book-preview/samples';
import type { SampledBook } from '#source/client/scenes/book/book-pages';
import { viewState } from '#source/client/app/view-state';
import { family, personOf } from '#source/client/family/family-store';
import {
  SampleName,
  samplePageNumber,
  sampleParentId,
  samples,
} from '#source/client/scenes/book-preview/samples';
import { createdBook, sampledBook } from '#source/client/scenes/book/book-pages';
import { bookOrder } from '#source/client/scenes/book/book-types';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { FakeImage } from '#tests/client/scenes/fakes/fake-image';
import { pageTexts } from '#tests/client/scenes/fakes/pdf-pages';
import { familyWithPerson } from '#tests/support/scene-family';
import { tinyJpeg } from '#tests/support/tiny-jpeg';

const LONG_NOTE = 'A long note of the first person. '.repeat(400);
const parts = new Set(bookOrder);

function rest(): Promise<void> {
  return Promise.resolve();
}

function openedBook(): Promise<SampledBook> {
  openWholePage({ family: familyWithPerson('child', { notes: [LONG_NOTE] }) });
  FakeCanvas.picture = tinyJpeg();
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('setTimeout', queueMicrotask);
  return sampledBook(parts, rest, viewState.rootId);
}

function sampleOf(name: SampleName): Sample {
  const [cover] = samples;
  return samples.find((sample) => sample.name === name) ?? cover;
}

test('finds the page of the parent after a person with many pages', async () => {
  const book = await openedBook();
  const { bytes } = await createdBook(parts, rest, viewState.rootId);
  const pages = await pageTexts(bytes);
  const page = samplePageNumber(sampleOf(SampleName.PARENT), book);
  expect(page).toBeGreaterThan(samplePageNumber(sampleOf(SampleName.PERSON), book) + 1);
  expect(pages[page - 1]).toContain(personOf(sampleParentId(viewState.rootId)).name);
});

test('shows a second page of the people when the parent is on the first', async () => {
  const book = await openedBook();
  const first = samplePageNumber(sampleOf(SampleName.PERSON), book);
  const documents = samplePageNumber(sampleOf(SampleName.DOCUMENT), book);
  const together = { ...book, pagesOf: (): ReadonlyArray<number> => [first, documents] };
  expect(samplePageNumber(sampleOf(SampleName.PARENT), together)).toBe(first + 1);
});

test('takes a parent that the book has', () => {
  openWholePage({ family: familyWithPerson('father', { isPlaceholder: true }) });
  expect(sampleParentId('child')).toBe('mother');
});

test('finds the first page of each branch', async () => {
  const book = await openedBook();
  const { branchPages } = book;
  const [first] = branchPages;
  expect(branchPages).toHaveLength(family().branches.length);
  expect(samplePageNumber(sampleOf(SampleName.STORY), book)).toBe(first);
  const longStory = { ...book, branchPages: [4, 9] };
  expect(samplePageNumber(sampleOf(SampleName.SECOND_STORY), longStory)).toBe(9);
});
