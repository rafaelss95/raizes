import type { Mock } from 'vitest';
import { expect, test, vi } from 'vitest';
import type { EnlargedTile } from '#source/client/scenes/book-preview/page-viewer';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { LoadingState } from '#source/client/dialogs/loading';
import { elementOf } from '#source/client/page/dom';
import { BookPreview } from '#source/client/scenes/book-preview/book-preview';
import { samples } from '#source/client/scenes/book-preview/samples';
import { choicesHtml } from '#source/client/scenes/book/book-choices';
import { sampledBook } from '#source/client/scenes/book/book-pages';
import { bookOrder, BookPart } from '#source/client/scenes/book/book-types';
import { bookTexts, openAgainText } from '#source/client/texts/book-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { choiceOf, quietSampling } from '#tests/client/scenes/fakes/book-choice';
import { FakeAnimation } from '#tests/client/scenes/fakes/fake-animation';
import { FakeImage } from '#tests/client/scenes/fakes/fake-image';

const everyPart = new Set(bookOrder);
const area = { bottom: 260, height: 260, left: 0, right: 358, top: 0, width: 358 };
const withoutPeople = new Set(bookOrder.filter((part) => part !== BookPart.PEOPLE));

function openPreview(isMotionReduced = false): OpenedPreview {
  openWholePage({ isMotionReduced });
  controlOf('book-choices').innerHTML = choicesHtml();
  controlOf('book-desk').bounds = area;
  controlOf('book-film').bounds = area;
  const onEnlarge = vi.fn<(enlarged: EnlargedTile) => void>();
  const onRetry = vi.fn<() => void>();
  const preview = new BookPreview('child', { onEnlarge, onRetry });
  return { onEnlarge, onRetry, preview };
}

function flightsOf(tile: FakeElement | undefined): ReadonlyArray<FakeAnimation | undefined> {
  const results = tile?.animate.mock.results ?? [];
  return results.map(({ value }) => animationFrom(value));
}

function animationFrom(value: unknown): FakeAnimation | undefined {
  return value instanceof FakeAnimation ? value : undefined;
}

function transformsOf(tile: FakeElement | undefined): ReadonlyArray<string> {
  const [frames] = tile?.animate.mock.lastCall ?? [];
  return [...JSON.stringify(frames).matchAll(/"transform":"([^"]*)"/gu)].map(
    ([, text = '']) => text,
  );
}

function placeOf(tile: FakeElement | undefined): string {
  return tile?.style.transform ?? '';
}

function stateOf(tile: FakeElement | undefined): string | undefined {
  const [loading] = tile == null ? [] : controlsLike({ inside: tile, part: 'loading' });
  return loading?.dataset.loading;
}

function tiles(): ReadonlyArray<FakeElement> {
  return controlsLike({ part: 'page-tile' });
}

function tilesOf(part: BookPart): ReadonlyArray<FakeElement> {
  return tiles().filter((_tile, index) => samples[index]?.part === part);
}

test('puts every page in its place without motion at first', () => {
  const { preview } = openPreview();
  preview.show(everyPart);
  expect(tiles()).toHaveLength(samples.length);
  expect(new Set(tiles().map((tile) => placeOf(tile))).size).toBe(samples.length);
  for (const tile of tiles()) {
    expect(tile.animate).not.toHaveBeenCalled();
  }
});

test('takes the pages of a part to its row and brings the others together', () => {
  const { preview } = openPreview();
  preview.show(everyPart);
  const story = tilesOf(BookPart.STORIES).at(0);
  const before = placeOf(story);
  preview.show(withoutPeople);
  for (const tile of tilesOf(BookPart.PEOPLE)) {
    expect(placeOf(tile)).toContain('scale(0.125)');
    expect(tile).toHaveProperty('disabled', true);
    expect(tile.animate).toHaveBeenCalledOnce();
  }
  expect(placeOf(story)).not.toBe(before);
});

test('brings the pages back to the same places', () => {
  const { preview } = openPreview();
  preview.show(everyPart);
  const before = tiles().map((tile) => placeOf(tile));
  preview.show(withoutPeople);
  preview.show(everyPart);
  expect(tiles().map((tile) => placeOf(tile))).toStrictEqual(before);
  expect(tilesOf(BookPart.PEOPLE).at(0)).toHaveProperty('disabled', false);
});

test('goes on from where each page is when the choice changes on the way', () => {
  const { preview } = openPreview();
  preview.show(everyPart);
  const [person] = tilesOf(BookPart.PEOPLE);
  const home = placeOf(person);
  preview.show(withoutPeople);
  const away = placeOf(person);
  const [flight] = flightsOf(person);
  flight?.moveTo(1000, 300);
  preview.show(everyPart);
  const [, back] = flightsOf(person);
  const transforms = transformsOf(person);
  expect(flight?.cancel).toHaveBeenCalledOnce();
  expect(back?.startTime).toBe(1300);
  expect([home, away]).not.toContain(transforms.at(0));
  expect(person?.animate).toHaveBeenLastCalledWith(
    expect.anything(),
    expect.objectContaining({ delay: 0 }),
  );
  expect(transforms.at(-1)).toBe(home);
});

test('ends at the last choice after many quick touches', () => {
  const { preview } = openPreview();
  preview.show(everyPart);
  const before = tiles().map((tile) => placeOf(tile));
  for (let touch = 0; touch < 4; touch += 1) {
    preview.show(withoutPeople);
    preview.show(everyPart);
  }
  expect(tiles().map((tile) => placeOf(tile))).toStrictEqual(before);
  for (const tile of tilesOf(BookPart.PEOPLE)) {
    const [art] = tile.children;
    expect(art?.animate).toHaveBeenCalledOnce();
  }
});

