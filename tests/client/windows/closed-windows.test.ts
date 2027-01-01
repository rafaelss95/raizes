import { expect, test, vi } from 'vitest';
import { closeWindow, showWindow, WindowName } from '#source/client/app/open-windows';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf } from '#tests/client/controls/fakes/controls-page';

const EMPTIED_IN_MILLISECONDS = 400;
const redrawnWindows = [
  { bodyId: 'archive-body', name: WindowName.ARCHIVE, windowId: 'archive-modal' },
  { bodyId: 'dates-body', name: WindowName.DATES, windowId: 'dates-modal' },
  { bodyId: 'glossary-body', name: WindowName.GLOSSARY, windowId: 'glossary-modal' },
  { bodyId: 'kinship-body', name: WindowName.KINSHIP, windowId: 'kinship-modal' },
  { bodyId: 'origins-body', name: WindowName.ORIGINS, windowId: 'origins-modal' },
  { bodyId: 'people-body', name: WindowName.PEOPLE, windowId: 'people-modal' },
  { bodyId: 'progress-body', name: WindowName.PROGRESS, windowId: 'progress-modal' },
  { bodyId: 'questions-body', name: WindowName.QUESTIONS, windowId: 'questions-modal' },
  { bodyId: 'stories-body', name: WindowName.STORIES, windowId: 'stories-modal' },
];

test.each(redrawnWindows)(
  'empties $name once it closes and draws it again',
  ({ bodyId, windowId, name }) => {
    openWholePage();
    showWindow(name, '');
    const drawn = controlOf(bodyId).textContent;
    expect(drawn).not.toBe('');
    closeWindow(name);
    controlOf(windowId).fire('mutation');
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
