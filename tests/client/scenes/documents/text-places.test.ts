import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import type { FakePageLook, SelectedRange } from '#tests/client/scenes/fakes/fake-page';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { setViewer } from '#source/client/app/viewer';
import { TextPart } from '#source/client/family/document-text';
import { setFamily } from '#source/client/family/family-store';
import { startDocuments } from '#source/client/scenes/documents/document-window';
import { documentTexts, sheetPlaceText } from '#source/client/texts/documents-texts';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import {
  fakePage,
  firePage,
  pageCanvas,
  pageElement,
  pageElementLike,
  pageElementsLike,
  passTime,
  pressKey,
  showFakePage,
} from '#tests/client/scenes/fakes/fake-page';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const ARRIVAL_TIME = 2500;
const SELECTION_TIME = 400;
const linkedDocument: FamilyDocument = {
  ...sampleDocument,
  modernText: 'Gil was here. Nobody else.',
  summaryLinks: [{ firstLine: 0, lastLine: 0, passage: 1, text: 'Gil was here.' }],
  todayText: {
    isPartial: true,
    sentences: [
      { places: [{ firstLine: 0, lastLine: 1, passage: 0 }], text: 'First and second.' },
      { places: [{ firstLine: 0, lastLine: 0, passage: 1 }], text: 'Vicar Sample.' },
    ],
    terms: [{ meaning: 'a priest', term: 'Vigario' }],
  },
};

function countOf(name: string): number {
  return pageCanvas('document').calls.filter((call) => call.name === name).length;
}

function ends(): boolean {
  return pageElement('document').classList.contains('finished');
}

function markedTexts(): ReadonlyArray<string | undefined> {
  return placed().flatMap(({ classList, dataset }) =>
    classList.contains('marked') ? [dataset.places] : [],
  );
}

async function openPage(shown: FamilyDocument, options: FakePageLook = {}): Promise<void> {
  setFamily({ ...sceneFamily, documents: [shown] });
  showFakePage(options);
  startDocuments();
  pageAction('openDocument')('book');
  await passTime(1000);
}

function placed(): ReadonlyArray<FakeElement> {
  return pageElementsLike({ data: { places: anyValue }, inside: 'document-text' });
}

function tab(part: TextPart): FakeElement {
  return pageElementLike({ data: { textTab: part }, inside: 'text-tabs' });
}

beforeEach(() => {
  setViewer(null);
  registerPageActions({ openPerson: vi.fn<(id: string) => void>() });
});

afterEach(async () => {
  pressKey('Escape');
  await passTime(500);
});

test.each([{ isMotionReduced: false }, { isMotionReduced: true }])(
  'circles the chosen line on the page and keeps the text in place',
  async (look) => {
    await openPage(sampleDocument, look);
    const [, second] = placed();
    second?.fire('click');
    await passTime(ARRIVAL_TIME);
    expect(ends()).toBe(true);
    expect(markedTexts()).toStrictEqual(['0.1.1']);
    expect(countOf('setLineDash')).toBeGreaterThan(0);
    pageElement('document-skip').fire('click');
    await passTime(100);
    expect(markedTexts()).toHaveLength(0);
  },
);

test('turns to the sheet of the sentence that was chosen in the summary', async () => {
  await openPage(linkedDocument);
  const [linked, ...others] = pageElementsLike({
    data: { places: anyValue },
    inside: 'document-modern',
  });
  expect(others).toHaveLength(0);
  linked?.fire('click');
  await passTime(ARRIVAL_TIME);
  expect(pageElement('document-sheet-place').textContent).toBe(sheetPlaceText(2, 2));
});

