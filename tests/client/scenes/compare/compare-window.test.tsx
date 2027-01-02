import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { setFamily } from '#source/client/family/family-store';
import { startCompare } from '#source/client/scenes/compare/compare-window';
import { PictureState } from '#source/client/scenes/documents/picture-state';
import {
  changeDocumentText,
  compareTexts,
  pictureOfText,
} from '#source/client/texts/compare-texts';
import { sheetPlaceText } from '#source/client/texts/documents-texts';
import { passTime, recordedCalls, showReaderPage } from '#tests/client/scenes/fakes/reader-page';
import { settledAtOnce } from '#tests/client/windows/screen-page';
import { agedPerson, recordedDocument, recordedFamily } from '#tests/support/recorded-family';
import { sampleDocument } from '#tests/support/scene-family';

const CANVAS_WIDTH_IN_PIXELS = 400;
const FLIGHT_TIME = 600;
const SHORT_TIME = 50;
const LINE_STEP_IN_PIXELS = 20;
const HALF = 0.5;
const SHEET_COUNT = 2;
const SIDE_COUNT = 2;
const young = {
  ...recordedDocument('young', { lines: ['Elisa com 29 anos', 'filha de Gil'] }),
  sheets: sampleDocument.sheets,
};
const old = recordedDocument('old', {
  cited: [agedPerson({ age: '70 anos' })],
  lines: ['No dia 18', 'Elisa com 70 anos'],
});
const silent = recordedDocument('silent', { cited: [] });
const broken = {
  ...sampleDocument,
  id: 'broken',
  sheets: sampleDocument.sheets.map((sheet) => ({ ...sheet, file: 'broken.webp' })),
};

async function compare(...ids: ReadonlyArray<string>): Promise<void> {
  settledAtOnce(() => pageAction('openCompare')(ids.join(VALUE_SEPARATOR)));
  await passTime(SHORT_TIME);
}

function lastScale(side: number): number {
  const canvas = partsOf('compare-canvas', side);
  expect.assert(canvas instanceof HTMLCanvasElement);
  const scale = recordedCalls(canvas).findLast(({ name }) => name === 'scale');
  return Number(scale?.text);
}

function markedText(side: number): ReadonlyArray<string> {
  return within(partsOf('compare-text', side))
    .queryAllByTestId('compare-line')
    .flatMap(({ dataset, textContent }) => (dataset.marked === 'true' ? [textContent] : []));
}

function partsOf(part: string, side: number): HTMLElement {
  const found = screen.getAllByTestId(part).at(side);
  expect.assert(found != null);
  return found;
}

function pictureNames(): ReadonlyArray<string | null> {
  return screen.getAllByRole('img').map((picture) => picture.getAttribute('aria-label'));
}

function pickerCards(): ReadonlyArray<HTMLElement> {
  return within(screen.getByTestId('compare-picker')).queryAllByTestId('document');
}

async function pickCard(title: string): Promise<void> {
  const picker = within(screen.getByTestId('compare-picker'));
  fireEvent.click(picker.getByRole('button', { name: new RegExp(title, 'u') }));
  await passTime(SHORT_TIME);
}

async function press(part: string, side = 0): Promise<void> {
  fireEvent.click(partsOf(part, side));
  await passTime(FLIGHT_TIME);
}

async function pressLine(text: string): Promise<void> {
  fireEvent.click(screen.getByText(text));
  await passTime(FLIGHT_TIME);
}

function tapAt(canvas: HTMLElement, clientX: number, clientY: number): void {
  fireEvent.pointerDown(canvas, { clientX, clientY, pointerId: 1 });
  fireEvent.pointerUp(canvas, { pointerId: 1 });
}

beforeEach(() => {
  showReaderPage({ width: CANVAS_WIDTH_IN_PIXELS });
  setFamily(recordedFamily([sampleDocument, young, old, silent, broken]));
  settledAtOnce(startCompare);
});

test('marks in each document the line that disagrees', async () => {
  await compare('young', 'old');
  expect(markedText(0)).toStrictEqual(['Elisa com 29 anos']);
  expect(markedText(1)).toStrictEqual(['Elisa com 70 anos']);
  expect(screen.getAllByTestId('compare-says')).toHaveLength(SIDE_COUNT);
  const topic = within(screen.getByTestId('compare-topics')).getByRole('button');
  expect(topic).toHaveAttribute('aria-pressed', 'true');
  await pressLine('No dia 18');
  expect(markedText(1)).toStrictEqual(['No dia 18']);
  fireEvent.click(topic);
  expect(markedText(1)).toStrictEqual(['Elisa com 70 anos']);
});

test('has no topic when one of the documents is silent', async () => {
  await compare('young', 'silent');
  expect(screen.queryByTestId('compare-topics')).not.toBeInTheDocument();
  expect(partsOf('compare-text', 1)).toHaveTextContent(compareTexts.withoutTranscription);
});

test('names each picture for a screen reader, also after the change of a document', async () => {
  await compare('young', 'silent');
  expect(pictureNames()).toStrictEqual([pictureOfText(young.title), pictureOfText(silent.title)]);
  await press('compare-choice', 1);
  await pickCard(old.title);
  expect(pictureNames()).toStrictEqual([pictureOfText(young.title), pictureOfText(old.title)]);
});

test('asks for the document that is missing', async () => {
  await compare('book', 'unknown');
  expect(openWindows().get(WindowName.COMPARE)).toBe('book');
  expect(partsOf('compare-canvas', 0)).toHaveAccessibleName(pictureOfText(sampleDocument.title));
  expect(partsOf('compare-side', 0)).toHaveAttribute('data-picture', PictureState.READY);
  expect(partsOf('compare-side', 1)).toHaveAttribute('data-picture', PictureState.WAITING);
  expect(partsOf('compare-status', 1)).toHaveTextContent(compareTexts.chooseHint);
});

