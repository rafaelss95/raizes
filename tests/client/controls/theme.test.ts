import { expect, test } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { themeCopy } from '#source/client/texts/controls-texts';
import { controlOf, pageRoot } from '#tests/client/controls/fakes/controls-page';
import { newElement } from '#tests/client/controls/fakes/new-element';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const CHANGE_IN_MILLISECONDS = 50;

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
  const button = controlOf('theme-button');
  expect(button.ariaLabel).toBe(themeCopy.changeToDark);
  button.click();
  expect(pageRoot().dataset.theme).toBe('dark');
  expect(button.ariaLabel).toBe(themeCopy.changeToLight);
  expect(storedText(StorageKey.THEME)).toBe('dark');
  expect(render).not.toHaveBeenCalled();
  button.click();
  expect(pageRoot().dataset.theme).toBe('light');
});

test('gives the bar of the device the color of the page', () => {
  startSampleControls();
  const meta = newElement('meta');
  meta.setAttribute('name', 'theme-color');
  pageRoot().append(meta);
  controlOf('theme-button').click();
  expect(meta.getAttribute('content')).toBe('--background');
});

test('holds every transition only while the theme changes', async () => {
  startSampleControls();
  controlOf('theme-button').click();
  expect(document.adoptedStyleSheets).toHaveLength(1);
  await passTime(CHANGE_IN_MILLISECONDS);
  expect(document.adoptedStyleSheets).toHaveLength(0);
});
