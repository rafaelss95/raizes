import { elementOf } from '#source/client/page/dom';

const FIT_CLASS = 'fits-screen';
const HEIGHT_TOLERANCE_IN_PIXELS = 1;
const OPENING_TIME_IN_MILLISECONDS = 350;

export function startFitDialogs(): void {
  const observer = new MutationObserver(() => {
    setTimeout(fitDialogs, 0);
    setTimeout(fitDialogs, OPENING_TIME_IN_MILLISECONDS);
  });
  for (const id of ['filters-drawer', 'suggestion-modal', 'hypothesis-modal']) {
    observer.observe(elementOf(id, HTMLElement), {
      attributeFilter: ['class', 'hidden'],
      attributes: true,
      childList: true,
      subtree: true,
    });
  }
  addEventListener('resize', fitDialogs);
  document.addEventListener('input', () => {
    setTimeout(fitDialogs, 0);
  });
  fitDialogs();
}

function fitDialogs(): void {
  for (const dialog of document.querySelectorAll(
    '[data-element="filters-drawer"], .suggestion-box',
  )) {
    const isFitting = dialog.scrollHeight <= dialog.clientHeight + HEIGHT_TOLERANCE_IN_PIXELS;
    dialog.classList.toggle(FIT_CLASS, isFitting);
  }
}
