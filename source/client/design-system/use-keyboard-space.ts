import type { RefObject } from 'react';
import { useEffect } from 'react';
import { noop } from '#source/client/design-system/noop';
import { useSmallScreen } from '#source/client/design-system/use-screen';

const FOCUS_DELAY_IN_MILLISECONDS = 50;
const KEYBOARD_ATTRIBUTE = 'data-keyboard';
const LEAST_KEYBOARD_HEIGHT_IN_PIXELS = 60;
const OPENING_TIME_IN_MILLISECONDS = 350;

export function useKeyboardSpace(popup: RefObject<HTMLElement | null>): void {
  const isSmallScreen = useSmallScreen();
  useEffect(() => {
    const { current: element } = popup;
    const screen = document.defaultView?.visualViewport;
    if (element == null || screen == null || !isSmallScreen) {
      return noop;
    }
    const listening = new AbortController();
    const lift = (): void => liftAboveKeyboard(element, screen);
    const waits = new Set<ReturnType<typeof setTimeout>>();
    const liftAfter = (delay: number): void => {
      waits.add(setTimeout(lift, delay));
    };
    liftAfter(FOCUS_DELAY_IN_MILLISECONDS);
    liftAfter(OPENING_TIME_IN_MILLISECONDS);
    const { signal } = listening;
    screen.addEventListener('resize', lift, { signal });
    screen.addEventListener('scroll', lift, { signal });
    element.addEventListener('focusin', () => liftAfter(FOCUS_DELAY_IN_MILLISECONDS), { signal });
    return (): void => {
      listening.abort();
      for (const wait of waits) {
        clearTimeout(wait);
      }
      lower(element);
    };
  }, [isSmallScreen, popup]);
}

function liftAboveKeyboard(element: HTMLElement, { height, offsetTop }: VisualViewport): void {
  if (innerHeight - height - offsetTop <= LEAST_KEYBOARD_HEIGHT_IN_PIXELS) {
    lower(element);
    return;
  }
  element.style.setProperty('--visual-height', `${String(Math.round(height))}px`);
  element.style.setProperty('--visual-top', `${String(Math.round(offsetTop))}px`);
  element.setAttribute(KEYBOARD_ATTRIBUTE, 'open');
  const { activeElement } = document;
  if (element.contains(activeElement)) {
    activeElement?.scrollIntoView({ block: 'center' });
  }
}

function lower(element: HTMLElement): void {
  element.removeAttribute(KEYBOARD_ATTRIBUTE);
  element.style.removeProperty('--visual-height');
  element.style.removeProperty('--visual-top');
}
