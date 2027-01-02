import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { AccessEmail, SentTerm } from '#source/client/access/access-client';
import type { AccessScreen, ChangeAnswer } from '#source/client/access/access-run';
import {
  allowEmail,
  blockEmail,
  cancelCalendarLink,
  changeAccess,
  linkPerson,
  loadAccessEmails,
  loadRole,
} from '#source/client/access/access-client';
import { chosenAccess, chosenPersonId, PERSON_SELECT } from '#source/client/access/access-form';
import {
  accessHtml,
  addFootHtml,
  addFormHtml,
  emailListHtml,
  entryFootHtml,
  entryHtml,
  listFootHtml,
  loadingHtml,
  NEW_SCREEN,
  retryHtml,
  screenTitleHtml,
  titleHtml,
} from '#source/client/access/access-markup';
import { DEFAULT_DAY_COUNT, KEPT_TERM } from '#source/client/access/access-options';
import {
  emailsById,
  readersFrom,
  sortedEmails,
  takenPersonIds,
} from '#source/client/access/access-order';
import {
  LOG_SCREEN,
  profileOfScreen,
  PROFILES_SCREEN,
} from '#source/client/access/access-profiles';
import { isBusy, isOpen, opened, run } from '#source/client/access/access-run';
import {
  bodyElement,
  show,
  showProfileFields,
  showStatus,
  StatusTone,
} from '#source/client/access/access-shell';
import { switchBranch } from '#source/client/access/branch-choice';
import { nameOf } from '#source/client/access/entry-name';
import { askAboutEntry } from '#source/client/access/entry-questions';
import {
  changeDraft,
  isManagementScreen,
  managementScreen,
  previewDraft,
  saveDraft,
} from '#source/client/access/management-screens';
import {
  closedWindow,
  openedWindow,
  openWindows,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure, pressedButton } from '#source/client/controls/elements';
import { closeSelects, enhanceSelect } from '#source/client/controls/select-menu';
import { elementOf } from '#source/client/page/dom';
import { shownDialog } from '#source/client/page/modal-window';
import { setReservedReaders } from '#source/client/scenes/documents/reserved-readers';
import { accessAnswerTexts } from '#source/client/texts/access-role-texts';
import {
  accessChangedText,
  accessTexts,
  blockedEmailText,
  canceledCalendarText,
  linkedPersonText,
} from '#source/client/texts/access-texts';
import {
  AccessProfile,
  givenProfileOrNull,
  isGuestProfile,
  isOwnerProfile,
} from '#source/infrastructure/access-profile';
import { startProfiles } from '#source/infrastructure/profile-permissions';

const LIST_SCREEN = '';
const PROFILE_SELECT = 'access-profile';
const check = { count: 0 };
const refreshedScreens = new Set([LIST_SCREEN, LOG_SCREEN]);

export function openAccess(shown = LIST_SCREEN): void {
  if (opened.screen != null) {
    return;
  }
  const windowElement = shownDialog({
    classNames: ['access-window'],
    html: accessHtml(),
    textId: 'access-status',
    titleId: 'access-title',
  });
  const screen: AccessScreen = {
    changes: [],
    emails: new Map<string, AccessEmail>(),
    isLoaded: false,
    profiles: startProfiles,
    shown,
    windowElement,
  };
  opened.screen = screen;
  openedWindow(WindowName.ACCESS, shown);
  windowElement.addEventListener('close', () => {
    opened.screen = null;
    closedWindow(WindowName.ACCESS);
  });
  windowElement.addEventListener('submit', (event) => {
    event.preventDefault();
    run(screen, accessTexts.saving, addEmail);
  });
  windowElement.addEventListener('click', (event) => {
    const button = pressedButton(event);
    if (button != null) {
      pressButton(screen, button.dataset);
    }
  });
  windowElement.addEventListener('change', ({ target }) => {
    if (target instanceof HTMLElement && changeDraft(screen, target)) {
      draw(screen);
    } else if (target instanceof HTMLSelectElement) {
      chooseOption(screen, target);
    } else if (target instanceof HTMLInputElement) {
      switchBranch(screen, target, { draw, finish: finishChange });
    }
  });
  bodyElement().innerHTML = loadingHtml();
  run(screen, '', loadList);
}

