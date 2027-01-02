import { expect, test } from 'vitest';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { isScrollLocked } from '#source/client/windows/scroll-lock';
import { controlOf, fireOnWindow, pageRoot } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

test('holds the page while a windowElement is open and gives its position back', () => {
  startSampleControls();
  pageAction('openQuestions')();
  expect(isScrollLocked()).toBe(true);
  expect(pageRoot().classList.contains('scroll-locked')).toBe(true);
  expect(document.body.style).toMatchObject({ position: 'fixed', top: '-40px' });
  closeWindow(WindowName.QUESTIONS);
  expect(isScrollLocked()).toBe(false);
  expect(document.body.style.position).toBeUndefined();
  expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ behavior: 'instant', left: 0, top: 40 });
});

test.each([
  'dates-modal',
  'origins-modal',
  'people-modal',
  'photo-modal',
  'progress-modal',
  'questions-modal',
  'suggestions-modal',
])('holds the page behind "%s"', (name) => {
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
