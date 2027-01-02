import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { pageAction } from '#source/client/app/page-actions';
import { cssVariable } from '#source/client/page/dom';
import { isFanView } from '#source/client/views/shown-view';

enum Theme {
  DARK = 'dark',
  LIGHT = 'light',
}

export enum ThemeChoice {
  DARK = 'dark',
  DEVICE = 'device',
  LIGHT = 'light',
}

const DARK_QUERY = '(prefers-color-scheme: dark)';
const STILL_STYLE = '*, *::before, *::after { transition: none !important; }';
const chosenThemes = {
  [ThemeChoice.DARK]: (): Theme => Theme.DARK,
  [ThemeChoice.DEVICE]: deviceTheme,
  [ThemeChoice.LIGHT]: (): Theme => Theme.LIGHT,
} satisfies Record<ThemeChoice, () => Theme>;

export function startTheme(): void {
  showTheme(chosenThemes[currentChoice()]());
  matchMedia(DARK_QUERY).addEventListener('change', followChoice);
}

function changeTheme(theme: Theme): void {
  if ([document.documentElement.dataset.theme].includes(theme)) {
    return;
  }
  pauseTransitions();
  showTheme(theme);
  if (isFanView()) {
    pageAction('render')(false);
  }
}

export function currentChoice(): ThemeChoice {
  const stored = storedText(StorageKey.THEME) ?? '';
  return (
    Object.values(ThemeChoice).find((choice) => [stored].includes(choice)) ?? ThemeChoice.DEVICE
  );
}

function deviceTheme(): Theme {
  return matchMedia(DARK_QUERY).matches ? Theme.DARK : Theme.LIGHT;
}

export function followChoice(): void {
  changeTheme(chosenThemes[currentChoice()]());
}

function pauseTransitions(): void {
  const still = new CSSStyleSheet();
  still.replaceSync(STILL_STYLE);
  document.adoptedStyleSheets.push(still);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter((sheet) => sheet !== still);
    });
  });
}

function showTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute('content', cssVariable('--background'));
  }
}
