import { expect, test } from 'vitest';
import { coverPage, isScrollLocked } from '#source/client/windows/scroll-lock';
import { controlOf, fireOnWindow, pageRoot } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

test('holds the page while a windowElement is open and gives its position back', () => {
  startSampleControls();
  coverPage(1);
  expect(isScrollLocked()).toBe(true);
  expect(pageRoot().classList.contains('scroll-locked')).toBe(true);
  expect(document.body.style).toMatchObject({ position: 'fixed', top: '-40px' });
  coverPage(0);
  expect(isScrollLocked()).toBe(false);
  expect(document.body.style.position).toBeUndefined();
  expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ behavior: 'instant', left: 0, top: 40 });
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
