import type { Family, Origin, Person, PersonPlace } from '#source/client/family/family-types';
import type { FactValue, PersonFacts } from '#source/client/tree-changes/change-types';
import { mappedSources } from '#source/client/family/fact-sources';
import { LifeFact, OriginKind } from '#source/client/family/family-types';
import { knownPlace } from '#source/client/family/known-places';
import { panelCopy } from '#source/client/texts/panel-texts';
import { shortPlaceText } from '#source/client/texts/place-texts';
import { FactField } from '#source/client/tree-changes/change-types';
import { factFields } from '#source/client/tree-changes/read-change';

const YEAR_PATTERN = /\d{4}/u;
const lifeFacts = {
  [FactField.BAPTISM]: LifeFact.BAPTISM,
  [FactField.BIRTH]: LifeFact.BIRTH,
  [FactField.DEATH]: LifeFact.DEATH,
  [FactField.MARRIAGE]: LifeFact.MARRIAGE,
} satisfies Record<FactField, LifeFact>;
export const emptyFact: FactValue = { card: '', place: '', proof: null, text: '' };

export function factOf(person: Person, field: FactField): FactValue {
  const shared = {
    place: placeOf(person, lifeFacts[field])?.place ?? '',
    proof: person[`${field}Proof`] ?? null,
    text: person[field] ?? '',
  };
  switch (field) {
    case FactField.BAPTISM:
      return { card: '', ...shared };
    case FactField.BIRTH:
      return { card: person.shortBirth, ...shared };
    case FactField.DEATH:
      return { card: person.shortDeath ?? '', ...shared };
    case FactField.MARRIAGE:
      return { card: '', ...shared };
  }
}

export function personWithFacts(
  person: Person,
  facts: PersonFacts,
  places: Family['places'],
): Person {
  let changed = person;
  for (const field of factFields) {
    const fact = facts[field];
    if (fact == null) {
      continue;
    }
    changed = personWithFact(changed, field, fact, places);
  }
  return changed;
}

function cardOf(field: FactField, { card }: FactValue): Partial<Person> {
  switch (field) {
    case FactField.BAPTISM:
      return {};
    case FactField.BIRTH:
      return { shortBirth: card };
    case FactField.DEATH:
      return card.length === 0 ? {} : { shortDeath: card };
    case FactField.MARRIAGE:
      return {};
  }
}

function homeAfter(
  person: Person,
  field: FactField,
  fact: FactValue,
  places: Family['places'],
): Partial<Person> {
  switch (field) {
    case FactField.BAPTISM:
      return keptHome(person);
    case FactField.BIRTH:
      return homeOf(person, fact, places);
    case FactField.DEATH:
    case FactField.MARRIAGE:
      return keptHome(person);
  }
}

function homeOf(person: Person, fact: FactValue, places: Family['places']): Partial<Person> {
  const { place } = person;
  const before = placeOf(person, LifeFact.BIRTH)?.place ?? '';
  if (before === fact.place) {
    return keptHome(person);
  }
  const newOrigin = keptOrigin(person) ?? originOf(fact, places);
  const wasBirthplace = place == null || place === shortPlaceText(before);
  const newPlace = wasBirthplace ? shortPlaceText(fact.place) : place;
  return {
    ...(newOrigin != null && { origin: newOrigin }),
    ...(newPlace.length > 0 && { place: newPlace }),
  };
}

function keptHome({ origin, place }: Person): Partial<Person> {
  return { ...(origin != null && { origin }), ...(place != null && { place }) };
}

function keptOrigin({ origin }: Person): Origin | null {
  switch (origin?.kind) {
    case OriginKind.BIRTHPLACE:
      return null;
    case OriginKind.HOME:
      return origin;
    case undefined:
      return null;
  }
}

function originOf(fact: FactValue, places: Family['places']): Origin | null {
  const placeId = knownPlace(places, fact.place)?.placeId;
  const [year] = YEAR_PATTERN.exec(fact.card) ?? [];
  return placeId == null
    ? null
    : { kind: OriginKind.BIRTHPLACE, placeId, ...(year != null && { year }) };
}

function personWithFact(
  person: Person,
  field: FactField,
  fact: FactValue,
  places: Family['places'],
): Person {
  const { factSources, origin: _origin, place: _place, ...others } = person;
  const { [`${field}Proof` as const]: _proof, [field]: _text, ...withoutFact } = others;
  const { shortDeath, ...withoutCard } = withoutFact;
  const isDeath = field === FactField.DEATH;
  const isSameText = fact.text === person[field];
  return {
    ...withoutCard,
    ...(!isDeath && shortDeath != null && { shortDeath }),
    ...homeAfter(person, field, fact, places),
    ...cardOf(field, fact),
    ...(factSources != null && {
      factSources: mappedSources(factSources, (sources, lifeFact) =>
        lifeFact === lifeFacts[field] && !isSameText ? [] : sources,
      ),
    }),
    ...(fact.text.length > 0 && { [field]: fact.text }),
    ...(fact.proof != null && { [`${field}Proof`]: fact.proof }),
    ...(isDeath && fact.text.length > 0 && { isDeceased: true }),
    places: placesWith(person, lifeFacts[field], fact.place),
  };
}

function placeOf({ places = [] }: Person, fact: LifeFact): PersonPlace | null {
  return places.find((place) => place.fact === fact) ?? null;
}

function placesWith(person: Person, fact: LifeFact, place: string): ReadonlyArray<PersonPlace> {
  const { places = [] } = person;
  const old = placeOf(person, fact);
  if ((old?.place ?? '') === place) {
    return places;
  }
  const others = places.filter((other) => other.fact !== fact);
  return place.length === 0 ? others : [{ fact, label: labelOf(fact), place }, ...others];
}

function labelOf(fact: LifeFact): string {
  switch (fact) {
    case LifeFact.BAPTISM:
      return panelCopy.baptism;
    case LifeFact.BIRTH:
      return panelCopy.birth;
    case LifeFact.BURIAL:
      return panelCopy.burial;
    case LifeFact.DEATH:
      return panelCopy.death;
    case LifeFact.LATER_MARRIAGE:
      return panelCopy.laterMarriage;
    case LifeFact.MARRIAGE:
      return panelCopy.marriage;
  }
}
