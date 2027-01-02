import type { AccessEmail } from '#source/client/access/access-client';
import type { AccessState, AccessVisit } from '#source/client/access/access-state';
import type { AccessProfile } from '#source/infrastructure/access-profile';
import type {
  ConfigurableProfile,
  Permissions,
  SwitchName,
} from '#source/infrastructure/profile-permissions';
import { changeProfile } from '#source/client/access/access-client';
import { changeVisit, run, showStatus } from '#source/client/access/access-visit';
import { startPreview } from '#source/client/access/profile-preview';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { Store } from '#source/client/app/store';
import { viewState } from '#source/client/app/view-state';
import { StatusTone } from '#source/client/design-system/settings-window';
import { accessTexts } from '#source/client/texts/access-texts';
import { profileTexts } from '#source/client/texts/profile-texts';
import { reservedReachOrNull, switchNames } from '#source/infrastructure/profile-permissions';

export const profileDrafts = new Store<Drafts>(new Map());

export function chosenPermissions(
  permissions: Permissions,
  name: SwitchName,
  isOn: boolean,
): Permissions {
  const chosen = { ...permissions, [name]: isOn };
  switch (name) {
    case 'canEdit':
      return { ...chosen, canReview: chosen.canReview && isOn };
    case 'canReview':
      return { ...chosen, canEdit: chosen.canEdit || isOn };
    case 'canSeeHistory':
    case 'canSend':
      return chosen;
  }
}

export function draftOf({ profiles }: AccessState, name: ConfigurableProfile): Permissions {
  return profileDrafts.current().get(name) ?? profiles[name];
}

export function hasDraft(state: AccessState, name: ConfigurableProfile): boolean {
  const draft = draftOf(state, name);
  const saved = state.profiles[name];
  return (
    draft.reservedReach !== saved.reservedReach ||
    switchNames.some((switchName) => draft[switchName] !== saved[switchName])
  );
}

export function keepDraft(name: ConfigurableProfile, permissions: Permissions): void {
  profileDrafts.change(new Map(profileDrafts.current()).set(name, permissions));
}

export function keepReach(
  name: ConfigurableProfile,
  permissions: Permissions,
  value: string,
): void {
  const reservedReach = reservedReachOrNull(value);
  if (reservedReach != null) {
    keepDraft(name, { ...permissions, reservedReach });
  }
}

export function peopleWith(
  { emails }: AccessState,
  name: AccessProfile,
): ReadonlyArray<AccessEmail> {
  return [...emails.values()].filter(({ profile }) => profile === name);
}

export function previewDraft(state: AccessState, profile: ConfigurableProfile): void {
  const entry = peopleWith(state, profile).find(({ personId }) => personId != null);
  const permissions = draftOf(state, profile);
  closeWindow(WindowName.ACCESS);
  startPreview({
    branches: entry?.branches ?? [],
    permissions,
    personId: entry?.personId ?? viewState.rootId,
    profile,
  });
}

export function saveDraft(visit: AccessVisit, name: ConfigurableProfile): void {
  const permissions = draftOf(visit.current(), name);
  run(visit, accessTexts.saving, async () => {
    const failure = await changeProfile(name, permissions);
    if (failure != null) {
      showStatus(visit, failure, StatusTone.FAILURE);
      return;
    }
    forgetDraft(name);
    changeVisit(visit, { profiles: { ...visit.current().profiles, [name]: permissions } });
    showStatus(visit, profileTexts.saved, StatusTone.SUCCESS);
  });
}

function forgetDraft(name: ConfigurableProfile): void {
  profileDrafts.change(new Map([...profileDrafts.current()].filter(([each]) => each !== name)));
}

type Drafts = ReadonlyMap<ConfigurableProfile, Permissions>;
