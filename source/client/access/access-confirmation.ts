import { confirmationHtml } from '#source/client/access/access-markup';
import { shownDialog } from '#source/client/page/modal-window';

export function askToConfirm(title: string, text: string, confirm: () => void): void {
  const confirmation = shownDialog({
    classNames: ['access-window'],
    html: confirmationHtml(title, text),
    textId: 'access-confirm-text',
    titleId: 'access-confirm-title',
  });
  confirmation.setAttribute('role', 'alertdialog');
  confirmation.addEventListener('click', ({ target }) => {
    if (target instanceof Element && target.closest('[data-element="access-confirm"]') != null) {
      confirmation.close();
      confirm();
    }
  });
}
