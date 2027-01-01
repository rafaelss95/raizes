import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import type { FakePageLook } from '#tests/client/scenes/fakes/fake-page';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ViewId, viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { DocumentAccess } from '#source/client/family/document-access';
import { setFamily } from '#source/client/family/family-store';
import { startDocuments } from '#source/client/scenes/documents/document-dialog';
import { PictureState } from '#source/client/scenes/documents/picture-state';
import { documentTexts, sheetPlaceText } from '#source/client/texts/documents-texts';
import { MissingElementError } from '#source/errors/missing-element-error';
import { anyValue, elementsLike } from '#tests/client/scenes/fakes/element-look';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { FakeImage } from '#tests/client/scenes/fakes/fake-image';
import {
  pageCanvas,
  pageElement,
  pageElementLike,
  passTime,
  pressKey,
  showFakePage,
} from '#tests/client/scenes/fakes/fake-page';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const openCompare = vi.fn<(value?: string) => void>();
const openPerson = vi.fn<(id: string) => void>();
const selectPerson = vi.fn<(id: string) => void>();
const namedDocument = structuredClone(sampleDocument);
const SECOND_SHEET_START = 1000;
const SHEET_PLACE_INDEX = 5;
const FINGER_START = 500;
const FRAME_TIME = 32;
const SLIDE_TIME = 600;
const WIDTH_IN_PIXELS = 1000;

function nameLines(): void {
  const [passage] = namedDocument.passages;
  for (const line of passage?.lines ?? []) {
    Object.assign(line, { names: [{ end: 500, personId: 'grandfather', start: 100 }] });
  }
  for (const sheet of namedDocument.sheets) {
    Object.assign(sheet, { spine: 500 });
  }
}

async function openPage(options: FakePageLook = {}): Promise<void> {
  showFakePage(options);
  registerPageActions({ openCompare, openPerson, selectPerson });
  startDocuments();
  pageAction('openDocument')('book');
  await passTime(1);
}

function drag(steps: ReadonlyArray<number>): void {
  const canvas = pageCanvas('document');
  canvas.fire('pointerdown', { clientX: FINGER_START, clientY: 300, pointerId: 1 });
  for (const clientX of steps) {
    canvas.fire('pointermove', { clientX, clientY: 300, pointerId: 1 });
  }
  canvas.fire('pointerup', { pointerId: 1 });
}

function lastDrawing(name: string): ReadonlyArray<unknown> | undefined {
  return pageCanvas('document').calls.findLast((call) => call.name === name)?.values;
}

function drawings(name: string): ReadonlyArray<ReadonlyArray<unknown>> {
  return pageCanvas('document').calls.flatMap((call) => (call.name === name ? [call.values] : []));
}

function pictureState(): string | undefined {
  return pageElement('document').dataset.picture;
}

async function slideEdges(frameCount: number): Promise<ReadonlyArray<number>> {
  const { calls } = pageCanvas('document');
  calls.length = 0;
  await passTime(FRAME_TIME * frameCount);
  return calls.flatMap(({ name, values: [left, , width] }) =>
    name === 'rect' && left === 0 ? [Number(width)] : [],
  );
}

function lines(): ReadonlyArray<FakeElement> {
  return elementsLike({ data: { line: anyValue } }, pageElement('document-text'));
}

beforeEach(() => {
  nameLines();
  setFamily({ ...sceneFamily, documents: [namedDocument] });
  setViewer(null);
  viewState.rootId = 'child';
  viewState.view = ViewId.CANOPY;
});

afterEach(async () => {
  pressKey('Escape');
  await passTime(500);
  vi.clearAllMocks();
});

test('reads the document to the end and reads it again', async () => {
  await openPage();
  expect(pageElement('document-title').textContent).toBe('Sample book');
  expect(pageElement('document-skip').textContent).toBe(documentTexts.skip);
  expect(pictureState()).toBe(PictureState.READY);
  await passTime(4000);
  const [firstLine] = lines();
  expect(firstLine?.classList.contains('reading')).toBe(true);
  await passTime(30_000);
  expect(lines().every(({ classList }) => classList.contains('line-read'))).toBe(true);
  expect(pageElement('document').classList.contains('finished')).toBe(true);
  expect(pageElement('document-skip').textContent).toBe(documentTexts.readAgain);
  pageElement('document-skip').fire('click');
  await passTime(1000);
  expect(pageElement('document').classList.contains('finished')).toBe(false);
});

