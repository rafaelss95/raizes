import { beforeEach, expect, test } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { hideHelpNote } from '#source/client/controls/help-note';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  fireOnWindow,
} from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { anyValue } from '#tests/client/scenes/fakes/element-look';

const tallBounds = { bottom: 0, height: 5000, left: 0, top: 0, width: 300 };

beforeEach(() => {
  startSampleControls();
  hideHelpNote();
});

function explanationOf(button: FakeElement): string {
  hideHelpNote();
  button.fire('click');
  return note().hidden ? '' : note().textContent.trim();
}

function isShown(element: FakeElement | null): boolean {
  return element == null || (!element.hidden && isShown(element.parent));
}

function note(): FakeElement {
  return controlLike({ part: 'help-note' });
}

test('opens the explanation with a press and closes it with another', () => {
  const button = controlOf('help-reach');
  button.click();
  expect(note().hidden).toBe(false);
  expect(note().textContent).toBe('Quem aparece.');
  expect(note().getAttribute('aria-label')).toBe('Alcance');
  expect(button.getAttribute('aria-expanded')).toBe('true');
  button.click();
  expect(note().hidden).toBe(true);
  expect(button.getAttribute('aria-expanded')).toBe('false');
});

test('has one note for every button', () => {
  controlOf('help-reach').click();
  controlOf('help-branches').click();
  expect(note().textContent).toBe('Cada ramo.');
  expect(controlOf('help-reach').getAttribute('aria-expanded')).toBe('false');
});

test('closes with Escape, with a press outside, and when the page goes back', () => {
  const leavings = [
    (): void => fireOnWindow('keydown', { key: 'Escape' }),
    (): void => controlOf('world').fire('pointerdown'),
    (): void => fireOnWindow('popstate'),
  ];
  const states = leavings.map((leave) => {
    controlOf('help-reach').click();
    note().fire('pointerdown');
    const wasHidden = note().hidden;
    leave();
    return { isHidden: note().hidden, wasHidden };
  });
  expect(states).toStrictEqual(states.map(() => ({ isHidden: true, wasHidden: false })));
});

test('fits a tall note in the screen', () => {
  controlOf('help-reach').click();
  expect(note().style.maxHeight).toBe('');
  note().bounds = tallBounds;
  fireOnWindow('resize');
  expect(note().style.maxHeight).not.toBe('');
});

test('keeps its height while the reader scrolls it, and follows the page', () => {
  controlOf('help-reach').click();
  note().bounds = tallBounds;
  fireOnWindow('scroll', { target: note() });
  expect(note().style.maxHeight).toBe('');
  fireOnWindow('scroll', { target: controlOf('world') });
  expect(note().style.maxHeight).not.toBe('');
});

test('explains something at every help mark of the page', () => {
  openWholePage({ search: '?view=canopy&report=descendants' });
  const buttons = controlsLike({ data: { help: anyValue } }).filter((button) => isShown(button));
  expect(buttons.length).toBeGreaterThan(0);
  const silentButtons = buttons.filter((button) => explanationOf(button).length === 0);
  expect(silentButtons.map(({ dataset }) => dataset.help)).toStrictEqual([]);
});
