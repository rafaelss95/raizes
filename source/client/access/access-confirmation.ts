import { confirmationHtml } from '#source/client/access/access-markup';
import { shownDialog } from '#source/client/access/access-shell';

export function askToConfirm(title: string, text: string, confirm: () => void): void {
  const html = confirmationHtml(title, text);
  const confirmation = shownDialog(html, 'access-confirm-title', 'access-confirm-text');
  confirmation.setAttribute('role', 'alertdialog');
  confirmation.addEventListener('click', ({ target }) => {
    if (target instanceof Element && target.closest('[data-element="access-confirm"]') != null) {
      confirmation.close();
      confirm();
    }
  });
}
