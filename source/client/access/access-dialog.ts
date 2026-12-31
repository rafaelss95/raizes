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
  addFootHtml,
  addFormHtml,
  confirmationHtml,
  DEFAULT_DAY_COUNT,
  emailListHtml,
  entryFootHtml,
  entryHtml,
  KEPT_TERM,
  listFootHtml,
  loadingHtml,
  nameOf,
  retryHtml,
  screenTitleHtml,
  titleHtml,
} from '#source/client/access/access-markup';
import {
  bodyElement,
  show,
  showKindFields,
  shownDialog,
  showStatus,
  StatusTone,
} from '#source/client/access/access-shell';
import {
  closedWindow,
  openedWindow,
  openWindows,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { closeSelects, enhanceSelect } from '#source/client/controls/select-menu';
import { elementOf } from '#source/client/page/dom';
import {
  accessChangedText,
  accessTexts,
  blockedEmailText,
  blockEmailText,
  linkedPersonText,
} from '#source/client/texts/access-texts';
import { AccessKind, accessKindOrNull, isGuestKind } from '#source/infrastructure/access-kind';

const LIST_SCREEN = '';
const NEW_SCREEN = 'new';
const PERSON_SELECT = 'access-person';
const REFRESH_INTERVAL_IN_MILLISECONDS = 60_000;
const check = { count: 0 };
const opened: OpenedScreen = { screen: null };

export function openAccessDialog(shown = LIST_SCREEN): void {
  if (opened.screen != null) {
    return;
  }
  const dialog = shownDialog(accessDialogHtml(), 'access-title', 'access-status');
  const screen: AccessScreen = {
    dialog,
    emails: new Map<string, AccessEmail>(),
    isLoaded: false,
    shown,
  };
  opened.screen = screen;
  openedWindow(WindowName.ACCESS, shown);
  const refreshing = setInterval(() => {
    refreshList(screen).catch(ignoreFailure);
  }, REFRESH_INTERVAL_IN_MILLISECONDS);
  dialog.addEventListener('close', () => {
    clearInterval(refreshing);
    opened.screen = null;
    closedWindow(WindowName.ACCESS);
  });
  dialog.addEventListener('submit', (event) => {
    event.preventDefault();
    run(screen, accessTexts.saving, addEmail);
  });
  dialog.addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest('button') : null;
    if (button != null) {
      pressButton(screen, button.dataset);
    }
  });
  dialog.addEventListener('change', ({ target }) => {
    if (target instanceof HTMLSelectElement) {
      chooseOption(screen, target);
    }
  });
  bodyElement().innerHTML = loadingHtml();
  run(screen, '', loadList);
}

export function startAccessDialog(): void {
  registerPageActions({
    openAccess: () => {
      openAccessDialog();
    },
  });
  registerWindow(WindowName.ACCESS, {
    close: closeAccessDialogs,
    open: (value) => {
      if (opened.screen == null) {
        openedWindow(WindowName.ACCESS, value);
        openForAdministrator(value).catch(ignoreFailure);
      } else {
        goTo(opened.screen, value);
      }
    },
  });
}

async function addEmail(screen: AccessScreen): Promise<void> {
  const input = elementOf('access-email', HTMLInputElement);
  const { value: kind } = elementOf('access-kind', HTMLSelectElement);
  const isGuest = isGuestKind(kind);
  input.removeAttribute('aria-invalid');
  const { entry, failure } = await allowEmail(input.value, {
    dayCount: isGuest ? numberFrom(elementOf('access-term', HTMLSelectElement).value) : null,
    kind: isGuest ? AccessKind.GUEST : AccessKind.FAMILY,
    personId: isGuest ? null : chosenPersonId(elementOf(PERSON_SELECT, HTMLSelectElement)),
  });
  if (!isOpen(screen)) {
    return;
  } else if (failure != null || entry == null) {
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    showStatus(failure ?? accessTexts.failure, StatusTone.FAILURE);
    return;
  }
  screen.emails.set(entry.id, { ...entry, addedAt: new Date().toISOString() });
  if (screen.shown === NEW_SCREEN) {
    goTo(screen, LIST_SCREEN);
  }
  showStatus(accessTexts.allowed, StatusTone.SUCCESS);
}

