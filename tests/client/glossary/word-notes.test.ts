import { expect, test, vi } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { registerPageActions } from '#source/client/app/page-actions';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  fireOnWindow,
  press,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { glossaryFamily } from '#tests/support/glossary-family';

const PANEL = 'person-panel';
const PLACE_IN_PIXELS = 100;
const shownBounds = {
  bottom: PLACE_IN_PIXELS,
  height: 0,
  left: PLACE_IN_PIXELS,
  right: PLACE_IN_PIXELS,
  top: PLACE_IN_PIXELS,
  width: 0,
};

function markedIn(element: string): ReadonlyArray<string | undefined> {
  return controlsLike({ data: { glossaryWord: anyValue }, inside: element }).map(
    ({ dataset }) => dataset.glossaryWord,
  );
}

function note(): FakeElement {
  return controlLike({ part: 'help-note' });
}

function openPanel(): void {
  openWholePage({ family: glossaryFamily(), search: '?view=canopy&person=grandfather' });
}

test('marks each word once in the sheet of a person', () => {
  openPanel();
  expect(markedIn(PANEL)).toStrictEqual(['alferes', 'ordenancas']);
});

test('marks each text of a document on its own', () => {
  openWholePage({ family: glossaryFamily(), search: '?view=canopy&document=book' });
  expect([...new Set(markedIn('document-original'))]).toStrictEqual([
    'alferes',
    'inventariante',
    'dito',
    'suplicante',
  ]);
  expect(markedIn('document-today')).toStrictEqual(['alferes', 'suplicante']);
  expect(markedIn('document-modern')).toStrictEqual(['inventariante']);
});

test('explains the word where it is and closes on a second press', () => {
  openPanel();
  expect(note().hidden).toBe(true);
  press({ data: { glossaryWord: 'alferes' }, inside: PANEL });
  expect(note().hidden).toBe(false);
  expect(note().textContent).toContain('Alferes');
  press({ data: { glossaryWord: 'ordenancas' }, inside: PANEL });
  expect(note().getAttribute('aria-label')).toBe('Ordenanças');
  press({ data: { glossaryWord: 'ordenancas' }, inside: PANEL });
  expect(note().hidden).toBe(true);
});

test('leaves with a press outside, with Escape, and with the word', () => {
  openPanel();
  const word = controlLike({ data: { glossaryWord: 'alferes' }, inside: PANEL });
  const leavings = [
    (): void => controlOf('viewport').fire('pointerdown'),
    (): void => fireOnWindow('keydown', { key: 'Escape' }),
    (): void => {
      word.bounds = { ...shownBounds, bottom: -1 };
      fireOnWindow('scroll');
    },
  ];
  const states = leavings.map((leave) => {
    word.bounds = shownBounds;
    word.fire('keydown', { key: 'Enter' });
    fireOnWindow('scroll');
    const wasHidden = note().hidden;
    leave();
    return { isHidden: note().hidden, wasHidden };
  });
  expect(states).toStrictEqual(leavings.map(() => ({ isHidden: true, wasHidden: false })));
  expect(controlOf(PANEL).hidden).toBe(false);
});

test('goes from the note to the word in the glossary', () => {
  const openGlossary = vi.fn<(wordId?: string) => void>();
  openPanel();
  registerPageActions({ openGlossary });
  press({ data: { glossaryWord: 'alferes' }, inside: PANEL });
  press({ data: { openGlossary: 'alferes' } });
  expect(note().hidden).toBe(true);
  expect(openGlossary).toHaveBeenCalledWith('alferes');
});
