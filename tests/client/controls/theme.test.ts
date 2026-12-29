import { expect, test, vi } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { themeCopy } from '#source/client/texts/controls-texts';
import { controlOf, pageRoot } from '#tests/client/controls/fakes/controls-page';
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