export function startAccess(): void {
  registerPageActions({ openAccess });
  registerWindow(WindowName.ACCESS, {
    close: closeAccess,
    open: (value) => {
      if (opened.screen == null) {
        openedWindow(WindowName.ACCESS, value);
        openForOwner(value).catch(ignoreFailure);
      } else {
        goTo(opened.screen, value);
      }
    },
  });
}

async function addEmail(screen: AccessScreen): Promise<void> {
  const input = elementOf('access-email', HTMLInputElement);
  input.removeAttribute('aria-invalid');
  const { entry, failure } = await allowEmail(input.value, chosenAccess());
  if (!isOpen(screen)) {
    return;
  } else if (failure != null || entry == null) {
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    showStatus(failure ?? accessAnswerTexts.failure, StatusTone.FAILURE);
    return;
  }
  screen.emails.set(entry.id, { ...entry, addedAt: new Date().toISOString() });
  if (screen.shown === NEW_SCREEN) {
    goTo(screen, LIST_SCREEN);
  }
  showStatus(accessTexts.allowed, StatusTone.SUCCESS);
}

function changeTerm(screen: AccessScreen, entry: AccessEmail, access: SentTerm): void {
  run(screen, accessTexts.saving, async () => {
    const { expiresAt, failure } = await changeAccess(entry.email, access);
    const { profile } = access;
    const isGuest = isGuestProfile(profile);
    finishChange(
      screen,
      {
        ...entry,
        branches: [],
        expiresAt,
        hasCalendarLink: entry.hasCalendarLink && !isGuest,
        personId: isGuest ? null : entry.personId,
        profile,
      },
      { failure, text: accessChangedText(nameOf(entry), profile) },
    );
  });
}

function cancelCalendar(screen: AccessScreen, entry: AccessEmail): void {
  run(screen, accessTexts.saving, async () => {
    const failure = await cancelCalendarLink(entry.email);
    const text = canceledCalendarText(nameOf(entry));
    finishChange(screen, { ...entry, hasCalendarLink: false }, { failure, text });
  });
}

function chooseOption(screen: AccessScreen, select: HTMLSelectElement): void {
  const { element } = select.dataset;
  const entry = screen.emails.get(screen.shown);
  if (entry == null) {
    if (element === PROFILE_SELECT) {
      showProfileFields(select);
    }
  } else if (isBusy(screen)) {
    draw(screen);
  } else if (element === PERSON_SELECT) {
    savePerson(screen, { ...entry, personId: chosenPersonId(select) });
  } else if (element === PROFILE_SELECT) {
    chooseProfile(screen, entry, select.value);
  } else if (select.value !== KEPT_TERM) {
    changeTerm(screen, entry, { dayCount: numberFrom(select.value), profile: AccessProfile.GUEST });
  }
}

function chooseProfile(screen: AccessScreen, entry: AccessEmail, value: string): void {
  const profile = givenProfileOrNull(value);
  if (profile != null) {
    const dayCount = isGuestProfile(profile) ? DEFAULT_DAY_COUNT : null;
    changeTerm(screen, entry, { dayCount, profile });
  }
}

function closeAccess(): void {
  check.count += 1;
  closedWindow(WindowName.ACCESS);
  for (const windowElement of document.querySelectorAll<HTMLDialogElement>('.access-window')) {
    windowElement.close();
  }
}

