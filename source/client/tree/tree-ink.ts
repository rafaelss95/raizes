import { inkPalettes } from '#source/client/tree/leaf-spray';

const DARK_THEME = 'dark';
const lineInks = {
  dark: { faint: '#5a5147', line: '#a58a6d' },
  light: { faint: '#cfc7ba', line: '#9b7d5f' },
};

export function currentInks(): InkPalette {
  return isDarkTheme() ? inkPalettes.dark : inkPalettes.light;
}

export function currentLineInks(): LineInks {
  return isDarkTheme() ? lineInks.dark : lineInks.light;
}

function isDarkTheme(): boolean {
  return document.documentElement.dataset.theme === DARK_THEME;
}

export type InkPalette = typeof inkPalettes.light;

export type LineInks = typeof lineInks.light;
