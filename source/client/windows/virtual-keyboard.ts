import { isHidden } from '#source/client/controls/elements';
import { elementOf, isPhone } from '#source/client/page/dom';

const FOCUS_DELAY_IN_MILLISECONDS = 50;
const MINIMUM_KEYBOARD_HEIGHT_IN_PIXELS = 60;
const OPENING_TIME_IN_MILLISECONDS = 350;
const OPEN_CLASS = 'keyboard-open';
const SCREEN_SELECTOR = '[data-screen]';
const formWindowIds = [
  'correction-modal',
  'dates-modal',
  'edit-modal',
  'hypothesis-modal',
  'proposal-modal',
  'questions-modal',
  'recollection-modal',
  'search-modal',
  'suggestion-modal',
  'suggestions-modal',
  'unlink-modal',
] as const;

export function startVirtualKeyboard(): void {
  if (visualViewport != null) {
    followKeyboard(visualViewport);
  }
}

function followKeyboard(screen: VisualViewport): void {
  const liftWindows = (): void => {
    for (const id of formWindowIds) {
      liftWindow(elementOf(id, HTMLElement), screen);
    }
    for (const element of document.querySelectorAll<HTMLElement>(SCREEN_SELECTOR)) {
      liftWindow(element, screen);
    }
  };
  const observer = new MutationObserver(() => {
    setTimeout(liftWindows, FOCUS_DELAY_IN_MILLISECONDS);
    setTimeout(liftWindows, OPENING_TIME_IN_MILLISECONDS);
  });
  for (const id of formWindowIds) {
    observer.observe(elementOf(id, HTMLElement), { attributeFilter: ['hidden'], attributes: true });
  }
  screen.addEventListener('resize', liftWindows);
  screen.addEventListener('scroll', liftWindows);
  document.addEventListener('focusin', () => {
    setTimeout(liftWindows, FOCUS_DELAY_IN_MILLISECONDS);
  });
}

function liftWindow(windowElement: HTMLElement, { height, offsetTop }: VisualViewport): void {
  const keyboardHeight = innerHeight - height - offsetTop;
  if (
    isHidden(windowElement) ||
    !isPhone() ||
    keyboardHeight <= MINIMUM_KEYBOARD_HEIGHT_IN_PIXELS
  ) {
    windowElement.classList.remove(OPEN_CLASS);
    windowElement.style.removeProperty('--visual-height');
    windowElement.style.removeProperty('--visual-top');
    return;
  }
  windowElement.style.setProperty('--visual-height', `${String(Math.round(height))}px`);
  windowElement.style.setProperty('--visual-top', `${String(Math.round(offsetTop))}px`);
  windowElement.classList.add(OPEN_CLASS);
  const { activeElement } = document;
  if (windowElement.contains(activeElement)) {
    activeElement?.scrollIntoView({ block: 'center' });
  }
}