function draw(screen: AccessScreen): void {
  const { emails, profiles, shown } = screen;
  setReservedReaders(readersFrom([...emails.values()], profiles));
  const management = managementScreen(screen);
  const entry = emails.get(shown);
  const focusedId = document.activeElement?.id ?? '';
  closeSelects();
  if (shown === NEW_SCREEN) {
    show(screenTitleHtml(accessTexts.allow), addFormHtml(takenPersonIds(emails)), addFootHtml());
  } else if (management != null) {
    show(management.heading, management.body, management.foot);
  } else if (entry == null) {
    show(titleHtml(), emailListHtml(sortedEmails(emails)), listFootHtml());
  } else {
    show(
      screenTitleHtml(nameOf(entry)),
      entryHtml(entry, takenPersonIds(emails), profiles),
      entryFootHtml(entry),
    );
  }
  for (const select of bodyElement().querySelectorAll('select')) {
    enhanceSelect(select, select.dataset.element === PERSON_SELECT);
  }
  if (focusedId.length > 0) {
    screen.windowElement.querySelector<HTMLElement>(`[id="${focusedId}"]`)?.focus();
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
  const isKnown = shown === NEW_SCREEN || isManagementScreen(shown) || screen.emails.has(shown);
  Object.assign(screen, { shown: isKnown ? shown : LIST_SCREEN });
  openedWindow(WindowName.ACCESS, screen.shown);
  if (!screen.isLoaded) {
    return;
  }
  draw(screen);
  showStatus('', StatusTone.NEUTRAL);
  bodyElement().scrollTo(0, 0);
  const row = screen.windowElement.querySelector<HTMLElement>(`[id="access-row-${left}"]`);
  (row ?? elementOf('access-title', HTMLElement)).focus();
  if (screen.shown === LOG_SCREEN) {
    run(screen, accessTexts.refreshing, refreshList);
  }
}

async function loadList(screen: AccessScreen): Promise<void> {
  const { emails, failure, changes, profiles } = await loadAccessEmails();
  if (!isOpen(screen)) {
    return;
  } else if (failure != null) {
    show(titleHtml(), retryHtml(), '');
    showStatus(failure, StatusTone.FAILURE);
    return;
  }
  Object.assign(screen, { changes, emails: emailsById(emails), isLoaded: true, profiles });
  goTo(screen, screen.shown);
}

async function openForOwner(value: string): Promise<void> {
  check.count += 1;
  const { count } = check;
  const { failure, profile } = await loadRole();
  if (count !== check.count) {
    return;
  }
  if (failure == null && isOwnerProfile(profile) && openWindows().has(WindowName.ACCESS)) {
    openAccess(value);
  } else {
    closedWindow(WindowName.ACCESS);
  }
}

function pressButton(screen: AccessScreen, dataset: DOMStringMap): void {
  const { accessBack, accessOpen, accessRefresh, accessRetry } = dataset;
  const entry = screen.emails.get(screen.shown);
  if (accessRetry != null) {
    run(screen, accessTexts.loading, loadList);
  } else if (accessRefresh != null) {
    run(screen, accessTexts.refreshing, refreshList);
  } else if (accessBack != null) {
    goTo(screen, profileOfScreen(screen.shown) == null ? LIST_SCREEN : PROFILES_SCREEN);
  } else if (accessOpen != null) {
    goTo(screen, accessOpen);
  } else if (entry != null && !isBusy(screen)) {
    askAboutEntry(dataset, entry, {
      cancelCalendar: () => cancelCalendar(screen, entry),
      remove: () => run(screen, accessTexts.saving, () => removeEmail(screen, entry)),
    });
  } else {
    pressProfileButton(screen, dataset);
  }
}

function pressProfileButton(screen: AccessScreen, dataset: DOMStringMap): void {
  if (dataset.accessPreview != null) {
    previewDraft(screen);
  } else if (dataset.accessSave != null) {
    saveDraft(screen, () => draw(screen));
  }
}

async function refreshList(screen: AccessScreen): Promise<void> {
  const { emails, failure, changes } = await loadAccessEmails();
  if (!isOpen(screen)) {
    return;
  } else if (failure != null) {
    showStatus(failure, StatusTone.FAILURE);
    return;
  }
  Object.assign(screen, { changes, emails: emailsById(emails) });
  if (refreshedScreens.has(screen.shown)) {
    draw(screen);
    showStatus(accessTexts.refreshed, StatusTone.SUCCESS);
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

function savePerson(screen: AccessScreen, entry: AccessEmail): void {
  run(screen, accessTexts.saving, async () => {
    const failure = await linkPerson(entry.email, entry.personId);
    const text = linkedPersonText(entry.email, entry.personId != null);
    finishChange(screen, entry, { failure, text });
  });
}
