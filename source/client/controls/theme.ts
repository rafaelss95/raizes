import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { pageAction } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { cssVariable, elementOf, isMotionReduced } from '#source/client/page/dom';
import { themeCopy } from '#source/client/texts/controls-texts';

enum Theme {
  DARK = 'dark',
  LIGHT = 'light',
}

const DARK_QUERY = '(prefers-color-scheme: dark)';
const DARK_VALUE: string = Theme.DARK;
const HALF = 0.5;
const themeLabels = {
  [Theme.DARK]: { action: themeCopy.changeToLight, name: themeCopy.light },
  [Theme.LIGHT]: { action: themeCopy.changeToDark, name: themeCopy.dark },
} satisfies Record<Theme, ThemeLabel>;

export function startTheme(): void {
  setTheme(initialTheme());
  themeButton().addEventListener('click', () => {
    if ('startViewTransition' in document && !isMotionReduced()) {
      revealOtherTheme().catch(ignoreFailure);
    } else {
      changeTheme();
    }
  });
}

function changeTheme(): void {
  const isDark = document.documentElement.dataset.theme === Theme.DARK;
  setTheme(isDark ? Theme.LIGHT : Theme.DARK);
  pageAction('render')(false);
}

function initialTheme(): Theme {
  const stored = storedText(StorageKey.THEME);
  const isDark = stored == null ? matchMedia(DARK_QUERY).matches : stored === DARK_VALUE;
  return isDark ? Theme.DARK : Theme.LIGHT;
}

async function revealOtherTheme(): Promise<void> {
  const bounds = themeButton().getBoundingClientRect();
  const x = bounds.left + bounds.width * HALF;
  const y = bounds.top + bounds.height * HALF;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const center = `${String(x)}px ${String(y)}px`;
  try {
    await document.startViewTransition(changeTheme).ready;
  } catch {
    return;
  }
  document.documentElement.animate(
    { clipPath: [`circle(0px at ${center})`, `circle(${String(radius)}px at ${center})`] },
    {
      duration: 520,
      easing: 'cubic-bezier(.4, 0, .2, 1)',
      pseudoElement: '::view-transition-new(root)',
    },
  );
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
