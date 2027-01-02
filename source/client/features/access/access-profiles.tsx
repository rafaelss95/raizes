import type { ReactNode } from 'react';
import type { AccessState, AccessVisit } from '#source/client/access/access-state';
import type { SettingsTag } from '#source/client/design-system/settings-list';
import type { ConfigurableProfile, SwitchName } from '#source/infrastructure/profile-permissions';
import { screenOf } from '#source/client/access/access-places';
import { goTo } from '#source/client/access/access-visit';
import { nameOf } from '#source/client/access/entry-name';
import {
  chosenPermissions,
  draftOf,
  hasDraft,
  keepDraft,
  keepReach,
  peopleWith,
  previewDraft,
  profileDrafts,
  saveDraft,
} from '#source/client/access/profile-drafts';
import { useStore } from '#source/client/app/use-store';
import { ButtonLook, ButtonRow } from '#source/client/design-system/button';
import { SettingsButton } from '#source/client/design-system/settings-button';
import {
  SettingsSelect,
  SettingsSwitch,
  SettingsSwitches,
} from '#source/client/design-system/settings-field';
import { SettingsList, TagLook } from '#source/client/design-system/settings-list';
import { SettingsNote, SettingsPeople } from '#source/client/design-system/settings-text';
import { accessProfileTexts } from '#source/client/texts/access-role-texts';
import {
  peopleCountText,
  profileSummary,
  profileTexts,
  reservedReachTexts,
  switchTexts,
} from '#source/client/texts/profile-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import {
  configurableProfiles,
  ReservedReach,
  switchNames,
} from '#source/infrastructure/profile-permissions';

const nestedNames: ReadonlySet<SwitchName> = new Set(['canReview']);
const reachOptions = Object.values(ReservedReach)
  .toReversed()
  .map((reach) => ({ text: reservedReachTexts[reach], value: reach }));

export function ProfileFoot({ name, state, visit }: ProfileFootProps): ReactNode {
  useStore(profileDrafts);
  return (
    <ButtonRow>
      <SettingsButton onPress={() => previewDraft(state, name)}>
        {profileTexts.preview}
      </SettingsButton>
      <SettingsButton
        isDisabled={!hasDraft(state, name)}
        look={ButtonLook.PRIMARY}
        onPress={() => saveDraft(visit, name)}
      >
        {profileTexts.save}
      </SettingsButton>
    </ButtonRow>
  );
}

export function ProfileList({ left, state, visit }: ProfileListProps): ReactNode {
  return (
    <>
      <SettingsNote>{profileTexts.note}</SettingsNote>
      <SettingsList.Root>
        <SettingsList.Fixed
          text={profileTexts.ownerNote}
          title={accessProfileTexts[AccessProfile.OWNER]}
        />
        {configurableProfiles.map((name) => (
          <SettingsList.Row
            key={name}
            onOpen={() => goTo(visit, screenOf(name))}
            shouldTakeFocus={left === screenOf(name)}
            subtitle={
              hasDraft(state, name)
                ? profileTexts.unsaved
                : profileSummary(name, draftOf(state, name))
            }
            tag={countTag(state, name)}
            title={accessProfileTexts[name]}
          />
        ))}
        <SettingsList.Fixed
          tag={countTag(state, AccessProfile.GUEST)}
          text={profileTexts.guestNote}
          title={accessProfileTexts[AccessProfile.GUEST]}
        />
      </SettingsList.Root>
    </>
  );
}

export function ProfilePermissions({ name, state }: ProfilePermissionsProps): ReactNode {
  useStore(profileDrafts);
  const permissions = draftOf(state, name);
  const people = peopleWith(state, name).map((entry) => nameOf(entry));
  return (
    <>
      <SettingsPeople names={people.join(', ')} title={peopleCountText(people.length)} />
      <SettingsSwitches>
        {switchNames.map((switchName) => (
          <SettingsSwitch
            hint={switchTexts[switchName].hint}
            isNested={nestedNames.has(switchName)}
            isOn={permissions[switchName]}
            key={switchName}
            label={switchTexts[switchName].label}
            onChange={(isOn) => keepDraft(name, chosenPermissions(permissions, switchName, isOn))}
          />
        ))}
      </SettingsSwitches>
      <SettingsSelect
        label={profileTexts.reserved}
        onChange={(value) => keepReach(name, permissions, value)}
        options={reachOptions}
        value={permissions.reservedReach}
      />
      <SettingsNote>{profileTexts.everyone}</SettingsNote>
    </>
  );
}

function countTag(state: AccessState, name: AccessProfile): SettingsTag {
  const { length } = peopleWith(state, name);
  return { look: TagLook.COUNT, spokenText: peopleCountText(length), text: String(length) };
}

type ProfileFootProps = ProfilePermissionsProps & ProfileVisit;

type ProfileListProps = { left: string; state: AccessState; visit: AccessVisit };

type ProfilePermissionsProps = { name: ConfigurableProfile; state: AccessState };

type ProfileVisit = { visit: AccessVisit };
