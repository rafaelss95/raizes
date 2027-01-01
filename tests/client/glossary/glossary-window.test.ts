import { expect, test, vi } from 'vitest';
import type { WholePage } from '#tests/client/app/fakes/whole-page';
import { showWindow, WindowName } from '#source/client/app/open-windows';
import { viewState } from '#source/client/app/view-state';
import { glossaryTexts } from '#source/client/texts/glossary-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  markedControls,
  press,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { closingPresses } from '#tests/client/controls/fakes/dialog-presses';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { glossaryFamily } from '#tests/support/glossary-family';

const DOCUMENT_COUNT = 2;
const FRAME_IN_MILLISECONDS = 16;
const WORD_COUNT = 5;

function listedWords(): ReadonlyArray<string | undefined> {
  return controlsLike({ data: { entry: anyValue }, inside: 'glossary-body' }).map(
    ({ dataset }) => dataset.entry,
  );
}

function openGlossary(search = '?view=canopy&glossary'): WholePage {
  return openWholePage({ family: glossaryFamily(), search });
}

function searchWord(text: string): void {
  const field = controlOf('glossary-search');
  field.value = text;
  field.fire('input');
}

test('opens from the menu and searches a word', () => {
  const { history } = openWholePage({ family: glossaryFamily() });
  press({ data: { opens: 'glossary' }, inside: 'menu' });
  expect(history.address.search).toContain('glossary');
  expect(listedWords()).toHaveLength(WORD_COUNT);
  expect(controlOf('glossary-count').textContent).toBe(`${String(WORD_COUNT)} palavras`);
  searchWord('SUPPLIC');
  expect(listedWords()).toStrictEqual(['suplicante']);
  expect(controlOf('glossary-count').textContent).toBe('1 palavra');
  searchWord('nothing here');
  expect(controlOf('glossary-body').textContent).toContain(glossaryTexts.empty);
});

test('shows where a word is and hides it again', () => {
  openGlossary();
  const count = { data: { placesOf: 'alferes' }, inside: 'glossary-body' };
  expect(controlLike(count).textContent).toBe('2 documentos e 1 ficha');
  press(count);
  expect(controlLike(count).getAttribute('aria-expanded')).toBe('true');
  expect(controlsLike({ data: { document: anyValue }, inside: 'glossary-body' })).toHaveLength(
    DOCUMENT_COUNT,
  );
  press(count);
  expect(controlLike(count).getAttribute('aria-expanded')).toBe('false');
  expect(controlsLike({ data: { document: anyValue }, inside: 'glossary-body' })).toHaveLength(0);
});

test('opens a person and leaves the window', () => {
  openGlossary();
  press({ data: { placesOf: 'ordenancas' } });
  press({ data: { person: 'grandfather' }, inside: 'glossary-body' });
  expect(controlOf('glossary-modal').hidden).toBe(true);
  expect(viewState.selectedId).toBe('grandfather');
});

test('keeps the list under the document it opens', () => {
  openGlossary();
  press({ data: { placesOf: 'dito' } });
  press({ data: { document: 'book' }, inside: 'glossary-body' });
  expect(controlOf('document').hidden).toBe(false);
  expect(controlOf('glossary-modal').hidden).toBe(false);
});

test('opens over a document on the word it was asked for', () => {
  const { history } = openGlossary('?view=canopy&document=older');
  showWindow(WindowName.GLOSSARY, 'dito');
  expect(history.address.search).toContain('glossary=dito');
  expect(
    markedControls('chosen', { inside: 'glossary-body' }).map(({ dataset }) => dataset.entry),
  ).toStrictEqual(['dito']);
  press({ data: { placesOf: 'dito' } });
  press({ data: { document: 'book' }, inside: 'glossary-body' });
  expect(controlOf('glossary-modal').hidden).toBe(true);
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(history.address.search).toContain('document=book');
});

test('closes before the document that is under it', () => {
  openGlossary('?view=canopy&document=older');
  showWindow(WindowName.GLOSSARY, '');
  pressPageKey('Escape');
  expect(controlOf('glossary-modal').hidden).toBe(true);
  expect(controlOf('document').hidden).toBe(false);
});

test('takes a word it does not know out of the address', () => {
  const { history } = openGlossary('?view=canopy&glossary=unknown');
  expect(history.address.search).toBe('?view=canopy&glossary');
});

test('closes like the other windows', () => {
  openGlossary();
  expect(closingPresses('glossary-modal')).toStrictEqual([true, true, true]);
});
