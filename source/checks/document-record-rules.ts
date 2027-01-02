import type {
  CitedPerson,
  DocumentFact,
  DocumentMatter,
  DocumentRecord,
  PassageLines,
  WrittenPlace,
} from '#source/client/family/document-record';
import type { DocumentPassage, Family } from '#source/client/family/family-types';
import { mistakeProblems } from '#source/checks/mistake-rules';
import { plainText } from '#source/checks/plain-transcription';
import {
  DocumentFactKind,
  DocumentRole,
  Filiation,
  MatterKind,
  UnreadField,
} from '#source/client/family/document-record';

const factKinds = new Set<string>(Object.values(DocumentFactKind));
const filiationPatterns = {
  [Filiation.ILLEGITIMATE]: /il+eg/u,
  [Filiation.LEGITIMATE]: /(?<!il?)leg/u,
  [Filiation.NATURAL]: /nat/u,
} satisfies Record<Filiation, RegExp>;
const matterKinds = new Set<string>(Object.values(MatterKind));
const roles = new Set<string>(Object.values(DocumentRole));
const unreadFields = new Set<string>(Object.values(UnreadField));

export function documentRecordProblems({
  documents,
  people,
  places,
}: Family): ReadonlyArray<string> {
  const personIds = new Set(people.map(({ id }) => id));
  const placeIds = new Set(Object.keys(places));
  return documents.flatMap(({ passages, record }, index) =>
    record == null
      ? []
      : recordProblems(record, { passages, personIds, placeIds }).map(
          (problem) => `Document ${String(index + 1)} of the family data has ${problem}`,
        ),
  );
}

function factProblems(fact: DocumentFact, sources: RecordSources): ReadonlyArray<string> {
  return [
    factKinds.has(fact.kind) ? [] : 'a fact of an unknown kind',
    hasKnownPlaces([fact.place], sources) ? [] : 'a fact at an unknown place',
    hasLines(fact.places, sources) ? [] : 'a fact without its lines in the transcription',
  ].flat();
}

function hasKnownPlaces(
  places: ReadonlyArray<undefined | WrittenPlace>,
  { placeIds }: RecordSources,
): boolean {
  return places.every((place) => place?.placeId == null || placeIds.has(place.placeId));
}

function hasLines(places: ReadonlyArray<PassageLines>, { passages }: RecordSources): boolean {
  return places.every(
    ({ firstLine, lastLine, passage }) =>
      firstLine <= lastLine && passages[passage]?.lines[lastLine] != null,
  );
}

function matchProblems(
  { match }: CitedPerson,
  { personIds }: RecordSources,
): ReadonlyArray<string> {
  if (match == null) {
    return [];
  }
  return [
    personIds.has(match.personId) ? [] : 'a cited person matched to nobody in the tree',
    match.isProbable === true && match.reason == null ? 'a probable match without a reason' : [],
  ].flat();
}

function matterProblems(
  { kind, placeId, text }: DocumentMatter,
  { placeIds }: RecordSources,
): ReadonlyArray<string> {
  return [
    matterKinds.has(kind) ? [] : 'a matter of an unknown kind',
    placeId == null || placeIds.has(placeId) ? [] : 'a matter at an unknown place',
    text.length > 0 ? [] : 'a matter without a text',
  ].flat();
}

function personProblems(person: CitedPerson, sources: RecordSources): ReadonlyArray<string> {
  const isPlaced = person.places.length > 0 && hasLines(person.places, sources);
  return [
    roles.has(person.role) ? [] : 'a cited person with an unknown role',
    isPlaced
      ? writingProblems(person, sources)
      : 'a cited person without lines in the transcription',
    hasKnownPlaces([person.birthplace, person.residence], sources)
      ? []
      : 'a cited person at an unknown place',
    (person.unread ?? []).every((field) => unreadFields.has(field))
      ? []
      : 'an unread field that a cited person does not have',
    matchProblems(person, sources),
  ].flat();
}

function recordProblems(
  { facts, matters = [], mistakes = [], people }: DocumentRecord,
  sources: RecordSources,
): ReadonlyArray<string> {
  const { passages, personIds } = sources;
  const citedIds = new Set(people.map(({ id }) => id));
  const lines = passages.flatMap((passage) => passage.lines.map(({ text }) => text));
  const transcription = plainText(lines.join(''));
  return [
    citedIds.size === people.length ? [] : 'two cited people with the same id',
    [facts, people].flat().every(({ of }) => of == null || citedIds.has(of))
      ? []
      : 'a role about someone it does not cite',
    facts.flatMap((fact) => factProblems(fact, sources)),
    matters.flatMap((matter) => matterProblems(matter, sources)),
    mistakes.flatMap((mistake) => mistakeProblems(mistake, { personIds, transcription })),
    people.flatMap((person) => personProblems(person, sources)),
  ].flat();
}

function writingProblems(
  { filiation, name, places }: CitedPerson,
  sources: RecordSources,
): ReadonlyArray<string> {
  const text = writtenText(places, sources);
  return [
    text.includes(plainText(name)) ? [] : 'a name that its lines do not have',
    filiation == null || filiationPatterns[filiation].test(text)
      ? []
      : 'a filiation that its lines do not have',
  ].flat();
}

function writtenText(places: ReadonlyArray<PassageLines>, { passages }: RecordSources): string {
  return plainText(
    places
      .flatMap(({ firstLine, lastLine, passage }) =>
        (passages[passage]?.lines ?? []).slice(firstLine, lastLine + 1).map(({ text }) => text),
      )
      .join(''),
  );
}

type RecordSources = {
  passages: ReadonlyArray<DocumentPassage>;
  personIds: ReadonlySet<string>;
  placeIds: ReadonlySet<string>;
};