test.each([
  { place: sheetPlaceText(2, 2), searchText: 'vigario' },
  { place: sheetPlaceText(1, 2), searchText: 'gil' },
  { place: sheetPlaceText(1, 2), searchText: 'text' },
])('opens at the page of "$searchText"', async ({ place, searchText }) => {
  showFakePage();
  registerPageActions({ openPerson, selectPerson });
  startDocuments();
  pageAction('openDocument')('book', { searchText });
  await passTime(1000);
  expect(pageElement('document-sheet-place').textContent).toBe(place);
  expect(pageElement('document').classList.contains('finished')).toBe(true);
  expect(pageElement('document-skip').textContent).toBe(documentTexts.readAgain);
  expect(pageElement('document-text').scrollBy).toHaveBeenCalledOnce();
});

test('compares the open document with another', async () => {
  await openPage();
  pageElement('document-compare').fire('click');
  expect(openCompare).toHaveBeenCalledWith('book');
  expect(pageElement('document').hidden).toBe(false);
});

test('does not compare a locked document', async () => {
  setFamily({ ...sceneFamily, documents: [{ ...namedDocument, access: DocumentAccess.LOCKED }] });
  await openPage();
  expect(pageElement('document-compare').hidden).toBe(true);
});

test('opens a person from the text', async () => {
  await openPage();
  pageElement('document-text').fire('click');
  pageElementLike({ data: { person: anyValue }, inside: 'document-original' }).fire('click');
  await passTime(1000);
  expect(openPerson).toHaveBeenCalledWith('grandfather');
  expect(selectPerson).not.toHaveBeenCalled();
  expect(pageElement('document').hidden).toBe(true);
});

test.each([
  { isSelected: true, view: ViewId.GENERATIONS },
  { isSelected: false, view: ViewId.LINES },
])('opens a person from the page in the $view view', async ({ isSelected, view }) => {
  viewState.view = view;
  await openPage({ isMotionReduced: true, width: 390 });
  await passTime(1000);
  const canvas = pageCanvas('document');
  canvas.fire('wheel', { clientX: 195, clientY: 300, deltaY: 120 });
  await passTime(100);
  canvas.fire('pointerdown', { clientX: 5, clientY: 5, pointerId: 1 });
  canvas.fire('pointerup', { pointerId: 1 });
  expect(openPerson).not.toHaveBeenCalled();
  for (let clientY = 0; clientY < canvas.clientHeight; clientY += 5) {
    canvas.fire('pointerdown', { clientX: 100, clientY, pointerId: 1 });
    canvas.fire('pointerup', { pointerId: 1 });
  }
  expect(openPerson).toHaveBeenCalledExactlyOnceWith('grandfather');
  expect(selectPerson).toHaveBeenCalledTimes(Number(isSelected));
});

test('skips the reading with a tap', async () => {
  await openPage();
  await passTime(1000);
  const canvas = pageCanvas('document');
  canvas.fire('pointerdown', { clientX: 5, clientY: 5, pointerId: 1 });
  canvas.fire('pointerup', { pointerId: 1 });
  await passTime(1000);
  expect(pageElement('document').classList.contains('finished')).toBe(true);
});

test('measures the page again after a change of size', async () => {
  await openPage({ isMotionReduced: true });
  await passTime(1000);
  const canvas = pageCanvas('document');
  canvas.clientWidth = 500;
  canvas.calls.length = 0;
  canvas.fire('resize');
  await passTime(100);
  expect(canvas.width).toBe(1000);
  expect(canvas.calls.length).toBeGreaterThan(0);
});

test('tells when a picture does not open and tries again', async () => {
  const sheets = namedDocument.sheets.map((sheet) => ({ ...sheet, file: 'broken.webp' }));
  setFamily({ ...sceneFamily, documents: [{ ...namedDocument, isClue: true, sheets }] });
  await openPage();
  expect(pageElement('document-status').textContent).toBe(documentTexts.failure);
  expect(pictureState()).toBe(PictureState.BROKEN);
  expect(pageElement('document-title').textContent).toContain(documentTexts.clue);
  pageElement('document-skip').fire('click');
  expect(pageElement('document-status').textContent).toBe(documentTexts.opening);
  expect(pictureState()).toBe(PictureState.WAITING);
  pressKey('Escape');
  await passTime(500);
  expect(pageElement('document').hidden).toBe(true);
});

