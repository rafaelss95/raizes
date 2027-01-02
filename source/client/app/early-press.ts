import { openWindows } from '#source/client/app/open-windows';

export function repeatEarlyPress(): void {
  const { dataset } = document.documentElement;
  const { earlyPress } = dataset;
  delete dataset.earlyPress;
  if (earlyPress == null || openWindows().size > 0) {
    return;
  }
  const name = CSS.escape(earlyPress);
  document
    .querySelector<HTMLElement>(`button[data-element="${name}"], button[data-view="${name}"]`)
    ?.click();
}
