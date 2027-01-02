import { expect, test, vi } from 'vitest';
import { StorageKey } from '#source/client/app/browser-storage';
import { registerPageActions } from '#source/client/app/page-actions';
import { messageState } from '#source/client/controls/message-state';
import { openWholePage } from '#tests/client/app/fakes/whole-page';

const SETTLED_IN_MILLISECONDS = 100;
const visitor = { isAnswered: true, isNew: true, linkedPersonId: null, sessionSeconds: null };

test.each([
  { isNew: true, isOpen: true, search: '', visit: 'the first visit' },
  { isNew: false, isOpen: false, search: '', visit: 'a visit from another device' },
  { isNew: true, isOpen: false, search: '?dates', visit: 'a link to a window' },
  { isNew: true, isOpen: false, search: '?person=aunt', visit: 'a link to a person' },
])('answers $visit with the tour open: $isOpen', async ({ isNew, isOpen, search }) => {
  openWholePage({ search, visitor: Promise.resolve({ ...visitor, isNew }) });
  const openTour = vi.fn<() => void>();
  registerPageActions({ openTour });
  await vi.advanceTimersByTimeAsync(SETTLED_IN_MILLISECONDS);
  expect(openTour).toHaveBeenCalledTimes(Number(isOpen));
});

test('keeps the tour closed on a device that saw it', async () => {
  openWholePage({
    stored: { [StorageKey.OPENING]: 'seen', [StorageKey.TOUR]: 'seen' },
    visitor: Promise.resolve(visitor),
  });
  const openTour = vi.fn<() => void>();
  registerPageActions({ openTour });
  await vi.advanceTimersByTimeAsync(SETTLED_IN_MILLISECONDS);
  expect(openTour).not.toHaveBeenCalled();
  expect(messageState.current().isHintShown).toBe(true);
});
