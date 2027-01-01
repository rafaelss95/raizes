import { expect, test, vi } from 'vitest';
import { closeWindow, showWindow, WindowName } from '#source/client/app/open-windows';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf } from '#tests/client/controls/fakes/controls-page';

const EMPTIED_IN_MILLISECONDS = 400;
const redrawnWindows = [
  { bodyId: 'archive-body', dialogId: 'archive-modal', name: WindowName.ARCHIVE },
  { bodyId: 'dates-body', dialogId: 'dates-modal', name: WindowName.DATES },
  { bodyId: 'glossary-body', dialogId: 'glossary-modal', name: WindowName.GLOSSARY },
  { bodyId: 'kinship-body', dialogId: 'kinship-modal', name: WindowName.KINSHIP },
  { bodyId: 'people-body', dialogId: 'people-modal', name: WindowName.PEOPLE },
  { bodyId: 'progress-body', dialogId: 'progress-modal', name: WindowName.PROGRESS },
  { bodyId: 'questions-body', dialogId: 'questions-modal', name: WindowName.QUESTIONS },
  { bodyId: 'stories-body', dialogId: 'stories-modal', name: WindowName.STORIES },
];

test.each(redrawnWindows)(
  'empties $name once it closes and draws it again',
  ({ bodyId, dialogId, name }) => {
    openWholePage();
    showWindow(name, '');
    const drawn = controlOf(bodyId).textContent;
    expect(drawn).not.toBe('');
    closeWindow(name);
    controlOf(dialogId).fire('mutation');
    vi.advanceTimersByTime(EMPTIED_IN_MILLISECONDS);
    expect(controlOf(bodyId).textContent).toBe('');
    showWindow(name, '');
    expect(controlOf(bodyId).textContent).toBe(drawn);
  },
);

test('keeps a window that opens again at once', () => {
  openWholePage();
  showWindow(WindowName.PEOPLE, '');
  closeWindow(WindowName.PEOPLE);
  controlOf('people-modal').fire('mutation');
  showWindow(WindowName.PEOPLE, '');
  vi.advanceTimersByTime(EMPTIED_IN_MILLISECONDS);
  expect(controlOf('people-body').textContent).not.toBe('');
});
