import type { ReactNode } from 'react';
import type { CitedPerson } from '#source/client/family/document-record';
import type { Person } from '#source/client/family/family-types';
import type { Review } from '#source/client/proposals/proposal-flow';
import { Button } from '#source/client/design-system/button';
import { PersonFold, ReviewPart, ReviewPeople } from '#source/client/design-system/review-parts';
import { findPerson } from '#source/client/family/family-store';
import { initials } from '#source/client/family/names';
import { answeredText, DOUBT_PATTERN } from '#source/client/proposals/doubt-tokens';
import { PersonState, personStateOf } from '#source/client/proposals/person-state';
import { lookAt } from '#source/client/proposals/proposal-flow';
import { proposalTexts, roleText } from '#source/client/texts/proposal-texts';

const stateWords = {
  [PersonState.LIKELY]: { hint: proposalTexts.likelyHint, label: proposalTexts.likely },
  [PersonState.NEW]: { hint: proposalTexts.newHint, label: proposalTexts.newPerson },
  [PersonState.OUTSIDE]: { hint: proposalTexts.outsideHint, label: proposalTexts.outside },
  [PersonState.TREE]: { hint: '', label: proposalTexts.inTree },
} satisfies Record<PersonState, unknown>;

export function PeoplePart({ review: { answers, proposal } }: PeoplePartProps): ReactNode {
  const { people } = proposal;
  const names = new Map(
    people.map(({ person: { id, name } }) => [id, answeredText(name, answers)]),
  );
  return (
    <ReviewPart part="people" title={proposalTexts.people}>
      <ReviewPeople>
        {people.map(({ person, range }) => (
          <CitedRow
            about={names.get(person.of ?? '') ?? null}
            key={person.id}
            name={answeredText(person.name, answers)}
            onLook={() => lookAt(range)}
            person={person}
          />
        ))}
      </ReviewPeople>
    </ReviewPart>
  );
}

function CitedRow({ about, name, onLook, person }: CitedRowProps): ReactNode {
  const known = findPerson(person.match?.personId);
  const state = personStateOf(person, known != null);
  const { hint, label } = stateWords[state];
  const facts = [hint, person.match?.reason ?? '', knownFacts(known)].flat();
  return (
    <PersonFold
      facts={facts.filter((fact) => fact.length > 0)}
      letters={initials(person.name.replaceAll(DOUBT_PATTERN, '').trim())}
      name={name}
      role={roleText(person, about)}
      state={state}
      stateText={label}
    >
      <Button onPress={onLook}>{proposalTexts.seeInPicture}</Button>
    </PersonFold>
  );
}

function knownFacts(person: Person | null): ReadonlyArray<string> {
  return person == null
    ? []
    : [
        person.name,
        person.birth == null ? [] : `${proposalTexts.born}: ${person.birth}`,
        person.death == null ? [] : `${proposalTexts.died}: ${person.death}`,
      ].flat();
}

type CitedRowProps = {
  about: string | null;
  name: string;
  onLook: () => void;
  person: CitedPerson;
};

type PeoplePartProps = { review: Review };
