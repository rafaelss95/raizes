export enum StorageKey {
  AUTHOR = 'raizes-autor',
  BIRTHDAYS = 'raizes-aniversarios',
  HINT = 'raizes-dica',
  MENU = 'raizes_menu_visto',
  OPENING = 'raizes-abertura',
  START_PERSON = 'raizes-pessoa',
  THEME = 'arvore-tema',
  VIEW = 'raizes-vista',
  VIEWER = 'raizes-eu',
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
