import type { ReactNode } from 'react';
import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { useId, useState } from 'react';
import type { NewAccess } from '#source/client/access/access-client';
import type { AccessState, AccessVisit } from '#source/client/access/access-state';
import type { GivenProfile } from '#source/infrastructure/access-profile';
import { addEmail, chosenPersonId, EmailAnswer } from '#source/client/access/access-changes';
import {
  DEFAULT_DAY_COUNT,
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
import { givenProfileOrNull, isGuestProfile } from '#source/infrastructure/access-profile';
import { GUEST_SESSION_IN_HOURS } from '#source/infrastructure/guest-session';

export const ACCESS_FORM_ID = 'access-form';
const startChoices = { email: '', person: '', term: String(DEFAULT_DAY_COUNT) };

export function AccessForm({ profiles, state, visit }: AccessFormProps): ReactNode {
  const { answer, choices, choose, showAnswer } = useFormState(profiles);
  const hintId = useId();
  const isGuest = isGuestProfile(choices.profile);
  return (
    <SettingsForm
      id={ACCESS_FORM_ID}
      onSubmit={() =>
        addEmail(visit, { access: accessFrom(choices), email: choices.email.trim() }, showAnswer)
      }
    >
      <SettingsEmail
        hintId={hintId}
        isRefused={answer === EmailAnswer.REFUSED}
        label={accessTexts.email}
        onChange={(email) => choose({ email })}
        placeholder={accessTexts.emailPlaceholder}
        value={choices.email}
      />
      {profiles.length === 1 ? null : (
        <ProfileField choose={choose} profile={choices.profile} profiles={profiles} />
      )}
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

function ProfileField({ choose, profile, profiles }: ProfileFieldProps): ReactNode {
  return (
    <SettingsSelect
      label={accessTexts.profile}
      onChange={(value) => choose({ profile: givenProfileOrNull(value) ?? profile })}
      options={profileOptions(profiles)}
      value={profile}
    />
  );
}

function accessFrom({ person, profile, term }: FormChoices): NewAccess {
  return isGuestProfile(profile)
    ? { dayCount: numberFrom(term), personId: null, profile }
    : { dayCount: null, personId: chosenPersonId(person), profile };
}

function useFormState([profile]: OfferedProfiles): FormState {
  const [choices, setChoices] = useState<FormChoices>({ ...startChoices, profile });
  const [answer, setAnswer] = useState(EmailAnswer.WAITING);
  const choose = (changes: Partial<FormChoices>): void =>
    setChoices((current) => ({ ...current, ...changes }));
  const showAnswer = (next: EmailAnswer): void => {
    setAnswer(next);
    switch (next) {
      case EmailAnswer.ADDED:
        choose({ email: '' });
        break;
      case EmailAnswer.REFUSED:
      case EmailAnswer.WAITING:
        break;
    }
  };
  return { answer, choices, choose, showAnswer };
}

type AccessFormProps = { profiles: OfferedProfiles; state: AccessState; visit: AccessVisit };

type FormChoices = { email: string; person: string; profile: GivenProfile; term: string };

type FormState = {
  answer: EmailAnswer;
  choices: FormChoices;
  choose: (changes: Partial<FormChoices>) => void;
  showAnswer: (answer: EmailAnswer) => void;
};

type OfferedProfiles = readonly [GivenProfile, ...ReadonlyArray<GivenProfile>];

type ProfileFieldProps = Pick<FormChoices, 'profile'> &
  Pick<FormState, 'choose'> &
  Pick<AccessFormProps, 'profiles'>;
