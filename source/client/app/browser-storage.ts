export enum StorageKey {
  ADMINISTRATOR = 'raizes-administrator',
  AUTHOR = 'raizes-author',
  BIRTHDAYS = 'raizes-birthdays',
  BOOK = 'raizes-book',
  HINT = 'raizes-hint',
  MENU = 'raizes-menu',
  OPENING = 'raizes-opening',
  READING_SPEED = 'raizes-reading-speed',
  START_PERSON = 'raizes-start-person',
  TEXT_SIZE = 'raizes-text-size',
  THEME = 'raizes-chosen-theme',
  TOUR = 'raizes-tour',
  VIEW = 'raizes-view',
  VIEWER = 'raizes-viewer',
  VOICE_HELP = 'raizes-voice-help',
}

export function storedText(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function storeText(key: string, text: string | null): boolean {
  try {
    if (text == null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, text);
    }
    return true;
  } catch {
    return false;
  }
}
