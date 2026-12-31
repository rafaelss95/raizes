export function shownModal({ classNames, html, onClose, titleId }: ModalWindow): HTMLDialogElement {
  const modal = document.createElement('dialog');
  modal.className = 'modal-window';
  modal.classList.add(...classNames);
  modal.setAttribute('aria-labelledby', titleId);
  modal.setAttribute('tabindex', '-1');
  modal.innerHTML = html;
  let isBackdropPressed = false;
  modal.addEventListener('pointerdown', ({ target }) => {
    isBackdropPressed = target === modal;
  });
  modal.addEventListener('click', ({ target }) => {
    const isCloseButton = target instanceof Element && target.closest('[data-dismiss]') != null;
    if (isCloseButton || (isBackdropPressed && target === modal)) {
      modal.close();
    }
  });
  modal.addEventListener('close', () => {
    modal.remove();
    onClose();
  });
  modal.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });
  document.body.append(modal);
  modal.showModal();
  modal.focus({ preventScroll: true });
  return modal;
}

type ModalWindow = {
  classNames: ReadonlyArray<string>;
  html: string;
  onClose: () => void;
  titleId: string;
};
