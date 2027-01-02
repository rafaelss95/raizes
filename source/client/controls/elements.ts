import { tellFailure } from '#source/client/site-failures/failure-listener';

export function closestElement(event: Event, selector: string): HTMLElement | null {
  const { target } = event;
  const element = target instanceof Element ? target.closest(selector) : null;
  return element instanceof HTMLElement ? element : null;
}

export function ignoreFailure(failure: unknown = null): null {
  tellFailure(failure);
  return null;
}

export function isHidden(element: Element): boolean {
  return element.hasAttribute('hidden');
}

export function isInside(container: Node, event: Event): boolean {
  return event.target instanceof Node && container.contains(event.target);
}

export function pressedButton({ target }: Event): HTMLButtonElement | null {
  return target instanceof Element ? target.closest('button') : null;
}
