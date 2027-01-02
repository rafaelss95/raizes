import type { ReactNode } from 'react';
import { useState } from 'react';
import type { AccessEmail } from '#source/client/access/access-client';
import type { AccessState, AccessVisit } from '#source/client/access/access-state';
import type { ConfigurableProfile } from '#source/infrastructure/profile-permissions';
import {
  cancelCalendar,
  removeEmail,
  savePerson,
  saveProfile,
  saveTerm,
  switchBranch,
} from '#source/client/access/access-changes';
import {
  KEPT_TERM,
  personOptions,
  profileOptions,
  savedTermOptions,
} from '#source/client/access/access-options';
import { takenPersonIds } from '#source/client/access/access-order';
import {
  additionText,
  inviteTexts,
  sessionText,
  visitText,
} from '#source/client/access/entry-moments';
import { nameOf } from '#source/client/access/entry-name';
import { SettingsButton } from '#source/client/design-system/settings-button';
import {
  SettingsGroup,
  SettingsSelect,
  SettingsSwitch,
  SettingsSwitches,
} from '#source/client/design-system/settings-field';
import { SettingsFacts, SettingsNote } from '#source/client/design-system/settings-text';
import { SettingsQuestion } from '#source/client/design-system/settings-window';
import { allBranchIds, branchName } from '#source/client/family/branches';
import { findPerson } from '#source/client/family/family-store';
import { managedBranches } from '#source/client/family/person-scope';
import { optionSearch } from '#source/client/features/common/option-search';
import { accessProfileTexts } from '#source/client/texts/access-role-texts';
import { accessTexts, blockEmailText, cancelCalendarText } from '#source/client/texts/access-texts';
import { profileSummary, profileTexts } from '#source/client/texts/profile-texts';
import {
  AccessProfile,
  givenProfiles,
  isOwnerProfile,
} from '#source/infrastructure/access-profile';

export function AccessEntry({ entry, state, visit }: EntryProps): ReactNode {
  const addition = additionText(entry);
  return (
    <>
      <EntryFacts entry={entry} />
      <EntryFields entry={entry} state={state} visit={visit} />
      {entry.hasCalendarLink ? (
        <SettingsGroup label={accessTexts.calendar}>
          <SettingsNote>{accessTexts.calendarNote}</SettingsNote>
          <AskedButton
            isBusy={state.isBusy}
            label={accessTexts.cancelCalendar}
            onConfirm={() => cancelCalendar(visit, entry)}
            question={cancelCalendarText(nameOf(entry))}
          />
        </SettingsGroup>
      ) : null}
      {addition == null ? null : <SettingsNote>{addition}</SettingsNote>}
    </>
  );
}

export function EntryFoot({ entry, state, visit }: EntryProps): ReactNode {
  return isOwnerProfile(entry.profile) ? null : (
    <AskedButton
      isBusy={state.isBusy}
      label={accessTexts.block}
      onConfirm={() => removeEmail(visit, entry)}
      question={blockEmailText(entry.email)}
    />
  );
}

function AskedButton({ isBusy, label, onConfirm, question }: AskedButtonProps): ReactNode {
  const [isAsking, setIsAsking] = useState(false);
  return (
    <>
      <SettingsButton onPress={() => setIsAsking(!isBusy)}>{label}</SettingsButton>
      {isAsking ? (
        <SettingsQuestion
          cancelLabel={accessTexts.cancel}
          confirmLabel={accessTexts.confirm}
          onCancel={() => setIsAsking(false)}
          onConfirm={() => {
            setIsAsking(false);
            onConfirm();
          }}
          text={question}
          title={label}
        />
      ) : null}
    </>
  );
}

