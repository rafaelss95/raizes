import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { pageAction } from '#source/client/app/page-actions';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { CompareView } from '#source/client/scenes/compare/compare-markup';
import { PictureState } from '#source/client/scenes/documents/picture-state';
import { compareTexts, pictureOfText } from '#source/client/texts/compare-texts';
import { sheetPlaceText } from '#source/client/texts/documents-texts';
import { MissingElementError } from '#source/errors/missing-element-error';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  markedControls,
  press,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { FakeImage } from '#tests/client/scenes/fakes/fake-image';
import { passTime } from '#tests/client/scenes/fakes/fake-page';
import { agedPerson, recordedDocument, recordedFamily } from '#tests/support/recorded-family';
import { sampleDocument } from '#tests/support/scene-family';

const CANVAS_WIDTH_IN_PIXELS = 400;
const FLIGHT_TIME = 600;
const SHORT_TIME = 50;
const comparison = { attributes: { 'aria-labelledby': 'compare-title' }, tag: 'dialog' };
const young = recordedDocument('young', { lines: ['Elisa com 29 anos', 'filha de Gil'] });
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
  pageAction('openCompare')(ids.join(VALUE_SEPARATOR));
  for (const side of [0, 1]) {
    sideCanvas(side).bounds = {
      bottom: 600,
      height: 600,
      left: 0,
      right: CANVAS_WIDTH_IN_PIXELS,
      top: 0,
      width: CANVAS_WIDTH_IN_PIXELS,
    };
    Object.assign(sideCanvas(side), { clientWidth: CANVAS_WIDTH_IN_PIXELS });
  }
  await passTime(SHORT_TIME);
}

function lastScale(side: number): number {
  const scale = sideCanvas(side).calls.findLast(({ name }) => name === 'scale');
  return Number(scale?.text);
}

function markedText(side: number): ReadonlyArray<string> {
  const look = { data: { lineNumber: anyValue }, inside: `compare-text-${String(side)}` };
  return markedControls('marked', look).map(({ textContent }) => textContent);
}

function sideCanvas(side: number): FakeCanvas {
  const canvas = controlOf(`compare-canvas-${String(side)}`);
  if (!(canvas instanceof FakeCanvas)) {
    throw new MissingElementError(canvas.tag);
  }
  return canvas;
}

function sidePicture(side: number): string | undefined {
  return controlOf(`compare-side-${String(side)}`).dataset.picture;
}

function tapAt(canvas: FakeElement, clientX: number, clientY: number): void {
  canvas.fire('pointerdown', { clientX, clientY, pointerId: 1 });
  canvas.fire('pointerup', { pointerId: 1 });
}

function topics(): ReadonlyArray<FakeElement> {
  return controlsLike({ data: { topic: anyValue } });
}

beforeEach(() => {
  openWholePage({ family: recordedFamily([sampleDocument, young, old, silent, broken]) });
  vi.stubGlobal('Image', FakeImage);
});

afterEach(() => {
  for (const button of controlsLike({ inside: comparison, part: 'close' })) {
    button.fire('click');
  }
});

test('marks in each document the line that disagrees', async () => {
  await compare('young', 'old');
  expect(markedText(0)).toStrictEqual(['Elisa com 29 anos']);
  expect(markedText(1)).toStrictEqual(['Elisa com 70 anos']);
  expect(controlOf('compare-says-0').hidden).toBe(false);
  expect(topics().map((topic) => topic.getAttribute('aria-pressed'))).toStrictEqual(['true']);
  press({ data: { topic: '0' } });
  expect(markedText(1)).toStrictEqual(['Elisa com 70 anos']);
});

test('has no topic when one of the documents is silent', async () => {
  await compare('young', 'silent');
  expect(controlOf('compare-topics').hidden).toBe(true);
  expect(controlOf('compare-text-1').textContent).toBe(compareTexts.withoutTranscription);
});

test('asks for the document that is missing', async () => {
  await compare('book', 'unknown');
  expect(controlOf('compare-canvas-0').getAttribute('aria-label')).toBe(
    pictureOfText(sampleDocument.title),
  );
  expect(sidePicture(0)).toBe(PictureState.READY);
  expect(sidePicture(1)).toBe(PictureState.WAITING);
  expect(controlOf('compare-status-1').textContent).toBe(compareTexts.chooseHint);
});

test('turns the sheets of one side', async () => {
  await compare('book');
  const place = controlOf('compare-place-0');
  expect(place.textContent).toBe(sheetPlaceText(1, 2));
  press({ data: { turn: '1' }, inside: 'compare-side-0' });
  await passTime(SHORT_TIME);
  expect(place.textContent).toBe(sheetPlaceText(2, 2));
  const next = { data: { turn: '1' }, inside: 'compare-side-0' };
  expect(Reflect.get(controlLike(next), 'disabled')).toBe(true);
});

