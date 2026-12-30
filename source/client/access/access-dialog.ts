import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { AccessEmail, SentTerm } from '#source/client/access/access-client';
import {
  allowEmail,
  blockEmail,
  canManageAccess,
  changeAccess,
  linkPerson,
  loadAccessEmails,
} from '#source/client/access/access-client';
import {
  accessDialogHtml,
  confirmationHtml,
  DEFAULT_DAY_COUNT,
  emailListHtml,
  KEPT_TERM,
  retryHtml,
} from '#source/client/access/access-markup';
import {
  closedWindow,
  openedWindow,
  openWindows,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { ignoreFailure } from '#source/client/controls/elements';
import { enhanceSelect, syncSelects } from '#source/client/controls/select-menu';
import { elementOf } from '#source/client/page/dom';
import {
  accessChangedText,
  accessTexts,
  blockedEmailText,
  blockEmailText,
  linkedPersonText,
} from '#source/client/texts/access-texts';
import { AccessKind, accessKindOrNull, isGuestKind } from '#source/infrastructure/access-kind';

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
  openedWindow(WindowName.ACCESS);
  dialog.addEventListener('close', () => {
    closedWindow(WindowName.ACCESS);
  });
  const screen = {
    dialog,
    emails: new Map<string, AccessEmail>(),
    input: elementOf('access-email', HTMLInputElement),
    kind: elementOf('access-kind', HTMLSelectElement),
    list: elementOf('access-emails', HTMLElement),
    person: elementOf('access-person', HTMLSelectElement),
    status: elementOf('access-status', HTMLElement),
    term: elementOf('access-term', HTMLSelectElement),
    title: elementOf('access-title', HTMLElement),
  };
  enhanceSelect(screen.kind, false);
  enhanceSelect(screen.person, true);
  enhanceSelect(screen.term, false);
  screen.kind.addEventListener('change', () => {
    showKindFields(screen);
  });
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
  screen.list.addEventListener('change', ({ target }) => {
    if (target instanceof HTMLSelectElement) {
      changeEntry(screen, target);
    }
  });
  run(screen, accessTexts.loading, loadList);
}

const check = { count: 0 };

export function startAccessDialog(): void {
  registerWindow(WindowName.ACCESS, {
    close: closeAccessDialogs,
    open: () => {
      openedWindow(WindowName.ACCESS);
      openForAdministrator().catch(ignoreFailure);
    },
  });
}

