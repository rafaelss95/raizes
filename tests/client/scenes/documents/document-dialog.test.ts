import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import type { FakePageLook } from '#tests/client/scenes/fakes/fake-page';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ViewId, viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { startDocuments } from '#source/client/scenes/documents/document-dialog';
import { documentTexts } from '#source/client/texts/documents-texts';
import {
  pageCanvas,
  pageElement,
  passTime,
  pressKey,
  showFakePage,
} from '#tests/client/scenes/fakes/fake-page';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const openPerson = vi.fn<(id: string) => void>();
const selectPerson = vi.fn<(id: string) => void>();
const namedDocument = structuredClone(sampleDocument);

function nameLines(): void {
  const names = [{ end: 500, personId: 'grandfather', start: 100 }];
  const [passage] = namedDocument.passages;
  for (const line of passage?.lines ?? []) {
    Object.assign(line, { names });
  }
  for (const sheet of namedDocument.sheets) {
    Object.assign(sheet, { spine: 500 });
  }
}

async function openPage(options: FakePageLook = {}): Promise<void> {
  showFakePage(options);
  registerPageActions({ openPerson, selectPerson });
  startDocuments();
  pageAction('openDocument')('book');
  await passTime(1);
}

function lines(): ReadonlyArray<FakeElement> {
  return pageElement('document-text').querySelectorAll('.old-line');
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

test('jumps to a line and skips the rest', async () => {
  await openPage();
  await passTime(1000);
  const [first, second, last] = lines();
  second?.fire('click');
  await passTime(1500);
  expect(first?.classList.contains('line-read')).toBe(true);
  pageElement('document-skip').fire('click');
  await passTime(1000);
  expect(pageElement('document').classList.contains('finished')).toBe(true);
  const { calls } = pageCanvas('document');
  calls.length = 0;
  first?.fire('click');
  await passTime(1000);
  expect(calls.length).toBeGreaterThan(0);
  last?.fire('click');
  await passTime(1000);
  expect(pageElement('document').classList.contains('finished')).toBe(false);
});

test('opens a person from the text', async () => {
  await openPage();
  pageElement('document-text').fire('click');
  pageElement('document-original').querySelector('[data-person]')?.fire('click');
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
  expect(pageElement('document-title').children).toHaveLength(1);
  pageElement('document-skip').fire('click');
  expect(pageElement('document-status').textContent).toBe(documentTexts.opening);
  pressKey('Escape');
  await passTime(500);
  expect(pageElement('document').hidden).toBe(true);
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

test('opens a document from the list and from the panel', async () => {
  await openPage();
  pressKey('Escape');
  await passTime(500);
  pageAction('openDocumentList')();
  const list = pageElement('documents-modal');
  expect(list.hidden).toBe(false);
  list.fire('click');
  expect(list.hidden).toBe(false);
  list.querySelector('[data-document]')?.fire('click');
  await passTime(100);
  expect(list.hidden).toBe(true);
  expect(pageElement('document').hidden).toBe(false);
  pressKey('Escape');
  await passTime(500);
  const panel = pageElement('person-panel');
  panel.innerHTML = '<button data-document="book">';
  panel.querySelector('[data-document]')?.fire('click');
  await passTime(100);
  expect(pageElement('document').hidden).toBe(false);
});
