import type { OpenWindows } from '#source/client/app/open-windows';

export function stackWindows(openWindows: OpenWindows): void {
  for (const [index, name] of [...openWindows.keys()].entries()) {
    document
      .querySelector<HTMLElement>(`[data-element="${name}-modal"]`)
      ?.style.setProperty('--window-order', String(index));
  }
}
