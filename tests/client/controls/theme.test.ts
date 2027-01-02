import { expect, test, vi } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { ThemeChoice } from '#source/client/controls/theme';
import { chooseTheme } from '#source/client/controls/theme-choice';
import { fireOnWindow, pageRoot } from '#tests/client/controls/fakes/controls-page';
import { newElement } from '#tests/client/controls/fakes/new-element';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const CHANGE_IN_MILLISECONDS = 50;

function changeDevice(isDark: boolean): void {
  vi.stubGlobal('matchMedia', () => ({ matches: isDark }));
  fireOnWindow('change (prefers-color-scheme: dark)');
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
  chooseTheme(ThemeChoice.DARK);
  expect(pageRoot().dataset.theme).toBe('dark');
  expect(storedText(StorageKey.THEME)).toBe('dark');
  expect(render).not.toHaveBeenCalled();
  chooseTheme(ThemeChoice.LIGHT);
  expect(pageRoot().dataset.theme).toBe('light');
});

test('follows the device until a person chooses a theme', () => {
  startSampleControls();
  expect(storedText(StorageKey.THEME)).toBeNull();
  changeDevice(true);
  expect(pageRoot().dataset.theme).toBe('dark');
  chooseTheme(ThemeChoice.DARK);
  changeDevice(false);
  expect(pageRoot().dataset.theme).toBe('dark');
});

test('returns to the theme of the device', () => {
  startSampleControls({ isDark: true, stored: { [StorageKey.THEME]: 'light' } });
  chooseTheme(ThemeChoice.DEVICE);
  expect(pageRoot().dataset.theme).toBe('dark');
  expect(storedText(StorageKey.THEME)).toBe('device');
});

test('ignores a stored theme that does not exist', () => {
  startSampleControls({ isDark: true, stored: { [StorageKey.THEME]: 'purple' } });
  expect(pageRoot().dataset.theme).toBe('dark');
});

test('gives the bar of the device the color of the page', () => {
  startSampleControls();
  const meta = newElement('meta');
  meta.setAttribute('name', 'theme-color');
  pageRoot().append(meta);
  chooseTheme(ThemeChoice.DARK);
  expect(meta.getAttribute('content')).toBe('--background');
});

test('holds every transition only while the theme changes', async () => {
  startSampleControls();
  chooseTheme(ThemeChoice.DARK);
  expect(document.adoptedStyleSheets).toHaveLength(1);
  await passTime(CHANGE_IN_MILLISECONDS);
  expect(document.adoptedStyleSheets).toHaveLength(0);
});
