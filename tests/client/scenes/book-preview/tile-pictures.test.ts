import { beforeEach, expect, test, vi } from 'vitest';
import type { SampledBook } from '#source/client/scenes/book/book-pages';
import { PageState } from '#source/client/design-system/page-state';
import { setFamily } from '#source/client/family/family-store';
import { SampleName, samples } from '#source/client/scenes/book-preview/samples';
import {
  drawPictureAgain,
  drawPictures,
  failPictures,
  startPictures,
  tilePicture,
  waitForPictures,
} from '#source/client/scenes/book-preview/tile-pictures';
import { bookOrder } from '#source/client/scenes/book/book-types';
import { SamplePage } from '#source/client/scenes/book/sample-page';
import { showControlsPage } from '#tests/client/controls/fakes/controls-page';
import { sceneFamily } from '#tests/support/scene-family';

function bookDrawnBy(drawOn: () => Promise<boolean>): SampledBook {
  const page = new SamplePage(false);
  vi.spyOn(page, 'drawOn').mockImplementation(drawOn);
  return {
    branchPages: [1, 1],
    documentPages: new Map(),
    fanPage: 1,
    pages: [page],
    pagesOf: () => [],
    rootId: sceneFamily.startPersonId,
    starts: new Map(bookOrder.map((part) => [part, 1] as const)),
  };
}

function states(): ReadonlySet<PageState> {
  return new Set(samples.map(({ name }) => tilePicture(name).state));
}

beforeEach(() => {
  showControlsPage();
  setFamily(sceneFamily);
  startPictures(sceneFamily.startPersonId);
});

test('keeps the picture of the newest page when an older one ends later', async () => {
  const late = Promise.withResolvers<boolean>();
  const older = drawPictures(bookDrawnBy(() => late.promise));
  await drawPictures(bookDrawnBy(() => Promise.resolve(true)));
  const { art } = tilePicture(SampleName.TREE);
  expect(states()).toStrictEqual(new Set([PageState.READY]));
  late.resolve(false);
  await older;
  expect(tilePicture(SampleName.TREE)).toMatchObject({ art, state: PageState.READY });
});

test('draws again a page that failed and says when there is none', async () => {
  const answers = [false, true];
  const book = bookDrawnBy(() => Promise.resolve(answers.at(0) === true));
  await drawPictures(book);
  expect(states()).toStrictEqual(new Set([PageState.FAILED]));
  answers.shift();
  await expect(drawPictureAgain(SampleName.TREE)).resolves.toBe(true);
  expect(tilePicture(SampleName.TREE).state).toBe(PageState.READY);
  startPictures(sceneFamily.startPersonId);
  await expect(drawPictureAgain(SampleName.TREE)).resolves.toBe(false);
});

test('fails only the pages that were waiting and waits for them again', () => {
  failPictures();
  expect(tilePicture(SampleName.COVER).state).toBe(PageState.READY);
  expect(tilePicture(SampleName.TREE).state).toBe(PageState.FAILED);
  waitForPictures();
  expect(tilePicture(SampleName.TREE).state).toBe(PageState.LOADING);
});
