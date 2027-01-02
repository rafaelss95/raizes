import { expect, test } from 'vitest';
import { isScrollLocked } from '#source/client/windows/scroll-lock';
import { controlOf, fireOnWindow, pageRoot } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

function showBook(isShown: boolean): void {
  controlOf('correction-modal').hidden = !isShown;
  controlOf('correction-modal').fire('mutation');
}

test('holds the page while a windowElement is open and gives its position back', () => {
  startSampleControls();
  showBook(true);
  expect(isScrollLocked()).toBe(true);
  expect(pageRoot().classList.contains('scroll-locked')).toBe(true);
  expect(document.body.style).toMatchObject({ position: 'fixed', top: '-40px' });
  showBook(false);
  expect(isScrollLocked()).toBe(false);
  expect(document.body.style.position).toBeUndefined();
  expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ behavior: 'instant', left: 0, top: 40 });
});

test('holds the page behind a hypothesis', () => {
  const name = 'hypothesis-modal';
  startSampleControls();
  controlOf(name).hidden = false;
  controlOf(name).fire('mutation');
  expect(isScrollLocked()).toBe(true);
  controlOf(name).hidden = true;
  controlOf(name).fire('mutation');
  expect(isScrollLocked()).toBe(false);
});

test.each([
  { isLocked: true, isPhone: true },
  { isLocked: false, isPhone: false },
])('lets a person panel hold the page only on a phone', ({ isLocked, isPhone }) => {
  startSampleControls({ isPhone });
  controlOf('person-panel').hidden = false;
  controlOf('person-panel').fire('mutation');
  expect(isScrollLocked()).toBe(isLocked);
  controlOf('person-panel').hidden = true;
  fireOnWindow('resize');
  expect(isScrollLocked()).toBe(false);
});