async function addEmail(screen: AccessScreen): Promise<void> {
  const { emails, input, kind, person, term } = screen;
  const typedText = input.value;
  const isGuest = isGuestKind(kind.value);
  const { entry, failure } = await allowEmail(typedText, {
    dayCount: isGuest ? chosenDayCount(term) : null,
    kind: isGuest ? AccessKind.GUEST : AccessKind.FAMILY,
    personId: isGuest ? null : chosenPersonId(person),
  });
  if (failure != null || entry == null) {
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    showStatus(screen, failure ?? accessTexts.failure, StatusTone.FAILURE);
    return;
  }
  if (input.value === typedText) {
    input.value = '';
    person.value = '';
    syncSelects();
  }
  if (emails.size === 0) {
    await loadList(screen);
    if (emails.size === 0) {
      return;
    }
  } else {
    const addedAt = new Date().toISOString();
    emails.set(entry.email, { ...entry, addedAt });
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

function changeEntry(screen: AccessScreen, select: HTMLSelectElement): void {
  const { accessKind, accessPerson, accessTerm } = select.dataset;
  const email = [accessKind, accessPerson, accessTerm].find((address) => address != null) ?? '';
  const entry = screen.emails.get(email);
  if (entry == null) {
    return;
  }
  if (isBusy(screen)) {
    showEmails(screen);
  } else if (accessPerson != null) {
    changePerson(screen, entry, select);
  } else if (accessKind != null) {
    const kind = accessKindOrNull(select.value) ?? entry.kind;
    changeTerm(screen, entry, { dayCount: isGuestKind(kind) ? DEFAULT_DAY_COUNT : null, kind });
  } else if (select.value !== KEPT_TERM) {
    changeTerm(screen, entry, { dayCount: chosenDayCount(select), kind: AccessKind.GUEST });
  }
}

function changePerson(screen: AccessScreen, entry: AccessEmail, select: HTMLSelectElement): void {
  const personId = chosenPersonId(select);
  run(screen, accessTexts.saving, () => savePerson(screen, { ...entry, personId }));
}

function changeTerm(screen: AccessScreen, entry: AccessEmail, access: SentTerm): void {
  run(screen, accessTexts.saving, async () => {
    const { expiresAt, failure } = await changeAccess(entry.email, access);
    if (failure == null) {
      const { kind } = access;
      const personId = isGuestKind(kind) ? null : entry.personId;
      screen.emails.set(entry.email, { ...entry, expiresAt, kind, personId });
    }
    showEmails(screen);
    showStatus(
      screen,
      failure ?? accessChangedText(entry.email, access.kind),
      failure == null ? StatusTone.SUCCESS : StatusTone.FAILURE,
    );
  });
}

function chosenDayCount({ value }: HTMLSelectElement): number | null {
  return value.length === 0 ? null : numberFrom(value);
}

function chosenPersonId({ value }: HTMLSelectElement): string | null {
  return value.length === 0 ? null : value;
}

function closeAccessDialogs(): void {
  check.count += 1;
  closedWindow(WindowName.ACCESS);
  for (const dialog of document.querySelectorAll<HTMLDialogElement>('.access-dialog')) {
    dialog.close();
  }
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
  if (button.dataset.accessRetry != null) {
    run(screen, accessTexts.loading, loadList);
  } else if (email != null && !isBusy(screen)) {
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

async function openForAdministrator(): Promise<void> {
  check.count += 1;
  const { count } = check;
  const isAdministrator = await canManageAccess();
  if (count !== check.count) {
    return;
  }
  if (isAdministrator && openWindows().has(WindowName.ACCESS)) {
    openAccessDialog();
  } else {
    closedWindow(WindowName.ACCESS);
  }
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

async function savePerson(screen: AccessScreen, entry: AccessEmail): Promise<void> {
  const failure = await linkPerson(entry.email, entry.personId);
  if (failure != null) {
    showEmails(screen);
    showStatus(screen, failure, StatusTone.FAILURE);
    return;
  }
  screen.emails.set(entry.email, entry);
  showEmails(screen);
  showStatus(screen, linkedPersonText(entry.email, entry.personId != null), StatusTone.SUCCESS);
}

function showEmails(screen: AccessScreen): void {
  const sorted = [...screen.emails.values()].toSorted(
    (one, other) =>
      Number(other.isAdministrator) - Number(one.isAdministrator) ||
      one.email.localeCompare(other.email),
  );
  const focusedId = document.activeElement?.id ?? '';
  showList(screen, emailListHtml(sorted));
  for (const select of screen.list.querySelectorAll('select')) {
    enhanceSelect(select, select.dataset.accessPerson != null);
  }
  if (focusedId.length > 0) {
    screen.list.querySelector<HTMLElement>(`[id="${focusedId}"]`)?.focus();
  }
}

function showKindFields({ kind }: AccessScreen): void {
  const isGuest = isGuestKind(kind.value);
  elementOf('access-person-field', HTMLElement).hidden = isGuest;
  elementOf('access-term-field', HTMLElement).hidden = !isGuest;
  elementOf('access-hint', HTMLElement).textContent = isGuest
    ? accessTexts.guestNote
    : accessTexts.familyNote;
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
  kind: HTMLSelectElement;
  list: HTMLElement;
  person: HTMLSelectElement;
  status: HTMLElement;
  term: HTMLSelectElement;
  title: HTMLElement;
};
