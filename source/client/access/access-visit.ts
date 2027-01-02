import type { AccessState, AccessVisit } from '#source/client/access/access-state';
import { loadAccessEmails, loadRole } from '#source/client/access/access-client';
import { emailsById } from '#source/client/access/access-order';
import { isListIn, LIST_SCREEN, LOG_SCREEN } from '#source/client/access/access-places';
import { currentProfile } from '#source/client/access/access-role';
import { AccessReach } from '#source/client/access/access-state';
import { closeWindow, openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { Store } from '#source/client/app/store';
import { ignoreFailure } from '#source/client/controls/elements';
import { StatusTone } from '#source/client/design-system/settings-window';
import { accessAnswerTexts } from '#source/client/texts/access-role-texts';
import { accessTexts } from '#source/client/texts/access-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { startProfiles } from '#source/infrastructure/profile-permissions';

const startState: AccessState = {
  changes: [],
  emails: new Map(),
  hasFailed: false,
  isBusy: false,
  isClosed: false,
  isLoaded: false,
  profiles: startProfiles,
  reach: AccessReach.NONE,
  status: { screen: LIST_SCREEN, text: '', tone: StatusTone.NEUTRAL },
};
const refreshedScreens = new Set([LIST_SCREEN, LOG_SCREEN]);

export function changeVisit(visit: AccessVisit, changes: Partial<AccessState>): void {
  visit.change({ ...visit.current(), ...changes });
}

export async function enterAccess(visit: AccessVisit): Promise<void> {
  const reach = await knownReach();
  if (visit.current().isClosed) {
    return;
  }
  switch (reach) {
    case AccessReach.ALL:
      changeVisit(visit, { reach });
      run(visit, '', loadList);
      return;
    case AccessReach.GUESTS:
      changeVisit(visit, { isLoaded: true, reach });
      return;
    case AccessReach.NONE:
      closeWindow(WindowName.ACCESS);
  }
}

export function enterScreen(visit: AccessVisit, shown: string): void {
  const { isLoaded, status } = visit.current();
  if (!isLoaded) {
    return;
  } else if (status.screen !== shown) {
    showStatus(visit, '', StatusTone.NEUTRAL);
  }
  if (shown === LOG_SCREEN) {
    refreshAccess(visit);
  }
}

export function goTo(visit: AccessVisit, shown: string): void {
  if (!visit.current().isClosed) {
    showWindow(WindowName.ACCESS, shown);
  }
}

export function leaveAccess(visit: AccessVisit): void {
  changeVisit(visit, { isClosed: true });
}

export function refreshAccess(visit: AccessVisit): void {
  run(visit, accessTexts.refreshing, refreshList);
}

export function retryAccess(visit: AccessVisit): void {
  run(visit, accessTexts.loading, loadList);
}

export function run(visit: AccessVisit, text: string, action: VisitAction): void {
  if (visit.current().isBusy) {
    return;
  }
  changeVisit(visit, { isBusy: true });
  showStatus(visit, text, StatusTone.NEUTRAL);
  finishAction(visit, action).catch(ignoreFailure);
}

export function shownScreen(): string {
  return openWindows().get(WindowName.ACCESS) ?? LIST_SCREEN;
}

export function showStatus(visit: AccessVisit, text: string, tone: StatusTone): void {
  changeVisit(visit, { status: { screen: shownScreen(), text, tone } });
}

export function startVisit(): AccessVisit {
  return new Store(startState);
}

async function finishAction(visit: AccessVisit, action: VisitAction): Promise<void> {
  try {
    await action(visit);
  } catch {
    showStatus(visit, accessAnswerTexts.failure, StatusTone.FAILURE);
  } finally {
    changeVisit(visit, { isBusy: false });
  }
}

async function knownReach(): Promise<AccessReach> {
  const known = reachOf(currentProfile());
  switch (known) {
    case AccessReach.ALL:
    case AccessReach.GUESTS:
      return known;
    case AccessReach.NONE: {
      const { failure, profile } = await loadRole();
      return failure == null ? reachOf(profile) : known;
    }
  }
}

async function loadList(visit: AccessVisit): Promise<void> {
  const { changes, emails, failure, profiles } = await loadAccessEmails();
  if (failure != null) {
    changeVisit(visit, { hasFailed: true });
    showStatus(visit, failure, StatusTone.FAILURE);
    return;
  }
  changeVisit(visit, { changes, emails: emailsById(emails), isLoaded: true, profiles });
  if (isListIn(visit.current(), shownScreen())) {
    goTo(visit, LIST_SCREEN);
  }
  showStatus(visit, '', StatusTone.NEUTRAL);
}

function reachOf(profile: AccessProfile): AccessReach {
  switch (profile) {
    case AccessProfile.ADMINISTRATOR:
      return AccessReach.GUESTS;
    case AccessProfile.FAMILY:
    case AccessProfile.GUEST:
      return AccessReach.NONE;
    case AccessProfile.OWNER:
      return AccessReach.ALL;
  }
}

async function refreshList(visit: AccessVisit): Promise<void> {
  const { changes, emails, failure } = await loadAccessEmails();
  if (failure != null) {
    showStatus(visit, failure, StatusTone.FAILURE);
    return;
  }
  changeVisit(visit, { changes, emails: emailsById(emails) });
  if (refreshedScreens.has(shownScreen())) {
    showStatus(visit, accessTexts.refreshed, StatusTone.SUCCESS);
  }
}

type VisitAction = (visit: AccessVisit) => Promise<void>;
