export function closestElement(event: Event, selector: string): HTMLElement | null {
  const { target } = event;
  const element = target instanceof Element ? target.closest(selector) : null;
  return element instanceof HTMLElement ? element : null;
}

export function ignoreFailure(): null {
  return null;
}

export function isHidden(element: Element): boolean {
  return element.hasAttribute('hidden');
}

export function isInside(container: Node, event: Event): boolean {
  return event.target instanceof Node && container.contains(event.target);
}
