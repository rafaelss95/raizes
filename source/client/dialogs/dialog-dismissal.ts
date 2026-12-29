export function startDismissal(dialog: HTMLElement, close: () => void): void {
  dialog.addEventListener('click', ({ target }) => {
    if (target instanceof Element && (target === dialog || target.closest('[data-dismiss]'))) {
      close();
    }
  });
  document.addEventListener('keydown', ({ key }) => {
    if (key === 'Escape') {
      close();
    }
  });
}