test('reads the first sheet while the second is on its way', async () => {
  const second = Promise.withResolvers<void>();
  vi.spyOn(FakeImage.prototype, 'decode')
    .mockResolvedValueOnce()
    .mockReturnValueOnce(second.promise);
  await openPage();
  expect(pictureState()).toBe(PictureState.READY);
  await passTime(1000);
  expect(lastDrawing('drawImage')?.[SHEET_PLACE_INDEX]).toBe(0);
  pageElement('document-next-sheet').fire('click');
  await passTime(1000);
  expect(lastDrawing('drawImage')?.[SHEET_PLACE_INDEX]).toBe(0);
  second.resolve();
  await passTime(100);
  expect(lastDrawing('drawImage')?.[SHEET_PLACE_INDEX]).toBe(SECOND_SHEET_START);
});

test('tells when a later sheet does not open', async () => {
  vi.spyOn(FakeImage.prototype, 'decode')
    .mockResolvedValueOnce()
    .mockRejectedValueOnce(new MissingElementError('picture'));
  await openPage();
  expect(pageElement('document-status').textContent).toBe(documentTexts.failure);
  pageElement('document-skip').fire('click');
  await passTime(1);
  expect(pictureState()).toBe(PictureState.READY);
});

test('ignores the pictures of an earlier opening', async () => {
  await openPage();
  pageElement('document-close').fire('click');
  await passTime(500);
  const older = Promise.withResolvers<undefined>();
  vi.spyOn(FakeImage.prototype, 'decode').mockReturnValueOnce(older.promise);
  pageAction('openDocument')('book');
  pressKey('Escape');
  pageAction('openDocument')('book');
  await passTime(1);
  expect(pageElement('document-status').textContent).toBe('');
  older.reject(new MissingElementError('picture'));
  await passTime(1);
  expect(pageElement('document-status').textContent).toBe('');
  expect(pageElement('document-skip').textContent).toBe(documentTexts.skip);
});

test('adds up the moves made before the next frame', async () => {
  await openPage({ isMotionReduced: true });
  await passTime(1000);
  drag([FINGER_START - 40]);
  await passTime(100);
  const once = lastDrawing('translate');
  drag([FINGER_START + 40]);
  await passTime(100);
  expect(lastDrawing('translate')).not.toStrictEqual(once);
  drag([FINGER_START - 20, FINGER_START - 40]);
  await passTime(100);
  expect(lastDrawing('translate')).toStrictEqual(once);
});

test('keeps the page on the screen when a finger moves it', async () => {
  await openPage();
  await passTime(1000);
  const last = lines().at(-1);
  last?.fire('click');
  await passTime(500);
  drag([FINGER_START - 10]);
  await passTime(100);
  expect(pageElement('document').classList.contains('finished')).toBe(true);
  expect(lastDrawing('drawImage')?.[SHEET_PLACE_INDEX]).toBe(SECOND_SHEET_START);
  last?.fire('click');
  await passTime(1000);
  expect(pageElement('document').classList.contains('finished')).toBe(true);
  pageElement('document-skip').fire('click');
  await passTime(1000);
  expect(lastDrawing('drawImage')?.[SHEET_PLACE_INDEX]).toBe(0);
});

test('finds a name in every passage of the page', async () => {
  const [passage] = namedDocument.passages;
  expect.assert(passage != null);
  const empty = { ...passage, lines: [] };
  setFamily({ ...sceneFamily, documents: [{ ...namedDocument, passages: [empty, passage] }] });
  await openPage({ isMotionReduced: true });
  await passTime(1000);
  const canvas = pageCanvas('document');
  for (let clientY = 0; clientY < canvas.clientHeight; clientY += 5) {
    canvas.fire('pointerdown', { clientX: 300, clientY, pointerId: 1 });
    canvas.fire('pointerup', { pointerId: 1 });
  }
  expect(openPerson).toHaveBeenCalledExactlyOnceWith('grandfather');
});