test('goes to the sheet of the line that was touched', async () => {
  await compare('book');
  press({ data: { lineNumber: '2' } });
  await passTime(SHORT_TIME);
  expect(controlOf('compare-place-0').textContent).toBe(sheetPlaceText(2, 2));
  expect(markedText(0)).toStrictEqual(['Vigario Sample']);
  press({ data: { lineNumber: '0' } });
  press({ data: { lineNumber: '1' } });
  await passTime(FLIGHT_TIME);
  expect(markedText(0)).toStrictEqual(['Second line']);
});

test('marks the line that was touched in the picture', async () => {
  await compare('young', 'silent');
  const canvas = sideCanvas(0);
  press({ data: { lineNumber: '1' } });
  await passTime(FLIGHT_TIME);
  press({ data: { lineNumber: '0' } });
  await passTime(FLIGHT_TIME);
  tapAt(canvas, CANVAS_WIDTH_IN_PIXELS / 2, 300);
  await passTime(FLIGHT_TIME);
  expect(markedText(0)).toStrictEqual(['Elisa com 29 anos']);
  tapAt(canvas, 1, 599);
  expect(markedText(0)).toStrictEqual(['Elisa com 29 anos']);
});

test('comes closer and goes back', async () => {
  await compare('book');
  const start = lastScale(0);
  press({ data: { zoom: 'in' }, inside: 'compare-side-0' });
  await passTime(FLIGHT_TIME);
  const close = lastScale(0);
  expect(close).toBeGreaterThan(start);
  press({ data: { zoom: 'out' }, inside: 'compare-side-0' });
  await passTime(FLIGHT_TIME);
  expect(lastScale(0)).toBeLessThan(close);
  sideCanvas(0).fire('wheel', { clientX: 10, clientY: 10, deltaY: -100 });
  sideCanvas(0).fire('resize');
  await passTime(SHORT_TIME);
  expect(lastScale(0)).toBeCloseTo(start);
});

test('tries again when the picture does not open', async () => {
  await compare('broken');
  expect(sidePicture(0)).toBe(PictureState.BROKEN);
  expect(controlOf('compare-status-0').textContent).toBe(compareTexts.failure);
  controlOf('compare-wait-0').fire('click');
  expect(sidePicture(0)).toBe(PictureState.LOADING);
  await passTime(SHORT_TIME);
  expect(sidePicture(0)).toBe(PictureState.BROKEN);
});

test('chooses the other document by its name', async () => {
  await compare('young');
  controlOf('compare-wait-1').fire('click');
  const search = controlOf('compare-search');
  const cards = { data: { document: anyValue }, inside: 'compare-picker' };
  search.value = 'paper old';
  search.fire('input');
  const shown = controlsLike(cards).filter(({ hidden }) => !hidden);
  expect(shown.map(({ dataset }) => dataset.document)).toStrictEqual(['old']);
  search.value = 'zzz';
  search.fire('input');
  expect(controlOf('compare-nothing').hidden).toBe(false);
  press({ data: { document: 'old' }, inside: 'compare-picker' });
  await passTime(SHORT_TIME);
  expect(controlOf('compare-picker').hidden).toBe(true);
  expect(markedText(1)).toStrictEqual(['Elisa com 70 anos']);
});

test('changes the first document and keeps the second', async () => {
  await compare('silent', 'old');
  controlOf('compare-choice-0').fire('click');
  press({ data: { document: 'young' }, inside: 'compare-picker' });
  await passTime(SHORT_TIME);
  expect(markedText(0)).toStrictEqual(['Elisa com 29 anos']);
  expect(markedText(1)).toStrictEqual(['Elisa com 70 anos']);
});

test('leaves the list without choosing', async () => {
  await compare('young');
  controlOf('compare-choice-1').fire('click');
  press({ data: { pickerBack: anyValue } });
  expect(controlOf('compare-picker').hidden).toBe(true);
  controlOf('compare-choice-1').fire('click');
  const preventDefault = vi.fn<() => void>();
  controlLike(comparison).fire('cancel', { preventDefault });
  controlLike(comparison).fire('cancel', { preventDefault });
  expect(preventDefault).toHaveBeenCalledOnce();
});

test('shows the text and closes', async () => {
  await compare('young', 'old');
  press({ data: { showView: CompareView.TEXT } });
  expect(controlLike(comparison).dataset.view).toBe(CompareView.TEXT);
  press({ inside: comparison, part: 'close' });
  expect(controlsLike(comparison)).toHaveLength(0);
});
