export function startDismissal(dialog: HTMLElement, close: () => void): void {
  dialog.addEventListener('click', ({ target }) => {
    if (target instanceof Element && (target === dialog || target.closest('[data-dismiss]'))) {
      close();
    }
  });
  document.addEventListener('keydown', ({ defaultPrevented: isAnswered, key }) => {
    if (key === 'Escape' && !isAnswered) {
      close();
    }
  });
}
