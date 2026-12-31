import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { pageAction } from '#source/client/app/page-actions';
import { cssVariable, elementOf } from '#source/client/page/dom';
import { themeCopy } from '#source/client/texts/controls-texts';
import { isFanView } from '#source/client/views/shown-view';

enum Theme {
  DARK = 'dark',
  LIGHT = 'light',
}

const DARK_QUERY = '(prefers-color-scheme: dark)';
const DARK_VALUE: string = Theme.DARK;
const STILL_STYLE = '*, *::before, *::after { transition: none !important; }';
const themeLabels = {
  [Theme.DARK]: { action: themeCopy.changeToLight, name: themeCopy.light },
  [Theme.LIGHT]: { action: themeCopy.changeToDark, name: themeCopy.dark },
} satisfies Record<Theme, ThemeLabel>;

export function startTheme(): void {
  setTheme(initialTheme());
  themeButton().addEventListener('click', changeTheme);
}

function changeTheme(): void {
  const isDark = document.documentElement.dataset.theme === Theme.DARK;
  pauseTransitions();
  setTheme(isDark ? Theme.LIGHT : Theme.DARK);
  if (isFanView()) {
    pageAction('render')(false);
  }
}

function initialTheme(): Theme {
  const stored = storedText(StorageKey.THEME);
  const isDark = stored == null ? matchMedia(DARK_QUERY).matches : stored === DARK_VALUE;
  return isDark ? Theme.DARK : Theme.LIGHT;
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

function setTheme(theme: Theme): void {
  const { action, name } = themeLabels[theme];
  document.documentElement.dataset.theme = theme;
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute('content', cssVariable('--background'));
  }
  const button = themeButton();
  button.dataset.label = name;
  button.setAttribute('aria-label', action);
  storeText(StorageKey.THEME, theme);
}

function themeButton(): HTMLElement {
  return elementOf('theme-button', HTMLElement);
}

type ThemeLabel = { action: string; name: string };
