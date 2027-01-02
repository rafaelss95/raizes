import type { SampledBook } from '#source/client/scenes/book/book-pages';
import type { BookPart } from '#source/client/scenes/book/book-types';
import type { SamplePage } from '#source/client/scenes/book/sample-page';
import { Store } from '#source/client/app/store';
import { PageState } from '#source/client/design-system/page-state';
import { coverSheet } from '#source/client/scenes/book-film/cover-sheet';
import { partCounts } from '#source/client/scenes/book-preview/book-count';
import { tilePage } from '#source/client/scenes/book-preview/page-places';
import { SampleName, samplePageNumber, samples } from '#source/client/scenes/book-preview/samples';
import { canvasContext, drawingScale, newCanvas } from '#source/client/scenes/camera/canvas-frame';

const SHARPNESS = 2;
const waitingPicture: TilePicture = { art: null, page: null, state: PageState.LOADING };
export const tilePictures = new Store<TilePictures>({ counts: new Map(), pictures: new Map() });

export async function drawPictureAgain(name: SampleName): Promise<boolean> {
  const { page } = tilePicture(name);
  changePicture(name, { page: null, state: PageState.LOADING });
  if (page == null) {
    return false;
  }
  await drawPicture(name, page);
  return true;
}

export async function drawPictures(book: SampledBook): Promise<void> {
  await Promise.all(
    samples.map(async (sample) => {
      const page = book.pages[samplePageNumber(sample, book) - 1];
      if (page != null && book.starts.has(sample.part)) {
        await drawPicture(sample.name, page);
      }
    }),
  );
}

export function failPictures(): void {
  replaceStates(PageState.LOADING, PageState.FAILED);
}

export function startPictures(rootId: string): void {
  const art = smallPage();
  const { height, width } = art;
  const cover = coverSheet(rootId, drawingScale(SHARPNESS)).canvas;
  canvasContext(art).drawImage(cover, 0, 0, width, height);
  const picture = { art, page: null, state: PageState.READY };
  tilePictures.change({ counts: new Map(), pictures: new Map([[SampleName.COVER, picture]]) });
}

export function tellPageCounts(book: SampledBook): void {
  const { counts, pictures } = tilePictures.current();
  tilePictures.change({ counts: new Map([[...counts], [...partCounts(book)]].flat()), pictures });
}

export function tilePicture(name: SampleName): TilePicture {
  return tilePictures.current().pictures.get(name) ?? waitingPicture;
}

export function waitForPictures(): void {
  replaceStates(PageState.FAILED, PageState.LOADING);
}

function changePicture(name: SampleName, change: Partial<TilePicture>): void {
  const { counts, pictures } = tilePictures.current();
  const picture = { ...tilePicture(name), ...change };
  tilePictures.change({ counts, pictures: new Map(pictures).set(name, picture) });
}

async function drawPicture(name: SampleName, page: SamplePage): Promise<void> {
  if (tilePicture(name).page === page) {
    return;
  }
  changePicture(name, { page });
  const art = smallPage();
  const isWhole = await page.drawOn(art);
  if (tilePicture(name).page === page) {
    changePicture(name, isWhole ? { art, state: PageState.READY } : { state: PageState.FAILED });
  }
}

function replaceStates(from: PageState, to: PageState): void {
  const changing = samples.filter(({ name }) => tilePicture(name).state === from);
  for (const { name } of changing) {
    changePicture(name, { state: to });
  }
}

function smallPage(): HTMLCanvasElement {
  const scale = drawingScale(SHARPNESS);
  return newCanvas({
    height: Math.round(tilePage.height * scale),
    width: Math.round(tilePage.width * scale),
  });
}

export type TilePicture = {
  art: HTMLCanvasElement | null;
  page: SamplePage | null;
  state: PageState;
};

type TilePictures = {
  counts: ReadonlyMap<BookPart, number>;
  pictures: ReadonlyMap<SampleName, TilePicture>;
};