function BranchSwitches({ entry, visit }: BranchSwitchesProps): ReactNode {
  const managed = managedBranches(entry);
  return (
    <>
      <SettingsGroup label={accessTexts.branches}>
        <SettingsSwitches>
          {allBranchIds().map((id) => (
            <SettingsSwitch
              isOn={managed.includes(id)}
              key={id}
              label={branchName(id)}
              onChange={(isOn) => switchBranch(visit, entry, { id, isOn })}
            />
          ))}
        </SettingsSwitches>
      </SettingsGroup>
      <SettingsNote>{accessTexts.branchesNote}</SettingsNote>
    </>
  );
}

function EntryFacts({ entry }: EntryFactsProps): ReactNode {
  const { email, isOnline, profile } = entry;
  const visit = visitText(entry);
  return (
    <SettingsFacts.Root>
      <SettingsFacts.Item lines={[email]} name={accessTexts.email} />
      {isOwnerProfile(profile) ? (
        <SettingsFacts.Item lines={[accessProfileTexts[profile]]} name={accessTexts.profile} />
      ) : (
        <SettingsFacts.Item lines={inviteTexts(entry)} name={accessTexts.invite} />
      )}
      {visit == null ? null : (
        <SettingsFacts.Item isOnline={isOnline} lines={[visit]} name={accessTexts.visit} />
      )}
      <SettingsFacts.Item lines={[sessionText(entry)]} name={accessTexts.session} />
    </SettingsFacts.Root>
  );
}

function EntryFields({ entry, state, visit }: EntryProps): ReactNode {
  const { expiresAt, personId, profile } = entry;
  switch (profile) {
    case AccessProfile.ADMINISTRATOR:
      return (
        <>
          <FamilyFields entry={entry} profile={profile} state={state} visit={visit} />
          <BranchSwitches entry={entry} visit={visit} />
        </>
      );
    case AccessProfile.FAMILY:
      return <FamilyFields entry={entry} profile={profile} state={state} visit={visit} />;
    case AccessProfile.GUEST:
      return (
        <>
          <ProfileField entry={entry} visit={visit} />
          <SettingsNote>{profileTexts.guestNote}</SettingsNote>
          <SettingsSelect
            label={accessTexts.term}
            onChange={(value) => saveTerm(visit, entry, value)}
            options={savedTermOptions(expiresAt)}
            value={KEPT_TERM}
          />
        </>
      );
    case AccessProfile.OWNER:
      return findPerson(personId) == null ? (
        <PersonField entry={entry} state={state} visit={visit} />
      ) : null;
  }
}

function FamilyFields({ entry, profile, state, visit }: FamilyFieldsProps): ReactNode {
  return (
    <>
      <ProfileField entry={entry} visit={visit} />
      <SettingsNote>{profileSummary(profile, state.profiles[profile])}</SettingsNote>
      <PersonField entry={entry} state={state} visit={visit} />
    </>
  );
}

function PersonField({ entry, state, visit }: EntryProps): ReactNode {
  const { personId } = entry;
  return (
    <>
      <SettingsSelect
        label={accessTexts.person}
        onChange={(value) => savePerson(visit, entry, value)}
        options={personOptions(personId, takenPersonIds(state.emails))}
        search={optionSearch}
        value={findPerson(personId)?.id ?? ''}
      />
      <SettingsNote>{accessTexts.personNote}</SettingsNote>
    </>
  );
}

function ProfileField({ entry, visit }: BranchSwitchesProps): ReactNode {
  return (
    <SettingsSelect
      label={accessTexts.profile}
      onChange={(value) => saveProfile(visit, entry, value)}
      options={profileOptions(givenProfiles)}
      value={entry.profile}
    />
  );
}

type AskedButtonProps = { isBusy: boolean; label: string; onConfirm: () => void; question: string };

type BranchSwitchesProps = EntryFactsProps & EntryVisit;

type EntryFactsProps = { entry: AccessEmail };

type EntryProps = BranchSwitchesProps & EntryState;

type EntryState = { state: AccessState };

type EntryVisit = { visit: AccessVisit };

type FamilyFieldsProps = EntryProps & ShownProfile;

type ShownProfile = { profile: ConfigurableProfile };
