import type { ReactNode } from 'react';
import type { Root } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { createRoot, hydrateRoot } from 'react-dom/client';

const roots = new WeakMap<Element, Root>();

export function showIn(element: Element, content: ReactNode): void {
  const root = roots.get(element) ?? createRoot(element);
  roots.set(element, root);
  flushSync(() => root.render(content));
}

export function wakeIn(element: Element, content: ReactNode): void {
  const root = hydrateRoot(element, content);
  roots.set(element, root);
  flushSync(() => root.render(content));
}

export function leaveRoot(element: Element): void {
  roots.get(element)?.unmount();
  roots.delete(element);
}
