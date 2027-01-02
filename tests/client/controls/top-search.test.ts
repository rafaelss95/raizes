import { expect, test, vi } from 'vitest';
import { openedWindow, registerWindow, WindowName } from '#source/client/app/open-windows';
import { controlOf, fireOnWindow, pageRoot } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

function startSearchOpening(): () => void {
  const open = vi.fn<() => void>();
  startSampleControls();
  registerWindow(WindowName.SEARCH, { close: vi.fn<() => void>(), open });
  return open;
}

test.each(['search-button', 'search-trigger'])('opens from %s', (name) => {
  const open = startSearchOpening();
  controlOf(name).click();
  expect(open).toHaveBeenCalledOnce();
});

test.each([
  { event: { ctrlKey: true, key: 'k' }, openingCount: 1 },
  { event: { key: 'K', metaKey: true }, openingCount: 1 },
  { event: { key: '/' }, openingCount: 1 },
  { event: { key: 'k' }, openingCount: 0 },
])('answers the shortcut $event', ({ event, openingCount }) => {
  const open = startSearchOpening();
  controlOf('world').fire('keydown', event);
  expect(open).toHaveBeenCalledTimes(openingCount);
});

test('leaves the shortcut alone in a field or under another window', () => {
  const open = startSearchOpening();
  controlOf('sample-message').fire('keydown', { key: '/' });
  openedWindow(WindowName.ARCHIVE);
  controlOf('world').fire('keydown', { ctrlKey: true, key: 'k' });
  expect(open).not.toHaveBeenCalled();
});

test('publishes where the header ends', () => {
  startSampleControls();
  expect(pageRoot().style['--header-bottom']).toBe('0px');
  Object.assign(controlOf('page-header'), { bounds: { bottom: 63.6 } });
  fireOnWindow('resize');
  expect(pageRoot().style['--header-bottom']).toBe('64px');
});
