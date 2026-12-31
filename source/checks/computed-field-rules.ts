import type { StoredFamily } from '#source/family-file/stored-family';
import { fromText, inText } from '#source/client/texts/family-file-texts';
import { thumbnailOf } from '#source/family-file/computed-family';
import { generationsFrom } from '#source/family-file/family-links';
import {
  computedFamilyFields,
  computedPersonFields,
  storedFamilyOrNull,
} from '#source/family-file/stored-family';

export function computedFieldProblems(text: string): ReadonlyArray<string> {
  const stored = storedFamilyOrNull(text);
  return stored == null ? [] : [writtenFields(stored), lostPeople(stored)].flat();
}

function lostPeople({ people, startPersonId }: StoredFamily): ReadonlyArray<string> {
  const generations = generationsFrom(people, startPersonId);
  return people.flatMap(({ id }, index) =>
    generations.has(id)
      ? []
      : [`Person ${String(index + 1)} of the family data has no link to the rest of the tree`],
  );
}

function problem(place: string, fields: ReadonlyArray<string>): ReadonlyArray<string> {
  return fields.length === 0
    ? []
    : [`${place} of the family data writes what the site computes: ${fields.join(', ')}`];
}

function writtenFields(stored: StoredFamily): ReadonlyArray<string> {
  const { branches, documents, hypotheses, people, places } = stored;
  const numbered = <T extends object>(
    name: string,
    items: ReadonlyArray<T>,
    fieldsOf: (item: T) => ReadonlyArray<string>,
  ): ReadonlyArray<string> =>
    items.flatMap((item, index) => problem(`${name} ${String(index + 1)}`, fieldsOf(item)));
  return [
    problem('The root', ownFields(stored, [...computedFamilyFields, 'indexedRecordYear'])),
    numbered('Branch', branches, (branch) => ownFields(branch, ['explanation'])),
    numbered('Document', documents, (document) =>
      document.thumbnail === thumbnailOf(document) ? ['thumbnail'] : [],
    ),
    numbered('Hypothesis', hypotheses, (hypothesis) =>
      ownFields(hypothesis, [
        'badge',
        ...((hypothesis.personIds ?? []).length > 0 ? ['branch'] : []),
      ]),
    ),
    numbered('Person', people, (person) => ownFields(person, computedPersonFields)),
    numbered('Place', Object.values(places), (place) =>
      [
        place.fromText === fromText(place.name) ? 'fromText' : [],
        place.inText === inText(place.name) ? 'inText' : [],
      ].flat(),
    ),
  ].flat();
}

function ownFields(item: object, fields: ReadonlyArray<string>): ReadonlyArray<string> {
  return fields.filter((field) => Object.hasOwn(item, field));
}
