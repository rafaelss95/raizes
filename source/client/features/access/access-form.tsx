import type { ReactNode } from 'react';
import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { useId, useState } from 'react';
import type { NewAccess } from '#source/client/access/access-client';
import type { AccessState, AccessVisit } from '#source/client/access/access-state';
import { addEmail, chosenPersonId } from '#source/client/access/access-changes';
import {
  DEFAULT_DAY_COUNT,
  newProfiles,
  newTermOptions,
  personOptions,
  profileOptions,
} from '#source/client/access/access-options';
import { takenPersonIds } from '#source/client/access/access-order';
import {
  SettingsEmail,
  SettingsForm,
  SettingsHint,
  SettingsSelect,
} from '#source/client/design-system/settings-field';
import { optionSearch } from '#source/client/features/common/option-search';
import { accessTexts, guestNoteText } from '#source/client/texts/access-texts';
import {
  AccessProfile,
  givenProfileOrNull,
  isGuestProfile,
} from '#source/infrastructure/access-profile';
import { GUEST_SESSION_IN_HOURS } from '#source/infrastructure/guest-session';

export const ACCESS_FORM_ID = 'access-form';
const startChoices: FormChoices = {
  email: '',
  person: '',
  profile: AccessProfile.FAMILY,
  term: String(DEFAULT_DAY_COUNT),
};

export function AccessForm({ state, visit }: AccessFormProps): ReactNode {
  const [choices, setChoices] = useState(startChoices);
  const [isRefused, setIsRefused] = useState(false);
  const hintId = useId();
  const isGuest = isGuestProfile(choices.profile);
  const choose = (changes: Partial<FormChoices>): void => setChoices({ ...choices, ...changes });
  return (
    <SettingsForm
      id={ACCESS_FORM_ID}
      onSubmit={() =>
        addEmail(visit, { access: accessFrom(choices), email: choices.email.trim() }, setIsRefused)
      }
    >
      <SettingsEmail
        hintId={hintId}
        isRefused={isRefused}
        label={accessTexts.email}
        onChange={(email) => choose({ email })}
        placeholder={accessTexts.emailPlaceholder}
        value={choices.email}
      />
      <SettingsSelect
        label={accessTexts.profile}
        onChange={(value) => choose({ profile: givenProfileOrNull(value) ?? choices.profile })}
        options={profileOptions(newProfiles)}
        value={choices.profile}
      />
      {isGuest ? (
        <SettingsSelect
          label={accessTexts.term}
          onChange={(term) => choose({ term })}
          options={newTermOptions()}
          value={choices.term}
        />
      ) : (
        <SettingsSelect
          label={accessTexts.person}
          onChange={(person) => choose({ person })}
          options={personOptions(null, takenPersonIds(state.emails))}
          search={optionSearch}
          value={choices.person}
        />
      )}
      <SettingsHint id={hintId}>
        {isGuest ? guestNoteText(GUEST_SESSION_IN_HOURS) : accessTexts.familyNote}
      </SettingsHint>
    </SettingsForm>
  );
}

function accessFrom({ person, profile, term }: FormChoices): NewAccess {
  return isGuestProfile(profile)
    ? { dayCount: numberFrom(term), personId: null, profile }
    : { dayCount: null, personId: chosenPersonId(person), profile };
}

type AccessFormProps = { state: AccessState; visit: AccessVisit };

type FormChoices = { email: string; person: string; profile: NewAccess['profile']; term: string };
