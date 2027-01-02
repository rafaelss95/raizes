import { isHidden } from '#source/client/controls/elements';
import { isPhone } from '#source/client/page/dom';

const FOCUS_DELAY_IN_MILLISECONDS = 50;
const MINIMUM_KEYBOARD_HEIGHT_IN_PIXELS = 60;
const OPEN_CLASS = 'keyboard-open';
const SCREEN_SELECTOR = '[data-screen]';

export function startVirtualKeyboard(): void {
  if (visualViewport != null) {
    followKeyboard(visualViewport);
  }
}

function followKeyboard(screen: VisualViewport): void {
  const liftWindows = (): void => {
    for (const element of document.querySelectorAll<HTMLElement>(SCREEN_SELECTOR)) {
      liftWindow(element, screen);
    }
  };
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