test('names every part once under its pages', () => {
  const { preview } = openPreview();
  preview.show(withoutPeople);
  const labels = controlsLike({ part: 'part-label' });
  expect(labels.map(({ dataset }) => dataset.shown)).toStrictEqual(
    bookOrder.map((part) => String(part !== BookPart.PEOPLE)),
  );
});

test('draws the small pages again when the book is measured again', async () => {
  const { preview } = openPreview();
  preview.show(everyPart);
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('setTimeout', queueMicrotask);
  const [first, second] = [
    await sampledBook(choiceOf(everyPart), quietSampling, 'child'),
    await sampledBook(choiceOf(withoutPeople), quietSampling, 'child'),
  ];
  const drawn = second.pages.map((page) => vi.spyOn(page, 'drawOn'));
  await preview.tell(first);
  await preview.tell(second);
  const drawings = drawn.flatMap(({ mock }) => mock.calls);
  expect(drawings).toHaveLength(samples.length - tilesOf(BookPart.PEOPLE).length);
});

test('changes the places at once when the person prefers less motion', () => {
  const { preview } = openPreview(true);
  preview.show(everyPart);
  preview.show(withoutPeople);
  for (const tile of tiles()) {
    expect(tile.animate).not.toHaveBeenCalled();
  }
});

test('places the pages again when the window changes its size', () => {
  const { preview } = openPreview();
  controlOf('book-desk').fire('resize');
  preview.show(everyPart);
  const before = placeOf(tiles().at(0));
  controlOf('book-desk').bounds = { ...area, height: 500, width: 600 };
  controlOf('book-desk').fire('resize');
  expect(placeOf(tiles().at(0))).not.toBe(before);
});

test('gathers the pages under a bare cover and restores them', async () => {
  const { preview } = openPreview();
  preview.show(withoutPeople);
  const before = tiles().map((tile) => placeOf(tile));
  await preview.gather(elementOf('book-film', HTMLCanvasElement));
  expect(placeOf(tiles().at(0))).toContain('rotate(-5.7');
  expect(tiles().at(0)?.children).toHaveLength(3);
  expect(tilesOf(BookPart.PEOPLE).at(0)?.dataset.left).toBe('true');
  preview.restore();
  expect(tiles().map((tile) => placeOf(tile))).toStrictEqual(before);
  expect(tiles().at(0)?.children).toHaveLength(2);
});

test('leaves the gathered pages alone until they are restored', async () => {
  const { preview } = openPreview();
  preview.show(everyPart);
  await preview.gather(elementOf('book-film', HTMLCanvasElement));
  const pile = tiles().map((tile) => placeOf(tile));
  controlOf('book-desk').fire('resize');
  expect(tiles().map((tile) => placeOf(tile))).toStrictEqual(pile);
  expect(tiles().at(0)).toHaveProperty('disabled', true);
  preview.restore();
  expect(tiles().at(0)).toHaveProperty('disabled', false);
});

test('stops following the size of the window', () => {
  const { preview } = openPreview();
  preview.show(everyPart);
  const before = placeOf(tiles().at(0));
  preview.stop();
  controlOf('book-desk').bounds = { ...area, height: 500, width: 600 };
  controlOf('book-desk').fire('resize');
  expect(placeOf(tiles().at(0))).toBe(before);
});

test('shows a page that failed and tries it again with a touch', async () => {
  const { onEnlarge, onRetry, preview } = openPreview();
  preview.show(everyPart);
  preview.fail();
  const last = tiles().at(-1);
  expect(stateOf(last)).toBe(LoadingState.FAILED);
  expect(last?.getAttribute('aria-label')).toBe(openAgainText(bookTexts.index));
  last?.fire('click');
  await vi.waitFor(() => {
    expect(onRetry).toHaveBeenCalledOnce();
  });
  expect(stateOf(last)).toBe(LoadingState.LOADING);
  expect(onEnlarge).not.toHaveBeenCalled();
});

test('draws a page again after its picture failed', async () => {
  const { onRetry, preview } = openPreview();
  preview.show(everyPart);
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('setTimeout', queueMicrotask);
  const book = await sampledBook(choiceOf(), quietSampling, 'child');
  const last = tiles().at(-1);
  const drawn = book.pages.map((page) => vi.spyOn(page, 'drawOn'));
  drawn.at(-1)?.mockResolvedValueOnce(false);
  await preview.draw(book);
  expect(stateOf(last)).toBe(LoadingState.FAILED);
  last?.fire('click');
  await vi.waitFor(() => {
    expect(stateOf(last)).toBe(LoadingState.READY);
  });
  expect(onRetry).not.toHaveBeenCalled();
});

test('enlarges a page among the ones in the book', () => {
  const { onEnlarge, preview } = openPreview();
  const [, tree] = samples;
  preview.show(withoutPeople);
  tiles().at(1)?.fire('click');
  const [enlarged] = onEnlarge.mock.calls.flat();
  expect(enlarged?.tile.sample).toBe(tree);
  expect(enlarged?.tiles).toHaveLength(samples.length - tilesOf(BookPart.PEOPLE).length);
});

type OpenedPreview = {
  onEnlarge: Mock<(enlarged: EnlargedTile) => void>;
  onRetry: Mock<() => void>;
  preview: BookPreview;
};
