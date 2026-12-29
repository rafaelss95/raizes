import type { AccessEmail } from '#source/client/access/access-client';
import { allowEmail, blockEmail, loadAccessEmails } from '#source/client/access/access-client';
import {
  accessDialogHtml,
  confirmationHtml,
  emailListHtml,
  retryHtml,
} from '#source/client/access/access-markup';
import { ignoreFailure } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';
import { accessTexts, blockedEmailText, blockEmailText } from '#source/client/texts/access-texts';

enum StatusTone {
  FAILURE = 'failure',
  NEUTRAL = 'neutral',
  SUCCESS = 'success',
}

export { canManageAccess } from '#source/client/access/access-client';

export function openAccessDialog(): void {
  if (document.querySelector('.access-dialog') != null) {
    return;
  }
  const dialog = shownDialog(accessDialogHtml(), 'access-title', 'access-note');
  const screen = {
    dialog,
    emails: new Map<string, AccessEmail>(),
    input: elementOf('access-email', HTMLInputElement),
    list: elementOf('access-emails', HTMLElement),
    status: elementOf('access-status', HTMLElement),
    title: elementOf('access-title', HTMLElement),
  };
  elementOf('access-form', HTMLFormElement).addEventListener('submit', (event) => {
    event.preventDefault();
    run(screen, accessTexts.saving, addEmail);
  });
  screen.list.addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest('button') : null;
    if (button != null) {
      handleListButton(screen, button);
    }
  });
  run(screen, accessTexts.loading, loadList);
}

async function addEmail(screen: AccessScreen): Promise<void> {
  const { emails, input } = screen;
  const typedText = input.value;
  const { email, failure } = await allowEmail(typedText);
  if (failure != null) {
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    showStatus(screen, failure, StatusTone.FAILURE);
    return;
  }
  if (input.value === typedText) {
    input.value = '';
  }
  if (emails.size === 0) {
    await loadList(screen);
    if (emails.size === 0) {
      return;
    }
  } else {
    const addedAt = new Date().toISOString();
    emails.set(email, { addedAt, addedBy: null, email, isAdministrator: false });
    showEmails(screen);
  }
  showStatus(screen, accessTexts.allowed, StatusTone.SUCCESS);
}

function askToRemove(screen: AccessScreen, email: string): void {
  const html = confirmationHtml(blockEmailText(email));
  const confirmation = shownDialog(html, 'access-confirm-title', 'access-confirm-text');
  confirmation.setAttribute('role', 'alertdialog');
  confirmation.addEventListener('click', ({ target }) => {
    if (target instanceof Element && target.closest('[data-element="access-confirm"]') != null) {
      confirmation.close();
      run(screen, accessTexts.saving, () => removeEmail(screen, email));
    }
  });
}

async function finishAction(screen: AccessScreen, action: AccessAction): Promise<void> {
  try {
    await action(screen);
  } catch {
    showStatus(screen, accessTexts.failure, StatusTone.FAILURE);
  } finally {
    screen.dialog.removeAttribute('aria-busy');
  }
}

function handleListButton(screen: AccessScreen, button: HTMLButtonElement): void {
  const email = button.dataset.accessRemove;
  if (email == null) {
    run(screen, accessTexts.loading, loadList);
  } else if (!isBusy(screen)) {
    askToRemove(screen, email);
  }
}

function isBusy({ dialog }: AccessScreen): boolean {
  return dialog.hasAttribute('aria-busy');
}

async function loadList(screen: AccessScreen): Promise<void> {
  const { emails, failure } = await loadAccessEmails();
  if (failure != null) {
    showList(screen, retryHtml());
    showStatus(screen, failure, StatusTone.FAILURE);
    return;
  }
  for (const entry of emails) {
    screen.emails.set(entry.email, entry);
  }
  showEmails(screen);
  showStatus(screen, '', StatusTone.NEUTRAL);
}

async function removeEmail(screen: AccessScreen, email: string): Promise<void> {
  const failure = await blockEmail(email);
  if (failure != null) {
    showStatus(screen, failure, StatusTone.FAILURE);
    return;
  }
  screen.emails.delete(email);
  showEmails(screen);
  showStatus(screen, blockedEmailText(email), StatusTone.SUCCESS);
  screen.title.focus();
}

function run(screen: AccessScreen, text: string, action: AccessAction): void {
  if (isBusy(screen)) {
    return;
  }
  screen.dialog.setAttribute('aria-busy', 'true');
  screen.input.removeAttribute('aria-invalid');
  showStatus(screen, text, StatusTone.NEUTRAL);
  finishAction(screen, action).catch(ignoreFailure);
}

function showEmails(screen: AccessScreen): void {
  const sorted = [...screen.emails.values()].toSorted(
    (one, other) =>
      Number(other.isAdministrator) - Number(one.isAdministrator) ||
      one.email.localeCompare(other.email),
  );
  showList(screen, emailListHtml(sorted));
}

function showList({ list }: AccessScreen, html: string): void {
  list.replaceChildren();
  list.insertAdjacentHTML('afterbegin', html);
}

function shownDialog(html: string, titleId: string, textId: string): HTMLDialogElement {
  const dialog = document.createElement('dialog');
  dialog.className = 'access-dialog';
  dialog.setAttribute('aria-describedby', textId);
  dialog.setAttribute('aria-labelledby', titleId);
  dialog.innerHTML = html;
  let isBackdropPressed = false;
  dialog.addEventListener('pointerdown', ({ target }) => {
    isBackdropPressed = target === dialog;
  });
  dialog.addEventListener('click', ({ target }) => {
    const isCloseButton =
      target instanceof Element && target.closest('[data-access-close]') != null;
    if (isCloseButton || (isBackdropPressed && target === dialog)) {
      dialog.close();
    }
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
  });
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

function showStatus(screen: AccessScreen, text: string, tone: StatusTone): void {
  const { status } = screen;
  status.dataset.tone = tone;
  status.replaceChildren(text);
}

type AccessAction = (screen: AccessScreen) => Promise<void>;

type AccessScreen = {
  dialog: HTMLDialogElement;
  emails: Map<string, AccessEmail>;
  input: HTMLInputElement;
  list: HTMLElement;
  status: HTMLElement;
  title: HTMLElement;
};
