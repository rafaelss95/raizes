import { expect, test, vi } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { themeCopy } from '#source/client/texts/controls-texts';
import { controlOf, pageRoot } from '#tests/client/controls/fakes/controls-page';
import { newElement } from '#tests/client/controls/fakes/new-element';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

function skipReveal(change: () => void): object {
  change();
  return { ready: Promise.reject(new TypeError('The reveal was skipped.')) };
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
  const button = controlOf('theme-button');
  expect(button.ariaLabel).toBe(themeCopy.changeToDark);
  button.click();
  expect(pageRoot().dataset.theme).toBe('dark');
  expect(button.ariaLabel).toBe(themeCopy.changeToLight);
  expect(storedText(StorageKey.THEME)).toBe('dark');
  expect(render).toHaveBeenCalledWith(false);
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

test('reveals the other theme from the button', async () => {
  startSampleControls();
  const startViewTransition = vi.fn<(change: () => void) => object>((change) => {
    change();
    return { ready: Promise.resolve() };
  });
  Object.assign(document, { startViewTransition });
  controlOf('theme-button').click();
  await passTime(0);
  expect(pageRoot().dataset.theme).toBe('dark');
  expect(pageRoot().animate).toHaveBeenCalledOnce();
});

test('changes the theme even when the reveal is skipped', async () => {
  startSampleControls();
  Object.assign(document, { startViewTransition: skipReveal });
  controlOf('theme-button').click();
  await passTime(0);
  expect(pageRoot().dataset.theme).toBe('dark');
  expect(pageRoot().animate).not.toHaveBeenCalled();
});
