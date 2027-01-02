import { openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { elementOf } from '#source/client/page/dom';
import { controlsCopy } from '#source/client/texts/controls-texts';

const APPLE_PATTERN = /Mac|iPad|iPhone/u;
const EDITABLE_SELECTOR = 'input, select, textarea, [contenteditable]';
const SHORTCUT_LETTER = 'k';
const SHORTCUT_SLASH = '/';

export function startHeaderSize(): void {
  publishHeaderBottom();
  addEventListener('resize', publishHeaderBottom);
}

export function startTopSearch(): void {
  for (const name of ['search-button', 'search-trigger']) {
    elementOf(name, HTMLElement).addEventListener('click', openSearch);
  }
  elementOf('search-shortcut', HTMLElement).textContent = controlsCopy.searchShortcut(
    APPLE_PATTERN.test(navigator.userAgent),
  );
  document.addEventListener('keydown', answerShortcut);
}

function answerShortcut(event: KeyboardEvent): void {
  const { ctrlKey, key, metaKey, target } = event;
  const isLetter = (ctrlKey || metaKey) && key.toLowerCase() === SHORTCUT_LETTER;
  const isTyping = target instanceof Element && target.closest(EDITABLE_SELECTOR) != null;
  if ((isLetter || (key === SHORTCUT_SLASH && !isTyping)) && openWindows().size === 0) {
    event.preventDefault();
    openSearch();
  }
}

function openSearch(): void {
  showWindow(WindowName.SEARCH, '');
}

function publishHeaderBottom(): void {
  const { bottom } = elementOf('page-header', HTMLElement).getBoundingClientRect();
  document.documentElement.style.setProperty('--header-bottom', `${String(Math.round(bottom))}px`);
}
