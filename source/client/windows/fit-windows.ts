import { elementOf } from '#source/client/page/dom';

const FIT_CLASS = 'fits-screen';
const HEIGHT_TOLERANCE_IN_PIXELS = 1;
const OPENING_TIME_IN_MILLISECONDS = 350;

export function startFitWindows(): void {
  const observer = new MutationObserver(() => {
    setTimeout(fitWindows, 0);
    setTimeout(fitWindows, OPENING_TIME_IN_MILLISECONDS);
  });
  for (const id of ['filters-place', 'suggestion-modal', 'hypothesis-modal']) {
    observer.observe(elementOf(id, HTMLElement), {
      attributeFilter: ['class', 'data-open', 'hidden'],
      attributes: true,
      childList: true,
      subtree: true,
    });
  }
  addEventListener('resize', fitWindows);
  document.addEventListener('input', () => {
    setTimeout(fitWindows, 0);
  });
  fitWindows();
}

function fitWindows(): void {
  for (const windowElement of document.querySelectorAll(
    '[data-element="filters-drawer"], .suggestion-box',
  )) {
    const isFitting =
      windowElement.scrollHeight <= windowElement.clientHeight + HEIGHT_TOLERANCE_IN_PIXELS;
    windowElement.classList.toggle(FIT_CLASS, isFitting);
  }
}
