export function startDismissal(windowElement: HTMLElement, close: () => void): void {
  windowElement.addEventListener('click', ({ target }) => {
    if (
      target instanceof Element &&
      (target === windowElement || target.closest('[data-dismiss]'))
    ) {
      close();
    }
  });
  document.addEventListener('keydown', ({ defaultPrevented: isAnswered, key }) => {
    if (key === 'Escape' && !isAnswered) {
      close();
    }
  });
}
