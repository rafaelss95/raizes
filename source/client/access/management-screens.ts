import type { AccessEmail } from '#source/client/access/access-client';
import type { AccessScreen } from '#source/client/access/access-run';
import type { AccessChange } from '#source/infrastructure/access-log';
import type { ConfigurableProfile, Permissions } from '#source/infrastructure/profile-permissions';
import { changeProfile } from '#source/client/access/access-client';
import { nameOf, screenTitleHtml } from '#source/client/access/access-markup';
import {
  chosenPermissions,
  LOG_SCREEN,
  profileFootHtml,
  profileHtml,
  profileOfScreen,
  PROFILES_SCREEN,
  profilesHtml,
} from '#source/client/access/access-profiles';
import { isOpen, run } from '#source/client/access/access-run';
import { showStatus, StatusTone } from '#source/client/access/access-shell';
import { branchNamesText } from '#source/client/access/branch-switches';
import { startPreview } from '#source/client/access/profile-preview';
import { viewState } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { findPerson } from '#source/client/family/family-store';
import { escapedHtml } from '#source/client/page/dom';
import {
  accessChangeText,
  accessLogTexts,
  changedProfileText,
} from '#source/client/texts/access-log-texts';
import { accessProfileTexts } from '#source/client/texts/access-role-texts';
import { accessTexts } from '#source/client/texts/access-texts';
import { fullMomentText } from '#source/client/texts/moment-texts';
import { profileTexts } from '#source/client/texts/profile-texts';
import { EmptyDrawing, emptyListHtml } from '#source/client/windows/empty-list';
import { AccessAction } from '#source/infrastructure/access-log';
import { AccessProfile } from '#source/infrastructure/access-profile';
import {
  configurableProfiles,
  reservedReachOrNull,
  switchNames,
} from '#source/infrastructure/profile-permissions';

const drafts = new Map<ConfigurableProfile, Permissions>();

export function changeDraft(screen: AccessScreen, target: HTMLElement): boolean {
  const name = profileOfScreen(screen.shown);
  if (name == null) {
    return false;
  }
  const permissions = draftOf(screen, name);
  if (target instanceof HTMLInputElement) {
    const switchName = switchNames.find((each) => each === target.dataset.switch);
    if (switchName != null) {
      drafts.set(name, chosenPermissions(permissions, switchName, target.checked));
    }
  } else if (target instanceof HTMLSelectElement) {
    const reservedReach = reservedReachOrNull(target.value);
    if (reservedReach != null) {
      drafts.set(name, { ...permissions, reservedReach });
    }
  }
  return true;
}

export function isManagementScreen(shown: string): boolean {
  return [LOG_SCREEN, PROFILES_SCREEN].includes(shown) || profileOfScreen(shown) != null;
}

export function managementScreen(screen: AccessScreen): ManagementScreen | null {
  const { emails, changes, shown } = screen;
  const name = profileOfScreen(shown);
  if (name != null) {
    const people = peopleWith(screen, name).map((entry) => nameOf(entry));
    return {
      body: profileHtml(draftOf(screen, name), people),
      foot: profileFootHtml(hasDraft(screen, name)),
      heading: screenTitleHtml(accessProfileTexts[name]),
    };
  }
  switch (shown) {
    case LOG_SCREEN:
      return {
        body: logHtml(changes, new Map([...emails.values()].map((entry) => [entry.email, entry]))),
        foot: '',
        heading: screenTitleHtml(accessLogTexts.title),
      };
    case PROFILES_SCREEN: {
      const profiles = configurableProfiles.map((each) => ({
        count: peopleWith(screen, each).length,
        isDraft: hasDraft(screen, each),
        name: each,
        permissions: draftOf(screen, each),
      }));
      return {
        body: profilesHtml(profiles, peopleWith(screen, AccessProfile.GUEST).length),
        foot: '',
        heading: screenTitleHtml(profileTexts.title),
      };
    }
  }
  return null;
}

export function previewDraft(screen: AccessScreen): void {
  const profile = profileOfScreen(screen.shown);
  if (profile != null) {
    const entry = peopleWith(screen, profile).find(({ personId }) => personId != null);
    const permissions = draftOf(screen, profile);
    screen.windowElement.close();
    startPreview({
      branches: entry?.branches ?? [],
      permissions,
      personId: entry?.personId ?? viewState.rootId,
      profile,
    });
  }
}

export function saveDraft(screen: AccessScreen, onSaved: () => void): void {
  const name = profileOfScreen(screen.shown);
  if (name == null) {
    return;
  }
  const permissions = draftOf(screen, name);
  run(screen, accessTexts.saving, async () => {
    const failure = await changeProfile(name, permissions);
    if (failure == null) {
      drafts.delete(name);
      Object.assign(screen, { profiles: { ...screen.profiles, [name]: permissions } });
    }
    if (isOpen(screen)) {
      onSaved();
      showStatus(
        failure ?? profileTexts.saved,
        failure == null ? StatusTone.SUCCESS : StatusTone.FAILURE,
      );
    }
  });
}

function draftOf({ profiles }: AccessScreen, name: ConfigurableProfile): Permissions {
  return drafts.get(name) ?? profiles[name];
}

function hasDraft(screen: AccessScreen, name: ConfigurableProfile): boolean {
  const draft = draftOf(screen, name);
  const saved = screen.profiles[name];
  return (
    draft.reservedReach !== saved.reservedReach ||
    switchNames.some((switchName) => draft[switchName] !== saved[switchName])
  );
}

function linkedName({ action, value }: AccessChange): string | null {
  switch (action) {
    case AccessAction.ADDED:
      return null;
    case AccessAction.BRANCHES:
      return branchNamesText(value.split(VALUE_SEPARATOR));
    case AccessAction.LINKED:
      return findPerson(value)?.name ?? null;
    case AccessAction.PERMISSIONS:
    case AccessAction.PROFILE:
    case AccessAction.REMOVED:
      return null;
  }
}

function logHtml(
  changes: ReadonlyArray<AccessChange>,
  entries: ReadonlyMap<string, AccessEmail>,
): string {
  const nameFor = (email: string): string => {
    const entry = entries.get(email);
    return entry == null ? email : nameOf(entry);
  };
  const rows = changes.map((change) => {
    const { by, createdAt, email, value } = change;
    const title = email.length === 0 ? changedProfileText(value) : nameFor(email);
    const text = accessChangeText(change, linkedName(change));
    const moment = [fullMomentText(createdAt) ?? '', nameFor(by)].join(' · ');
    return `<li class="access-item access-change"><span class="access-name">${escapedHtml(title)}</span><span>${escapedHtml(text)}</span><span class="access-detail">${escapedHtml(moment)}</span></li>`;
  });
  return rows.length === 0
    ? emptyListHtml({
        drawing: EmptyDrawing.LEAF,
        hint: accessLogTexts.emptyHint,
        title: accessLogTexts.empty,
      })
    : `<ul class="access-list">${rows.join('')}</ul>`;
}

function peopleWith({ emails }: AccessScreen, name: AccessProfile): ReadonlyArray<AccessEmail> {
  return [...emails.values()].filter(({ profile }) => profile === name);
}

type ManagementScreen = { body: string; foot: string; heading: string };
