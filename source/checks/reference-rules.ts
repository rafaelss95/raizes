import type { Family, Person } from '#source/client/family/family-types';
import { SubjectKind } from '#source/client/family/family-types';

const DUPLICATE = 'the same id twice';
const UNKNOWN = 'an id that does not exist';

export function referenceProblems(family: Family): ReadonlyArray<string> {
  const { discoveries = [], documents, hypotheses, indexRecords, people, updates = [] } = family;
  const lists = { discoveries, documents, hypotheses, indexRecords, people, updates };
  const repeated = Object.entries(lists).flatMap(([name, items]) => {
    const ids = items.map(({ id }) => id);
    return ids.flatMap((id, index) =>
      ids.indexOf(id) === index ? [] : [problem(name, index, DUPLICATE)],
    );
  });
  const unknown = namedIds(family).flatMap(({ ids, index, known, name }) =>
    ids.every((id) => id == null || known.has(id)) ? [] : [problem(name, index, UNKNOWN)],
  );
  return [repeated, unknown].flat();
}

function namedIds(family: Family): ReadonlyArray<NamedIds> {
  const { branches, documents, hypotheses, indexRecords, meetings, people } = family;
  const { places, recordRemarks = [], updates = [] } = family;
  const documentIds = idsOf(documents);
  const hypothesisIds = idsOf(hypotheses);
  const personIds = idsOf(people);
  const placeIds = new Set(Object.keys(places));
  const subjects = {
    [SubjectKind.DOCUMENT]: documentIds,
    [SubjectKind.HYPOTHESIS]: hypothesisIds,
    [SubjectKind.PERSON]: personIds,
  } satisfies Record<Exclude<SubjectKind, SubjectKind.LEVELS>, ReadonlySet<string>>;
  return [
    named('branches', branches, personIds, ({ basePeople }) => basePeople),
    named('documents', documents, personIds, ({ ownerIds, people: cited }) =>
      [ownerIds, cited].flat(),
    ),
    named('hypotheses', hypotheses, personIds, ({ personIds: aboutIds = [] }) => aboutIds),
    named('indexRecords', indexRecords, personIds, ({ ownerIds, people: cited }) =>
      [ownerIds, cited].flat(),
    ),
    named('meetings', meetings, personIds, ({ father, mother }) => [father, mother]),
    named('meetings', meetings, placeIds, ({ placeId }) => [placeId]),
    named('people', people, documentIds, ({ relationships }) =>
      relationships.flatMap((relationship) => relationship.documentIds ?? []),
    ),
    named('people', people, personIds, (person) => relativesOf(person)),
    named('people', people, placeIds, ({ origin }) => [origin?.placeId]),
    named('places', Object.values(places), placeIds, ({ insideOf }) => [insideOf]),
    named(
      'recordRemarks',
      recordRemarks,
      new Set([[...documentIds], [...personIds]].flat()),
      ({ subjectId }) => [subjectId],
    ),
    updates.flatMap(({ subject }, index) =>
      subject == null || subject.kind === SubjectKind.LEVELS
        ? []
        : [{ ids: [subject.id], index, known: subjects[subject.kind], name: 'updates' }],
    ),
  ].flat();
}

function idsOf(items: ReadonlyArray<Named>): ReadonlySet<string> {
  return new Set(items.map(({ id }) => id));
}

function named<T>(
  name: string,
  items: ReadonlyArray<T>,
  known: ReadonlySet<string>,
  idsIn: (item: T) => ReadonlyArray<string | undefined>,
): ReadonlyArray<NamedIds> {
  return items.map((item, index) => ({ ids: idsIn(item), index, known, name }));
}

function problem(name: string, index: number, subject: string): string {
  return `Item ${String(index + 1)} of ${name} in the family data has ${subject}`;
}

function relativesOf(person: Person): ReadonlyArray<string | undefined> {
  const { father, mother, relationships, siblings = [] } = person;
  return [father, mother, siblings, relationships.map(({ partnerId }) => partnerId)].flat();
}

type Named = { id: string };

type NamedIds = {
  ids: ReadonlyArray<string | undefined>;
  index: number;
  known: ReadonlySet<string>;
  name: string;
};
