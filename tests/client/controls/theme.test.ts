import { expect, test, vi } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { controlOf, fireOnWindow, pageRoot } from '#tests/client/controls/fakes/controls-page';
import { newElement } from '#tests/client/controls/fakes/new-element';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const CHANGE_IN_MILLISECONDS = 50;

function changeDevice(isDark: boolean): void {
  vi.stubGlobal('matchMedia', () => ({ matches: isDark }));
  fireOnWindow('change (prefers-color-scheme: dark)');
}

function pressedThemes(): ReadonlyArray<string> {
  return ['device', 'light', 'dark'].filter(
    (choice) => controlOf(`theme-${choice}`).getAttribute('aria-pressed') === 'true',
  );
}

test.each([
  { isDark: true, stored: {}, theme: 'dark' },
  { isDark: false, stored: {}, theme: 'light' },
  { isDark: true, stored: { [StorageKey.THEME]: 'light' }, theme: 'light' },
  { isDark: false, stored: { [StorageKey.THEME]: 'dark' }, theme: 'dark' },
])('starts with the stored theme or the one of the device', ({ isDark, stored, theme }) => {
  startSampleControls({ isDark, stored });
  expect(pageRoot().dataset.theme).toBe(theme);
});

test('changes the theme and remembers it', () => {
  const { render } = startSampleControls();
  controlOf('theme-dark').click();
  expect(pageRoot().dataset.theme).toBe('dark');
  expect(pressedThemes()).toStrictEqual(['dark']);
  expect(storedText(StorageKey.THEME)).toBe('dark');
  expect(render).not.toHaveBeenCalled();
  controlOf('theme-light').click();
  expect(pageRoot().dataset.theme).toBe('light');
  expect(pressedThemes()).toStrictEqual(['light']);
});

test('follows the device until a person chooses a theme', () => {
  startSampleControls();
  expect(pressedThemes()).toStrictEqual(['device']);
  expect(storedText(StorageKey.THEME)).toBeNull();
  changeDevice(true);
  expect(pageRoot().dataset.theme).toBe('dark');
  controlOf('theme-dark').click();
  changeDevice(false);
  expect(pageRoot().dataset.theme).toBe('dark');
});

test('returns to the theme of the device', () => {
  startSampleControls({ isDark: true, stored: { [StorageKey.THEME]: 'light' } });
  controlOf('theme-device').click();
  expect(pageRoot().dataset.theme).toBe('dark');
  expect(pressedThemes()).toStrictEqual(['device']);
  expect(storedText(StorageKey.THEME)).toBe('device');
});

test('ignores a stored theme that does not exist', () => {
  startSampleControls({ isDark: true, stored: { [StorageKey.THEME]: 'purple' } });
  expect(pageRoot().dataset.theme).toBe('dark');
  expect(pressedThemes()).toStrictEqual(['device']);
});

test('gives the bar of the device the color of the page', () => {
  startSampleControls();
  const meta = newElement('meta');
  meta.setAttribute('name', 'theme-color');
  pageRoot().append(meta);
  controlOf('theme-dark').click();
  expect(meta.getAttribute('content')).toBe('--background');
});

test('holds every transition only while the theme changes', async () => {
  startSampleControls();
  controlOf('theme-dark').click();
  expect(document.adoptedStyleSheets).toHaveLength(1);
  await passTime(CHANGE_IN_MILLISECONDS);
  expect(document.adoptedStyleSheets).toHaveLength(0);
});
