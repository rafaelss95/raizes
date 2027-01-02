import { afterEach, expect, test, vi } from 'vitest';
import type { ControlElement } from '#tests/client/controls/fakes/control-element';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { selectPerson } from '#source/client/panel/person-panel';
import { coverPage } from '#source/client/windows/scroll-lock';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

function didBlock(
  element: FakeElement,
  type: string,
  details: Readonly<Record<string, unknown>>,
): boolean {
  const preventDefault = vi.fn<() => void>();
  element.fire(type, { ...details, preventDefault });
  return preventDefault.mock.calls.length > 0;
}

function openScrollableForm(): ControlElement {
  controlOf('sample-modal').hidden = false;
  coverPage(1);
  const box = controlOf('sample-box');
  Object.assign(box.style, { overflowX: 'auto', overflowY: 'auto' });
  Object.assign(box, { clientHeight: 300, clientWidth: 300, scrollHeight: 900, scrollWidth: 900 });
  return box;
}

function touchAt(point: TouchPoint): Readonly<Record<string, unknown>> {
  return { touches: { item: () => point, length: 1 } };
}

afterEach(() => coverPage(0));

test('lets everything scroll while no windowElement is open', () => {
  startSampleControls();
  const world = controlOf('world');
  expect(didBlock(world, 'wheel', { deltaX: 0, deltaY: 10 })).toBe(false);
  world.fire('touchstart', touchAt({ clientX: 0, clientY: 0 }));
  expect(didBlock(world, 'touchmove', touchAt({ clientX: 0, clientY: 10 }))).toBe(false);
});

test('scrolls only inside an open window', () => {
  startSampleControls();
  const box = openScrollableForm();
  const field = controlOf('sample-message');
  expect(didBlock(controlOf('world'), 'wheel', { deltaX: 0, deltaY: 10 })).toBe(true);
  expect(didBlock(field, 'wheel', { deltaX: 0, deltaY: 10 })).toBe(false);
  expect(didBlock(field, 'wheel', { deltaX: 10, deltaY: 0 })).toBe(false);
  expect(didBlock(field, 'wheel', { deltaX: 0, deltaY: -10 })).toBe(true);
  expect(didBlock(field, 'wheel', { cancelable: false, deltaX: 0, deltaY: -10 })).toBe(false);
  Object.assign(box.style, { overflowY: 'visible' });
  expect(didBlock(field, 'wheel', { deltaX: 0, deltaY: 10 })).toBe(true);
});

test('follows the finger inside an open window', () => {
  startSampleControls();
  openScrollableForm();
  const field = controlOf('sample-message');
  field.fire('touchstart', touchAt({ clientX: 100, clientY: 100 }));
  expect(didBlock(field, 'touchmove', touchAt({ clientX: 100, clientY: 80 }))).toBe(false);
  expect(didBlock(field, 'touchmove', touchAt({ clientX: 100, clientY: 95 }))).toBe(true);
  expect(didBlock(field, 'touchmove', touchAt({ clientX: 60, clientY: 95 }))).toBe(false);
  const pinch = { touches: { item: (): object => ({ clientX: 0, clientY: 0 }), length: 2 } };
  expect(didBlock(field, 'touchmove', pinch)).toBe(true);
});

test('starts from the first move when the touch began before the window', () => {
  startSampleControls();
  controlOf('world').fire('touchstart', { touches: { item: (): null => null, length: 0 } });
  openScrollableForm();
  expect(
    didBlock(controlOf('sample-message'), 'touchmove', touchAt({ clientX: 100, clientY: 80 })),
  ).toBe(false);
});

test('goes on with the form when a field inside it reached its end', () => {
  startSampleControls();
  openScrollableForm();
  const field = controlOf('sample-message');
  Object.assign(field.style, { overflowY: 'auto' });
  Object.assign(field, { clientHeight: 100, scrollHeight: 500, scrollTop: 400 });
  expect(didBlock(field, 'wheel', { deltaX: 0, deltaY: 10 })).toBe(false);
  Object.assign(controlOf('sample-box'), { scrollTop: 600 });
  expect(didBlock(field, 'wheel', { deltaX: 0, deltaY: 10 })).toBe(true);
});

test.each(['dates-body', 'document-text', 'kinship-body', 'start-list', 'timeline-scroll'])(
  'scrolls %s over the open panel of a phone',
  (id) => {
    openWholePage({ isPhone: true });
    selectPerson('father');
    controlOf('person-panel').fire('mutation');
    const area = controlOf(id);
    Object.assign(area.style, { overflowY: 'auto' });
    Object.assign(area, { clientHeight: 300, scrollHeight: 900 });
    expect(didBlock(area, 'wheel', { deltaX: 0, deltaY: 10 })).toBe(false);
    expect(didBlock(controlOf('world'), 'wheel', { deltaX: 0, deltaY: 10 })).toBe(true);
  },
);

test('scrolls the note of a word over the open panel of a phone', () => {
  openWholePage({ isPhone: true });
  selectPerson('father');
  controlOf('person-panel').fire('mutation');
  const note = controlLike({ part: 'help-note' });
  Object.assign(note.style, { overflowY: 'auto' });
  Object.assign(note, { clientHeight: 100, scrollHeight: 300 });
  expect(didBlock(note, 'wheel', { deltaX: 0, deltaY: 10 })).toBe(false);
});

type TouchPoint = { clientX: number; clientY: number };
