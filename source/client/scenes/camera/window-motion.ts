import { isMotionReduced } from '#source/client/page/dom';

const CONTROL_SELECTOR = 'a, button';

export async function afterAnimation(animation: Animation, onEnd: () => void): Promise<void> {
  try {
    await animation.finished;
  } catch {
    return;
  }
  onEnd();
}

export function closestElement(event: Event, selector: string): HTMLElement | null {
  return event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null;
}

export function fadeIn(element: Element, duration: number, easing = 'ease-out'): void {
  if (!isMotionReduced()) {
    element.animate([{ opacity: 0 }, { opacity: 1 }], { duration, easing });
  }
}

export function fadeOut(element: Element, duration: number, onEnd: () => void): void {
  if (isMotionReduced()) {
    onEnd();
    return;
  }
  const animation = element.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration,
    easing: 'ease-in',
  });
  afterAnimation(animation, onEnd).catch(onEnd);
}

export function focusedElement(): HTMLElement | null {
  return document.activeElement instanceof HTMLElement ? document.activeElement : null;
}

export function isShown(element: HTMLElement): boolean {
  return element.hidden === false;
}

export function moveFocusInside(windowElement: HTMLElement, event: KeyboardEvent): void {
  const controls = [...windowElement.querySelectorAll<HTMLElement>(CONTROL_SELECTOR)].filter(
    (control) => isReachable(control),
  );
  const focused = focusedElement();
  const index = focused == null ? -1 : controls.indexOf(focused);
  const nextIndex = event.shiftKey ? Math.max(index, 0) - 1 : (index + 1) % controls.length;
  event.preventDefault();
  (controls.at(nextIndex) ?? windowElement).focus();
}

export function returnFocus(element: HTMLElement | null): void {
  if (element?.isConnected === true) {
    element.focus({ preventScroll: true });
  }
}

function isReachable(element: HTMLElement): boolean {
  return element.closest('[hidden]') == null && getComputedStyle(element).visibility !== 'hidden';
}
