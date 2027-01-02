import type { ThemeChoice } from '#source/client/controls/theme';
import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { followChoice } from '#source/client/controls/theme';

export function chooseTheme(choice: ThemeChoice): void {
  storeText(StorageKey.THEME, choice);
  followChoice();
}
