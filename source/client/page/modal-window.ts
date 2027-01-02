export function shownModal({ classNames, ...modalWindow }: ModalWindow): HTMLDialogElement {
  const modal = shownDialog({ ...modalWindow, classNames: ['modal-window', ...classNames] });
  modal.setAttribute('tabindex', '-1');
  modal.focus({ preventScroll: true });
  return modal;
}

function shownDialog({ classNames, html, onClose, titleId }: ShownDialog): HTMLDialogElement {
  const dialog = document.createElement('dialog');
  dialog.classList.add(...classNames);
  dialog.setAttribute('aria-labelledby', titleId);
  dialog.innerHTML = html;
  let isBackdropPressed = false;
  dialog.addEventListener('pointerdown', ({ target }) => {
    isBackdropPressed = target === dialog;
  });
  dialog.addEventListener('click', ({ target }) => {
    const isCloseButton = target instanceof Element && target.closest('[data-dismiss]') != null;
    if (isCloseButton || (isBackdropPressed && target === dialog)) {
      dialog.close();
    }
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    onClose?.();
  });
  dialog.addEventListener('keydown', (event) => event.stopPropagation());
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

type ModalWindow = {
  classNames: ReadonlyArray<string>;
  html: string;
  onClose: () => void;
  titleId: string;
};

type ShownDialog = Omit<ModalWindow, 'onClose'> & Partial<Pick<ModalWindow, 'onClose'>>;
