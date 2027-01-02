import { isMotionReduced } from '#source/client/page/dom';

async function afterAnimation(animation: Animation, onEnd: () => void): Promise<void> {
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

export function returnFocus(element: HTMLElement | null): void {
  if (element?.isConnected === true) {
    element.focus({ preventScroll: true });
  }
}