test('turns the sheets of one side', async () => {
  await compare('book');
  const place = screen.getByTestId('compare-place');
  expect(place).toHaveTextContent(sheetPlaceText(1, SHEET_COUNT));
  expect(screen.getByTestId('previous-sheet')).toBeDisabled();
  await press('next-sheet');
  expect(place).toHaveTextContent(sheetPlaceText(SHEET_COUNT, SHEET_COUNT));
  expect(screen.getByTestId('next-sheet')).toBeDisabled();
  await press('previous-sheet');
  expect(place).toHaveTextContent(sheetPlaceText(1, SHEET_COUNT));
});

test('goes to the sheet of the line that was touched', async () => {
  await compare('book');
  await pressLine('Vigario Sample');
  expect(screen.getByTestId('compare-place')).toHaveTextContent(
    sheetPlaceText(SHEET_COUNT, SHEET_COUNT),
  );
  expect(markedText(0)).toStrictEqual(['Vigario Sample']);
  await pressLine('Second line');
  expect(screen.getByTestId('compare-place')).toHaveTextContent(sheetPlaceText(1, SHEET_COUNT));
  expect(markedText(0)).toStrictEqual(['Second line']);
});

test('marks the line that was touched in the picture', async () => {
  await compare('young', 'silent');
  await pressLine('Elisa com 29 anos');
  const canvas = partsOf('compare-canvas', 0);
  const middle = { x: CANVAS_WIDTH_IN_PIXELS * HALF, y: 300 };
  tapAt(canvas, middle.x, middle.y + LINE_STEP_IN_PIXELS * lastScale(0));
  await passTime(FLIGHT_TIME);
  expect(markedText(0)).toStrictEqual(['filha de Gil']);
  tapAt(canvas, 1, 1);
  await passTime(FLIGHT_TIME);
  expect(markedText(0)).toStrictEqual(['filha de Gil']);
});

test('comes closer and goes back', async () => {
  await compare('book');
  const start = lastScale(0);
  await press('closer');
  const close = lastScale(0);
  expect(close).toBeGreaterThan(start);
  await press('farther');
  expect(lastScale(0)).toBeLessThan(close);
});

test('tries again when the picture does not open', async () => {
  await compare('broken');
  const side = partsOf('compare-side', 0);
  expect(side).toHaveAttribute('data-picture', PictureState.BROKEN);
  expect(partsOf('compare-status', 0)).toHaveTextContent(compareTexts.failure);
  fireEvent.click(partsOf('compare-wait', 0));
  expect(side).toHaveAttribute('data-picture', PictureState.LOADING);
  await passTime(SHORT_TIME);
  expect(side).toHaveAttribute('data-picture', PictureState.BROKEN);
});

test('chooses the other document by its name and keeps the focus on its side', async () => {
  await compare('young');
  const wholePage = lastScale(0);
  await press('compare-wait', 1);
  const search = screen.getByRole('searchbox');
  fireEvent.change(search, { target: { value: 'zzz' } });
  expect(screen.getByTestId('compare-nothing')).toHaveTextContent(compareTexts.nothingFound);
  fireEvent.change(search, { target: { value: 'paper old' } });
  expect(screen.queryByTestId('compare-nothing')).not.toBeInTheDocument();
  expect(pickerCards()).toHaveLength(1);
  await pickCard(old.title);
  expect(screen.queryByTestId('compare-picker')).not.toBeInTheDocument();
  expect(markedText(1)).toStrictEqual(['Elisa com 70 anos']);
  expect(screen.getByRole('button', { name: changeDocumentText(old.title) })).toHaveFocus();
  expect(openWindows().get(WindowName.COMPARE)).toBe(['young', 'old'].join(VALUE_SEPARATOR));
  await passTime(FLIGHT_TIME);
  expect(lastScale(0)).toBeGreaterThan(wholePage);
});

test('changes the first document and keeps the second', async () => {
  await compare('silent', 'old');
  await press('compare-choice');
  await pickCard(young.title);
  expect(markedText(0)).toStrictEqual(['Elisa com 29 anos']);
  expect(markedText(1)).toStrictEqual(['Elisa com 70 anos']);
});

test('leaves the list without choosing and then the window', async () => {
  await compare('young');
  await press('compare-choice', 1);
  await press('picker-back');
  expect(screen.queryByTestId('compare-picker')).not.toBeInTheDocument();
  expect(partsOf('compare-choice', 1)).toHaveFocus();
  await press('compare-choice', 1);
  fireEvent.keyDown(document.body, { key: 'Escape' });
  expect(screen.queryByTestId('compare-picker')).not.toBeInTheDocument();
  expect(openWindows().has(WindowName.COMPARE)).toBe(true);
  fireEvent.keyDown(document.body, { key: 'Escape' });
  expect(openWindows().has(WindowName.COMPARE)).toBe(false);
});

test('shows the text and closes', async () => {
  await compare('young', 'old');
  const comparison = screen.getByRole('dialog', { name: compareTexts.title });
  expect(comparison).toHaveAttribute('data-view', 'picture');
  fireEvent.click(screen.getByRole('button', { name: compareTexts.text }));
  expect(comparison).toHaveAttribute('data-view', 'text');
  fireEvent.click(screen.getByRole('button', { name: compareTexts.close }));
  await passTime(SHORT_TIME);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('shows the other pair when the address changes', async () => {
  await compare('young', 'old');
  await press('compare-choice');
  await compare('silent', 'young');
  expect(screen.queryByTestId('compare-picker')).not.toBeInTheDocument();
  expect(partsOf('compare-canvas', 0)).toHaveAccessibleName(pictureOfText(silent.title));
});