function askToRemove(screen: AccessScreen, entry: AccessEmail): void {
  const html = confirmationHtml(blockEmailText(entry.email));
  const confirmation = shownDialog(html, 'access-confirm-title', 'access-confirm-text');
  confirmation.setAttribute('role', 'alertdialog');
  confirmation.addEventListener('click', ({ target }) => {
    if (target instanceof Element && target.closest('[data-element="access-confirm"]') != null) {
      confirmation.close();
      run(screen, accessTexts.saving, () => removeEmail(screen, entry));
    }
  });
}

function changeTerm(screen: AccessScreen, entry: AccessEmail, access: SentTerm): void {
  run(screen, accessTexts.saving, async () => {
    const { expiresAt, failure } = await changeAccess(entry.email, access);
    const { kind } = access;
    const personId = isGuestKind(kind) ? null : entry.personId;
    finishChange(
      screen,
      { ...entry, expiresAt, kind, personId },
      { failure, text: accessChangedText(entry.email, kind) },
    );
  });
}

function chooseOption(screen: AccessScreen, select: HTMLSelectElement): void {
  const { element } = select.dataset;
  const entry = screen.emails.get(screen.shown);
  if (entry == null) {
    if (element === 'access-kind') {
      showKindFields(select);
    }
  } else if (isBusy(screen)) {
    draw(screen);
  } else if (element === PERSON_SELECT) {
    savePerson(screen, { ...entry, personId: chosenPersonId(select) });
  } else if (element === 'access-kind') {
    const kind = accessKindOrNull(select.value) ?? entry.kind;
    changeTerm(screen, entry, { dayCount: isGuestKind(kind) ? DEFAULT_DAY_COUNT : null, kind });
  } else if (select.value !== KEPT_TERM) {
    changeTerm(screen, entry, { dayCount: numberFrom(select.value), kind: AccessKind.GUEST });
  }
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

function draw(screen: AccessScreen): void {
  const { emails, shown } = screen;
  const entry = emails.get(shown);
  const focusedId = document.activeElement?.id ?? '';
  closeSelects();
  if (shown === NEW_SCREEN) {
    show(screenTitleHtml(accessTexts.allow), addFormHtml(takenPersonIds(screen)), addFootHtml());
  } else if (entry == null) {
    show(titleHtml(), emailListHtml(sortedEmails(screen)), listFootHtml());
  } else {
    show(
      screenTitleHtml(nameOf(entry)),
      entryHtml(entry, takenPersonIds(screen)),
      entryFootHtml(entry),
    );
  }
  for (const select of bodyElement().querySelectorAll('select')) {
    enhanceSelect(select, select.dataset.element === PERSON_SELECT);
  }
  if (focusedId.length > 0) {
    screen.dialog.querySelector<HTMLElement>(`[id="${focusedId}"]`)?.focus();
  }
}

function emailsById(emails: ReadonlyArray<AccessEmail>): Map<string, AccessEmail> {
  return new Map(emails.map((entry) => [entry.id, entry]));
}

async function finishAction(screen: AccessScreen, action: AccessAction): Promise<void> {
  try {
    await action(screen);
  } catch {
    if (isOpen(screen)) {
      showStatus(accessTexts.failure, StatusTone.FAILURE);
    }
  } finally {
    screen.dialog.removeAttribute('aria-busy');
  }
}

function finishChange(
  screen: AccessScreen,
  entry: AccessEmail,
  { failure, text }: ChangeAnswer,
): void {
  if (!isOpen(screen)) {
    return;
  } else if (failure == null) {
    screen.emails.set(entry.id, entry);
  }
  if (screen.shown === entry.id) {
    draw(screen);
  }
  showStatus(failure ?? text, failure == null ? StatusTone.SUCCESS : StatusTone.FAILURE);
}

function goTo(screen: AccessScreen, shown: string): void {
  const { shown: left } = screen;
  const isKnown = shown === NEW_SCREEN || screen.emails.has(shown);
  Object.assign(screen, { shown: isKnown ? shown : LIST_SCREEN });
  openedWindow(WindowName.ACCESS, screen.shown);
  if (!screen.isLoaded) {
    return;
  }
  draw(screen);
  showStatus('', StatusTone.NEUTRAL);
  bodyElement().scrollTo(0, 0);
  const row = screen.dialog.querySelector<HTMLElement>(`[id="access-row-${left}"]`);
  (row ?? elementOf('access-title', HTMLElement)).focus();
}

function isBusy({ dialog }: AccessScreen): boolean {
  return dialog.hasAttribute('aria-busy');
}

function isOpen(screen: AccessScreen): boolean {
  return opened.screen === screen;
}

async function loadList(screen: AccessScreen): Promise<void> {
  const { emails, failure } = await loadAccessEmails();
  if (!isOpen(screen)) {
    return;
  } else if (failure != null) {
    show(titleHtml(), retryHtml(), '');
    showStatus(failure, StatusTone.FAILURE);
    return;
  }
  Object.assign(screen, { emails: emailsById(emails), isLoaded: true });
  goTo(screen, screen.shown);
}

async function openForAdministrator(value: string): Promise<void> {
  check.count += 1;
  const { count } = check;
  const isAdministrator = await canManageAccess();
  if (count !== check.count) {
    return;
  }
  if (isAdministrator && openWindows().has(WindowName.ACCESS)) {
    openAccessDialog(value);
  } else {
    closedWindow(WindowName.ACCESS);
  }
}

function pressButton(screen: AccessScreen, dataset: DOMStringMap): void {
  const { accessAdd, accessBack, accessOpen, accessRemove, accessRetry } = dataset;
  const entry = screen.emails.get(screen.shown);
  if (accessRetry != null) {
    run(screen, accessTexts.loading, loadList);
  } else if (accessAdd != null) {
    goTo(screen, NEW_SCREEN);
  } else if (accessBack != null) {
    goTo(screen, LIST_SCREEN);
  } else if (accessOpen != null) {
    goTo(screen, accessOpen);
  } else if (accessRemove != null && entry != null && !isBusy(screen)) {
    askToRemove(screen, entry);
  }
}

async function refreshList(screen: AccessScreen): Promise<void> {
  if (document.hidden || isBusy(screen) || !screen.isLoaded || screen.shown !== LIST_SCREEN) {
    return;
  }
  const { emails, failure } = await loadAccessEmails();
  if (failure == null && isOpen(screen) && !isBusy(screen)) {
    Object.assign(screen, { emails: emailsById(emails) });
    if (screen.shown === LIST_SCREEN) {
      draw(screen);
    }
  }
}

async function removeEmail(screen: AccessScreen, { email, id }: AccessEmail): Promise<void> {
  const failure = await blockEmail(email);
  if (!isOpen(screen)) {
    return;
  } else if (failure != null) {
    showStatus(failure, StatusTone.FAILURE);
    return;
  }
  screen.emails.delete(id);
  if (screen.shown === id || screen.shown === LIST_SCREEN) {
    goTo(screen, LIST_SCREEN);
  }
  showStatus(blockedEmailText(email), StatusTone.SUCCESS);
}

function run(screen: AccessScreen, text: string, action: AccessAction): void {
  if (isBusy(screen)) {
    return;
  }
  screen.dialog.setAttribute('aria-busy', 'true');
  showStatus(text, StatusTone.NEUTRAL);
  finishAction(screen, action).catch(ignoreFailure);
}

function savePerson(screen: AccessScreen, entry: AccessEmail): void {
  run(screen, accessTexts.saving, async () => {
    const failure = await linkPerson(entry.email, entry.personId);
    const text = linkedPersonText(entry.email, entry.personId != null);
    finishChange(screen, entry, { failure, text });
  });
}

function sortedEmails({ emails }: AccessScreen): ReadonlyArray<AccessEmail> {
  return [...emails.values()].toSorted(
    (one, other) =>
      Number(other.isAdministrator) - Number(one.isAdministrator) ||
      Number(other.isOnline) - Number(one.isOnline) ||
      nameOf(one).localeCompare(nameOf(other), 'pt-BR'),
  );
}

function takenPersonIds({ emails }: AccessScreen): ReadonlySet<string> {
  return new Set(
    [...emails.values()].flatMap(({ isAdministrator, personId }) =>
      isAdministrator && personId != null ? [personId] : [],
    ),
  );
}

type AccessAction = (screen: AccessScreen) => Promise<void>;

type AccessScreen = {
  dialog: HTMLDialogElement;
  emails: Map<string, AccessEmail>;
  isLoaded: boolean;
  shown: string;
};

type ChangeAnswer = { failure: string | null; text: string };

type OpenedScreen = { screen: AccessScreen | null };