test('lights the passage that is read on a page with two', async () => {
  const [first] = namedDocument.passages;
  expect.assert(first != null);
  const second = { ...first, box: [100, 700, 900, 900] } as const;
  setFamily({ ...sceneFamily, documents: [{ ...namedDocument, passages: [first, second] }] });
  await openPage();
  await passTime(1000);
  lines().at(-1)?.fire('click');
  await passTime(500);
  expect(drawings('roundRect')).toContainEqual([100, 700, 800, 200, expect.any(Number)]);
});

test('turns the sheets by hand', async () => {
  await openPage();
  expect(pageElement('document-sheets').hidden).toBe(true);
  await passTime(1000);
  expect(pageElement('document-sheets').hidden).toBe(false);
  expect(pageElement('document-sheet-place').textContent).toBe(sheetPlaceText(1, 2));
  pageElement('document-previous-sheet').fire('click');
  pageElement('document-next-sheet').fire('click');
  await passTime(100);
  expect(pageElement('document').classList.contains('finished')).toBe(true);
  expect(pageElement('document-sheet-place').textContent).toBe(sheetPlaceText(2, 2));
  expect(lastDrawing('drawImage')?.[SHEET_PLACE_INDEX]).toBe(SECOND_SHEET_START);
  await passTime(SLIDE_TIME);
  pageElement('document-previous-sheet').fire('click');
  await passTime(SLIDE_TIME);
  expect(pageElement('document-sheet-place').textContent).toBe(sheetPlaceText(1, 2));
  expect(lastDrawing('drawImage')?.[SHEET_PLACE_INDEX]).toBe(0);
});

test('slides the sheets in the direction of the button and turns back halfway', async () => {
  await openPage();
  await passTime(1000);
  pageElement('document-next-sheet').fire('click');
  const forward = await slideEdges(3);
  expect(forward).toStrictEqual(forward.toSorted((one, other) => other - one));
  pageElement('document-previous-sheet').fire('click');
  const [firstEdge = 0, ...backward] = await slideEdges(3);
  const step = Math.abs(firstEdge - Number(forward.at(-1)));
  expect(step).toBeLessThan(WIDTH_IN_PIXELS / 4);
  expect(backward.at(-1)).toBeGreaterThan(firstEdge);
  await passTime(SLIDE_TIME);
  const { calls } = pageCanvas('document');
  calls.length = 0;
  await passTime(100);
  expect(calls).toHaveLength(0);
});

test('goes on from what is on the screen when a third sheet is chosen in the middle', async () => {
  const [first, second] = namedDocument.sheets;
  expect.assert(first != null);
  expect.assert(second != null);
  const sheets = [first, second, { ...second, offset: SECOND_SHEET_START * 2 }];
  setFamily({ ...sceneFamily, documents: [{ ...namedDocument, sheets }] });
  await openPage();
  await passTime(1000);
  pageElement('document-next-sheet').fire('click');
  await passTime(FRAME_TIME * 3);
  pageCanvas('document').calls.length = 0;
  pageElement('document-next-sheet').fire('click');
  await passTime(FRAME_TIME);
  expect(drawings('drawImage').some(([picture]) => picture instanceof FakeCanvas)).toBe(true);
  await passTime(SLIDE_TIME);
  expect(pageElement('document-sheet-place').textContent).toBe(sheetPlaceText(3, 3));
});

test('changes the sheet at once for whoever asks for less motion', async () => {
  await openPage({ isMotionReduced: true });
  await passTime(1000);
  pageElement('document-next-sheet').fire('click');
  await expect(slideEdges(3)).resolves.toStrictEqual([]);
  expect(lastDrawing('drawImage')?.[SHEET_PLACE_INDEX]).toBe(SECOND_SHEET_START);
});

test('hides the buttons that turn a single sheet', async () => {
  const sheets = namedDocument.sheets.slice(0, 1);
  setFamily({ ...sceneFamily, documents: [{ ...namedDocument, passages: [], sheets }] });
  await openPage();
  await passTime(1000);
  expect(pageElement('document-sheets').hidden).toBe(true);
});

test('ignores a document that does not exist', async () => {
  await openPage();
  pageElement('document-close').fire('click');
  await passTime(500);
  pageAction('openDocument')('nothing');
  await passTime(100);
  pageCanvas('document').fire('wheel', { clientX: 1, clientY: 1, deltaY: 1 });
  expect(pageElement('document').hidden).toBe(true);
});
