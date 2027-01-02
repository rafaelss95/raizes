import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import { registerPageActions } from '#source/client/app/page-actions';
import { ViewId, viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { sheetPlaceText } from '#source/client/texts/documents-texts';
import { FakeImage } from '#tests/client/scenes/fakes/fake-image';
import {
  linesWith,
  openReader,
  passTime,
  pressPart,
  reader,
  resizeCanvas,
  showReaderPage,
} from '#tests/client/scenes/fakes/reader-page';
import { sampleDocument } from '#tests/support/scene-family';

const openPerson = vi.fn<(id: string) => void>();
const selectPerson = vi.fn<(id: string) => void>();
const SECOND_SHEET_START = 1000;
const SHEET_PLACE_INDEX = 5;
const FINGER_START = 500;
const FRAME_TIME = 32;
const SLIDE_TIME = 600;
const WIDTH_IN_PIXELS = 1000;
const names = [{ end: 500, personId: 'grandfather', start: 100 }];
const namedDocument: FamilyDocument = {
  ...sampleDocument,
  passages: sampleDocument.passages.map((passage, index) => ({
    ...passage,
    lines: passage.lines.map((line) => (index === 0 ? { ...line, names } : line)),
  })),
  sheets: sampleDocument.sheets.map((sheet) => ({ ...sheet, spine: 500 })),
};

function drag(steps: ReadonlyArray<number>): void {
  const { canvas } = reader;
  fireEvent.pointerDown(canvas, { clientX: FINGER_START, clientY: 300, pointerId: 1 });
  for (const clientX of steps) {
    fireEvent.pointerMove(canvas, { clientX, clientY: 300, pointerId: 1 });
  }
  fireEvent.pointerUp(canvas, { pointerId: 1 });
}

function drawings(name: string): ReadonlyArray<ReadonlyArray<unknown>> {
  return reader.calls.flatMap((call) => (call.name === name ? [call.values] : []));
}

function lastDrawing(name: string): ReadonlyArray<unknown> | undefined {
  return drawings(name).at(-1);
}

async function pressLastLine(): Promise<void> {
  const last = reader.lines.at(-1);
  expect.assert(last != null);
  fireEvent.click(last);
  await passTime(500);
}

async function slideEdges(frameCount: number): Promise<ReadonlyArray<number>> {
  reader.calls.length = 0;
  await passTime(FRAME_TIME * frameCount);
  return reader.calls.flatMap(({ name, values: [left, , width] }) =>
    name === 'rect' && left === 0 ? [Number(width)] : [],
  );
}

function tap(clientX: number, clientY: number): void {
  fireEvent.pointerDown(reader.canvas, { clientX, clientY, pointerId: 1 });
  fireEvent.pointerUp(reader.canvas, { clientX, clientY, pointerId: 1 });
}

function tapDown(clientX: number): void {
  const { clientHeight } = reader.canvas;
  for (
    let clientY = 0;
    clientY < clientHeight && openPerson.mock.calls.length === 0;
    clientY += 5
  ) {
    tap(clientX, clientY);
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  registerPageActions({ openPerson, selectPerson });
  setViewer(null);
  viewState.rootId = 'child';
  viewState.view = ViewId.CANOPY;
});

test.each([
  { selectionCount: 1, view: ViewId.GENERATIONS },
  { selectionCount: 0, view: ViewId.LINES },
])('opens a person from the page in the $view view', async ({ selectionCount, view }) => {
  viewState.view = view;
  showReaderPage({ isMotionReduced: true, width: 390 });
  await openReader(namedDocument);
  await passTime(1000);
  fireEvent.wheel(reader.canvas, { clientX: 195, clientY: 300, deltaY: 120 });
  await passTime(100);
  tap(5, 5);
  expect(openPerson).not.toHaveBeenCalled();
  tapDown(100);
  expect(openPerson).toHaveBeenCalledExactlyOnceWith('grandfather');
  expect(selectPerson).toHaveBeenCalledTimes(selectionCount);
});

test('skips the reading with a tap', async () => {
  showReaderPage();
  await openReader(namedDocument);
  await passTime(1000);
  tap(5, 5);
  await passTime(1000);
  expect(reader.isFinished).toBe(true);
});

test('measures the page again after a change of size', async () => {
  showReaderPage({ isMotionReduced: true });
  await openReader(namedDocument);
  await passTime(1000);
  reader.calls.length = 0;
  resizeCanvas(500);
  await passTime(100);
  expect(reader.canvas.width).toBe(1000);
  expect(reader.calls.length).toBeGreaterThan(0);
});

test('reads the first sheet while the second is on its way', async () => {
  const second = Promise.withResolvers<void>();
  vi.spyOn(FakeImage.prototype, 'decode')
    .mockResolvedValueOnce()
    .mockReturnValueOnce(second.promise);
  showReaderPage();
  await openReader(namedDocument);
  await passTime(1000);
  expect(lastDrawing('drawImage')?.[SHEET_PLACE_INDEX]).toBe(0);
  pressPart('next-sheet');
  await passTime(1000);
  expect(lastDrawing('drawImage')?.[SHEET_PLACE_INDEX]).toBe(0);
  second.resolve();
  await passTime(100);
  expect(lastDrawing('drawImage')?.[SHEET_PLACE_INDEX]).toBe(SECOND_SHEET_START);
});

test('adds up the moves made before the next frame', async () => {
  showReaderPage({ isMotionReduced: true });
  await openReader(namedDocument);
  await passTime(1000);
  drag([FINGER_START - 40]);
  await passTime(100);
  const firstDrawings = lastDrawing('translate');
  drag([FINGER_START + 40]);
  await passTime(100);
  expect(lastDrawing('translate')).not.toStrictEqual(firstDrawings);
  drag([FINGER_START - 20, FINGER_START - 40]);
  await passTime(100);
  expect(lastDrawing('translate')).toStrictEqual(firstDrawings);
});

test('keeps the page on the screen when a finger moves it', async () => {
  showReaderPage();
  await openReader(namedDocument);
  await passTime(1000);
  await pressLastLine();
  drag([FINGER_START - 10]);
  await passTime(100);
  expect(reader.isFinished).toBe(true);
  expect(lastDrawing('drawImage')?.[SHEET_PLACE_INDEX]).toBe(SECOND_SHEET_START);
  await pressLastLine();
  expect(reader.isFinished).toBe(true);
  pressPart('go-on');
  await passTime(1000);
  expect(lastDrawing('drawImage')?.[SHEET_PLACE_INDEX]).toBe(0);
});

test('finds a name in every passage of the page', async () => {
  const [passage] = namedDocument.passages;
  expect.assert(passage != null);
  showReaderPage({ isMotionReduced: true });
  await openReader({ ...namedDocument, passages: [{ ...passage, lines: [] }, passage] });
  await passTime(1000);
  tapDown(300);
  expect(openPerson).toHaveBeenCalledExactlyOnceWith('grandfather');
});

test('lights the passage that is read on a page with two', async () => {
  const [first] = namedDocument.passages;
  expect.assert(first != null);
  const second = { ...first, box: [100, 700, 900, 900] } as const;
  showReaderPage();
  await openReader({ ...namedDocument, passages: [first, second] });
  await passTime(1000);
  await pressLastLine();
  expect(drawings('roundRect')).toContainEqual([100, 700, 800, 200, expect.any(Number)]);
});

test('turns the sheets by hand', async () => {
  const decoded = Promise.withResolvers<void>();
  showReaderPage();
  vi.spyOn(FakeImage.prototype, 'decode').mockReturnValueOnce(decoded.promise);
  await openReader(namedDocument);
  expect(screen.queryByTestId('sheet-turns')).not.toBeInTheDocument();
  decoded.resolve();
  await passTime(1500);
  expect(reader.sheetPlace).toBe(sheetPlaceText(1, 2));
  expect(screen.getByTestId('previous-sheet')).toBeDisabled();
  pressPart('next-sheet');
  await passTime(100);
  expect(reader.isFinished).toBe(true);
  expect(reader.sheetPlace).toBe(sheetPlaceText(2, 2));
  expect(lastDrawing('drawImage')?.[SHEET_PLACE_INDEX]).toBe(SECOND_SHEET_START);
  await passTime(SLIDE_TIME);
  pressPart('previous-sheet');
  await passTime(SLIDE_TIME);
  expect(reader.sheetPlace).toBe(sheetPlaceText(1, 2));
  expect(lastDrawing('drawImage')?.[SHEET_PLACE_INDEX]).toBe(0);
});

test('slides the sheets in the direction of the button and turns back halfway', async () => {
  showReaderPage();
  await openReader(namedDocument);
  await passTime(1000);
  pressPart('next-sheet');
  const forwardEdges = await slideEdges(3);
  expect(forwardEdges).toStrictEqual(forwardEdges.toSorted((one, other) => other - one));
  pressPart('previous-sheet');
  const [firstEdge = 0, ...backwardEdges] = await slideEdges(3);
  const step = Math.abs(firstEdge - Number(forwardEdges.at(-1)));
  expect(step).toBeLessThan(WIDTH_IN_PIXELS / 4);
  expect(backwardEdges.at(-1)).toBeGreaterThan(firstEdge);
  await passTime(SLIDE_TIME);
  reader.calls.length = 0;
  await passTime(100);
  expect(reader.calls).toHaveLength(0);
});

test('goes on from what is on the screen when a third sheet is chosen in the middle', async () => {
  const [first, second] = namedDocument.sheets;
  expect.assert(first != null);
  expect.assert(second != null);
  const sheets = [first, second, { ...second, offset: SECOND_SHEET_START * 2 }];
  showReaderPage();
  await openReader({ ...namedDocument, sheets });
  await passTime(1000);
  pressPart('next-sheet');
  await passTime(FRAME_TIME * 3);
  reader.calls.length = 0;
  pressPart('next-sheet');
  await passTime(FRAME_TIME);
  const pictures = drawings('drawImage').map(([picture]) => picture);
  expect(pictures).toContainEqual(expect.any(HTMLCanvasElement));
  await passTime(SLIDE_TIME);
  expect(reader.sheetPlace).toBe(sheetPlaceText(3, 3));
});

test('changes the sheet at once for whoever asks for less motion', async () => {
  showReaderPage({ isMotionReduced: true });
  await openReader(namedDocument);
  await passTime(1000);
  pressPart('next-sheet');
  await expect(slideEdges(3)).resolves.toStrictEqual([]);
  expect(lastDrawing('drawImage')?.[SHEET_PLACE_INDEX]).toBe(SECOND_SHEET_START);
});

test('hides the buttons that turn a single sheet', async () => {
  const sheets = sampleDocument.sheets.slice(0, 1);
  showReaderPage();
  await openReader({ ...sampleDocument, passages: [], sheets });
  await passTime(1000);
  expect(screen.queryByTestId('sheet-turns')).not.toBeInTheDocument();
});

test('enlarges the page under the mouse and points to its line', async () => {
  showReaderPage({ isMotionReduced: true });
  await openReader(sampleDocument);
  await passTime(1000);
  const { canvas } = reader;
  reader.calls.length = 0;
  const pointed = new Set<number>();
  for (let clientY = 0; clientY < canvas.clientHeight; clientY += 5) {
    fireEvent.pointerMove(canvas, { buttons: 0, clientX: 500, clientY, pointerType: 'mouse' });
    for (const line of linesWith('pointed')) {
      pointed.add(line);
    }
  }
  await passTime(100);
  expect([...pointed]).toStrictEqual(expect.arrayContaining([0, 1]));
  expect(drawings('clip').length).toBeGreaterThan(0);
  fireEvent.pointerLeave(canvas);
  expect(linesWith('pointed')).toHaveLength(0);
  await passTime(100);
  reader.calls.length = 0;
  const place = { clientX: 500, clientY: 300 };
  fireEvent.pointerMove(canvas, { ...place, buttons: 0, pointerType: 'touch' });
  fireEvent.pointerMove(canvas, { ...place, buttons: 1, pointerType: 'mouse' });
  await passTime(100);
  expect(drawings('clip')).toHaveLength(0);
});
