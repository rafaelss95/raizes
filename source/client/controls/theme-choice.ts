import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { currentChoice, followChoice, ThemeChoice } from '#source/client/controls/theme';
import { elementOf } from '#source/client/page/dom';

export function startThemeChoice(): void {
  markChoice();
  for (const choice of Object.values(ThemeChoice)) {
    choiceButton(choice).addEventListener('click', () => chooseTheme(choice));
  }
}

function choiceButton(choice: ThemeChoice): HTMLElement {
  return elementOf(`theme-${choice}`, HTMLElement);
}

function chooseTheme(choice: ThemeChoice): void {
  storeText(StorageKey.THEME, choice);
  markChoice();
  followChoice();
}

function markChoice(): void {
  const chosen = currentChoice();
  for (const choice of Object.values(ThemeChoice)) {
    choiceButton(choice).setAttribute('aria-pressed', String(choice === chosen));
  }
}