test('shows every line of a selection, and a tap on it changes nothing', async () => {
  await openPage(sampleDocument);
  const [first, second, third] = placed();
  expect.assert(first != null);
  fakePage.selection = {
    anchorNode: first,
    getRangeAt: (): SelectedRange => ({ intersectsNode: (element): boolean => element !== third }),
    isCollapsed: false,
  };
  firePage('selectionchange');
  firePage('selectionchange');
  await passTime(SELECTION_TIME);
  expect(markedTexts()).toStrictEqual(['0.0.0', '0.1.1']);
  second?.fire('click');
  expect(markedTexts()).toHaveLength(2);
  Object.assign(fakePage.selection, { isCollapsed: true });
  firePage('selectionchange');
  await passTime(SELECTION_TIME);
  expect(markedTexts()).toHaveLength(2);
});

test('offers the text of the time and the text of today', async () => {
  await openPage(linkedDocument);
  expect(pageElement('text-tabs').hidden).toBe(false);
  expect(pageElement('partial-note').hidden).toBe(false);
  expect(pageElement('document-today').hidden).toBe(true);
  tab(TextPart.TODAY).fire('click');
  await passTime(1000);
  expect(ends()).toBe(true);
  expect(tab(TextPart.TODAY).getAttribute('aria-pressed')).toBe('true');
  expect(tab(TextPart.TRANSCRIPTION).getAttribute('aria-pressed')).toBe('false');
  expect(pageElement('document-original').hidden).toBe(true);
  const today = pageElement('document-today');
  expect(today.hidden).toBe(false);
  expect(today.textContent).toContain(documentTexts.oldWords);
  pageElementLike({ data: { places: '1.0.0' }, inside: 'document-today' }).fire('click');
  await passTime(ARRIVAL_TIME);
  expect(pageElement('document-sheet-place').textContent).toBe(sheetPlaceText(2, 2));
});

test('has one text and nothing to read again without a marked passage', async () => {
  await openPage({ ...sampleDocument, passages: [] });
  expect(pageElement('text-tabs').hidden).toBe(true);
  expect(pageElement('text-heading').hidden).toBe(true);
  expect(pageElement('document-skip').hidden).toBe(true);
});

test('starts at the passage of the person whose sheet opened the document', async () => {
  const [first, second] = sampleDocument.passages;
  expect.assert(first != null);
  expect.assert(second != null);
  const lines = second.lines.map((line) => ({ ...line, text: 'Second [Rosa|grandmother]' }));
  await openPage({ ...sampleDocument, passages: [first, { ...second, lines, sheet: 0 }] });
  pageAction('openDocument')('book', { personId: 'grandmother' });
  const read = new Set<number>();
  for (let step = 0; step < 30; step += 1) {
    await passTime(200);
    read.add(placed().findIndex(({ classList }) => classList.contains('reading')));
  }
  expect(read).toContain(2);
  expect(read).not.toContain(0);
});

test('enlarges the page under the mouse and points to its line', async () => {
  await openPage(sampleDocument, { isMotionReduced: true });
  const canvas = pageCanvas('document');
  canvas.calls.length = 0;
  const pointed = new Set<number>();
  for (let offsetY = 0; offsetY < canvas.clientHeight; offsetY += 5) {
    canvas.fire('pointermove', { buttons: 0, offsetX: 500, offsetY, pointerType: 'mouse' });
    pointed.add(placed().findIndex(({ classList }) => classList.contains('pointed')));
  }
  await passTime(100);
  expect([...pointed]).toStrictEqual(expect.arrayContaining([0, 1]));
  expect(countOf('clip')).toBeGreaterThan(0);
  canvas.fire('pointerleave');
  expect(placed().some(({ classList }) => classList.contains('pointed'))).toBe(false);
  await passTime(100);
  canvas.calls.length = 0;
  canvas.fire('pointermove', { buttons: 0, offsetX: 500, offsetY: 300, pointerType: 'touch' });
  canvas.fire('pointermove', { buttons: 1, offsetX: 500, offsetY: 300, pointerType: 'mouse' });
  await passTime(100);
  expect(countOf('clip')).toBe(0);
});
