export function shownDialog({
  classNames,
  html,
  onClose,
  textId,
  titleId,
}: ShownDialog): HTMLDialogElement {
  const dialog = document.createElement('dialog');
  dialog.classList.add(...classNames);
  dialog.setAttribute('aria-labelledby', titleId);
  if (textId != null) {
    dialog.setAttribute('aria-describedby', textId);
  }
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

type DialogText = { textId?: string };

type ModalWindow = {
  classNames: ReadonlyArray<string>;
  html: string;
  onClose: () => void;
  titleId: string;
};

type ShownDialog = DialogText &
  Omit<ModalWindow, 'onClose'> &
  Partial<Pick<ModalWindow, 'onClose'>>;
